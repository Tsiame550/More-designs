/**
 * test-motion-timeline.js — Timeline model + CSS compile for Design motion.
 */
'use strict';

const assert = require('assert');
const path = require('path');
const fs = require('fs');

const MotionTimeline = require('../js/motion-timeline.js');
const MotionCompile = require('../js/motion-compile.js');

// Minimal MotionPresets stub for expandPreset lookups in tests
globalThis.MotionTimeline = MotionTimeline;
globalThis.MotionCompile = MotionCompile;
globalThis.MotionPresets = {
  get: /** Read id. Returns an object containing id, duration, category, protoAnimation, protoDuration. */ function (id) {
    const durations = {
      'fade-in': 400,
      'fade-in-up': 500,
      'hover-lift': 200,
      'bounce-in': 650,
    };
    if (!durations[id] && !MotionTimeline.PRESET_EXPAND[id]) return null;
    return {
      id: id,
      duration: durations[id] || 500,
      category: id.indexOf('hover') === 0 ? 'hover' : (id.indexOf('out') >= 0 ? 'exit' : 'entrance'),
      protoAnimation: 'fade',
      protoDuration: 300,
    };
  },
};

console.log('1) expandPreset fade-in-up…');
const up = MotionTimeline.expandPreset('fade-in-up');
assert.ok(up);
assert.strictEqual(up.trigger, 'load');
assert.strictEqual(up.fromPreset, 'fade-in-up');
assert.ok(up.tracks.some(/** Check t.prop against opacity. */ function (t) { return t.prop === 'opacity'; }));
assert.ok(up.tracks.some(/** Check t.prop against y. */ function (t) { return t.prop === 'y'; }));
const y = up.tracks.find(/** Check t.prop against y. */ function (t) { return t.prop === 'y'; });
assert.strictEqual(y.keyframes[0].v, 16);
assert.strictEqual(y.keyframes[y.keyframes.length - 1].v, 0);
console.log('   OK');

console.log('2) legacy motionPreset → ensureMotion…');
const legacy = { id: 'el1', label: 'Hero', motionPreset: 'fade-in', motionDuration: 400, motionTrigger: 'load' };
const ensured = MotionTimeline.ensureMotion(legacy);
assert.ok(ensured);
assert.ok(legacy.motion);
assert.strictEqual(legacy.motion.fromPreset, 'fade-in');
assert.ok(MotionCompile.cssPropLines(legacy).some(/** Test the text against this pattern. */ function (l) { return /animation:/.test(l); }));
const pageCss = MotionCompile.collectPageCSS({ el1: legacy }, /** Complete MotionCompile.collectPageCSS; build the formatted text. */ function (el) {
  return 'sv-hero';
});
assert.ok(pageCss.indexOf('@keyframes') >= 0);
assert.ok(pageCss.indexOf('sv-m-') >= 0 || pageCss.indexOf('opacity') >= 0);
console.log('   OK');

console.log('3) multi-track compile → opacity + transform…');
const custom = MotionTimeline.normalizeMotion({
  trigger: 'load',
  ease: 'smooth',
  tracks: [
    { prop: 'opacity', durationMs: 600, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] },
    { prop: 'x', durationMs: 600, keyframes: [{ t: 0, v: -24 }, { t: 1, v: 0 }] },
    { prop: 'scale', durationMs: 600, keyframes: [{ t: 0, v: 0.9 }, { t: 1, v: 1 }] },
  ],
});
const el2 = { id: 'el2', label: 'Card', motion: custom };
const kf = MotionCompile.buildKeyframes(custom, 'sv-m-card-el2');
assert.ok(kf.indexOf('@keyframes sv-m-card-el2') >= 0);
assert.ok(kf.indexOf('opacity:') >= 0);
assert.ok(kf.indexOf('transform:') >= 0);
assert.ok(kf.indexOf('translateX') >= 0);
assert.ok(kf.indexOf('scale(') >= 0);
console.log('   OK');

