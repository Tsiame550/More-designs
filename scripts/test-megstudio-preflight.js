/* Phase 2 smoke: commercial preflight gate + press-ready stamp */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');

function load(rel, extra) {
  const code = fs.readFileSync(path.join(root, rel), 'utf8');
  const sandbox = Object.assign({
    console,
    window: {},
    document: {
      createElement: function () {
        return {
          className: '',
          innerHTML: '',
          style: {},
          querySelectorAll: function () { return []; },
          querySelector: function () { return null; },
          appendChild: function () {},
          addEventListener: function () {},
          remove: function () {},
          setAttribute: function () {},
        };
      },
      body: { appendChild: function () {} },
      querySelector: function () { return null; },
    },
  }, extra || {});
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox, { filename: rel });
  return sandbox;
}

console.log('1) load color + preflight');
const colorBox = load('js/megstudio-color.js');
const box = load('js/megstudio-preflight.js', {
  MegstudioColor: colorBox.MegstudioColor,
  MegstudioPrintshop: {
    buildPrintMetadataHead: function () { return '<meta name="base" content="1">'; },
  },
});
// re-load preflight with printshop so stamp hook attaches
box.MegstudioPrintshop = {
  buildPrintMetadataHead: function (presetId, title, doc) {
    return '<meta name="base" content="1">';
  },
};
const pf = load('js/megstudio-preflight.js', {
  MegstudioColor: colorBox.MegstudioColor,
  MegstudioPrintshop: box.MegstudioPrintshop,
}).MegstudioPreflight;

assert.ok(pf);

console.log('2) blockers without ICC / bleed / image');
const doc = {
  showBleed: false,
  bleedSize: 2,
  printExport: {},
  pages: [{
    id: 'p1',
    blocks: [
      { type: 'body', text: 'Hello', fontSize: 12, opacity: 0.5 },
      { type: 'image', src: '' },
    ],
  }],
};
let report = pf.runCommercialPreflight(doc);
assert.ok(report.errors.length >= 2, 'expect bleed + icc and/or missing image errors');
assert.strictEqual(report.ok, false);
assert.strictEqual(report.pressReady, false);

console.log('3) auto-fix clears fixable blockers');
const fixed = pf.autoFixCommercial(doc);
assert.ok(doc.bleedSize >= 9);
assert.ok(doc.printExport.iccProfile);
assert.ok(doc.showBleed);
assert.ok(fixed.report.errors.some(function (e) { return /image/.test(e.msg); }) || !fixed.report.ok);

doc.pages[0].blocks[1].src = 'data:image/png;base64,xx';
report = pf.runCommercialPreflight(doc);
pf.stampPreflight(doc, report);
assert.ok(report.ok, 'should be ok after image filled + autofix');
assert.ok(doc.preflight && doc.preflight.phase === 2);
assert.ok(doc.preflight.at);

console.log('4) press-ready when no warns');
// transparency warn may remain
const clean = {
  showBleed: true,
  bleedSize: 9,
  cmykPreview: true,
  printExport: { marks: true, iccProfile: 'fogra39', colorIntent: 'FOGRA39' },
  pages: [{ id: 'p1', blocks: [{ type: 'headline', text: 'Cover', fontSize: 42, color: '#111' }] }],
};
report = pf.runCommercialPreflight(clean);
pf.stampPreflight(clean, report);
assert.ok(report.ok);
assert.ok(clean.pressReady === report.pressReady);

console.log('5) export stamp meta');
const meta = pf.buildExportStampMeta(clean);
assert.ok(meta.indexOf('megstudio-preflight-phase') >= 0);
assert.ok(meta.indexOf('megstudio-press-ready') >= 0);

console.log('6) wiring');
const html = fs.readFileSync(path.join(root, 'megstudio.html'), 'utf8');
assert.ok(html.includes('megstudio-preflight.js'));
const tools = fs.readFileSync(path.join(root, 'js/megstudio-tools.js'), 'utf8');
assert.ok(tools.includes('MegstudioPreflight.preflightTools'));
const app = fs.readFileSync(path.join(root, 'js/megstudio.js'), 'utf8');
assert.ok(app.includes('MegstudioPreflight.gateExport'));

console.log('Phase 2 preflight smoke OK');
