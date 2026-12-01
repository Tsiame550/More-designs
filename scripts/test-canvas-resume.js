#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const persist = require(path.join(root, 'js/canvas-persist.js'));

/** Snap extra. Returns a merged object. */
function snap(extra) {
  return Object.assign({
    elements: { a: { id: 'a', type: 'rect' } },
    layerOrder: ['a'],
    savedAt: '2026-10-01T12:00:00.000Z',
    cloudFileId: 'file-a',
  }, extra || {});
}

assert.strictEqual(persist.snapshotHasWork(null), false);
assert.strictEqual(persist.snapshotHasWork({ elements: {}, pages: [] }), false);
assert.strictEqual(persist.snapshotHasWork(snap()), true);
assert.strictEqual(persist.snapshotHasWork({
  elements: {},
  pages: [{ id: 'p', rawPageHtml: '<main>Hello</main>', elements: {}, layerOrder: [] }],
}), true);

assert.strictEqual(persist.autosaveMatchesOpen(snap(), 'file-a', 'file-a'), true);
assert.strictEqual(persist.autosaveMatchesOpen(snap(), 'file-b', 'file-a'), false);
assert.strictEqual(persist.autosaveMatchesOpen(snap({ cloudFileId: null }), 'file-b', 'file-a'), false);
assert.strictEqual(persist.autosaveMatchesOpen(snap({ cloudFileId: null }), 'file-a', 'file-a'), true);
assert.strictEqual(persist.autosaveMatchesOpen(snap({ cloudFileId: null }), null, 'file-a'), true);

const olderCloud = snap({ savedAt: '2026-10-01T11:00:00.000Z' });
const newerLocal = snap({ savedAt: '2026-10-01T12:30:00.000Z' });
assert.strictEqual(persist.preferLocalOverCloud(newerLocal, olderCloud), true);
assert.strictEqual(persist.preferLocalOverCloud(olderCloud, newerLocal), false);
assert.strictEqual(persist.preferLocalOverCloud(newerLocal, { elements: {}, pages: [], savedAt: '2026-10-01T13:00:00.000Z' }), true);

const picked = persist.pickNewer(
  { elements: {}, savedAt: '2026-10-01T13:00:00.000Z' },
  snap({ savedAt: '2026-10-01T12:00:00.000Z' })
);
assert.strictEqual(picked.cloudFileId, 'file-a');

const spineSrc = fs.readFileSync(path.join(root, 'js/more-spine.js'), 'utf8');
const store = {};
const sandbox = {
  console,
  localStorage: {
    /** Read item. Returns the value selected by the condition. */ getItem(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    /** Set item. */ setItem(k, v) { store[k] = String(v); },
    /** Remove item. */ removeItem(k) { delete store[k]; },
  },
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(spineSrc, sandbox);
sandbox.localStorage.setItem('more_user_id', 'user-1');
sandbox.moreSpine.rememberProject('file-a', 'writer');
assert.strictEqual(sandbox.moreSpine.resumeTarget('user-1'), null);
assert.strictEqual(sandbox.moreSpine.resumeTarget('user-2'), null);

const dash = fs.readFileSync(path.join(root, 'dashboard.html'), 'utf8');
assert.ok(!dash.includes('moreSpine.resumeTarget'), 'dashboard stays on the hub instead of reopening the last file');
const ui = fs.readFileSync(path.join(root, 'js/ui.js'), 'utf8');
assert.ok(ui.includes('_flushAutosaveSync'), 'hard refresh flushes autosave synchronously');
assert.ok(ui.includes('pagehide'), 'pagehide flushes the canvas');
const bridge = fs.readFileSync(path.join(root, 'js/api-bridge.js'), 'utf8');
assert.ok(bridge.includes('preferLocalOverCloud'), 'cloud open keeps a newer local canvas');
assert.ok(bridge.includes('whenRestored'), 'cloud open waits for local restore');

console.log('canvas resume checks passed');
