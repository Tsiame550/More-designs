/**
 * Assert Open-in-tab / collectPageData prefer live edits over bundle seed.
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'js/template-nav.js'), 'utf8');

const pages = [
  {
    id: 'p1',
    slug: 'home',
    name: 'Home',
    rawPageHtml: '<!DOCTYPE html><html><body><h1>EDITED HOME</h1></body></html>',
    rawPageHtmlDirty: false,
  },
  {
    id: 'p2',
    slug: 'pricing',
    name: 'Pricing',
    rawPageHtml: '<!DOCTYPE html><html><body><h1>EDITED PRICING</h1></body></html>',
    rawPageHtmlDirty: false,
  },
];

const state = {
  pages,
  rawPageHtml: pages[0].rawPageHtml,
  rawPageHtmlDirty: false,
  templateBundlePages: [
    { slug: 'home', name: 'Home', html: '<!DOCTYPE html><html><body><h1>STALE HOME</h1></body></html>' },
    { slug: 'pricing', name: 'Pricing', html: '<!DOCTYPE html><html><body><h1>STALE PRICING</h1></body></html>' },
  ],
  templateNavigation: [],
};

const sandbox = {
  window: { /** Add event listener. */ addEventListener() {}, moreNavigatePage: null },
  document: { readyState: 'complete', /** Add event listener. */ addEventListener() {} },
  console,
  State: {
    /** Read k. Returns k from state. */ get(k) { return state[k]; },
    /** Set k and v. */ set(k, v) { state[k] = v; },
    /** Read active page. Returns from pages. */ getActivePage() { return pages[0]; },
    /** Read active page id. */ getActivePageId() { return 'p1'; },
    /** Flush active page. */ _flushActivePage() {},
  },
};
sandbox.window.document = sandbox.document;
sandbox.window.State = sandbox.State;

vm.runInNewContext(code + '\nthis.TemplateNav = TemplateNav;', sandbox);
const TN = sandbox.TemplateNav;

const data = TN.collectPageData();
assert.strictEqual(data.length, 2);
assert.ok(data[0].html.includes('EDITED HOME'), 'home should use live HTML, not bundle');
assert.ok(!data[0].html.includes('STALE HOME'));
assert.ok(data[1].html.includes('EDITED PRICING'));

TN.syncBundlePageHtml('home', pages[0].rawPageHtml);
assert.ok(state.templateBundlePages[0].html.includes('EDITED HOME'), 'bundle should sync');

const live = TN.getLivePageHtml(pages[0]);
assert.ok(live.includes('EDITED HOME'));

console.log('test-nav-live-html: ok');
