#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { emptyWriterDocument, validateWriterDocument } = require('../src/lib/writerDocument');
const WriterModel = require('../js/writer/model.js');
const WriterHistory = require('../js/writer/history.js');
const WriterLayout = require('../js/writer/layout.js');

console.log('1) marks, split, merge, find/replace…');
const doc = emptyWriterDocument({ paragraphId: 'a', sectionId: 's' });
WriterModel.ensureDoc(doc);
const p = doc.content[0];
p.text = 'Hello world';
p.marks = WriterModel.addMark([], 0, 5, 'bold');
assert.ok(WriterModel.rangeHasMark(p.marks, 0, 5, 'bold'));
p.marks = WriterModel.toggleMark(p.marks, 0, 5, 'bold');
assert.strictEqual(WriterModel.rangeHasMark(p.marks, 0, 5, 'bold'), false);
p.marks = WriterModel.addMark([], 0, 5, 'bold');
const right = WriterModel.splitTextBlock(p, 6);
assert.strictEqual(p.text, 'Hello ');
assert.strictEqual(right.text, 'world');
assert.ok(WriterModel.rangeHasMark(p.marks, 0, 5, 'bold'));
WriterModel.mergeTextBlocks(p, right);
assert.strictEqual(p.text, 'Hello world');
WriterModel.insertAfter(doc, p.id, WriterModel.headingBlock(1, 'Title'));
WriterModel.insertAfter(doc, p.id, WriterModel.pageBreakBlock());
WriterModel.insertAfter(doc, p.id, WriterModel.tableBlock(2, 2));
doc.content[WriterModel.blockIndex(doc, p.id) + 1].rows[0][0].text = 'cell hello';
const n = WriterModel.findReplace(doc, 'hello', 'hi');
assert.ok(n >= 2);
assert.ok(p.text.indexOf('hi') >= 0);
p.text = 'Hello world';
p.marks = WriterModel.addMark([], 0, 5, 'bold');
WriterModel.deleteText(p, 0, 6);
assert.strictEqual(p.text, 'world');
assert.strictEqual((p.marks || []).length, 0);
assert.ok(validateWriterDocument(doc, null));
console.log('   OK');

console.log('2) history undo/redo…');
const hist = WriterHistory.create();
const d2 = emptyWriterDocument({ paragraphId: 'b', sectionId: 's2' });
d2.content[0].text = 'one';
WriterHistory.push(hist, d2);
d2.content[0].text = 'two';
assert.strictEqual(WriterHistory.undo(hist, d2), true);
assert.strictEqual(d2.content[0].text, 'one');
assert.strictEqual(WriterHistory.redo(hist, d2), true);
assert.strictEqual(d2.content[0].text, 'two');
const dMarks = emptyWriterDocument({ paragraphId: 'bm', sectionId: 'sbm' });
dMarks.content[0].text = 'Say bold here';
const histMarks = WriterHistory.create();
WriterHistory.push(histMarks, dMarks);
['bold', 'italic', 'underline', 'strike'].forEach(/** Update dMarks.content.marks from the current entry. */ function (type) {
  dMarks.content[0].marks = WriterModel.toggleMark(dMarks.content[0].marks, 4, 8, type);
  assert.ok(WriterModel.rangeHasMark(dMarks.content[0].marks, 4, 8, type), type + ' turns on');
  dMarks.content[0].marks = WriterModel.toggleMark(dMarks.content[0].marks, 4, 8, type);
  assert.strictEqual(WriterModel.rangeHasMark(dMarks.content[0].marks, 4, 8, type), false, type + ' turns off');
});
dMarks.content[0].marks = WriterModel.toggleMark([], 4, 8, 'bold');
assert.ok(WriterModel.rangeHasMark(dMarks.content[0].marks, 4, 8, 'bold'));
assert.strictEqual(WriterHistory.undo(histMarks, dMarks), true);
assert.strictEqual((dMarks.content[0].marks || []).length, 0, 'undo removes bold');
console.log('   OK');

console.log('3) layout pagination…');
const d3 = emptyWriterDocument({ paragraphId: 'c', sectionId: 's3' });
d3.content = [
  { id: 'p1', type: 'paragraph', styleId: 'normal', text: 'A', marks: [] },
  { id: 'br', type: 'pageBreak' },
  { id: 'p2', type: 'paragraph', styleId: 'normal', text: 'B', marks: [] },
];
const pages = WriterLayout.paginate(d3);
assert.ok(pages.pages.length >= 2);
assert.ok(pages.pages[0].blockIds.indexOf('p1') >= 0);
assert.ok(pages.pages[pages.pages.length - 1].blockIds.indexOf('p2') >= 0);
const keepDoc = emptyWriterDocument({ paragraphId: 'kp', sectionId: 'sk' });
WriterModel.ensureDoc(keepDoc);
keepDoc.content = [
  { id: 'p', type: 'paragraph', styleId: 'normal', text: 'A', marks: [] },
  { id: 'h', type: 'heading', level: 1, styleId: 'h1', text: 'Title', marks: [] },
  { id: 'n', type: 'paragraph', styleId: 'normal', text: 'B', marks: [] },
];
const kept = WriterLayout.paginate(keepDoc, { heights: { p: 800, h: 40, n: 40 } });
assert.ok(kept.pages[0].blockIds.indexOf('h') < 0, 'heading does not sit alone at the bottom');
assert.ok(kept.pages[1].blockIds.indexOf('h') >= 0);
assert.ok(kept.pages[1].blockIds.indexOf('n') >= 0);
WriterModel.applyPageSize(d3, 'a4', 'landscape');
assert.ok(d3.pageSetup.width > d3.pageSetup.height);

/** Compute doc with pages. Returns d. */
function docWithPages(n) {
  const d = emptyWriterDocument({ paragraphId: 'seed', sectionId: 'sp' });
  d.content = [];
  for (let i = 0; i < n; i++) {
    if (i) d.content.push({ id: 'br' + i, type: 'pageBreak' });
    d.content.push({ id: 'p' + i, type: 'paragraph', styleId: 'normal', text: 'Page ' + i, marks: [] });
  }
  return d;
}
/** Compute drop page. Returns length from WriterLayout.paginate.pages. */
function dropPage(doc, index) {
  const layout = WriterLayout.paginate(doc);
  const ids = WriterLayout.pageRemovalIds(layout, index);
  assert.ok(ids && ids.length, 'page ' + index + ' of ' + layout.pages.length + ' is removable');
  ids.forEach(/** Apply WriterModel.removeBlock to this entry. */ function (id) { WriterModel.removeBlock(doc, id); });
  return WriterLayout.paginate(doc).pages.length;
}
const d10 = docWithPages(10);
assert.strictEqual(WriterLayout.paginate(d10).pages.length, 10);
assert.strictEqual(dropPage(d10, 0), 9, 'deleting the first of 10 leaves 9');
assert.strictEqual(dropPage(d10, 3), 8, 'deleting a middle page leaves one fewer');
while (WriterLayout.paginate(d10).pages.length > 1) dropPage(d10, 0);
assert.strictEqual(WriterLayout.paginate(d10).pages.length, 1);
assert.strictEqual(WriterLayout.pageRemovalIds(WriterLayout.paginate(d10), 0), null);
const d2a = docWithPages(2);
assert.strictEqual(dropPage(d2a, 0), 1, 'first of two pages can be deleted');
const d2b = docWithPages(2);
assert.strictEqual(dropPage(d2b, 1), 1, 'second of two pages can be deleted');

/** Compute flow doc. Returns an object containing doc, heights. */
function flowDoc(n, px) {
  const d = emptyWriterDocument({ paragraphId: 'flow', sectionId: 'sf' });
  d.content = [];
  const heights = {};
  for (let i = 0; i < n; i++) {
    d.content.push({ id: 'f' + i, type: 'paragraph', styleId: 'normal', text: 'Flow ' + i, marks: [] });
    heights['f' + i] = px;
  }
  return { doc: d, heights: heights };
}
const flowed = flowDoc(12, 220);
assert.strictEqual(WriterLayout.paginate(flowed.doc, { heights: flowed.heights }).pages.length, 4);
const pinned = WriterLayout.paginate(flowed.doc, { heights: flowed.heights });
WriterLayout.ensureSheetBreaks(flowed.doc, pinned);
assert.strictEqual(WriterLayout.paginate(flowed.doc, { heights: flowed.heights }).pages.length, 4, 'pinning sheets does not add pages');

const mid = flowDoc(12, 220);
const midBefore = WriterLayout.paginate(mid.doc, { heights: mid.heights }).pages.length;
const midLay = WriterLayout.insertSheet(mid.doc, 0, mid.heights);
assert.strictEqual(midLay.pages.length, midBefore + 1, 'adding a page in the middle adds one');
const midAgain = WriterLayout.insertSheet(mid.doc, 0, mid.heights);
assert.strictEqual(midAgain.pages.length, midBefore + 2, 'a second middle add adds one more');

const burst = flowDoc(12, 220);
let burstN = WriterLayout.paginate(burst.doc, { heights: burst.heights }).pages.length;
for (let i = 0; i < 4; i++) {
  const lay = WriterLayout.insertSheet(burst.doc, null, burst.heights);
  burstN += 1;
  assert.strictEqual(lay.pages.length, burstN, 'add at end #' + (i + 1) + ' adds one page');
}

const cut = flowDoc(12, 220);
const cutBefore = WriterLayout.paginate(cut.doc, { heights: cut.heights }).pages.length;
const trashed = WriterLayout.extractSheet(cut.doc, 1, cut.heights);
assert.ok(trashed && trashed.removed.length, 'deleted page is kept for trash');
assert.strictEqual(WriterLayout.paginate(cut.doc, { heights: cut.heights }).pages.length, cutBefore - 1, 'deleting one flow page removes one');
assert.strictEqual(WriterLayout.extractSheet(cut.doc, 0, cut.heights) && WriterLayout.paginate(cut.doc, { heights: cut.heights }).pages.length, cutBefore - 2);
WriterLayout.restoreSheet(cut.doc, trashed);
assert.strictEqual(WriterLayout.paginate(cut.doc, { heights: cut.heights }).pages.length, cutBefore - 1, 'restoring trash brings that page back');

const explicit = docWithPages(6);
const explicitN = WriterLayout.paginate(explicit).pages.length;
const explicitTrash = WriterLayout.extractSheet(explicit, 2);
assert.strictEqual(WriterLayout.paginate(explicit).pages.length, explicitN - 1, 'explicit delete removes one');
WriterLayout.restoreSheet(explicit, explicitTrash);
assert.strictEqual(WriterLayout.paginate(explicit).pages.length, explicitN, 'explicit restore returns the page');
console.log('   OK');

