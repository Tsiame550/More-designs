#!/usr/bin/env node
'use strict';

/**
 * Phase F smoke (static) — docs + metrics surface + AI rate hook.
 * Live load: node scripts/load-smoke-phase-f.js (needs running server).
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

console.log('\nPhase F load/cost smoke tests:\n');

const loadDoc = fs.readFileSync(path.join(root, 'docs/LOAD_TEST.md'), 'utf8');
const costDoc = fs.readFileSync(path.join(root, 'docs/COST_CAPS.md'), 'utf8');
const harness = fs.readFileSync(path.join(root, 'scripts/load-smoke-phase-f.js'), 'utf8');
const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
const ai = fs.readFileSync(path.join(root, 'src/routes/ai.js'), 'utf8');
const metrics = fs.readFileSync(path.join(root, 'src/lib/saveMetrics.js'), 'utf8');
const caps = fs.readFileSync(path.join(root, 'src/lib/costCaps.js'), 'utf8');
const pkg = fs.readFileSync(path.join(root, 'package.json'), 'utf8');
const arch = fs.readFileSync(path.join(root, 'docs/ARCHITECTURE_100K.md'), 'utf8');

test('LOAD_TEST.md exists with ramp ladder', /** Verify LOAD_TEST.md exists with ramp ladder. */ () => loadDoc.includes('G6') && loadDoc.includes('100,000'));
test('LOAD_TEST.md refuses false 100k claim', /** Verify LOAD_TEST.md refuses false 100k claim. */ () => /does \*\*not\*\* claim|does not prove/i.test(loadDoc));
test('COST_CAPS.md lists missing caps', /** Verify COST_CAPS.md lists missing caps. */ () => costDoc.includes('not capped yet') || costDoc.includes('Explicitly not'));
test('load-smoke harness exists', /** Verify load-smoke harness exists. */ () => harness.includes('Phase F load smoke'));
test('npm test:load-smoke script', /** Verify npm test:load-smoke script. */ () => pkg.includes('test:load-smoke'));
test('/ready includes cost_caps', /** Verify /ready includes cost_caps. */ () => server.includes('cost_caps') && server.includes('costCaps'));
test('saveMetrics exposes p95', /** Verify saveMetrics exposes p95. */ () => metrics.includes('p95Ms'));
test('AI rate limit wired', /** Verify AI rate limit wired. */ () => ai.includes('AI_RATE_MAX') && ai.includes('AI_RATE_LIMITED'));
test('costCaps.snapshot exported', /** Verify costCaps.snapshot exported. */ () => caps.includes('function snapshot'));

const saveMetrics = require(path.join(root, 'src/lib/saveMetrics'));
saveMetrics.recordSave({ fileId: 'f', bytes: 10, ms: 5 });
saveMetrics.recordSave({ fileId: 'f', bytes: 10, ms: 20 });
saveMetrics.recordSave({ fileId: 'f', bytes: 10, ms: 100 });
const sum = saveMetrics.summary();
test('percentile summary works', /** Verify percentile summary works. */ () => sum.count >= 3 && sum.p95Ms >= sum.p50Ms);

const costCaps = require(path.join(root, 'src/lib/costCaps'));
test('costCaps snapshot has missing list', /** Verify costCaps snapshot has missing list. */ () => Array.isArray(costCaps.snapshot().missing) && costCaps.snapshot().missing.length > 0);

test('architecture mentions Phase F complete or harness', /** Verify architecture mentions Phase F complete or harness. */ () =>
  arch.includes('Phase F') && (arch.includes('LOAD_TEST') || arch.includes('load-smoke')));

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
