/**
 * Smoke tests for Design brand kits UI helpers (no live API).
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');

/** Load brand kits ui. Returns an object containing BrandKitsUI, state. Accesses filesystem data. */
function loadBrandKitsUI() {
  const code = fs.readFileSync(path.join(root, 'js/brand-kits-ui.js'), 'utf8');
  const state = {
    tokens: {
      colors: {
        '--color-accent': '#112233',
        '--color-surface': '#ffffff',
        '--color-text-primary': '#111111',
        '--color-text-secondary': '#666666',
        '--color-border': '#dddddd',
      },
      typography: {
        '--font-heading': 'Fraunces, Georgia, serif',
        '--font-body': 'Inter, system-ui, sans-serif',
      },
    },
    brandKitId: null,
    brandKitLabel: '',
    selectedElementId: null,
  };
  const sandbox = {
    window: {},
    document: {
      createElement: /** Create element. Returns an object containing style, appendChild, addEventListener, querySelectorAll, querySelector, remove. */ function () {
        return { style: {}, appendChild: /** Append child. */ function () {}, addEventListener: /** Add event listener. */ function () {}, querySelectorAll: /** Compute query selector all. Returns an array. */ function () { return []; }, querySelector: /** Compute query selector. */ function () { return null; }, remove: /** Remove the supplied value. */ function () {} };
      },
      head: { appendChild: /** Append child. */ function () {} },
      body: { appendChild: /** Append child. */ function () {} },
    },
    console,
    State: {
      get: /** Read k. Returns k from state. */ function (k) { return state[k]; },
      set: /** Set k and v. */ function (k, v) { state[k] = v; },
      getElement: /** Read element. */ function () { return null; },
    },
    moreSpine: {
      init: /** Initialize the supplied value. */ function () {},
      listBrandKits: /** Compute list brand kits. Returns an array. */ async function () { return []; },
      saveBrandKit: /** Save brand kit. Returns a merged object. */ async function (kit) { return Object.assign({ id: 'kit-1' }, kit); },
      updateBrandKit: /** Update brand kit. Returns a merged object. */ async function (id, patch) { return Object.assign({ id: id }, patch); },
      deleteBrandKit: /** Delete brand kit. */ async function () {},
      recordColor: /** Record color. */ function () {},
      recordFont: /** Record font. */ function () {},
    },
  };
  sandbox.window.document = sandbox.document;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox);
  return { BrandKitsUI: sandbox.BrandKitsUI || sandbox.window.BrandKitsUI, state: state };
}

console.log('1) module exports…');
{
  const { BrandKitsUI } = loadBrandKitsUI();
  assert.ok(BrandKitsUI);
  assert.equal(typeof BrandKitsUI.renderTokensStrip, 'function');
  assert.equal(typeof BrandKitsUI.bindTokensStrip, 'function');
  assert.equal(typeof BrandKitsUI.openManager, 'function');
  assert.equal(typeof BrandKitsUI.applyKitToDesign, 'function');
  assert.equal(typeof BrandKitsUI.kitFromCurrentTokens, 'function');
  console.log('   OK');
}

console.log('2) kitFromCurrentTokens maps design tokens…');
{
  const { BrandKitsUI } = loadBrandKitsUI();
  const kit = BrandKitsUI.kitFromCurrentTokens('Acme');
  assert.strictEqual(kit.label, 'Acme');
  assert.strictEqual(kit.colors.accent, '#112233');
  assert.strictEqual(kit.colors.pageBg, '#ffffff');
  assert.strictEqual(kit.fonts.heading, 'Fraunces, Georgia, serif');
  assert.strictEqual(kit.fonts.headline, 'Fraunces, Georgia, serif');
  console.log('   OK');
}

console.log('3) applyKitToDesign writes tokens + brandKitId…');
{
  const { BrandKitsUI, state } = loadBrandKitsUI();
  const ok = BrandKitsUI.applyKitToDesign({
    id: 'kit-99',
    label: 'Night',
    colors: { accent: '#0a0a0a', pageBg: '#111111', headline: '#fafafa', body: '#bbbbbb', border: '#333333' },
    fonts: { headline: 'Geist, sans-serif', body: 'IBM Plex Sans, sans-serif' },
  });
  assert.ok(ok);
  assert.strictEqual(state.brandKitId, 'kit-99');
  assert.strictEqual(state.brandKitLabel, 'Night');
  assert.strictEqual(state.tokens.colors['--color-accent'], '#0a0a0a');
  assert.strictEqual(state.tokens.colors['--color-surface'], '#111111');
  assert.strictEqual(state.tokens.colors['--color-text-primary'], '#fafafa');
  assert.strictEqual(state.tokens.typography['--font-heading'], 'Geist, sans-serif');
  assert.strictEqual(state.tokens.typography['--font-body'], 'IBM Plex Sans, sans-serif');
  console.log('   OK');
}

