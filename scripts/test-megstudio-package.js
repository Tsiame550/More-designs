/* Phase 4 smoke: press package job ticket + ZIP */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const pkg = require('../src/lib/megstudioPressPackage');

console.log('1) job ticket + signatures');
const doc = {
  format: 'letter',
  bleedSize: 9,
  pressReady: true,
  preflight: { errors: 0, warns: 0, summary: 'Press-ready', at: '2026-01-01T00:00:00.000Z' },
  printExport: { preset: 'pdfx1a', iccProfile: 'fogra39', marks: true },
  pressPackage: { shopId: 'saddle-stitch', impose: 'booklet', creep: 1.2, spineMm: 0, coverWrap: true },
  issue: { publication: 'Daily Herald', number: '12' },
  pages: [
    { width: 816, height: 1056, blocks: [{ type: 'headline', text: 'A', fontFamily: 'Fraunces' }] },
    { width: 816, height: 1056, blocks: [{ type: 'body', text: 'B' }] },
    { width: 816, height: 1056, blocks: [{ type: 'image', src: '/assets/x.png' }] },
    { width: 816, height: 1056, blocks: [] },
    { width: 816, height: 1056, blocks: [] },
  ],
};

const ticket = pkg.buildJobTicket(doc, 'Herald #12', {
  impose: 'booklet',
  creep: 1.2,
  shopId: 'saddle-stitch',
  coverWrap: true,
});
assert.strictEqual(ticket.format, 'more-job-ticket/1');
assert.strictEqual(ticket.phase, 4);
assert.strictEqual(ticket.imposition.mode, 'booklet');
assert.ok(ticket.imposition.signatures.signatureCount >= 2);
assert.ok(ticket.fonts.indexOf('Fraunces') >= 0);
assert.ok(ticket.assets.length >= 1);

console.log('2) creep helper');
assert.ok(pkg.creepForPage(2, 8, 2) > pkg.creepForPage(0, 8, 2));

console.log('3) ZIP without PDF still builds');
const zip = pkg.buildPressPackageZip(doc, 'Herald #12', null, {
  impose: 'booklet',
  creep: 1.2,
  shopId: 'saddle-stitch',
});
assert.ok(zip.buffer && zip.buffer.length > 100);
assert.ok(/press\.zip$/.test(zip.filename));

const AdmZip = require('adm-zip');
const z = new AdmZip(zip.buffer);
const names = z.getEntries().map(function (e) { return e.entryName; });
assert.ok(names.indexOf('job-ticket.json') >= 0);
assert.ok(names.indexOf('manifest.json') >= 0);
assert.ok(names.indexOf('README.txt') >= 0);
assert.ok(names.indexOf('print.pdf.MISSING.txt') >= 0);

console.log('4) ZIP with PDF');
const withPdf = pkg.buildPressPackageZip(doc, 'Herald', Buffer.from('%PDF-1.4 fake'), { shopId: 'digital-short' });
const z2 = new AdmZip(withPdf.buffer);
assert.ok(z2.getEntries().some(function (e) { return e.entryName === 'print.pdf'; }));

console.log('5) client wiring');
const html = fs.readFileSync(path.join(root, 'megstudio.html'), 'utf8');
assert.ok(html.includes('megstudio-package.js'));
assert.ok(html.includes('data-export="press-package"'));
const route = fs.readFileSync(path.join(root, 'src/routes/megstudio-export.js'), 'utf8');
assert.ok(route.includes('/press-package'));
assert.ok(route.includes('buildPressPackageZip'));

const client = fs.readFileSync(path.join(root, 'js/megstudio-package.js'), 'utf8');
const sandbox = { window: {}, document: { createElement: function () { return { querySelectorAll: function () { return []; }, querySelector: function () { return null; }, addEventListener: function () {}, remove: function () {}, appendChild: function () {} }; }, body: { appendChild: function () {} } }, MegstudioData: null };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(client, sandbox);
assert.ok(sandbox.MegstudioPackage);
const d2 = { printExport: {}, pages: [] };
sandbox.MegstudioPackage.applyShopPreset(d2, 'saddle-stitch');
assert.strictEqual(d2.pressPackage.impose, 'booklet');
assert.ok(d2.pressPackage.creep > 0);

console.log('Phase 4 press package smoke OK');
