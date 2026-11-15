'use strict';

/**
 * Admission control for MORE Flow jobs.
 *
 * Every producer locks the same automation row before checking its queue.
 * This makes queue limits safe across API replicas and scheduler workers;
 * process-local counters would not protect a multi-process deployment.
 */
const db = require('./db');

const QUEUE_LIMIT = 100;
const WEBHOOKS_PER_MINUTE = 60;

class AdmissionError extends Error {
  constructor(message, status = 429) {
    super(message);
    this.name = 'AdmissionError';
    this.status = status;
    this.retryAfter = 60;
  }
}

/** Creates one durable rolling minute bucket per workflow and clock minute. */
async function init() {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS flow_webhook_rate (
      automation_id TEXT NOT NULL REFERENCES flow_automations(id) ON DELETE CASCADE,
      minute_bucket BIGINT NOT NULL,
      requests INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (automation_id, minute_bucket)
    );
    CREATE INDEX IF NOT EXISTS idx_flow_webhook_rate_minute
      ON flow_webhook_rate(minute_bucket);
  `);
}

/** Lock the automation row to serialize admissions from every producer. */
async function lock(tx, automationId) {
  const row = await tx.get('SELECT id FROM flow_automations WHERE id=? FOR UPDATE', [automationId]);
  if (!row) throw new AdmissionError('Automation not found', 404);
}

/** Count queued and running jobs, not completed history. */
async function checkCapacity(tx, automationId) {
  const count = await tx.get(`SELECT COUNT(*)::int AS pending FROM jobs
    WHERE type='flow.run' AND status IN ('queued','running','waiting')
      AND payload::jsonb->>'automationId'=?`, [automationId]);
  if (Number(count?.pending || 0) >= QUEUE_LIMIT) {
    throw new AdmissionError('Automation queue is full. Retry later.');
  }
}

/**
 * Uses a database minute bucket, not per-process memory. The caller already
 * holds the automation row lock so checking and incrementing cannot race.
 * The bucket is incremented only for a NEW webhook, not a duplicate delivery.
 */
async function countWebhook(tx, automationId, now = Date.now()) {
  const minute = Math.floor(now / 60000);
  const result = await tx.get(`INSERT INTO flow_webhook_rate
      (automation_id,minute_bucket,requests) VALUES (?,?,1)
      ON CONFLICT (automation_id,minute_bucket)
      DO UPDATE SET requests=flow_webhook_rate.requests+1
      WHERE flow_webhook_rate.requests < ?
      RETURNING requests`,
    [automationId,minute,WEBHOOKS_PER_MINUTE]);
  if (!result) throw new AdmissionError('Webhook rate limit exceeded. Retry later.');
}

/**
 * Calls a producer inside the same database transaction as all admission
 * checks. Duplicate keys bypass admission so redelivery doesn't consume a
 * quota or create another job.
 */
async function admit({ automationId, kind = 'manual', duplicateKey = null, operation, tx = null }) {
  const perform = async connection => {
    if (!tx) await lock(connection, automationId);
    if (duplicateKey != null) {
      const duplicate = await connection.get(`SELECT id FROM jobs
        WHERE type='flow.run' AND payload::jsonb->>'automationId'=?
          AND payload::jsonb->>'idempotencyKey'=?`,
        [automationId,duplicateKey]);
      if (duplicate) return { id:duplicate.id, duplicate:true };
    }
    await checkCapacity(connection, automationId);
    if (kind === 'webhook') await countWebhook(connection, automationId);
    return operation(connection);
  };
  return tx ? perform(tx) : db.transaction(perform);
}

/** Prevent unbounded growth without affecting the current or previous bucket. */
async function cleanup() {
  await db.run('DELETE FROM flow_webhook_rate WHERE minute_bucket < ?', [
    Math.floor(Date.now()/60000)-2
  ]);
}

module.exports = { init, admit, checkCapacity, cleanup, AdmissionError, QUEUE_LIMIT, WEBHOOKS_PER_MINUTE };
