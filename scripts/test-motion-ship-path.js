/**
 * test-motion-ship-path.js — LCR / ZIP / deploy parity for click+inView motion.
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const MotionTimeline = require('../js/motion-timeline.js');
const MotionCompile = require('../js/motion-compile.js');

globalThis.MotionTimeline = MotionTimeline;
globalThis.MotionCompile = MotionCompile;

/** Mirror export-zip contract: motion runtime lands in interactions.js even with no proto links. */
function buildInteractionsLikeExport(pageSnapshots) {
  const needsMotion = pageSnapshots.some(/** Compute page needs runtime. */ function (pg) {
    return MotionCompile.pageNeedsRuntime(pg.elements);
  });
  const parts = [];
  if (needsMotion) {
    parts.push('/** more export — element motion triggers (click / inView) */\n' + MotionCompile.runtimeScript());
  }
  if (needsMotion) return parts.join('\n\n');
  return '// No proto link interactions defined\n';
}

console.log('1) page HTML shape: CSS + data attr + runtime…');
const motion = MotionTimeline.normalizeMotion({
  trigger: 'inView',
  tracks: [
    { prop: 'opacity', durationMs: 400, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] },
  ],
});
const el = { id: 'hero-1', label: 'Hero', motion: motion };
assert.ok(MotionCompile.pageNeedsRuntime({ 'hero-1': el }));
assert.ok(MotionCompile.motionDataAttr(el).indexOf('inView') >= 0);
const runtime = MotionCompile.runtimeScript();
assert.ok(runtime.indexOf('IntersectionObserver') >= 0);
const pageCss = MotionCompile.collectPageCSS({ 'hero-1': el }, /** Complete MotionCompile.collectPageCSS; build the formatted text. */ function () { return 'sv-hero'; });
assert.ok(pageCss.indexOf('@keyframes') >= 0);
assert.ok(pageCss.indexOf('sv-motion-play') >= 0);
assert.ok(pageCss.indexOf('prefers-reduced-motion') >= 0);
console.log('   OK');

console.log('2) export-zip source wires MotionCompile into interactions…');
const zipSrc = fs.readFileSync(path.join(root, 'js/export-zip.js'), 'utf8');
assert.ok(zipSrc.indexOf('_projectNeedsMotionRuntime') >= 0);
assert.ok(zipSrc.indexOf('MotionCompile.runtimeScript') >= 0);
assert.ok(zipSrc.indexOf('element motion triggers') >= 0);
console.log('   OK');

console.log('3) interactions include runtime for inView; skip for load-only…');
const snap = [{ id: 'p1', slug: 'home', elements: { 'hero-1': el } }];
const interactions = buildInteractionsLikeExport(snap);
assert.ok(interactions.indexOf('IntersectionObserver') >= 0);
assert.ok(interactions.indexOf('data-sv-motion-trigger') >= 0);

const loadOnly = {
  id: 'a',
  label: 'A',
  motion: MotionTimeline.normalizeMotion({
    trigger: 'load',
    tracks: [{ prop: 'opacity', durationMs: 300, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] }],
  }),
};
assert.ok(!MotionCompile.pageNeedsRuntime({ a: loadOnly }));
const noRt = buildInteractionsLikeExport([{ id: 'p1', slug: 'home', elements: { a: loadOnly } }]);
assert.ok(noRt.indexOf('IntersectionObserver') < 0);
console.log('   OK');

console.log('4) canvas-preview keeps generatePage HTML (motion CSS + runtime)…');
const previewSrc = fs.readFileSync(path.join(root, 'js/canvas-preview.js'), 'utf8');
assert.ok(previewSrc.indexOf("CodeGen.generatePage('html')") >= 0);
assert.ok(previewSrc.indexOf('_iframe.srcdoc = full') >= 0);
console.log('   OK');

console.log('5) codegen emits motionAttr + runtime in page HTML…');
const cg = fs.readFileSync(path.join(root, 'js/codegen.js'), 'utf8');
assert.ok(cg.indexOf('motionAttr(el)') >= 0);
assert.ok(cg.indexOf('MotionCompile.runtimeScript') >= 0);
assert.ok(cg.indexOf('pageNeedsRuntime') >= 0);
console.log('   OK');

