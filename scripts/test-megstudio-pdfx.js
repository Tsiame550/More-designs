/* Phase 6 smoke: ICC profile + PDF/X-intent post-process */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { PDFDocument } = require('pdf-lib');
const { getSrgbIccBuffer, buildMinimalSrgbIcc } = require('../src/lib/icc/srgbProfile');
const { applyPdfxIntent, inspectPdfx, resolveIntent } = require('../src/lib/megstudioPdfx');
const { buildPressPackageZip } = require('../src/lib/megstudioPressPackage');
const AdmZip = require('adm-zip');

const root = path.join(__dirname, '..');

async function main() {
  console.log('1) minimal ICC builds');
  const icc = buildMinimalSrgbIcc();
  assert.ok(icc.length > 128);
  assert.strictEqual(icc.toString('ascii', 36, 40), 'acsp');
  assert.ok(getSrgbIccBuffer().length === icc.length);

  console.log('2) blank PDF + PDF/X-intent');
  const base = await PDFDocument.create();
  const page = base.addPage([612, 792]);
  page.drawText('MegStudio Phase 6', { x: 50, y: 700, size: 18 });
  const raw = Buffer.from(await base.save());

  const doc = {
    printExport: { preset: 'pdfx1a', iccProfile: 'fogra39', marks: true },
    mastheadText: 'Herald',
  };
  const result = await applyPdfxIntent(raw, doc, { pdfx: '1a', title: 'Herald' });
  assert.ok(result && result.pdf);
  assert.ok(result.report.ok, result.report.summary);
  assert.ok(result.report.hasOutputIntent);
  const latin = result.pdf.toString('latin1');
  assert.ok(/OutputIntent/.test(latin));
  assert.ok(/FOGRA39|GTS_PDFX|PDF\/X/.test(latin));

  console.log('3) inspect + resolve');
  const intent = resolveIntent(doc, { pdfx: '4' });
  assert.strictEqual(intent.pdfx, '4');
  const report = inspectPdfx(result.pdf, result.intent);
  assert.ok(report.phase === 6);

  console.log('4) package includes profiles');
  doc.pdfx = { lastReport: result.report };
  const zip = buildPressPackageZip(doc, 'Herald', result.pdf, { includePdfx: true, shopId: 'digital-short' });
  const z = new AdmZip(zip.buffer);
  const names = z.getEntries().map(function (e) { return e.entryName; });
  assert.ok(names.indexOf('profiles/srgb-proxy.icc') >= 0);
  assert.ok(names.indexOf('pdfx-report.json') >= 0);

  console.log('5) wiring');
  const html = fs.readFileSync(path.join(root, 'megstudio.html'), 'utf8');
  assert.ok(html.includes('megstudio-pdfx.js'));
  assert.ok(html.includes('data-export="pdfx"'));
  const render = fs.readFileSync(path.join(root, 'src/lib/megstudioPdfRender.js'), 'utf8');
  assert.ok(render.includes('applyPdfxIntent'));
  const pkgJson = require('../package.json');
  assert.ok(pkgJson.dependencies['pdf-lib']);

  console.log('Phase 6 PDF/X-intent smoke OK');
}

main().catch(function (err) {
  console.error(err);
  process.exit(1);
});