console.log('4) tokens strip markup…');
{
  const { BrandKitsUI, state } = loadBrandKitsUI();
  state.brandKitLabel = 'Acme';
  state.brandKitId = 'kit-1';
  const html = BrandKitsUI.renderTokensStrip();
  assert.ok(html.includes('bk-tokens-strip'));
  assert.ok(html.includes('Manage kits'));
  assert.ok(html.includes('Save current'));
  assert.ok(html.includes('Active: Acme'));
  console.log('   OK');
}

console.log('5) wired into editor scripts…');
{
  const scripts = fs.readFileSync(path.join(root, 'scripts/editor-scripts.js'), 'utf8');
  assert.ok(scripts.includes('js/brand-kits-ui.js'), 'editor-scripts lists brand-kits-ui');
  const spineIdx = scripts.indexOf('js/more-spine.js');
  const bkIdx = scripts.indexOf('js/brand-kits-ui.js');
  const panelIdx = scripts.indexOf('js/panel.js');
  assert.ok(spineIdx >= 0 && bkIdx > spineIdx && panelIdx > bkIdx, 'order: spine → brand-kits → panel');
  console.log('   OK');
}

console.log('6) hydrateOnOpen applies live kit…');
(/** Initialize the test brand kits ui module in its private scope. Accesses filesystem data. */ async function () {
  const code = fs.readFileSync(path.join(root, 'js/brand-kits-ui.js'), 'utf8');
  const state2 = {
    tokens: { colors: {}, typography: {} },
    brandKitId: 'kit-live',
    brandKitLabel: '',
    selectedElementId: null,
  };
  const sandbox = {
    window: {},
    document: {
      createElement: /** Create element. Returns an object containing style, appendChild, addEventListener, querySelectorAll, querySelector, remove. */ function () {
        return { style: {}, appendChild: /** Append child. */ function () {}, addEventListener: /** Add event listener. */ function () {}, querySelectorAll: /** Compute query selector all. Returns an array. */ function () { return []; }, querySelector: /** Compute query selector. */ function () { return null; }, remove: /** Remove the supplied value. */ function () {} };
      },
      head: { appendChild: /** Append child. */ function () {} },
      body: { appendChild: /** Append child. */ function () {} },
    },
    console,
    State: {
      get: /** Read k. Returns k from state2. */ function (k) { return state2[k]; },
      set: /** Set k and v. */ function (k, v) { state2[k] = v; },
      getElement: /** Read element. */ function () { return null; },
    },
    moreSpine: {
      init: /** Initialize the supplied value. */ function () {},
      getBrandKit: /** Read brand kit. Returns an object containing id, label, colors, fonts. */ async function (id) {
        assert.strictEqual(id, 'kit-live');
        return {
          id: 'kit-live',
          label: 'Live Kit',
          colors: { accent: '#abcdef', surface: '#101010', text: '#eeeeee', textSecondary: '#aaaaaa', border: '#333333' },
          fonts: { heading: 'Geist', body: 'Inter' },
        };
      },
      listBrandKits: /** Compute list brand kits. Returns an array. */ async function () { return []; },
      recordColor: /** Record color. */ function () {},
      recordFont: /** Record font. */ function () {},
    },
  };
  sandbox.window.document = sandbox.document;
  vm.runInNewContext(code, sandbox);
  const UI = sandbox.BrandKitsUI || sandbox.window.BrandKitsUI;
  const ok = await UI.hydrateOnOpen('kit-live');
  assert.ok(ok);
  assert.strictEqual(state2.brandKitId, 'kit-live');
  assert.strictEqual(state2.brandKitLabel, 'Live Kit');
  assert.strictEqual(state2.tokens.colors['--color-accent'], '#abcdef');
  assert.strictEqual(state2.tokens.typography['--font-heading'], 'Geist');
  console.log('   OK');
  console.log('test-brand-kits-ui: ok');
})().catch(/** Handle a rejected test brand kits ui operation; run process.exit. */ function (err) {
  console.error(err);
  process.exit(1);
});
