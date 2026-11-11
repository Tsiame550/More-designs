'use strict';

// Exercise the real editor against an isolated in-memory file API.
// No production credentials or user documents are accessed.
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
require('../js/studio-layers');
require('../js/studio-data');
const data = globalThis.StudioData;
const root = path.resolve(__dirname, '..');
const doc = data.createDocument('feature');
doc.onboardingComplete = true;
doc.pages = [data.createPage('Cover')];
doc.pages[0].masterId = null;
doc.pages[0].blocks = [
  data.createBlock('headline', { id: 'headline', layerName: 'Cover headline', text: 'WORLD CLASS', x: 80, y: 100, width: 400, height: 100, zIndex: 1 }),
  data.createBlock('body', { id: 'deck', layerName: 'Cover deck', text: 'Editorial craft', x: 80, y: 220, width: 300, height: 80, zIndex: 2 }),
];
let savedDoc = doc;
let saves = 0;
const server = http.createServer(/** Complete http.createServer; run URL and res.setHeader. Accesses filesystem data and writes the HTTP response. */ async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  if (req.method === 'OPTIONS') { res.end(); return; }
  if (url.pathname === '/files/quality-test') {
    if (req.method === 'PUT') {
      let body = '';
      for await (const chunk of req) body += chunk;
      savedDoc = JSON.parse(body).data;
      saves++;
    }
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ file: { id: 'quality-test', kind: 'studio', name: 'Quality test', data: savedDoc, revision: saves + 1, updated_at: new Date().toISOString().replace('T', ' ').replace('Z', '') }, revision: saves + 1 }));
    return;
  }
  const filename = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (filename.startsWith(root + path.sep) && fs.existsSync(filename) && fs.statSync(filename).isFile()) {
    res.setHeader('Content-Type', ({ '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' })[path.extname(filename)] || 'application/octet-stream');
    res.end(fs.readFileSync(filename));
    return;
  }
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ user: { id: 'quality-user', name: 'Quality test' }, files: [], assets: [], kits: [], styles: [], notifications: [] }));
});

