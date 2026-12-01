'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
require('../js/studio-data');
const data = globalThis.StudioData;
const root = path.resolve(__dirname, '..');
const files = new Map();
const assets = new Map();
let counter = 0;
const server = http.createServer(/** Complete http.createServer; run URL and res.setHeader. Accesses filesystem data and writes the HTTP response. */ async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') { res.end(); return; }
  /** Compute json. Writes the HTTP response. */
  function json(value) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(value)); }
  if (url.pathname.startsWith('/test-assets/')) {
    res.setHeader('Content-Type', 'image/png'); res.end(assets.get(url.pathname)); return;
  }
  if (url.pathname === '/files' && req.method === 'POST') {
    let body = ''; for await (const part of req) body += part;
    const payload = JSON.parse(body);
    const file = { ...payload, id: 'photo-' + (++counter), revision: 1 };
    files.set(file.id, file); json({ file }); return;
  }
  if (url.pathname.startsWith('/files/')) {
    const id = url.pathname.slice(7);
    const file = files.get(id);
    if (!file) { res.statusCode = 404; json({ error: 'No fixture' }); return; }
    if (req.method === 'PUT') {
      let body = ''; for await (const part of req) body += part;
      Object.assign(file, JSON.parse(body)); file.revision++;
      file.updated_at = new Date().toISOString().replace('T', ' ').replace('Z', '');
    }
    json({ file, revision: file.revision }); return;
  }
  if(url.pathname==='/studio/templates'||url.pathname.startsWith('/studio/templates/')){const catalog=require('../js/studio-catalog');const rows=catalog.TEMPLATES.filter(/** Exclude t.id against blank. */ t=>t.id!=='blank').map(/** Build a result with id, slug, name, category, description, format. */ t=>({id:t.id,slug:t.id,name:t.label,category:t.category,description:t.desc,format:t.format,published:true,marketing_purpose:t.id==='product-campaign'?'product':t.id==='event-campaign'?'event':'social',document:catalog.create(t.id),images:{},text:{}}));if(url.pathname==='/studio/templates')json({templates:rows.map(/** Reuse item. */ ({document,...item})=>item)});else{const t=rows.find(/** Match t.id to decode uri component. */ t=>t.id===decodeURIComponent(url.pathname.split('/').pop()));if(!t){res.statusCode=404;json({error:'Template not published'});}else json({template:t});}return;}
  if (url.pathname === '/assets' && req.method === 'POST') {
    const chunks = []; for await (const part of req) chunks.push(part);
    const body = Buffer.concat(chunks);
    const boundary = /boundary=(.+)/.exec(req.headers['content-type'])[1];
    const start = body.indexOf(Buffer.from('\r\n\r\n')) + 4;
    const end = body.lastIndexOf(Buffer.from('\r\n--' + boundary));
    const assetPath = '/test-assets/' + (++counter) + '.png';
    assets.set(assetPath, body.subarray(start, end));
    json({ asset: { id: String(counter), url: 'http://127.0.0.1:' + server.address().port + assetPath } }); return;
  }
  const filename = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (filename.startsWith(root + path.sep) && fs.existsSync(filename) && fs.statSync(filename).isFile()) {
    res.setHeader('Content-Type', ({ '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' })[path.extname(filename)] || 'application/octet-stream');
    if (url.pathname === '/app.html') {
      const scripts = require('./editor-scripts');
      res.end(fs.readFileSync(filename, 'utf8').replace('<!-- MORE_EDITOR_SCRIPTS -->', scripts.map(/** Complete scripts.map. */ s => '<script src="/' + s + '"></script>').join('\n')));
    } else res.end(fs.readFileSync(filename));
    return;
  }
  json({ ok: true, user: { id: 'test-user', name: 'Test', plan: 'pro' }, authDisabled: false, files: [], assets: [], kits: [], notifications: [], templates: [] });
});

