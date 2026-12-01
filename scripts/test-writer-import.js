'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const Zip = require('adm-zip');
const archive = /** Compute archive. Returns a string representation. */ entries => { const zip = new Zip(); for (const [name, content] of Object.entries(entries)) zip.addFile(name, Buffer.isBuffer(content) ? content : Buffer.from(content)); return zip.toBuffer().toString('base64'); };
const docx = archive({
  '[Content_Types].xml': '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
  '_rels/.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdDoc" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  'word/styles.xml': '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="Heading 1"/></w:style></w:styles>',
  'docProps/core.xml': '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Word manuscript</dc:title><dc:creator>Alex Morgan</dc:creator><dc:language>en</dc:language></cp:coreProperties>',
  'word/_rels/document.xml.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="styles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="image1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image1.png"/></Relationships>',
  'word/media/image1.png': Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=', 'base64'),
  'word/document.xml': '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>' +
    '<w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr><w:r><w:t>Word manuscript</w:t></w:r></w:p><w:p><w:r><w:t>Opening note.</w:t></w:r></w:p>' +
    '<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Chapter One</w:t></w:r></w:p>' +
    '<w:p><w:r><w:t xml:space="preserve">  Before </w:t></w:r><w:r><w:rPr><w:b/><w:i/><w:u w:val="single"/></w:rPr><w:t>Café Ω</w:t></w:r><w:r><w:t xml:space="preserve"> after.</w:t><w:br/><w:t>Next line.</w:t></w:r></w:p>' +
    '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' +
    '<w:p><w:r><w:drawing><wp:inline><a:graphic><a:graphicData><pic:pic><pic:blipFill><a:blip r:embed="image1"/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>' +
    '<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Cell A</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Cell B</w:t></w:r></w:p></w:tc></w:tr></w:tbl>' +
    '<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Chapter Two</w:t></w:r></w:p><w:p><w:r><w:t>The last Word paragraph.</w:t></w:r></w:p></w:body></w:document>'
});
const scrivXml = '<ScrivenerProject Version="2"><LabelSettings><Labels><Label ID="1"><Title>Blue</Title></Label></Labels></LabelSettings><StatusSettings><Statuses><Status ID="2"><Title>Edited</Title></Status></Statuses></StatusSettings><Binder>' +
  '<BinderItem UUID="DRAFT" Type="DraftFolder"><Title>Manuscript</Title><Children><BinderItem UUID="PART" Type="Folder"><Title>Part One</Title><Children><BinderItem UUID="CHAPTER" Type="Folder"><Title>The Return</Title><Children><BinderItem UUID="A" Type="Text"><Title>At the gate</Title><MetaData><LabelID>1</LabelID><StatusID>2</StatusID><IncludeInCompile>Yes</IncludeInCompile></MetaData></BinderItem><BinderItem UUID="B" Type="Text"><Title>Cut ending</Title><MetaData><IncludeInCompile>No</IncludeInCompile></MetaData></BinderItem></Children></BinderItem></Children></BinderItem></Children></BinderItem>' +
  '<BinderItem UUID="RESEARCH" Type="ResearchFolder"><Title>Research</Title><Children><BinderItem UUID="R" Type="Text"><Title>History reference</Title></BinderItem></Children></BinderItem><BinderItem UUID="TRASH" Type="TrashFolder"><Title>Trash</Title><Children><BinderItem UUID="OLD" Type="Text"><Title>Old scene</Title></BinderItem></Children></BinderItem></Binder></ScrivenerProject>';
