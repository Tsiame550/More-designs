/**
 * test-freeform-hit-targets.js — Canvas paint overlay must never steal pointer events.
 *
 * Regression: _clearPassthrough() used to set overlay.style.pointerEvents = '',
 * which restored the <canvas> default (auto) and blocked select/drag/resize/dbl-click
 * on freeform .canvas-element hit-targets beneath z-index 4000.
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const canvasJs = fs.readFileSync(path.join(root, 'js/canvas.js'), 'utf8');
const canvasCss = fs.readFileSync(path.join(root, 'css/canvas.css'), 'utf8');
const overlayJs = fs.readFileSync(path.join(root, 'js/canvas-overlay.js'), 'utf8');

console.log('1) overlay init uses pointer-events:none…');
assert.ok(
  /pointer-events:none/.test(overlayJs),
  'canvas-overlay.js must create #canvas-overlay with pointer-events:none'
);
console.log('   OK');

console.log('2) _clearPassthrough restores pointer-events:none (not empty)…');
const clearFn = canvasJs.match(/function _clearPassthrough\(\) \{[\s\S]*?\n  \}/);
assert.ok(clearFn, '_clearPassthrough must exist');
assert.ok(
  /overlay\.style\.pointerEvents\s*=\s*['"]none['"]/.test(clearFn[0]),
  '_clearPassthrough must set pointerEvents to "none"'
);
assert.ok(
  !/overlay\.style\.pointerEvents\s*=\s*['"]['"]/.test(clearFn[0]),
  '_clearPassthrough must not clear pointerEvents to empty string'
);
console.log('   OK');

console.log('3) CSS belt-and-suspenders for #canvas-overlay…');
assert.ok(
  /#canvas-overlay\s*\{[^}]*pointer-events:\s*none/s.test(canvasCss),
  'css/canvas.css must force #canvas-overlay { pointer-events: none }'
);
console.log('   OK');

console.log('test-freeform-hit-targets: ok');
