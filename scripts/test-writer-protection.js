'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
(/** Initialize the test writer protection module in its private scope. */ async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  try {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 1000 } });
    await context.route('**/*', /** Complete context.route; compute fulfill or compute fulfill. Performs a network request and accesses filesystem data. */ route => {
      const url = new URL(route.request().url()); if (url.hostname !== 'localhost') return route.abort();
      const file = path.join(__dirname, '..', url.pathname);
      return fs.existsSync(file) && fs.statSync(file).isFile() ? route.fulfill({ path: file }) : route.fulfill({ contentType: 'text/html', body: '<html></html>' });
    });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', /** Handle pageerror for page. */ e => errors.push(e.message));
    page.on('dialog', /** Handle dialog for page; run d.accept. */ d => d.accept());
    // Upgrade a real version-1 database without discarding existing projects.
    await page.goto('http://localhost:3001/protection-test.html');
    await page.evaluate(/** Complete page.evaluate; create a new Promise. */ () => new Promise(/** Connect completion and rejection for the test writer protection promise. */ (resolve, reject) => {
      const r = indexedDB.open('more_books_v1', 1);
      r.onupgradeneeded = /** Compute r.onupgradeneeded. */ () => { r.result.createObjectStore('projects', { keyPath: 'id' }); for (const name of ['scenes', 'snapshots', 'attachments']) r.result.createObjectStore(name, { keyPath: 'id' }).createIndex('projectId', 'projectId'); };
      r.onsuccess = /** Compute r.onsuccess. */ () => { const tx = r.result.transaction(['projects'], 'readwrite'); tx.objectStore('projects').put({ id: 'legacy-proof', title: 'Existing book' }); tx.oncomplete = /** Compute tx.oncomplete. */ () => { r.result.close(); resolve(); }; }; r.onerror = /** Compute r.onerror. Returns the result of reject. */ () => reject(r.error);
    }));
    for (const name of ['model', 'book', 'export', 'project', 'protection']) await page.addScriptTag({ path: path.join(__dirname, '../js/writer/' + name + '.js') });
    const results = await page.evaluate(/** Complete page.evaluate; build a result with projectId. */ async () => {
      const P = WriterProject, check = /** Check value and message. */ (value, message) => { if (!value) throw Error(message); };
      check((await P.get('projects', 'legacy-proof')).title === 'Existing book', 'database upgrade retains old books');
      let p = await P.create('Protection evidence');
      const chapter = p.nodes[0].id, first = p.nodes[1].id;
      let record = await P.get('scenes', first); record.doc.content[0].text = 'One two three four.';
      p = (await P.saveScene(p.id, first, record.doc, record.revision)).project;
      p = await P.update(p, /** Complete P.update; move the supplied value. */ next => P.move(next, first, null), 'Move scene');
      record = await P.get('scenes', first); record.doc.content[0].text += ' Later writing.';
      p = (await P.saveScene(p.id, first, record.doc, record.revision)).project;
      p = (await P.history(p, 'undo')).project;
      check(p.nodes.find(/** Match n.id to first. */ n => n.id === first).parentId === chapter, 'undo move restores parent');
      check(P.text((await P.get('scenes', first)).doc).includes('Later writing'), 'undo move preserves newer prose');
      p = (await P.history(p, 'redo')).project;
      const beforeSplit = P.text((await P.get('scenes', first)).doc);
      const split = await P.split(p, first, { id: record.doc.content[0].id, from: 4, collapsed: true }, 'Split half'); p = split.project;
      p = (await P.history(p, 'undo')).project;
      check(!p.nodes.some(/** Match n.id to split.id. */ n => n.id === split.id) && P.text((await P.get('scenes', first)).doc) === beforeSplit, 'undo split restores full scene');
      p = (await P.history(p, 'redo')).project;
      check(p.nodes.some(/** Match n.id to split.id. */ n => n.id === split.id), 'redo split restores new scene');
      p = (await P.merge(p, first)).project;
      p = (await P.history(p, 'undo')).project;
      check(p.nodes.some(/** Match n.id to split.id. */ n => n.id === split.id), 'undo merge restores second scene');
      p = (await P.history(p, 'redo')).project;
      record = await P.get('scenes', first); record.doc.content[0].text += ' Protect these new words.';
      p = (await P.saveScene(p.id, first, record.doc, record.revision)).project;
      const accepted = P.text(record.doc), revision = p.revision;
      try { await P.history(p, 'undo'); throw Error('Newer writing was overwritten'); } catch (e) { check(/newer writing/.test(e.message), 'undo stops before overwriting new prose'); }
      check((await P.get('projects', p.id)).revision === revision && P.text((await P.get('scenes', first)).doc) === accepted, 'rejected undo is atomic');
      p = await P.remove(p, chapter); const deletedId = p.trash[0].id;
      check(!p.nodes.some(/** Match n.id to chapter. */ n => n.id === chapter) && !!await P.get('scenes', chapter), 'delete retains independent records');
      p = await P.restoreDeleted(p, deletedId); check(p.nodes.some(/** Match n.id to chapter. */ n => n.id === chapter), 'restore deleted branch');
      p = (await P.history(p, 'undo')).project; check(p.trash.some(/** Match t.id to deleted id. */ t => t.id === deletedId), 'undo restore returns branch to deleted list');
      p = (await P.history(p, 'redo')).project; check(p.nodes.some(/** Match n.id to chapter. */ n => n.id === chapter), 'redo restore works');
      // New structural work invalidates redo, while a rejected stale write changes nothing.
      p = await P.update(p, /** Complete P.update; move the supplied value. */ n => P.move(n, first, chapter), 'Move scene'); p = (await P.history(p, 'undo')).project;
      const stale = P.clone(p); p = await P.update(p, /** Complete P.update; reuse n. */ n => { n.nodes.find(/** Match v.id to first. */ v => v.id === first).title = 'Renamed'; return n; });
      check(!p.historyRedo.length, 'new structure clears redo');
      try { await P.remove(stale, first); throw Error('Accepted stale structure'); } catch (e) { check(/another tab/.test(e.message), 'stale structure is rejected'); }
      const draftDoc = P.clone((await P.get('scenes', first)).doc); draftDoc.content[0].text = 'Recovered draft keeps the accepted manuscript safe.';
      const draftId = await P.stageDraft(p.id, first, draftDoc, 0);
      const recovered = await P.recover(p, 'drafts', draftId); p = recovered.project;
      check(P.text((await P.get('scenes', first)).doc) === accepted, 'draft recovery preserves original');
      check(P.text((await P.get('scenes', recovered.id)).doc).includes('Recovered draft'), 'draft recovery creates separate scene');
      check(!await P.get('drafts', draftId), 'recovered journal is consumed atomically');
      const source = await P.get('scenes', first), journal = await P.stageDraft(p.id, first, source.doc, source.revision);
      p = (await P.saveScene(p.id, first, source.doc, source.revision, null, journal)).project;
      check(!await P.get('drafts', journal), 'accepted save atomically clears only its journal');
      const pending = await P.stageDraft(p.id, first, draftDoc, 0);
      p = await P.remove(p, chapter);
      await P.attach(p.id, new File(['external backup attachment'], 'reference.txt')); p = await P.get('projects', p.id);
      const bundle = await P.archive(p), restored = await P.restore(bundle);
      check(restored.trash.length === 1 && !!await P.get('scenes', restored.trash[0].rootId), 'ZIP restore retains deleted branch and text');
      check((await P.all('drafts', restored.id)).length === 1, 'ZIP restore retains pending journal');
      check(!restored.historyUndo.length, 'restored project starts independent structural history');
      // Exercise File System Access writes with real browser filesystem handles (OPFS test backend).
      const directory = await (await navigator.storage.getDirectory()).getDirectoryHandle('backup-test', { create: true });
      window.showDirectoryPicker = /** Compute window.show directory picker. Returns directory. */ async () => directory;
      const keep = await directory.getFileHandle('personal-notes.txt', { create: true }); const stream = await keep.createWritable(); await stream.write('never rotate user files'); await stream.close();
      const controller = WriterProtection.start(/** Complete WriterProtection.start; reuse p. */ () => p, /** Complete WriterProtection.start. */ async () => {});
      await controller.enable();
      let status = await controller.status(); check(status.enabled && status.files.length === 1 && status.lastBackupAt, 'folder enable writes initial backup');
      const backupFile = await (await directory.getFileHandle(status.files[0])).getFile();
      const saved = P.readArchive(await backupFile.arrayBuffer());
      check(saved.drafts.some(/** Match d.id to pending. */ d => d.id === pending) && saved.project.trash.length === 1 && saved.attachments.length === 1, 'external ZIP contains complete recoverable project');
      const firstAt = status.lastBackupAt; await controller.run(); check((await controller.status()).lastBackupAt === firstAt, 'timer respects backup interval');
      await controller.settings(1, 3);
      for (let i = 0; i < 4; i++) { p = await P.update(p, /** Complete P.update; reuse n. */ n => { n.title = 'Backup ' + i; return n; }); await controller.run(true); }
      status = await controller.status(); check(status.files.length === 3, 'successful backups rotate to retention count');
      const entries = []; for await (const [name] of directory.entries()) entries.push(name);
      check(entries.length === 4 && entries.includes('personal-notes.txt'), 'rotation never touches unrelated files');
      p = await P.update(p, /** Complete P.update; reuse n. */ n => { n.subtitle = 'Scheduled revision'; return n; });
      await P.transaction(['protection'], 'readwrite', /** Complete P.transaction; create a new Promise. */ stores => new Promise(/** Connect completion and rejection for the test writer protection promise. */ (resolve, reject) => { const r = stores.protection.get(p.id); r.onsuccess = /** Compute r.onsuccess. */ () => { const config = r.result; config.lastBackupAt = 0; const put = stores.protection.put(config); put.onsuccess = resolve; put.onerror = /** Compute put.onerror. Returns the result of reject. */ () => reject(put.error); }; r.onerror = /** Compute r.onerror. Returns the result of reject. */ () => reject(r.error); }));
      await controller.run(); check((await controller.status()).lastRevision === p.revision, 'due automatic backup captures a changed project');
      status = await controller.status();
      const proto = Object.getPrototypeOf(directory), priorPermission = Object.getOwnPropertyDescriptor(proto, 'queryPermission');
      Object.defineProperty(proto, 'queryPermission', { configurable: true, value: /** Compute value. */ async () => 'denied' });
      const safeAt = status.lastBackupAt; await controller.run(true);
      check((await controller.status()).lastBackupAt === safeAt && /reconnected/.test((await controller.status()).error), 'revoked permission pauses backup without a false success');
      if (priorPermission) Object.defineProperty(proto, 'queryPermission', priorPermission); else delete proto.queryPermission;
      await controller.disable(); check(!(await controller.status()).enabled, 'pause preserves existing backup files'); controller.stop();
      const emergency = WriterProtection.start(/** Complete WriterProtection.start; reuse p. */ () => p, /** Complete WriterProtection.start; run Error. */ async () => { throw Error('Main storage unavailable'); }, /** Complete WriterProtection.start. */ () => {}, /** Complete WriterProtection.start; build a result with id, projectId, nodeId, at, label, doc. */ () => ({ id: 'in-memory', projectId: p.id, nodeId: first, at: Date.now(), label: 'Unsaved editor draft', doc: draftDoc }));
      await emergency.enable(); const emergencyStatus = await emergency.status();
      const emergencyFile = await (await directory.getFileHandle(emergencyStatus.files.at(-1))).getFile();
      check(P.readArchive(await emergencyFile.arrayBuffer()).drafts.some(/** Check d.id against in-memory. */ d => d.id === 'in-memory'), 'folder backup includes in-memory writing when the main save fails');
      check(/main save needs attention/.test(emergencyStatus.error), 'backup completion does not claim the failed main save succeeded'); emergency.stop();
      const removed = [], oldNames = ['previous-1.zip', 'previous-2.zip'];
      const failedFolder = { getFileHandle: /** Read file handle. Returns an object containing createWritable. */ async () => ({ createWritable: /** Create writable. Returns an object containing write, abort. */ async () => ({ write: /** Write the supplied value. */ async () => { throw Error('disk full'); }, abort: /** Compute abort. */ async () => {} }) }), removeEntry: /** Remove entry. Returns the result of removed.push. */ async name => removed.push(name) };
      try { await WriterProtection.writeArchive(failedFolder, bundle, oldNames, 2); throw Error('Ignored write failure'); } catch (e) { check(/disk full/.test(e.message), 'backup write failure propagated'); }
      check(!removed.some(/** Check membership in old names. */ name => oldNames.includes(name)), 'failed write never rotates previous backups');
      return { projectId: p.id };
    });
    // Application-level recovery after a forced main-save failure, including edits after the error.
    await page.goto('http://localhost:3001/writer.html#project=new');
    await page.locator('[data-project-select]').first().waitFor();
    await page.evaluate(/** Complete page.evaluate. */ () => { WriterProject.saveScene = /** Compute writer project.save scene. */ async () => { throw Error('Disk unavailable (test)'); }; });
    await page.locator('[data-block][contenteditable=true]').first().fill('The first unsaved ending.');
    await page.waitForFunction(/** Complete page.waitForFunction; check membership in document.get element by id.text content. */ () => document.getElementById('save-status').textContent.includes('Disk unavailable'));
    await page.locator('[data-block][contenteditable=true]').first().fill('The latest unsaved ending must survive.');
    const interrupted = await page.waitForFunction(/** Complete page.waitForFunction; find the supplied value. */ async () => (await WriterProject.all('drafts')).find(/** Check writer project.text against The latest unsaved ending must survive. */ d => WriterProject.text(d.doc) === 'The latest unsaved ending must survive.'));
    const latest = await interrupted.jsonValue();
    await page.reload();
    await page.locator('[data-project-select]').first().waitFor();
    await page.locator('#project-protection-notice').waitFor({ state: 'visible' });
    await page.locator('[data-project-action=protection]').first().click();
    await page.locator('[data-project-recovery-preview="drafts|' + latest.id + '"]').click();
    await page.getByText('The latest unsaved ending must survive.', { exact: true }).waitFor();
    await page.locator('[data-project-recover="drafts|' + latest.id + '"]').click();
    await page.waitForFunction(/** Complete page.waitForFunction; check membership in document.query selector.text content. */ () => document.querySelector('[data-writer-pages]').textContent.includes('latest unsaved ending'));
    // Branch deletion, reload and restoration through the actual controls.
    await page.evaluate(/** Complete page.evaluate. */ () => { MoreDialog.confirm = /** Compute more dialog.confirm. */ async () => true; });
    await page.locator('#project-inspect details').first().locator('summary').click();
    await page.locator('[data-project-action=delete]').click();
    await page.locator('[data-project-undelete]').waitFor();
    await page.reload(); await page.locator('[data-project-select]').first().waitFor();
    await page.locator('[data-project-action=protection]').first().click();
    await page.locator('[data-project-undelete]').click();
    await page.getByRole('button', { name: /Recovered/ }).first().waitFor();
    await page.locator('[data-project-action=undo-structure]').first().click();
    await page.locator('[data-project-undelete]').waitFor();
    await page.locator('[data-project-action=redo-structure]').first().click();
    await page.getByRole('button', { name: /Recovered/ }).first().waitFor();
    // Real editor cursor -> split -> undo/redo -> merge -> undo, with editor document reloads.
    await page.getByRole('button', { name: /Recovered.*scene/ }).first().click();
    await page.locator('[data-block][contenteditable=true]').first().fill('Alpha beta gamma delta.');
    await page.waitForFunction(/** Complete page.waitForFunction; compute some. */ async () => (await WriterProject.all('projects')).some(/** Compute some. */ p => p.nodes.some(/** Compute starts with and check n.words against 4. */ n => n.title.startsWith('Recovered') && n.words === 4)));
    await page.evaluate(/** Complete page.evaluate; run document.querySelector and block.focus. */ () => {
      MoreDialog.prompt = /** Compute more dialog.prompt. */ async () => 'Second half'; MoreDialog.confirm = /** Compute more dialog.confirm. */ async () => true;
      document.querySelector('#project-inspect details').open = true;
      const block = document.querySelector('[data-block][contenteditable=true]'); block.focus();
      const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT); const text = walker.nextNode();
      const range = document.createRange(); range.setStart(text, 6); range.collapse(true); const selection = getSelection(); selection.removeAllRanges(); selection.addRange(range);
    });
    await page.locator('[data-project-action=split]').click();
    await page.getByRole('button', { name: /Second half scene/ }).waitFor();
    await page.locator('[data-project-action=undo-structure]').first().click();
    await page.waitForFunction(/** Complete page.waitForFunction; check membership in document.query selector.text content. */ () => document.querySelector('[data-writer-pages]').textContent.includes('Alpha beta gamma delta.'));
    await page.locator('[data-project-action=redo-structure]').first().click();
    await page.getByRole('button', { name: /Second half scene/ }).waitFor();
    await page.evaluate(/** Complete page.evaluate; run document.querySelector. */ () => { document.querySelector('#project-inspect details').open = true; });
    await page.locator('[data-project-action=merge]').click();
    await page.waitForFunction(/** Complete page.waitForFunction; exclude document.query selector.text content.includes. */ () => !document.querySelector('#project-tree').textContent.includes('Second half'));
    await page.locator('[data-project-action=undo-structure]').first().click();
    await page.getByRole('button', { name: /Second half scene/ }).waitFor();
    await page.locator('[data-project-action=protection]').first().click();
    // Connect a real browser filesystem test directory through the actual settings controls.
    await page.evaluate(/** Complete page.evaluate. */ () => { window.showDirectoryPicker = /** Compute window.show directory picker. Returns the result of getDirectoryHandle. */ async () => (await navigator.storage.getDirectory()).getDirectoryHandle('ui-backup', { create: true }); });
    await page.locator('[data-project-action=backup-folder]').click();
    await page.getByText('Connected', { exact: true }).waitFor();
    await page.locator('[data-project-action=backup-disable]').click();
    await page.locator('[data-project-action=backup-now]').waitFor({ state: 'detached' });
    await page.locator('[data-project-action=backup-reconnect]').click();
    await page.locator('[data-project-action=backup-now]').waitFor();
    await page.screenshot({ path: '/workspace/more-onboarding/book-protection.png' });
    assert.deepStrictEqual(errors, []);
    console.log('Protection: v1 migration, persistent structural undo/redo, newer-edit guard, trash/archive restore, journal recovery, folder ZIP rotation, revoked permissions and failed-write safety passed');
    console.log('Protection UI: interrupted-save reload, latest-draft preview/recovery, deleted branch restore and structural history passed');
  } finally { await browser.close(); }
})().catch(/** Handle a rejected test writer protection operation. */ e => { console.error(e); process.exitCode = 1; });