(/** Initialize the test photolab embedded browser module in its private scope. Accesses filesystem data. */ async () => {
  await new Promise(/** Connect completion and rejection for the test photolab embedded browser promise. */ resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port, origin = 'http://127.0.0.1:' + port;
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  let browser;
  try {
    browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.addInitScript(/** Complete context.addInitScript; run localStorage.setItem. Updates browser storage. */ () => { try { localStorage.setItem('more_api_token', 'isolated-test'); } catch (_) {} });
    await context.route('**/*', /** Complete context.route; run URL and route.request.url. Performs a network request. */ async route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'localhost' && url.port === '3001') await route.continue({ url: origin + url.pathname + url.search });
      else if (url.origin === origin || ['data:', 'blob:'].includes(url.protocol)) await route.continue();
      else await route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = []; page.on('pageerror', /** Handle pageerror for page. */ e => errors.push(e.message));
    await page.goto(origin + '/status.html', { waitUntil: 'domcontentloaded' });
    const src = await page.evaluate(/** Complete page.evaluate; convert to data url. */ () => {
      const canvas = document.createElement('canvas'); canvas.width = 120; canvas.height = 80;
      const ctx = canvas.getContext('2d'); ctx.fillStyle = 'rgb(100,60,30)'; ctx.fillRect(0, 0, 120, 80);
      return canvas.toDataURL('image/png');
    });
    const doc = data.createDocument('feature'); doc.onboardingComplete = true;
    doc.pages = [data.createPage('Cover')]; doc.pages[0].masterId = null;
    doc.pages[0].blocks = [data.createBlock('image', { id: 'photo', src, x: 80, y: 100, width: 400, height: 267 })];
    files.set('magazine', { id: 'magazine', kind: 'studio', name: 'Test magazine', data: doc, revision: 1 });
    await page.goto(origin + '/studio.html#file=magazine', { waitUntil: 'domcontentloaded' });
    await page.locator('#page-stage .block[data-id="photo"]').click();
    assert.equal(await page.locator('#properties-title').textContent(), 'Photo properties');
    assert.equal(await page.locator('#tool-font').count(), 0, 'text tools stay hidden for photos');
    await page.locator('#prop-img-photolab').click();
    await page.locator('dialog.pl-embedded').waitFor();
    assert.ok(page.url().includes('studio.html'), 'host stays on the layout');
    let frame = page.frameLocator('.pl-embedded iframe');
    await frame.locator('#btn-select-area').waitFor();
    // Cancel the embedded workspace: the parent document must be untouched.
    await page.locator('[data-pl-close]').click();
    assert.equal(await page.locator('#page-stage .block[data-id="photo"] img').getAttribute('src'), src);
    await page.locator('#prop-img-photolab').click();
    frame = page.frameLocator('.pl-embedded iframe');
    await frame.locator('#btn-select-area').click();
    await frame.locator('.pls-dialog').waitFor();
    const stage = frame.locator('.pls-stage');
    const bounds = await stage.boundingBox();
    await page.mouse.move(bounds.x + 10, bounds.y + 10);
    await page.mouse.down(); await page.mouse.move(bounds.x + 60, bounds.y + 60, { steps: 5 }); await page.mouse.up();
    assert.ok((await frame.locator('.pls-ants').getAttribute('d')).length > 0, 'selection has a marching-ants outline');
    await frame.locator('[data-tool="lasso"]').click();
    await frame.locator('[data-mode]').selectOption('add');
    await page.mouse.move(bounds.x + 80, bounds.y + 10); await page.mouse.down();
    await page.mouse.move(bounds.x + 110, bounds.y + 10); await page.mouse.move(bounds.x + 110, bounds.y + 40); await page.mouse.move(bounds.x + 80, bounds.y + 10); await page.mouse.up();
    await frame.locator('[data-tool="rectangle"]').click();
    await frame.locator('[data-mode]').selectOption('subtract');
    await page.mouse.move(bounds.x + 90, bounds.y + 10); await page.mouse.down();
    await page.mouse.move(bounds.x + 112, bounds.y + 42, { steps: 4 }); await page.mouse.up();

    await frame.locator('[data-exposure]').fill('50');
    await frame.locator('[data-exposure]').dispatchEvent('input');
    const pixels = await frame.locator('.pls-stage canvas').evaluate(/** Complete frame.locator.evaluate; build a result with inside, outside. */ canvas => {
      const ctx = canvas.getContext('2d'); return { inside: [...ctx.getImageData(25, 25, 1, 1).data], outside: [...ctx.getImageData(100, 70, 1, 1).data] };
    });
    assert.deepEqual(pixels.inside, [200, 120, 60, 255]);
    assert.deepEqual(pixels.outside, [100, 60, 30, 255], 'outside pixels remain exact');
    assert.deepEqual(await frame.locator('.pls-stage canvas').evaluate(/** Complete frame.locator.evaluate; build a result tuple. */ canvas => [...canvas.getContext('2d').getImageData(100, 20, 1, 1).data]), [100, 60, 30, 255], 'subtract removes the added lasso region');
    if (process.env.PHOTOLAB_SCREENSHOT) await page.screenshot({ path: process.env.PHOTOLAB_SCREENSHOT });
    assert.equal(await frame.locator('.pls-ants').evaluate(/** Complete frame.locator.evaluate; select get computed style.animation name. */ node => getComputedStyle(node).animationName), 'pls-march');
    await frame.locator('[data-action="adjust"]').click();
    await frame.locator('[data-action="undo"]').click();
    assert.deepEqual(await frame.locator('.pls-stage canvas').evaluate(/** Complete frame.locator.evaluate; build a result tuple. */ canvas => [...canvas.getContext('2d').getImageData(25, 25, 1, 1).data]), [100, 60, 30, 255]);
    await frame.locator('[data-action="redo"]').click();
    await frame.locator('[data-action="apply"]').click();
    await frame.locator('.pls-dialog').waitFor({ state: 'detached' });
    await frame.locator('#btn-return-writer').click();
    await page.locator('.pl-embedded').waitFor({ state: 'detached' });
    const edited = await page.locator('#page-stage .block[data-id="photo"] img').getAttribute('src');
    assert.ok(edited.includes('/test-assets/'));
    await page.locator('#btn-undo').click();
    assert.equal(await page.locator('#page-stage .block[data-id="photo"] img').getAttribute('src'), src, 'host undo restores original');
    await page.locator('#btn-redo').click();
    assert.equal(await page.locator('#page-stage .block[data-id="photo"] img').getAttribute('src'), edited);
    assert.deepEqual(errors, []);
    console.log('Studio embedded PhotoLab: cancel, rectangle selection, marching ants, local pixels, apply, host undo/redo passed');

    // Exercise the replacement product, including a different canvas format and a marketing template.
    await page.waitForFunction(/** Complete page.waitForFunction; check document.get element by id.text content against Saved. */ () => document.getElementById('save-status').textContent === 'Saved');
    await page.locator('#btn-new').click();
    await page.locator('[data-format="story"]').click();
    await page.locator('#new-design-name').fill('General design test');
    await page.locator('#btn-create').click();
    await page.locator('#new-design-dialog').waitFor({ state: 'hidden' });
    await page.waitForFunction(/** Complete page.waitForFunction; check membership in document.get element by id.text content. */ () => document.getElementById('canvas-label').textContent.includes('1080 × 1920'));
    await page.getByRole('button', { name: 'Choose a template' }).click();
    const preview = page.locator('#studio-template-preview');
    await page.locator('[data-template="menu"]').click();
    await preview.getByRole('button', { name: 'Close preview' }).click();
    assert.equal(await page.locator('#page-list button').count(), 1);
    assert.equal(await page.locator('#page-stage .block').count(), 0);
    await page.locator('[data-template="menu"]').click();
    await preview.getByRole('button', { name: 'Use template' }).click();
    assert.ok(await page.locator('#studio-blank-actions').isHidden());
    await page.waitForFunction(/** Complete page.waitForFunction; check membership in document.get element by id.text content. */ () => document.getElementById('canvas-label').textContent.includes('794 × 1123'));
    assert.ok(await page.locator('#page-stage .block').count() > 8, 'menu has editable item and price blocks');
    await page.waitForFunction(/** Complete page.waitForFunction; check document.get element by id.text content against Saved. */ () => document.getElementById('save-status').textContent === 'Saved');
    const designId = new URLSearchParams(page.url().split('#')[1]).get('file');
    assert.equal(files.get(designId).data.designType, 'Blank');
    assert.equal(files.get(designId).data.pages.length, 1);
    assert.equal(files.get(designId).data.pages[0].width, 794);
    assert.equal(files.get(designId).data.publicationMode, undefined);
    assert.ok(await page.locator('.studio-properties').isHidden(), 'inspector stays hidden without a selection');
    assert.ok(await page.locator('#selection-toolbar').isHidden());
    assert.equal(await page.locator('#btn-home').getAttribute('href'), 'dashboard.html');
    assert.ok((await page.locator('.studio-brand img').getAttribute('src')).includes('/img/more-logo.svg'), 'use the existing More logo');
    await page.locator('#btn-profile').click();
    assert.ok(await page.locator('#profile-menu').isVisible());
    assert.equal(await page.locator('#profile-menu a[href="profile.html"]').count(), 1);
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#profile-menu').isHidden());
    await page.locator('[data-category="Social"]').click();
    assert.equal(await page.locator('[data-template]').count(), 2);
    await page.locator('[data-category="All"]').click();
    await page.locator('#page-stage .block').filter({ hasText: 'The menu.' }).first().click();
    assert.equal(await page.locator('#properties-title').textContent(), 'Text properties');
    assert.ok(await page.locator('#tool-font').isVisible());
    assert.equal(await page.locator('#tool-fill').count(), 0, 'shape controls stay hidden for text');
    await page.locator('[data-style="bold"]').click();
    assert.equal(await page.locator('[data-style="bold"]').getAttribute('aria-pressed'), 'false');
    await page.locator('#btn-undo').click();
    assert.equal(await page.locator('[data-style="bold"]').getAttribute('aria-pressed'), 'true');
    await page.locator('[data-tab="brand"]').click();
    await page.locator('#brand-name').fill('Test brand');
    await page.locator('#brand-name').dispatchEvent('change');
    await page.locator('#brand-color').fill('#4f46a5');
    await page.locator('#brand-color').dispatchEvent('change');
    await page.locator('#brand-font').selectOption('Georgia, serif');
    await page.locator('#btn-brand-apply').click();
    assert.equal(await page.locator('#tool-color').inputValue(), '#4f46a5');
    assert.equal(await page.locator('#tool-font').inputValue(), 'Georgia, serif');
    await page.locator('#btn-undo').click();
    await page.locator('[data-tab="templates"]').click();
    assert.equal(await page.evaluate(/** Complete page.evaluate; select get computed style.background color. */ () => getComputedStyle(document.documentElement).backgroundColor), 'rgb(255, 255, 255)');
    assert.ok(await page.evaluate(/** Complete page.evaluate; check parse float against 12. */ () => parseFloat(getComputedStyle(document.body).fontSize) <= 12), 'compact interface typography');
    await page.waitForFunction(/** Complete page.waitForFunction; check document.get element by id.text content against Saved. */ () => document.getElementById('save-status').textContent === 'Saved');
    if (process.env.STUDIO_SELECTED_SCREENSHOT) await page.screenshot({ path: process.env.STUDIO_SELECTED_SCREENSHOT });
    await page.locator('#btn-close-properties').click();
    await page.locator('[data-tab="elements"]').click();
    await page.locator('[data-shape="ellipse"]').click();
    assert.equal(await page.locator('#properties-title').textContent(), 'Shape properties');
    assert.ok(await page.locator('#tool-fill').isVisible());
    assert.equal(await page.locator('#tool-font').count(), 0);
    await page.locator('#btn-undo').click();
    await page.locator('[data-tab="resize"]').click();
    await page.locator('#resize-width').fill('800');
    await page.locator('#resize-height').fill('1100');
    await page.locator('#btn-resize').click();
    assert.ok((await page.locator('#canvas-label').textContent()).includes('800 × 1100'));
    await page.locator('#btn-undo').click();
    await page.locator('#canvas-background').fill('#f5eddd');
    await page.locator('#canvas-background').dispatchEvent('change');
    assert.ok((await page.locator('#page-stage .page-bg').getAttribute('style')).includes('#f5eddd'));
    await page.locator('#btn-undo').click();
    await page.locator('[data-tab="templates"]').click();
    await page.locator('#btn-export').click();
    assert.ok(await page.locator('#download-menu').isVisible());
    assert.equal(await page.locator('#download-menu [data-export="png"]').count(), 1);
    assert.equal(await page.locator('#download-menu [data-export="pdf"]').count(), 1);
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#download-menu').isHidden());
    console.log('Studio reference UI: light More branding, Home/profile, template filters, contextual text/shape/photo controls, resizing, download menu and undo passed');
    if (process.env.STUDIO_SCREENSHOT) await page.screenshot({ path: process.env.STUDIO_SCREENSHOT });
    await page.locator('[data-tab="templates"]').click();
    await page.locator('[data-template="menu"]').click();
    await preview.getByRole('button', { name: 'Add as new page' }).click();
    await page.waitForFunction(() => document.getElementById('save-status').textContent === 'Saved');
    assert.equal(files.get(designId).data.pages.length, 2);
    assert.ok(files.get(designId).data.pages[0].blocks.length > 8);
    await page.locator('#btn-add-page').click();
    await page.locator('#studio-blank-text').click();
    assert.ok(await page.locator('#studio-blank-actions').isHidden());
    assert.equal(await page.locator('#page-stage .block.body').count(), 1);
    await page.locator('[data-tab="resize"]').click();
    await page.locator('[data-resize="flyer"]').click();
    await page.locator('#studio-print-guides').check();
    assert.ok(await page.locator('#page-stage .studio-print-guides').isVisible());
    assert.match(await page.locator('#studio-print-size').textContent(), /148 × 210 mm/);
    await page.locator('[data-resize="square"]').click();
    assert.equal(await page.locator('#page-stage .studio-print-guides').count(), 0);
    console.log('Studio marketing workflow: create story, apply menu template, editable prices, general metadata and autosave passed');

    // Webworks uses the real editor state and context-menu integration.
    await page.goto(origin + '/app.html', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(/** Complete page.waitForFunction. */ () => typeof State !== 'undefined' && typeof Canvas !== 'undefined');
    const imageId = await page.evaluate(/** Complete page.evaluate; select image.id. */ src => {
      const image = State.addElement({ type: 'image', src, label: 'Test photo', x: 100, y: 100, width: 240, height: 160 });
      Canvas.renderAll(); return image.id;
    }, src);
    await page.locator('[data-element-id="' + imageId + '"]').first().click({ button: 'right' });
    await page.locator('#context-menu [data-action="edit-photolab"]').click();
    try { await page.locator('.pl-embedded').waitFor(); }
    catch (error) {
      console.error('Webworks editor messages:', await page.locator('.toast, #toast, .toast-message').allTextContents());
      console.error('Webworks page errors:', errors);
      throw error;
    }
    assert.ok(page.url().includes('app.html'));
    await page.locator('[data-pl-close]').click();
    assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.src. */ id => State.getElement(id).src, imageId), src);
    await page.locator('[data-element-id="' + imageId + '"]').first().click({ button: 'right' });
    await page.locator('#context-menu [data-action="edit-photolab"]').click();
    const webFrame = page.frameLocator('.pl-embedded iframe');
    await webFrame.locator('#btn-select-area').click();
    await webFrame.locator('[data-action="all"]').click();
    await webFrame.locator('[data-exposure]').fill('25');
    await webFrame.locator('[data-exposure]').dispatchEvent('input');
    await webFrame.locator('[data-action="apply"]').click();
    await webFrame.locator('.pls-dialog').waitFor({ state: 'detached' });
    await webFrame.locator('#btn-return-writer').click();
    await page.locator('.pl-embedded').waitFor({ state: 'detached' });
    const webEdited = await page.evaluate(/** Complete page.evaluate; select state.get element.src. */ id => State.getElement(id).src, imageId);
    assert.notEqual(webEdited, src);
    await page.evaluate(/** Complete page.evaluate; run State.undo and Canvas.renderAll. */ () => { State.undo(); Canvas.renderAll(); });
    assert.equal(await page.evaluate(/** Complete page.evaluate; select state.get element.src. */ id => State.getElement(id).src, imageId), src, 'Webworks undo restores the original photo');
    console.log('Webworks embedded PhotoLab: in-place context-menu, cancel, selected-area edits, apply and host undo passed');
  } finally {
    if (browser) await browser.close();
    server.closeAllConnections();
    await new Promise(/** Connect completion and rejection for the test photolab embedded browser promise. */ resolve => server.close(resolve));
  }
})().catch(/** Handle a rejected test photolab embedded browser operation. */ error => { console.error(error); process.exitCode = 1; });
