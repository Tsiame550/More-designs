'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

(/** Initialize the test writer offline module in its private scope. */ async () => {
  const root = path.resolve(__dirname, '..');
  const server = http.createServer(/** Complete http.createServer; run URL and path.resolve. Accesses filesystem data. */ (request, response) => {
    const url = new URL(request.url, 'http://localhost'), file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404).end(); return; }
    const mime = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' }[path.extname(file)] || 'application/octet-stream';
    response.writeHead(200, { 'Content-Type': mime }); fs.createReadStream(file).pipe(response);
  });
  await new Promise(/** Connect completion and rejection for the test writer offline promise. */ resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  try {
    const context = await browser.newContext();
    await context.route('https://**/*', /** Complete context.route; compute abort. */ route => route.abort());
    const page = await context.newPage(), base = 'http://127.0.0.1:' + server.address().port;
    await page.goto(base + '/writer.html#project=new');
    await page.locator('[data-project-select]').first().waitFor();
    await page.locator('[data-block][contenteditable=true]').first().fill('This manuscript survives an offline reload.');
    await page.waitForFunction(/** Complete page.waitForFunction; compute some. */ async () => (await WriterProject.all('projects'))[0].nodes.some(/** Check n.words against 6. */ n => n.words === 6));
    await page.waitForFunction(/** Complete page.waitForFunction; exclude. */ () => !!navigator.serviceWorker.controller);
    const cached = await page.evaluate(/** Complete page.evaluate; transform the collection into result values. */ async () => (await (await caches.open('more-book-shell-v6')).keys()).map(/** Select r.url. */ r => r.url));
    assert.ok(cached.some(/** Compute ends with. */ url => url.endsWith('/writer.html')));
    assert.ok(cached.every(/** Exclude test. */ url => !/\/files\/|\/auth\/|token=/.test(url)), 'private API requests are never cached');
    await context.setOffline(true);
    await page.reload();
    await page.locator('[data-project-select]').first().waitFor();
    await page.waitForFunction(/** Complete page.waitForFunction; check membership in document.query selector.text content. */ () => document.querySelector('[data-writer-pages]').textContent.includes('offline reload'));
    console.log('Offline: installed application shell reloads without network and restores the local scene; no API data cached');
  } finally { await browser.close(); await new Promise(/** Connect completion and rejection for the test writer offline promise. */ resolve => server.close(resolve)); }
})().catch(/** Handle a rejected test writer offline operation. */ error => { console.error(error); process.exitCode = 1; });
