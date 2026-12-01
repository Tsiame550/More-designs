#!/usr/bin/env node
'use strict';

/**
 * Lock design-canvas topbar progressive disclosure contracts.
 * Always-on essentials vs deferred More menu vs context reveal.
 *
 * Run: node scripts/test-canvas-topbar-chrome.js
 */

const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const htmlPath = path.join(root, 'app.html');
const cssPath = path.join(root, 'css', 'ui-clean.css');
const topbarPath = path.join(root, 'js', 'topbar.js');
const appJsPath = path.join(root, 'js', 'app.js');
const featuresPath = path.join(root, 'js', 'canvas-features.js');
const uiPath = path.join(root, 'js', 'ui.js');

let passed = 0;
let failed = 0;

/** Compute ok. */
function ok(label, cond) {
  if (cond) {
    passed++;
    console.log('  OK  ' + label);
  } else {
    failed++;
    console.error(' FAIL ' + label);
  }
}

/** Compute attr block. Returns the value selected by the condition. */
function attrBlock(html, id) {
  const re = new RegExp('<[^>]+\\bid="' + id + '"[^>]*>', 'i');
  const m = html.match(re);
  return m ? m[0] : '';
}

/** Check whether class. Returns the result of test. */
function hasClass(block, cls) {
  return new RegExp('\\bclass="[^"]*\\b' + cls + '\\b').test(block);
}

console.log('Canvas topbar progressive disclosure smoke\n');

const html = fs.readFileSync(htmlPath, 'utf8');
const css = fs.readFileSync(cssPath, 'utf8');
const topbarSrc = fs.readFileSync(topbarPath, 'utf8');
const appJs = fs.readFileSync(appJsPath, 'utf8');
const features = fs.readFileSync(featuresPath, 'utf8');
const uiJs = fs.readFileSync(uiPath, 'utf8');

ok('body uses ui-clean', /<body[^>]*\bclass="[^"]*\bui-clean\b/.test(html));
ok('More button + menu present', html.indexOf('id="tb-more"') >= 0 && html.indexOf('id="tb-more-menu"') >= 0);
ok('command palette stays always-on (no tb-defer)', !hasClass(attrBlock(html, 'tb-cmd-palette'), 'tb-defer'));
ok('search/More sit in tb-left with tools', /class="tb-left"[\s\S]*id="tb-cmd-palette"[\s\S]*id="tb-more"[\s\S]*\/tb-left/.test(html));
ok('document title chip in mid topbar', /id="tb-center"[\s\S]*tb-doc-title[\s\S]*id="file-name"/.test(html));
const topbarCss = fs.readFileSync(path.join(root, 'css', 'topbar.css'), 'utf8');
ok('mid topbar grows to fill gap', /flex:\s*1\s+1\s+auto/.test(css) || /flex:\s*1\s+1\s+auto/.test(topbarCss));

const ALWAYS_ON = [
  'tool-select', 'tool-frame', 'tool-rect', 'tool-ellipse', 'tool-text',
  'tb-pen-group', 'view-design', 'view-code', 'btn-export', 'btn-preview', 'btn-share',
];
ALWAYS_ON.forEach(/** Apply attrBlock and ok to this entry. */ id => {
  const block = attrBlock(html, id);
  ok('always-on present: ' + id, block.length > 0);
  ok('always-on not deferred: ' + id, block.length === 0 || !hasClass(block, 'tb-defer'));
});

const DEFERRED = [
  'tool-image', 'tool-lottie', 'tool-component',
  'btn-inspect', 'btn-comment-mode', 'tb-version-history', 'tb-a11y',
  'tb-proto-flows', 'tb-import', 'tb-grid', 'tb-breakpoint',
  'btn-dark-mode',
];
DEFERRED.forEach(/** Apply attrBlock and ok to this entry. */ id => {
  const block = attrBlock(html, id);
  ok('deferred marked: ' + id, hasClass(block, 'tb-defer') && /data-more-label=/.test(block));
});

const variant = attrBlock(html, 'tb-variant');
ok('variant is deferred + context', hasClass(variant, 'tb-defer') && hasClass(variant, 'tb-context') && /data-context="variant"/.test(variant));
ok('multiselect context on group toolbar', /stb-context[^>]*data-context="multiselect"/.test(html) && html.indexOf('id="btn-group"') >= 0);