console.log('4) inView / click runtime vs load / hover…');
const inViewEl = {
  id: 'el3',
  label: 'Block',
  motion: MotionTimeline.normalizeMotion({
    trigger: 'inView',
    tracks: [{ prop: 'opacity', durationMs: 400, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] }],
  }),
};
assert.ok(MotionCompile.pageNeedsRuntime({ el3: inViewEl }));
assert.ok(MotionCompile.motionDataAttr(inViewEl).indexOf('inView') >= 0);
assert.ok(MotionCompile.runtimeScript().indexOf('IntersectionObserver') >= 0);
assert.ok(MotionCompile.cssPropLines(inViewEl).some(/** Test the text against this pattern. */ function (l) { return /paused/.test(l); }));

const hoverEl = {
  id: 'el4',
  label: 'Btn',
  motion: MotionTimeline.expandPreset('hover-lift'),
};
assert.strictEqual(hoverEl.motion.trigger, 'hover');
assert.ok(!MotionCompile.pageNeedsRuntime({ el4: hoverEl }));
assert.strictEqual(MotionCompile.motionDataAttr(hoverEl), '');
const hoverCss = MotionCompile.cssForElement(hoverEl, 'sv-btn');
assert.ok(hoverCss.indexOf(':hover') >= 0);

const loadOnly = { el1: legacy };
assert.ok(!MotionCompile.pageNeedsRuntime(loadOnly));
console.log('   OK');

console.log('5) markCustom clears fromPreset; add/remove track…');
let m = MotionTimeline.expandPreset('fade-in');
assert.strictEqual(m.fromPreset, 'fade-in');
m = MotionTimeline.addTrack(m, 'blur');
assert.strictEqual(m.fromPreset, null);
assert.ok(m.tracks.some(/** Check t.prop against blur. */ function (t) { return t.prop === 'blur'; }));
const blurId = m.tracks.find(/** Check t.prop against blur. */ function (t) { return t.prop === 'blur'; }).id;
m = MotionTimeline.removeTrack(m, blurId);
assert.ok(!m.tracks.some(/** Check t.prop against blur. */ function (t) { return t.prop === 'blur'; }));
console.log('   OK');

console.log('6) boot list loads timeline + compile before presets…');
const boot = require('./editor-scripts');
const iTl = boot.indexOf('js/motion-timeline.js');
const iCp = boot.indexOf('js/motion-compile.js');
const iPr = boot.indexOf('js/motion-presets.js');
assert.ok(iTl >= 0 && iCp >= 0 && iPr >= 0);
assert.ok(iTl < iCp && iCp < iPr);
const appHtml = fs.readFileSync(path.join(__dirname, '../app.html'), 'utf8');
assert.ok(appHtml.indexOf('Presets expand into a timeline') >= 0);
console.log('   OK');

console.log('7) applyMotionPatch + clear…');
const patch = MotionTimeline.applyMotionPatch(MotionTimeline.expandPreset('bounce-in'), 'bounce-in');
assert.strictEqual(patch.motionPreset, 'bounce-in');
assert.ok(patch.motion.tracks.length >= 1);
const cleared = MotionTimeline.clearMotionPatch();
assert.strictEqual(cleared.motion, null);
assert.strictEqual(cleared.motionPreset, null);
console.log('   OK');

console.log('8) keyframe add/remove + delay + scrub…');
let kfM = MotionTimeline.expandPreset('fade-in-up');
kfM = MotionTimeline.addKeyframe(kfM, kfM.tracks[0].id, 0.5, 0.4);
assert.ok(kfM.tracks[0].keyframes.some(/** Check math.abs against 0.001 and check k.v against 0.4. */ function (k) { return Math.abs(k.t - 0.5) < 0.001 && k.v === 0.4; }));
assert.strictEqual(kfM.fromPreset, null);
const sum = MotionTimeline.scrubSummary(kfM, 0.5);
assert.ok(sum.indexOf('opacity') >= 0);
kfM = MotionTimeline.updateTrack(kfM, kfM.tracks[0].id, { delayMs: 120 });
assert.strictEqual(kfM.tracks[0].delayMs, 120);
const lines = MotionCompile.cssPropLines({ id: 'd1', label: 'D', motion: kfM });
assert.ok(lines.some(/** Test the text against this pattern. */ function (l) { return /animation:/.test(l); }));
// Delay is baked into span (duration grows), not a separate animation-delay token
assert.ok(MotionCompile.totalSpanMs(kfM) >= 120 + 400);
kfM = MotionTimeline.removeKeyframe(kfM, kfM.tracks[0].id, 0.5);
assert.ok(!kfM.tracks[0].keyframes.some(/** Check math.abs against 0.001. */ function (k) { return Math.abs(k.t - 0.5) < 0.001; }));
console.log('   OK');

