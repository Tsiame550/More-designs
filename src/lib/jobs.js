/**
 * Postgres-backed job queue (Phase D).
 * No Redis — claim via UPDATE … FOR UPDATE SKIP LOCKED.
 */

'use strict';

const { v4: uuidv4 } = require('uuid');
const db = require('./db');
const flowSafeErrors = require('./flowSafeErrors');

const STATUSES = ['queued', 'running', 'succeeded', 'failed', 'cancelled', 'waiting'];

/** Compute now iso. Returns the transformed text. */
function nowIso() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Parse json. Returns fallback. */
function parseJson(raw, fallback) {
  if (raw == null || raw === '') return fallback;
  if (typeof raw === 'object') return raw;
  try { return JSON.parse(raw); } catch { return fallback; }
}

/** Format job. Returns an object containing id, type, status, user_id, file_id, payload. */
function formatJob(row) {
  if (!row) return null;
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    user_id: row.user_id,
    file_id: row.file_id,
    payload: parseJson(row.payload, {}),
    result: parseJson(row.result, null),
    error: row.error || null,
    attempts: row.attempts,
    max_attempts: row.max_attempts,
    created_at: row.created_at,
    updated_at: row.updated_at,
    finished_at: row.finished_at || null,
  };
}

/** Compute enqueue. Returns the result of formatJob. Accesses database state. */
async function enqueue({ type, userId = null, fileId = null, payload = {}, maxAttempts = 3, delayMs = 0 }) {
  if (!type) throw new Error('job type required');
  const id = uuidv4();
  const ts = nowIso();
  const available = Date.now() + Math.max(0, Number(delayMs) || 0);
  await db.run(
    `INSERT INTO jobs
       (id, type, status, user_id, file_id, payload, attempts, max_attempts,
        available_at_ms, created_at, updated_at)
     VALUES (?, ?, 'queued', ?, ?, ?, 0, ?, ?, ?, ?)`,
    [
      id,
      type,
      userId,
      fileId,
      JSON.stringify(payload || {}),
      Math.max(1, Number(maxAttempts) || 3),
      available,
      ts,
      ts,
    ]
  );
  return formatJob(await db.get(`SELECT * FROM jobs WHERE id = ?`, [id]));
}

/** Read job. Returns the result of formatJob. Accesses database state. */
async function getJob(id) {
  return formatJob(await db.get(`SELECT * FROM jobs WHERE id = ?`, [id]));
}

/**
 * Atomically claim the next queued job.
 * @returns {Promise<object|null>}
 */
async function claimNext(workerId, { types = null } = {}) {
  const wid = workerId || `worker-${process.pid}`;
  const now = Date.now();
  const ts = nowIso();

  let typeFilter = '';
  const params = [wid, now, ts, now];
  if (Array.isArray(types) && types.length) {
    typeFilter = ` AND type IN (${types.map(/** Build the formatted text. */ () => '?').join(',')})`;
    params.push(...types);
  }

  // Do not claim a second Flow run while another run of the same automation
  // is active. A partial unique index is the final guard for competing workers:
  // both can initially see no active job, but only one UPDATE may succeed.
  try {
    const row = await db.get(
      `UPDATE jobs SET
         status = 'running',
         locked_by = ?,
         locked_at_ms = ?,
         attempts = attempts + 1,
         updated_at = ?
       WHERE id = (
         SELECT candidate.id FROM jobs AS candidate
         WHERE candidate.status = 'queued' AND candidate.available_at_ms <= ?
         ${typeFilter}
         AND (candidate.type <> 'flow.run' OR NOT EXISTS (
           SELECT 1 FROM jobs AS active
           WHERE active.type = 'flow.run' AND active.status = 'running'
             AND active.payload::jsonb->>'automationId' =
                 candidate.payload::jsonb->>'automationId'
         ))
         ORDER BY candidate.created_at ASC
         FOR UPDATE OF candidate SKIP LOCKED
         LIMIT 1
       )
       RETURNING *`,
      params
    );
    return formatJob(row);
  } catch (error) {
    // Another worker claimed that automation first. Leave the queued job
    // untouched to be claimed by the next normal poll.
    if (error.code === '23505' && error.constraint === 'idx_flow_one_running') return null;
    throw error;
  }
}

/** Complete job id and result. Returns the result of getJob. Accesses database state. */
async function complete(jobId, result, {expectedAttempt}={}) {
  if(result?.status==='waiting')return getJob(jobId);
  const ts = nowIso();
  await db.run(
    `UPDATE jobs SET status = 'succeeded', result = ?, error = NULL,
       -- Flow run payloads can contain complete customer requests. Clear
       -- successful inputs atomically with completion, while retaining the
       -- automation ID, delivery identity and retry lineage needed for history
       -- and both unique deduplication indexes. jsonb_exists avoids the DB
       -- wrapper interpreting the JSON key operator as a bind placeholder.
       -- Delivery keys are metadata,
       -- not trigger input; removing them would permit successful redelivery.
       -- Other job types keep their existing payload contract.
       payload = CASE WHEN type = 'flow.run'
         THEN (jsonb_build_object('automationId', payload::jsonb->>'automationId')
           || CASE WHEN jsonb_exists(payload::jsonb, 'retryOf')
             THEN jsonb_build_object('retryOf', payload::jsonb->>'retryOf')
             ELSE '{}'::jsonb END
           || CASE WHEN jsonb_exists(payload::jsonb, 'idempotencyKey')
             THEN jsonb_build_object('idempotencyKey', payload::jsonb->>'idempotencyKey')
             ELSE '{}'::jsonb END)::text
         ELSE payload END,
       locked_by = NULL, locked_at_ms = NULL, finished_at = ?, updated_at = ?
     WHERE id = ? AND status = 'running'${expectedAttempt===undefined?'':' AND attempts = ?'}`,
    [JSON.stringify(result == null ? {} : result), ts, ts, jobId,...(expectedAttempt===undefined?[]:[expectedAttempt])]
  );
  return getJob(jobId);
}

