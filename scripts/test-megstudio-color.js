/* Phase 1 smoke: CMYK conversion, print intent, RGB image warnings */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');

function load(rel) {
  const code = fs.readFileSync(path.join(root, rel), 'utf8');
  const sandbox = {
    console,
    window: {},
    document: {
      createElement: function () {
        return {
          style: {},
          classList: { add: function () {}, toggle: function () {} },
          querySelectorAll: function () { return []; },
          querySelector: function () { return null; },
          appendChild: function () {},
          addEventListener: function () {},
          remove: function () {},
          setAttribute: function () {},
        };
      },
      querySelector: function () { return null; },
      body: { appendChild: function () {} },
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox, { filename: rel });
  return sandbox;
}

console.log('1) hex ↔ CMYK round-trip');
const color = load('js/megstudio-color.js').MegstudioColor;
assert.ok(color);
const cmyk = color.hexToCmyk('#FF0000');
assert.ok(cmyk.m > 90 && cmyk.y > 90 && cmyk.c < 5);
const back = color.cmykToHex(cmyk.c, cmyk.m, cmyk.y, cmyk.k);
assert.ok(/^#[0-9A-F]{6}$/.test(back));

console.log('2) print intent FOGRA39');
const doc = {
  cmykPreview: false,
  printExport: {},
  pages: [{
    blocks: [
      { type: 'headline', color: '#111827', text: 'Hi' },
      { type: 'image', src: 'data:image/jpeg;base64,/9j/xx' },
    ],
  }],
};
const before = color.runColorPreflight(doc);
assert.ok(before.issues.some(function (i) { return /No ICC/.test(i.msg); }));

const meta = color.preparePrintIntent(doc);
assert.strictEqual(meta.id, 'fogra39');
assert.strictEqual(doc.cmykPreview, true);
assert.strictEqual(doc.printExport.iccProfile, 'fogra39');

const after = color.runColorPreflight(doc);
assert.ok(after.issues.some(function (i) { return /FOGRA39/.test(i.msg); }));
assert.ok(after.issues.some(function (i) { return /RGB/.test(i.msg); }));

console.log('3) CMYK on block');
const block = { color: '#336699' };
color.syncCmykFromHex(block, 'color', block.color);
assert.ok(block.colorCmyk && block.colorCmyk.k != null);
color.applyCmykToBlock(block, 'fill', 100, 0, 0, 0);
assert.ok(block.fill && block.fillCmyk);

console.log('4) HTML + tools wired');
const html = fs.readFileSync(path.join(root, 'megstudio.html'), 'utf8');
assert.ok(html.includes('megstudio-color.js'));
const tools = fs.readFileSync(path.join(root, 'js/megstudio-tools.js'), 'utf8');
assert.ok(tools.includes('MegstudioColor.colorTools'));
const css = fs.readFileSync(path.join(root, 'css/megstudio.css'), 'utf8');
assert.ok(css.includes('CMYK soft-proof'));

console.log('Phase 1 color smoke OK');