(/** Initialize the test studio layers browser module in its private scope. Accesses filesystem data. */ async () => {
  await new Promise(/** Connect completion and rejection for the test studio layers browser promise. */ resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  let browser;
  try {
    browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on('pageerror', /** Handle pageerror for page. */ e => errors.push(e.message));
    await page.addInitScript(/** Complete page.addInitScript; set item. Updates browser storage. */ () => localStorage.setItem('more_api_token', 'isolated-browser-test'));
    // The app uses localhost:3001 for its API; route it to this test server.
    await page.route('http://localhost:3001/**', /** Complete page.route; run URL and route.request.url. Performs a network request. */ async route => {
      const url = new URL(route.request().url());
      await route.continue({ url: 'http://127.0.0.1:' + port + url.pathname + url.search });
    });
    await page.goto('http://127.0.0.1:' + port + '/studio.html#file=quality-test');
    await page.locator('#page-stage .block[data-id="headline"]').waitFor();
    await page.locator('[data-tab="layers"]').click();
    const row = /** Compute row. Returns the result of page.locator. */ id => page.locator('#layer-list .layer-item[data-id="' + id + '"]');
    await row('deck').focus();await page.keyboard.press('Shift+ArrowDown');
    assert.deepEqual(await page.locator('#layer-list .layer-item[aria-selected="true"]').evaluateAll(rows=>rows.map(node=>node.dataset.id).sort()),['deck','headline'],'keyboard range selection starts at the focused row when nothing is selected');
    await row('headline').locator('.layer-label').click();
    assert.equal(await row('headline').getAttribute('aria-selected'), 'true', 'clicking a name selects its layer');
    const waitRenameSaved=()=>page.waitForFunction(()=>document.getElementById('save-status')?.textContent==='Saved');
    const savedName=()=>savedDoc.pages[0].blocks.find(block=>block.id==='headline').layerName;
    await row('headline').locator('.layer-label').dblclick();
    let nameInput=row('headline').getByRole('textbox',{name:'Layer name'});
    await nameInput.waitFor();assert.equal(await page.locator('dialog[open]').count(),0,'double click renames inside the row without a dialog');
    await nameInput.fill('Renamed headline');await nameInput.press('Enter');await waitRenameSaved();
    assert.equal(savedName(),'Renamed headline');
    await page.locator('#btn-undo').click();await waitRenameSaved();assert.equal(savedName(),'Cover headline','one undo restores the previous layer name');
    await row('deck').locator('.layer-label').dblclick();
    await row('deck').getByRole('textbox',{name:'Layer name'}).waitFor();await page.keyboard.press('Escape');
    await row('headline').locator('.layer-label').click();
    await row('headline').focus();await page.keyboard.press('F2');
    nameInput=row('headline').getByRole('textbox',{name:'Layer name'});await nameInput.waitFor();
    const beforeTyping=JSON.stringify(savedDoc);
    await nameInput.press('Control+a');await nameInput.press('Backspace');
    assert.equal(await page.locator('#page-stage .block').count(),2,'Backspace edits the name instead of deleting the canvas layer');
    await nameInput.press('Control+z');assert.equal(await nameInput.count(),1,'native text undo stays in the inline editor');
    await nameInput.fill('Cancelled name');await nameInput.press('Escape');
    assert.equal(await row('headline').getByRole('textbox',{name:'Layer name'}).count(),0);
    assert.equal(JSON.stringify(savedDoc),beforeTyping,'typing and cancellation leave the saved document untouched');
    await row('headline').focus();await page.keyboard.press('F2');
    await row('headline').getByRole('textbox',{name:'Layer name'}).fill('Blurred name');
    await page.locator('#sb-search').focus();await waitRenameSaved();assert.equal(savedName(),'Blurred name','blur commits a finished inline name');
    await page.locator('#btn-undo').click();await waitRenameSaved();
    await row('headline').focus();await page.keyboard.press('F2');
    await row('headline').getByRole('textbox',{name:'Layer name'}).fill('Click destination');
    await row('deck').locator('.layer-label').click();await waitRenameSaved();
    assert.equal(savedName(),'Click destination','clicking another row commits the name');
    assert.equal(await row('deck').getAttribute('aria-selected'),'true','blur preserves the intended destination layer selection');
    assert.equal(await row('headline').getAttribute('aria-selected'),'false');
    await page.locator('#btn-undo').click();await waitRenameSaved();await row('headline').locator('.layer-label').click();
    await row('headline').focus();await page.keyboard.press('F2');
    await row('headline').getByRole('textbox',{name:'Layer name'}).fill('');await page.keyboard.press('Enter');await waitRenameSaved();
    assert.equal(savedName(),'','clearing a custom name restores automatic naming');
    assert.ok((await row('headline').locator('.layer-label').textContent()).trim().length>0);
    await page.locator('#btn-undo').click();await waitRenameSaved();assert.equal(savedName(),'Cover headline');
    await row('headline').locator('[data-layer="lock"]').click();await waitRenameSaved();
    await row('headline').focus();await page.keyboard.press('F2');
    await row('headline').getByRole('textbox',{name:'Layer name'}).fill('Locked name');await page.keyboard.press('Enter');await waitRenameSaved();
    assert.equal(savedName(),'Locked name','locked layers retain their existing metadata rename capability');
    assert.equal(savedDoc.pages[0].blocks.find(block=>block.id==='headline').locked,true);
    await page.locator('#btn-undo').click();await waitRenameSaved();await page.locator('#btn-undo').click();await waitRenameSaved();
    const staleRenames=await page.evaluate(async()=>Promise.all(['removed-row','replaced-layer'].map(async mode=>{
      const block={id:'stale-rename',type:'body',layerName:'Original',text:'Original',zIndex:1},testPage={blocks:[block]};
      const host=document.createElement('div');host.innerHTML=StudioLayers.renderLayerListHtml(testPage);document.body.appendChild(host);
      let commits=0;StudioLayers.bindLayerList(host,testPage,{onCommit:()=>{commits++;}});
      const node=host.querySelector('.layer-item');node.focus();node.dispatchEvent(new KeyboardEvent('keydown',{key:'F2',bubbles:true}));
      const input=host.querySelector('input');input.value='Stale edit';
      if(mode==='removed-row')host.remove();else testPage.blocks=[Object.assign({},block,{layerName:'Replacement'})];
      input.dispatchEvent(new FocusEvent('blur'));await Promise.resolve();const result={commits,original:block.layerName,current:testPage.blocks[0].layerName};host.remove();return result;
    })));
    assert.deepEqual(staleRenames,[{commits:0,original:'Original',current:'Original'},{commits:0,original:'Original',current:'Replacement'}],'stale rows cannot rename removed or replacement layers');
    await row('headline').locator('.layer-label').click();
    console.log('Inline layer names: real double click, F2, Enter/Escape/blur, native editing, automatic fallback, locked metadata, stale guards and undo passed');

    await row('deck').click({ modifiers: ['Control'] });
    await page.locator('#btn-layer-group').click();
    const group = page.locator('#layer-list .layer-group').first();
    await group.waitFor();
    const gid = await group.getAttribute('data-id');
    assert.equal(await row(gid).getAttribute('aria-selected'), 'true', 'new group is selected');
    await page.waitForFunction(()=>document.getElementById('save-status')?.textContent==='Saved');
    const beforeRanges=JSON.stringify(savedDoc);
    const selectedRows=async()=>page.locator('#layer-list .layer-item[aria-selected="true"]').evaluateAll(rows=>rows.map(node=>node.dataset.id).sort());
    const visibleOrder=await page.locator('#layer-list .layer-item').evaluateAll(rows=>rows.map(node=>node.dataset.id));
    await row(visibleOrder[2]).locator('.layer-label').click({modifiers:['Shift']});
    assert.deepEqual(await selectedRows(),visibleOrder.slice().sort(),'Shift click selects all visible intermediate layers');
    await row(visibleOrder[1]).locator('.layer-label').click({modifiers:['Shift']});
    assert.deepEqual(await selectedRows(),visibleOrder.slice(0,2).sort(),'a second Shift click shrinks the range from the same anchor');
    await row(visibleOrder[2]).locator('.layer-label').click({modifiers:['Control']});
    assert.equal((await selectedRows()).length,3,'Ctrl click adds an individual layer');
    await row(gid).locator('.layer-label').click();await row(gid).focus();
    await page.keyboard.press('Shift+ArrowDown');
    assert.deepEqual(await selectedRows(),visibleOrder.slice(0,2).sort());
    await page.keyboard.press('Shift+ArrowDown');assert.equal((await selectedRows()).length,3);
    await page.keyboard.press('Shift+ArrowUp');assert.deepEqual(await selectedRows(),visibleOrder.slice(0,2).sort(),'keyboard ranges shrink without toggling unrelated layers');
    await row(gid).locator('.layer-label').click();
    await row('deck').locator('.layer-label').click({modifiers:['Control']});
    await page.locator('#sb-search').fill('Cover headline');
    await row('headline').locator('.layer-label').click({modifiers:['Control','Shift']});
    assert.equal(await page.locator('#page-stage .block[data-id="deck"]').evaluate(node=>node.classList.contains('selected')),true,'Ctrl Shift preserves previously selected layers outside the filtered range');
    await row('headline').locator('.layer-label').click({modifiers:['Shift']});
    assert.deepEqual(await selectedRows(),[gid,'headline'].sort(),'filtered-out layers are excluded from a range');
    assert.equal(await page.locator('#page-stage .block[data-id="deck"]').evaluate(node=>node.classList.contains('selected')),false);
    await page.locator('#sb-search').fill('');
    assert.equal(JSON.stringify(savedDoc),beforeRanges,'selection gestures do not change or save the document');
    await row(gid).locator('.layer-label').click();await row(gid).focus();
    await page.keyboard.press('ArrowLeft');assert.equal(await row('headline').count(),0);
    await row(gid).focus();await page.keyboard.press('Shift+ArrowDown');
    assert.deepEqual(await selectedRows(),[gid],'collapsed children are not added by keyboard range selection');
    await page.keyboard.press('ArrowRight');await row('headline').waitFor();
    await row(gid).locator('.layer-label').click();
    console.log('Layer ranges: Shift click, shrinking anchors, Ctrl addition, keyboard extension, filtered/collapsed rows and unchanged document passed');
    const waitSaved=()=>page.waitForFunction(()=>document.getElementById('save-status')?.textContent==='Saved');
    const layerFlag=(id,key)=>savedDoc.pages[0].blocks.find(block=>block.id===id)[key];
    await row('headline').locator('.layer-label').click();await row('deck').locator('.layer-label').click({modifiers:['Control']});
    await row('headline').locator('[data-layer="visible"]').click({modifiers:['Shift']});await waitSaved();
    assert.equal(layerFlag('headline','layerHidden'),true);assert.equal(layerFlag('deck','layerHidden'),true);assert.equal(!!layerFlag(gid,'layerHidden'),false);
    await page.locator('#btn-undo').click();await waitSaved();assert.equal(layerFlag('headline','layerHidden'),false);assert.equal(layerFlag('deck','layerHidden'),false);
    await page.locator('#btn-redo').click();await waitSaved();assert.equal(layerFlag('headline','layerHidden'),true);assert.equal(layerFlag('deck','layerHidden'),true);
    await page.locator('#btn-undo').click();await waitSaved();
    await row('headline').locator('[data-layer="lock"]').click();await waitSaved();
    assert.equal(layerFlag('headline','locked'),true);assert.equal(layerFlag('deck','locked'),false,'normal clicks still affect one selected row');
    await row('headline').locator('[data-layer="lock"]').click({modifiers:['Shift']});await waitSaved();
    assert.equal(layerFlag('headline','locked'),false);assert.equal(layerFlag('deck','locked'),false,'bulk unlock uses the clicked row target for mixed states');
    await row('headline').locator('[data-layer="lock"]').click({modifiers:['Shift']});await waitSaved();
    assert.equal(layerFlag('headline','locked'),true);assert.equal(layerFlag('deck','locked'),true);
    await row('headline').locator('[data-layer="visible"]').click({modifiers:['Shift']});await waitSaved();
    assert.equal(layerFlag('headline','layerHidden'),true);assert.equal(layerFlag('deck','layerHidden'),true,'explicitly locked layers retain their visibility controls');
    await page.locator('#btn-undo').click();await waitSaved();assert.equal(layerFlag('headline','layerHidden'),false);assert.equal(layerFlag('deck','layerHidden'),false);
    await page.locator('#btn-undo').click();await waitSaved();assert.equal(layerFlag('headline','locked'),false);assert.equal(layerFlag('deck','locked'),false);
    await page.locator('#btn-redo').click();await waitSaved();assert.equal(layerFlag('headline','locked'),true);assert.equal(layerFlag('deck','locked'),true);
    await page.locator('#btn-undo').click();await waitSaved();
    await row(gid).locator('.layer-label').click();await row(gid).locator('[data-layer="lock"]').click();await waitSaved();
    await row('headline').locator('.layer-label').click();await row('deck').locator('.layer-label').click({modifiers:['Control']});
    assert.equal(await row('headline').locator('[data-layer="lock"]').isDisabled(),true,'inherited locking stays protected');
    await row('headline').locator('[data-layer="lock"]').dispatchEvent('click',{shiftKey:true});
    assert.equal(await row('headline').locator('[data-layer="lock"]').isDisabled(),true,'synthetic child actions cannot bypass inherited protection');
    assert.equal(layerFlag(gid,'locked'),true,'bulk actions on a child cannot unlock an unselected parent');
    assert.equal(layerFlag('headline','locked'),false);assert.equal(layerFlag('deck','locked'),false);
    await row(gid).locator('.layer-label').click();await row(gid).locator('[data-layer="lock"]').click();await waitSaved();
    await row('headline').locator('.layer-label').click();await row('deck').locator('.layer-label').click({modifiers:['Control']});
    await row(gid).locator('[data-layer="visible"]').click();await waitSaved();
    assert.equal(await row('headline').locator('[data-layer="visible"]').isDisabled(),true);
    await row('headline').locator('[data-layer="visible"]').dispatchEvent('click',{shiftKey:true});
    assert.equal(await row('headline').locator('[data-layer="visible"]').isDisabled(),true,'inherited visibility remains protected after a synthetic child action');
    assert.equal(layerFlag(gid,'layerHidden'),true,'a child action cannot reveal an unselected hidden parent');
    assert.equal(layerFlag('headline','layerHidden'),false);assert.equal(layerFlag('deck','layerHidden'),false);
    await row(gid).locator('[data-layer="visible"]').click();await waitSaved();
    // Exercise parent-first data order too: eligibility cannot depend on mutation iteration order.
    const parentFirst=await page.evaluate(()=>['locked','layerHidden'].map(field=>{
      const testPage={blocks:[{id:'parent',type:'group',zIndex:1,[field]:false},{id:'child',type:'body',parentId:'parent',zIndex:2,[field]:false}]};
      const selected=['parent','child'],host=document.createElement('div');let commits=0;
      host.innerHTML=StudioLayers.renderLayerListHtml(testPage,{selectedIds:selected});document.body.appendChild(host);
      StudioLayers.bindLayerList(host,testPage,{getSelectedIds:()=>selected,onCommit:()=>{commits++;}});
      host.querySelector('[data-id="parent"] [data-layer="'+(field==='locked'?'lock':'visible')+'"]').dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:true}));
      const result={flags:testPage.blocks.map(block=>block[field]),commits};host.remove();return result;
    }));
    assert.deepEqual(parentFirst,[{flags:[true,true],commits:1},{flags:[true,true],commits:1}],'selected parent and child receive a shared state in one commit regardless of ordering');
    await row(gid).locator('.layer-label').click();
    console.log('Bulk layers: shared visibility/lock state, one-step undo/redo, per-row behavior, inherited protection and parent-first ordering passed');


    await row(gid).locator('[data-layer="visible"]').click();
    assert.equal(await page.locator('#page-stage .block[data-id="headline"]').count(), 0, 'hiding a group hides children');
    await page.locator('#btn-undo').click();
    await page.locator('#page-stage .block[data-id="headline"]').waitFor();
    await page.locator('#btn-redo').click();
    assert.equal(await page.locator('#page-stage .block[data-id="headline"]').count(), 0);
    await row(gid).locator('[data-layer="visible"]').click();
    await row(gid).locator('[data-layer="collapse"]').click();
    assert.equal(await row('headline').count(), 0);
    await page.locator('#sb-search').fill('Cover headline');
    await row('headline').waitFor();
    await page.locator('#sb-search').fill('');
    await row(gid).locator('[data-layer="collapse"]').click();
    // Arrow keys move a selected group and its children together.
    await row(gid).locator('.layer-label').click();
    await page.locator('#page-stage').evaluate(/** Complete page.locator.evaluate; run el.focus. */ el => { el.tabIndex = -1; el.focus(); });
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Control+d');
    assert.equal(await page.locator('#layer-list .layer-group').count(), 2, 'duplicate includes a new group');
    assert.equal(await page.locator('#layer-list .layer-item').count(), 6, 'duplicate includes both children');
    await page.locator('#btn-undo').click();
    assert.equal(await page.locator('#layer-list .layer-group').count(), 1);
    await row(gid).locator('.layer-label').click();
    await page.keyboard.press('Control+c');
    await page.keyboard.press('Control+v');
    assert.equal(await page.locator('#layer-list .layer-item').count(), 6, 'copy/paste includes the group hierarchy');
    await page.keyboard.press('Delete');
    assert.equal(await page.locator('#layer-list .layer-item').count(), 3, 'delete removes the copied group and children');
    await row(gid).locator('.layer-label').click();
    await row(gid).locator('[data-layer="lock"]').click();
    await page.locator('#page-stage').evaluate(/** Complete page.locator.evaluate; run el.focus. */ el => { el.tabIndex = -1; el.focus(); });
    await page.keyboard.press('Delete');
    assert.equal(await page.locator('#layer-list .layer-item').count(), 3, 'locked group survives Delete');
    await row(gid).locator('[data-layer="lock"]').click();
    await page.waitForFunction(/** Complete page.waitForFunction; check document.get element by id.text content against Saved. */ () => document.getElementById('save-status')?.textContent === 'Saved', null, { timeout: 10000 });
    assert.ok(saves > 0, 'autosave sent a document');
    const storedGroup = savedDoc.pages[0].blocks.find(/** Match b.id to gid. */ b => b.id === gid);
    assert.ok(storedGroup, 'saved document contains group');
    assert.equal(savedDoc.pages[0].blocks.find(/** Check b.id against headline. */ b => b.id === 'headline').parentId, gid);
    assert.ok(savedDoc.pages[0].blocks.find(/** Check b.id against headline. */ b => b.id === 'headline').x > 80, 'nudge moves the group headline');
    assert.ok(savedDoc.pages[0].blocks.find(/** Check b.id against deck. */ b => b.id === 'deck').x > 80, 'nudge moves the group deck');
    await page.reload();
    await page.locator('#page-stage .block[data-id="headline"]').waitFor();
    assert.ok(savedDoc.pages[0].blocks.find(/** Check b.id against deck. */ b => b.id === 'deck').parentId === gid);
    await page.locator('[data-tab="layers"]').click();
    await row(gid).locator('.layer-label').click();
    const beforeWidth = await page.locator('#page-stage .block[data-id="headline"]').evaluate(/** Complete page.locator.evaluate; parse float. */ el => parseFloat(el.style.width));
    const handle = page.locator('#page-stage .block[data-id="' + gid + '"] [data-handle="se"]');
    const box = await handle.boundingBox();
    assert.ok(box, 'group has a resize handle');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 48, box.y + box.height / 2 + 32, { steps: 5 });
    await page.mouse.up();
    const afterWidth = await page.locator('#page-stage .block[data-id="headline"]').evaluate(/** Complete page.locator.evaluate; parse float. */ el => parseFloat(el.style.width));
    assert.ok(afterWidth > beforeWidth, 'resizing a group resizes its headline');
    await page.locator('#btn-undo').click();
    assert.equal(await page.locator('#page-stage .block[data-id="headline"]').evaluate(/** Complete page.locator.evaluate; parse float. */ el => parseFloat(el.style.width)), beforeWidth, 'one undo restores the group resize');
    if (process.env.STUDIO_SCREENSHOT) await page.screenshot({ path: process.env.STUDIO_SCREENSHOT, fullPage: true });
    assert.deepEqual(errors, [], 'no uncaught editor errors');
    console.log('Studio browser: name selection, multi-select, grouping, inherited visibility, undo/redo, duplicate, copy/paste, protected deletion, group resizing, search and save/reload passed');
  } finally {
    if (browser) await browser.close();
    await new Promise(/** Connect completion and rejection for the test studio layers browser promise. */ resolve => server.close(resolve));
  }
})().catch(/** Handle a rejected test studio layers browser operation. */ error => { console.error(error); process.exitCode = 1; });
