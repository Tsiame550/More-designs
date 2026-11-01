#!/usr/bin/env node
'use strict';

/**
 * Wall 3: element DOM is hit-target + inner only; selection chrome is shared.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'js/canvas.js'), 'utf8');

assert(!/Selection handles\s*\n\s*\['nw'/.test(src), 'per-element handle loop removed from create path');
assert(src.includes('_ensureSelChrome'), 'shared chrome helper present');
assert(src.includes('sv-sel-chrome'), 'shared chrome id present');
assert(src.includes('_rotatedAabbSize'), 'rotated AABB used when clamping to the artboard');
assert(src.includes('_elBoxTransform'), 'rotated hit-target helper present');
assert(src.includes('transformOrigin'), 'chrome/hit-target rotate around center');
assert(src.includes("inner.className = 'el-inner'"), 'elements still get el-inner');

// New elements should only append el-inner in the create branch (not 8 handles).
const createBlock = src.slice(src.indexOf('function _renderElementNow'), src.indexOf('function _applyAutoLayout'));
assert(!createBlock.includes("className = `sel-handle"), 'create path does not add sel-handle');
assert(!createBlock.includes("className = 'rot-handle'"), 'create path does not add rot-handle');
assert(createBlock.includes("className = 'el-inner'"), 'create path adds el-inner');

const css = fs.readFileSync(path.join(root, 'css/canvas-elements.css'), 'utf8');
assert(css.includes('.sv-sel-chrome'), 'css for shared chrome');
assert(css.includes('.sv-sel-chrome.is-visible .sel-handle'), 'handles visible on chrome');

console.log('test-sel-chrome: ok');