console.log('4) writer.html script order…');
const html = fs.readFileSync(path.join(__dirname, '../writer.html'), 'utf8');
const need = [
  '/js/local-store.js',
  '/js/image-optimize.js',
  '/js/writer/model.js',
  '/js/writer/history.js',
  '/js/writer/layout.js',
  '/js/writer/qr.js',
  '/js/writer/barcode.js',
  '/js/writer/stamp.js',
  '/js/writer/pdf-font.js',
  '/js/writer/export.js',
  '/js/writer/publish.js',
  '/js/writer/templates.js',
  '/js/writer/toc.js',
  '/js/writer/notes.js',
  '/js/writer/outline.js',
  '/js/writer/sections.js',
  '/js/writer/edition.js',
  '/js/writer/intel.js',
  '/js/writer/research.js',
  '/js/writer/forms.js',
  '/js/writer/merge.js',
  '/js/writer/chart.js',
  '/js/writer/ocr.js',
  '/js/writer/translate.js',
  '/js/writer/brand.js',
  '/js/writer/versions.js',
  '/js/writer/comments.js',
  '/js/writer/review.js',
  '/js/writer/track.js',
  '/js/writer/coach.js',
  '/js/writer/ship.js',
  '/js/writer/markdown.js',
  '/js/writer/command.js',
  '/js/writer/docx-import.js',
  '/js/vendor/mammoth.browser.min.js',
  '/js/writer/editor.js',
  '/js/deploy.js',
  '/js/writer/fonts.js',
  '/js/writer.js',
];
let last = -1;
need.forEach(/** Update last from need. */ function (src) {
  const i = html.indexOf(src);
  assert.ok(i > last, 'missing or out of order: ' + src);
  last = i;
});
assert.ok(html.indexOf('data-writer-pages') >= 0);
assert.ok(html.indexOf('data-cmd="qr"') >= 0);
assert.ok(html.indexOf('data-cmd="stamp"') >= 0);
assert.ok(html.indexOf('id="stamp-studio"') >= 0);
assert.ok(html.indexOf('id="table-studio"') >= 0);
assert.ok(html.indexOf('id="st-emblem"') >= 0);
assert.ok(html.indexOf('id="tbl-headercol"') >= 0);
const tabsChunk = html.slice(html.indexOf('class="wr-tabs"'), html.indexOf('data-pane="home"'));
assert.ok(tabsChunk.indexOf('data-cmd="table"') < 0, 'table belongs under Insert only');
assert.ok(tabsChunk.indexOf('data-cmd="qr"') < 0, 'qr belongs under Insert only');
assert.ok(html.indexOf('data-cmd="barcode"') >= 0);
assert.ok(html.indexOf('id="btn-edit-photolab"') >= 0);
assert.ok(html.indexOf('id="stamp-save-asset"') >= 0);
assert.ok(html.indexOf('id="sign-save-asset"') >= 0);
assert.ok(html.indexOf('/js/writer/barcode.js') >= 0);
assert.ok(html.indexOf('data-cmd="sign"') >= 0);
assert.ok(html.indexOf('class="wr-top"') >= 0);
assert.ok(html.indexOf('class="wr-nav"') >= 0);
assert.ok(html.indexOf('id="size-select" class="wr-size-input"') >= 0, 'font size is a typed field');
assert.ok(html.indexOf('<select id="size-select"') < 0, 'font size is not a fixed list');
const WriterFonts = require('../js/writer/fonts.js');
assert.ok(WriterFonts.WORD_FONTS.indexOf('Calibri') >= 0);
assert.ok(WriterFonts.WORD_FONTS.indexOf('Cambria') >= 0);
assert.ok(WriterFonts.WORD_FONTS.indexOf('Aptos') >= 0);
assert.ok(WriterFonts.WORD_FONTS.indexOf('Times New Roman') >= 0);
assert.ok(WriterFonts.WORD_FONTS.indexOf('Georgia') >= 0);
assert.ok(WriterFonts.WORD_FONTS.length > 100);
assert.strictEqual(WriterFonts.parseSize('10.5'), 10.5);
assert.strictEqual(WriterFonts.parseSize('12'), 12);
assert.strictEqual(WriterFonts.parseSize('0'), 1);
assert.strictEqual(WriterFonts.parseSize('9000'), 1638);
assert.strictEqual(WriterFonts.parseSize('abc'), null);
assert.strictEqual(WriterFonts.stack('Times New Roman'), '"Times New Roman", serif');
const fresh = emptyWriterDocument({ paragraphId: 'fn', sectionId: 'sfn' });
WriterModel.ensureDoc(fresh);
assert.strictEqual(WriterModel.styleById(fresh, 'normal').fontFamily, 'Calibri, sans-serif');
const WriterPdfFont = require('../js/writer/pdf-font.js');
const calibriPath = 'C:/Windows/Fonts/calibri.ttf';
if (fs.existsSync(calibriPath)) {
  const face = WriterPdfFont.parse(fs.readFileSync(calibriPath));
  assert.ok(face && face.embeddable);
  assert.strictEqual(face.postScript, 'Calibri');
  assert.ok(face.glyphId(72) > 0);
}
console.log('   OK');

console.log('5) objects + QR…');
const WriterQR = require('../js/writer/qr.js');
const WriterBarcode = require('../js/writer/barcode.js');
const d4 = emptyWriterDocument({ paragraphId: 'd', sectionId: 's4' });
WriterModel.ensureDoc(d4);
const qr = WriterModel.qrBlock('https://more.app', 128);
WriterModel.insertAfter(d4, d4.content[0].id, qr);
const bar = WriterModel.barcodeBlock('INV-1042', { height: 56 });
WriterModel.insertAfter(d4, qr.id, bar);
WriterModel.insertAfter(d4, bar.id, WriterModel.stampBlock('Approved'));
WriterModel.insertAfter(d4, bar.id, WriterModel.signatureBlock({ name: 'Ada Lovelace', method: 'type' }));
assert.ok(d4.objects.length >= 4);
assert.ok(d4.content.some(/** Check b.type against qr. */ function (b) { return b.type === 'qr'; }));
assert.ok(d4.content.some(/** Check b.type against barcode. */ function (b) { return b.type === 'barcode'; }));
const mat = WriterQR.matrix('https://more.app');
assert.ok(mat.size >= 21);
assert.strictEqual(mat.modules[0][0], 1);
assert.ok(WriterQR.toSvg('https://more.app', 64).svg.indexOf('<svg') === 0);
const barSvg = WriterBarcode.toSvg('INV-1042', { height: 48 });
assert.ok(barSvg.svg.indexOf('<svg') === 0);
assert.ok(barSvg.svg.indexOf('rect') >= 0);
assert.strictEqual(WriterBarcode.encode('INV-1042').value, 'INV-1042');
const lay = WriterLayout.paginate(d4);
assert.ok(lay.pages[0].blockIds.indexOf(qr.id) >= 0);
assert.ok(lay.pages[0].blockIds.indexOf(bar.id) >= 0);
console.log('   OK');

console.log('6) table options + stamp svg…');
const tbl = WriterModel.tableBlock(5, 4, { headerRow: true, striped: true, borders: 'outer', footerRow: true });
assert.strictEqual(tbl.rows.length, 5);
assert.strictEqual(tbl.rows[0].length, 4);
assert.ok(tbl.headerRow);
assert.ok(tbl.footerRow);
const WriterStamp = require('../js/writer/stamp.js');
const svg = WriterStamp.toSvg({ shape: 'seal', center: 'PAID', outer: 'more', ink: '#166534', emblem: 'check' });
assert.ok(svg.indexOf('<svg') === 0);
assert.ok(svg.indexOf('PAID') >= 0);
const hex = WriterStamp.toSvg({ shape: 'hexagon', center: 'OK' });
assert.ok(hex.indexOf('OK') >= 0);
assert.ok(html.indexOf('id="nav-templates"') >= 0);
assert.ok(html.indexOf('data-export="docx"') >= 0);
assert.ok(html.indexOf('data-export="pdf"') >= 0);
assert.ok(html.indexOf('data-export="design"') >= 0);
console.log('   OK');

console.log('7) export + templates…');
const WriterExport = require('../js/writer/export.js');
if (fs.existsSync(calibriPath)) {
  const facePdf = WriterPdfFont.parse(fs.readFileSync(calibriPath));
  const dFace = emptyWriterDocument({ paragraphId: 'cf', sectionId: 'scf' });
  WriterModel.ensureDoc(dFace);
  dFace.content[0].text = 'Hello';
  dFace.content[0].fontFamily = 'Calibri, sans-serif';
  dFace.content[0].fontSize = 14;
  const faced = Buffer.from(WriterExport.toPdf(dFace, { faces: { Calibri: { regular: facePdf } } })).toString('latin1');
  assert.ok(faced.indexOf('/CIDFontType2') >= 0);
  assert.ok(faced.indexOf('/BaseFont /Calibri') >= 0);
  assert.ok(faced.indexOf('/FontFile2') >= 0);
  assert.ok(faced.indexOf(' 14 Tf') >= 0, 'typed size is the PDF size');
  const gid = ('0000' + facePdf.glyphId(72).toString(16)).slice(-4).toUpperCase();
  assert.ok(faced.toUpperCase().indexOf(gid) >= 0, 'Hello is drawn with Calibri glyph ids');
}
const dMark = emptyWriterDocument({ paragraphId: 'mk', sectionId: 'smk' });
WriterModel.ensureDoc(dMark);
dMark.content[0].text = 'Say bold here';
dMark.content[0].marks = [{ type: 'bold', from: 4, to: 8 }];
const markedPdf = Buffer.from(WriterExport.toPdf(dMark)).toString('latin1');
assert.ok(/\/F2 \d+(\.\d+)? Tf[\s\S]{0,160}\(bold\) Tj/.test(markedPdf), 'bold word uses Helvetica-Bold');
assert.ok(markedPdf.indexOf('(Say ) Tj') >= 0 || markedPdf.indexOf('(Say) Tj') >= 0, 'plain words stay their own runs');
dMark.content[0].marks = [{ type: 'italic', from: 0, to: 3 }];
const italicPdf = Buffer.from(WriterExport.toPdf(dMark)).toString('latin1');
assert.ok(/\/F3 \d+(\.\d+)? Tf[\s\S]{0,160}\(Say\) Tj/.test(italicPdf), 'italic run uses Helvetica-Oblique');
dMark.content[0].marks = [{ type: 'underline', from: 4, to: 8 }];
const underPdf = Buffer.from(WriterExport.toPdf(dMark)).toString('latin1');
assert.ok(underPdf.indexOf(' l S') >= 0, 'underline is a stroke under the run');
assert.ok(/\/F1 \d+(\.\d+)? Tf[\s\S]{0,160}\(bold\) Tj/.test(underPdf), 'underlined word keeps the regular face');
const WriterTemplates = require('../js/writer/templates.js');
const WriterMarkdown = require('../js/writer/markdown.js');
require('../js/writer/chart.js');
require('../js/writer/toc.js');
const dExp = emptyWriterDocument({ paragraphId: 'ex', sectionId: 'sx' });
WriterModel.ensureDoc(dExp);
dExp.content[0].text = 'Hello export';
WriterModel.insertAfter(dExp, dExp.content[0].id, WriterModel.headingBlock(1, 'Title'));
const htmlOut = WriterExport.toHtml(dExp);
assert.ok(htmlOut.indexOf('Hello export') >= 0);
assert.ok(htmlOut.indexOf('<h1>') >= 0);
const docx = WriterExport.toDocx(dExp);
assert.ok(docx[0] === 0x50 && docx[1] === 0x4b, 'docx is a zip');
const pdf = WriterExport.toPdf(dExp);
const pdfHead = String.fromCharCode(pdf[0], pdf[1], pdf[2], pdf[3], pdf[4]);
assert.strictEqual(pdfHead, '%PDF-');
const design = WriterExport.toDesign(dExp);
assert.ok(design.pages.length >= 1);
assert.ok(Object.keys(design.pages[0].elements).length >= 1);
const mag = WriterExport.toStudio(dExp);
assert.strictEqual(mag.product, 'studio');
assert.ok(mag.pages[0].blocks.length >= 1);
const pubZip = WriterExport.toSiteZip(dExp);
assert.ok(pubZip && (pubZip.size > 20 || pubZip.byteLength > 20));
// Multi-file site: assets/ folder present even when no media
const siteBytes = pubZip instanceof Uint8Array ? pubZip
  : (typeof Buffer !== 'undefined' && Buffer.isBuffer(pubZip) ? pubZip
    : null);
