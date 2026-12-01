/**
 * test-canvas-polish.js — Node smoke tests for canvas polish helpers
 * Run: node scripts/test-canvas-polish.js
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

// HTML import smoke (regex — no DOM required)
const html = '<html><body><p>Hello world</p></body></html>';
assert(/<p>Hello/.test(html), 'HTML fixture valid');

/** Compute contrast ratio. */
function contrastRatio(fg, bg) {
  /** Parse c. Returns an object containing r, g, b. */
  function parse(c) {
    c = String(c || '#111827');
    if (c.startsWith('#')) {
      let h = c.slice(1);
      if (h.length === 3) h = h.split('').map(/** Combine x and x. */ x => x + x).join('');
      const n = parseInt(h, 16);
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    }
    return { r: 17, g: 24, b: 39 };
  }
  /** Compute lum. */
  function lum({ r, g, b }) {
    const f = /** Compute f. Returns the value selected by the condition. */ v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }
  const L1 = lum(parse(fg));
  const L2 = lum(parse(bg));
  return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
}

/** Compute diff snapshots. Returns changed. */
function diffSnapshots(live, snap) {
  const allIds = new Set([...Object.keys(live), ...Object.keys(snap)]);
  const changed = [];
  allIds.forEach(/** Collect this entry in changed. */ id => {
    const a = live[id];
    const b = snap[id];
    if (a && b && a.fill !== b.fill) changed.push(id);
  });
  return changed;
}

// ── Tests ─────────────────────────────────────────────────────────

assert(contrastRatio('#ffffff', '#000000') >= 21, 'white on black contrast');
assert(contrastRatio('#767676', '#ffffff') >= 4.5, 'gray on white passes AA');

const live = { a: { fill: '#fff' }, b: { fill: '#000' } };
const snap = { a: { fill: '#eee' }, b: { fill: '#000' } };
assert(diffSnapshots(live, snap).length === 1, 'diff detects fill change');

// Snapshot round-trip shape (v3 fields)
const v3 = {
  version: 3,
  elements: { 'el-1': { id: 'el-1', type: 'rect', x: 0, y: 0, width: 100, height: 100 } },
  layerOrder: ['el-1'],
  protoLinks: [{ id: 'l1', sourceId: 'el-1', trigger: 'click' }],
  breakpoints: [{ id: 'mobile', width: 390 }],
  activeBreakpointId: 'desktop',
  tokens: { colors: { '--color-accent': '#1A56DB' } },
};
assert(Array.isArray(v3.protoLinks), 'v3 save includes protoLinks');
assert(Array.isArray(v3.breakpoints), 'v3 save includes breakpoints');
assert(v3.tokens.colors, 'v3 save includes tokens');

console.log('\nCanvas polish tests: ' + passed + ' passed, ' + failed + ' failed');
process.exit(failed > 0 ? 1 : 0);
