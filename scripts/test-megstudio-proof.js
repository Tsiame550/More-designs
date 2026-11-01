/* Phase 0 smoke: print proof checklist, page sizes, crop/registration marks */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');

function loadBrowserish(rel) {
  const code = fs.readFileSync(path.join(root, rel), 'utf8');
  const sandbox = {
    console,
    window: {},
    global: {},
    document: { createElement: function () { return { style: {}, classList: { add: function () {}, toggle: function () {} }, querySelectorAll: function () { return []; }, appendChild: function () {}, addEventListener: function () {}, remove: function () {} }; }, querySelector: function () { return null; }, body: { appendChild: function () {} } },
    prompt: function () { return null; },
    alert: function () {},
  };
  sandbox.window = sandbox;
  sandbox.global = sandbox;
  vm.runInNewContext(code, sandbox, { filename: rel });
  return sandbox;
}

console.log('1) FORMATS include a3 + custom');
const dataCode = fs.readFileSync(path.join(root, 'js/megstudio-data.js'), 'utf8');
assert.ok(/a3:\s*\{\s*label:\s*'A3'/.test(dataCode));
assert.ok(/custom:\s*\{\s*label:\s*'Custom'/.test(dataCode));

console.log('2) Export crop marks include registration crosses');
const exportCode = fs.readFileSync(path.join(root, 'src/lib/megstudioExport.js'), 'utf8');
assert.ok(exportCode.includes('function cropMarksSvg'));
assert.ok(exportCode.includes('cx = b + w / 2'));
assert.ok(exportCode.includes('cy = b + h / 2'));

console.log('3) MegstudioProof checklist + prepare');
const proof = loadBrowserish('js/megstudio-proof.js');
assert.ok(proof.MegstudioProof);
const doc = {
  format: 'letter',
  showBleed: false,
  bleedSize: 9,
  pages: [
    { id: 'p1', name: 'Cover', width: 816, height: 1056, blocks: [{ id: 'b1', type: 'headline', text: 'Hello', fontSize: 42 }] },
    { id: 'p2', name: 'Inside', width: 816, height: 1056, masterId: 'm1', blocks: [{ id: 'b2', type: 'image', src: '' }] },
  ],
  masters: [{ id: 'm1', blocks: [] }],
};
const size = proof.MegstudioProof.applyPageSize(doc, 'a3');
assert.strictEqual(doc.format, 'a3');
assert.strictEqual(doc.pages[0].width, size.width);
assert.strictEqual(doc.pages[0].height, 1587);

proof.MegstudioProof.applyPageSize(doc, 'custom', 960, 1200);
assert.strictEqual(doc.format, 'custom');
assert.strictEqual(doc.customWidth, 960);
assert.strictEqual(doc.pages[1].height, 1200);

proof.MegstudioProof.prepareProofDoc(doc);
assert.strictEqual(doc.showBleed, true);
assert.strictEqual(doc.printExport.marks, true);

const report = proof.MegstudioProof.runProofChecklist(doc);
assert.ok(report.errors >= 1, 'missing image should error');
assert.ok(report.issues.some(function (i) { return /image frame/.test(i.msg); }));

doc.pages[1].blocks[0].src = 'data:image/png;base64,aaa';
const report2 = proof.MegstudioProof.runProofChecklist(doc);
assert.ok(report2.ok || report2.errors === 0);

console.log('4) HTML wires proof script + ship menu');
const html = fs.readFileSync(path.join(root, 'megstudio.html'), 'utf8');
assert.ok(html.includes('megstudio-proof.js'));
assert.ok(html.includes('data-export="print-proof"'));
assert.ok(html.includes('data-format="a3"'));
assert.ok(html.includes('data-format="custom"'));

console.log('5) Templates accept custom/a3');
const tpl = fs.readFileSync(path.join(root, 'src/lib/megstudioTemplates.js'), 'utf8');
assert.ok(tpl.includes("'a3'"));
assert.ok(tpl.includes("'custom'"));

console.log('Phase 0 proof smoke OK');
