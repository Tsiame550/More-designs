#!/usr/bin/env node
'use strict';

/**
 * Wall 1 + Wall 2 regression: slim canvas history, coalesce, no pages in snaps,
 * peekElements / elementCount stay clone-free on hot paths.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');

/** Load state. Returns state from sandbox. Accesses filesystem data. */
function loadState() {
  const code = fs.readFileSync(path.join(root, 'js/state.js'), 'utf8');
  const sandbox = {
    console,
    performance: { now: /** Read the current time for test history perf. Returns the result of Date.now. */ () => Date.now() },
    setTimeout,
    clearTimeout,
    window: {},
    document: { readyState: 'complete', /** Add event listener. */ addEventListener() {} },
  };
  sandbox.window = sandbox;
  vm.runInNewContext(code + '\nthis.State = State;', sandbox);
  return sandbox.State;
}

const State = loadState();

console.log('1) history snapshot is canvas-only (no pages / template bundle)…');
State.addElement({ id: 'el-a', type: 'rect', x: 10, y: 10, width: 40, height: 40 });
State.initPages();
const other = State.addPage ? null : null;
// Seed a second page via pages array so a naive full snapshot would clone it.
const pages = State.get('pages');
assert.ok(pages.length >= 1, 'has page');
pages.push({
  id: 'pg-other',
  name: 'Other',
  elements: { 'el-huge': { id: 'el-huge', type: 'rect', x: 0, y: 0, width: 1, height: 1, label: 'x'.repeat(5000) } },
  layerOrder: ['el-huge'],
  frameWidth: 1440,
  frameHeight: 900,
  framePreset: '1440x900',
});

State.updateElement('el-a', { x: 20 });
const past = State.get('history').past;
assert.ok(past.length >= 1, 'history has entries');
const last = past[past.length - 1];
assert.strictEqual(last.kind, 'canvas', 'kind=canvas');
assert.strictEqual(last.pages, undefined, 'pages not cloned into history');
assert.strictEqual(last.templateBundlePages, undefined, 'templateBundle not in history');
assert.ok(last.elements['el-a'], 'active elements present');
assert.ok(!last.elements['el-huge'], 'other-page elements not in history');

console.log('2) coalesce rapid same-property edits into one entry…');
const beforeLen = State.get('history').past.length;
for (let i = 0; i < 12; i++) {
  State.updateElement('el-a', { text: 't' + i });
}
const afterLen = State.get('history').past.length;
assert.ok(afterLen - beforeLen <= 2, 'coalesced typing (got +' + (afterLen - beforeLen) + ')');

console.log('3) undo restores pre-edit canvas…');
State.updateElement('el-a', { x: 99 });
assert.strictEqual(State.getElement('el-a').x, 99);
assert.strictEqual(State.undo(), true);
assert.notStrictEqual(State.getElement('el-a').x, 99);

console.log('4) peekElements / elementCount do not clone…');
const peek = State.peekElements();
peek.__probe = true;
assert.strictEqual(State.peekElements().__probe, true, 'peek is live ref');
delete peek.__probe;
const cloned = State.getAllElements();
cloned.__probe = true;
assert.strictEqual(State.peekElements().__probe, undefined, 'getAllElements is a copy');
assert.strictEqual(State.elementCount(), Object.keys(State.peekElements()).length);

console.log('5) subscribe alias wires elements listeners…');
let fired = 0;
State.subscribe('elements', /** Complete State.subscribe. */ () => { fired += 1; });
State.addElement({ type: 'rect', x: 1, y: 1, width: 10, height: 10 });
assert.ok(fired >= 1, 'subscribe fires');

console.log('test-history-perf: ok');
