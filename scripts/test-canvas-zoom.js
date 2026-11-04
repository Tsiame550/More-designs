/**
 * test-canvas-zoom.js — Zoom shell dimension math for design canvas
 * Run: node scripts/test-canvas-zoom.js
 */
'use strict';

let passed = 0;
let failed = 0;

/** Check cond and msg. */
function assert(cond, msg) {
  if (cond) { passed++; return; }
  failed++;
  console.error('FAIL:', msg);
}

/** Compute shell size. Returns an object containing frameW, frameH, shellW, shellH. */
function shellSize(fw, fh, zoomPct, pad) {
  const scale = zoomPct / 100;
  const scaledW = Math.round(fw * scale);
  const scaledH = Math.round(fh * scale);
  return {
    frameW: scaledW + pad * 2,
    frameH: scaledH + pad * 2,
    shellW: scaledW,
    shellH: scaledH,
  };
}

/** Compute scroll for center. Returns an object containing left, top. */
function scrollForCenter(frameW, frameH, vpW, vpH) {
  return {
    left: Math.max(0, (frameW - vpW) / 2),
    top: Math.max(0, (frameH - vpH) / 2),
  };
}

const PAD = 600;
const at40 = shellSize(1440, 900, 40, PAD);
assert(at40.shellW === 576, '40% zoom shell width');
assert(at40.shellH === 360, '40% zoom shell height');
assert(at40.frameW === at40.shellW + PAD * 2, 'frame includes padding');

const center = scrollForCenter(at40.frameW, at40.frameH, 1200, 800);
assert(center.left > 0, 'centered scroll has horizontal offset when frame wider than viewport');

const at100 = shellSize(1440, 900, 100, PAD);
assert(at100.shellW === 1440, '100% zoom shell width');

console.log('\nCanvas zoom tests: ' + passed + ' passed, ' + failed + ' failed');
process.exit(failed > 0 ? 1 : 0);
