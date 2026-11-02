'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
require('../js/megstudio-data');
const data = globalThis.MegstudioData;
const root = path.resolve(__dirname, '..');
const files = new Map();
const assets = new Map();
let counter = 0;
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') { res.end(); return; }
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
      res.end(fs.readFileSync(filename, 'utf8').replace('<!-- MORE_EDITOR_SCRIPTS -->', scripts.map(s => '<script src="/' + s + '"></script>').join('\n')));
    } else res.end(fs.readFileSync(filename));
    return;
  }
  json({ ok: true, user: { id: 'test-user', name: 'Test', plan: 'pro' }, authDisabled: false, files: [], assets: [], kits: [], notifications: [], templates: [] });
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port, origin = 'http://127.0.0.1:' + port;
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  let browser;
  try {
    browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.addInitScript(() => { try { localStorage.setItem('more_api_token', 'isolated-test'); } catch (_) {} });
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'localhost' && url.port === '3001') await route.continue({ url: origin + url.pathname + url.search });
      else if (url.origin === origin || ['data:', 'blob:'].includes(url.protocol)) await route.continue();
      else await route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(origin + '/status.html', { waitUntil: 'domcontentloaded' });
    const src = await page.evaluate(() => {
      const canvas = document.createElement('canvas'); canvas.width = 120; canvas.height = 80;
      const ctx = canvas.getContext('2d'); ctx.fillStyle = 'rgb(100,60,30)'; ctx.fillRect(0, 0, 120, 80);
      return canvas.toDataURL('image/png');
    });
    const doc = data.createDocument('feature'); doc.onboardingComplete = true;
    doc.pages = [data.createPage('Cover')]; doc.pages[0].masterId = null;
    doc.pages[0].blocks = [data.createBlock('image', { id: 'photo', src, x: 80, y: 100, width: 400, height: 267 })];
    files.set('magazine', { id: 'magazine', kind: 'megstudio', name: 'Test magazine', data: doc, revision: 1 });
    await page.goto(origin + '/megstudio.html#file=magazine', { waitUntil: 'domcontentloaded' });
    await page.locator('#page-stage .block[data-id="photo"]').click();
    await page.locator('#prop-img-photolab').click();
    await page.locator('dialog.pl-embedded').waitFor();
    assert.ok(page.url().includes('megstudio.html'), 'host stays on the layout');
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
    const pixels = await frame.locator('.pls-stage canvas').evaluate(canvas => {
      const ctx = canvas.getContext('2d'); return { inside: [...ctx.getImageData(25, 25, 1, 1).data], outside: [...ctx.getImageData(100, 70, 1, 1).data] };
    });
    assert.deepEqual(pixels.inside, [200, 120, 60, 255]);
    assert.deepEqual(pixels.outside, [100, 60, 30, 255], 'outside pixels remain exact');
    assert.deepEqual(await frame.locator('.pls-stage canvas').evaluate(canvas => [...canvas.getContext('2d').getImageData(100, 20, 1, 1).data]), [100, 60, 30, 255], 'subtract removes the added lasso region');
    if (process.env.PHOTOLAB_SCREENSHOT) await page.screenshot({ path: process.env.PHOTOLAB_SCREENSHOT });
    assert.equal(await frame.locator('.pls-ants').evaluate(node => getComputedStyle(node).animationName), 'pls-march');
    await frame.locator('[data-action="adjust"]').click();
    await frame.locator('[data-action="undo"]').click();
    assert.deepEqual(await frame.locator('.pls-stage canvas').evaluate(canvas => [...canvas.getContext('2d').getImageData(25, 25, 1, 1).data]), [100, 60, 30, 255]);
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
    console.log('Megstudio embedded PhotoLab: cancel, rectangle selection, marching ants, local pixels, apply, host undo/redo passed');

    // Webworks uses the real editor state and context-menu integration.
    await page.goto(origin + '/app.html', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof State !== 'undefined' && typeof Canvas !== 'undefined');
    const imageId = await page.evaluate(src => {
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
    assert.equal(await page.evaluate(id => State.getElement(id).src, imageId), src);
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
    const webEdited = await page.evaluate(id => State.getElement(id).src, imageId);
    assert.notEqual(webEdited, src);
    await page.evaluate(() => { State.undo(); Canvas.renderAll(); });
    assert.equal(await page.evaluate(id => State.getElement(id).src, imageId), src, 'Webworks undo restores the original photo');
    console.log('Webworks embedded PhotoLab: in-place context-menu, cancel, selected-area edits, apply and host undo passed');
  } finally {
    if (browser) await browser.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
