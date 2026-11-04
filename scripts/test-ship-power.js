/**
 * test-ship-power.js — Ship clipboard / selection HTML helpers.
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

console.log('1) ship-power.js loads + exposes API…');
const ShipPower = require('../js/ship-power.js');
assert.equal(typeof ShipPower.buildShipHtml, 'function');
assert.equal(typeof ShipPower.copyShipHtml, 'function');
assert.equal(typeof ShipPower.buildSelectionCss, 'function');
console.log('   OK');

console.log('2) editor boot list wires ship-power after codegen…');
const boot = require('./editor-scripts');
const iCode = boot.indexOf('js/codegen.js');
const iShip = boot.indexOf('js/ship-power.js');
assert.ok(iCode >= 0 && iShip > iCode, 'ship-power must load after codegen');
console.log('   OK');

console.log('3) buildShipHtml with mocked CodeGen…');
globalThis.CodeGen = {
  getRaw: /** Read raw. */ function (lang, id) {
    if (lang === 'css') return '.' + id + '{color:red;}';
    if (lang === 'html') return '<div class="' + id + '">Hi</div>';
    if (lang === 'react') return 'export function X(){return null}';
    return '';
  },
};
globalThis.State = {
  getSelectedIds: /** Read selected ids. Returns an array. */ function () { return ['el1']; },
  getLayerOrder: /** Read layer order. Returns an array. */ function () { return ['el1', 'el2']; },
  getAllElements: /** Read all elements. Returns an object containing el1, el2. */ function () {
    return {
      el1: { id: 'el1', label: 'Hero', visible: true },
      el2: { id: 'el2', label: 'Foot', visible: true },
    };
  },
  get: /** Read k. Returns the value selected by the condition. */ function (k) { return k === 'fileName' ? 'Demo Site' : null; },
};

const html = ShipPower.buildShipHtml(['el1']);
assert.ok(html.indexOf('<!DOCTYPE html>') === 0);
assert.ok(html.indexOf('.el1{color:red;}') >= 0);
assert.ok(html.indexOf('<div class="el1">Hi</div>') >= 0);
assert.ok(html.indexOf('Demo Site') >= 0);

const css = ShipPower.buildSelectionCss(['el1']);
assert.ok(css.indexOf('.el1{color:red;}') >= 0);
console.log('   OK');

console.log('4) codegen respects el.htmlTag override…');
const cgSrc = fs.readFileSync(path.join(root, 'js/codegen.js'), 'utf8');
assert.ok(cgSrc.indexOf('el.htmlTag || el.exportTag') >= 0);
assert.ok(cgSrc.indexOf('function semanticTag(type, semantic, el)') >= 0);
console.log('   OK');

console.log('All ship-power checks passed.');
