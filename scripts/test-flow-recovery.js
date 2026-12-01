'use strict';

/**
 * Validate orphaned Flow job recovery with a mocked database.
 *
 * Real third-party actions are deliberately excluded: this test verifies that
 * recovery never enqueues a replacement job and never changes non-Flow jobs.
 */
const assert = require('node:assert/strict');
const Module = require('node:module');

const calls = [];
const fakeDb = {
  async all(sql, params) {
    calls.push({ sql, params });
    return [{ id: 'orphan-job-1' }, { id: 'orphan-job-2' }];
  }
};

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  const modulePath = parent?.filename?.replaceAll('\\', '/') || '';
  if (modulePath.endsWith('/src/lib/jobs.js') && request === './db') return fakeDb;
  if (modulePath.endsWith('/src/lib/jobs.js') && request === 'uuid') {
    return { v4: () => 'test-uuid' };
  }
  return originalLoad.call(this, request, parent, isMain);
};
let jobs;
try { jobs = require('../src/lib/jobs'); }
finally { Module._load = originalLoad; }

async function main() {
  const count = await jobs.failOrphanedFlowJobs({
    nowMs: 1_800_000_000_000,
    graceMs: 300_000,
    heartbeatMs: 45_000
  });
  assert.equal(count, 2);
  assert.equal(calls.length, 1);

  const {sql, params} = calls[0];
  assert.match(sql, /j\.type = 'flow\.run'/);
  assert.match(sql, /j\.status = 'running'/);
  assert.match(sql, /j\.locked_at_ms < \?/);
  assert.match(sql, /NOT EXISTS[\s\S]*flow_worker_heartbeats/);
  assert.match(sql, /h\.stopped = FALSE/);
  assert.match(sql, /h\.updated_at > \?::timestamptz/);
  assert.match(sql, /RETURNING j\.id/);
  assert.match(sql, /status = 'failed'/);
  assert.doesNotMatch(sql, /INSERT INTO jobs|status = 'queued'/);
  assert.equal(params[2], 1_799_999_700_000);
  assert.equal(params[3], '2027-01-15T07:59:15.000Z');

  const fs = require('node:fs');
  const path = require('node:path');
  const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const source = read('src/lib/jobs.js');
  const worker = read('src/worker.js');
  for (const pattern of [
    /WHERE id = \? AND status = 'running'/,
    /failOrphanedFlowJobs/,
    /Worker disconnected before completion/
  ]) assert.match(source, pattern);
  assert.match(worker, /setInterval\(recoverOrphans, 60000\)/);
  assert.match(worker, /clearInterval\(recoveryTimer\)/);
  console.log('MORE Flow crashed-worker recovery checks passed.');
}
main().catch(err => { console.error(err); process.exitCode = 1; });