/** Compute fail. Returns the result of getJob. Accesses database state. */
async function fail(jobId, errorMessage, { retry = true, retryDelayMs = 5000, trace = null, expectedAttempt } = {}) {
  const job = await db.get(`SELECT * FROM jobs WHERE id = ?`, [jobId]);
  if (!job) return null;

  const ts = nowIso();
  // Flow errors may include provider responses; keep raw messages out of jobs.
  const msg = job.type === 'flow.run' ? flowSafeErrors.genericError(errorMessage)
    : String(errorMessage || 'Job failed').slice(0, 2000);
  const canRetry = retry && Number(job.attempts) < Number(job.max_attempts);

  if (canRetry) {
    await db.run(
      `UPDATE jobs SET status = 'queued', error = ?, locked_by = NULL, locked_at_ms = NULL,
         available_at_ms = ?, updated_at = ?
       WHERE id = ? AND status = 'running'${expectedAttempt===undefined?'':' AND attempts = ?'}`,
      [msg, Date.now() + Math.max(0, retryDelayMs), ts, jobId,...(expectedAttempt===undefined?[]:[expectedAttempt])]
    );
  } else {
    // Store a bounded, payload-free diagnostic trace on terminal failures.
    // Do not persist snapshots or raw workflow input from error objects.
    const safeTrace = trace && typeof trace === 'object'
      ? JSON.stringify(job.type === 'flow.run'
        ? flowSafeErrors.safeTrace(trace)
        : {status:'failed',events:Array.isArray(trace.events)?trace.events.slice(0,300):[]})
      : null;
    await db.run(
      `UPDATE jobs SET status = 'failed', error = ?, result = ?,
         locked_by = NULL, locked_at_ms = NULL, finished_at = ?, updated_at = ?
       WHERE id = ? AND status = 'running'${expectedAttempt===undefined?'':' AND attempts = ?'}`,
      [msg, safeTrace, ts, ts, jobId,...(expectedAttempt===undefined?[]:[expectedAttempt])]
    );
  }
  return getJob(jobId);
}

/**
 * Mark abandoned Flow executions failed without retrying external side effects.
 *
 * The worker heartbeat is authoritative: a job is only abandoned after its
 * lock has aged beyond the grace period AND its owning worker has stopped or
 * stopped reporting heartbeats. A live worker is never interrupted by this
 * cleanup, even if a legitimate workflow takes longer than expected.
 *
 * This is deliberately Flow-only. Other job types have different recovery
 * contracts, and replaying a partially completed automation can send duplicate
 * messages or create duplicate records in third-party services.
 *
 * @returns {Promise<number>} Number of executions moved to failed.
 */
async function failOrphanedFlowJobs({
  nowMs = Date.now(),
  graceMs = 5 * 60 * 1000,
  heartbeatMs = 45 * 1000,
} = {}) {
  const age = Math.max(60 * 1000, Number(graceMs) || 5 * 60 * 1000);
  const heartbeatAge = Math.max(10 * 1000, Number(heartbeatMs) || 45 * 1000);
  const staleBefore = new Date(nowMs - heartbeatAge).toISOString();
  const ts = nowIso();

  // Row locks and the final status predicate prevent a concurrent worker from
  // completing the same job after recovery already moved it out of "running".
  const rows = await db.all(`
    UPDATE jobs AS j
       SET status = 'failed',
           error = 'Worker disconnected before completion. Review effects before retrying.',
           finished_at = ?, updated_at = ?,
           locked_at_ms = NULL, locked_by = NULL
     WHERE j.type = 'flow.run'
       AND j.status = 'running'
       AND j.locked_at_ms IS NOT NULL
       AND j.locked_at_ms < ?
       AND NOT EXISTS (
         SELECT 1 FROM flow_worker_heartbeats AS h
         WHERE h.worker_id = j.locked_by
           AND h.stopped = FALSE
           AND h.updated_at > ?::timestamptz
       )
     RETURNING j.id`,
    [ts, ts, nowMs - age, staleBefore]
  );
  return rows.length;
}

/** Compute summary. Returns out. Accesses database state. */
async function summary() {
  const rows = await db.all(
    `SELECT status, COUNT(*)::int AS n FROM jobs GROUP BY status`
  );
  const out = { queued: 0, running: 0, succeeded: 0, failed: 0, cancelled: 0, waiting: 0 };
  for (const r of rows) {
    if (out[r.status] != null) out[r.status] = r.n;
  }
  return out;
}

/** Compute inline enabled. */
function inlineEnabled() {
  return process.env.JOBS_INLINE === '1' || process.env.JOBS_INLINE === 'true';
}

module.exports = {
  STATUSES,
  enqueue,
  getJob,
  claimNext,
  complete,
  fail,
  summary,
  failOrphanedFlowJobs,
  formatJob,
  inlineEnabled,
};
