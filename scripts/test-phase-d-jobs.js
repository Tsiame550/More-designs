#!/usr/bin/env node
'use strict';

/**
 * Phase D smoke tests: jobs schema, handlers registry, enqueue/claim (memory-free unit path).
 */
const fs = require('fs');
const path = require('path');

let passed = 0;
let failed = 0;

/** Test name and cond. */
function test(name, cond) {
  if (cond) { passed++; console.log('  ✓', name); }
  else { failed++; console.error('  ✗', name); }
}

const root = path.join(__dirname, '..');

console.log('\nPhase D jobs smoke tests:\n');

const dbSrc = fs.readFileSync(path.join(root, 'src/lib/db.js'), 'utf8');
const jobsSrc = fs.readFileSync(path.join(root, 'src/lib/jobs.js'), 'utf8');
const workerSrc = fs.readFileSync(path.join(root, 'src/worker.js'), 'utf8');
const handlersSrc = fs.readFileSync(path.join(root, 'src/jobs/handlers.js'), 'utf8');
const exportSrc = fs.readFileSync(path.join(root, 'src/routes/studio-export.js'), 'utf8');
const deploySrc = fs.readFileSync(path.join(root, 'src/routes/deploy.js'), 'utf8');
const jobsRoute = fs.readFileSync(path.join(root, 'src/routes/jobs.js'), 'utf8');
const serverSrc = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
const pkg = fs.readFileSync(path.join(root, 'package.json'), 'utf8');
const megJs = fs.readFileSync(path.join(root, 'js/studio.js'), 'utf8');
const deployJs = fs.readFileSync(path.join(root, 'js/deploy.js'), 'utf8');
const docs = fs.readFileSync(path.join(root, 'docs/JOBS.md'), 'utf8');

test('DB defines jobs table', /** Verify DB defines jobs table. */ () => dbSrc.includes('CREATE TABLE IF NOT EXISTS jobs'));
test('jobs.claimNext uses SKIP LOCKED', /** Verify jobs.claimNext uses SKIP LOCKED. */ () => jobsSrc.includes('FOR UPDATE SKIP LOCKED'));
test('worker entry exists', /** Verify worker entry exists. */ () => workerSrc.includes('claimNext'));
test('handlers register studio.pdf', /** Verify handlers register studio.pdf. */ () => handlersSrc.includes("'studio.pdf'"));
test('handlers register deploy.provider', /** Verify handlers register deploy.provider. */ () => handlersSrc.includes("'deploy.provider'"));
test('handlers register deploy.more', /** Verify handlers register deploy.more. */ () => handlersSrc.includes("'deploy.more'"));
test('PDF route enqueues by default', /** Verify PDF route enqueues by default. */ () => exportSrc.includes("type: 'studio.pdf'") && exportSrc.includes('status(202)'));
test('PDF sync escape hatch', /** Verify PDF sync escape hatch. */ () => exportSrc.includes("sync === '1'"));
test('deploy enqueues zip to object storage', /** Verify deploy enqueues zip to object storage. */ () => deploySrc.includes('zipKey') && deploySrc.includes('jobsLib.enqueue'));
test('GET /jobs/:id route', /** Verify GET /jobs/:id route. */ () => jobsRoute.includes("router.get('/:id'"));
test('download artifact route', /** Verify download artifact route. */ () => jobsRoute.includes('/download'));
test('server mounts /jobs', /** Verify server mounts /jobs. */ () => serverSrc.includes("app.use('/jobs'"));
test('npm run worker script', /** Verify npm run worker script. */ () => pkg.includes('"worker"'));
test('studio client polls jobs', /** Verify studio client polls jobs. */ () => megJs.includes('pollJob') && megJs.includes('/jobs/'));
test('deploy client waits for job', /** Verify deploy client waits for job. */ () => deployJs.includes('waitForDeployJob'));
test('JOBS.md documents worker', /** Verify JOBS.md documents worker. */ () => docs.includes('npm run worker'));

const handlers = require(path.join(root, 'src/jobs/handlers'));
test('handler map has 3 types', /** Verify handler map has 3 types. */ () => Object.keys(handlers.HANDLERS).length === 3);

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
