/* Phase 5 smoke: RIP profiles, validation, package with rip-ticket */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const AdmZip = require('adm-zip');

const root = path.join(__dirname, '..');
const press = require('../src/lib/megstudioPressPackage');

function loadRip() {
  const code = fs.readFileSync(path.join(root, 'js/megstudio-rip.js'), 'utf8');
  const sandbox = {
    console,
    window: {},
    document: {
      querySelector: function () { return null; },
      createElement: function () {
        return {
          className: '',
          innerHTML: '',
          querySelectorAll: function () { return []; },
          querySelector: function () { return null; },
          appendChild: function () {},
          addEventListener: function () {},
          remove: function () {},
        };
      },
      body: { appendChild: function () {} },
    },
    fetch: async function () { return { ok: true }; },
    MegstudioPrintshop: {
      buildPrintMetadataHead: function (preset) {
        let h = '<meta name="megstudio-print-preset" content="' + (preset || '') + '">';
        if (preset === 'pdfx1a') {
          h += '<meta name="pdfx-version" content="PDF/X-1a">';
          h += '<meta name="output-condition" content="FOGRA39">';
        }
        return h;
      },
    },
    MegstudioColor: {
      setPrintIntent: function (doc, id) {
        doc.printExport = doc.printExport || {};
        doc.printExport.iccProfile = id;
      },
      detectImageColorSpace: function () { return 'rgb'; },
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox, { filename: 'megstudio-rip.js' });
  return sandbox.MegstudioRip;
}

console.log('1) RIP validate PDF/X-1a');
const Rip = loadRip();
assert.ok(Rip);
const doc = {
  pressReady: true,
  preflight: { errors: 0, warns: 0 },
  printExport: { preset: '', iccProfile: '', marks: false },
  pages: [
    { blocks: [{ type: 'headline', text: 'A', opacity: 0.5 }, { type: 'image', src: 'data:image/jpeg;base64,xx' }] },
  ],
  rip: {},
};
let report = Rip.validatePdfxAgainstProfile(doc, 'pdfx1a');
assert.strictEqual(report.ok, false);
assert.ok(report.errors.length >= 1);

Rip.applyRipProfile(doc, 'pdfx1a');
doc.printExport.marks = true;
doc.pages[0].blocks[0].opacity = 1;
doc.pressReady = true;
report = Rip.validatePdfxAgainstProfile(doc, 'pdfx1a');
assert.ok(report.ok, 'should pass after profile + no transparency: ' + report.summary);

console.log('2) PDF/X-4 allows transparency');
doc.pages[0].blocks[0].opacity = 0.5;
Rip.applyRipProfile(doc, 'pdfx4');
report = Rip.validatePdfxAgainstProfile(doc, 'pdfx4');
assert.ok(report.ok);

console.log('3) separations + ticket');
Rip.setSeparation(doc, 'c');
assert.strictEqual(doc.rip.separation, 'c');
const ticket = Rip.buildRipTicket(doc, 'Test Issue');
assert.strictEqual(ticket.format, 'more-rip-ticket/1');
assert.strictEqual(ticket.phase, 5);

console.log('4) server ZIP includes rip files');
const zip = press.buildPressPackageZip(doc, 'Test Issue', Buffer.from('%PDF'), {
  shopId: 'digital-short',
  ripTicket: press.buildRipTicketServer(doc, 'Test Issue', ticket.validation),
});
assert.ok(/-rip\.zip$/.test(zip.filename));
const z = new AdmZip(zip.buffer);
const names = z.getEntries().map(function (e) { return e.entryName; });
assert.ok(names.indexOf('rip-ticket.json') >= 0);
assert.ok(names.indexOf('rip-validation.json') >= 0);
assert.ok(names.indexOf('print.pdf') >= 0);

console.log('5) wiring');
const html = fs.readFileSync(path.join(root, 'megstudio.html'), 'utf8');
assert.ok(html.includes('megstudio-rip.js'));
assert.ok(html.includes('data-export="rip-package"'));
const route = fs.readFileSync(path.join(root, 'src/routes/megstudio-export.js'), 'utf8');
assert.ok(route.includes('/rip-package'));
const tools = fs.readFileSync(path.join(root, 'js/megstudio-tools.js'), 'utf8');
assert.ok(tools.includes('MegstudioRip.ripTools'));

console.log('Phase 5 RIP smoke OK');