console.log('9) codegen page string contains keyframes + class rule…');
const CodeGenSrc = fs.readFileSync(path.join(__dirname, '../js/codegen.js'), 'utf8');
assert.ok(CodeGenSrc.indexOf('MotionCompile.collectPageCSS') >= 0);
assert.ok(CodeGenSrc.indexOf('MotionCompile.runtimeScript') >= 0);
assert.ok(CodeGenSrc.indexOf('motionAttr') >= 0);
// Simulate page CSS assembly the way codegen does
const pageEl = {
  id: 'hero1',
  label: 'Hero',
  motion: MotionTimeline.expandPreset('fade-in-up'),
};
const clsName = 'sv-hero';
const propLines = MotionCompile.cssPropLines(pageEl);
const pageBundle = MotionCompile.collectPageCSS({ hero1: pageEl }, /** Complete MotionCompile.collectPageCSS; reuse cls name. */ function () { return clsName; });
assert.ok(propLines.some(/** Test the text against this pattern. */ function (l) { return /animation:/.test(l); }));
assert.ok(pageBundle.indexOf('@keyframes') >= 0);
assert.ok(pageBundle.indexOf('opacity') >= 0 || pageBundle.indexOf('transform') >= 0);
const fakePage = '<style>\n' + pageBundle + '\n.' + clsName + '{\n  ' + propLines.join('\n  ') + '\n}\n</style>';
assert.ok(fakePage.indexOf('@keyframes') >= 0);
assert.ok(fakePage.indexOf('animation:') >= 0);
console.log('   OK');

console.log('10) per-track delay bake + reduced-motion…');
const delayed = MotionTimeline.normalizeMotion({
  trigger: 'load',
  ease: 'ease',
  tracks: [
    { prop: 'opacity', delayMs: 0, durationMs: 400, keyframes: [{ t: 0, v: 0 }, { t: 1, v: 1 }] },
    { prop: 'y', delayMs: 200, durationMs: 400, keyframes: [{ t: 0, v: 20 }, { t: 1, v: 0 }] },
  ],
});
assert.strictEqual(MotionCompile.totalSpanMs(delayed), 600);
const atStart = MotionCompile.declsAtAbsolute(delayed, 0);
assert.ok(atStart.indexOf('opacity:0') >= 0);
assert.ok(atStart.indexOf('translateY(20px)') >= 0);
const beforeY = MotionCompile.declsAtAbsolute(delayed, 100 / 600); // 100ms — y still held at start
assert.ok(beforeY.indexOf('translateY(20px)') >= 0);
const afterY = MotionCompile.declsAtAbsolute(delayed, 400 / 600); // 400ms — y halfway (local 0.5)
assert.ok(afterY.indexOf('translateY(10px)') >= 0);
const mid = MotionCompile.declsAtAbsolute(delayed, 0.5);
assert.ok(mid.indexOf('opacity') >= 0);
const kfCss = MotionCompile.buildKeyframes(delayed, 'sv-m-delay-test');
assert.ok(kfCss.indexOf('@keyframes sv-m-delay-test') >= 0);
const short = MotionCompile.cssPropLines({ id: 'x', label: 'X', motion: delayed }).join(' ');
assert.ok(/600ms/.test(short));
assert.ok(!/animation:[^;]*\s200ms\s/.test(short)); // no separate delay token
const withReduce = MotionCompile.collectPageCSS({ x: { id: 'x', label: 'X', motion: delayed } }, /** Complete MotionCompile.collectPageCSS; build the formatted text. */ function () { return 'sv-x'; });
assert.ok(withReduce.indexOf('prefers-reduced-motion') >= 0);
assert.ok(MotionCompile.reducedMotionCSS().indexOf('animation-duration:.01ms') >= 0);
console.log('   OK');

