/**
 * Background worker process (Phase D).
 *
 *   npm run worker
 *   node src/worker.js
 *
 * Requires DATABASE_URL (same as API). Processes megstudio.pdf + deploy.* jobs.
 */

'use strict';

require('dotenv').config();

const db = require('./lib/db');
const jobs = require('./lib/jobs');
const { runHandler } = require('./jobs/handlers');

const POLL_MS = parseInt(process.env.JOBS_POLL_MS || '1500', 10);
const CONCURRENCY = Math.max(1, parseInt(process.env.JOBS_CONCURRENCY || '1', 10));
const WORKER_ID = process.env.JOBS_WORKER_ID || `worker-${process.pid}-${Date.now().toString(36)}`;

let _active = 0;
let _stopping = false;

async function processOne(job) {
  console.log(`[worker] start ${job.type} ${job.id} attempt=${job.attempts}`);
  try {
    const result = await runHandler(job);
    await jobs.complete(job.id, result);
    console.log(`[worker] ok ${job.type} ${job.id}`);
  } catch (err) {
    console.error(`[worker] fail ${job.type} ${job.id}:`, err.message);
    await jobs.fail(job.id, err.message, { retry: true });
  }
}

async function tick() {
  if (_stopping) return;
  while (_active < CONCURRENCY && !_stopping) {
    const job = await jobs.claimNext(WORKER_ID);
    if (!job) break;
    _active += 1;
    processOne(job).finally(() => { _active -= 1; });
  }
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('[worker] DATABASE_URL is required');
    process.exit(1);
  }
  await db.init();
  console.log(`[worker] ready id=${WORKER_ID} concurrency=${CONCURRENCY} poll=${POLL_MS}ms`);

  const loop = setInterval(() => {
    tick().catch((err) => console.error('[worker] tick error:', err.message));
  }, POLL_MS);

  tick().catch(() => {});

  const shutdown = async () => {
    if (_stopping) return;
    _stopping = true;
    clearInterval(loop);
    console.log('[worker] shutting down…');
    const waitUntil = Date.now() + 30000;
    while (_active > 0 && Date.now() < waitUntil) {
      await new Promise((r) => setTimeout(r, 200));
    }
    await db.flushNow();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[worker] fatal:', err);
  process.exit(1);
});
