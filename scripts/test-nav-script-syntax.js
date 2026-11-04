'use strict';
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const { getProductionTemplates } = require('../src/data/production-template-kit');

const tpl = getProductionTemplates()[0];
const bundle = JSON.parse(tpl.code);

global.document = { readyState: 'complete', /** Add event listener. */ addEventListener() {} };
global.window = global;
global.window.addEventListener = /** Compute global.window.add event listener. */ function () {};

global.State = {
  /** Read k. */ get(k) {
    if (k === 'templateNavigation') return bundle.navigation || [];
    if (k === 'rawPageHtml') return bundle.pages[0].html;
    if (k === 'rawPageHtmlDirty') return false;
    if (k === 'templateBundlePages') return bundle.pages;
    if (k === 'pages') return bundle.pages.map(/** Build a result with id, slug, name, rawPageHtml. */ (p, i) => ({ id: 'p' + i, slug: p.slug, name: p.name, rawPageHtml: p.html }));
    return null;
  },
  /** Read active page. Returns an object containing slug. */ getActivePage() { return { slug: 'home' }; },
  /** Read active page id. */ getActivePageId() { return 'p0'; },
  /** Flush active page. */ _flushActivePage() {},
};

const src = fs.readFileSync(path.join(__dirname, '../js/template-nav.js'), 'utf8');
vm.runInThisContext(src + '\n;global.TemplateNav = TemplateNav;');

const pageData = bundle.pages.map(/** Build a result with slug, name, html. */ (p) => ({
  slug: p.slug,
  name: p.name,
  html: p.html,
}));

/** Compute try parse. */
function tryParse(label, code) {
  try {
    new vm.Script(code);
    console.log(label + ': OK');
    return true;
  } catch (e) {
    console.log(label + ': FAIL — ' + e.message);
    const lines = code.split('\n');
    const m = e.message.match(/:(\d+)/);
    if (m) {
      const n = parseInt(m[1], 10);
      console.log('  near:', lines[n - 1] && lines[n - 1].slice(0, 160));
    }
    return false;
  }
}

const bridge = TemplateNav.buildBridgeScript(bundle.pages[0].html);
tryParse('buildBridgeScript', bridge);

const standalone = TemplateNav.buildStandaloneNavScript(pageData, bundle.navigation || [], 'home');
tryParse('buildStandaloneNavScript', standalone);

const openTab = TemplateNav.buildOpenTabHtml();
const scriptMatch = openTab.match(/<script>([\s\S]*)<\/script>/);
if (scriptMatch) tryParse('buildOpenTabHtml script', scriptMatch[1]);

const idx = bridge.indexOf('indexOf');
if (idx >= 0) console.log('bridge fragment:', JSON.stringify(bridge.slice(idx, idx + 100)));
