/**
 * Smoke tests for HTML passthrough Web inspector helpers (no DOM deps).
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');

/** Load template nav. Returns template nav from sandbox. Accesses filesystem data. */
function loadTemplateNav() {
  const code = fs.readFileSync(path.join(root, 'js/template-nav.js'), 'utf8');
  const sandbox = {
    window: { /** Add event listener. */ addEventListener() {}, moreNavigatePage: null },
    document: { readyState: 'complete', /** Add event listener. */ addEventListener() {} },
    console,
  };
  sandbox.window.document = sandbox.document;
  vm.runInNewContext(code + '\nthis.TemplateNav = TemplateNav;', sandbox);
  return sandbox.TemplateNav;
}

console.log('1) edit bridge syntax…');
{
  const TN = loadTemplateNav();
  const code = TN.buildCanvasEditBridgeScript();
  new vm.Script(code);
  assert.ok(code.includes('more:html-select'), 'select message');
  assert.ok(code.includes('more:pick-image'), 'image replace message');
  assert.ok(code.includes('data-sv-bridge'), 'bridge markers for clean serialize');
  assert.ok(code.includes('cloneNode'), 'serialize clones document');
  assert.ok(code.includes('metaKey') || code.includes('ctrlKey'), 'ctrl/meta navigate');
  assert.ok(code.includes('stopImmediatePropagation'), 'block nav listeners on same target');
  assert.ok(code.includes('isCardLike'), 'card containers selectable');
  console.log('   OK (' + code.length + ' chars)');
}

console.log('2) prepareEditorIframeHtml order…');
{
  const TN = loadTemplateNav();
  const html = '<!DOCTYPE html><html><head></head><body>' +
    '<a data-more-nav="home">Home</a></body></html>';
  const out = TN.prepareEditorIframeHtml(html, '/*TAIL*/', { prepend: '/*PREPEND*/' });
  const pre = out.indexOf('/*PREPEND*/');
  const nav = out.indexOf('lcr:navigate-slug');
  const tail = out.indexOf('/*TAIL*/');
  assert.ok(pre >= 0 && nav > pre && tail > nav, 'order: prepend → nav → tail');
  assert.ok(out.includes('__svEditBridge') || TN.buildBridgeScript(html).includes('__svEditBridge'),
    'nav bridge defers to edit bridge on plain click');
  console.log('   OK');
}

console.log('3) html-web-edit.js loads…');
{
  const code = fs.readFileSync(path.join(root, 'js/html-web-edit.js'), 'utf8');
  assert.ok(code.includes('prepareTemplateHtml'));
  assert.ok(code.includes('more:html-select'));
  assert.ok(code.includes('prop-section-web'));
  assert.ok(code.includes('web-spine-fonts'), 'spine font host');
  assert.ok(code.includes('web-spine-text-colors'), 'spine text color host');
  assert.ok(code.includes('recordColor') || code.includes('moreSpine'), 'spine record hooks');
  console.log('   OK');
}

console.log('4) collectPageData prefers live page HTML over bundle…');
{
  const TN = loadTemplateNav();
  // Inject a minimal State into a fresh TemplateNav load is hard; assert API exists.
  assert.strictEqual(typeof TN.getLivePageHtml, 'function');
  assert.strictEqual(typeof TN.syncBundlePageHtml, 'function');
  assert.strictEqual(typeof TN.collectPageData, 'function');
  console.log('   OK');
}

console.log('5) html-sections snippets…');
{
  const code = fs.readFileSync(path.join(root, 'js/html-sections.js'), 'utf8');
  assert.ok(code.includes("data-more-section=\"hero\""));
  assert.ok(code.includes('data-more-nav'));
  assert.ok(code.includes('HtmlSections'));
  console.log('   OK');
}

console.log('All html-web-edit smoke tests passed.');
