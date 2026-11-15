/**
 * Background worker process (Phase D).
 *
 *   npm run worker
 *   node src/worker.js
 *
 * Requires DATABASE_URL (same as API). Processes studio.pdf + deploy.* jobs.
 */

'use strict';

require('dotenv').config();

const db = require('./lib/db');
const jobs = require('./lib/jobs');
const { runHandler } = require('./jobs/handlers');
const flowAutomations = require('./lib/flowAutomations');
const apiCredentials = require('./lib/flowApiCredentials');
const airtableTriggers = require('./lib/flowAirtableTriggers');
const bulk=require('./lib/flowBulk');
const workerHealth = require('./lib/flowWorkerHealth');
const admission = require('./lib/flowAdmission');

const POLL_MS = parseInt(process.env.JOBS_POLL_MS || '1500', 10);
const CONCURRENCY = Math.max(1, parseInt(process.env.JOBS_CONCURRENCY || '1', 10));
const WORKER_ID = process.env.JOBS_WORKER_ID || `worker-${process.pid}-${Date.now().toString(36)}`;

let _active = 0;
let _stopping = false;

/** Compute process one. */
async function processOne(job) {
  console.log(`[worker] start ${job.type} ${job.id} attempt=${job.attempts}`);
  try {
    const result = await runHandler(job);
    if(result?.status==='waiting'){console.log(`[worker] waiting flow ${job.id}`);return;}
    await jobs.complete(job.id, result,{expectedAttempt:job.attempts});
    console.log(`[worker] ok ${job.type} ${job.id}`);
  } catch (err) {
    // Provider error strings can contain private data. Do not emit them to
    // server logs for Flow runs, even if a handler fails before execution.
    console.error(`[worker] fail ${job.type} ${job.id}:`,
      job.type === 'flow.run' ? 'Flow execution failed; inspect safe run history' : err.message);
    // Preserve the executed step sequence if this is a Flow failure; never
    // replay provider writes automatically after an ambiguous failure.
    await jobs.fail(job.id, err.message, { retry: true, trace: err.flowTrace || null, expectedAttempt:job.attempts });
  }
}

/** Compute tick. */
async function tick() {
  if (_stopping) return;
  while (_active < CONCURRENCY && !_stopping) {
    const job = await jobs.claimNext(WORKER_ID);
    if (!job) break;
    _active += 1;
    processOne(job).finally(/** Finish the tick operation; reset _active. */ () => { _active -= 1; });
  }
}

/** Run this module’s main workflow. Accesses database state. */
async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('[worker] DATABASE_URL is required');
    process.exit(1);
  }
  await db.init({ handleSignals: false });
  await flowAutomations.init();
  await apiCredentials.init();
  await airtableTriggers.init();
  await workerHealth.init();
  await workerHealth.heartbeat(WORKER_ID,CONCURRENCY);
  console.log(`[worker] ready id=${WORKER_ID} concurrency=${CONCURRENCY} poll=${POLL_MS}ms`);

  // Persist liveness independently from the job polling loop.
  const healthTimer = setInterval(() => {
    workerHealth.heartbeat(WORKER_ID,CONCURRENCY)
      .catch(err => console.error('[worker heartbeat]',err.message));
  }, 10000);

  // Recover only jobs whose worker heartbeat has disappeared. Never replay a
  // partially executed Flow automatically: downstream actions may have succeeded.
  const recoverOrphans = () => jobs.failOrphanedFlowJobs()
    .then(count => { if (count) console.warn('[flow] recovered orphaned jobs:', count); })
    .catch(err => console.error('[flow recovery]', err.message));
  const recoveryTimer = setInterval(recoverOrphans, 60000);
  recoverOrphans();

  // Only rate buckets from older windows are removed. Current and previous
  // minute records remain available for diagnostics and deduplication rules.
  const pruneRateBuckets = () => admission.cleanup()
    .catch(err => console.error('[flow rate cleanup]',err.message));
  const rateCleanupTimer = setInterval(pruneRateBuckets, 10 * 60 * 1000);
  pruneRateBuckets();

  let emailPoll=null;
  const pollEmail=()=>{if(_stopping||emailPoll)return;emailPoll=require('./lib/flowEmailTasks').pollDue(3,{shouldStop:()=>_stopping}).catch(()=>console.error('[email automation] Check could not finish; saved progress retained')).finally(()=>{emailPoll=null;});};
  const emailTimer=setInterval(pollEmail,15000);pollEmail();
  let bulkPoll=null,pausePoll=null;
  const pollPauses=()=>{if(_stopping||pausePoll||emailPoll)return;pausePoll=require('./lib/flowPauses').tick().then(()=>require('./lib/flowRecovery').cleanup()).catch(()=>console.error('[flow pauses] Timer check failed; continuations retained')).finally(()=>{pausePoll=null;});};
  const pauseTimer=setInterval(pollPauses,1000);pollPauses();
  const pollBulk=()=>{if(_stopping||bulkPoll||pausePoll||emailPoll)return;bulkPoll=require('./lib/flowBulkSources').pollDue().then(()=>bulk.dispatchDue()).catch(()=>console.error('[flow bulk] Dispatch failed; pending items retained')).finally(()=>{bulkPoll=null;});};
  const bulkTimer=setInterval(pollBulk,1000);pollBulk();

  const scheduler = setInterval(() => {
    flowAutomations.dispatchDue().catch(err => console.error('[flow scheduler]', err.message));
  }, 15000);
  flowAutomations.dispatchDue().catch(err => console.error('[flow scheduler]', err.message));

  let triggerPoll=null;
  const pollTriggers=()=>{
    if(_stopping||triggerPoll)return;
    triggerPoll=airtableTriggers.pollDue(3,{shouldStop:()=>_stopping})
      .catch(()=>console.error('[flow trigger] Polling could not finish; saved positions are retained'))
      .finally(()=>{triggerPoll=null;});
  };
  const triggerTimer=setInterval(pollTriggers,15000);
  pollTriggers();

  const loop = setInterval(/** Defer tick.catch and tick until this scheduled callback. */ () => {
    tick().catch(/** Handle a rejected main operation. */ (err) => console.error('[worker] tick error:', err.message));
  }, POLL_MS);

  tick().catch(/** Ignore this rejected optional operation. */ () => {});

  const shutdown = /** Compute shutdown. Accesses database state. */ async () => {
    if (_stopping) return;
    _stopping = true;
    clearInterval(loop);
    clearInterval(scheduler);
    clearInterval(bulkTimer);
    clearInterval(pauseTimer);
    clearInterval(emailTimer);
    clearInterval(triggerTimer);
    clearInterval(healthTimer);
    clearInterval(recoveryTimer);
    clearInterval(rateCleanupTimer);
    console.log('[worker] shutting down…');
    const waitUntil = Date.now() + 30000;
    while ((_active > 0||triggerPoll||bulkPoll||pausePoll||emailPoll) && Date.now() < waitUntil) {
      await new Promise(/** Connect completion and rejection for the main promise. */ (r) => setTimeout(r, 200));
    }
    try { await workerHealth.markStopped(WORKER_ID); }
    catch(err) { console.error('[worker shutdown heartbeat]',err.message); }
    await db.flushNow();
    await db.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch(/** Handle a rejected worker operation; run process.exit. */ (err) => {
  console.error('[worker] fatal:', err);
  process.exit(1);
});
