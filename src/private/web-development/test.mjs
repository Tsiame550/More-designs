import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { validatePackage, volumes } from './course.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.WEB_PREP_PLAYWRIGHT ?? 'playwright');
const base = 'http://127.0.0.1:' + (process.env.WEB_PREP_PORT ?? '4179');
const application = spawn(process.execPath, [fileURLToPath(new URL('./serve.mjs', import.meta.url))], { stdio: ['ignore', 'pipe', 'inherit'] });
const screenshots = process.env.WEB_PREP_SCREENSHOTS;
let browser;
let fixtureRequests = 0;
const fixtureServer = createServer((_request, response) => {
  fixtureRequests++;
  response.writeHead(200, { 'Access-Control-Allow-Origin': '*' });
  response.end('fixture');
});

function action(page, name) {
  return page.getByRole('button', { name, exact: true });
}
async function contains(locator, value) {
  await locator.getByText(value, { exact: false }).first().waitFor();
}
async function setRange(scope, name, value) {
  await scope.getByLabel(name, { exact: true }).evaluate((input, next) => {
    input.value = next;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}
async function edit(page, language, value) {
  const editor = page.getByRole('textbox', { name: language, exact: true });
  await editor.focus();
  await page.keyboard.press('Control+a');
  await page.keyboard.insertText(value);
}

try {
  await new Promise((ready, fail) => {
    application.stdout.once('data', ready);
    application.once('exit', code => fail(new Error('Harness exited with ' + code)));
  });
  assert.equal(volumes.flatMap(volume => volume.weeks).length, 24);
  assert.deepEqual(validatePackage({ week: '01', version: 'test', lessons: [
    { id: 'l1', blocks: [{ id: 'b1', type: 'web-experiment', experiment: 'request' }] },
    { id: 'l2', screens: [
      { id: 's1', blocks: [{ id: 'b2', type: 'web-experiment', experiment: 'request' }] },
      { id: 's2', blocks: [] },
    ] },
  ] }, new Set(['request'])), []);
  assert.equal(validatePackage({ week: '25', lessons: [
    { id: 'repeat', blocks: [{ id: 'repeat', type: 'web-experiment', experiment: 'missing' }] },
  ] }, new Set()).length, 4);

  assert.deepEqual(validatePackage({ week: '01', version: 'test', lessons: [
    { id: 'l1', screens: [
      { id: 's1' },
      { id: 's1', blocks: [{ id: 'b1', type: 'web-experiment', experiment: 'missing' }] },
    ] },
  ] }, new Set()), ['Missing or duplicate screen ID: s1', 'Unknown experiment: missing']);

  browser = await chromium.launch({ executablePath: process.env.WEB_PREP_CHROMIUM });
  if (screenshots) await mkdir(screenshots, { recursive: true });
  for (const width of [1440, 768, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base);
    await page.getByRole('heading', { name: 'Flexbox playground' }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);

    const request = page.locator('#request');
    assert(await action(request, 'Previous').isDisabled());
    await request.getByLabel('Website address').fill('invalid');
    await action(request, 'Next').click();
    await contains(request, 'Enter a complete');
    await request.getByLabel('Website address').fill('https://example.test');
    await action(request, 'Next').focus();
    await page.keyboard.press('Enter');
    await contains(request, 'Resolve the domain');
    await action(request, 'Check prediction').click();
    await contains(request, 'Try again');
    await request.getByLabel('Which component').selectOption('DNS resolver');
    await action(request, 'Check prediction').click();
    await contains(request, 'Correct.');
    for (const step of ['Establish a connection', 'Send the HTTP request', 'Receive the response', 'Render the website']) {
      await action(request, 'Next').click();
      await contains(request, step);
    }
    assert(await action(request, 'Next').isDisabled());
    await action(request, 'Previous').click();
    await contains(request, 'Receive the response');
    await action(request, 'Reset').click();
    await contains(request, 'Enter an address');
    await request.getByLabel('Connection scenario').selectOption('HTTP');
    await action(request, 'Next').click();
    await action(request, 'Next').click();
    await contains(request, 'without HTTPS encryption');
    await action(request, 'Reset').click();
    await action(request, 'Next').click();

    const html = page.locator('#html');
    const view = html.frameLocator('iframe');
    for (const [tag, value] of [['h1', 'Second heading'], ['p', 'Another paragraph'], ['img', 'A teal square'], ['button', 'Open']]) {
      await html.getByLabel('Element to add').selectOption(tag);
      await action(html, 'Add element').click();
      await html.getByLabel('Element text or image description').fill(value);
      if (tag === 'img') await view.getByRole('img', { name: value }).waitFor();
      else await view.getByText(value, { exact: true }).waitFor();
      assert((await html.locator('pre').textContent()).includes(value));
    }
    await html.getByLabel('Selected element').selectOption({ index: 2 });
    await action(html, 'Remove selected').click();
    assert(!(await html.locator('pre').textContent()).includes('Second heading'));

    const box = page.locator('#box');
    await contains(box, 'Measured border box 180 × 105');
    for (const [name, value] of [['Width', 100], ['Height', 80], ['Padding', 20], ['Border', 5], ['Margin', 17]]) await setRange(box, name, value);
    await contains(box, 'Measured border box 150 × 130');
    await contains(box, 'With margins 184 × 164');
    await box.getByLabel('Box sizing').selectOption('border-box');
    await contains(box, 'Measured border box 100 × 80');
    await setRange(box, 'Width', 0);
    await contains(box, 'Measured border box 50 × 80');
    await action(box, 'Reset').click();
    await contains(box, 'Measured border box 180 × 105');

    const flex = page.locator('#flex');
    await flex.getByLabel('Flex direction').selectOption('column-reverse');
    await flex.getByLabel('Justify content').selectOption('space-between');
    await flex.getByLabel('Align items').selectOption('flex-end');
    await flex.getByLabel('Flex wrap').selectOption('wrap-reverse');
    await setRange(flex, 'Gap', 19);
    const actual = await flex.locator('.flex-stage').evaluate(stage => {
      const css = getComputedStyle(stage);
      return [css.flexDirection, css.justifyContent, css.alignItems, css.flexWrap, css.gap];
    });
    assert.deepEqual(actual, ['column-reverse', 'space-between', 'flex-end', 'wrap-reverse', '19px']);
    await action(flex, 'Reset').click();
    assert((await flex.locator('pre').textContent()).includes('gap: 12px'));
    await flex.getByLabel('Justify content').selectOption('space-between');

    if (screenshots) {
      for (const id of ['request', 'html', 'box', 'flex']) {
        await page.locator('#' + id).screenshot({ path: resolve(screenshots, id + '-' + width + '.png') });
      }
    }
    await action(html, 'Reset').click();
    await view.getByRole('heading', { name: 'A sample page' }).waitFor();

    const studio = page.locator('#studio');
    const live = studio.frameLocator('iframe');
    await studio.getByLabel('Preview width').selectOption('Mobile');
    assert.equal(await studio.locator('iframe').evaluate(frame => frame.clientWidth), 375);
    await studio.getByLabel('Preview width').selectOption('Tablet');
    assert.equal(await studio.locator('iframe').evaluate(frame => frame.clientWidth), 768);
    await studio.getByLabel('Preview width').selectOption('Desktop');
    assert.equal(await studio.locator('iframe').evaluate(frame => frame.clientWidth), 1024);
    await edit(page, 'HTML', '<h1>Edited heading</h1><p>My draft</p>');
    await edit(page, 'CSS', 'h1 { color: rgb(4, 68, 99); }');
    await action(studio, 'Run').click();
    const heading = live.getByRole('heading', { name: 'Edited heading' });
    assert.equal(await heading.evaluate(element => getComputedStyle(element).color), 'rgb(4, 68, 99)');
    await contains(studio, 'Hello from the JavaScript console');
    await action(studio, 'Submit practice').click();
    await contains(studio, 'Correct.');
    await studio.getByLabel('Auto-update HTML/CSS').check();
    await edit(page, 'HTML', '<h1>Auto update</h1>');
    await live.getByRole('heading', { name: 'Auto update' }).waitFor();
    await action(studio, 'Submit practice').click();
    await contains(studio, 'Add a heading and a paragraph');
    await page.reload();
    await live.getByRole('heading', { name: 'Auto update' }).waitFor();
    await edit(page, 'JavaScript', 'throw new Error("Learning error")');
    await action(studio, 'Run').click();
    await contains(studio, 'Learning error');
    await action(studio, 'Stop JavaScript').click();
    await contains(studio, 'Run stopped');
    await action(studio, 'Reset starter code').click();
    await live.getByRole('heading', { name: 'Welcome' }).waitFor();
    assert.deepEqual(errors, []);
    console.log(width + 'px: four prototype flows, keyboard, rendering, Studio and draft checks passed');
    if (width === 1440) {
      await new Promise(ready => fixtureServer.listen(0, '127.0.0.1', ready));
      const fixture = 'http://127.0.0.1:' + fixtureServer.address().port + '/preview-network-fixture';
      await edit(page, 'HTML', '<h1>Fixture</h1><script>document.body.textContent = "Unexpected"</script><img src="' + fixture + '">');
      await edit(page, 'CSS', 'h1 { background-image: url(' + fixture + '); }');
      await edit(page, 'JavaScript', 'console.log(typeof document); fetch("' + fixture + '").catch(() => console.log("Network denied"));');
      await action(studio, 'Run').click();
      await live.getByRole('heading', { name: 'Fixture' }).waitFor();
      await contains(studio, 'Network denied');
      await contains(studio, 'log · undefined');
      assert.equal(fixtureRequests, 0);
      assert.equal(await studio.locator('iframe').getAttribute('sandbox'), '');
      await edit(page, 'JavaScript', 'while (true) {}');
      await action(studio, 'Run').click();
      await contains(studio, 'Run ended');
      await action(studio, 'Reset starter code').click();
      await live.getByRole('heading', { name: 'Welcome' }).waitFor();
      const java = await page.evaluate(async () => {
        const { publishedCourses } = await import('/shared/catalog.js');
        const { renderBlock } = await import('/shared/blocks.js');
        return {
          listed: publishedCourses.some(course => JSON.stringify(course).includes('java21')),
          heading: renderBlock({ type: 'heading', text: 'Java smoke', level: 3 }, {}).outerHTML,
          code: renderBlock({ type: 'code', language: 'Java', text: 'int n = 1;' }, {}).textContent,
        };
      });
      assert(java.listed);
      assert.equal(java.heading, '<h3>Java smoke</h3>');
      assert(java.code.includes('int n = 1;'));
      console.log('Chromium: preview sandbox, fixture egress, worker timeout and Java catalog/renderer smoke passed');
    }
    await page.close();
  }
} finally {
  await browser?.close();
  fixtureServer.close();
  application.kill();
}
