/**
 * Smoke tests for geometry.js boolean ops (Node).
 * Run: node scripts/test-geometry.js
 */
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

global.document = undefined;
global.getComputedStyle = /** Compute global.get computed style. Returns an object containing getPropertyValue. */ () => ({ getPropertyValue: /** Read property value. */ () => '' });

const martinezCode = fs.readFileSync(path.join(root, 'js/vendor/martinez-bundle.js'), 'utf8');
new Function(martinezCode + '\nglobalThis.MartinezClipping = MartinezClipping;')();

const geometryCode = fs.readFileSync(path.join(root, 'js/geometry.js'), 'utf8');
eval(geometryCode);

const G = global.Geometry;
let passed = 0;
let failed = 0;

/** Check cond and msg. */
function assert(cond, msg) {
  if (cond) { passed++; return; }
  failed++;
  console.error('FAIL:', msg);
}

/** Compute rect. Returns an object containing id, type, x, y, width, height. */
function rect(x, y, w, h) {
  return { id: 'r', type: 'rect', x, y, width: w, height: h, fill: '#3366cc' };
}

/** Compute ellipse. Returns an object containing id, type, x, y, width, height. */
function ellipse(x, y, w, h) {
  return { id: 'e', type: 'ellipse', x, y, width: w, height: h, fill: '#cc6633' };
}

// Rect paths
const r1 = G.elementToPaths(rect(0, 0, 100, 100));
assert(r1 && r1.length === 1 && r1[0][0].length >= 4, 'rect produces a closed ring');

// Ellipse paths
const e1 = G.elementToPaths(ellipse(50, 25, 100, 50));
assert(e1 && e1[0][0].length >= ELLIPSE_MIN(), 'ellipse produces sampled ring');
/** Compute ellipse min. */
function ELLIPSE_MIN() { return 8; }

// Union rect + ellipse should not be axis-aligned square of combined bbox only
const union = G.booleanElements([rect(0, 0, 100, 100), ellipse(50, 25, 100, 50)], 'union');
assert(union && union.length, 'union returns multipolygon');

const bounds = G.pathsBounds(union);
assert(bounds && bounds.maxX - bounds.minX > 50, 'union has width');

const d = G.multipolygonToPathD(union, bounds.minX, bounds.minY);
assert(d.includes('M') && d.includes('Z'), 'path d string is valid');

// Path should have more than 4 points (not just bbox rectangle)
const pointCount = (d.match(/L/g) || []).length + 1;
assert(pointCount > 6, `union path has curved detail (${pointCount} points), not bbox square`);

// Subtract
const sub = G.booleanElements([rect(0, 0, 100, 100), ellipse(25, 25, 50, 50)], 'subtract');
assert(sub && sub.length, 'subtract returns result');

// Intersect
const ix = G.booleanElements([rect(0, 0, 100, 100), rect(50, 50, 100, 100)], 'intersect');
const ib = G.pathsBounds(ix);
assert(ib && ib.maxX - ib.minX <= 50.5 && ib.maxX - ib.minX >= 49, 'intersect width ~50');

// Round-rect participates in booleans (sampled corners, not axis-aligned box)
const roundRect = { id: 'rr', type: 'rect', x: 0, y: 0, width: 100, height: 60, borderRadius: 18, fill: '#3366cc' };
const rrPath = G.elementToPaths(roundRect);
const rrVerts = rrPath[0][0].length;
assert(rrVerts > 8, `round-rect ring has curved corners (${rrVerts} verts)`);
const rrUnion = G.booleanElements([roundRect, ellipse(40, 10, 80, 40)], 'union');
assert(rrUnion && rrUnion.length, 'round-rect union works');

// Boolean → editable pen (with simplification)
const rawUnion = G.booleanElements([rect(0, 0, 100, 100), ellipse(50, 25, 100, 50)], 'union');
const rawBounds = G.pathsBounds(rawUnion);
const rawPen = G.multipolygonToPen(rawUnion, '#3366cc', rawBounds, { simplify: false });
const penEl = G.multipolygonToPen(union, '#3366cc', bounds);
assert(penEl && penEl.type !== 'svg', 'multipolygonToPen returns pen props');
assert(penEl.points && penEl.points.length > 6, 'pen has outline points');
assert(rawPen.points.length > penEl.points.length, `simplification reduced points (${rawPen.points.length} → ${penEl.points.length})`);
assert(penEl.penClosed, 'pen result is closed');