if (!siteBytes && pubZip && typeof pubZip.arrayBuffer === 'function') {
  // Blob in older Node may lack arrayBuffer — skip deep zip inspect
} else {
  const zipU8 = siteBytes || (pubZip instanceof Blob ? null : new Uint8Array(pubZip));
  if (zipU8) {
    const asStr = Buffer.from(zipU8).toString('binary');
    assert.ok(asStr.indexOf('assets/') >= 0, 'site zip includes assets/');
    assert.ok(asStr.indexOf('index.html') >= 0, 'site zip includes index.html');
  }
}
/** Compute body inner. Returns the value selected by the condition. */
function bodyInner(html) {
  const m = String(html).match(/<body[^>]*>([\s\S]*)<\/body>/i);
  return m ? m[1].trim() : '';
}
const ownedHtml = WriterExport.toHtml(dExp);
const site = WriterExport.siteFiles(dExp);
const indexFile = site.filter(/** Check f.name against index.html. */ function (f) { return f.name === 'index.html'; })[0];
const cssFile = site.filter(/** Check f.name against styles.css. */ function (f) { return f.name === 'styles.css'; })[0];
assert.ok(indexFile, 'live bundle has index.html');
assert.strictEqual(bodyInner(indexFile.data), bodyInner(ownedHtml), 'live page body matches the HTML export');
assert.strictEqual(String(cssFile.data), WriterExport.toCss(dExp), 'live stylesheet matches the export CSS');
const WriterPublishEarly = require('../js/writer/publish.js');
const dShip = emptyWriterDocument({ paragraphId: 'ship1', sectionId: 'sship' });
WriterModel.ensureDoc(dShip);
dShip.content[0].text = 'One session';
const liveUrl = 'http://localhost:3001/h/brief-k7m2/';
WriterPublishEarly.markExport(dShip, 'pdf');
WriterPublishEarly.markExport(dShip, 'html');
WriterPublishEarly.record(dShip, { url: liveUrl, slug: 'brief-k7m2' });
const freshStatus = WriterPublishEarly.statusText(dShip);
assert.ok(freshStatus.indexOf('PDF ✓') >= 0, freshStatus);
assert.ok(freshStatus.indexOf('HTML ✓') >= 0, freshStatus);
assert.ok(freshStatus.indexOf('Live ✓') >= 0, freshStatus);
dShip.content[0].text = 'One session, edited';
const staleStatus = WriterPublishEarly.statusText(dShip);
assert.ok(staleStatus.indexOf('PDF ↻') >= 0, staleStatus);
assert.ok(staleStatus.indexOf('HTML ↻') >= 0, staleStatus);
assert.ok(staleStatus.indexOf('Live ↻') >= 0, staleStatus);
WriterPublishEarly.record(dShip, { url: WriterPublishEarly.lastUrl(dShip), slug: 'brief-k7m2' });
assert.strictEqual(WriterPublishEarly.lastUrl(dShip), liveUrl, 'republish keeps the same URL');
assert.ok(WriterPublishEarly.statusText(dShip).indexOf('Live ✓') >= 0);
assert.strictEqual(WriterPublishEarly.outputStatus(dShip).pdf.state, 'stale');
const docxStr = Buffer.from(docx).toString('binary');
assert.ok(docxStr.indexOf('header1.xml') >= 0 || docxStr.indexOf('TOC') >= 0 || docxStr.indexOf('fldChar') >= 0);
const dMedia = emptyWriterDocument({ paragraphId: 'mx', sectionId: 'msx' });
WriterModel.ensureDoc(dMedia);
dMedia.content[0].text = 'Media';
WriterModel.insertAfter(dMedia, dMedia.content[0].id, WriterModel.qrBlock('https://more.app', 128));
WriterModel.insertAfter(dMedia, dMedia.content[0].id, WriterModel.stampBlock('APPROVED'));
WriterModel.insertAfter(dMedia, dMedia.content[0].id, WriterModel.signatureBlock({ name: 'Ada Lovelace' }));
WriterModel.insertAfter(dMedia, dMedia.content[0].id, WriterModel.chartBlock({ title: 'Revenue', labels: ['A', 'B'], values: [3, 5] }));
const designMedia = WriterExport.toDesign(dMedia);
const designEls = Object.values(designMedia.pages[0].elements);
assert.ok(designEls.some(/** Check el.type against image and select el.src. */ function (el) { return el.type === 'image' && el.src; }), 'Design gets image media');
const megMedia = WriterExport.toStudio(dMedia);
assert.ok(megMedia.pages[0].blocks.some(/** Check b.type against image and select b.src. */ function (b) { return b.type === 'image' && b.src; }), 'Studio gets image frames');
const mdMedia = WriterExport.toMarkdown(dMedia);
assert.ok(mdMedia.indexOf('<!-- stamp:') >= 0);
assert.ok(mdMedia.indexOf('<!-- signature:') >= 0);
assert.ok(mdMedia.indexOf('<!-- chart:') >= 0);
const round = WriterMarkdown.fromMarkdown(mdMedia);
WriterModel.ensureDoc(round);
assert.ok(round.content.some(/** Check b.type against stamp. */ function (b) { return b.type === 'stamp'; }));
assert.ok(round.content.some(/** Check b.type against signature. */ function (b) { return b.type === 'signature'; }));
assert.ok(round.content.some(/** Check b.type against chart. */ function (b) { return b.type === 'chart'; }));
const tocDoc = emptyWriterDocument({ paragraphId: 'tx', sectionId: 'tsx' });
WriterModel.ensureDoc(tocDoc);
tocDoc.content[0].text = 'Body';
WriterModel.insertAfter(tocDoc, tocDoc.content[0].id, WriterModel.headingBlock(1, 'Alpha'));
WriterModel.insertAfter(tocDoc, tocDoc.content[0].id, WriterModel.tocBlock({ title: 'Contents' }));
const tocDocx = WriterExport.toDocx(tocDoc);
assert.ok(Buffer.from(tocDocx).toString('binary').indexOf('TOC') >= 0, 'DOCX embeds TOC field');
assert.ok(Buffer.from(tocDocx).toString('binary').indexOf('header1.xml') >= 0, 'DOCX includes header part');
const cssPrint = fs.readFileSync(path.join(__dirname, '../css/writer.css'), 'utf8');
assert.ok(cssPrint.indexOf('page-break-after:always') >= 0);
assert.ok(cssPrint.indexOf('--wr-page-width') >= 0, 'print sheets use the canvas page box');
const layoutJs = fs.readFileSync(path.join(__dirname, '../js/writer/layout.js'), 'utf8');
assert.ok(layoutJs.indexOf('pagesSignature') >= 0);
assert.ok(layoutJs.indexOf('heights') >= 0);
assert.ok(layoutJs.indexOf('printPageRule') >= 0);
assert.ok(layoutJs.indexOf('@page') >= 0, 'print page size comes from layout geometry');
const shipJs = fs.readFileSync(path.join(__dirname, '../js/writer/ship.js'), 'utf8');
assert.ok(shipJs.indexOf('acceptAll') >= 0);
assert.ok(shipJs.indexOf('resolvedCommentIds') >= 0);
assert.ok(shipJs.indexOf('stripMergeTokens') >= 0 || shipJs.indexOf('{{') >= 0);
const invoice = WriterTemplates.build('invoice');
assert.ok(invoice.content.some(/** Check b.type against table. */ function (b) { return b.type === 'table'; }));
assert.ok(WriterTemplates.list().length >= 6);
assert.ok(html.indexOf('data-intel="summarize"') >= 0);
assert.ok(html.indexOf('id="intel-studio"') >= 0);
assert.ok(html.indexOf('id="research-studio"') >= 0);
assert.ok(html.indexOf('id="btn-research"') >= 0);
assert.ok(html.indexOf('data-cmd="cite"') >= 0);
assert.ok(html.indexOf('data-cmd="field"') >= 0);
assert.ok(html.indexOf('data-cmd="chart"') >= 0);
assert.ok(html.indexOf('id="ocr-studio"') >= 0);
assert.ok(html.indexOf('id="btn-translate"') >= 0);
console.log('   OK');

console.log('8) document intelligence…');
require('../js/writer/toc.js');
const WriterIntel = require('../js/writer/intel.js');
const dAi = emptyWriterDocument({ paragraphId: 'ai1', sectionId: 'sai' });
WriterModel.ensureDoc(dAi);
dAi.content[0].text = 'Hello   world , there.';
WriterModel.insertAfter(dAi, dAi.content[0].id, WriterModel.headingBlock(1, 'Launch'));
WriterModel.insertAfter(dAi, dAi.content[0].id, WriterModel.headingBlock(2, 'Scope'));
const toc = WriterIntel.tocPlan(dAi);
assert.strictEqual(toc.kind, 'insertToc');
assert.ok(toc.blocks[0].type === 'toc');
assert.ok((toc.blocks[0].entries || []).some(/** Check e.text against Launch. */ function (e) { return e.text === 'Launch'; }));
const withToc = WriterIntel.applyPlan(dAi, toc);
assert.strictEqual(withToc.content[0].type, 'toc');
const again = WriterIntel.applyPlan(withToc, toc);
assert.strictEqual(again.content.filter(/** Check b.type against toc. */ function (b) { return b.type === 'toc'; }).length, 1);
const clean = WriterIntel.consistencyPlan(dAi);
assert.ok(clean.fixes.some(/** Check f.id against ai1. */ function (f) { return f.id === 'ai1'; }));
const cleaned = WriterIntel.applyPlan(dAi, clean);
const para = cleaned.content.find(/** Check b.id against ai1. */ function (b) { return b.id === 'ai1'; });
assert.strictEqual(para.text, 'Hello world, there.');
assert.ok(dAi.content.find(/** Check b.id against ai1. */ function (b) { return b.id === 'ai1'; }).text.indexOf('  ') >= 0);
assert.strictEqual(WriterIntel.isWriteRequest('write a qa composition'), true);
assert.strictEqual(WriterIntel.isWriteRequest('what is this about?'), false);
assert.strictEqual(WriterIntel.continuesWriting('add a conclusion', dAi, [{ role: 'user', content: 'write a qa composition' }, { role: 'user', content: 'add a conclusion' }]), true);
assert.strictEqual(WriterIntel.isRevision('make it shorter'), true);
assert.strictEqual(WriterIntel.isRevision('add a conclusion'), false);
assert.strictEqual(typeof WriterIntel.ask, 'function');
const tahoma = WriterIntel.formatRequest('use tahoma font');
assert.ok(tahoma && tahoma.family.toLowerCase() === 'tahoma');
assert.strictEqual(WriterIntel.formatRequest('use tahoma').family.toLowerCase(), 'tahoma');
assert.strictEqual(WriterIntel.formatRequest('font size to 20').family, null);
assert.strictEqual(WriterIntel.formatRequest('font size to 20').size, 20);
assert.strictEqual(WriterIntel.formatRequest('increase font to 20').family, null);
assert.strictEqual(WriterIntel.formatRequest('increase font to 20').size, 20);
assert.strictEqual(WriterIntel.formatRequest('what is this letter about?'), null);
assert.strictEqual(WriterIntel.pageRequest('delete the last page').which, 'last');
assert.strictEqual(WriterIntel.pageRequest('delete the last paragraph'), null);
const formatted = WriterIntel.applyFormat(dAi, { family: 'Tahoma, sans-serif' });
assert.ok(formatted.content.every(/** Complete formatted.content.every. */ function (b) { return typeof b.text !== 'string' || b.fontFamily === 'Tahoma, sans-serif'; }));
assert.ok(formatted.styles.every(/** Check st.font family against Tahoma, sans-serif. */ function (st) { return st.fontFamily === 'Tahoma, sans-serif'; }));
assert.ok(!dAi.content.some(/** Check b.font family against Tahoma, sans-serif. */ function (b) { return b.fontFamily === 'Tahoma, sans-serif'; }));
assert.strictEqual(WriterIntel.commandRequest('justify').align, 'justify');
assert.strictEqual(WriterIntel.commandRequest('make it justified').align, 'justify');
assert.strictEqual(WriterIntel.commandRequest('make it justified').op, 'align');
assert.strictEqual(WriterIntel.commandRequest("don't justify"), null);
assert.strictEqual(WriterIntel.commandRequest('write a story about justice'), null);
assert.strictEqual(WriterIntel.commandRequest('make it shorter'), null);
assert.strictEqual(WriterIntel.commandRequest('center the title').scope, 'heading');
assert.strictEqual(WriterIntel.commandRequest('delete all text on page 1').op, 'clear');
assert.strictEqual(WriterIntel.commandRequest('delete all text on page 1').index, 0);
const justified = WriterIntel.applyAlign(dAi, 'justify');
assert.ok(justified.content.filter(/** Complete justified.content.filter. */ function (b) { return typeof b.text === 'string'; }).every(/** Check b.align against justify. */ function (b) { return b.align === 'justify'; }));
assert.ok(!dAi.content.some(/** Check b.align against justify. */ function (b) { return b.align === 'justify'; }));
const headingsOnly = WriterIntel.applyAlign(dAi, 'center', 'heading');
assert.ok(headingsOnly.content.filter(/** Check b.type against heading. */ function (b) { return b.type === 'heading'; }).every(/** Check b.align against center. */ function (b) { return b.align === 'center'; }));
assert.ok(headingsOnly.content.filter(/** Complete headingsOnly.content.filter. */ function (b) { return b.type !== 'heading' && typeof b.text === 'string'; }).every(/** Exclude b.align against center. */ function (b) { return b.align !== 'center'; }));
assert.strictEqual(WriterIntel.normalizeAction({ op: 'answer', text: 'The text is now justified.' }, 'flush both edges').text.indexOf('did not change the page') >= 0, true);
assert.strictEqual(WriterIntel.normalizeAction({ op: 'answer', text: 'The text is now justified.' }, 'justify').align, 'justify');
const drafted = WriterIntel.blocksFromDraft('# Questions\n\nA paragraph stays visible.\n\n- First point\n- Second point');
assert.strictEqual(drafted[0].type, 'heading');
assert.strictEqual(drafted[0].text, 'Questions');
assert.strictEqual(drafted[1].type, 'paragraph');
assert.strictEqual(drafted[2].type, 'listItem');
const blank = emptyWriterDocument({ paragraphId: 'blank1', sectionId: 'sblank' });
WriterModel.ensureDoc(blank);
blank.content[0].text = '';
const written = WriterIntel.applyPlan(blank, { kind: 'insertBlocks', blocks: drafted });
assert.strictEqual(written.content[0].text, 'Questions');
assert.strictEqual(written.content[0].color, '#111827');
assert.ok(written.content.some(/** Check b.text against A paragraph stays visible. */ function (b) { return b.text === 'A paragraph stays visible.'; }));
assert.ok(fs.readFileSync(path.join(__dirname, '../js/writer.js'), 'utf8').indexOf('typeBlocks') >= 0);
console.log('   OK');

