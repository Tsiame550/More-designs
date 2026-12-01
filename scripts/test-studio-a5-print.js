'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { PDFDocument } = require('pdf-lib');
const { create } = require('../js/studio-catalog');
const { printChecks, pxPerMm } = require('../js/studio-features');
const { buildDocumentHtml, buildPrintDocumentHtml } = require('../src/lib/studioExport');
const { renderPdfRaw } = require('../src/lib/studioPdfRender');

async function main() {
  const doc = create('blank', 'flyer');
  const page = doc.pages[0];
  page.blocks.push(
    { id: 'title', type: 'headline', text: 'A5 print specimen', x: 2, y: 28, width: 250, height: 40 },
    { id: 'edge', type: 'shape', shapeKind: 'rect', fill: '#442299', x: 0, y: 100, width: 90, height: 50 },
  );
  const bleed = 3 * pxPerMm;
  assert.deepEqual(printChecks(doc, bleed).map(issue => issue.code), ['print-safe-area', 'print-bleed']);
  const mm = points => Math.round(points * 25.4 / 72 * 1000) / 1000;
  for (const marks of [false, true]) {
    const html = (marks ? buildPrintDocumentHtml(doc, 'A5 proof', '', { bleed }) : buildDocumentHtml(doc, 'A5 proof', ''))
      .replace(/<link[^>]*fonts.googleapis.com[^>]*>/g, '');
    const bytes = await renderPdfRaw(html, doc, { marks, bleed });
    const pdf = await PDFDocument.load(bytes);
    assert.equal(pdf.getPageCount(), 1);
    const sheet = pdf.getPage(0);
    const trim = sheet.getTrimBox();
    assert.deepEqual([mm(trim.width), mm(trim.height), mm(trim.x), mm(trim.y)], [148, 210, marks ? 3 : 0, marks ? 3 : 0]);
    assert.deepEqual([mm(sheet.getWidth()), mm(sheet.getHeight())], marks ? [154, 216] : [148, 210]);
    assert.match(execFileSync('pdftotext', ['-', '-'], { input: bytes, encoding: 'utf8' }), /A5 print specimen/);
  }
  console.log('A5 print: safe-area and bleed checks, exact trim and sheet boxes, selectable text passed');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
