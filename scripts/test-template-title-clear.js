/**
 * test-template-title-clear.js — Stale template HTML must not own title/preview after New.
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

console.log('1) SiteTruth.clearDocumentSiteState exists…');
const st = fs.readFileSync(path.join(root, 'js/site-truth.js'), 'utf8');
assert.ok(st.indexOf('function clearDocumentSiteState') >= 0);
assert.ok(st.indexOf("State.set('rawPageHtml', null)") >= 0);
assert.ok(st.indexOf("State.set('templateBundlePages', [])") >= 0);
assert.ok(st.indexOf("State.set('fileNameFromTemplate', null)") >= 0);
assert.ok(st.indexOf('clearDocumentSiteState') >= 0);
console.log('   OK');

console.log('2) File → New clears live HTML before re-init…');
const ui = fs.readFileSync(path.join(root, 'js/ui.js'), 'utf8');
assert.ok(ui.indexOf('SiteTruth.clearDocumentSiteState') >= 0);
const newIdx = ui.indexOf('function _newFile');
const clearIdx = ui.indexOf('clearDocumentSiteState', newIdx);
const initIdx = ui.indexOf('initPages', newIdx);
assert.ok(newIdx >= 0 && clearIdx > newIdx);
assert.ok(initIdx > clearIdx, 'clear must run before initPages');
assert.ok(ui.indexOf('invalidatePassthrough') >= 0);
console.log('   OK');

console.log('3) clearActivePageCanvas drops bundle seeds…');
const rich = fs.readFileSync(path.join(root, 'js/html-import-rich.js'), 'utf8');
const clearFn = rich.indexOf('function clearActivePageCanvas');
assert.ok(clearFn >= 0);
const slice = rich.slice(clearFn, clearFn + 1200);
assert.ok(slice.indexOf('templateBundlePages') >= 0);
assert.ok(slice.indexOf('invalidatePassthrough') >= 0);
console.log('   OK');

console.log('4) TemplateNav will not seed blank pages from bundle…');
const nav = fs.readFileSync(path.join(root, 'js/template-nav.js'), 'utf8');
assert.ok(nav.indexOf('if (!page.templateBundle) return') >= 0);
console.log('   OK');

console.log('test-template-title-clear: ok');
