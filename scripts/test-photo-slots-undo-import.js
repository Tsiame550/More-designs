/**
 * test-photo-slots-undo-import.js — Photo slots after convert + undo across import.
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');

// ── Minimal State with history (mirrors the bits we care about) ──────────
function loadStateLite() {
  const code = fs.readFileSync(path.join(root, 'js/state.js'), 'utf8');
  const sandbox = {
    console,
    performance: { now: () => Date.now() },
    setTimeout,
    clearTimeout,
    window: {},
    document: { readyState: 'complete', addEventListener() {} },
  };
  sandbox.window = sandbox;
  // state.js may reference DOM — stub lightly
  vm.runInNewContext(code + '\nthis.State = State;', sandbox);
  return sandbox.State;
}

console.log('1) addElements preserves templateImageSlot…');
{
  const State = loadStateLite();
  State.addElements([{
    id: 'img1',
    type: 'image',
    src: 'https://example.com/a.jpg',
    templateImageSlot: 'hero',
    x: 0, y: 0, width: 100, height: 80,
  }]);
  const el = State.getElement('img1');
  assert.strictEqual(el.templateImageSlot, 'hero');
  assert.strictEqual(el.src, 'https://example.com/a.jpg');
  console.log('   OK');
}

console.log('2) TemplateImages lists layer slots + replace updates src…');
{
  const State = loadStateLite();
  State.addElements([{
    id: 'img1',
    type: 'image',
    src: 'old.jpg',
    templateImageSlot: 'hero',
    x: 0, y: 0, width: 10, height: 10,
  }]);
  State.set('rawPageHtml',
    '<!DOCTYPE html><html><body><img data-more-image="hero" src="old.jpg" alt="Hero"/></body></html>');
  State.set('rawPageHtmlDirty', true);

  const tiCode = fs.readFileSync(path.join(root, 'js/template-images.js'), 'utf8');
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    State,
    window: {},
    document: {
      readyState: 'complete',
      addEventListener() {},
      getElementById() { return null; },
      createElement() {
        return { style: {}, addEventListener() {}, click() {} };
      },
      body: { appendChild() {}, removeChild() {} },
    },
    Canvas: { renderAll() {} },
    CanvasPreview: { syncNow() {} },
    UI: { showToast() {} },
  };
  sandbox.window = sandbox;
  vm.runInNewContext(tiCode + '\nthis.TemplateImages = TemplateImages;', sandbox);
  const TI = sandbox.TemplateImages;

  const slots = TI.listAllSlots();
  assert.ok(slots.some(s => s.slot === 'hero'));
  assert.ok(TI.replaceSlot('hero', 'new.jpg'));
  assert.strictEqual(State.getElement('img1').src, 'new.jpg');
  assert.ok(State.get('rawPageHtml').includes('new.jpg'));
  console.log('   OK');
}

console.log('3) Undo restores rawPageHtml after import-style mutation…');
{
  const State = loadStateLite();
  State.set('rawPageHtml', '<html>before</html>');
  State.set('rawPageHtmlDirty', false);
  State.addElement({ id: 'a', type: 'rect', x: 0, y: 0, width: 10, height: 10 });

  State.pushHistory();
  State.runWithoutHistory(() => {
    State.clearCanvasSilent();
    State.set('rawPageHtml', '<html>after import</html>');
    State.set('rawPageHtmlDirty', false);
    State.addElements([{ id: 'b', type: 'rect', x: 1, y: 1, width: 10, height: 10 }]);
  });

  assert.ok(!State.getElement('a'));
  assert.ok(State.getElement('b'));
  assert.ok(State.get('rawPageHtml').includes('after'));

  assert.strictEqual(State.undo(), true);
  assert.ok(State.getElement('a'));
  assert.ok(!State.getElement('b'));
  assert.ok(State.get('rawPageHtml').includes('before'));
  console.log('   OK');
}

console.log('test-photo-slots-undo-import: ok');
