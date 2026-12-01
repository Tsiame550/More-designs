'use strict';
const assert = require('assert');
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const model = require('../js/writer/model');
global.WriterModel = model;
const book = require('../js/writer/book');

(/** Initialize the test writer book browser module in its private scope. */ async () => {
  let openDoc = null;
  let record = { id: 'book-test', name: 'The Long Journey', data: book.starter('novel', 'The Long Journey') };
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
    const errors = [];
    page.on('pageerror', /** Handle pageerror for page. */ error => errors.push(error.message));
    await page.route('**/*', /** Complete page.route; compute fulfill or compute fulfill. Performs a network request and accesses filesystem data. */ route => {
      const url = new URL(route.request().url());
      if (url.hostname !== 'localhost') return route.abort();
      if (url.pathname === '/files/book-test') {
        if (route.request().method() === 'PUT') record = { ...record, ...JSON.parse(route.request().postData()) };
        return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ file: openDoc ? {...record,data:openDoc} : record }) });
      }
      const file = path.join(__dirname, '..', url.pathname);
      return fs.existsSync(file) && fs.statSync(file).isFile()
        ? route.fulfill({ path: file })
        : route.fulfill({ contentType: 'application/json', body: '{}' });
    });
    await page.addInitScript(/** Complete page.addInitScript; set item. Updates browser storage. */ () => localStorage.setItem('more_api_token', 'test-token'));
    await page.goto('http://localhost:3001/writer.html#file=book-test');
    await page.locator('[data-book-focus]').first().waitFor();
    assert.strictEqual(await page.locator('[data-book-focus]').count(), 5);
    await page.evaluate(/** Complete page.evaluate. */ () => { MoreDialog.prompt = /** Compute more dialog.prompt. */ async () => 'The Second Chapter'; });
    await page.locator('[data-book-add="chapter"]').click();
    await page.getByRole('button', { name: /The Second Chapter/ }).first().waitFor();
    await page.locator('.book-settings summary').click();
    await page.locator('#book-author').fill('Taylor Reed');
    await page.locator('#book-author').press('Tab');
    await page.locator('#book-target').fill('80000');
    await page.locator('#book-target').press('Tab');
    await page.waitForResponse(/** Complete page.waitForResponse; check response.request.method against PUT and compute ends with. Performs a network request. */ response => response.request().method() === 'PUT' && response.url().endsWith('/files/book-test'));
    assert.strictEqual(record.data.meta.book.author, 'Taylor Reed');
    assert.strictEqual(record.data.meta.book.targetWords, 80000);
    assert.ok(record.data.content.filter(/** Select block.book author. */ block => block.bookAuthor).every(/** Check block.text against Taylor Reed. */ block => block.text === 'Taylor Reed'));
    await page.locator('#book-cover').setInputFiles(path.join(__dirname, '../img/more-logo.png'));
    await page.waitForResponse(/** Complete page.waitForResponse; check response.request.method against PUT and compute ends with. Performs a network request. */ response => response.request().method() === 'PUT' && response.url().endsWith('/files/book-test'));
    assert.ok(record.data.content.some(/** Check block.type against figure and select block.book cover. */ block => block.type === 'figure' && block.bookCover));
    // The manuscript list must scroll without overlapping the settings panel.
    const overlap = await page.evaluate(/** Complete page.evaluate; run document.getElementById.getBoundingClientRect and document.getElementById. */ () => {
      const structure = document.getElementById('book-structure').getBoundingClientRect();
      const settings = document.querySelector('.book-settings').getBoundingClientRect();
      return structure.bottom > settings.top + 1;
    });
    assert.strictEqual(overlap, false);
    await page.reload();
    await page.locator('[data-book-focus]').first().waitFor();
    assert.strictEqual(await page.getByRole('button', { name: /The Second Chapter/ }).first().count(), 1);
    // A first-page chapter must not depend on another page already existing.
    for (const hasNext of [false, true]) {
      const blank = model.emptyParagraph();
      openDoc = model.ensureDoc({ product:'writer', schemaVersion:1, content: hasNext ? [blank, model.pageBreakBlock(), model.headingBlock(1, 'Existing chapter'), model.emptyParagraph()] : [blank] });
      await page.reload();
      const editable = page.locator('[data-block="' + blank.id + '"][contenteditable=true]');
      await editable.waitFor(); openDoc = null; await page.locator('#writer-mode').selectOption('book');await editable.click();
      await page.evaluate(/** Complete page.evaluate. */ () => { MoreDialog.prompt = /** Compute more dialog.prompt. */ async () => 'First-page chapter'; });
      await page.locator('[data-book-add="chapter"]').click();
      const heading = page.locator('[data-page="0"] [data-block][contenteditable=true]').filter({hasText:'First-page chapter'});
      await heading.waitFor();
      assert.strictEqual(await page.locator('[data-writer-pages] [data-page]').count(), hasNext ? 2 : 1);
      await page.keyboard.press('Control+z'); await heading.waitFor({state:'detached'});
      await page.locator('[data-block="' + blank.id + '"]').waitFor();
      await page.keyboard.press('Control+y'); await heading.waitFor();
      await page.waitForResponse(/** Complete page.waitForResponse; check r.request.method against PUT and compute ends with. Performs a network request. */ r => r.request().method() === 'PUT' && r.url().endsWith('/files/book-test'));
    }
    // Clicking first-page whitespace must never select a paragraph on page two.
    const first = model.emptyParagraph(); first.text = 'First-page prose';
    const second = model.emptyParagraph(); second.text = 'Second-page prose';
    openDoc = model.ensureDoc({product:'writer',schemaVersion:1,content:[first,model.pageBreakBlock(),second]});
    await page.reload(); await page.locator('[data-block="' + first.id + '"]').waitFor(); openDoc = null;
    await page.locator('[data-page="0"] .w-body').click({position:{x:15,y:100}});
    assert.strictEqual(await page.evaluate(/** Complete page.evaluate; read attribute. */ () => document.activeElement.closest('[data-page]')?.getAttribute('data-page')), '0');
    await page.locator('[data-cmd="h1"]').first().click();
    await page.locator('[data-page="0"] h1[data-block]').waitFor({state:'attached'});
    assert.strictEqual(await page.locator('[data-block="' + second.id + '"]').textContent(),second.text);
    // A sheet made by consecutive breaks needs its own editable insertion point.
    openDoc = model.ensureDoc({product:'writer',schemaVersion:1,content:[first,model.pageBreakBlock(),model.pageBreakBlock(),second]});
    await page.reload(); await page.locator('[data-page="2"]').waitFor(); openDoc = null;
    await page.locator('[data-page="1"] .w-body').click({position:{x:15,y:100}});
    assert.strictEqual(await page.evaluate(/** Complete page.evaluate; read attribute. */ () => document.activeElement.closest('[data-page]')?.getAttribute('data-page')), '1');
    await page.locator('.wr-tabs [data-tab="insert"]').click();
    await page.locator('[data-cmd="table"]:visible').first().click();
    await page.locator('[data-page="1"] table').waitFor();
    await page.keyboard.press('Control+z');
    await page.locator('[data-page="1"] table').waitFor({state:'detached'});
    assert.strictEqual(await page.locator('[data-block="' + first.id + '"]').textContent(), first.text);
    assert.strictEqual(await page.locator('[data-block="' + second.id + '"]').textContent(), second.text);
    assert.deepStrictEqual(errors, []);
    console.log('Writer book browser: first/single-page chapters, undo/redo, heading repaint, empty-page caret, focused insertion, metadata, cover and reload passed');
  } finally { await browser.close(); }
})().catch(/** Handle a rejected test writer book browser operation. */ error => { console.error(error); process.exitCode = 1; });
