#!/usr/bin/env node
'use strict';

/**
 * Wall 4: image optimize + IndexedDB autosave wiring.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');

// ── Source presence ──────────────────────────────────────────────
const optSrc = fs.readFileSync(path.join(root, 'js/image-optimize.js'), 'utf8');
const storeSrc = fs.readFileSync(path.join(root, 'js/local-store.js'), 'utf8');
const uiSrc = fs.readFileSync(path.join(root, 'js/ui.js'), 'utf8');
const canvasSrc = fs.readFileSync(path.join(root, 'js/canvas.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'app.html'), 'utf8');
const boot = require('./editor-scripts');
const scripts = require('./editor-scripts');

assert(optSrc.includes('optimizeImageFile'), 'image-optimize exports optimizeImageFile');
assert(storeSrc.includes('indexedDB'), 'local-store uses indexedDB');
assert(uiSrc.includes('LocalStore.set'), 'ui autosave writes IndexedDB');
assert(uiSrc.includes('LS_MIRROR_MAX_BYTES'), 'ui keeps small LS mirror');
assert(!uiSrc.includes('LS_MAX_BYTES'), 'hard 4.8MB block removed');
assert(canvasSrc.includes('ImageOptimize.optimizeImageFile'), 'canvas import optimizes');
assert(boot.indexOf('js/canvas-recovery.js') >= 0 && boot.indexOf('js/canvas-recovery.js') < boot.indexOf('js/ui.js'), 'recovery module loads before the UI adapter');
assert(boot.includes('js/local-store.js'), 'editor boot list loads local-store');
assert(boot.includes('js/image-optimize.js'), 'editor boot list loads image-optimize');
assert(html.includes('MORE_EDITOR_SCRIPTS'), 'app.html defers editor scripts to the boot list');
assert(scripts.includes('js/local-store.js'), 'editor-scripts lists local-store');
assert(scripts.includes('js/image-optimize.js'), 'editor-scripts lists image-optimize');

// ── Optimize with stub canvas (node) ─────────────────────────────
/** Load optimize. Returns image optimize from sandbox. */
function loadOptimize() {
  class FakeCanvas {
    /** Function Object() { [native code] } the supplied value. */ constructor() { this.width = 0; this.height = 0; }
    /** Read context. Returns an object containing drawImage. */ getContext() {
      return {
        /** Draw image. */ drawImage() {},
      };
    }
    /** Convert to data url. */ toDataURL(mime) {
      // Tiny fake payload
      if (mime === 'image/webp') return 'data:image/webp;base64,AAAA';
      return 'data:image/jpeg;base64,AAAA';
    }
  }
  class FakeImage {
    /** Function Object() { [native code] } the supplied value. */ constructor() {
      this.naturalWidth = 4000;
      this.naturalHeight = 3000;
      this.width = 4000;
      this.height = 3000;
    }
    /** Compute src. */ set src(v) {
      this._src = v;
      setTimeout(/** Defer this.onload until this scheduled callback. */ () => this.onload && this.onload(), 0);
    }
    /** Compute src. Returns src from this. */ get src() { return this._src; }
  }
  class FakeFileReader {
    /** Read as data url. */ readAsDataURL() {
      const self = this;
      setTimeout(/** Defer repeat and self.onload until this scheduled callback. */ () => {
        self.result = 'data:image/jpeg;base64,' + 'A'.repeat(8000);
        if (self.onload) self.onload({ target: self });
      }, 0);
    }
  }
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    document: {
      /** Create element. Returns an object. */ createElement(tag) {
        if (tag === 'canvas') return new FakeCanvas();
        return {};
      },
    },
    Image: FakeImage,
    FileReader: FakeFileReader,
    globalThis: {},
  };
  sandbox.window = sandbox;
  vm.runInNewContext(optSrc + '\nthis.ImageOptimize = ImageOptimize;', sandbox);
  return sandbox.ImageOptimize;
}

(/** Initialize the test image autosave module in its private scope. */ async () => {
  const IO = loadOptimize();

  // Drive decode via data-URL string (avoids FileReader quirks in vm)
  const bigJpeg = 'data:image/jpeg;base64,' + Buffer.alloc(6000, 1).toString('base64');
  const result = await IO.optimizeImageSource(bigJpeg);
  assert.strictEqual(result.width, 2048, 'long edge capped to 2048');
  assert.strictEqual(result.height, 1536, 'aspect preserved');
  assert.ok(result.dataUrl.startsWith('data:image/'), 'returns data URL');
  assert.ok(!result.skipped, 'large image was re-encoded');

  const svg = await IO.optimizeImageSource('data:image/svg+xml;base64,PHN2Zy4uLj4=');
  assert.ok(svg.skipped, 'svg skipped');

  console.log('test-image-autosave: ok');
})().catch(/** Handle a rejected test image autosave operation; run process.exit. */ err => {
  console.error(err);
  process.exit(1);
});
