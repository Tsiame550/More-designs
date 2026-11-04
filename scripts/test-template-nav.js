/**
 * test-template-nav.js — Phase A: multi-page nav truth (all production templates)
 */
'use strict';

const assert = require('assert');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const { getProductionTemplates } = require('../src/data/production-template-kit');
const { esc, createBuilder } = require('../src/lib/siteTemplateBuilder');

const templates = getProductionTemplates();
assert(templates.length >= 4, 'production templates exist');

/** Load template nav. Returns template nav from context. Accesses filesystem data. */
function loadTemplateNav(bundle) {
  const context = {
    console: console,
    document: { readyState: 'complete', /** Add event listener. */ addEventListener() {} },
  };
  context.window = context;
  context.window.addEventListener = /** Compute context.window.add event listener. */ function () {};
  context.State = {
    /** Read k. */ get(k) {
      if (k === 'templateNavigation') return bundle.navigation || [];
      if (k === 'rawPageHtml') return bundle.pages[0].html;
      if (k === 'rawPageHtmlDirty') return false;
      if (k === 'templateBundlePages') return bundle.pages;
      if (k === 'moreTemplate') return bundle.moreTemplate || 2;
      if (k === 'pages') {
        return bundle.pages.map(/** Build a result with id, slug, name, rawPageHtml. */ function (p, i) {
          return { id: 'p' + i, slug: p.slug, name: p.name, rawPageHtml: p.html };
        });
      }
      return null;
    },
    /** Read active page. Returns an object containing slug. */ getActivePage() { return { slug: 'home' }; },
    /** Read active page id. */ getActivePageId() { return 'p0'; },
    /** Flush active page. */ _flushActivePage() {},
  };
  const src = fs.readFileSync(path.join(__dirname, '../js/template-nav.js'), 'utf8');
  vm.runInNewContext(src + '\n;this.TemplateNav = TemplateNav;', context);
  return context.TemplateNav;
}

/** Check valid script. */
function assertValidScript(label, code) {
  try {
    new vm.Script(code);
  } catch (e) {
    throw new Error(label + ' invalid JS: ' + e.message);
  }
}

templates.forEach(/** Apply assert and test to this entry. */ function (tpl) {
  const bundle = JSON.parse(tpl.code);
  assert(bundle.moreTemplate === 2, tpl.name + ' bundle version');
  assert(bundle.pages.length >= 2, tpl.name + ' has multiple pages');

  bundle.pages.forEach(/** Apply assert to this entry. */ function (page) {
    assert(page.slug, tpl.name + ' page ' + page.name + ' has slug');
    assert(page.html, tpl.name + ' page ' + page.name + ' has html');
  });

  const home = bundle.pages[0].html;
  assert(/data-more-nav\s*=/i.test(home), tpl.name + ' home has data-more-nav links');
  assert(/href="#"/.test(home), tpl.name + ' nav uses hash href');
  assert(!/javascript:void\(0\)/.test(home), tpl.name + ' no javascript:void links');
  assert(/<input[\s>]/i.test(home) || !/class="field"/.test(home),
    tpl.name + ' uses real inputs or no silent field placeholders on home');

  const TN = loadTemplateNav(bundle);
  const pageData = TN.collectPageData();
  assert(pageData.length >= 2, tpl.name + ' collectPageData has all pages');

  bundle.pages.forEach(/** Apply pageData.find and assert to this entry. */ function (p) {
    const found = pageData.find(/** Match x.slug to p.slug. */ function (x) { return x.slug === p.slug; });
    assert(found, tpl.name + ' pageData includes ' + p.slug);
    if (/<form[\s>]/i.test(p.html)) {
      assert(/<input[\s>]/i.test(p.html) || /<textarea[\s>]/i.test(p.html) || /<select[\s>]/i.test(p.html),
        tpl.name + ' form page ' + p.slug + ' has real fields');
    }
    assert(!/class="field"\s*>\s*<\/div>/.test(p.html),
      tpl.name + ' page ' + p.slug + ' has no empty silent field boxes');
  });

  assertValidScript(tpl.name + ' bridge', TN.buildBridgeScript(home));
  assertValidScript(tpl.name + ' standalone', TN.buildStandaloneNavScript(pageData, bundle.navigation || [], 'home'));

  const openTab = TN.buildOpenTabHtml();
  assert(openTab.includes('sv-page-root'), tpl.name + ' open-tab has root');
  pageData.forEach(/** Apply assert and openTab.indexOf to this entry. */ function (p) {
    assert(openTab.indexOf('"slug":"' + p.slug + '"') >= 0 || openTab.indexOf('"slug": "' + p.slug + '"') >= 0,
      tpl.name + ' open-tab embeds slug ' + p.slug);
  });

  const scriptMatch = openTab.match(/<script>([\s\S]*)<\/script>/);
  assert(scriptMatch, tpl.name + ' open-tab has script block');
  assertValidScript(tpl.name + ' open-tab script', scriptMatch[1]);

  const canvasDoc = TN.prepareEditorIframeHtml(home, TN.buildHardNavGuardScript());
  assert(canvasDoc.indexOf('lcr:navigate-slug') >= 0, tpl.name + ' canvas doc has bridge');
  assert((canvasDoc.match(/<script>/g) || []).length >= 1, tpl.name + ' canvas doc has scripts');
  assert(canvasDoc.indexOf('<script') < canvasDoc.lastIndexOf('</body>'),
    tpl.name + ' scripts appended before body end');

  const previewDoc = TN.prepareEditorIframeHtml(home, TN.composeTailScript([
    TN.buildPreviewTailScript(),
  ]));
  const bridgeCount = (previewDoc.match(/lcr:navigate-slug/g) || []).length;
  assert(bridgeCount === 1, tpl.name + ' preview has single nav bridge (got ' + bridgeCount + ')');

  const sanitized = TN.sanitizeTemplateHtml('<a href="app.html" data-more-nav="pricing">P</a>');
  assert(sanitized.includes('href="#"'), tpl.name + ' sanitizer neutralizes app.html');
  assert((sanitized.match(/data-more-nav=/g) || []).length === 1, tpl.name + ' keeps a single nav attribute');

  if (bundle.pages.some(/** Check p.slug against pricing. */ function (p) { return p.slug === 'pricing'; })) {
    const stamped = TN.sanitizeTemplateHtml('<a href="#">Pricing</a><a href="#">Customers</a>');
    assert(stamped.includes('data-more-nav="pricing"'), tpl.name + ' stamps Pricing onto the link');
    if (bundle.pages.some(/** Check p.slug against product. */ function (p) { return p.slug === 'product'; })) {
      assert(stamped.includes('data-more-nav="product"'), tpl.name + ' stamps Customers onto the product page');
    }
    const bridge = TN.buildBridgeScript(stamped);
    assert(bridge.includes('resolveLabel'), tpl.name + ' bridge resolves unlabeled buttons');
    assertValidScript(tpl.name + ' label bridge', bridge);
  }
});

const b = createBuilder({ brand: 'Test' });
const navHtml = b.nav([{ label: 'Pricing', slug: 'pricing' }], 'Sign up', 'signup');
assert(navHtml.includes('data-more-nav="pricing"'), 'nav emits pricing slug');
assert(navHtml.includes('href="#"'), 'nav uses hash href');

const btn = b.hero({ headline: 'Hi', sub: 'there', actions: [{ label: 'View pricing', primary: true }] });
assert(btn.includes('data-more-nav="pricing"'), 'View pricing maps to pricing slug');

console.log('test-template-nav: ok (' + templates.length + ' templates)');
