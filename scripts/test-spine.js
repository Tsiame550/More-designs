/**
 * test-spine.js — Invisible shared store: tools, envelope, color normalize, ranking.
 */
'use strict';

const assert = require('assert');
const path = require('path');
const spine = require(path.join(__dirname, '../src/lib/spine.js'));

console.log('1) seven ecosystem tools registered…');
['design', 'studio', 'photolab', 'branding', 'motion', 'backend', 'text', 'writer'].forEach(/** Apply assert.ok to this entry. */ function (id) {
  assert.ok(spine.TOOLS[id], 'missing tool ' + id);
});
assert.strictEqual(spine.TOOLS.flowmap.live, false);
assert.ok(spine.TOOLS.codebridge.live);
assert.ok(spine.TOOLS.writer.live);
assert.strictEqual(spine.TOOLS.writer.fileKind, 'writer');
assert.strictEqual(spine.TOOLS.text.fileKind, 'writer');
assert.strictEqual(spine.TOOLS.branding.live, false);
assert.strictEqual(spine.TOOLS.text.live, false);
console.log('   OK');

console.log('2) normalizeColor / normalizeFont…');
assert.strictEqual(spine.normalizeColor('#Abc'), '#aabbcc');
assert.strictEqual(spine.normalizeColor('rgb(255, 0, 0)'), '#ff0000');
assert.strictEqual(spine.normalizeColor('transparent'), null);
assert.strictEqual(spine.normalizeColor('var(--x)'), null);
assert.strictEqual(spine.normalizeFont('  Geist, system-ui  '), 'Geist, system-ui');
assert.strictEqual(spine.normalizeFont(''), null);
assert.strictEqual(spine.normalizeSignalValue('font', 'Fraunces, Georgia, serif'), 'Fraunces, Georgia, serif');
assert.strictEqual(spine.normalizeSignalValue('asset', '  kit-uuid-123  '), 'kit-uuid-123');
assert.strictEqual(spine.normalizeSignalValue('asset', ''), null);
assert.ok(spine.SIGNAL_TYPES.has('asset'));
console.log('   OK');

console.log('3) rankSignals prefers frequency + recency…');
const now = new Date().toISOString();
const old = new Date(Date.now() - 40 * 86400000).toISOString();
const ranked = spine.rankSignals([
  { value: '#111111', count: 1, lastUsed: old },
  { value: '#ff0000', count: 5, lastUsed: now },
  { value: '#00ff00', count: 2, lastUsed: now },
], 2);
assert.strictEqual(ranked[0].value, '#ff0000');
assert.strictEqual(ranked.length, 2);
console.log('   OK');

console.log('4) normalizeEnvelope…');
const env = spine.normalizeEnvelope({ product: 'writer', content: [] }, 'writer');
assert.strictEqual(env.schemaVersion, 1);
assert.ok(Array.isArray(env.assetIds));
assert.strictEqual(env.product, 'writer');
assert.strictEqual(env.schemaVersion, 1);
assert.ok(Array.isArray(env.assetIds));
assert.strictEqual(env.brandKitId, null);
const empty = spine.normalizeEnvelope(null, 'design');
assert.strictEqual(empty.product, 'design');
const withKit = spine.normalizeEnvelope({ product: 'design', brandKitId: 'kit-abc', tokens: {} }, 'design');
assert.strictEqual(withKit.brandKitId, 'kit-abc');
const withAssets = spine.normalizeEnvelope({ product: 'design', assetIds: ['a1'] }, 'design');
assert.deepStrictEqual(withAssets.assetIds, ['a1']);
console.log('   OK');

console.log('5) client spine exports asset helpers…');
{
  const fs = require('fs');
  const src = fs.readFileSync(path.join(__dirname, '../js/more-spine.js'), 'utf8');
  assert.ok(src.includes('recordAsset'), 'recordAsset');
  assert.ok(src.includes('frequentAssets'), 'frequentAssets');
  assert.ok(src.includes('mountFrequentAssets'), 'mountFrequentAssets');
  assert.ok(src.includes('harvestAssetsFromText'), 'harvestAssetsFromText');
  assert.ok(src.includes('resolveFrequentAssets'), 'resolveFrequentAssets');
  assert.ok(src.includes('more_spine_freq_v1'), 'offline freq cache key');
  assert.ok(src.includes('more_spine_pending_v1'), 'offline pending queue');
  assert.ok(src.includes('getWorkspaceDefaultKit'), 'workspace default kit');
  assert.ok(src.includes('writer: 1'), 'client spine lists writer tool');
  console.log('   OK');
}

console.log('6) offline localStorage fallback…');
(/** Initialize the test spine module in its private scope. Accesses filesystem data. */ async function () {
  const fs = require('fs');
  const vm = require('vm');
  const code = fs.readFileSync(path.join(__dirname, '../js/more-spine.js'), 'utf8');
  const store = {};
  const sandbox = {
    window: {},
    localStorage: {
      getItem: /** Read item. Returns the value selected by the condition. */ function (k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
      setItem: /** Set item. */ function (k, v) { store[k] = String(v); },
      removeItem: /** Remove item. */ function (k) { delete store[k]; },
    },
    fetch: /** Fetch the supplied value. */ async function () { throw new Error('offline'); },
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    console,
  };
  sandbox.window.localStorage = sandbox.localStorage;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox);
  const Spine = sandbox.moreSpine || sandbox.window.moreSpine;
  assert.ok(Spine);
  Spine.init({ tool: 'design' });
  Spine.recordColor('#ff00aa');
  const colors = await Spine.frequentColors(5);
  assert.ok(colors.some(/** Check s.value against #ff00aa. */ function (s) { return s.value === '#ff00aa'; }), 'offline record visible in frequent');
  Spine.setActiveTeamId('team-1');
  assert.strictEqual(Spine.getActiveTeamId(), 'team-1');
  console.log('   OK');
  console.log('test-spine: ok');
})().catch(/** Handle a rejected test spine operation; run process.exit. */ function (err) {
  console.error(err);
  process.exit(1);
});
