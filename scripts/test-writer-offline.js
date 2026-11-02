'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

(async () => {
  const root = path.resolve(__dirname, '..');
  const server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost'), file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404).end(); return; }
    const mime = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' }[path.extname(file)] || 'application/octet-stream';
    response.writeHead(200, { 'Content-Type': mime }); fs.createReadStream(file).pipe(response);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  try {
    const context = await browser.newContext();
    await context.route('https://**/*', route => route.abort());
    const page = await context.newPage(), base = 'http://127.0.0.1:' + server.address().port;
    await page.goto(base + '/writer.html#project=new');
    await page.locator('[data-project-select]').first().waitFor();
    await page.locator('[data-block][contenteditable=true]').first().fill('This manuscript survives an offline reload.');
    await page.waitForFunction(async () => (await WriterProject.all('projects'))[0].nodes.some(n => n.words === 6));
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    const cached = await page.evaluate(async () => (await (await caches.open('more-book-shell-v6')).keys()).map(r => r.url));
    assert.ok(cached.some(url => url.endsWith('/writer.html')));
    assert.ok(cached.every(url => !/\/files\/|\/auth\/|token=/.test(url)), 'private API requests are never cached');
    await context.setOffline(true);
    await page.reload();
    await page.locator('[data-project-select]').first().waitFor();
    await page.waitForFunction(() => document.querySelector('[data-writer-pages]').textContent.includes('offline reload'));
    console.log('Offline: installed application shell reloads without network and restores the local scene; no API data cached');
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