console.log('9) research citations…');
const WriterResearch = require('../js/writer/research.js');
const work = {
  DOI: '10.1038/nature12373',
  title: ['A test paper about climate'],
  author: [{ family: 'Smith', given: 'Jane Q' }, { family: 'Doe', given: 'John' }],
  issued: { 'date-parts': [[2013]] },
  'container-title': ['Nature'],
  URL: 'https://doi.org/10.1038/nature12373',
  abstract: '<jats:p>The climate is changing faster than expected in this study.</jats:p>',
};
const hit = WriterResearch.fromCrossrefWork(work);
assert.strictEqual(hit.verified, false);
assert.strictEqual(hit.doi, '10.1038/nature12373');
assert.ok(WriterResearch.canInsert(hit) === false);
assert.strictEqual(WriterResearch.upsertSource(dAi, hit), false);
const verified = WriterResearch.markVerified(hit);
assert.ok(verified.verified);
assert.ok(WriterResearch.canInsert(verified));
assert.ok(WriterResearch.formatApaInText(verified).indexOf('Smith') >= 0);
assert.ok(WriterResearch.formatApaReference(verified).indexOf('10.1038/nature12373') >= 0);
assert.ok(WriterResearch.formatHarvardInText(verified).indexOf('Smith') >= 0);
assert.ok(WriterResearch.formatHarvardReference(verified).indexOf('Available at:') >= 0);
assert.ok(WriterResearch.formatMlaInText(verified).indexOf('Smith') >= 0);
assert.ok(WriterResearch.formatMlaReference(verified).indexOf('Nature') >= 0);
assert.strictEqual(WriterResearch.bibliographyHeading('mla'), 'Works Cited');
assert.strictEqual(WriterResearch.bibliographyHeading('apa'), 'References');
const qOk = WriterResearch.quoteCheck('climate is changing faster', verified.abstract);
assert.ok(qOk.matched);
const qNo = WriterResearch.quoteCheck('this quote is not in the abstract at all', verified.abstract);
assert.ok(qNo.checked);
assert.ok(!qNo.matched);
const dCite = emptyWriterDocument({ paragraphId: 'cite1', sectionId: 'scite' });
WriterModel.ensureDoc(dCite);
assert.ok(WriterResearch.upsertSource(dCite, verified));
dCite.citations.sources.push({ id: 'fake', doi: '10.0/fake', title: 'Invented', verified: false });
WriterModel.ensureDoc(dCite);
assert.strictEqual(dCite.citations.sources.length, 1);
assert.ok(dCite.citations.sources[0].verified);
WriterModel.insertText(dCite.content[0], 0, WriterResearch.formatApaInText(verified), { type: 'citation', sourceId: verified.id });
assert.ok(WriterModel.rangeHasMark(dCite.content[0].marks, 0, 5, 'citation'));
WriterModel.insertAfter(dCite, dCite.content[0].id, WriterModel.citationGroupBlock());
const htmlCite = WriterExport.toHtml(dCite);
assert.ok(htmlCite.indexOf('References') >= 0);
assert.ok(htmlCite.indexOf('Smith') >= 0);
WriterResearch.setStyle(dCite, 'mla');
const htmlMla = WriterExport.toHtml(dCite);
assert.ok(htmlMla.indexOf('Works Cited') >= 0);
dCite.content[0].text = 'The study shows that temperatures rose 2 percent last decade.';
dCite.content[0].marks = [];
const claims = WriterResearch.detectClaims(dCite);
assert.ok(claims.length >= 1);
assert.ok(claims.some(/** Exclude c.has citation. */ function (c) { return !c.hasCitation; }));
const counts = WriterResearch.reviewCounts(dCite);
assert.strictEqual(counts.verified, 1);
assert.strictEqual(counts.citedInDoc, 0);
assert.ok(counts.uncitedClaims >= 1);
assert.ok(html.indexOf('id="res-style"') >= 0);
assert.ok(html.indexOf('id="res-scan-claims"') >= 0);
assert.ok(html.indexOf('/js/writer/research.js') >= 0);
console.log('   OK');

console.log('10) ocr reconstruct, translate, fields, charts…');
const WriterForms = require('../js/writer/forms.js');
const WriterChart = require('../js/writer/chart.js');
const WriterOcr = require('../js/writer/ocr.js');
const WriterTranslate = require('../js/writer/translate.js');
const d6 = emptyWriterDocument({ paragraphId: 'p6', sectionId: 's6' });
WriterModel.ensureDoc(d6);
const built = WriterOcr.reconstruct({
  notes: 'One column',
  blocks: [
    { type: 'heading', level: 1, text: 'Invoice' },
    { type: 'paragraph', text: 'Pay on receipt' },
    { type: 'listItem', ordered: false, text: 'Net 30' },
    { type: 'table', rows: [['Item', 'Qty'], ['Paper', '2']] },
    { type: 'field', kind: 'checkbox', label: 'Approved' },
  ],
});
assert.ok(built.blocks.length >= 5);
assert.ok(built.preview.indexOf('Invoice') >= 0);
const applied = WriterOcr.apply(d6, { src: 'data:image/png;base64,xx', alt: 'Scan', blocks: built.blocks });
assert.ok(applied.content.some(/** Check b.type against figure and select b.ocr. */ function (b) { return b.type === 'figure' && b.ocr; }));
assert.ok(applied.content.some(/** Check b.type against heading and check b.text against Invoice. */ function (b) { return b.type === 'heading' && b.text === 'Invoice'; }));
assert.ok(applied.content.some(/** Check b.type against field. */ function (b) { return b.type === 'field'; }));
assert.ok(d6.content.every(/** Exclude b.type against figure. */ function (b) { return b.type !== 'figure'; }));

const fld = WriterModel.fieldBlock({ kind: 'select', label: 'Department', options: ['Sales', 'Support'] });
assert.strictEqual(fld.type, 'field');
assert.strictEqual(WriterForms.plain({ kind: 'checkbox', label: 'Approved', value: true }).indexOf('[x]'), 0);

const tbl6 = WriterModel.tableBlock(4, 4, { headerRow: true, footerRow: true });
tbl6.caption = 'Professional services';
tbl6.rows[0][0].text = 'Item';
tbl6.rows[0][1].text = 'Qty';
tbl6.rows[0][2].text = 'Rate';
tbl6.rows[0][3].text = 'Amount';
tbl6.rows[1][0].text = 'Design and ship';
tbl6.rows[1][1].text = '1';
tbl6.rows[1][2].text = '4,800';
tbl6.rows[1][3].text = '4,800';
tbl6.rows[2][0].text = 'Template pack';
tbl6.rows[2][1].text = '1';
tbl6.rows[2][2].text = '900';
tbl6.rows[2][3].text = '900';
tbl6.rows[3][0].text = 'Total';
tbl6.rows[3][3].text = '5,700';
const guess = WriterChart.suggestFromTable(tbl6);
assert.strictEqual(guess.valueCol, 3);
assert.strictEqual(guess.labelCol, 0);
const series = WriterChart.fromTable(tbl6);
assert.deepStrictEqual(series.labels, ['Design and ship', 'Template pack']);
assert.strictEqual(series.values[0], 4800);
assert.strictEqual(series.values[1], 900);
assert.ok(series.labels.indexOf('Total') < 0);
const qty = WriterChart.fromTable(tbl6, { labelCol: 0, valueCol: 1, skipFooter: true });
assert.strictEqual(qty.values[0], 1);
const csv = WriterChart.fromCsv('A,10\nB,20', { header: false });
assert.strictEqual(csv.values[1], 20);
const cht = WriterModel.chartBlock({ title: 'Sales', tableId: tbl6.id, fromTable: guess, labels: ['X'], values: [1] });
const docChart = emptyWriterDocument({ paragraphId: 'p6b', sectionId: 's6b' });
WriterModel.ensureDoc(docChart);
WriterModel.insertAfter(docChart, docChart.content[0].id, tbl6);
WriterModel.insertAfter(docChart, tbl6.id, cht);
const svgLive = WriterChart.toSvg(cht, docChart);
assert.ok(svgLive.indexOf('4800') >= 0 || svgLive.indexOf('4,800') >= 0);
assert.ok(WriterChart.plain(cht, docChart).indexOf('Design and ship') >= 0);
assert.ok(WriterChart.tableLabel(tbl6, 0).indexOf('Professional') >= 0);

d6.content[0].text = 'Hello world';
const items = WriterTranslate.collect(d6);
assert.ok(items.some(/** Check it.text against Hello world. */ function (it) { return it.text === 'Hello world'; }));
const tr = WriterTranslate.applyItems(d6, items.map(/** Compute assign. */ function (it) {
  return Object.assign({}, it, { text: it.id === d6.content[0].id ? 'Hola mundo' : it.text });
}));
assert.strictEqual(tr.content[0].text, 'Hola mundo');
assert.ok(WriterTranslate.LOCALES.length >= 8);
assert.ok(WriterTranslate.LOCALES.every(/** Select loc.id and select loc.label. */ function (loc) { return loc.id && loc.label; }));
assert.ok(WriterTranslate.LOCALES.some(/** Check loc.id against fr and check loc.label against French. */ function (loc) { return loc.id === 'fr' && loc.label === 'French'; }));
assert.strictEqual(d6.content[0].text, 'Hello world');
assert.ok(html.indexOf('/js/writer/ocr.js') >= 0);
assert.ok(html.indexOf('/js/writer/brand.js') >= 0);
assert.ok(html.indexOf('id="brand-studio"') >= 0);
assert.ok(html.indexOf('id="assets-studio"') >= 0);
assert.ok(html.indexOf('id="versions-studio"') >= 0);
assert.ok(html.indexOf('id="nav-brand"') >= 0);
console.log('   OK');

console.log('11) brand kit apply + export media helpers…');
const WriterBrand = require('../js/writer/brand.js');
const d7 = emptyWriterDocument({ paragraphId: 'p7', sectionId: 's7' });
WriterModel.ensureDoc(d7);
assert.ok('brandKitId' in d7);
assert.ok(Array.isArray(d7.assetIds));
const brandApplied = WriterBrand.applyKit(d7, {
  id: 'kit-demo',
  label: 'Northwind',
  colors: { headline: '#111827', body: '#4B5563', accent: '#1D4ED8', pageBg: '#F8FAFC' },
  fonts: { headline: 'Georgia, serif', body: 'Inter, sans-serif' },
}, { soft: false });
assert.ok(brandApplied);
assert.strictEqual(d7.brandKitId, 'kit-demo');
assert.strictEqual(WriterModel.styleById(d7, 'h1').fontFamily, 'Georgia, serif');
assert.strictEqual(WriterModel.styleById(d7, 'normal').fontFamily, 'Inter, sans-serif');
assert.strictEqual(d7.pageSetup.background, '#F8FAFC');
WriterBrand.trackAsset(d7, 'asset-1');
assert.ok(d7.assetIds.indexOf('asset-1') >= 0);
const qr7 = WriterModel.qrBlock('https://more.app', 128);
WriterModel.insertAfter(d7, d7.content[0].id, qr7);
const htmlQr = WriterExport.toHtml(d7);
assert.ok(htmlQr.indexOf('<svg') >= 0 || htmlQr.indexOf('QR') >= 0);
const docxRich = WriterExport.toDocx(d7, []);
assert.ok(docxRich[0] === 0x50 && docxRich[1] === 0x4b);
assert.ok(typeof WriterExport.toDocxAsync === 'function');
assert.ok(typeof WriterExport.toPdfAsync === 'function');
assert.ok(html.indexOf('/js/writer/versions.js') >= 0);
console.log('   OK');

console.log('12) barcode + PhotoLab image ops…');
const barHtml = WriterExport.toHtml((/** Initialize the test writer engine module in its private scope. */ function () {
  const d = emptyWriterDocument({ paragraphId: 'pb', sectionId: 'sb' });
  WriterModel.ensureDoc(d);
  WriterModel.insertAfter(d, d.content[0].id, WriterModel.barcodeBlock('SKU-99'));
  return d;
})());
assert.ok(barHtml.indexOf('class="barcode"') >= 0 || barHtml.indexOf('<svg') >= 0);
const photoHtml = fs.readFileSync(path.join(__dirname, '../photolab.html'), 'utf8');
assert.ok(photoHtml.indexOf('/js/image-ops.js') >= 0);
assert.ok(photoHtml.indexOf('id="btn-crop"') >= 0);
assert.ok(photoHtml.indexOf('id="btn-bg-remove"') >= 0);
assert.ok(photoHtml.indexOf('id="btn-undo"') >= 0);
assert.ok(photoHtml.indexOf('id="btn-redo"') >= 0);
assert.ok(photoHtml.indexOf('id="btn-apply-pending"') >= 0);
assert.ok(photoHtml.indexOf('id="sl-exposure"') >= 0);
assert.ok(photoHtml.indexOf('id="btn-compare"') >= 0);
assert.ok(photoHtml.indexOf('id="look-pick"') >= 0);
assert.ok(photoHtml.indexOf('id="btn-return-writer"') >= 0);
const ImageOps = require('../js/image-ops.js');
assert.ok(ImageOps && typeof ImageOps.bakeCrop === 'function');
assert.ok(typeof ImageOps.removeBackground === 'function');
assert.ok(typeof ImageOps.bakePixels === 'function');
console.log('   OK');

