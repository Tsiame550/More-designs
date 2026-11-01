'use strict';
const assert = require('assert');
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const model = require('../js/writer/model');
global.WriterModel = model;
const book = require('../js/writer/book');

(async () => {
  let record = { id: 'book-test', name: 'The Long Journey', data: book.starter('novel', 'The Long Journey') };
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.hostname !== 'localhost') return route.abort();
      if (url.pathname === '/files/book-test') {
        if (route.request().method() === 'PUT') record = { ...record, ...JSON.parse(route.request().postData()) };
        return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ file: record }) });
      }
      const file = path.join(__dirname, '..', url.pathname);
      return fs.existsSync(file) && fs.statSync(file).isFile()
        ? route.fulfill({ path: file })
        : route.fulfill({ contentType: 'application/json', body: '{}' });
    });
    await page.addInitScript(() => localStorage.setItem('more_api_token', 'test-token'));
    await page.goto('http://localhost:3001/writer.html#file=book-test');
    await page.locator('[data-book-focus]').first().waitFor();
    assert.strictEqual(await page.locator('[data-book-focus]').count(), 5);
    await page.evaluate(() => { MoreDialog.prompt = async () => 'The Second Chapter'; });
    await page.locator('[data-book-add="chapter"]').click();
    await page.getByRole('button', { name: /The Second Chapter/ }).first().waitFor();
    await page.locator('.book-settings summary').click();
    await page.locator('#book-author').fill('Taylor Reed');
    await page.locator('#book-author').press('Tab');
    await page.locator('#book-target').fill('80000');
    await page.locator('#book-target').press('Tab');
    await page.waitForResponse(response => response.request().method() === 'PUT' && response.url().endsWith('/files/book-test'));
    assert.strictEqual(record.data.meta.book.author, 'Taylor Reed');
    assert.strictEqual(record.data.meta.book.targetWords, 80000);
    assert.ok(record.data.content.filter(block => block.bookAuthor).every(block => block.text === 'Taylor Reed'));
    await page.locator('#book-cover').setInputFiles(path.join(__dirname, '../img/more-logo.png'));
    await page.waitForResponse(response => response.request().method() === 'PUT' && response.url().endsWith('/files/book-test'));
    assert.ok(record.data.content.some(block => block.type === 'figure' && block.bookCover));
    // The manuscript list must scroll without overlapping the settings panel.
    const overlap = await page.evaluate(() => {
      const structure = document.getElementById('book-structure').getBoundingClientRect();
      const settings = document.querySelector('.book-settings').getBoundingClientRect();
      return structure.bottom > settings.top + 1;
    });
    assert.strictEqual(overlap, false);
    await page.reload();
    await page.locator('[data-book-focus]').first().waitFor();
    assert.strictEqual(await page.getByRole('button', { name: /The Second Chapter/ }).first().count(), 1);
    assert.deepStrictEqual(errors, []);
    console.log('Writer book browser: chapter creation, metadata, cover upload, sidebar layout and reload passed');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
