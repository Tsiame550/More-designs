/* megstudio-thumb.js — Dashboard thumbnail capture for magazine saves */
(function (global) {
  'use strict';

  let libsReady = null;

  function ensureHtml2Canvas() {
    if (libsReady) return libsReady;
    libsReady = new Promise(function (resolve, reject) {
      if (global.html2canvas) { resolve(); return; }
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
    return libsReady;
  }

  async function capturePageThumb(doc, page) {
    if (!page || !global.MegstudioEditor || !global.MegstudioData) return null;
    try {
      await ensureHtml2Canvas();
    } catch (_) {
      return null;
    }
    const p = page || (doc.pages && doc.pages[0]);
    if (!p) return null;
    const stage = document.createElement('div');
    stage.className = 'page-stage';
    stage.style.cssText = 'position:fixed;left:-9999px;top:0;width:' + p.width + 'px;height:' + p.height + 'px;overflow:hidden';
    stage.innerHTML = MegstudioEditor.renderPageInner(p, { doc: doc, preview: true });
    document.body.appendChild(stage);
    try {
      const canvas = await html2canvas(stage, {
        scale: 0.12,
        useCORS: true,
        allowTaint: true,
        backgroundColor: p.background || '#ffffff',
        logging: false,
      });
      return canvas.toDataURL('image/jpeg', 0.72);
    } catch (_) {
      return null;
    } finally {
      stage.remove();
    }
  }

  global.MegstudioThumb = { capturePageThumb: capturePageThumb };
})(typeof window !== 'undefined' ? window : globalThis);
