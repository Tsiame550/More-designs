'use strict';
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');
const model = require('../js/writer/model');
global.WriterModel = model;
global.WriterExport = require('../js/writer/export');
const exportsForBook = require('../js/writer/project-export');
const Zip = require('adm-zip');

(/** Initialize the test writer project module in its private scope. */ async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  try {
    const page = await browser.newPage();
    await page.route('**/*', /** Complete page.route; compute fulfill. */ route => route.fulfill({ contentType: 'text/html', body: '<html><body></body></html>' }));
    await page.goto('http://book.test');
    for (const file of ['model', 'book', 'export', 'project']) await page.addScriptTag({ path: path.join(__dirname, '../js/writer/' + file + '.js') });
    const results = await page.evaluate(/** Complete page.evaluate; build a result with searchMs, compiled. */ async () => {
      const P = WriterProject, check = /** Check ok and message. */ (ok, message) => { if (!ok) throw Error(message); };
      let project = await P.create('Lantern & Snow');
      const chapter = project.nodes.find(/** Check n.kind against chapter. */ n => n.kind === 'chapter'), first = project.nodes.find(/** Check n.kind against scene. */ n => n.kind === 'scene');
      check(P.ordered(project).map(/** Select n.depth. */ n => n.depth).join(',') === '0,1', 'hierarchy');
      try { P.move(project, chapter.id, first.id); throw Error('Cycle was accepted'); } catch (error) { check(/itself/.test(error.message), 'cycle protection'); }
      let record = await P.get('scenes', first.id);
      record.doc.content[0].text = 'One two three four.';
      record.doc.content[0].marks = [{ type: 'bold', from: 0, to: 3 }];
      record.doc.bookComments = [{ id: 'c1', node_id: record.doc.content[0].id, pin_x: 4, pin_y: 7, content: 'Check this', resolved: false }];
      let saved = await P.saveScene(project.id, first.id, record.doc, 0, 'First draft'); project = saved.project;
      const conflict = await P.saveScene(project.id, first.id, { ...P.clone(record.doc), content: [{ ...record.doc.content[0], text: 'Conflicting draft' }] }, 0);
      check(conflict.conflict, 'conflicting writes are rejected');
      check(P.text((await P.get('scenes', first.id)).doc).includes('One two'), 'conflict never overwrites the accepted scene');
      check((await P.all('snapshots', project.id)).some(/** Check s.kind against recovery. */ s => s.kind === 'recovery'), 'conflicting draft recovery saved');
      const split = await P.split(project, first.id, { id: record.doc.content[0].id, from: 4, collapsed: true }, 'The second scene'); project = split.project;
      const right = await P.get('scenes', split.id);
      check(P.text(right.doc) === 'two three four.', 'split preserves right text');
      check(right.doc.bookComments[0].pin_x === 0, 'ranged comments follow split text');
      const merged = await P.merge(project, first.id); project = merged.project;
      check(P.words((await P.get('scenes', first.id)).doc) === 4, 'merge preserves words');
      check((await P.get('scenes', first.id)).doc.bookComments.length === 1, 'merge preserves comments');
      const copied = await P.duplicate(project, chapter.id); project = copied.project;
      check(P.descendants(project, copied.id).size === 2, 'duplicate includes descendants');
      check(project.nodes.reduce(/** Combine sum and n.words. */ (sum, n) => sum + n.words, 0) === 8, 'duplicate word totals');
      project = await P.update(project, /** Complete P.update; reuse next. */ next => { next.nodes.find(/** Match n.id to copied.id. */ n => n.id === copied.id).include = false; next.bible.push({ id: 'mara', type: 'Character', name: 'Mara', description: 'A lantern keeper', sceneIds: [first.id] }); next.notes.push({ id: 'source', title: 'Winter research', text: 'Lantern reference notes', sceneIds: [first.id] }); return next; });
      const compiled = await P.compile(project, { preset: 'submission' });
      check(P.words(compiled) < 12, 'excluded parent excludes descendants');
      check(compiled.content.filter(/** Select b.text and check membership in b.text. */ b => b.text && b.text.includes('two three')).length === 1, 'compile does not duplicate scenes');
      check(compiled.styles.some(/** Check membership in s.id and check membership in s.font family. */ s => s.id.includes(first.id) && s.fontFamily.includes('Times')), 'compile preserves and remaps paragraph styles');
      const hits = await P.search(project, 'lantern');
      check(hits.some(/** Check h.type against bible. */ h => h.type === 'bible') && hits.some(/** Check h.type against notes. */ h => h.type === 'notes'), 'global search covers bible and notes');
      await P.attach(project.id, new File(['Research attachment bytes'], 'reference.txt', { type: 'text/plain' }));
      project = await P.get('projects', project.id);
      const coverSource = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=';
      const artwork = new File([Uint8Array.from(atob(coverSource.split(',')[1]), /** Complete Uint8Array.from; compute char code at. */ c => c.charCodeAt(0))], 'cover.png', { type: 'image/png' });
      const covered = await P.cover(project, artwork, coverSource, 1); project = covered.project;
      check((await P.get('scenes', covered.id)).doc.content[0].bookCover, 'cover artwork is a manuscript item');
      const replacedCover = await P.cover(project, artwork, coverSource, 1); project = replacedCover.project;
      check(project.nodes.filter(/** Select n.cover. */ n => n.cover).length === 1, 'cover replacement does not duplicate cover nodes');
      check((await P.all('snapshots', project.id)).some(/** Check s.label against Before cover replacement. */ s => s.label === 'Before cover replacement'), 'cover replacement saves original');
      const bundle = await P.archive(project), zip = WriterExport.zipStore([{ name: 'project.json', data: JSON.stringify(bundle) }]);
      const restored = await P.restore(P.readArchive(zip.buffer));
      check(restored.id !== project.id && restored.nodes.length === project.nodes.length, 'archive creates an independent project copy');
      check(restored.nodes.every(/** Exclude project.nodes.some. */ n => !project.nodes.some(/** Match old.id to n.id. */ old => old.id === n.id)), 'restored node identities are independent');
      const files = await P.all('attachments', restored.id);
      check(await files.find(/** Check f.name against reference.txt. */ f => f.name === 'reference.txt').blob.text() === 'Research attachment bytes', 'archive restores binary attachments');
      check(files.some(/** Match f.id to restored.cover and check f.type against image/png. */ f => f.id === restored.cover && f.type === 'image/png'), 'restored cover links to restored artwork');
      check((await P.all('snapshots', restored.id)).length >= 3, 'archive retains snapshots');
      const corrupted = new Uint8Array(zip); const index = corrupted.indexOf(123); corrupted[index + 2] ^= 1;
      try { P.readArchive(corrupted.buffer); throw Error('Accepted corrupt ZIP'); } catch (error) { check(/checksum/.test(error.message), 'ZIP checksum enforced'); }
      const large = await P.create('Half a million words'), content = 'lantern '.repeat(5000);
      large.nodes = [];
      await P.transaction(['projects', 'scenes'], 'readwrite', /** Complete P.transaction; run P.node and P.documentFor. */ stores => {
        for (let i = 0; i < 100; i++) {
          const item = P.node('scene', 'Scene ' + i); item.words = 5000; large.nodes.push(item);
          const doc = P.documentFor(item.title); doc.content[0].text = content;
          stores.scenes.put({ id: item.id, projectId: large.id, doc, text: content, revision: 0 });
        }
        stores.projects.put(large);
      });
      const began = performance.now(), matches = await P.search(large, 'lantern'), elapsed = performance.now() - began;
      check(matches.length === 100, 'search covers 500,000 words');
      check(elapsed < 1000, '500k-word search exceeded 1 second: ' + Math.round(elapsed) + 'ms');
      return { searchMs: Math.round(elapsed), compiled };
    });
    for (const version of [2, 3]) {
      const bytes = exportsForBook.epub(results.compiled, { title: 'Lantern & Snow', author: 'Taylor Reed', language: 'en', id: 'test' }, version);
      const zip = new Zip(Buffer.from(bytes));
      assert.strictEqual(zip.readAsText('mimetype'), 'application/epub+zip');
      assert.ok(zip.readAsText('OEBPS/package.opf').includes('version="' + version + '.0"'));
      assert.ok(zip.readAsText('OEBPS/book.xhtml').includes('<strong>One</strong>'));
      assert.ok(zip.readAsText('OEBPS/book.xhtml').includes('two three four.'));
      assert.strictEqual(new DataView(bytes.buffer).getUint16(8, true), 0, 'mimetype is stored uncompressed');
      if (version === 3) assert.ok(zip.getEntry('OEBPS/nav.xhtml'));
      const documents = zip.getEntries().filter(/** Test the text against this pattern. */ e => /\.(?:xhtml|xml|opf|ncx)$/.test(e.entryName)).map(/** Build a result with name, text. */ e => ({ name: e.entryName, text: e.getData().toString('utf8') }));
      const malformed = await page.evaluate(/** Complete page.evaluate; transform the collection into result values. */ documents => documents.filter(/** Compute query selector. */ d => new DOMParser().parseFromString(d.text, 'application/xml').querySelector('parsererror')).map(/** Select d.name. */ d => d.name), documents);
      assert.deepStrictEqual(malformed, [], 'EPUB XML is well formed');
    }
    const docx = new Zip(Buffer.from(WriterExport.toDocx(results.compiled, [], {})));
    assert.ok(docx.readAsText('word/document.xml').includes('w:line="480"'), 'submission is double spaced');
    assert.ok(docx.readAsText('word/document.xml').includes('w:sz w:val="24"'), 'submission is 12 pt');
    assert.ok(docx.readAsText('word/header1.xml').includes(' PAGE '), 'page numbers belong in submission header');
    assert.ok(exportsForBook.rtf(results.compiled).startsWith('{\\rtf1'));
    console.log('Projects: independent scenes, split/merge/comments, hierarchy, branch duplicate, conflict recovery, compile exclusions, binary archive restore, EPUB 2/3 and RTF passed');
    console.log('500,000-word IndexedDB cursor search: ' + results.searchMs + 'ms');
  } finally { await browser.close(); }
})().catch(/** Handle a rejected test writer project operation. */ error => { console.error(error); process.exitCode = 1; });
