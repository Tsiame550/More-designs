/**
 * Postgres-backed job queue (Phase D).
 * No Redis — claim via UPDATE … FOR UPDATE SKIP LOCKED.
 */

'use strict';

const { v4: uuidv4 } = require('uuid');
const db = require('./db');

const STATUSES = ['queued', 'running', 'succeeded', 'failed', 'cancelled'];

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

  // Nested SELECT … FOR UPDATE SKIP LOCKED is the multi-worker safe claim.
  const row = await db.get(
    `UPDATE jobs SET
       status = 'running',
       locked_by = ?,
       locked_at_ms = ?,
       attempts = attempts + 1,
       updated_at = ?
     WHERE id = (
       SELECT id FROM jobs
       WHERE status = 'queued' AND available_at_ms <= ?
       ${typeFilter}
       ORDER BY created_at ASC
       FOR UPDATE SKIP LOCKED
       LIMIT 1
     )
     RETURNING *`,
    params
  );
  return formatJob(row);
}

/** Complete job id and result. Returns the result of getJob. Accesses database state. */
async function complete(jobId, result) {
  const ts = nowIso();
  await db.run(
    `UPDATE jobs SET status = 'succeeded', result = ?, error = NULL,
       locked_by = NULL, locked_at_ms = NULL, finished_at = ?, updated_at = ?
     WHERE id = ?`,
    [JSON.stringify(result == null ? {} : result), ts, ts, jobId]
  );
  return getJob(jobId);
}

/** Compute fail. Returns the result of getJob. Accesses database state. */
async function fail(jobId, errorMessage, { retry = true, retryDelayMs = 5000 } = {}) {
  const job = await db.get(`SELECT * FROM jobs WHERE id = ?`, [jobId]);
  if (!job) return null;

  const ts = nowIso();
  const msg = String(errorMessage || 'Job failed').slice(0, 2000);
  const canRetry = retry && Number(job.attempts) < Number(job.max_attempts);

  if (canRetry) {
    await db.run(
      `UPDATE jobs SET status = 'queued', error = ?, locked_by = NULL, locked_at_ms = NULL,
         available_at_ms = ?, updated_at = ?
       WHERE id = ?`,
      [msg, Date.now() + Math.max(0, retryDelayMs), ts, jobId]
    );
  } else {
    await db.run(
      `UPDATE jobs SET status = 'failed', error = ?, locked_by = NULL, locked_at_ms = NULL,
         finished_at = ?, updated_at = ?
       WHERE id = ?`,
      [msg, ts, ts, jobId]
    );
  }
  return getJob(jobId);
}

/** Compute summary. Returns out. Accesses database state. */
async function summary() {
  const rows = await db.all(
    `SELECT status, COUNT(*)::int AS n FROM jobs GROUP BY status`
  );
  const out = { queued: 0, running: 0, succeeded: 0, failed: 0, cancelled: 0 };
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
  formatJob,
  inlineEnabled,
};