// Re-boolean pen union result
const penUnion = {
  id: 'pu', type: 'pen', x: penEl.x, y: penEl.y, width: penEl.width, height: penEl.height,
  points: penEl.points, penClosed: true, penEvenOdd: penEl.penEvenOdd, fill: '#3366cc', penFill: '#3366cc',
};
assert(G.canBoolean(penUnion), 'pen boolean result can re-boolean');
const penRe = G.booleanElements([penUnion, rect(penEl.x, penEl.y, 30, 30)], 'union');
assert(penRe && penRe.length, 're-boolean on pen union works');

// canBoolean — closed pen yes, open pen no
const closedPen = {
  id: 'p1', type: 'pen', x: 10, y: 10, width: 80, height: 80, penClosed: true, fill: '#111',
  points: [{ x: 0, y: 0 }, { x: 80, y: 0 }, { x: 80, y: 80 }, { x: 0, y: 80 }],
};
const openPen = { ...closedPen, id: 'p2', penClosed: false };
assert(G.canBoolean(closedPen), 'closed pen can boolean');
assert(!G.canBoolean(openPen), 'open pen cannot boolean');

// line / arrow cannot boolean
const lineEl = { id: 'ln', type: 'line', x: 0, y: 0, width: 100, height: 0, fill: '#111' };
const arrowEl = { id: 'ar', type: 'arrow', x: 0, y: 0, width: 100, height: 40, fill: '#111' };
assert(!G.canBoolean(lineEl), 'line cannot boolean');
assert(!G.canBoolean(arrowEl), 'arrow cannot boolean');

// Export fill-rule: simple pen uses nonzero, compound uses evenodd
const simplePen = {
  id: 'sp', type: 'pen', x: 0, y: 0, width: 50, height: 50, penClosed: true, penEvenOdd: false,
  fill: '#111', penFill: '#111', borderWidth: 0,
  points: [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 50 }, { x: 0, y: 50 }],
};
const simpleExport = G.elementToExportSvg(simplePen);
assert(simpleExport && simpleExport.includes('fill-rule="nonzero"'), 'simple pen export uses nonzero');

const compoundPen = {
  ...simplePen, id: 'cp', penEvenOdd: true,
  points: [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 50 }, { x: 0, y: 50 }, { moveTo: true, x: 15, y: 15 }, { x: 35, y: 15 }, { x: 35, y: 35 }, { x: 15, y: 35 }],
};
const compoundExport = G.elementToExportSvg(compoundPen);
assert(compoundExport && compoundExport.includes('fill-rule="evenodd"'), 'compound pen export uses evenodd');

// Re-boolean: union result stored as svg shape
const unionMp = G.booleanElements([rect(0, 0, 100, 100), ellipse(50, 25, 100, 50)], 'union');
const ub = G.pathsBounds(unionMp);
const unionBuilt = G.multipolygonToSvg(unionMp, '#3366cc', ub);
const unionSvg = {
  id: 'u1', type: 'svg', x: unionBuilt.x, y: unionBuilt.y,
  width: unionBuilt.width, height: unionBuilt.height, fill: '#3366cc',
  svgContent: unionBuilt.svgContent,
};
assert(G.canBoolean(unionSvg), 'existing svg union shape can re-boolean');
const exportSvg = G.elementToExportSvg(unionSvg);
assert(exportSvg && exportSvg.includes('<path'), 'elementToExportSvg returns path markup');
assert(G.svgLooksStrokeIcon({
  type: 'svg', fill: 'none', strokeColor: '#111827',
  svgContent: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>',
}), 'lucide-style svg is detected as a stroke icon');
const lucideExport = G.elementToExportSvg({
  id: 'icon', type: 'svg', x: 0, y: 0, width: 48, height: 48, fill: 'none', strokeColor: '#111',
  svgContent: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>',
});
assert(lucideExport && lucideExport.includes('stroke="currentColor"'), 'stroke icons export original lucide markup');
assert(lucideExport && !/fill="#374151"/.test(lucideExport), 'stroke icons are not converted to filled blobs');
const reUnion = G.booleanElements([unionSvg, rect(ub.minX, ub.minY, 40, 40)], 'union');
assert(reUnion && reUnion.length, 're-boolean union on svg shape works');

console.log(`\nGeometry tests: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
