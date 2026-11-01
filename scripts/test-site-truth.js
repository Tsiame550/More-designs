/**
 * test-site-truth.js — Live HTML is never replaced by layers on the same page.
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'js/site-truth.js'), 'utf8');

const state = {
  rawPageHtml: '<html><body>Hi</body></html>',
  rawPageHtmlDirty: true,
  pages: [{ id: 'p1', rawPageHtml: '<html>p</html>', rawPageHtmlDirty: true }],
  activePageId: 'p1',
  tool: 'rect',
};

const sandbox = {
  console,
  setTimeout,
  document: {
    readyState: 'complete',
    addEventListener() {},
    body: { classList: { toggle() {} } },
    getElementById() { return null; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    createElement() {
      return { style: {}, classList: { add() {}, remove() {} }, setAttribute() {}, appendChild() {} };
    },
  },
  window: {},
  State: {
    get(k) { return state[k]; },
    set(k, v) { state[k] = v; },
    getActivePage() { return state.pages[0]; },
    getActivePageId() { return state.activePageId; },
  },
  UI: { showToast() {} },
};
sandbox.window = sandbox;
vm.runInNewContext(code + '\nthis.SiteTruth = SiteTruth;', sandbox);
const ST = sandbox.SiteTruth;

console.log('1) hasLiveHtml ignores dirty…');
assert.strictEqual(ST.hasLiveHtml(), true);
state.rawPageHtml = null;
assert.strictEqual(ST.hasLiveHtml(), false);
state.rawPageHtml = '<html></html>';
assert.strictEqual(ST.hasLiveHtml(), true);
console.log('   OK');

console.log('2) healDirtyFlags clears legacy dirty…');
state.rawPageHtmlDirty = true;
state.pages[0].rawPageHtmlDirty = true;
ST.healDirtyFlags();
assert.strictEqual(state.rawPageHtmlDirty, false);
assert.strictEqual(state.pages[0].rawPageHtmlDirty, false);
console.log('   OK');

console.log('3) blockFreeformTools on live HTML…');
assert.strictEqual(ST.blockFreeformTools(), true);
assert.strictEqual(state.tool, 'select');
state.rawPageHtml = null;
assert.strictEqual(ST.blockFreeformTools(), false);
console.log('   OK');

console.log('4) whitespace / junk is not live HTML…');
assert.strictEqual(ST.isLiveHtmlString(''), false);
assert.strictEqual(ST.isLiveHtmlString('   '), false);
assert.strictEqual(ST.isLiveHtmlString('null'), false);
assert.strictEqual(ST.isLiveHtmlString(null), false);
assert.strictEqual(ST.hasLiveHtml(), false);
state.rawPageHtml = '  \n\t  ';
assert.strictEqual(ST.hasLiveHtml(), false);
console.log('   OK');

console.log('test-site-truth: ok');
