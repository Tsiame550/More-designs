/**
 * Icon color and size must be written into the SVG the canvas rasterizes.
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const context = { console, globalThis: {} };
context.globalThis = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, 'js/geometry.js'), 'utf8'), context);
const Geometry = context.Geometry;

const lucide = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>';

const colored = {
  type: 'svg',
  fill: '#ff0000',
  strokeColor: '#111827',
  width: 80,
  height: 40,
  svgContent: lucide,
};
assert.strictEqual(Geometry.iconPaintColor(colored), '#ff0000');
const painted = Geometry.prepareIconSvg(lucide, colored);
assert.ok(painted.includes('stroke="#ff0000"'), painted);
assert.ok(painted.includes('width="80"'), painted);
assert.ok(painted.includes('height="40"'), painted);
assert.ok(!/width="24"/.test(painted), painted);
assert.ok(painted.includes('xmlns="http://www.w3.org/2000/svg"'), painted);

const sized = {
  type: 'svg',
  fill: 'none',
  strokeColor: '#00aa00',
  width: 64,
  height: 64,
  borderWidth: 4,
  svgContent: lucide,
};
assert.strictEqual(Geometry.iconPaintColor(sized), '#00aa00');
const thick = Geometry.prepareIconSvg(lucide, sized);
assert.ok(thick.includes('stroke="#00aa00"'), thick);
assert.ok(thick.includes('width="64"'), thick);
assert.ok(thick.includes('height="64"'), thick);
// 4px stroke on a 64px box, viewBox 24 → 4 * 24/64 = 1.5
assert.ok(thick.includes('stroke-width="1.5"'), thick);

console.log('icon paint ok');
