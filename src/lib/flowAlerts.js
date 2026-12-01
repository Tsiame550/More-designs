'use strict';

/**
 * Read-only operational alerts evaluated on request. Alerts contain only
 * category, severity, and aggregate counts, never job payloads or raw errors.
 * No email or push notification is implied by this dashboard-only feature.
 */
const db = require('./db');
const workerHealth = require('./flowWorkerHealth');

async function alerts(userId, automationId) {
  const automation=await db.get(
    'SELECT id,enabled FROM flow_automations WHERE id=? AND user_id=?',
    [automationId,userId]
  );
  if (!automation) return null;
  const health=await workerHealth.health(userId,automationId);
  const latest=await db.all(`SELECT status FROM jobs
    WHERE user_id=? AND type='flow.run'
      AND payload::jsonb->>'automationId'=?
      AND status IN ('succeeded','failed')
    ORDER BY finished_at DESC NULLS LAST, created_at DESC LIMIT 3`,
    [userId,automationId]);
  const result=[];
  // Three successive terminal failures indicate a reproducible problem.
  // Queued and running jobs do not break or qualify the failure sequence.
  if (latest.length === 3 && latest.every(job=>job.status === 'failed')) {
    result.push({
      code:'repeated_failures',severity:'warning',
      title:'Three consecutive executions failed',
      detail:'Inspect execution history before retrying. External actions may have completed.'
    });
  }
  // Offline is actionable only if an enabled automation has pending work.
  // An idle, paused automation should never raise a worker-outage warning.
  if (automation.enabled && health?.worker?.status==='offline' &&
      (health?.queue?.queued || 0) > 0) {
    result.push({
      code:'worker_offline',severity:'critical',
      title:'Worker offline with pending executions',
      detail:'Check the background worker. Queued executions will not run until a worker is available.'
    });
  }
  if (health?.limits?.saturated) {
    result.push({
      code:'queue_full',severity:'warning',
      title:'Automation queue at capacity',
      detail:'New executions may receive HTTP 429 until pending work clears.'
    });
  }
  if ((health?.queue?.stalled || 0) > 0) {
    result.push({
      code:'stalled_executions',severity:'warning',
      title:'Stalled executions detected',
      detail:'Review running jobs and external side effects before manually retrying.'
    });
  }
  return {alerts:result,checked_at:new Date().toISOString()};
}

module.exports={alerts};