console.log('6) click trigger also needs runtime in ZIP path…');
const clickEl = {
  id: 'btn-1',
  label: 'CTA',
  motion: MotionTimeline.normalizeMotion({
    trigger: 'click',
    tracks: [{ prop: 'scale', durationMs: 280, keyframes: [{ t: 0, v: 1 }, { t: 1, v: 1.05 }] }],
  }),
};
assert.ok(MotionCompile.pageNeedsRuntime({ 'btn-1': clickEl }));
assert.ok(MotionCompile.motionDataAttr(clickEl).indexOf('click') >= 0);
const clickIx = buildInteractionsLikeExport([{ id: 'p1', slug: 'home', elements: { 'btn-1': clickEl } }]);
assert.ok(clickIx.indexOf('click') >= 0);
console.log('   OK');

console.log('7) load animation name matches @keyframes…');
const loadEl = {
  id: 'hero-1',
  label: 'Hero',
  motion: MotionTimeline.normalizeMotion({
    trigger: 'load',
    tracks: [{ prop: 'opacity', durationMs: 400, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] }],
  }),
};
const loadCls = 'sv-hero-hero-1';
const loadLines = MotionCompile.cssPropLines(loadEl, loadCls).join(' ');
const loadPage = MotionCompile.collectPageCSS({ 'hero-1': loadEl }, /** Complete MotionCompile.collectPageCSS; reuse load cls. */ function () { return loadCls; });
const animMatch = loadLines.match(/animation:([^\s]+)/);
assert.ok(animMatch, 'cssPropLines emits animation');
assert.ok(loadPage.indexOf('@keyframes ' + animMatch[1]) >= 0, 'keyframes use the same name');
console.log('   OK');

console.log('8) entrance + hover both compile (settle so hover can play)…');
globalThis.MotionPresets = {
  get: /** Read id. */ function (id) {
    if (id === 'hover-lift') {
      return {
        id: 'hover-lift', name: 'Lift', category: 'hover', duration: 200,
        keyframes: '', rule: /** Compute rule. */ function () { return 'transition:transform 200ms ease;'; },
        hoverRule: 'transform:translateY(-4px);',
      };
    }
    if (id === 'fade-in') {
      return { id: 'fade-in', name: 'Fade in', category: 'entrance', duration: 400 };
    }
    return null;
  },
  resolveApplied: /** Resolve applied. */ function (el) { return el.motionPresets || []; },
  cssForElementLegacy: /** Compute css for element legacy. */ function () { return ''; },
};
const bothEl = {
  id: 'card-1',
  label: 'Card',
  motionPresets: ['fade-in', 'hover-lift'],
  motionPreset: 'fade-in',
  motion: MotionTimeline.normalizeMotion({
    trigger: 'load',
    fromPreset: 'fade-in',
    fillMode: 'both',
    tracks: [{ prop: 'opacity', durationMs: 400, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] }],
  }),
};
assert.ok(MotionCompile.pageNeedsRuntime({ 'card-1': bothEl }), 'entrance+hover needs settle runtime');
assert.ok(MotionCompile.motionDataAttr(bothEl).indexOf('load') >= 0);
const bothCss = MotionCompile.collectPageCSS({ 'card-1': bothEl }, /** Complete MotionCompile.collectPageCSS; build the formatted text. */ function () { return 'sv-card'; });
assert.ok(/:hover/.test(bothCss), 'hover rule present');
assert.ok(/sv-motion-settled/.test(bothCss), 'settle class present');
const bothLines = MotionCompile.cssPropLines(bothEl, 'sv-card').join(' ');
assert.ok(/animation:/.test(bothLines), 'entrance animation on element');
assert.ok(/transition:/.test(bothLines), 'hover transition on element');
assert.ok(/backwards/.test(bothLines), 'entrance releases after play');
const rt = MotionCompile.runtimeScript();
assert.ok(rt.indexOf('sv-motion-settled') >= 0);
console.log('   OK');

console.log('test-motion-ship-path: ok');
