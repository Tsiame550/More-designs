/**
 * Playwright PDF render for Studio (shared by route + worker).
 * Phase 6: optional PDF/X-intent post-process via pdf-lib.
 */

'use strict';

const { imposedSheetSize } = require('./studioExport');
const fs = require('fs');

const { applyPdfxIntent } = require('./studioPdfx');

async function renderPdfRaw(html, doc, opts) {
  opts = opts || {};
  let playwright;
  try { playwright = require('playwright'); } catch (_) { return null; }
  const browser = await playwright.chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined) });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle' });
    const bleed = opts.marks ? (opts.bleed || 9) : 0;
    const size = opts.impose
      ? imposedSheetSize(doc, opts.impose, bleed)
      : (function () {
        const first = doc.pages[0] || { width: 816, height: 1056 };
        return { width: first.width + bleed * 2, height: first.height + bleed * 2 };
      })();
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(image => image.decode().catch(() => {}))); });
    if (!opts.impose) {
      const dimensions = doc.pages.map(design => ({ width: design.width + bleed * 2, height: design.height + bleed * 2 }));
      const rules = dimensions.map((dimension, index) => '@page studio_page_' + index + '{size:' + dimension.width + 'px ' + dimension.height + 'px;margin:0}').join('');
      await page.addStyleTag({ content: rules + '.studio-page:last-child,.studio-print-sheet:last-child{break-after:auto!important;page-break-after:auto!important}' });
      await page.evaluate(() => { const sheets = document.querySelectorAll('.studio-print-sheet'); const pages = sheets.length ? sheets : document.querySelectorAll('.studio-page'); pages.forEach((element, index) => { element.style.page = 'studio_page_' + index; element.style.breakAfter = index === pages.length - 1 ? 'auto' : 'page'; element.style.flexShrink = '0'; }); });
    }
    const pdf = await page.pdf({
      printBackground: true,
      preferCSSPageSize: !opts.impose,
      width: size.width + 'px',
      height: size.height + 'px',
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });
    if (opts.marks && !opts.impose) {
      const { PDFDocument } = require('pdf-lib');
      const output = await PDFDocument.load(pdf);
      output.getPages().forEach((sheet, index) => {
        const design = doc.pages[index] || doc.pages[0], inset = bleed * .75;
        sheet.setBleedBox(0, 0, sheet.getWidth(), sheet.getHeight());
        sheet.setTrimBox(inset, inset, design.width * .75, design.height * .75);
      });
      return Buffer.from(await output.save());
    }
    return pdf;
  } finally {
    await browser.close();
  }
}

function wantsPdfx(doc, opts) {
  opts = opts || {};
  if (opts.pdfx === false || opts.pdfxIntent === false) return false;
  if (opts.pdfx || opts.pdfxIntent || opts.forcePdfx) return true;
  const pe = doc && doc.printExport;
  if (!pe) return false;
  return pe.preset === 'pdfx1a' || pe.preset === 'press' || !!pe.pdfxIntent;
}

async function renderPdf(html, doc, opts) {
  opts = opts || {};
  const raw = await renderPdfRaw(html, doc, opts);
  if (!raw) return null;
  if (!wantsPdfx(doc, opts)) return raw;

  const pdfx = opts.pdfx === true || opts.pdfx === 1 || opts.pdfx === '1'
    ? '1a'
    : (opts.pdfx || (doc.printExport && doc.printExport.preset === 'pdfx1a' ? '1a' : '4'));

  try {
    const result = await applyPdfxIntent(raw, doc, Object.assign({}, opts, { pdfx: pdfx }));
    if (!result) return raw;
    if (doc) {
      if (!doc.pdfx) doc.pdfx = {};
      doc.pdfx.lastReport = result.report;
      doc.pdfx.lastAt = new Date().toISOString();
    }
    return result.pdf;
  } catch (err) {
    if (opts.strictPdfx) throw err;
    return raw;
  }
}

module.exports = { renderPdf, renderPdfRaw, wantsPdfx };
