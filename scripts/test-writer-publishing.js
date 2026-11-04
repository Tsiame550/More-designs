'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync, spawnSync } = require('child_process');
const { chromium } = require('playwright');
const Zip = require('adm-zip');
const { PDFDocument } = require('pdf-lib');
const Font = require('../js/writer/pdf-font');
(/** Initialize the test writer publishing module in its private scope. Accesses filesystem data. */ async () => {
  const output = process.env.BOOK_PUBLISHING_OUTPUT || fs.mkdtempSync(path.join(os.tmpdir(), 'more-publishing-'));
  fs.mkdirSync(output, { recursive: true });
  const face = Font.parse(new Uint8Array(fs.readFileSync(path.join(__dirname, '../fonts/book/LiberationSerif-Regular.ttf'))));
  assert.ok(face.embeddable && face.glyphId(0x2014) && face.glyphId(0x3a9), 'bundled font includes publication punctuation and Greek');
  assert.throws(/** Complete assert.throws; parse the supplied value. */ () => Font.parse(new Uint8Array(4)), /TrueType|font/);
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  try {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 1000 } });
    await context.route('**/*', /** Complete context.route; compute fulfill or compute fulfill. Performs a network request and accesses filesystem data. */ route => {
      const url = new URL(route.request().url()); if (url.hostname !== 'localhost') return route.abort();
      const file = path.join(__dirname, '..', url.pathname);
      return fs.existsSync(file) && fs.statSync(file).isFile() ? route.fulfill({ path: file }) : route.fulfill({ contentType: 'application/json', body: '{}' });
    });
    const page = await context.newPage(), errors = []; page.on('pageerror', /** Handle pageerror for page. */ e => errors.push(e.message));
    await page.goto('http://localhost:3001/writer.html#project=new'); await page.locator('[data-project-select]').first().waitFor();
    const results = await page.evaluate(/** Complete page.evaluate; build a result with pdf, docx, submission, epub2, epub3. Performs a network request. */ async () => {
      const P = WriterProject, check = /** Check v and m. */ (v, m) => { if (!v) throw Error(m); };
      let book = await P.create('The Atlas of Quiet Things');
      book = await P.update(book, /** Complete P.update; reuse p. */ p => { p.author = 'Alex Morgan'; return p; });
      const chapter = book.nodes[0], scene = book.nodes[1], front = [];
      for (const name of ['Title page', 'Copyright', 'Preface']) { const item = await P.add(book, 'front', name, null); book = item.project; front.push(item.id); }
      book = await P.update(book, /** Complete P.update; reuse p. */ p => { p.nodes = [...front.map(/** Find the supplied value. */ id => p.nodes.find(/** Match n.id to id. */ n => n.id === id)), ...p.nodes.filter(/** Exclude front.includes. */ n => !front.includes(n.id))]; return p; });
      const preface = await P.get('scenes', front[2]); preface.doc.content[0].text = 'A short opening note about this book.';
      book = (await P.saveScene(book.id, preface.id, preface.doc, preface.revision)).project;
      const record = await P.get('scenes', scene.id);
      record.doc.content = [
        { ...WriterModel.emptyParagraph(), text: '“Café”—a naïve author writes Ω and Ж.', marks: [{ type: 'bold', from: 1, to: 5 }, { type: 'italic', from: 8, to: 19 }, { type: 'strike', from: 20, to: 26 }] },
        { ...WriterModel.emptyParagraph(), text: 'At dawn the mapmaker returned to the quiet city. '.repeat(260) + 'END OF THE LONG PARAGRAPH.' },
        WriterModel.listItemBlock(true, 'First ordered point'), WriterModel.listItemBlock(true, 'Second ordered point'),
        { ...WriterModel.emptyParagraph(), text: 'THE FINAL WORD survives pagination.' }
      ];
      book = (await P.saveScene(book.id, scene.id, record.doc, record.revision)).project;
      const extra = await P.add(book, 'scene', 'A second scene', chapter.id); book = extra.project;
      const next = await P.get('scenes', extra.id); next.doc.content[0].text = 'After the scene break, this first paragraph has no indent.';
      book = (await P.saveScene(book.id, extra.id, next.doc, next.revision)).project;
      // End-to-end fixture includes real cover artwork and front matter.
      const canvas = document.createElement('canvas'); canvas.width = 150; canvas.height = 240; const ctx = canvas.getContext('2d'); ctx.fillStyle = '#315b86'; ctx.fillRect(0, 0, 150, 240);
      const src = canvas.toDataURL('image/png'), coverFile = new File([await (await fetch(src)).blob()], 'cover.png', { type: 'image/png' });
      book = (await P.cover(book, coverFile, src, 150 / 240)).project;
      const doc = await P.compile(book, { preset: 'paperback', trim: '6x9' });
      const ready = await WriterPublishing.prepare(doc, 'pdf');
      check(Math.abs(doc.pageSetup.width - 576) < .001 && Math.abs(doc.pageSetup.height - 864) < .001, '6x9 geometry');
      const body = doc.content.filter(/** Check b.book group against body and check b.type against paragraph and select b.text. */ b => b.bookGroup === 'body' && b.type === 'paragraph' && b.text);
      check(body[0].bookIndent === 0 && body[1].bookIndent > 0, 'first paragraph after heading has no indent');
      check(body.find(/** Compute starts with. */ b => b.text.startsWith('After the scene break')).bookIndent === 0, 'scene break resets indent');
      const pdf = await WriterExport.toPdfAsync(doc), docx = await WriterExport.toDocxAsync(doc);
      const submission = await WriterExport.toDocxAsync(await P.compile(book, { preset: 'submission' }));
      const images = await WriterExport.collectRasters(doc);
      // Text-only plan checks logical page labels; full PDF checks below include cover rasters.
      const textDoc = P.clone(doc); textDoc.content = textDoc.content.filter(/** Exclude b.type against figure. */ b => b.type !== 'figure');
      const plan = WriterExport.pdfPlan(textDoc, [], { faces: ready.faces });
      check(plan.pages.length > 5, 'long paragraph spans pages');
      const labels = plan.pages.map(/** Compute chrome. */ (_, i) => WriterPublishing.chrome(textDoc, plan.pages, i));
      check(labels.some(/** Check c.page label against iii and select c.footer on. */ c => c.pageLabel === 'iii' && c.footerOn), 'opening note has Roman numbering');
      const chapterPage = plan.pages.findIndex(/** Compute some. */ p => p.blockIds.some(/** Check text doc.content.find.book group against body. */ id => textDoc.content.find(/** Match b.id to id. */ b => b.id === id)?.bookGroup === 'body'));
      check(labels[chapterPage].pageLabel === '1', 'main text restarts at page 1');
      for (const trim of Object.keys(WriterPublishing.TRIMS)) { const d = await P.compile(book, { preset: 'paperback', trim }); const expected = WriterPublishing.TRIMS[trim]; check(Math.abs(d.pageSetup.width * 25.4 / 96 - expected[0]) < .001, 'trim width ' + trim); }
      try { WriterPublishing.settings({ insideMm: 50, outsideMm: 50, trim: '5x8', gutterMm: 20 }); throw Error('Invalid margins accepted'); } catch (e) { check(/too little/.test(e.message), 'invalid margins are blocked'); }
      const unsupported = P.clone(doc); unsupported.content.push({ type: 'field', label: 'Hidden field' }); check(WriterPublishing.inspect(unsupported, 'epub').errors.length, 'unsupported content is flagged');
      const emoji = P.clone(doc); emoji.content[1].text = 'Unknown glyph 🦄';
      try { await WriterPublishing.prepare(emoji, 'pdf'); throw Error('Missing glyph accepted'); } catch (e) { check(/cannot render/.test(e.message), 'missing glyphs block silent replacement'); }
      const epubs = []; for (const version of [2, 3]) epubs.push(await WriterProjectExport.epubAsync(doc, book, version));
      const encode = /** Encode bytes. Returns the result of btoa. */ bytes => { let text = ''; for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(text); };
      return { pdf: encode(pdf), docx: encode(docx), submission: encode(submission), epub2: encode(epubs[0]), epub3: encode(epubs[1]) };
    });
    for (const [kind, data] of Object.entries(results)) fs.writeFileSync(path.join(output, 'book.' + (kind.startsWith('epub') ? kind + '.epub' : kind)), Buffer.from(data, 'base64'));
    const pdfFile = path.join(output, 'book.pdf'), pdf = await PDFDocument.load(fs.readFileSync(pdfFile));
    assert.ok(pdf.getPageCount() > 5); assert.strictEqual(pdf.getTitle(), 'The Atlas of Quiet Things'); assert.strictEqual(pdf.getAuthor(), 'Alex Morgan'); for (const p of pdf.getPages()) { assert.strictEqual(p.getWidth(), 432); assert.strictEqual(p.getHeight(), 648); }
    if (spawnSync('pdffonts', ['-v']).status === 0) {
      const fontReport = execFileSync('pdffonts', [pdfFile], { encoding: 'utf8' });
      assert.ok(fontReport.includes('LiberationSerif')); assert.ok(fontReport.split('\n').slice(2).filter(Boolean).every(/** Test the text against this pattern. */ line => /yes\s+no\s+(?:yes|no)\s+\d+/.test(line)), 'all PDF fonts embedded');
      const text = execFileSync('pdftotext', [pdfFile, '-'], { encoding: 'utf8' }).split('\n').filter(/** Exclude line.includes and exclude test. */ line => !line.includes('Alex Morgan / The Atlas of Quiet Things') && !/^(?:\d+|[ivxlcdm]+)$/.test(line.trim())).join(' ').replace(/\s+/g, ' ');
      for (const passage of ['“Café”—a naïve author writes Ω and Ж.', 'END OF THE LONG PARAGRAPH.', 'THE FINAL WORD survives pagination.']) assert.ok(text.includes(passage), 'PDF keeps ' + passage);
      assert.strictEqual((text.match(/At dawn the mapmaker/g) || []).length, 260, 'no long-paragraph lines lost');
    }
    const docx = new Zip(fs.readFileSync(path.join(output, 'book.docx'))), xml = docx.readAsText('word/document.xml');
    assert.ok(xml.includes('w:fmt="lowerRoman"') && xml.includes('w:fmt="decimal" w:start="1"'));
    assert.ok(xml.includes('1. First ordered point') && xml.includes('2. Second ordered point'), 'DOCX ordered lists retain numbering');
    assert.ok(xml.includes('<w:keepNext/>') && xml.includes('<w:ind w:firstLine='));
    assert.ok(docx.readAsText('word/settings.xml').includes('<w:mirrorMargins/>'));
    const submission = new Zip(fs.readFileSync(path.join(output, 'book.submission')));
    assert.ok(submission.readAsText('word/document.xml').includes('<w:headerReference w:type="default" r:id="rIdHeader"/>'), 'submission keeps its running page-number header even with a cover');
    assert.ok(submission.readAsText('word/header1.xml').includes(' PAGE '));
    assert.ok(submission.readAsText('word/header1.xml').includes('w:sz w:val="24"'));
    const docxXml = docx.getEntries().filter(/** Test the text against this pattern. */ e => /\.xml$/.test(e.entryName)).map(/** Convert to string. */ e => e.getData().toString('utf8'));
    assert.strictEqual(await page.evaluate(/** Complete page.evaluate; select list.filter.length. */ list => list.filter(/** Compute query selector. */ text => new DOMParser().parseFromString(text, 'application/xml').querySelector('parsererror')).length, docxXml), 0, 'DOCX XML is well formed');
    for (const version of [2, 3]) {
      const file = path.join(output, 'book.epub' + version + '.epub'), zip = new Zip(fs.readFileSync(file));
      assert.strictEqual(zip.getEntries().filter(/** Test the text against this pattern. */ e => /\.ttf$/.test(e.entryName)).length, 4);
      assert.ok(zip.getEntry('OEBPS/fonts/LICENSE.txt'));
      assert.ok(zip.readAsText('OEBPS/book.xhtml').includes('<ol><li>First ordered point</li><li>Second ordered point</li></ol>'), 'EPUB ordered list stays one sequence');
      if (process.env.EPUBCHECK_JAR) { const result = execFileSync('java', ['-jar', process.env.EPUBCHECK_JAR, file], { encoding: 'utf8' }); assert.ok(/0 errors \/ 0 warnings/.test(result), result); console.log('EPUBCheck ' + version + ': zero errors or warnings'); }
    }
    // Check the actual Compile form, persistence and a browser PDF download.
    await page.locator('[data-block][contenteditable=true]').first().fill('A clean manuscript for the publishing settings test.');
    await page.locator('[data-project-mode=compile]').click();
    await page.locator('select[name=trim]').selectOption('5x8');
    await page.locator('[data-project-action=publishing-check]').click();
    await page.getByRole('heading', { name: 'Book checks passed' }).waitFor();
    const downloadEvent = page.waitForEvent('download');
    await page.locator('form[data-project-form=compile] .book-primary').click();
    const download = await downloadEvent, uiPdf = await PDFDocument.load(fs.readFileSync(await download.path()));
    assert.strictEqual(uiPdf.getPage(0).getWidth(), 360); assert.strictEqual(uiPdf.getPage(0).getHeight(), 576);
    await page.reload(); await page.locator('[data-project-select]').first().waitFor(); await page.locator('[data-project-mode=compile]').click();
    assert.strictEqual(await page.locator('select[name=trim]').inputValue(), '5x8');
    await page.screenshot({ path: '/workspace/more-onboarding/book-publishing.png' });
    assert.deepStrictEqual(errors, []);
    console.log('Publishing: embedded fonts, Unicode PDF extraction, long-paragraph pagination, six trims, Roman/body folios, DOCX sections, preflight and persistent Compile controls passed');
    console.log('Publishing fixtures: ' + output);
    if (!process.env.EPUBCHECK_JAR) console.log('EPUBCheck not run in this invocation; set EPUBCHECK_JAR for independent validation.');
  } finally { await browser.close(); }
})().catch(/** Handle a rejected test writer publishing operation. */ e => { console.error(e); process.exitCode = 1; });
