'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { parse } = require('@babel/parser');

/** Load the real state model without DOM or network dependencies. */
function freshState() {
  const box = { console, setTimeout, clearTimeout, performance, document: { readyState: 'complete', addEventListener() {} } };
  box.window = box;
  vm.createContext(box);
  vm.runInContext(fs.readFileSync('js/state.js', 'utf8') + ';this.state = State;', box);
  box.state.initPages();
  return box.state;
}

/** Page copies must use independent IDs, remap links and start fresh history. */
function testPageCopies() {
  const state = freshState(), original = state.getActivePageId();
  const main = state.addElement({ type: 'group', width: 100, height: 100, children: [{ id: 'nested', type: 'text', text: 'Nested', width: 50, height: 30 }] });
  const target = state.addElement({ type: 'rect', x: 100, width: 100, height: 100 });
  state.addProtoLink({ sourceId: main.id, action: 'scroll', scrollTargetId: target.id });
  state.addProtoLink({ sourceId: 'nested', action: 'navigate', targetPageId: original });
  state.updateElement(main.id, { x: 40 });
  const other = state.addPage('Other');
  state.switchPage(other.id);
  const copy = state.duplicatePage(original);
  const copiedMain = copy.elements[copy.layerOrder[0]], copiedTarget = copy.elements[copy.layerOrder[1]];
  assert.notEqual(copiedMain.id, main.id);
  assert.notEqual(copiedMain.children[0].id, 'nested');
  assert.equal(state.getProtoLinksFrom(copiedMain.id)[0].scrollTargetId, copiedTarget.id);
  assert.equal(state.getProtoLinksFrom(copiedMain.children[0].id)[0].targetPageId, copy.id);
  state.switchPage(copy.id);
  assert.equal(state.undo(), false, 'a new page copy must not inherit source history');
  state.updateElement(copiedMain.id, { x: 75 });
  assert.equal(state.undo(), true);
  assert.equal(state.getElement(copiedMain.id).x, 40);
  assert.equal(state.getElement(main.id), null);
  assert.equal(state.redo(), true);
  assert.equal(state.getElement(copiedMain.id).x, 75);
}

/** Both active and inactive page deletion restore page data without disturbing the survivor. */
function testPageDeletion() {
  for (const active of [false, true]) {
    const state = freshState(), first = state.getActivePageId();
    const layer = state.addElement({ type: 'text', text: 'Recover me', width: 100, height: 40 });
    state.updateElement(layer.id, { x: 70 });
    const second = state.addPage('Survivor');
    state.switchPage(second.id);
    const kept = state.addElement({ type: 'rect', x: 150, width: 100, height: 100 });
    if (active) state.switchPage(first);
    assert.equal(state.deletePage(first), true);
    assert.equal(state.getActivePageId(), second.id);
    assert.equal(state.getPages().length, 1);
    assert.equal(state.undo(), true);
    assert.equal(state.getPages().length, 2);
    assert.equal(state.getElement(kept.id).x, 150);
    assert.equal(state.redo(), true);
    assert.equal(state.getPages().length, 1);
    assert.equal(state.undo(), true);
    state.switchPage(first);
    assert.equal(state.getElement(layer.id).text, 'Recover me');
    assert.equal(state.getElement(layer.id).x, 70);
    assert.equal(state.undo(), true, 'restored page retains its own edit history');
  }
}