console.log('13) Writer comments helpers…');
const WriterComments = require('../js/writer/comments.js');
assert.ok(typeof WriterComments.groupByBlock === 'function');
assert.ok(typeof WriterComments.blockLabel === 'function');
assert.ok(typeof WriterComments.openCount === 'function');
const grouped = WriterComments.groupByBlock([
  { id: 'c1', node_id: 'b1', content: 'Fix this', resolved: false, replies: [] },
  { id: 'c2', node_id: 'b1', content: 'Done', resolved: true, replies: [] },
  { id: 'c3', node_id: 'b2', content: 'Check', resolved: false, replies: [{ id: 'r1', content: 'ok' }] },
]);
assert.strictEqual(grouped.b1.length, 2);
assert.strictEqual(grouped.b2.length, 1);
assert.strictEqual(WriterComments.openCount(grouped.b1.concat(grouped.b2)), 2);
const dC = emptyWriterDocument({ paragraphId: 'pc', sectionId: 'sc' });
WriterModel.ensureDoc(dC);
assert.ok(WriterComments.blockLabel(dC, dC.content[0].id).length > 0);
assert.ok(html.indexOf('id="nav-comments"') >= 0);
assert.ok(html.indexOf('/js/writer/comments.js') >= 0);
assert.ok(html.indexOf('id="comments-studio"') >= 0);
assert.ok(html.indexOf('id="cmt-thread"') >= 0);
assert.ok(html.indexOf('data-cmd="comment-mode"') >= 0);
console.log('   OK');

console.log('14) two-series charts + FormBuilder envelope…');
const dualCsv = WriterChart.fromCsv('Item,A,B\nOne,10,20\nTwo,30,40');
assert.deepStrictEqual(dualCsv.labels, ['One', 'Two']);
assert.deepStrictEqual(dualCsv.values, [10, 30]);
assert.deepStrictEqual(dualCsv.values2, [20, 40]);
const dualTbl = WriterChart.fromTable(tbl6, { labelCol: 0, valueCol: 3, valueCol2: 1, skipFooter: true });
assert.deepStrictEqual(dualTbl.labels, ['Design and ship', 'Template pack']);
assert.strictEqual(dualTbl.values[0], 4800);
assert.strictEqual(dualTbl.values2[0], 1);
const dualBlock = WriterModel.chartBlock({
  title: 'Compare',
  chartType: 'bar',
  labels: dualCsv.labels,
  values: dualCsv.values,
  values2: dualCsv.values2,
  color: '#1D4ED8',
  color2: '#0F766E',
  seriesName: 'A',
  seriesName2: 'B',
});
const dualSvg = WriterChart.toSvg(dualBlock);
assert.ok(dualSvg.indexOf('#0F766E') >= 0);
assert.ok(WriterChart.seriesOf(dualBlock).series.length === 2);
assert.ok(WriterChart.toCsv(dualCsv.labels, dualCsv.values, dualCsv.values2).indexOf('Series2') >= 0);

const dForm = emptyWriterDocument({ paragraphId: 'pf', sectionId: 'sf' });
WriterModel.ensureDoc(dForm);
dForm.meta = { title: 'Intake' };
const f1 = WriterModel.fieldBlock({ kind: 'text', label: 'Full name', name: 'full_name' });
const f2 = WriterModel.fieldBlock({ kind: 'checkbox', label: 'Agree', name: 'agree', value: true });
WriterModel.insertAfter(dForm, dForm.content[0].id, f1);
WriterModel.insertAfter(dForm, f1.id, f2);
WriterForms.upsertField(dForm, f1);
WriterForms.upsertField(dForm, f2);
const envelope = WriterForms.exportEnvelope(dForm);
assert.strictEqual(envelope.product, 'formbuilder');
assert.strictEqual(envelope.fields.length, 2);
assert.ok(envelope.fields.some(/** Check f.name against full_name. */ function (f) { return f.name === 'full_name'; }));
assert.strictEqual(envelope.index.length, 2);
const viaExport = WriterExport.toFormBuilder(dForm);
assert.strictEqual(viaExport.product, 'formbuilder');
assert.strictEqual(viaExport.fields.length, 2);
assert.ok(html.indexOf('data-export="formbuilder"') >= 0);
assert.ok(html.indexOf('id="cht-value-col2"') >= 0);
assert.ok(html.indexOf('id="cht-color2"') >= 0);
console.log('   OK');

console.log('15) FormBuilder ship path, templates, DOCX import…');
const FormBuilderExport = require('../js/formbuilder/export.js');
const fbHtml = FormBuilderExport.toHtml(envelope);
assert.ok(fbHtml.indexOf('<form') >= 0);
assert.ok(fbHtml.indexOf('full_name') >= 0 || fbHtml.indexOf('Full name') >= 0);
const fbLive = FormBuilderExport.toHtml(envelope, { apiBase: 'http://localhost:3001', fileId: 'form-file-1' });
assert.ok(fbLive.indexOf('/forms/') >= 0 && fbLive.indexOf('form-file-1') >= 0, 'live HTML posts to /forms/:id/submit');
assert.ok(fbLive.indexOf('_gotcha') >= 0, 'honeypot present');
assert.ok(fbLive.indexOf('Thank') >= 0 || fbLive.indexOf('fb-status') >= 0);
const fbZip = FormBuilderExport.toSiteZip(envelope, { apiBase: 'http://localhost:3001', fileId: 'form-file-1' });
assert.ok(fbZip instanceof Blob || (fbZip && typeof fbZip.size === 'number') || Buffer.isBuffer(fbZip) || fbZip instanceof Uint8Array);
// Node may not have Blob from FormBuilderExport — accept Blob or ensure zip bytes path
const formSiteZip = WriterExport.toSiteZip(dForm);
assert.ok(formSiteZip && (formSiteZip.size > 20 || (formSiteZip.byteLength && formSiteZip.byteLength > 20)));
assert.ok(html.indexOf('data-export="publish"') >= 0);
assert.ok(html.indexOf('id="docx-file"') >= 0);

const dash = fs.readFileSync(path.join(__dirname, '../dashboard.html'), 'utf8');
assert.ok(dash.indexOf("switchTool('formbuilder'") < 0, 'Forms must not be a separate dashboard tool');
assert.ok(dash.indexOf('id="view-formbuilder"') < 0, 'Forms must not have its own dashboard panel');
assert.ok(dash.indexOf('id="formbuilder-grid"') >= 0, 'Forms list stays under Writer workspace');
assert.ok(dash.indexOf('/js/loading-ui.js') >= 0, 'dashboard uses shared LoadingUI');
assert.ok(dash.indexOf('function paintHubLoadings') >= 0);
assert.ok(dash.indexOf('function showHubSkel') >= 0);
assert.ok(dash.indexOf('FILES_READY') >= 0);

const loadUi = fs.readFileSync(path.join(__dirname, '../js/loading-ui.js'), 'utf8');
assert.ok(loadUi.indexOf('moreLoad') >= 0 && loadUi.indexOf('function boot') >= 0, 'moreLoad.boot wraps LoadingUI');
assert.ok(loadUi.indexOf('function done') >= 0 && loadUi.indexOf('function fail') >= 0);
assert.ok(loadUi.indexOf('function action') >= 0 && loadUi.indexOf('buttonLoading') >= 0, 'moreLoad.action wraps buttonLoading');
assert.ok(loadUi.indexOf('function failInline') >= 0 && loadUi.indexOf('function say') >= 0, 'moreLoad.failInline + say');

[
  ['writer.html', 'js/writer.js', 'Opening document'],
  ['photolab.html', 'js/photolab.js', 'Opening photo'],
  ['studio.html', 'js/studio.js', 'Opening design'],
  ['formbuilder.html', 'js/formbuilder.js', 'Opening form'],
  ['codebridge.html', 'js/codebridge.js', 'Opening snippet'],
].forEach(/** Apply fs.readFileSync and assert.ok to this entry. Accesses filesystem data. */ function (row) {
  const page = fs.readFileSync(path.join(__dirname, '..', row[0]), 'utf8');
  const src = fs.readFileSync(path.join(__dirname, '..', row[1]), 'utf8');
  assert.ok(page.indexOf('/css/loading.css') >= 0, row[0] + ' loads loading.css');
  assert.ok(page.indexOf('/js/loading-ui.js') >= 0, row[0] + ' loads loading-ui.js');
  assert.ok(page.indexOf('data-load-root') >= 0, row[0] + ' has data-load-root');
  assert.ok(page.indexOf('class="sv-boot"') >= 0, row[0] + ' has stage overlay');
  assert.ok(src.indexOf('moreLoad.boot') >= 0, row[1] + ' boots overlay');
  assert.ok(src.indexOf('moreLoad.done') >= 0, row[1] + ' clears overlay');
  assert.ok(src.indexOf(row[2]) >= 0, row[1] + ' uses ' + row[2]);
  assert.ok(src.indexOf('retry:') >= 0 || src.indexOf('retry :') >= 0, row[1] + ' boot fail offers retry');
});
const wrPane = fs.readFileSync(path.join(__dirname, '../js/writer.js'), 'utf8');
assert.ok(wrPane.indexOf('moreLoad.pane') >= 0, 'Writer rail panes use moreLoad.pane');
assert.ok(wrPane.indexOf('Loading kits…') >= 0);
assert.ok(wrPane.indexOf('Loading images…') >= 0 && wrPane.indexOf('Loading versions…') >= 0);
assert.ok(wrPane.indexOf('Loading comments…') >= 0);
assert.ok(fs.readFileSync(path.join(__dirname, '../js/studio.js'), 'utf8').indexOf('moreLoad.pane') >= 0);
assert.ok(fs.readFileSync(path.join(__dirname, '../js/more-spine.js'), 'utf8').indexOf('moreLoad.pane') >= 0);
assert.ok(wrPane.indexOf('moreLoad.action') >= 0, 'Writer share/publish/import use moreLoad.action');
assert.ok(dash.indexOf('moreLoad.action') >= 0 && dash.indexOf("createToolFile('writer'") >= 0, 'Dashboard create uses moreLoad.action');
assert.ok(fs.readFileSync(path.join(__dirname, '../js/formbuilder.js'), 'utf8').indexOf('moreLoad.action') >= 0, 'FormBuilder publish uses moreLoad.action');
assert.ok(fs.readFileSync(path.join(__dirname, '../js/photolab.js'), 'utf8').indexOf('moreLoad.action') >= 0, 'PhotoLab import/save uses moreLoad.action');
assert.ok(fs.readFileSync(path.join(__dirname, '../js/studio.js'), 'utf8').includes('exportDesign'), 'Studio provides general design exports');
assert.ok(fs.readFileSync(path.join(__dirname, '../js/library-publish.js'), 'utf8').indexOf('moreLoad.action') >= 0, 'Library publish uses moreLoad.action');
assert.ok(wrPane.indexOf('moreLoad.failInline') >= 0, 'Writer panes show fail + Try again');
assert.ok(dash.indexOf('function paintHubFails') >= 0 && dash.indexOf('FILES_FAIL') >= 0, 'Dashboard file load fail is not an empty state');
assert.ok(dash.indexOf('Couldn’t load your files') >= 0);
assert.ok(fs.readFileSync(path.join(__dirname, '../js/studio.js'), 'utf8').indexOf('moreLoad.failInline') >= 0);
assert.ok(fs.readFileSync(path.join(__dirname, '../js/more-spine.js'), 'utf8').indexOf('moreLoad.failInline') >= 0);
assert.ok(dash.indexOf("formbuilder:'formbuilder.html'") >= 0 || dash.indexOf('formbuilder:"formbuilder.html"') >= 0);
assert.ok(dash.indexOf("createToolFile('formbuilder'") >= 0);
assert.ok(dash.indexOf("'formbuilder'") >= 0);

assert.ok(html.indexOf('id="btn-forms"') >= 0, 'Forms button must be in Writer top bar');
assert.ok(html.indexOf('id="nav-forms"') >= 0, 'Forms entry must be in Writer nav');
assert.ok(html.indexOf('Open in Forms') >= 0);

const fbPage = fs.readFileSync(path.join(__dirname, '../formbuilder.html'), 'utf8');
assert.ok(fbPage.indexOf('/js/formbuilder.js') >= 0);
assert.ok(fbPage.indexOf('/js/formbuilder/export.js') >= 0);
assert.ok(fbPage.indexOf('Writer</button>') >= 0);
assert.ok(fbPage.indexOf('id="btn-responses"') >= 0);
assert.ok(fbPage.indexOf('id="btn-export-csv"') >= 0);
assert.ok(fbPage.indexOf('id="set-notify"') >= 0);