console.log('11) sibling stagger across selection…');
const sibs = [
  { id: 'a', label: 'A', x: 200, y: 100 },
  { id: 'b', label: 'B', x: 40, y: 100 },
  { id: 'c', label: 'C', x: 40, y: 40 },
];
const staggered = MotionTimeline.staggerElements(sibs, 80, { template: 'fade-in-up' });
assert.strictEqual(staggered.length, 3);
// position order: C (y40), then B (y100,x40), then A (y100,x200)
assert.strictEqual(staggered[0].id, 'c');
assert.strictEqual(staggered[1].id, 'b');
assert.strictEqual(staggered[2].id, 'a');
assert.strictEqual(staggered[0].delayMs, 0);
assert.strictEqual(staggered[1].delayMs, 80);
assert.strictEqual(staggered[2].delayMs, 160);
assert.ok(staggered[2].patch.motion.tracks.every(/** Check t.delay ms against 160. */ function (t) { return t.delayMs === 160; }));
const bySelection = MotionTimeline.staggerElements(sibs, 50, { order: 'selection', template: 'fade-in' });
assert.strictEqual(bySelection[0].id, 'a');
assert.strictEqual(bySelection[0].delayMs, 0);
assert.strictEqual(bySelection[2].delayMs, 100);
assert.strictEqual(MotionTimeline.staggerElements([sibs[0]], 80).length, 0);

const fromEnd = MotionTimeline.staggerElements(sibs, 100, { order: 'selection', from: 'end', template: 'fade-in' });
assert.strictEqual(fromEnd[0].delayMs, 200);
assert.strictEqual(fromEnd[2].delayMs, 0);

const easeOut = MotionTimeline.staggerElements(sibs, 100, {
  order: 'selection', curve: 'easeOut', template: 'fade-in',
});
assert.strictEqual(easeOut[0].delayMs, 0);
assert.ok(easeOut[1].delayMs > 50); // easeOut front-loads progress → mid delay > linear 100? 
// linear mid=100; easeOut(0.5)=1-(0.5)^2=0.75 → 150
assert.strictEqual(easeOut[1].delayMs, 150);
assert.strictEqual(easeOut[2].delayMs, 200);

const center = MotionTimeline.staggerElements(sibs, 100, {
  order: 'selection', from: 'center', template: 'fade-in',
});
assert.strictEqual(center[1].delayMs, 0); // middle starts first
assert.ok(center[0].delayMs > 0 && center[2].delayMs > 0);

const horiz = MotionTimeline.staggerElements(sibs, 40, {
  order: 'position', axis: 'horizontal', template: 'fade-in',
});
assert.strictEqual(horiz[0].id, 'b'); // x=40,y=100 vs c x=40,y=40 — horizontal: x then y → b and c same x, c first by y
assert.ok(horiz[0].id === 'c' || horiz[0].id === 'b');

const force = MotionTimeline.staggerElements([
  Object.assign({}, sibs[0], { motion: MotionTimeline.expandPreset('fade-in') }),
  Object.assign({}, sibs[1], { motion: MotionTimeline.expandPreset('scale-in') }),
], 80, { order: 'selection', forceTemplate: true, template: 'bounce-in' });
assert.ok(force[0].patch.motion.tracks.some(/** Check t.prop against scale. */ function (t) { return t.prop === 'scale'; }));

const html = fs.readFileSync(path.join(__dirname, '../js/motion-presets.js'), 'utf8');
assert.ok(html.indexOf('motion-stagger-apply') >= 0);
assert.ok(html.indexOf('staggerElements') >= 0);
assert.ok(html.indexOf('motion-stagger-curve') >= 0);
assert.ok(html.indexOf('motion-stagger-from') >= 0);
assert.ok(html.indexOf('Canvas.replayMotion') >= 0);

const canvasSrc = fs.readFileSync(path.join(__dirname, '../js/canvas.js'), 'utf8');
assert.ok(canvasSrc.indexOf('function replayMotion') >= 0);
assert.ok(canvasSrc.indexOf('_syncAllMotionMarkers') >= 0);
assert.ok(canvasSrc.indexOf('sv-motion-badge') >= 0);

const elCss = fs.readFileSync(path.join(__dirname, '../css/canvas-elements.css'), 'utf8');
assert.ok(elCss.indexOf('.canvas-element.has-motion') >= 0);
console.log('   OK');

console.log('test-motion-timeline: ok');
