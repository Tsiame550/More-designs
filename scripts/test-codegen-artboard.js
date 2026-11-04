'use strict';
/**
 * Canvas-faithful generatePage: AL frames + freehand share one absolute artboard.
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.join(__dirname, '..');
global.window = global;
global.State = {
  getAllElements: /** Read all elements. Returns an object containing nav, heroText, cta, logo. */ () => ({
    nav: {
      id: 'nav', type: 'frame', label: 'Nav Bar',
      x: 0, y: 0, width: 1440, height: 72,
      fill: '#fff', visible: true,
      autoLayout: { enabled: true, direction: 'row', gap: 16 },
    },
    heroText: {
      id: 'heroText', type: 'text', label: 'Hero Title',
      x: 80, y: 200, width: 600, height: 64,
      text: 'Design presets everywhere',
      fontSize: 48, textColor: '#111', visible: true,
    },
    cta: {
      id: 'cta', type: 'rect', label: 'Learn more',
      x: 1100, y: 20, width: 120, height: 36,
      fill: '#000', text: 'Learn more', visible: true,
    },
    logo: {
      id: 'logo', type: 'image', label: 'Logo',
      x: 24, y: 16, width: 96, height: 48,
      src: 'https://example.com/logo.png',
      imageFit: 'contain',
      visible: true,
    },
  }),
  getLayerOrder: /** Read layer order. Returns an array. */ () => ['nav', 'heroText', 'cta', 'logo'],
  get: /** Read key. */ (key) => {
    if (key === 'frameWidth') return 1440;
    if (key === 'frameHeight') return 900;
    if (key === 'breakpoints') return [];
    return null;
  },
  getProtoLinks: /** Read proto links. Returns an array. */ () => [],
  getProtoLinksFrom: /** Read proto links from. Returns an array. */ () => [],
};

const code = fs.readFileSync(path.join(root, 'js', 'codegen.js'), 'utf8');
eval(code.replace('const CodeGen', 'global.CodeGen'));
const CodeGen = global.CodeGen;

const out = CodeGen.generatePage('html');
assert.ok(out.includes('class="more-freehand"'), 'artboard wrapper');
assert.ok(!out.match(/<\/section>\s*<div class="more-freehand"/), 'no AL-then-freehand split');
assert.ok(out.includes('left: 80px') && out.includes('top: 200px'), 'hero at canvas coords');
assert.ok(out.includes('left: 1100px') && out.includes('top: 20px'), 'cta at canvas coords');
assert.ok(/left:\s*0;?/.test(out) && /top:\s*0;?/.test(out), 'nav at canvas origin');
assert.ok(out.includes('position: absolute'), 'absolute placement');
assert.ok(/\/\* Hero Title \*\/[\s\S]*?overflow:\s*visible/.test(out), 'text overflow visible');
assert.ok(!/min-width:\s*1440px/.test(out), 'artboard is not locked wider than the window');
assert.ok(out.includes('visualViewport'), 'fits a real browser window, not only an iframe');
assert.ok(out.includes('more-freehand-host'), 'host so scale does not clip corners');
assert.ok(/Nav Bar[\s\S]*overflow:\s*visible/.test(out), 'frames do not clip edge layers');
assert.ok(out.includes('left: 24px') && out.includes('top: 16px'), 'logo at canvas coords');
assert.ok(out.includes('width: 96px') && out.includes('height: 48px'), 'logo keeps its canvas box');
assert.ok(/\.sv-logo-logo img \{[^}]*width:\s*100%;\s*height:\s*100%;\s*object-fit:\s*contain/.test(out), 'logo image fills its box');
console.log('ok — canvas-faithful artboard export');