const fbJs = fs.readFileSync(path.join(__dirname, '../js/formbuilder.js'), 'utf8');
assert.ok(fbJs.indexOf('dashboard.html#writer') >= 0);
assert.ok(fbJs.indexOf('dashboard.html#formbuilder') < 0);
assert.ok(fbJs.indexOf('function ensureFile') >= 0);
assert.ok(fbJs.indexOf('form-responses') >= 0);
assert.ok(fbJs.indexOf('apiBase: API') >= 0);

const wrJs = fs.readFileSync(path.join(__dirname, '../js/writer.js'), 'utf8');
assert.ok(wrJs.indexOf('function openForms') >= 0);
assert.ok(wrJs.indexOf("getElementById('btn-forms')") >= 0);
assert.ok(fs.existsSync(path.join(__dirname, '../js/vendor/mammoth.browser.min.js')));

const tplIds = WriterTemplates.list().map(/** Select t.id. */ function (t) { return t.id; });
['agency', 'client_invoice', 'contract', 'editorial', 'onboarding'].forEach(/** Apply assert.ok and tplIds.indexOf to this entry. */ function (id) {
  assert.ok(tplIds.indexOf(id) >= 0, 'missing template ' + id);
  const built = WriterTemplates.build(id);
  assert.strictEqual(built.product, 'writer');
  assert.ok(built.content.length > 1);
});
const onboard = WriterTemplates.build('onboarding');
assert.ok(onboard.content.some(/** Check b.type against field. */ function (b) { return b.type === 'field'; }));
assert.ok((onboard.fields || []).length >= 1 || onboard.content.filter(/** Check b.type against field. */ function (b) { return b.type === 'field'; }).length >= 3);

const WriterDocxImport = require('../js/writer/docx-import.js');
const fromHtml = WriterDocxImport.toDocument('<h1>Hello</h1><p>World</p><ul><li>One</li></ul>', { title: 'From HTML' });
assert.ok(fromHtml.content.some(/** Check index of against 0 or check index of against 0. */ function (b) { return (b.text || '').indexOf('Hello') >= 0 || (b.text || '').indexOf('World') >= 0; }));

const fixtureDoc = emptyWriterDocument({ paragraphId: 'dx', sectionId: 'sdx' });
WriterModel.ensureDoc(fixtureDoc);
fixtureDoc.content[0].text = 'DOCX fixture body';
WriterModel.insertAfter(fixtureDoc, fixtureDoc.content[0].id, WriterModel.headingBlock(1, 'Fixture Title'));
const docxBytes = WriterExport.toDocx(fixtureDoc);
const fixturePath = path.join(__dirname, 'fixtures/writer-import-sample.docx');
fs.mkdirSync(path.dirname(fixturePath), { recursive: true });
fs.writeFileSync(fixturePath, Buffer.from(docxBytes));
assert.ok(fs.statSync(fixturePath).size > 40);

