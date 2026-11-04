/**
 * test-writer-ribbon-icons.js — every ribbon tool has a pink icon mapping.
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'writer.html'), 'utf8');
const Ribbon = require('../js/writer/ribbon-icons.js');

assert.ok(html.indexOf('js/writer/ribbon-icons.js') >= 0, 'ribbon-icons wired in writer.html');
assert.ok(Ribbon.ICONS.paste, 'paste icon');
assert.ok(Ribbon.ICONS.generic, 'fallback icon');

const ribbonStart = html.indexOf('class="wr-ribbon"');
const ribbonEnd = html.indexOf('id="findbar"');
assert.ok(ribbonStart >= 0 && ribbonEnd > ribbonStart);
const ribbon = html.slice(ribbonStart, ribbonEnd);

const cmds = new Set();
ribbon.replace(/data-cmd="([^"]+)"/g, /** Complete ribbon.replace; reuse. */ function (_, c) { cmds.add(c); return _; });
ribbon.replace(/data-intel="([^"]+)"/g, /** Complete ribbon.replace; reuse. */ function (_, c) { cmds.add(c); return _; });

const missing = [];
cmds.forEach(/** Collect this entry in missing. */ function (c) {
  if (c === 'undo' || c === 'redo') return; // screen-reader only
  if (!Ribbon.ICONS[c]) missing.push(c);
});
assert.deepStrictEqual(missing, [], 'missing icons for: ' + missing.join(', '));

const css = fs.readFileSync(path.join(root, 'css/writer.css'), 'utf8');
assert.ok(css.indexOf('.wr-tico') >= 0);
assert.ok(css.indexOf('color:var(--wr-pink)') >= 0 || css.indexOf('color: var(--wr-pink)') >= 0);

console.log('Writer ribbon icons OK —', cmds.size, 'cmds/intel covered');
