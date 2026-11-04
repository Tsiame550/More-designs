#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const rafs = [];
/** Create ctx. Returns a new Proxy value. */
function makeCtx() {
  const store = {};
  return new Proxy(store, {
    /** Read t and k. */ get(t, k) {
      if (k in t) return t[k];
      if (k === 'measureText') return /** Build a result with width. */ function () { return { width: 8 }; };
      return /** Use an empty fallback when this callback has no work. */ function () {};
    },
    /** Set t and k and v. */ set(t, k, v) { t[k] = v; return true; },
  });
}

const canvasEl = {
  width: 0,
  height: 0,
  style: {},
  /** Read context. Returns the result of makeCtx. */ getContext() { return makeCtx(); },
};

const document = {
  documentElement: {},
  /** Create element. Returns canvas el. */ createElement() { return canvasEl; },
  /** Read element by id. */ getElementById() { return null; },
};

const surface = {
  offsetWidth: 1440,
  offsetHeight: 2000,
  /** Append child. */ appendChild() {},
};

const elements = {};
const layerOrder = [];
for (let i = 0; i < 500; i++) {
  const id = 'el-' + i;
  elements[id] = {
    id: id,
    type: 'rect',
    x: (i % 25) * 80,
    y: Math.floor(i / 25) * 60,
    width: 40,
    height: 24,
    fill: '#111827',
  };
  layerOrder.push(id);
}

const sandbox = {
  console: console,
  document: document,
  window: { devicePixelRatio: 1 },
  globalThis: {},
  /** Request animation frame. Returns length from rafs. */ requestAnimationFrame(fn) { rafs.push(fn); return rafs.length; },
  State: {
    /** Read the live elements. Returns elements. */ peekElements() { return elements; },
    /** Read layer order. Returns layer order. */ getLayerOrder() { return layerOrder; },
    /** Read selected ids. Returns an array. */ getSelectedIds() { return ['el-0']; },
    /** Read the supplied value. */ get() { return null; },
  },
  Canvas: {
    /** Read viewport bounds. Returns an object containing left, top, right, bottom. */ getViewportBounds() { return { left: -100, top: -100, right: 900, bottom: 700 }; },
  },
};
sandbox.globalThis = sandbox;
sandbox.window.requestAnimationFrame = sandbox.requestAnimationFrame;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/canvas-overlay.js'), 'utf8'), sandbox);

const overlay = sandbox.CanvasOverlay;
assert.equal(typeof overlay.scheduleDirty, 'function');
overlay.init(surface);
overlay.render();
const full = overlay.lastPaint();
assert.equal(full.full, true);
assert.ok(full.drawn > 0 && full.drawn < 500, 'full paint skips off-screen elements, drew ' + full.drawn);

elements['el-0'].x += 8;
overlay.scheduleDirty('el-0');
assert.equal(rafs.length, 1);
rafs.shift()();
const dirty = overlay.lastPaint();
assert.equal(dirty.full, false, 'a single nudge should not repaint the whole canvas');
assert.ok(dirty.drawn < full.drawn, 'dirty paint draws fewer elements than the full frame (' + dirty.drawn + ' vs ' + full.drawn + ')');
assert.ok(dirty.skipped > 100, 'off-screen and untouched elements stay out of the dirty paint');

console.log('overlay dirty paint ok', { full: full.drawn, dirty: dirty.drawn, skipped: dirty.skipped });
