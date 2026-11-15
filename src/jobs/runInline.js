/**
 * Force-run a job on the API process (JOBS_INLINE=1).
 */

'use strict';

const db = require('../lib/db');
const jobs = require('../lib/jobs');
const { runHandler } = require('./handlers');

/** Compute now iso. Returns the transformed text. */
function nowIso() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Compute run job by id. Returns the result of jobs.fail. Accesses database state. */
async function runJobById(jobId, workerId = 'inline') {
  const existing = await jobs.getJob(jobId);
  if (!existing) throw new Error('Job not found');
  if (['succeeded','failed','waiting','cancelled'].includes(existing.status)) return existing;

  const row = await db.get(
    `UPDATE jobs SET status = 'running', locked_by = ?, locked_at_ms = ?,
       attempts = attempts + 1, updated_at = ?
     WHERE id = ? AND status='queued'
     RETURNING *`,
    [workerId, Date.now(), nowIso(), jobId]
  );
  if(!row)return jobs.getJob(jobId);
  const job = jobs.formatJob(row);

  try {
    const result = await runHandler(job);
    return jobs.complete(job.id, result,{expectedAttempt:job.attempts});
  } catch (err) {
    return jobs.fail(job.id, err.message, { retry: false, expectedAttempt:job.attempts });
  }
}

module.exports = { runJobById };
