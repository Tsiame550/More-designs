'use strict';
// MORE Flow worker heartbeat and scoped queue diagnostics.
// A stale running job is never automatically replayed: doing so could duplicate
// outbound API requests or Slack messages.
const db = require('./db');
const HEARTBEAT_STALE_MS = 45000;
const JOB_STALE_MS = 5*60*1000;

async function init() {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS flow_worker_heartbeats (
      worker_id TEXT PRIMARY KEY,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      stopped BOOLEAN NOT NULL DEFAULT FALSE,
      concurrency INTEGER NOT NULL DEFAULT 1
    );
  `);
}

async function heartbeat(workerId, concurrency) {
  await db.run(`INSERT INTO flow_worker_heartbeats(worker_id,updated_at,stopped,concurrency)
    VALUES (?,NOW(),FALSE,?)
    ON CONFLICT(worker_id) DO UPDATE SET updated_at=NOW(),stopped=FALSE,concurrency=EXCLUDED.concurrency`,
  [workerId,concurrency]);
}

async function markStopped(workerId) {
  await db.run('UPDATE flow_worker_heartbeats SET stopped=TRUE, updated_at=NOW() WHERE worker_id=?',[workerId]);
}

async function health(userId, automationId) {
  // Lookup is restricted to an automation belonging to the authenticated user.
  const owned = await db.get('SELECT id FROM flow_automations WHERE id=? AND user_id=?',[automationId,userId]);
  if (!owned) return null;
  // A freshly installed server may not have a worker table yet.
  const table = await db.get("SELECT to_regclass('public.flow_worker_heartbeats') AS name");
  const heartbeat = table?.name ? await db.get(`SELECT worker_id,updated_at,stopped,concurrency
    FROM flow_worker_heartbeats ORDER BY updated_at DESC LIMIT 1`) : null;
  const ageMs = heartbeat ? Date.now()-new Date(heartbeat.updated_at).getTime() : null;
  const online = !!heartbeat && !heartbeat.stopped &&
    Number.isFinite(ageMs) && ageMs>=0 && ageMs<HEARTBEAT_STALE_MS;
  const stats = await db.get(`SELECT
    COUNT(*) FILTER (WHERE status='queued')::int AS queued,
    COUNT(*) FILTER (WHERE status='running')::int AS running,
    COUNT(*) FILTER (WHERE status='failed')::int AS failed,
    COUNT(*) FILTER (WHERE status='succeeded')::int AS succeeded,
    COUNT(*) FILTER (WHERE status='running'
      AND locked_at_ms IS NOT NULL AND locked_at_ms < ?)::int AS stalled
    FROM jobs WHERE user_id=? AND type='flow.run'
    AND payload::jsonb->>'automationId'=?`,
    [Date.now()-JOB_STALE_MS,userId,automationId]);
  return {
    worker:{status:online?'online':'offline',last_seen:heartbeat?.updated_at||null,
      concurrency:online?Number(heartbeat.concurrency):0},
    queue:{queued:Number(stats?.queued||0),running:Number(stats?.running||0),
      failed:Number(stats?.failed||0),succeeded:Number(stats?.succeeded||0),
      stalled:Number(stats?.stalled||0)},
    stale_after_seconds:JOB_STALE_MS/1000
  };
}

module.exports={init,heartbeat,markStopped,health};