ok('css hides .tb-defer by default', css.indexOf('.tb-defer:not(.is-context-visible)') >= 0);
ok('css reveals .tb-defer.is-context-visible', css.indexOf('.tb-defer.is-context-visible') >= 0);
ok('css styles More menu open state', css.indexOf('.tb-more-menu.open') >= 0);
ok('css reveals multiselect group', css.indexOf('.stb-group.stb-optional.is-context-visible') >= 0);

ok('Topbar.updateContextChrome exported', /updateContextChrome\s*[,(]/.test(topbarSrc) && /return\s*\{[\s\S]*updateContextChrome/.test(topbarSrc));
ok('Topbar More menu open/close', /openMoreMenu/.test(topbarSrc) && /closeMoreMenu/.test(topbarSrc));
ok('Topbar builds More from data-more-label', /data-more-label/.test(topbarSrc));
ok('Topbar subscribes to selection', /S\.on\(\s*'selectedElementId'/.test(topbarSrc));
ok('overflow no longer collapses Image/Component', !/COLLAPSIBLE_GROUPS[\s\S]*tool-image/.test(topbarSrc) && !/COLLAPSIBLE_GROUPS[\s\S]*tool-component/.test(topbarSrc));

// Shortcuts still target live element IDs / menu actions (not removed)
ok('Inspect shortcut still in app.js', /Inspect\.toggle/.test(appJs) && /keydown/.test(appJs));
ok('canvas-features wires deferred buttons by id', features.indexOf("getElementById('tb-version-history')") >= 0 && features.indexOf("getElementById('tb-a11y')") >= 0 && features.indexOf("getElementById('tb-variant')") >= 0);
ok('View menu keeps Accessibility + Version history shortcuts', uiJs.indexOf("Ctrl+Shift+A") >= 0 && uiJs.indexOf("Ctrl+Alt+S") >= 0);
ok('Command palette lists Inspect shortcut', features.indexOf("Ctrl+Shift+I") >= 0);
ok('File menu keeps Import actions', uiJs.indexOf('Import HTML') >= 0);

/** Create mini dom. */
function makeMiniDom(headerChunk, stbChunk) {
  // Minimal DOM for Topbar.init / updateContextChrome without jsdom/chromium
  const { parseHTML } = (/** Initialize the local makeMiniDom subtask immediately. */ () => {
    try { return require('linkedom'); } catch { return {}; }
  })();
  if (parseHTML) {
    const { document, window } = parseHTML(`<!doctype html><html><body class="ui-clean">${headerChunk}${stbChunk}</body></html>`);
    return { document, window };
  }
  return null;
}

/** Compute runtime smoke. Accesses filesystem data. */
async function runtimeSmoke() {
  const tbStart = html.indexOf('<header id="topbar"');
  const tbEnd = html.indexOf('</header>', tbStart);
  const headerChunk = tbStart >= 0 && tbEnd > tbStart ? html.slice(tbStart, tbEnd + '</header>'.length) : '';
  const stbStart = html.indexOf('<div id="secondary-toolbar"');
  const mainStart = html.indexOf('<main id="app-body">', stbStart);
  let stbChunk = '';
  if (stbStart >= 0 && mainStart > stbStart) {
    const beforeMain = html.slice(stbStart, mainStart);
    const lastClose = beforeMain.lastIndexOf('</div>');
    stbChunk = lastClose >= 0 ? beforeMain.slice(0, lastClose + 6) : beforeMain;
  }

  ok('extracted topbar chunk', headerChunk.indexOf('id="tb-more"') >= 0);
  ok('extracted secondary toolbar chunk', stbChunk.indexOf('id="btn-group"') >= 0);

  // Prefer playwright when Chromium is present
  let chromium = null;
  try { chromium = require('playwright').chromium; } catch { /* none */ }
  const hasChromium = chromium && fs.existsSync(chromium.executablePath());

  if (hasChromium) {
    await runtimeSmokeWithPlaywright(headerChunk, stbChunk);
    return;
  }

  const mini = makeMiniDom(headerChunk, stbChunk);
  if (!mini) {
    console.log('  --  no Chromium/linkedom; static checks only for More/context runtime');
    return;
  }

  const { document, window } = mini;
  const g = globalThis;
  const prev = {
    window: g.window, document: g.document, State: g.State, Icons: g.Icons, Panel: g.Panel, Topbar: g.Topbar,
  };
  g.window = window;
  g.document = document;
  window.document = document;

  const listeners = {};
  let selectedId = null;
  let selectedIds = [];
  const elements = {};
  g.State = {
    /** Read key. Returns the value selected by the condition. */ get(key) { return key === 'selectedElementId' ? selectedId : undefined; },
    /** Read element. */ getElement(id) { return elements[id] || null; },
    /** Read selected ids. Returns the result of selectedIds.slice. */ getSelectedIds() { return selectedIds.slice(); },
    /** Handle key and fn. */ on(key, fn) { (listeners[key] || (listeners[key] = [])).push(fn); return /** Use an empty fallback when this callback has no work. */ () => {}; },
  };
  g.Icons = { /** Refresh the supplied value. */ refresh() {} };
  g.Panel = { /** Set tool. */ setTool() {} };

  // eslint-disable-next-line no-eval
  eval(topbarSrc);
  ok('Topbar module loads (mini DOM)', typeof g.Topbar === 'object' && typeof Topbar.init === 'function');
  Topbar.init();

  const moreBtn = document.getElementById('tb-more');
  const moreMenu = document.getElementById('tb-more-menu');
  ok('More starts closed', !!(moreMenu.hidden || !moreMenu.classList.contains('open')));
  moreBtn.dispatchEvent(new window.Event('click', { bubbles: true }));
  ok('More opens on click', moreMenu.classList.contains('open') && moreMenu.hidden === false);
  const moreItems = moreMenu.querySelectorAll('.tb-more-item');
  ok('More lists deferred controls', moreItems.length >= DEFERRED.length);
  const labels = Array.from(moreItems).map(/** Select el.text content. */ el => el.textContent);
  ok('More includes Image + Inspect + Dark mode', /Image/.test(labels.join('|')) && /Inspect/.test(labels.join('|')) && /Dark mode/.test(labels.join('|')));
  Topbar.closeMoreMenu();
  ok('More closes', !!(moreMenu.hidden || !moreMenu.classList.contains('open')));

  const variantEl = document.getElementById('tb-variant');
  const groupWrap = document.querySelector('.stb-context[data-context="multiselect"].stb-group');
  ok('variant hidden before context', !variantEl.classList.contains('is-context-visible'));
  ok('group hidden before multiselect', !groupWrap.classList.contains('is-context-visible'));

  elements.main1 = { id: 'main1', variants: [{ id: 'v1', name: 'A' }, { id: 'v2', name: 'B' }] };
  elements.inst1 = { id: 'inst1', mainId: 'main1', _activeVariant: 'v1' };
  selectedId = 'inst1';
  selectedIds = ['inst1'];
  Topbar.updateContextChrome();
  ok('variant visible for instance with variants', variantEl.classList.contains('is-context-visible'));

  selectedIds = ['inst1', 'main1'];
  selectedId = 'main1';
  Topbar.updateContextChrome();
  ok('group visible for multiselect', groupWrap.classList.contains('is-context-visible'));

  selectedIds = [];
  selectedId = null;
  Topbar.updateContextChrome();
  ok('context chrome clears on empty selection', !variantEl.classList.contains('is-context-visible') && !groupWrap.classList.contains('is-context-visible'));
  ok('Inspect button remains for shortcut wiring', !!document.getElementById('btn-inspect')?.classList.contains('tb-defer'));

  Object.keys(prev).forEach(/** Update g.k from Object.keys. */ k => { g[k] = prev[k]; });
}

/** Compute runtime smoke with playwright. */
async function runtimeSmokeWithPlaywright(headerChunk, stbChunk) {
  const chromium = require('playwright').chromium;
  const pageHtml = `<!doctype html><html><head>
    <style>
      ${css}
      body{margin:0}#topbar{display:flex;width:1200px;flex-wrap:nowrap}
    </style>
  </head><body class="ui-clean">
    ${headerChunk}
    ${stbChunk}
    <script>${topbarSrc}</script>
  </body></html>`;

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.setContent(pageHtml, { waitUntil: 'domcontentloaded' });

  const result = await page.evaluate(/** Complete page.evaluate; reuse out. */ (deferredCount) => {
    let selectedId = null;
    let selectedIds = [];
    const elements = {};
    window.State = {
      /** Read key. Returns the value selected by the condition. */ get(key) { return key === 'selectedElementId' ? selectedId : undefined; },
      /** Read element. */ getElement(id) { return elements[id] || null; },
      /** Read selected ids. Returns the result of selectedIds.slice. */ getSelectedIds() { return selectedIds.slice(); },
      /** Handle the supplied value. */ on() { return /** Use an empty fallback when this callback has no work. */ () => {}; },
    };
    window.Icons = { /** Refresh the supplied value. */ refresh() {} };
    window.Panel = { /** Set tool. */ setTool() {} };

    Topbar.init();

    const out = {};
    const moreBtn = document.getElementById('tb-more');
    const moreMenu = document.getElementById('tb-more-menu');
    out.moreStartsClosed = !!(moreMenu.hidden || !moreMenu.classList.contains('open'));
    moreBtn.click();
    out.moreOpens = moreMenu.classList.contains('open') && moreMenu.hidden === false;
    out.moreItemCount = moreMenu.querySelectorAll('.tb-more-item').length;
    out.moreLabels = Array.from(moreMenu.querySelectorAll('.tb-more-item')).map(/** Select el.text content. */ el => el.textContent);
    Topbar.closeMoreMenu();
    out.moreCloses = !!(moreMenu.hidden || !moreMenu.classList.contains('open'));

    const variantEl = document.getElementById('tb-variant');
    const groupWrap = document.querySelector('.stb-context[data-context="multiselect"].stb-group');
    out.variantHiddenInitially = !variantEl.classList.contains('is-context-visible');
    out.groupHiddenInitially = !groupWrap.classList.contains('is-context-visible');

    elements.main1 = { id: 'main1', variants: [{ id: 'v1', name: 'A' }, { id: 'v2', name: 'B' }] };
    elements.inst1 = { id: 'inst1', mainId: 'main1', _activeVariant: 'v1' };
    selectedId = 'inst1';
    selectedIds = ['inst1'];
    Topbar.updateContextChrome();
    out.variantShown = variantEl.classList.contains('is-context-visible');

    selectedIds = ['inst1', 'main1'];
    selectedId = 'main1';
    Topbar.updateContextChrome();
    out.groupShown = groupWrap.classList.contains('is-context-visible');

    selectedIds = [];
    selectedId = null;
    Topbar.updateContextChrome();
    out.cleared = !variantEl.classList.contains('is-context-visible') && !groupWrap.classList.contains('is-context-visible');
    out.deferredCountExpected = deferredCount;
    out.inspectBtnExists = !!document.getElementById('btn-inspect');
    out.inspectIsDeferred = document.getElementById('btn-inspect').classList.contains('tb-defer');
    return out;
  }, DEFERRED.length);

  await browser.close();

  ok('runtime More starts closed', result.moreStartsClosed);
  ok('runtime More opens on click', result.moreOpens);
  ok('runtime More lists deferred controls', result.moreItemCount >= result.deferredCountExpected);
  ok('runtime More includes Image + Inspect + Dark mode',
    /Image/.test(result.moreLabels.join('|')) && /Inspect/.test(result.moreLabels.join('|')) && /Dark mode/.test(result.moreLabels.join('|')));
  ok('runtime More closes', result.moreCloses);
  ok('runtime variant hidden before context', result.variantHiddenInitially);
  ok('runtime group hidden before multiselect', result.groupHiddenInitially);
  ok('runtime variant visible for instance with variants', result.variantShown);
  ok('runtime group visible for multiselect', result.groupShown);
  ok('runtime context chrome clears on empty selection', result.cleared);
  ok('runtime Inspect button remains for shortcut wiring', result.inspectBtnExists && result.inspectIsDeferred);
}

(/** Initialize the test canvas topbar chrome module in its private scope. */ async () => {
  await runtimeSmoke();

  console.log('');
  if (failed) {
    console.error(failed + ' failed, ' + passed + ' passed');
    process.exit(1);
  }
  console.log(passed + ' passed');
})().catch(/** Handle a rejected test canvas topbar chrome operation; run process.exit. */ err => {
  console.error(err);
  process.exit(1);
});
