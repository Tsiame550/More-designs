/**
 * Playwright PDF render for Studio (shared by route + worker).
 * Phase 6: optional PDF/X-intent post-process via pdf-lib.
 */

'use strict';

const { imposedSheetSize } = require('./studioExport');
const { launchStudioBrowser } = require('./studioBrowser');
const {expandExportPages}=require('./studioExportBounds');

const { applyPdfxIntent } = require('./studioPdfx');

/** Render pdf raw. Returns pdf. */
async function renderPdfRaw(html, doc, opts) {
  opts = opts || {};
  if(opts.outside&&(opts.marks||opts.impose))throw Error('Expanded artwork cannot be combined with crop marks or imposition.');
  let playwright;
  try { playwright = require('playwright'); } catch (_) { return null; }
  const browser = await launchStudioBrowser({chromium:playwright.chromium});
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle' });
    const bleed = opts.marks ? (opts.bleed || 9) : 0;
    let size = opts.impose
      ? imposedSheetSize(doc, opts.impose, bleed)
      : (/** Initialize the local renderPdfRaw subtask immediately. */ function () {
        const first = doc.pages[0] || { width: 816, height: 1056 };
        return { width: first.width + bleed * 2, height: first.height + bleed * 2 };
      })();
    await page.evaluate(/** Complete page.evaluate; run Promise.all and map. */ async () => { await document.fonts.ready; await Promise.all([...document.images].map(/** Compute catch. */ image => image.decode().catch(/** Ignore this rejected optional operation. */ () => {}))); });
    const expanded=await expandExportPages(page,opts);if(expanded)size={width:expanded[0].width,height:expanded[0].height};
    if (!opts.impose) {
      const dimensions = expanded||doc.pages.map(/** Build a result with width, height. */ design => ({ width: design.width + bleed * 2, height: design.height + bleed * 2 }));
      const rules = dimensions.map(/** Complete dimensions.map. */ (dimension, index) => '@page studio_page_' + index + '{size:' + dimension.width + 'px ' + dimension.height + 'px;margin:0}').join('');
      await page.addStyleTag({ content: rules + '.studio-page:last-child,.studio-print-sheet:last-child{break-after:auto!important;page-break-after:auto!important}' });
      await page.evaluate(/** Complete page.evaluate; run document.querySelectorAll. */ () => { const sheets = document.querySelectorAll('.studio-print-sheet'); const pages = sheets.length ? sheets : document.querySelectorAll('.studio-page'); pages.forEach(/** Update element.style.page, element.style.breakAfter, element.style.flexShrink from pages. */ (element, index) => { element.style.page = 'studio_page_' + index; element.style.breakAfter = index === pages.length - 1 ? 'auto' : 'page'; element.style.flexShrink = '0'; }); });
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
      output.getPages().forEach(/** Apply sheet.setBleedBox and sheet.getWidth to this entry. */ (sheet, index) => {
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

/** Compute wants pdfx. */
function wantsPdfx(doc, opts) {
  opts = opts || {};
  if(opts.outside)return false;
  if (opts.pdfx === false || opts.pdfxIntent === false) return false;
  if (opts.pdfx || opts.pdfxIntent || opts.forcePdfx) return true;
  const pe = doc && doc.printExport;
  if (!pe) return false;
  return pe.preset === 'pdfx1a' || pe.preset === 'press' || !!pe.pdfxIntent;
}

/** Render pdf. Returns raw. */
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