/** Run the production recovery queue with controlled storage latency and failures. */
async function testRecoveryWrites() {
  const source = fs.readFileSync('js/ui.js', 'utf8');
  const code = source.slice(source.indexOf('  let _recoverySaver'), source.indexOf('  /** Apply autosave data. */'));
  let generation = 1, file = 'one', value = 'first', dirty = true, release;
  const writes = [], statuses = [];
  let mirrorAccepted = false;
  const box = {
    console: { warn() {} }, setTimeout, _restoreSettled: true,
    _autosaveKey: () => 'draft:' + file, _currentCloudFileId: () => file,
    _buildAutosaveDoc: () => ({ text: value, cloudFileId: file }),
    _mirrorAutosaveToLocalStorage: () => mirrorAccepted,
    State: { getEditGeneration: () => generation, markSaved: () => { dirty = false; } },
    LocalStore: { async set(key, doc) { writes.push({ key, doc }); if (writes.length === 1) await new Promise(resolve => { release = resolve; }); } },
    showToast: message => statuses.push(message), setSyncState: status => statuses.push(status),
  };
  vm.createContext(box);
  vm.runInContext(fs.readFileSync('js/canvas-recovery.js', 'utf8'), box);
  vm.runInContext(code + ';this.save = _autoSave;', box);
  box._restoreSettled = false;
  await box.save();
  assert.equal(writes.length, 0, 'recovery must wait until document restoration settles');
  box._restoreSettled = true;
  const saving = box.save();
  while (!release) await new Promise(resolve => setImmediate(resolve));
  assert.equal(box.save(), saving, 'concurrent callers share one in-flight recovery queue');
  value = 'second'; generation++;
  release();
  await saving;
  assert.equal(writes.length, 2, 'an edit arriving during storage must be saved next');
  assert.equal(writes[1].doc.text, 'second');
  assert.equal(dirty, false);
  assert.equal(statuses.at(-1), 'local');

  dirty = true; delete box.LocalStore;
  await box.save();
  assert.equal(dirty, true, 'failure of every storage target must not mark saved');
  assert.equal(statuses.at(-1), 'error');
  mirrorAccepted = true;
  box.LocalStore = { set: async () => { throw new Error('IndexedDB unavailable'); } };
  await box.save();
  assert.equal(dirty, false, 'the localStorage fallback is a durable save');

  dirty = true; release = null;
  box.LocalStore = { set: () => new Promise(resolve => { release = resolve; }) };
  const oldFile = box.save();
  while (!release) await new Promise(resolve => setImmediate(resolve));
  file = 'two'; generation++;
  release(); await oldFile;
  assert.equal(dirty, true, 'old-file completion must not acknowledge the new file');

  box.LocalStore = { set: async () => {} };
  box.API = { cloudSave: { _enabled: true } };
  statuses.length = 0;
  await box.save();
  assert.equal(statuses.length, 0, 'local backup must not overwrite cloud conflict/offline status');
}

/** Parse generated TSX for ordinary text, quoted image labels and group children. */
function testReactExports() {
  const source = fs.readFileSync('js/codegen.js', 'utf8');
  const code = source.slice(source.indexOf('  function generateReact('), source.indexOf('  // ── Tailwind generator'));
  const box = {
    _resolveExport: value => value, pascal: () => 'Example', cls: () => 'example',
    _buildCSSProps: () => ['font-family: "User\\Font";', 'color: red;'],
    _geometryExportJsx: () => null, _generateReactLinkProps: () => ({}), fillCSS: () => '#fff',
  };
  vm.createContext(box); vm.runInContext(code + ';this.generate = generateReact;', box);
  const layers = [
    { type: 'text', label: "User's heading", text: 'First line\nSecond \\ line <>{value}' },
    { type: 'rect', label: 'Rectangle' },
    { type: 'image', src: "https://example.com/it's.png", label: "User's image" },
    { type: 'group', label: 'Group', children: [{ type: 'text', text: '<>{value}', x: 0, y: 0, width: 100, height: 40 }, { type: 'image', src: 'photo.png', label: '"quoted"', x: 0, y: 40, width: 100, height: 40 }] },
  ];
  for (const layer of layers) {
    const result = box.generate(layer, { a11y: true });
    parse(result, { sourceType: 'module', plugins: ['typescript', 'jsx'] });
    if (layer.type !== 'image') assert.equal(result.includes('aria-label={alt'), false);
  }
}

/** Only the live preview window may issue navigation, and URL schemes are validated. */
function testPreviewMessages() {
  const source = fs.readFileSync('js/canvas-preview.js', 'utf8');
  const code = source.slice(source.indexOf('  function _initBridgeListener()'), source.indexOf('  // ── Keyboard'));
  const trusted = {}, opened = [], visits = [];
  let listener;
  const box = {
    _iframe: { contentWindow: trusted }, _badge: {},
    window: { addEventListener: (name, callback) => { listener = callback; }, open: url => opened.push(url) },
    TemplateNav: { navigateToPageId: id => visits.push(id) },
    CodeGen: { safeLinkHref: url => /^https:\/\//.test(url) ? url : null },
  };
  vm.createContext(box); vm.runInContext(code + ';_initBridgeListener();', box);
  listener({ source: {}, data: { type: 'lcr:navigate-page', pageId: 'untrusted' } });
  assert.equal(visits.length, 0);
  listener({ source: trusted, data: { type: 'lcr:navigate-page', pageId: 'trusted' } });
  assert.deepEqual(visits, ['trusted']);
  listener({ source: trusted, data: { type: 'lcr:open-url', url: 'javascript:alert(1)' } });
  listener({ source: trusted, data: { type: 'lcr:open-url', url: 'https://example.com' } });
  assert.deepEqual(opened, ['https://example.com']);
}

(async function runReliabilityChecks() {
  testPageCopies(); testPageDeletion(); testReactExports(); testPreviewMessages();
  await testRecoveryWrites();
  console.log('Webworks reliability: page copies/history/links, deletion undo/redo, recovery writes/failures/navigation, TSX parsing and preview trust passed');
})().catch(function reportFailure(error) { console.error(error); process.exitCode = 1; });
