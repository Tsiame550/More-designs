/**
 * test-export-live-html.js — Multi-page live HTML zip export smoke tests.
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'js/export-zip.js'), 'utf8');

const pages = [
  {
    id: 'p1',
    slug: 'home',
    name: 'Home',
    rawPageHtml: '<!DOCTYPE html><html><head><title>Home</title></head><body>' +
      '<a data-more-nav="pricing" href="#">Pricing</a>' +
      '<a href="https://example.com/docs">Docs</a>' +
      '<form action="https://example.com/lead" method="post"><button type="submit">Send</button></form>' +
      '<button type="button" data-more-nav="Pricing">Plans</button>' +
      '<img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==" alt="x"/>' +
      '</body></html>',
    rawPageHtmlDirty: false,
    elements: { a: { id: 'a', type: 'rect', x: 0, y: 0, width: 10, height: 10 } },
    layerOrder: ['a'],
  },
  {
    id: 'p2',
    slug: 'pricing',
    name: 'Pricing',
    rawPageHtml: '<!DOCTYPE html><html><body><h1>Pricing</h1>' +
      '<a data-more-nav="home" href="#">Home</a></body></html>',
    rawPageHtmlDirty: false,
    elements: { b: { id: 'b', type: 'rect', x: 0, y: 0, width: 10, height: 10 } },
    layerOrder: ['b'],
  },
];

const state = {
  pages,
  rawPageHtml: pages[0].rawPageHtml,
  rawPageHtmlDirty: false,
  fileName: 'Relay Site.sv',
  tokens: {},
  templateBundlePages: [],
  frameWidth: 1440,
  frameHeight: 900,
};

function FakeBlob(parts) {
  this.parts = parts;
  this.size = parts.reduce(function (n, p) {
    return n + (p && p.byteLength != null ? p.byteLength : (p && p.length) || 0);
  }, 0);
  this.type = 'application/zip';
}

const sandbox = {
  console,
  TextEncoder,
  Uint8Array,
  Uint32Array,
  Blob: FakeBlob,
  atob: function (s) { return Buffer.from(s, 'base64').toString('binary'); },
  State: {
    get(k) { return state[k]; },
    set(k, v) { state[k] = v; },
    getActivePageId() { return 'p1'; },
    getActivePage() { return pages[0]; },
    _flushActivePage() {},
    getAllElements() { return pages[0].elements; },
    getLayerOrder() { return pages[0].layerOrder; },
    getProtoLinks() { return []; },
  },
  TemplateNav: {
    sanitizeTemplateHtml(html) { return html; },
  },
  UI: { showToast() {} },
  document: {
    getElementById() { return null; },
    querySelector() { return null; },
    createElement() { return { click() {}, style: {} }; },
    body: { appendChild() {}, removeChild() {} },
  },
  URL: { createObjectURL() { return 'blob:test'; }, revokeObjectURL() {} },
  localStorage: { getItem() { return null; } },
  location: { hostname: 'localhost', origin: 'http://localhost:3001' },
  window: {},
};
sandbox.window = sandbox;

vm.runInNewContext(code + '\nthis.ExportZip = ExportZip;', sandbox);
const EZ = sandbox.ExportZip;
assert.ok(EZ && EZ.buildZipBlob, 'ExportZip loaded');

console.log('1) collectLiveHtmlPages…');
const live = EZ.collectLiveHtmlPages('full');
assert.strictEqual(live.length, 2);
assert.strictEqual(live[0].slug, 'home');
assert.strictEqual(live[1].slug, 'pricing');
console.log('   OK');

console.log('2) buildZipBlob live HTML site…');
EZ.buildZipBlob('html', { scope: 'full', flatRoot: true }).then(function (blob) {
  assert.ok(blob, 'blob created');
  assert.ok(blob.size > 100, 'zip has content');
  const zip = Buffer.from(blob.parts[0]).toString('latin1');
  assert.ok(zip.includes('href="pricing.html"'), 'nav becomes a real page link');
  assert.ok(zip.includes('href="https://example.com/docs"'), 'external links stay');
  assert.ok(zip.includes('action="https://example.com/lead"'), 'form posts stay');
  assert.ok(zip.includes('.toLowerCase()'), 'button nav matches exported filenames');
  assert.ok(!zip.includes('submit",function(e){e.preventDefault();},true'), 'publish does not cancel every form');
  console.log('   OK (' + blob.size + ' bytes)');
  console.log('test-export-live-html: ok');
}).catch(function (err) {
  console.error(err);
  process.exit(1);
});
