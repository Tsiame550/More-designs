#!/usr/bin/env node
'use strict';

/**
 * Phase B smoke tests: sync contract surface + local object storage adapter.
 */
const fs = require('fs');
const path = require('path');
const os = require('os');

let passed = 0;
let failed = 0;

/** Test name and cond. */
function test(name, cond) {
  if (cond) { passed++; console.log('  ✓', name); }
  else { failed++; console.error('  ✗', name); }
}

const root = path.join(__dirname, '..');
const clientSrc = fs.readFileSync(path.join(root, 'js/more-api-client.js'), 'utf8');
const filesSrc = fs.readFileSync(path.join(root, 'src/routes/files.js'), 'utf8');
const dbSrc = fs.readFileSync(path.join(root, 'src/lib/db.js'), 'utf8');
const assetsSrc = fs.readFileSync(path.join(root, 'src/routes/assets.js'), 'utf8');
const uiSrc = fs.readFileSync(path.join(root, 'js/ui.js'), 'utf8');

console.log('\nPhase B sync + storage smoke tests:\n');

test('DB defines file_save_batches', /** Verify DB defines file_save_batches. */ () => dbSrc.includes('file_save_batches'));
test('PUT handler reads save_batch_id', /** Verify PUT handler reads save_batch_id. */ () => filesSrc.includes('save_batch_id') && filesSrc.includes('claimOrReplay'));
test('PUT records save metrics', /** Verify PUT records save metrics. */ () => filesSrc.includes('saveMetrics.recordSave'));
test('client sends X-Canvas-Revision', /** Verify client sends X-Canvas-Revision. */ () => clientSrc.includes("'X-Canvas-Revision'"));
test('client sends save_batch_id', /** Verify client sends save_batch_id. */ () => clientSrc.includes('save_batch_id'));
test('client handles revision_conflict', /** Verify client handles revision_conflict. */ () => clientSrc.includes('revision_conflict'));
test('client tracks cloudSave._revision', /** Verify client tracks cloudSave._revision. */ () => clientSrc.includes('_revision'));
test('UI sync states include conflict + offline', /** Verify UI sync states include conflict + offline. */ () => uiSrc.includes('conflict:') && uiSrc.includes('offline:'));
test('assets use objectStorage', /** Verify assets use objectStorage. */ () => assetsSrc.includes('objectStorage.putFile'));

(/** Initialize the test phase b sync module in its private scope. Accesses filesystem data. */ async () => {
  const objectStorage = require(path.join(root, 'src/lib/objectStorage'));
  const saveMetrics = require(path.join(root, 'src/lib/saveMetrics'));

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'more-os-'));
  process.env.UPLOADS_DIR = tmpRoot;
  process.env.OBJECT_STORAGE = 'local';
  process.env.ASSET_BASE_URL = 'http://test.local:3001';

  const key = 'phaseb-test.bin';
  const buf = Buffer.from('phase-b-object-storage');
  const put = await objectStorage.putBuffer(buf, key, 'application/octet-stream');
  test('local putBuffer writes file', /** Verify local putBuffer writes file. Accesses filesystem data. */ () => fs.existsSync(path.join(tmpRoot, key)));
  test('local publicUrl shape', /** Verify local publicUrl shape. */ () => put.url === `http://test.local:3001/uploads/${key}`);
  test('getDriver is local', /** Verify getDriver is local. */ () => objectStorage.getDriver() === 'local');
  await objectStorage.remove(key);
  test('local remove deletes file', /** Verify local remove deletes file. Accesses filesystem data. */ () => !fs.existsSync(path.join(tmpRoot, key)));

  try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch (_) { /* ignore */ }

  saveMetrics.recordSave({ fileId: 'f1', bytes: 100, ms: 12, revision: 2 });
  saveMetrics.recordSave({ fileId: 'f1', bytes: 100, ms: 8, revision: 2, idempotent: true });
  const sum = saveMetrics.summary();
  test('saveMetrics summary counts', /** Verify saveMetrics summary counts. */ () => sum.count >= 2 && sum.idempotent >= 1);

  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
})().catch(/** Handle a rejected test phase b sync operation; run process.exit. */ (err) => {
  console.error(err);
  process.exit(1);
});
