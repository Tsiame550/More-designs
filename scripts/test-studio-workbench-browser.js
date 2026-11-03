'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const catalog = require('../js/studio-catalog');
const root = path.resolve(__dirname, '..');
const files = new Map(), assets = new Map(), kits = [], versions = new Map();
const initial = catalog.create('blank'); initial.pages[0].width = 600; initial.pages[0].height = 600;
initial.pages[0].blocks = ['a','b','c'].map((id, index) => ({ id, type: 'headline', layerName: id.toUpperCase(), text: ['Alpha','Beta','Gamma'][index], x: [40,170,340][index], y: 60, width: 90, height: 42, fontSize: 20, fontWeight: 400, fontFamily: 'Arial, sans-serif', lineHeight: 1.2, color: '#20211e', zIndex: index + 1 }));
files.set('project', { id: 'project', name: 'Workbench test', kind: 'studio', data: initial, revision: 1 });
let sequence = 0, forceConflict = false;
const copy = value => JSON.parse(JSON.stringify(value));
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*'); res.setHeader('Access-Control-Allow-Credentials', 'true'); res.setHeader('Access-Control-Allow-Headers', '*'); res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  const json = value => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(value)); };
  const body = async () => { let value = ''; for await (const chunk of req) value += chunk; return value ? JSON.parse(value) : {}; };
  if (req.method === 'OPTIONS') { res.end(); return; }
  if (assets.has(url.pathname)) { const asset = assets.get(url.pathname); res.setHeader('Content-Type', asset.mime); res.end(asset.bytes); return; }
  if (url.pathname === '/assets' && req.method === 'POST') {
    const chunks = []; for await (const chunk of req) chunks.push(chunk); const value = Buffer.concat(chunks), start = value.indexOf(Buffer.from('\r\n\r\n')) + 4;
    const boundary = /boundary=(.+)/.exec(req.headers['content-type'])[1], end = value.lastIndexOf(Buffer.from('\r\n--' + boundary));
    const header = value.subarray(0, start).toString(), mime = /Content-Type: ([^\r\n]+)/i.exec(header)?.[1] || 'application/octet-stream';
    const ext = /filename="([^"]+)"/.exec(header)?.[1].split('.').pop() || 'png'; const key = '/fixture-assets/' + (++sequence) + '.' + ext;
    assets.set(key, { mime, bytes: value.subarray(start, end) }); json({ asset: { id: String(sequence), url: 'http://127.0.0.1:' + server.address().port + key } }); return;
  }
  if (url.pathname === '/library') {
    if (req.method === 'POST') { const value = await body(), item = { ...value, id: 'kit-' + (++sequence) }; kits.push(item); json({ item }); }
    else json({ items: kits }); return;
  }
  const match = url.pathname.match(/^\/files\/([^/]+)(?:\/versions(?:\/([^/]+))?)?$/);
  if (match) {
    const file = files.get(match[1]); if (!file) { res.statusCode = 404; json({ error: 'Missing fixture' }); return; }
    if (url.pathname.includes('/versions')) {
      const list = versions.get(file.id) || [];
      if (req.method === 'POST') { const input = await body(), version = { id: 'version-' + (++sequence), file_id: file.id, label: input.label, data: copy(file.data), created_at: new Date().toISOString() }; list.push(version); versions.set(file.id, list); json({ version }); }
      else if (match[2]) json({ version: list.find(version => version.id === match[2]) });
      else json({ versions: list.map(({ data, ...metadata }) => metadata) }); return;
    }
    if (req.method === 'PUT') {
      const input = await body();
      if (forceConflict) { forceConflict = false; file.revision++; res.statusCode = 409; json({ error: 'Revision conflict', revision: file.revision }); return; }
      if (input.revision !== file.revision) { res.statusCode = 409; json({ error: 'Revision conflict', revision: file.revision }); return; }
      Object.assign(file, input); file.revision++;
    }
    json({ file: { ...file, updated_at: new Date().toISOString() }, revision: file.revision }); return;
  }
  if (url.pathname === '/files' && req.method === 'POST') { const file = { ...await body(), id: 'copy-' + (++sequence), revision: 1 }; files.set(file.id, file); json({ file }); return; }
  const filename = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (filename.startsWith(root + path.sep) && fs.existsSync(filename) && fs.statSync(filename).isFile()) { res.setHeader('Content-Type', ({ '.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml' })[path.extname(filename)] || 'application/octet-stream'); res.end(fs.readFileSync(filename)); return; }
  json({ user: { id: 'test-user', name: 'Feature Test', plan: 'pro' }, assets: [], files: [] });
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined), args: ['--no-sandbox'] });
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.addInitScript(() => { try { localStorage.setItem('more_api_token', 'isolated-workbench-test'); } catch (_) {} });
    await context.route('**/*', async route => { const url = new URL(route.request().url()); if (url.hostname === 'localhost' && url.port === '3001') await route.continue({ url: origin + url.pathname + url.search }); else if (url.origin === origin || ['data:','blob:'].includes(url.protocol)) await route.continue(); else await route.abort(); });
    const page = await context.newPage(); page.setDefaultTimeout(15000); const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + '/studio.html#file=project'); await page.locator('#page-stage .block[data-id="a"]').waitFor();
    const waitSaved = () => page.waitForFunction(() => document.getElementById('save-status').textContent === 'Saved');
    const selectLayer = async (id, additive) => { await page.locator('[data-tab="layers"]').click(); await page.locator('#layer-list [data-id="' + id + '"] .layer-label').click(additive ? { modifiers:['Control'] } : {}); };
    const x = id => page.locator('#page-stage [data-id="' + id + '"]').evaluate(node => parseFloat(node.style.left));
    await selectLayer('a'); await selectLayer('b', true); await selectLayer('c', true);
    await page.locator('#studio-align-reference').selectOption('page'); await page.locator('[data-studio-align="left"]').click();
    assert.equal(await x('a'), 0); assert.equal(await x('c'), 0); await page.locator('#btn-undo').click();
    await page.locator('[data-distribute="x"]').click(); assert.equal(await x('b'), 190); await page.locator('#btn-undo').click();
    console.log('Workbench: page alignment and equal spacing are undoable');
    await selectLayer('a'); await page.locator('[data-tab="text"]').click();
    await page.locator('#studio-text-styles [data-style-index="0"]').click();
    await page.locator('#page-stage .studio-overflow-warning').first().waitFor(); await page.locator('#btn-undo').click();
    const fontFile = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
    assert.ok(fs.existsSync(fontFile), 'the test requires an installed sample font');
    await page.locator('#studio-font-file').setInputFiles(fontFile);
    await page.waitForFunction(() => [...document.querySelectorAll('#tool-font option')].some(option => option.text.includes('DejaVuSans')));
    await waitSaved(); assert.ok(files.get('project').data.customFonts[0].dataUrl.includes('/fixture-assets/'));
    console.log('Workbench: text styles, overflow warnings and a real uploaded font work');
    await page.locator('[data-tab="elements"]').click(); await page.locator('#studio-add-menu').click();
    await page.locator('#studio-menu-rows').fill('Tea | Freshly brewed | R20\nCoffee | House blend | R35\nCake | Baked daily | R40\nLunch | Seasonal special | R80');
    await page.locator('#studio-update-menu').click();
    assert.equal(await page.locator('#page-stage .studio-menu-rows>div').count(), 4);
    await waitSaved(); assert.equal(files.get('project').data.pages[0].blocks.find(block => block.menuTable).tableData[1][2], 'R35');
    console.log('Workbench: menu rows edit and grow without manual price alignment');
    const source = await page.evaluate(() => { const canvas=document.createElement('canvas');canvas.width=200;canvas.height=100;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,200,100);ctx.fillStyle='#d93f36';ctx.fillRect(60,20,80,60);return canvas.toDataURL(); });
    await page.locator('[data-tab="uploads"]').click();
    await page.locator('#image-upload').setInputFiles({ name:'photo.png',mimeType:'image/png',buffer:Buffer.from(source.split(',')[1],'base64') });
    await page.locator('#studio-reposition').waitFor(); await page.locator('#studio-reposition').click();
    const cropDialog = page.getByRole('dialog', { name:'Reposition photo' });
    await cropDialog.locator('[data-crop-zoom]').fill('2'); await cropDialog.locator('[data-crop-zoom]').dispatchEvent('input'); await cropDialog.locator('[data-crop-apply]').click();
    await page.locator('#studio-photo-mask').selectOption('circle'); await waitSaved();
    const photo = files.get('project').data.pages[0].blocks.find(block => block.type === 'image'); assert.ok(photo.crop.w < 1); assert.equal(photo.imageMask,'circle');
    const unchangedSource = photo.src; await page.locator('#studio-remove-background').click();
    await page.waitForFunction(src => document.querySelector('#page-stage .block.selected img')?.getAttribute('src') !== src, unchangedSource);
    await waitSaved(); assert.notEqual(files.get('project').data.pages[0].blocks.find(block => block.type === 'image').src, unchangedSource);
    console.log('Workbench: photo crop, zoom, masks and background removal work');
    await page.locator('[data-tab="resize"]').click(); await page.locator('#resize-width').fill('900'); await page.locator('#resize-height').fill('1600'); await page.locator('#studio-adapt-mode').selectOption('reflow'); await page.locator('#studio-adapt-copy').click(); await waitSaved();
    assert.equal(files.get('project').data.pages.length,2); assert.equal(files.get('project').data.pages[1].height,1600);
    console.log('Workbench: adapted format creates a copy and preserves the original');
    await page.locator('[data-tab="brand"]').click(); await page.locator('#brand-name').fill('Across Projects'); await page.locator('#brand-name').dispatchEvent('change');
    await page.locator('#studio-brand-contact').fill('Call 555 0123'); await page.locator('#studio-brand-contact').dispatchEvent('change');
    await page.locator('#studio-logo-file').setInputFiles({name:'logo.png',mimeType:'image/png',buffer:Buffer.from(source.split(',')[1],'base64')});
    await page.locator('#studio-brand-logo-preview').waitFor(); await page.locator('#studio-save-kit').click(); await page.waitForFunction(() => document.getElementById('studio-brand-kits').options.length>1); assert.equal(kits.length,1);
    await page.locator('[data-tab="history"]').click(); await page.locator('#studio-version-name').fill('Ready for review'); await page.locator('#studio-save-version').click(); await page.locator('#studio-versions-list [data-version]').first().waitFor();
    assert.ok(versions.get('project').some(version=>version.label==='Ready for review'));
    await page.locator('#studio-versions-list [data-version]').first().click(); const restoreDialog=page.getByRole('dialog',{name:'Restore version'}); await restoreDialog.locator('[data-restore-version]').click(); await restoreDialog.waitFor({state:'detached'}); await waitSaved();
    assert.ok(versions.get('project').some(version=>version.label.startsWith('Before restoring')));
    console.log('Workbench: named versions restore with a safety snapshot');
    await page.locator('#btn-new').click(); await page.locator('#new-design-name').fill('Second project'); await page.locator('#btn-create').click(); await page.locator('#new-design-dialog').waitFor({state:'hidden'}); await waitSaved();
    await page.locator('[data-tab="brand"]').click(); await page.locator('#studio-brand-kits').selectOption(kits[0].id); await waitSaved();
    const newId=new URLSearchParams(page.url().split('#')[1]).get('file'); assert.equal(files.get(newId).data.brand.contact,'Call 555 0123'); assert.ok(files.get(newId).data.brand.logo); assert.ok(files.get(newId).data.customFonts.length);
    await page.locator('#studio-place-logo').click(); await page.locator('#studio-place-contact').click(); await waitSaved();
    console.log('Workbench: logo, contact details and fonts travel through an account brand kit');
    await page.locator('#btn-export').click(); await page.locator('.studio-export-options summary').click(); await page.locator('#studio-export-scope').selectOption('selected'); await page.locator('#studio-export-scale').selectOption('2'); await page.locator('#studio-export-transparent').check(); assert.equal(await page.locator('#studio-export-page-list input:checked').count(),1); await page.keyboard.press('Escape');
    forceConflict=true; await page.locator('#doc-title').fill('Conflict draft'); await page.locator('#doc-title').dispatchEvent('change'); await page.locator('[data-studio-conflict]').waitFor();
    const originalName=files.get(newId).name; await page.locator('[data-conflict-copy]').click(); await page.locator('[data-studio-conflict]').waitFor({state:'detached'}); assert.notEqual(new URLSearchParams(page.url().split('#')[1]).get('file'),newId); assert.equal(files.get(newId).name,originalName);
    console.log('Workbench: conflict recovery saves a copy without overwriting the newer file');
    await context.setOffline(true); await page.locator('#doc-title').fill('Offline edit'); await page.locator('#doc-title').dispatchEvent('change'); assert.ok((await page.locator('#save-status').textContent()).includes('Offline'));
    const recoveryId=new URLSearchParams(page.url().split('#')[1]).get('file'); assert.equal(await page.evaluate(id=>JSON.parse(localStorage.getItem('studio-draft:'+id)).name,recoveryId),'Offline edit');
    await context.setOffline(false); await waitSaved(); assert.equal(files.get(recoveryId).name,'Offline edit');
    console.log('Workbench: offline drafts survive locally and save after reconnect');
    assert.deepEqual(errors,[]);
    if(process.env.STUDIO_WORKBENCH_SCREENSHOT)await page.screenshot({path:process.env.STUDIO_WORKBENCH_SCREENSHOT});
  } finally { if(browser)await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve)); }
})().catch(error=>{console.error(error);process.exitCode=1;});