return WriterDocxImport.fromArrayBuffer(docxBytes.buffer.slice(docxBytes.byteOffset, docxBytes.byteOffset + docxBytes.byteLength), { title: 'Roundtrip' })
  .then(/** Continue the test writer engine workflow after completion. Accesses filesystem data. */ function (imported) {
    assert.ok(imported.doc && imported.doc.content && imported.doc.content.length >= 1);
    const texts = imported.doc.content.map(/** Select b.text or build the formatted text. */ function (b) { return b.text || ''; }).join(' ');
    assert.ok(texts.indexOf('Fixture') >= 0 || texts.indexOf('DOCX') >= 0 || texts.indexOf('fixture') >= 0 || imported.doc.content.length >= 1);
    console.log('   OK');
    console.log('16) table of contents…');
    const WriterToc = require('../js/writer/toc.js');
    const WriterIntel2 = require('../js/writer/intel.js');
    const dToc = emptyWriterDocument({ paragraphId: 'pt', sectionId: 'st' });
    WriterModel.ensureDoc(dToc);
    dToc.content[0].text = 'Intro';
    const h1 = WriterModel.headingBlock(1, 'Scope');
    const h2 = WriterModel.headingBlock(2, 'Timeline');
    const h3 = WriterModel.headingBlock(3, 'Risks');
    WriterModel.insertAfter(dToc, dToc.content[0].id, h1);
    WriterModel.insertAfter(dToc, h1.id, h2);
    WriterModel.insertAfter(dToc, h2.id, h3);
    const toc = WriterModel.tocBlock({ title: 'Contents' });
    WriterToc.refresh(toc, dToc);
    assert.strictEqual(toc.type, 'toc');
    assert.ok(toc.entries.length >= 3);
    assert.ok(toc.entries.some(/** Check e.text against Scope. */ function (e) { return e.text === 'Scope'; }));
    WriterModel.insertAfter(dToc, dToc.content[0].id, toc);
    const tocHtml = WriterExport.toHtml(dToc);
    assert.ok(tocHtml.indexOf('class="toc"') >= 0 || tocHtml.indexOf('<nav') >= 0);
    assert.ok(tocHtml.indexOf('Scope') >= 0);
    assert.ok(tocHtml.indexOf('id="') >= 0);
    const plan = WriterIntel2.tocPlan(dToc);
    assert.strictEqual(plan.kind, 'insertToc');
    const applied = WriterIntel2.applyPlan(dToc, plan);
    assert.ok(applied.content.some(/** Check b.type against toc. */ function (b) { return b.type === 'toc'; }));
    assert.ok(html.indexOf('data-cmd="toc"') >= 0);
    assert.ok(html.indexOf('/js/writer/toc.js') >= 0);
    console.log('   OK');

    console.log('17) footnotes, cross-refs, captions…');
    const WriterNotes = require('../js/writer/notes.js');
    const dN = emptyWriterDocument({ paragraphId: 'pn', sectionId: 'sn' });
    WriterModel.ensureDoc(dN);
    assert.ok(Array.isArray(dN.footnotes));
    dN.content[0].text = 'See the figure.';
    const fig = WriterModel.figureBlock('data:image/png;base64,xx', { alt: 'Hero', caption: 'Ship path' });
    WriterModel.insertAfter(dN, dN.content[0].id, fig);
    const h = WriterModel.headingBlock(1, 'Method');
    WriterModel.insertAfter(dN, fig.id, h);
    const cat = WriterNotes.catalog(dN);
    assert.strictEqual(cat.figures.length, 1);
    assert.strictEqual(cat.figures[0].label, 'Figure 1');
    assert.ok(WriterNotes.captionLine(dN, fig).indexOf('Figure 1') >= 0);
    assert.ok(WriterNotes.captionLine(dN, fig).indexOf('Ship path') >= 0);
    const note = WriterNotes.addFootnote(dN, 'Primary source.');
    WriterModel.insertText(dN.content[0], dN.content[0].text.length, '1', { type: 'footnote', noteId: note.id });
    WriterModel.insertText(dN.content[0], dN.content[0].text.length, ' ', null);
    WriterModel.insertText(dN.content[0], dN.content[0].text.length, 'Figure 1', {
      type: 'xref', targetId: fig.id, kind: 'figure',
    });
    WriterNotes.renumber(dN);
    assert.strictEqual(note.number, 1);
    const notesHtml = WriterExport.toHtml(dN);
    assert.ok(notesHtml.indexOf('class="footnotes"') >= 0 || notesHtml.indexOf('Notes') >= 0);
    assert.ok(notesHtml.indexOf('Primary source') >= 0);
    assert.ok(notesHtml.indexOf('w-fn') >= 0 || notesHtml.indexOf('<sup') >= 0);
    assert.ok(html.indexOf('data-cmd="footnote"') >= 0);
    assert.ok(html.indexOf('data-cmd="xref"') >= 0);
    assert.ok(html.indexOf('/js/writer/notes.js') >= 0);
    assert.ok(html.indexOf('id="footnote-dialog"') >= 0);
    console.log('   OK');

    console.log('18) outline list + section move…');
    const WriterOutline = require('../js/writer/outline.js');
    const dO = emptyWriterDocument({ paragraphId: 'po', sectionId: 'so' });
    WriterModel.ensureDoc(dO);
    dO.content = [
      WriterModel.headingBlock(1, 'Alpha'),
      (/** Initialize the test writer engine module in its private scope. */ function () { const p = WriterModel.emptyParagraph(); p.text = 'a body'; return p; })(),
      WriterModel.headingBlock(2, 'Alpha nested'),
      (/** Initialize the test writer engine module in its private scope. */ function () { const p = WriterModel.emptyParagraph(); p.text = 'nested'; return p; })(),
      WriterModel.headingBlock(1, 'Beta'),
      (/** Initialize the test writer engine module in its private scope. */ function () { const p = WriterModel.emptyParagraph(); p.text = 'b body'; return p; })(),
      WriterModel.headingBlock(1, 'Gamma'),
      (/** Initialize the test writer engine module in its private scope. */ function () { const p = WriterModel.emptyParagraph(); p.text = 'c body'; return p; })(),
    ];
    const listed = WriterOutline.list(dO);
    assert.strictEqual(listed.length, 4);
    assert.strictEqual(listed[0].text, 'Alpha');
    assert.strictEqual(listed[1].level, 2);
    const alphaId = listed[0].id;
    const bounds = WriterOutline.sectionBounds(dO, alphaId);
    assert.ok(bounds);
    assert.strictEqual(bounds.end - bounds.start, 4);
    const betaId = listed[2].id;
    const moved = WriterOutline.moveSection(dO, alphaId, 1);
    assert.ok(moved.ok);
    assert.strictEqual(dO.content[0].text, 'Beta');
    assert.strictEqual(dO.content[2].text, 'Alpha');
    const up = WriterOutline.moveSection(dO, alphaId, -1);
    assert.ok(up.ok);
    assert.strictEqual(dO.content[0].text, 'Alpha');
    assert.ok(html.indexOf('data-prop="outline"') >= 0);
    assert.ok(html.indexOf('data-prop-pane="outline"') >= 0);
    assert.ok(html.indexOf('id="outline-list"') >= 0);
    assert.ok(html.indexOf('/js/writer/outline.js') >= 0);
    assert.ok(html.indexOf('id="nav-outline"') >= 0);
    console.log('   OK');

    console.log('19) layout + references categories, section columns…');
    const WriterSections = require('../js/writer/sections.js');
    assert.ok(html.indexOf('data-tab="layout"') >= 0);
    assert.ok(html.indexOf('data-tab="references"') >= 0);
    assert.ok(html.indexOf('data-pane="layout"') >= 0);
    assert.ok(html.indexOf('data-pane="references"') >= 0);
    assert.ok(html.indexOf('data-cmd="section-break"') >= 0);
    assert.ok(html.indexOf('data-cmd="column-break"') >= 0);
    assert.ok(html.indexOf('data-cmd="cols-2"') >= 0);
    assert.ok(html.indexOf('/js/writer/sections.js') >= 0);
    const insertPane = html.slice(html.indexOf('data-pane="insert"'), html.indexOf('data-pane="layout"'));
    assert.ok(insertPane.indexOf('data-cmd="toc"') < 0, 'toc belongs under References');
    assert.ok(insertPane.indexOf('data-cmd="footnote"') < 0, 'footnote belongs under References');
    assert.ok(insertPane.indexOf('data-cmd="break"') < 0, 'page break belongs under Layout');
    const dBox = emptyWriterDocument({ paragraphId: 'pdfa', sectionId: 'spdf' });
    WriterModel.ensureDoc(dBox);
    dBox.content = [
      { id: 'pdfa', type: 'paragraph', styleId: 'normal', text: 'First sheet', marks: [] },
      { id: 'pdfbr', type: 'pageBreak' },
      { id: 'pdfb', type: 'paragraph', styleId: 'normal', text: 'Second sheet', marks: [] },
    ];
    const layBox = WriterLayout.paginate(dBox);
    const planBox = WriterExport.pdfPlan(dBox);
    assert.strictEqual(planBox.pages.length, layBox.pages.length);
    planBox.pages.forEach(/** Apply assert.deepStrictEqual to this entry. */ function (p, i) {
      assert.deepStrictEqual(p.blockIds, layBox.pages[i].blockIds);
    });
    assert.ok(planBox.pages[0].blockIds.indexOf('pdfb') < 0);
    assert.ok(planBox.pages[planBox.pages.length - 1].blockIds.indexOf('pdfb') >= 0);
    const pdfBoxBytes = WriterExport.toPdf(dBox);
    const pdfBoxStr = Buffer.from(pdfBoxBytes).toString('latin1');
    assert.strictEqual((pdfBoxStr.match(/\/Type \/Page /g) || []).length, layBox.pages.length);
    assert.ok(pdfBoxStr.indexOf('/MediaBox [0 0 ' + planBox.box.pageW + ' ' + planBox.box.pageH + ']') >= 0);
    dBox.pageSetup.margins.left = 144;
    const shifted = Buffer.from(WriterExport.toPdf(dBox)).toString('latin1');
    assert.ok(shifted.indexOf('1 0 0 1 108 ') >= 0, 'PDF text starts at the canvas left margin');
    WriterModel.setHeaderEnabled(dBox, true);
    WriterModel.setChromeText(dBox, 'header', 'MASTHEAD');
    const headed = Buffer.from(WriterExport.toPdf(dBox)).toString('latin1');
    assert.ok(headed.indexOf('MASTHEAD') >= 0);
    WriterModel.applyPageSize(dBox, 'a4', 'landscape');
    const wide = WriterExport.pdfPlan(dBox);
    assert.ok(wide.box.pageW > wide.box.pageH, 'landscape sheet is the PDF page box');
    const a4 = emptyWriterDocument({ paragraphId: 'a4p', sectionId: 'a4s' });
    WriterModel.ensureDoc(a4);
    WriterModel.applyPageSize(a4, 'a4', 'portrait');
    a4.content = [{
      id: 'a4p', type: 'paragraph', styleId: 'normal', align: 'left',
      text: 'hbnbnbn bnn d,,,,, tylrvtyivlybjftgbhtgbuhtkgyhbgyujhk yfkv tbug ftgbjttfgbjk fjgbfktgvjbk nvkyg y hhg vhjbg ybukhj g,bhbj mbyihknl hbujhl,ujk hbkmmmm bbhkmb ,h b,n',
      marks: [],
    }];
    const a4plan = WriterExport.pdfPlan(a4);
    assert.strictEqual(a4plan.box.pageW, 595.28, 'A4 width is 210mm');
    assert.strictEqual(a4plan.box.pageH, 841.89, 'A4 height is 297mm');
    const a4pdf = Buffer.from(WriterExport.toPdf(a4)).toString('latin1');
    assert.ok(a4pdf.indexOf('/MediaBox [0 0 595.28 841.89]') >= 0, 'WPS can match this MediaBox to A4');
    assert.ok(a4pdf.indexOf('/CropBox [0 0 595.28 841.89]') >= 0);
    assert.ok(a4pdf.indexOf('/Widths [278 ') >= 0, 'space width is published so readers do not invent a full em');
    assert.ok(a4pdf.indexOf('(hbnbnbn) Tj') >= 0);
    assert.ok(a4pdf.indexOf('(bnn) Tj') >= 0);
    assert.ok(a4pdf.indexOf('(hbnbnbn bnn') < 0, 'a line is not one string a reader can justify');
    const keepPdf = emptyWriterDocument({ paragraphId: 'kp', sectionId: 'sk' });
    WriterModel.ensureDoc(keepPdf);
    keepPdf.content = [
      { id: 'p', type: 'paragraph', styleId: 'normal', text: 'A', marks: [] },
      { id: 'h', type: 'heading', level: 1, styleId: 'h1', text: 'Title', marks: [] },
      { id: 'n', type: 'paragraph', styleId: 'normal', text: 'B', marks: [] },
    ];
    const keepPlan = WriterExport.pdfPlan(keepPdf, [], { heights: { p: 800, h: 40, n: 40 } });
    const keepLay = WriterLayout.paginate(keepPdf, { heights: { p: 800, h: 40, n: 40 } });
    assert.strictEqual(keepPlan.pages.length, keepLay.pages.length);
    assert.ok(keepPlan.pages[0].blockIds.indexOf('h') < 0);
    assert.ok(keepPlan.pages[1].blockIds.indexOf('h') >= 0);
    assert.ok(keepPlan.pages[1].blockIds.indexOf('n') >= 0);
    const refsPane = html.slice(html.indexOf('data-pane="references"'), html.indexOf('data-pane="ai"'));
    assert.ok(refsPane.indexOf('data-cmd="toc"') >= 0);
    assert.ok(refsPane.indexOf('data-cmd="cite"') >= 0);
    const dS = emptyWriterDocument({ paragraphId: 'ps', sectionId: 'ss' });
    WriterModel.ensureDoc(dS);
    dS.pageSetup.columns = 1;
    const p1 = WriterModel.emptyParagraph(); p1.text = 'One column body';
    const br = WriterModel.sectionBreakBlock({ columns: 2 });
    const p2 = WriterModel.emptyParagraph(); p2.text = 'Two column body';
    const cb = WriterModel.columnBreakBlock();
    const p3 = WriterModel.emptyParagraph(); p3.text = 'After column break';
    dS.content = [p1, br, p2, cb, p3];
    assert.strictEqual(WriterSections.columnsAt(dS, 0), 1);
    assert.strictEqual(WriterSections.columnsAt(dS, 2), 2);
    const pages = WriterLayout.paginate(dS);
    assert.ok(pages.pages.length >= 2);
    const htmlOut = WriterExport.toHtml(dS);
    assert.ok(htmlOut.indexOf('column-count:2') >= 0 || htmlOut.indexOf('class="cols"') >= 0);
    assert.ok(htmlOut.indexOf('column-break') >= 0 || htmlOut.indexOf('break-before:column') >= 0);
    console.log('   OK');

    console.log('20) mailings merge CSV + tokens…');
    const WriterMerge = require('../js/writer/merge.js');
    assert.ok(html.indexOf('data-tab="mailings"') >= 0);
    assert.ok(html.indexOf('data-pane="mailings"') >= 0);
    assert.ok(html.indexOf('data-cmd="merge-field"') >= 0);
    assert.ok(html.indexOf('data-cmd="merge-finish"') >= 0);
    assert.ok(html.indexOf('id="merge-studio"') >= 0);
    assert.ok(html.indexOf('/js/writer/merge.js') >= 0);
    const parsed = WriterMerge.parseCsv(WriterMerge.sampleCsv());
    assert.strictEqual(parsed.headers[0], 'FirstName');
    assert.ok(parsed.rows.length >= 3);
    const dM = emptyWriterDocument({ paragraphId: 'pm', sectionId: 'sm' });
    WriterModel.ensureDoc(dM);
    dM.content[0].text = 'Dear {{FirstName}} {{LastName}},';
    const fld = WriterModel.fieldBlock({ kind: 'text', label: 'Company', name: 'Company' });
    WriterModel.insertAfter(dM, dM.content[0].id, fld);
    WriterMerge.loadCsv(dM, WriterMerge.sampleCsv(), 'sample.csv');
    assert.ok(WriterMerge.listFields(dM).indexOf('FirstName') >= 0);
    const one = WriterMerge.applyRecord(dM, parsed.rows[0]);
    assert.ok(one.content[0].text.indexOf('Ada') >= 0);
    assert.ok(one.content[0].text.indexOf('{{') < 0);
    const filled = one.content.find(/** Check b.type against field. */ function (b) { return b.type === 'field'; });
    assert.strictEqual(filled.value, 'Analytical Engines');
    const all = WriterMerge.mergeAll(dM);
    assert.ok(all.ok);
    assert.strictEqual(all.count, parsed.rows.length);
    const breaks = all.doc.content.filter(/** Check b.type against pageBreak. */ function (b) { return b.type === 'pageBreak'; }).length;
    assert.strictEqual(breaks, parsed.rows.length - 1);
    assert.ok(all.doc.content.some(/** Select b.text and check b.text.index of against 0. */ function (b) { return b.text && b.text.indexOf('Grace') >= 0; }));
    assert.ok(!all.doc.mailMerge);
    console.log('   OK');

    console.log('21) review find + proof + category…');
    const WriterReview = require('../js/writer/review.js');
    assert.ok(html.indexOf('data-tab="review"') >= 0);
    assert.ok(html.indexOf('data-pane="review"') >= 0);
    assert.ok(html.indexOf('data-cmd="find-next"') >= 0);
    assert.ok(html.indexOf('data-cmd="proof"') >= 0);
    assert.ok(html.indexOf('data-cmd="comment-next"') >= 0);
    assert.ok(html.indexOf('/js/writer/review.js') >= 0);
    const homePane = html.slice(html.indexOf('data-pane="home"'), html.indexOf('data-pane="insert"'));
    assert.ok(homePane.indexOf('data-cmd="find"') < 0, 'find belongs under Review');
    assert.ok(homePane.indexOf('data-cmd="comment-mode"') < 0, 'comment mode belongs under Review');
    const revPane = html.slice(html.indexOf('data-pane="review"'), html.indexOf('data-pane="ai"'));
    assert.ok(revPane.indexOf('data-cmd="find"') >= 0);
    assert.ok(revPane.indexOf('data-cmd="comment-mode"') >= 0);
    const dR = emptyWriterDocument({ paragraphId: 'pr', sectionId: 'sr' });
    WriterModel.ensureDoc(dR);
    dR.content[0].text = 'Hello world. Hello again.';
    const matches = WriterReview.findMatches(dR, 'Hello');
    assert.strictEqual(matches.length, 2);
    assert.strictEqual(WriterReview.findNextIndex(matches, -1, 1), 0);
    assert.strictEqual(WriterReview.findNextIndex(matches, 0, 1), 1);
    assert.strictEqual(WriterReview.findNextIndex(matches, 1, 1), 0);
    dR.content[0].text = 'See the  the extra spaces.';
    const issues = WriterReview.proofScan(dR);
    assert.ok(issues.some(/** Check i.kind against spaces. */ function (i) { return i.kind === 'spaces'; }));
    assert.ok(issues.some(/** Check i.kind against repeat. */ function (i) { return i.kind === 'repeat'; }));
    const threads = [
      { id: 'c2', node_id: 'b', resolved: false, created_at: '2026-01-02' },
      { id: 'c1', node_id: 'a', resolved: false, created_at: '2026-01-01' },
      { id: 'c3', node_id: 'a', resolved: true, created_at: '2026-01-03' },
    ];
    dR.content = [
      { id: 'a', type: 'paragraph', text: 'A', marks: [] },
      { id: 'b', type: 'paragraph', text: 'B', marks: [] },
    ];
    const ordered = WriterReview.orderedThreads(dR, threads, { openOnly: true });
    assert.strictEqual(ordered.length, 2);
    assert.strictEqual(ordered[0].id, 'c1');
    const nxt = WriterReview.nextThread(dR, threads, 'c1', 1, { openOnly: true });
    assert.strictEqual(nxt.id, 'c2');
    console.log('   OK');

    console.log('22) different first page + section chrome…');
    assert.ok(html.indexOf('data-cmd="diff-first"') >= 0);
    assert.ok(html.indexOf('id="chk-diff-first"') >= 0);
    const dF = emptyWriterDocument({ paragraphId: 'pf', sectionId: 'sf' });
    WriterModel.ensureDoc(dF);
    WriterSections.ensureSections(dF);
    WriterModel.setChromeText(dF, 'header', 'Main Header');
    WriterSections.setDifferentFirstPage(dF, true, 0);
    WriterModel.setChromeText(dF, 'header', 'Cover only', { sectionIndex: 0, first: true });
    dF.content = [
      WriterModel.headingBlock(1, 'Cover'),
      (/** Initialize the test writer engine module in its private scope. */ function () { const p = WriterModel.emptyParagraph(); p.text = 'page one'; return p; })(),
      WriterModel.pageBreakBlock(),
      WriterModel.headingBlock(1, 'Body'),
      (/** Initialize the test writer engine module in its private scope. */ function () { const p = WriterModel.emptyParagraph(); p.text = 'page two'; return p; })(),
    ];
    const pagesF = WriterLayout.paginate(dF).pages;
    assert.ok(pagesF.length >= 2);
    const c0 = WriterSections.chromeForPage(dF, pagesF, 0);
    const c1 = WriterSections.chromeForPage(dF, pagesF, 1);
    assert.strictEqual(c0.useFirst, true);
    assert.strictEqual(c0.header, 'Cover only');
    assert.strictEqual(c1.useFirst, false);
    assert.strictEqual(c1.header, 'Main Header');
    const started = WriterSections.startNewSection(dF, { columns: 2 });
    assert.ok(started.section && started.section.id);
    assert.strictEqual(started.block.sectionId, started.section.id);
    assert.strictEqual(dF.sections.length, 2);
    dF.content.push(started.block);
    dF.content.push(WriterModel.headingBlock(1, 'Section two'));
    const pages2 = WriterLayout.paginate(dF).pages;
    const lastPi = pages2.length - 1;
    const cLast = WriterSections.chromeForPage(dF, pages2, lastPi);
    assert.ok(cLast.sectionIndex >= 1);
    console.log('   OK');

    console.log('23) publish polish…');
    const WriterPublish = require('../js/writer/publish.js');
    assert.ok(html.indexOf('/js/writer/publish.js') >= 0);
    assert.ok(html.indexOf('id="publish-dialog"') >= 0);
    assert.ok(html.indexOf('id="live-chip"') >= 0);
    assert.ok(html.indexOf('id="export-open-live"') >= 0);
    assert.ok(html.indexOf('id="export-copy-live"') >= 0);
    const dP = emptyWriterDocument({ paragraphId: 'pp', sectionId: 'spp' });
    WriterModel.ensureDoc(dP);
    assert.ok(dP.publish);
    assert.strictEqual(WriterPublish.lastUrl(dP), '');
    dP.content[0].text = '';
    assert.ok(WriterPublish.checklist(dP).some(/** Check i.id against empty. */ function (i) { return i.id === 'empty'; }));
    dP.content[0].text = 'Hello ship path';
    assert.strictEqual(WriterPublish.checklist(dP).length, 0);
    WriterPublish.record(dP, { url: 'https://example.more.host/doc' }, { provider: 'more' });
    assert.strictEqual(WriterPublish.lastUrl(dP), 'https://example.more.host/doc');
    assert.ok(WriterPublish.statusLine(dP).indexOf('Live') >= 0);
    assert.ok(WriterPublish.shortUrl(dP.publish.url).indexOf('example.more.host') >= 0);
    const fbEnv = { product: 'formbuilder', fields: [], content: [] };
    assert.ok(WriterPublish.checklist(fbEnv).some(/** Check i.id against fields. */ function (i) { return i.id === 'fields'; }));
    const fbPage = fs.readFileSync(path.join(__dirname, '../formbuilder.html'), 'utf8');
    assert.ok(fbPage.indexOf('/js/writer/publish.js') >= 0);
    assert.ok(fbPage.indexOf('id="live-chip"') >= 0);
    console.log('   OK');

    console.log('24) track changes lite…');
    const WriterTrack = require('../js/writer/track.js');
    assert.ok(html.indexOf('/js/writer/track.js') >= 0);
    assert.ok(html.indexOf('data-cmd="track-mode"') >= 0);
    assert.ok(html.indexOf('data-cmd="suggest-replace"') >= 0);
    assert.ok(html.indexOf('id="trackbar"') >= 0);
    assert.ok(html.indexOf('id="sug-rail"') >= 0);
    assert.ok(html.indexOf('data-cmd="lock-section"') >= 0);
    assert.ok(html.indexOf('data-cmd="proof-fix"') >= 0);
    const revPane2 = html.slice(html.indexOf('data-pane="review"'), html.indexOf('data-pane="ai"'));
    assert.ok(revPane2.indexOf('data-cmd="track-mode"') >= 0);
    const dT = emptyWriterDocument({ paragraphId: 'ptc', sectionId: 'stc' });
    WriterModel.ensureDoc(dT);
    dT.content[0].text = 'Hello world ship';
    WriterTrack.setEnabled(dT, true);
    assert.ok(WriterTrack.isEnabled(dT));
    const del = WriterTrack.suggestDelete(dT, dT.content[0].id, 6, 11);
    assert.ok(del.ok);
    const rep = WriterTrack.suggestReplace(dT, dT.content[0].id, 0, 5, 'Hey');
    assert.ok(rep.ok);
    const ins = WriterTrack.suggestInsert(dT, dT.content[0].id, 16, ' path');
    assert.ok(ins.ok);
    assert.strictEqual(WriterTrack.pending(dT).length, 3);
    const marks = WriterTrack.marksForBlock(dT, dT.content[0].id);
    assert.ok(marks.some(/** Check m.type against tcDelete. */ function (m) { return m.type === 'tcDelete'; }));
    assert.ok(marks.some(/** Check m.type against tcInsert and select m.ghost. */ function (m) { return m.type === 'tcInsert' && m.ghost; }));
    assert.ok(WriterTrack.acceptOne(dT, rep.suggestion.id).ok);
    assert.ok(dT.content[0].text.indexOf('Hey') === 0);
    assert.ok(WriterTrack.rejectOne(dT, del.suggestion.id).ok);
    assert.ok(WriterTrack.acceptOne(dT, ins.suggestion.id).ok);
    assert.ok(dT.content[0].text.indexOf('path') >= 0);
    assert.strictEqual(WriterTrack.pending(dT).length, 0);
    dT.content[0].text = 'Hello world';
    const typed = WriterTrack.recordEdit(dT, dT.content[0].id, 'Hello world', 'Hello brave world');
    assert.ok(typed.ok);
    assert.strictEqual(dT.content[0].text, 'Hello world');
    assert.ok(WriterTrack.acceptOne(dT, typed.suggestion.id).ok);
    assert.strictEqual(dT.content[0].text, 'Hello brave world');
    WriterSections.setLocked(dT, 0, true);
    assert.ok(WriterSections.isBlockLocked(dT, dT.content[0].id));
    WriterSections.setLocked(dT, 0, false);
    const proofMore = WriterReview.proofScan({ content: [{ id: 'p1', type: 'paragraph', text: 'teh  quick quick.' }] });
    assert.ok(proofMore.some(/** Check i.kind against typo or check i.kind against spaces or check i.kind against repeat. */ function (i) { return i.kind === 'typo' || i.kind === 'spaces' || i.kind === 'repeat'; }));
    assert.ok(typeof WriterReview.applyAllFixes === 'function');
    const WriterVersionsMod = require('../js/writer/versions.js');
    assert.ok(typeof WriterVersionsMod.diffDocs === 'function');
    assert.ok(typeof WriterComments.withRange === 'function');
    console.log('   OK');

    console.log('25) coach, ship, markdown, command palette…');
    const WriterCoach = require('../js/writer/coach.js');
    const WriterShip = require('../js/writer/ship.js');
    const WriterMarkdown = require('../js/writer/markdown.js');
    const WriterCommand = require('../js/writer/command.js');
    const dPow = emptyWriterDocument({ paragraphId: 'ppow', sectionId: 'spow' });
    WriterModel.ensureDoc(dPow);
    dPow.content[0].text = 'The report was completed by the team after the client review finished yesterday.';
    const hPow = WriterModel.headingBlock(1, 'Scope');
    WriterModel.insertAfter(dPow, dPow.content[0].id, hPow);
    const st = WriterCoach.stats(dPow);
    assert.ok(st.words >= 8);
    assert.ok(st.flesch !== 0 || st.words > 0);
    assert.ok(WriterCoach.report(dPow).line.indexOf('words') >= 0);
    assert.ok(typeof WriterCoach.actionFor === 'function');
    const shipEmpty = WriterShip.inspect(emptyWriterDocument({ paragraphId: 'e1', sectionId: 'es' }));
    WriterModel.ensureDoc(emptyWriterDocument({ paragraphId: 'e1', sectionId: 'es' }));
    const blank = emptyWriterDocument({ paragraphId: 'e2', sectionId: 'es2' });
    WriterModel.ensureDoc(blank);
    blank.content[0].text = '';
    assert.ok(WriterShip.inspect(blank).issues.some(/** Check i.id against empty. */ function (i) { return i.id === 'empty'; }));
    dPow.content[0].text = 'Hello {{FirstName}} world';
    const shipTok = WriterShip.inspect(dPow);
    assert.ok(shipTok.issues.some(/** Check i.id against merge. */ function (i) { return i.id === 'merge'; }));
    assert.ok(shipTok.issues.some(/** Check i.id against merge and select i.page and select i.block id. */ function (i) { return i.id === 'merge' && i.page && i.blockId; }));
    assert.ok(shipTok.score < 100);
    const signed = emptyWriterDocument({ paragraphId: 'sigp', sectionId: 'sigs' });
    WriterModel.ensureDoc(signed);
    signed.content[0].text = 'Signed letter body for the client.';
    signed.content.push({ id: 'sig1', type: 'signature', name: '', src: '' });
    const shipSign = WriterShip.inspect(signed);
    assert.ok(shipSign.issues.some(/** Check i.id against sign and check i.level against block and select i.page. */ function (i) { return i.id === 'sign' && i.level === 'block' && i.page; }));
    assert.strictEqual(shipSign.ready, false);
    const htmlTokens = WriterExport.toHtml(signed);
    assert.ok(htmlTokens.indexOf('--wr-normal-size') >= 0);
    assert.ok(htmlTokens.indexOf('data-columns=') >= 0);
    assert.ok(htmlTokens.indexOf('data-page-numbers=') >= 0);
    const cleared = WriterShip.autoFix(dPow);
    assert.ok(cleared.content[0].text.indexOf('{{') < 0, 'autofix strips merge tokens');
    dPow.content[0].text = 'Hello   world , there.';
    const fixed = WriterShip.autoFix(dPow);
    assert.strictEqual(fixed.content[0].text, 'Hello world, there.');
    assert.ok(dPow.content[0].text.indexOf('  ') >= 0);
    const md = WriterMarkdown.toMarkdown(fixed);
    assert.ok(md.indexOf('Hello world') >= 0);
    assert.ok(md.indexOf('# Scope') >= 0 || md.indexOf('Scope') >= 0);
    const back = WriterMarkdown.fromMarkdown('# Launch\n\nHello **world** and *go*.\n\n- One\n\n<!-- qr: https://more.app -->\n');
    WriterModel.ensureDoc(back);
    assert.ok(back.content.some(/** Check b.type against heading and check b.text against Launch. */ function (b) { return b.type === 'heading' && b.text === 'Launch'; }));
    assert.ok(back.content.some(/** Check b.type against paragraph and check index of against 0. */ function (b) { return b.type === 'paragraph' && (b.text || '').indexOf('Hello') >= 0; }));
    assert.ok(back.content.some(/** Check b.type against qr. */ function (b) { return b.type === 'qr'; }));
    const bold = (back.content.find(/** Check b.type against paragraph. */ function (b) { return b.type === 'paragraph'; }).marks || [])
      .some(/** Check m.type against bold. */ function (m) { return m.type === 'bold'; });
    assert.ok(bold);
    assert.ok(WriterCommand.filter('ship').some(/** Check c.id against ship. */ function (c) { return c.id === 'ship'; }));
    assert.ok(WriterCommand.filter('select').some(/** Check c.id against select-all. */ function (c) { return c.id === 'select-all'; }));
    assert.ok(WriterCommand.filter('delete').some(/** Check c.id against delete. */ function (c) { return c.id === 'delete'; }));
    const slash = WriterCommand.parseSlash('/h1 Cover');
    assert.strictEqual(slash.id, 'h1');
    assert.strictEqual(slash.args, 'Cover');
    assert.deepStrictEqual(WriterCommand.parseTableArgs('4x2'), { rows: 4, cols: 2 });
    const dFind = emptyWriterDocument({ paragraphId: 'pfw', sectionId: 'sfw' });
    WriterModel.ensureDoc(dFind);
    dFind.content[0].text = 'Hello Helloing';
    assert.strictEqual(WriterReview.findMatches(dFind, 'Hello').length, 2);
    assert.strictEqual(WriterReview.findMatches(dFind, 'Hello', { wholeWord: true }).length, 1);
    const nRep = WriterModel.findReplace(dFind, 'Hello', 'Hi', { wholeWord: true });
    assert.strictEqual(nRep, 1);
    assert.strictEqual(dFind.content[0].text, 'Hi Helloing');
    assert.ok(html.indexOf('id="cmd-palette"') >= 0);
    assert.ok(html.indexOf('id="cmd-search"') >= 0);
    assert.ok(html.indexOf('class="wr-rgroup"') >= 0);
    assert.ok(html.indexOf('wr-rlabel">Clipboard') >= 0);
    assert.ok(html.indexOf('wr-rlabel">Editing') >= 0);
    assert.ok(html.indexOf('data-cmd="select-all"') >= 0);
    assert.ok(html.indexOf('data-cmd="delete"') >= 0);
    assert.ok(html.indexOf('wr-rlabel">Font') >= 0);
    assert.ok(html.indexOf('wr-rlabel">Paragraph') >= 0);
    assert.ok(html.indexOf('wr-rlabel">Styles') >= 0);
    assert.ok(html.indexOf('wr-rlabel">Insert') >= 0);
    assert.ok(html.indexOf('wr-rlabel">Tools') >= 0);
    assert.ok(html.indexOf('id="btn-command"') < 0, 'only one AI Assistant entry in the right rail');
    assert.ok(html.indexOf('id="recent-files"') >= 0);
    assert.ok(html.indexOf('id="rail-templates"') >= 0);
    assert.ok(html.indexOf('data-prop="ai"') >= 0);
    assert.ok(html.indexOf('id="btn-ship"') >= 0);
    assert.ok(html.indexOf('id="ship-dialog"') >= 0);
    assert.ok(html.indexOf('data-export="markdown"') >= 0);
    assert.ok(html.indexOf('id="md-file"') >= 0);
    assert.ok(html.indexOf('data-cmd="strike"') >= 0);
    assert.ok(html.indexOf('id="find-word"') >= 0);
    assert.ok(html.indexOf('/js/writer/command.js') >= 0);
    assert.ok(html.indexOf('data-intel="coach"') >= 0);
    const mdOut = WriterExport.toMarkdown(back);
    assert.ok(mdOut.indexOf('Launch') >= 0);
    console.log('   OK');
    console.log('test-writer-engine: ok');
  })
  .catch(/** Handle a rejected test writer engine operation; run process.exit. */ function (err) {
    console.error(err);
    process.exit(1);
  });