const scrivEntries = {
  'Novel.scriv/Novel.scrivx': scrivXml,
  'Novel.scriv/Files/Data/A/content.rtf': '{\\rtf1\\ansi\\ansicpg1252\\uc1 At the gate \\b bold\\b0  and \\i italic\\i0  \\u937? \\u1046?\\par Second paragraph.}',
  'Novel.scriv/Files/Data/A/synopsis.txt': 'The traveler returns.',
  'Novel.scriv/Files/Data/A/notes.rtf': '{\\rtf1 Notes about the gate.}',
  'Novel.scriv/Files/Data/B/content.rtf': '{\\rtf1 Excluded scene text.}',
  'Novel.scriv/Files/Data/R/content.rtf': '{\\rtf1 Historical research survives.}',
  'Novel.scriv/Files/Data/R/reference.pdf': '%PDF-1.4 retained research',
  'Novel.scriv/Files/Data/OLD/content.rtf': '{\\rtf1 Old source trash remains in original ZIP.}'
};
const legacy = archive({ 'Legacy.scriv/Legacy.scrivx': '<ScrivenerProject><Binder><BinderItem ID="0" Type="DraftFolder"><Title>Draft</Title><Children><BinderItem ID="1" Type="Folder"><Title>Chapter 1</Title><Children><BinderItem ID="2" Type="Text"><Title>Legacy scene</Title></BinderItem></Children></BinderItem></Children></BinderItem></Binder></ScrivenerProject>', 'Legacy.scriv/Files/Docs/2.rtf': '{\\rtf1\\ansi Legacy \\b emphasis\\b0  survives.}' });
(/** Initialize the test writer import module in its private scope. */ async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  try {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 1000 } });
    await context.route('**/*', /** Complete context.route; compute fulfill or compute fulfill. Performs a network request and accesses filesystem data. */ route => { const url = new URL(route.request().url()); if (url.hostname !== 'localhost') return route.abort(); const file = path.join(__dirname, '..', url.pathname); return fs.existsSync(file) && fs.statSync(file).isFile() ? route.fulfill({ path: file }) : route.fulfill({ contentType: 'application/json', body: '{}' }); });
    const page = await context.newPage(), errors = []; page.on('pageerror', /** Handle pageerror for page. */ e => errors.push(e.message));
    await page.goto('http://localhost:3001/writer.html#project=new'); await page.locator('[data-project-select]').first().waitFor();
    const summary = await page.evaluate(/** Complete page.evaluate; build a result with markdown, word, scrivener. */ async fixtures => {
      const P = WriterProject, I = WriterBookImport, check = /** Check v and message. */ (v, message) => { if (!v) throw Error(message); }, binary = /** Compute binary. Returns a derived array. */ value => Uint8Array.from(atob(value), /** Complete Uint8Array.from; compute char code at. */ c => c.charCodeAt(0));
      const originalCount = (await P.all('projects')).length;
      const md = '---\ntitle: Imported journey\nauthor: Taylor Reed\nlanguage: en\n---\n# Imported journey\n\nOpening words.\n\n# Part I\n\n## Chapter One\n\nA **bold *inner* phrase** and *italic **strong** phrase*.\n\n***\n\nNew scene with [a link](https://example.com).\n\n## Chapter Two\n\n| Name | Detail |\n| --- | --- |\n| Café | **rich** |\n\n![Remote reference](https://example.invalid/photo.png)\n\n[Unsafe](javascript:alert)';
      let prepared = await I.parse(new File([md], 'journey.md'));
      check((await P.all('projects')).length === originalCount, 'preview creates no project');
      check(prepared.summary.chapters === 2 && prepared.summary.scenes === 3, 'Markdown chapter and scene hierarchy');
      check(prepared.items.some(/** Check n.kind against part. */ n => n.kind === 'part') && prepared.items.some(/** Check n.kind against front. */ n => n.kind === 'front'), 'parts and opening pages retained');
      const emphasis = prepared.items.flatMap(/** Complete prepared.items.flatMap; select i.doc.content. */ i => i.doc.content).find(/** Compute starts with. */ b => b.text?.startsWith('A bold'));
      check(emphasis.marks.some(/** Check m.type against bold and check emphasis.text.slice against bold inner phrase. */ m => m.type === 'bold' && emphasis.text.slice(m.from, m.to) === 'bold inner phrase'), 'nested bold text');
      check(emphasis.marks.some(/** Check m.type against bold and check emphasis.text.slice against strong. */ m => m.type === 'bold' && emphasis.text.slice(m.from, m.to) === 'strong'), 'nested bold inside italic');
      check(prepared.warnings.some(/** Test the text against this pattern. */ m => /image/.test(m)) && prepared.warnings.some(/** Test the text against this pattern. */ m => /link targets/.test(m)), 'unsafe assets reported');
      const imported = await P.importBook(prepared), bundle = await P.archive(imported);
      check(imported.author === 'Taylor Reed' && imported.notes[0].title === 'Import report', 'metadata and report saved');
      check((await P.all('snapshots', imported.id)).length === imported.nodes.length, 'original snapshots retained');
      check((await P.all('attachments', imported.id)).some(/** Check a.kind against import-source and check a.name against journey.md. */ a => a.kind === 'import-source' && a.name === 'journey.md'), 'original upload attached');
      check(await (await P.all('attachments', imported.id)).find(/** Check a.kind against import-source. */ a => a.kind === 'import-source').blob.text() === md, 'uploaded original bytes are unchanged');
      check((await P.compile(imported, { preset: 'paperback' })).content.some(/** Check b.type against heading and check b.text against Chapter One. */ b => b.type === 'heading' && b.text === 'Chapter One'), 'imported chapter titles survive compile');
      const restored = await P.restore(bundle); check(restored.nodes.length === imported.nodes.length && restored.importInfo.format === 'MD', 'imported project ZIP roundtrip');
      const utf16 = new Uint8Array(2 + 2 * 'Chapter 1\nText without a blank after its heading.\n\nChapter 2\nΩ'.length); utf16.set([255,254]); let pos = 2; for (const ch of 'Chapter 1\nText without a blank after its heading.\n\nChapter 2\nΩ') { utf16[pos++] = ch.charCodeAt(0) & 255; utf16[pos++] = ch.charCodeAt(0) >> 8; }
      const plain = await I.parse(new File([utf16], 'plain.txt')); check(plain.summary.chapters === 2 && plain.items.some(/** Check membership in p.text. */ i => P.text(i.doc).includes('Ω')), 'UTF16 and adjacent plain chapter labels');
      const single = await I.parse(new File([md], 'journey.md'), { chapters: 'none', splitScenes: false }); check(single.summary.chapters === 1 && single.summary.scenes === 1, 'manual structure override');
      const docx = await I.parse(new File([binary(fixtures.docx)], 'source.docx'));
      check(docx.title === 'Word manuscript' && docx.author === 'Alex Morgan', 'Word core metadata');
      check(docx.summary.chapters === 2, 'Word headings become chapters');
      const wordBlocks = docx.items.flatMap(/** Complete docx.items.flatMap; select i.doc.content. */ i => i.doc.content), wordText = wordBlocks.find(/** Check membership in b.text. */ b => b.text?.includes('Café'));
      check(wordText.text.startsWith('Before Café') && wordText.text.includes('\nNext line.'), 'Word trim and line breaks');
      for (const type of ['bold','italic','underline']) check(wordText.marks.some(/** Match m.type to type and check word text.text.slice against Café Ω. */ m => m.type === type && wordText.text.slice(m.from, m.to) === 'Café Ω'), 'Word ' + type + ' offsets');
      check(wordBlocks.some(/** Check b.type against table and check b.rows.text against Cell A. */ b => b.type === 'table' && b.rows[0][0].text === 'Cell A'), 'Word table data');
      check(wordBlocks.some(/** Check b.type against figure and compute starts with. */ b => b.type === 'figure' && b.src.startsWith('data:image/png')), 'Word embedded image');
      check(wordBlocks.some(/** Check b.type against pageBreak. */ b => b.type === 'pageBreak'), 'Word page breaks');
      const scriv = await I.parse(new File([binary(fixtures.scriv)], 'novel.zip'));
      check(scriv.items.map(/** Select n.title. */ n => n.title).join('|') === 'Part One|The Return|At the gate|Cut ending', 'Scrivener binder order');
      check(scriv.items[2].status === 'Edited' && scriv.items[2].label === 'Blue' && scriv.items[2].synopsis === 'The traveler returns.', 'Scrivener metadata');
      check(!scriv.items[3].include && scriv.items[2].doc.content[0].text.includes('Ω Ж'), 'Scrivener exclusions and Unicode RTF');
      check(scriv.notes.some(/** Check n.title against History reference. */ n => n.title === 'History reference') && scriv.attachments.some(/** Test the text against this pattern. */ a => /reference.pdf$/.test(a.name)), 'Scrivener research notes and files');
      const scrivProject = await P.importBook(scriv), compiled = await P.compile(scrivProject);
      check(!P.text(compiled).includes('Excluded scene text'), 'Scrivener exclusion respected by compiler');
      check(scrivProject.notes.some(/** Check n.title against Notes — At the gate and check membership in n.scene ids. */ n => n.title === 'Notes — At the gate' && n.sceneIds.includes(scrivProject.nodes[2].id)), 'Scrivener scene-note links');
      const old = await I.parse(new File([binary(fixtures.legacy)], 'legacy.zip')); check(P.text(old.items[1].doc).includes('Legacy emphasis survives.'), 'legacy Scrivener Files/Docs layout');
      const rtf = I.rtf(new TextEncoder().encode('{\\rtf1\\ansi\\uc1\\b Bold\\b0  \\u937? \\u-10179?\\u-8704? \\i italic\\i0\\par Next\\line line.}'), []);
      const utf8Rtf = I.rtf(new TextEncoder().encode("{\\rtf1\\ansi\\ansicpg65001 caf\\'c3\\'a9}"), []); check(P.text(utf8Rtf) === 'café', 'RTF UTF8 escaped byte sequence');
      check(P.text(rtf).includes('Ω 😀') && rtf.content[0].marks.length < 6, 'RTF Unicode and compact emphasis marks');
      for (const [file, expression] of [[new File(['metadata'], 'only.scrivx'), /whole|entire|ZIP/], [new File([binary(fixtures.missing)], 'missing.zip'), /missing/]]) { try { await I.parse(file); throw Error('Accepted incomplete source'); } catch (e) { check(expression.test(e.message), 'incomplete source reported'); } }
      const unsafe = WriterExport.zipStore([{ name: '../escape.txt', data: 'not extracted' }]);
      try { await I.zip(unsafe.buffer); throw Error('Accepted unsafe path'); } catch (e) { check(/unsafe/.test(e.message), 'ZIP path guard'); }
      const damaged = new Uint8Array(WriterExport.zipStore([{ name: 'source.txt', data: 'original text' }])); damaged[30 + 'source.txt'.length] ^= 1;
      try { await (await I.zip(damaged.buffer)).get('source.txt').read(); throw Error('Accepted corrupt data'); } catch (e) { check(/integrity/.test(e.message), 'ZIP checksum guard'); }
      const corruptWord = new Uint8Array(WriterExport.zipStore([{ name: 'word/document.xml', data: '<document>source</document>' }])); corruptWord[30 + 'word/document.xml'.length + 11] ^= 1;
      try { await I.parse(new File([corruptWord], 'corrupt.docx')); throw Error('Accepted corrupt Word entry'); } catch (e) { check(/integrity/.test(e.message), 'Word entry integrity checked before conversion'); }
      const beforeProjects = (await P.all('projects')).length, beforeScenes = (await P.all('scenes')).length;
      const add = IDBObjectStore.prototype.add; let writes = 0;
      IDBObjectStore.prototype.add = /** Compute idb object store.prototype.add. Returns the result of add.apply. */ function (...args) { if (this.name === 'scenes' && ++writes === 2) throw Error('Simulated import storage failure'); return add.apply(this, args); };
      try { await P.importBook(prepared); throw Error('Ignored storage failure'); } catch (e) { check(/storage failure/.test(e.message), 'storage failure propagates'); } finally { IDBObjectStore.prototype.add = add; }
      check((await P.all('projects')).length === beforeProjects && (await P.all('scenes')).length === beforeScenes, 'failed import rolls back project and scenes');
      return { markdown: prepared.summary, word: docx.summary, scrivener: scriv.summary };
    }, { docx, scriv: archive(scrivEntries), legacy, missing: archive(Object.fromEntries(Object.entries(scrivEntries).filter(/** Exclude name.ends with. */ ([name]) => !name.endsWith('/A/content.rtf')))) }).catch(/** Handle a rejected test writer import operation. */ error => { throw error; });
    // Preview/cancel and commit via the real dialog, preserving the existing manuscript.
    await page.locator('[data-block][contenteditable=true]').first().fill('My existing manuscript stays intact.');
    const sourceId = await page.evaluate(/** Complete page.evaluate; read the supplied value. */ () => new URLSearchParams(location.hash.slice(1)).get('project'));
    const count = await page.evaluate(/** Complete page.evaluate; select length. */ async () => (await WriterProject.all('projects')).length);
    await page.locator('[data-project-action=projects]').click(); await page.locator('#project-import-book').click();
    const upload = { name: 'browser.md', mimeType: 'text/markdown', buffer: Buffer.from('# Chapter 1\n\nFirst **bold** paragraph.\n\n***\n\nSecond scene.\n\n# Chapter 2\n\nLast paragraph.') };
    await page.locator('#book-import-file').setInputFiles(upload); await page.locator('#book-import-create').waitFor({ state: 'visible' }); await page.waitForFunction(/** Complete page.waitForFunction; exclude document.get element by id.disabled. */ () => !document.getElementById('book-import-create').disabled);
    assert.strictEqual(await page.evaluate(/** Complete page.evaluate; select length. */ async () => (await WriterProject.all('projects')).length), count);
    await page.screenshot({ path: '/workspace/more-onboarding/book-import.png' });
    await page.locator('#book-import-cancel').click(); assert.strictEqual(await page.evaluate(/** Complete page.evaluate; select length. */ async () => (await WriterProject.all('projects')).length), count);
    await page.locator('[data-project-mode=compile]').click(); await page.locator('[data-project-action=import-book]').click();
    await page.locator('#book-import-file').setInputFiles(upload); await page.waitForFunction(/** Complete page.waitForFunction; exclude document.get element by id.disabled. */ () => !document.getElementById('book-import-create').disabled);
    await page.locator('#book-import-title').fill('A newly imported book'); await page.locator('#book-import-create').click();
    await page.waitForFunction(/** Complete page.waitForFunction; check membership in location.hash and exclude location.hash.includes. */ id => location.hash.includes('project=book-') && !location.hash.includes(id), sourceId);
    await page.getByRole('button', { name: /Scene 1 scene/ }).first().waitFor();
    const preserved = await page.evaluate(/** Complete page.evaluate; compute some. */ async id => { const p = await WriterProject.get('projects', id); return (await WriterProject.all('scenes', p.id)).some(/** Check membership in s.text. */ s => s.text.includes('My existing manuscript stays intact.')); }, sourceId); assert.ok(preserved);
    assert.strictEqual(await page.locator('#project-title').textContent(), 'A newly imported book');
    await page.reload(); await page.getByRole('button', { name: /Scene 1 scene/ }).first().waitFor();
    assert.deepStrictEqual(errors, []);
    console.log('Imports: Markdown/TXT/DOCX/RTF, Unicode/formatting/images/tables, chapter/scene detection, Scrivener v2/v3 hierarchy/research/exclusions, ZIP integrity and atomic rollback passed');
    console.log('Import UI: preview/cancel creates nothing; commit/reload creates an independent book and retains the original manuscript');
  } finally { await browser.close(); }
})().catch(/** Handle a rejected test writer import operation. */ e => { console.error(e); process.exitCode = 1; });
