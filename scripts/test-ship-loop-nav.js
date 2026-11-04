'use strict';

/**
 * Phase A — Ship Loop nav e2e: open-tab HTML must switch pages in a real browser context.
 */
const assert = require('assert');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const { getProductionTemplates } = require('../src/data/production-template-kit');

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

/** Run this module’s main workflow. */
async function main() {
  const templates = getProductionTemplates();
  const tpl = templates[0];
  const bundle = JSON.parse(tpl.code);
  const TN = loadTemplateNav(bundle);
  const html = TN.buildOpenTabHtml();

  assert(html.includes('id="sv-page-root"'), 'open-tab html has page root');
  assert(html.includes('data-more-nav'), 'open-tab html retains nav attrs');

  const pricingPage = bundle.pages.find(/** Check p.slug against pricing. */ function (p) { return p.slug === 'pricing'; });
  assert(pricingPage, tpl.name + ' has pricing page');

  let playwright;
  try {
    playwright = require('playwright');
  } catch (e) {
    console.log('test-ship-loop-nav: skip (playwright not installed)');
    return;
  }

  let browser;
  try {
    browser = await playwright.chromium.launch();
  } catch (e) {
    if (/Executable doesn't exist|browserType\.launch/i.test(e.message)) {
      console.log('test-ship-loop-nav: skip (run: npm run test:e2e:install)');
      return;
    }
    throw e;
  }
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'domcontentloaded' });

    const homeTitle = await page.title();
    const pricingNav = await page.$('[data-more-nav="pricing"]');
    assert(pricingNav, 'pricing nav link in open-tab page');

    await pricingNav.click();
    await page.waitForFunction(/** Complete page.waitForFunction; check document.title.index of against 0. */ function () {
      return document.title.indexOf('Pricing') >= 0;
    }, { timeout: 3000 });

    const afterTitle = await page.title();
    assert(afterTitle.indexOf('Pricing') >= 0, 'title reflects pricing page after nav');
    assert(afterTitle !== homeTitle || homeTitle.indexOf('Pricing') < 0,
      'nav changed page away from home');

    // Second hop: back toward product or signup if present
    const signupNav = await page.$('[data-more-nav="signup"]');
    if (signupNav) {
      await signupNav.click();
      await page.waitForTimeout(150);
      const signupTitle = await page.title();
      assert(signupTitle.toLowerCase().indexOf('sign') >= 0 || signupTitle.indexOf('Sign') >= 0,
        'signup nav updates page');
    }
  } finally {
    await browser.close();
  }

  console.log('test-ship-loop-nav: ok (' + tpl.name + ')');
}

main().catch(/** Handle a rejected test ship loop nav operation; run process.exit. */ function (err) {
  console.error('test-ship-loop-nav: FAIL —', err.message);
  process.exit(1);
});
