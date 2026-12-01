'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const origin = 'https://more.test';
const root = path.resolve(__dirname, '..');

function serveFixture(route, url) {
  const filename = path.join(root, url.pathname);
  if (filename.startsWith(root + path.sep) && fs.statSync(filename, { throwIfNoEntry: false })?.isFile()) {
    return route.fulfill({ path: filename });
  }
  return route.fulfill({ json: { user: { id: 'fixture' }, files: [], assets: [], responses: [] } });
}

async function check(browser, tool) {
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  const id = 'fixture';
  const file = { id, name: 'Original', revision: 1, data: { product: tool } };
  const saves = [];
  let releaseFirst;
  const firstPending = new Promise(resolve => { releaseFirst = resolve; });
  let reject = false;
  await page.addInitScript(() => localStorage.setItem('more_api_token', 'fixture'));
  await page.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/files/' + id) {
      if (request.method() === 'PUT') {
        const payload = request.postDataJSON();
        saves.push(payload);
        if (saves.length === 1) await firstPending;
        if (reject) return route.fulfill({ status: 503, json: { error: 'Cloud unavailable' } });
        if (payload.revision !== file.revision) return route.fulfill({ status: 409, json: { error: 'Revision conflict' } });
        Object.assign(file, { name: payload.name, data: payload.data, revision: file.revision + 1 });
      }
      return route.fulfill({ json: { file, revision: file.revision } });
    }
    return serveFixture(route, url);
  });
  try {
    const title = page.locator('#doc-title');
    const status = page.locator('#save-status');
    const waitForStatus = message => status.filter({ hasText: message }).waitFor();
    await page.goto(origin + '/' + tool + '.html#file=' + id);
    await page.waitForFunction(() => document.getElementById('doc-title').value === 'Original');
    const first = page.waitForRequest(request => request.method() === 'PUT');
    await title.fill('Earlier edit');
    await first;
    await title.fill('Newest edit');
    // Stay inside the first request for longer than the editor's save debounce.
    await new Promise(resolve => setTimeout(resolve, 1100));
    assert.equal(saves.length, 1);
    releaseFirst();
    await waitForStatus('Saved');
    assert.equal(file.name, 'Newest edit');
    assert.deepEqual(saves.map(save => save.revision), [1, 2]);

    reject = true;
    await title.fill('Offline draft');
    await waitForStatus('draft kept in this tab');
    await page.reload();
    await page.waitForFunction(() => document.getElementById('doc-title').value === 'Offline draft');
    await waitForStatus('draft kept in this tab');
    assert.equal(file.name, 'Newest edit');
    reject = false;
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await waitForStatus('Saved');
    assert.equal(file.name, 'Offline draft');

    file.revision++;
    file.name = 'Another tab’s edit';
    await title.fill('Local conflict');
    await waitForStatus('Cloud file changed');
    await page.reload();
    await waitForStatus('showing your unsaved draft');
    assert.equal(await title.inputValue(), 'Local conflict');
    assert.equal(file.name, 'Another tab’s edit');
  } finally {
    releaseFirst();
    await page.close();
  }
}

async function checkStudio(browser) {
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  await page.addInitScript(() => {
    localStorage.setItem('more_api_token', 'fixture');
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'studio-draft:fixture') throw new DOMException('Storage full', 'QuotaExceededError');
      return setItem.call(this, key, value);
    };
  });
  const file = {
    id: 'fixture', name: 'Design checks', revision: 1, kind: 'studio',
    data: { product: 'studio', pages: [{ id: 'page', width: 600, height: 400, blocks: [
      { id: 'headline', type: 'headline', text: 'Original title', x: 20, y: 20, width: 200, height: 60 },
      { id: 'photo', type: 'image', src: origin + '/missing.png', sourceWidth: 600, sourceHeight: 400,
        x: 30, y: 100, width: 120, height: 80 },
    ] }] },
  };
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/files/fixture') return route.fulfill({ json: { file } });
    if (url.pathname === '/missing.png') return route.fulfill({ status: 404, body: '' });
    return serveFixture(route, url);
  });
  try {
    await page.goto(origin + '/studio.html#file=fixture');
    const heading = page.locator('#page-stage [data-id="headline"]');
    await heading.waitFor();
    await page.locator('#studio-checks').click();
    await page.getByText('An image could not be loaded.', { exact: false }).waitFor();
    await page.keyboard.press('Escape');

    await heading.click();
    const field = page.locator('#prop-text');
    await field.focus();
    // Simulate an inspector value that is still active when navigation starts.
    const prompted = await field.evaluate(input => {
      input.value = 'Unsaved first edit';
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    });
    assert.equal(prompted, true, 'unload prompts if the first edit cannot fit in recovery storage');
    await page.getByText('Recovery storage full.', { exact: false }).waitFor();
  } finally {
    await page.close();
  }
}

(async () => {
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
    (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
  try {
    await check(browser, 'formbuilder');
    await check(browser, 'photolab');
    await checkStudio(browser);
    console.log('Studio: stale image metadata and storage-quota unload protection passed');
    console.log('Hosted document autosave: ordered writes, failed-save recovery, and revision conflicts passed for FormBuilder and PhotoLab');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
