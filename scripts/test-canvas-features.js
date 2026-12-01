#!/usr/bin/env node
'use strict';

/**
 * Tests for canvas-features.js production helpers (contrast, import, sync diff).
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let passed = 0;
let failed = 0;

/** Check cond and msg. */
function assert(cond, msg) {
  if (cond) { passed++; return; }
  failed++;
  console.error('FAIL:', msg);
}

/** Load canvas features. Returns canvas features from sandbox. Accesses filesystem data. */
function loadCanvasFeatures(stateOverrides = {}) {
  const src = fs.readFileSync(path.join(__dirname, '../js/canvas-features.js'), 'utf8');
  const state = {
    get: /** Read the supplied value. */ () => null,
    set: /** Set the supplied value. */ () => {},
    getAllElements: /** Read all elements. Returns an object. */ () => ({}),
    peekElements: null,
    elementCount: null,
    getElement: /** Read element. */ () => null,
    getLayerOrder: /** Read layer order. Returns an array. */ () => [],
    getSelectedIds: /** Read selected ids. Returns an array. */ () => [],
    getProtoLinks: /** Read proto links. Returns an array. */ () => [],
    getPages: /** Read pages. Returns an array. */ () => [],
    subscribe: /** Subscribe to the supplied value. */ () => {},
    on: /** Handle the supplied value. */ () => {},
    pushHistory: /** Push history. */ () => {},
    addElement: /** Add element. */ () => {},
    updateElement: /** Update element. */ () => {},
    setProtoLinks: /** Set proto links. */ () => {},
    ...stateOverrides,
  };
  if (!state.peekElements) {
    state.peekElements = /** Compute state.peek elements. Returns the result of state.getAllElements. */ () => state.getAllElements();
  }
  if (!state.elementCount) {
    state.elementCount = /** Compute state.element count. Returns length from Object.keys. */ () => Object.keys(state.peekElements()).length;
  }
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    requestAnimationFrame: /** Request animation frame. Returns the result of setTimeout. */ cb => setTimeout(cb, 0),
    cancelAnimationFrame: clearTimeout,
    localStorage: {
      _d: {},
      /** Read item. */ getItem(k) { return this._d[k] ?? null; },
      /** Set item. */ setItem(k, v) { this._d[k] = String(v); },
    },
    sessionStorage: { getItem: /** Read item. */ () => null, setItem: /** Set item. */ () => {} },
    document: {
      getElementById: /** Read element by id. */ () => null,
      querySelector: /** Compute query selector. */ () => null,
      querySelectorAll: /** Compute query selector all. Returns an array. */ () => [],
      createElement: /** Create element. Returns an object containing style, appendChild, addEventListener. */ () => ({ style: {}, appendChild: /** Append child. */ () => {}, addEventListener: /** Add event listener. */ () => {} }),
      addEventListener: /** Add event listener. */ () => {},
      body: { appendChild: /** Append child. */ () => {} },
    },
    State: state,
    Components: undefined,
    Canvas: { renderAll: /** Render all. */ () => {} },
    Panel: {},
    Pages: {},
    UI: { showToast: /** Show toast. */ () => {} },
    Sync: { isMuted: /** Check whether muted. */ () => false },
    VersionHistory: {},
    Inspect: {},
    lucide: null,
    DOMParser: class {
      /** Parse from string. Returns an object containing body. */ parseFromString(html) {
        const body = { children: [] };
        const pMatch = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
        if (pMatch) {
          body.children.push({
            nodeType: 1,
            tagName: 'P',
            children: [],
            childNodes: [{ nodeType: 3, textContent: pMatch[1].trim() }],
            getAttribute: /** Read attribute. */ () => null,
            className: '',
          });
        }
        return { body };
      }
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  // Breakpoint auto-fit lives in its own module; load it first when present.
  const arPath = path.join(__dirname, '../js/auto-responsive.js');
  if (fs.existsSync(arPath)) {
    vm.runInContext(fs.readFileSync(arPath, 'utf8'), sandbox, { filename: 'auto-responsive.js' });
  }
  vm.runInContext(src, sandbox, { filename: 'canvas-features.js' });
  return sandbox.CanvasFeatures;
}

/** State double backed by a plain object, for breakpoint resolution tests. */
function fakeState(elements, values) {
  const store = Object.assign({
    breakpoints: [
      { id: 'desktop', name: 'Desktop', width: 1440, height: 900 },
      { id: 'tablet',  name: 'Tablet',  width: 768,  height: 1024 },
      { id: 'mobile',  name: 'Mobile',  width: 390,  height: 844 },
    ],
    activeBreakpointId: 'desktop',
    autoResponsive: true,
  }, values || {});
  return {
    get: /** Read k. Returns the value selected by the condition. */ k => (k in store ? store[k] : null),
    set: /** Set k and v. */ (k, v) => { store[k] = v; },
    getAllElements: /** Read all elements. Returns elements. */ () => elements,
    peekElements: /** Read the live elements. Returns elements. */ () => elements,
    getElement: /** Read element. */ id => elements[id] || null,
    getLayerOrder: /** Read layer order. Returns the result of Object.keys. */ () => Object.keys(elements),
    _store: store,
  };
}

/** CanvasFeatures wired to a small freeform document, for auto-fit tests. */
function loadWithDocument(values) {
  const elements = {
    hero:  { id: 'hero',  x: 0,   y: 0,   width: 1440, height: 400 },
    card1: { id: 'card1', x: 80,  y: 480, width: 380,  height: 280 },
    card2: { id: 'card2', x: 530, y: 480, width: 380,  height: 280 },
  };
  const state = fakeState(elements, Object.assign({
    activeBreakpointId: 'tablet',
    frameWidth: 768,
    frameHeight: 1024,
  }, values || {}));
  return { CF: loadCanvasFeatures(state), elements, state };
}

const CF = loadCanvasFeatures();
assert(CF && typeof CF.contrastRatio === 'function', 'CanvasFeatures loads in Node sandbox');

const restored = loadCanvasFeatures({
  get: /** Read k. */ k => {
    if (k === 'breakpoints') {
      return [
        { id: 'desktop', name: 'Desktop', width: 1440, height: 900 },
        { id: 'tablet', name: 'Tablet', width: 768, height: 1024 },
      ];
    }
    if (k === 'frameWidth') return 768;
    if (k === 'frameHeight') return 1024;
    return null;
  },
  set: /** Set k and v. */ (k, v) => {
    if (k === 'frameWidth') restored._fw = v;
    if (k === 'frameHeight') restored._fh = v;
  },
  getAllElements: /** Read all elements. Returns an object containing hero. */ () => ({
    hero: { id: 'hero', x: 0, y: 0, width: 1440, height: 400 },
  }),
});
restored._fw = 768;
assert(restored.restoreDesignCanvasIfNeeded() === true, 'restores desktop canvas when content is wider than breakpoint frame');
assert(restored._fw === 1440, 'frameWidth restored to desktop');

assert(CF.contrastRatio('#ffffff', '#000000') >= 21, 'contrastRatio white on black');
assert(CF.contrastRatio('#767676', '#ffffff') >= 4.5, 'contrastRatio gray on white passes AA');

const html = '<html><body><p>Hello world</p></body></html>';
const parsed = CF.parseHtmlSmart(html);
assert(parsed.layerOrder.length >= 1, 'parseHtmlSmart extracts at least one layer');
assert(parsed.elements[parsed.layerOrder[0]]?.type === 'text', 'parseHtmlSmart maps <p> to text');

const live = { a: { id: 'a', fill: '#fff', label: 'A' }, b: { id: 'b', fill: '#000', label: 'B' } };
const snap = { elements: { a: { id: 'a', fill: '#eee', label: 'A' }, b: { id: 'b', fill: '#000', label: 'B' } } };
const CFdiff = loadCanvasFeatures({ getAllElements: /** Read all elements. Returns live. */ () => live });
const diff = CFdiff.diffSnapshots(null, snap);
assert(diff.changed && diff.changed.length === 1, 'diffSnapshots detects fill change');

const extended = CF.buildExtendedSyncState({ elements: {}, layerOrder: [] });
assert(Array.isArray(extended.breakpoints), 'buildExtendedSyncState includes breakpoints');
assert(Array.isArray(extended.protoLinks), 'buildExtendedSyncState includes protoLinks');
assert(extended.autoResponsive === true, 'buildExtendedSyncState carries the auto-fit flag');

// ── Breakpoint auto-fit ──────────────────────────────────────────────
const autoDoc = loadWithDocument();
assert(autoDoc.CF.isAutoFitEnabled() === true, 'auto-fit defaults to on');

const tabletMap = autoDoc.CF.getAutoLayoutMap('tablet');
assert(tabletMap && tabletMap.card1 && tabletMap.hero, 'auto-fit map covers freeform elements');
assert(autoDoc.CF.getAutoLayoutMap('desktop') === null, 'desktop is the base — no auto-fit map');
assert(autoDoc.CF.getAutoLayoutHeight('tablet') > 0, 'auto-fit reports an artboard height');

const fittedCard = autoDoc.CF.resolveElement(autoDoc.elements.card1);
assert(fittedCard.width !== autoDoc.elements.card1.width, 'resolveElement returns the auto-fitted width');
assert(autoDoc.elements.card1.width === 380, 'auto-fit never mutates the desktop base');
assert(autoDoc.CF.isAutoFitted('card1') === true, 'element with no override reports as auto-fitted');

const pinned = Object.assign({}, autoDoc.elements.card1, { responsive: { tablet: { x: 12, width: 500 } } });
const resolvedPinned = autoDoc.CF.resolveElement(pinned);
assert(resolvedPinned.x === 12 && resolvedPinned.width === 500, 'manual overrides win over auto-fit');
assert(resolvedPinned.height === fittedCard.height, 'unpinned props still come from auto-fit');

// Equal character counts can have different measured widths; cache must follow actual content.
const cachedDoc=loadWithDocument();
Object.assign(cachedDoc.elements.card1,{type:'text',text:'iiiiiiii',fontSize:24,fontFamily:'Arial'});
const cachedMap=cachedDoc.CF.getAutoLayoutMap('tablet');
cachedDoc.elements.card1.text='WWWWWWWW';cachedDoc.CF.invalidateAutoLayout();
const updatedMap=cachedDoc.CF.getAutoLayoutMap('tablet');
assert(cachedMap!==updatedMap,'same-length text changes invalidate responsive cache');
cachedDoc.elements.card1.children=[{id:'nested',type:'text',x:0,y:0,width:200,height:40,fontSize:18,text:'iiii'}];cachedDoc.CF.invalidateAutoLayout();
const nestedMap=cachedDoc.CF.getAutoLayoutMap('tablet');
cachedDoc.elements.card1.children[0].text='WWWW';cachedDoc.CF.invalidateAutoLayout();
assert(cachedDoc.CF.getAutoLayoutMap('tablet')!==nestedMap,'nested text changes invalidate responsive cache');
const typographyMap=cachedDoc.CF.getAutoLayoutMap('tablet');
cachedDoc.elements.card1.children[0].letterSpacing=2;cachedDoc.CF.invalidateAutoLayout();
assert(cachedDoc.CF.getAutoLayoutMap('tablet')!==typographyMap,'nested tracking changes invalidate responsive cache');

const offDoc = loadWithDocument({ autoResponsive: false });
assert(offDoc.CF.getAutoLayoutMap('tablet') === null, 'auto-fit off yields no map');
assert(offDoc.CF.resolveElement(offDoc.elements.card1).x === 80, 'auto-fit off keeps desktop coordinates');

const liveDoc = loadWithDocument({ rawPageHtml: '<html><body>site</body></html>' });
assert(liveDoc.CF.getAutoLayoutMap('tablet') === null, 'live HTML pages keep their own media queries');

console.log('\nCanvas features tests: ' + passed + ' passed, ' + failed + ' failed');
process.exit(failed > 0 ? 1 : 0);
