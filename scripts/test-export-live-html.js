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

/** Compute fake blob. */
function FakeBlob(parts) {
  this.parts = parts;
  this.size = parts.reduce(/** Accumulate the next fake blob result. */ function (n, p) {
    return n + (p && p.byteLength != null ? p.byteLength : (p && p.length) || 0);
  }, 0);
  this.type = 'application/zip';
}

const sandbox = {
  console,
  TextEncoder,
  TextDecoder,
  Uint8Array,
  Uint32Array,
  Blob: FakeBlob,
  atob: /** Compute atob. Returns a string representation. */ function (s) { return Buffer.from(s, 'base64').toString('binary'); },
  State: {
    /** Read k. Returns k from state. */ get(k) { return state[k]; },
    /** Set k and v. */ set(k, v) { state[k] = v; },
    /** Read active page id. */ getActivePageId() { return 'p1'; },
    /** Read active page. Returns from pages. */ getActivePage() { return pages[0]; },
    /** Flush active page. */ _flushActivePage() {},
    /** Read all elements. Returns elements from pages. */ getAllElements() { return pages[0].elements; },
    /** Read layer order. Returns layer order from pages. */ getLayerOrder() { return pages[0].layerOrder; },
    /** Read proto links. Returns an array. */ getProtoLinks() { return []; },
  },
  TemplateNav: {
    /** Sanitize template html. Returns html. */ sanitizeTemplateHtml(html) { return html; },
  },
  UI: { /** Show toast. */ showToast() {} },
  document: {
    /** Read element by id. */ getElementById() { return null; },
    /** Compute query selector. */ querySelector() { return null; },
    /** Create element. Returns an object containing click, style. */ createElement() { return { /** Compute click. */ click() {}, style: {} }; },
    body: { /** Append child. */ appendChild() {}, /** Remove child. */ removeChild() {} },
  },
  URL: { /** Create object url. */ createObjectURL() { return 'blob:test'; }, /** Revoke object url. */ revokeObjectURL() {} },
  localStorage: { /** Read item. */ getItem() { return null; } },
  location: { hostname: 'localhost', origin: 'http://localhost:3001' },
  window: {},
};
sandbox.CleanExport = require('../js/clean-export');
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
EZ.buildZipBlob('html', { scope: 'full', flatRoot: true }).then(/** Continue the test export live html workflow after completion. */ function (blob) {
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
}).catch(/** Handle a rejected test export live html operation; run process.exit. */ function (err) {
  console.error(err);
  process.exit(1);
});
