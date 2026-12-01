/**
 * html-import.js — Single HTML / template import pipeline.
 *
 * Rich import (iframe measure, rawPageHtml, bundles) registers from app.html.
 * Fallback: shallow DOM parse + optional preview modal.
 */
const moreHtmlImport = (/** Initialize the html import module in its private scope. */ () => {
  'use strict';

  let _richImporter = null;
  let _bundleImporter = null;
  let _previewFn = null;
  let _applyFn = null;
  let _toastFn = null;

  /** Compute toast. */
  function _toast(msg) {
    if (_toastFn) _toastFn(msg);
    else if (typeof UI !== 'undefined' && UI.showToast) UI.showToast(msg);
  }

  /** Register rich importer. */
  function registerRichImporter(fn) {
    _richImporter = typeof fn === 'function' ? fn : null;
  }

  /** Register bundle importer. */
  function registerBundleImporter(fn) {
    _bundleImporter = typeof fn === 'function' ? fn : null;
  }

  /** Register preview handlers. */
  function registerPreviewHandlers({ showPreview, applyImport, toast } = {}) {
    if (showPreview) _previewFn = showPreview;
    if (applyImport) _applyFn = applyImport;
    if (toast) _toastFn = toast;
  }

  /** Parse template bundle. */
  function parseTemplateBundle(code) {
    if (!code || typeof code !== 'string') return null;
    const trimmed = code.trim();
    if (!trimmed.startsWith('{')) return null;
    try {
      const data = JSON.parse(trimmed);
      // Rows seeded before the more rename still use saviorTemplate.
      if (data && !(data.moreTemplate >= 2) && data.saviorTemplate >= 2) {
        data.moreTemplate = data.saviorTemplate;
      }
      if (data && data.moreTemplate >= 2 && Array.isArray(data.pages) && data.pages.length) {
        return data;
      }
    } catch (_) {}
    return null;
  }

  /** Shallow fallback when rich importer unavailable (dev/offline). */
  function parseHtmlSmart(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const elements = {};
    const layerOrder = [];
    let yOff = 24;

    /** Compute style map. Returns out. */
    function _styleMap(node) {
      const style = node.getAttribute('style') || '';
      const out = {};
      style.split(';').forEach(/** Update out.k from style.split. */ part => {
        const [k, v] = part.split(':').map(/** Trim the supplied value. */ s => s?.trim());
        if (k && v) out[k] = v;
      });
      return out;
    }

    /** Compute tag font. */
    function _tagFont(tag) {
      return { h1: 32, h2: 24, h3: 20, h4: 18, h5: 16, h6: 14 }[tag] || 14;
    }

    /** Walk node and depth and parent flex. Returns id. */
    function walk(node, depth, parentFlex) {
      if (node.nodeType !== 1) return null;
      const tag = node.tagName.toLowerCase();
      if (['script', 'style', 'link', 'meta', 'head', 'noscript'].includes(tag)) return null;

      const id = 'el-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      const st = _styleMap(node);
      const display = st.display || '';
      const isFlex = display.includes('flex') || ['section', 'nav', 'header', 'footer', 'main'].includes(tag);
      const x = 24 + depth * 20;
      const y = yOff;
      const text = Array.from(node.childNodes).filter(/** Check n.node type against 3. */ n => n.nodeType === 3).map(/** Trim the supplied value. */ n => n.textContent.trim()).join(' ').trim();

      let el;
      if (tag === 'img') {
        el = { id, type: 'image', label: node.alt || 'Image', x, y, width: 280, height: 180, src: node.getAttribute('src'), fill: '#E5E7EB', alt: node.alt || '' };
        yOff += 190;
      } else if (text && (!node.children.length || /^h[1-6]$|p|span|a|button|label|li/.test(tag))) {
        const fs = st['font-size'] ? parseFloat(st['font-size']) : _tagFont(tag);
        el = {
          id, type: 'text', label: (text.slice(0, 28) || tag),
          x, y, width: Math.min(480, Math.max(100, text.length * (fs * 0.55))), height: 'auto',
          text, fontSize: fs, fontWeight: /^h[1-3]/.test(tag) ? 700 : 400,
          textColor: st.color || '#111827', fill: 'transparent',
        };
        yOff += Math.max(48, fs * 2);
      } else {
        const h = Math.max(72, 40);
        el = {
          id, type: isFlex || ['section', 'main', 'article'].includes(tag) ? 'frame' : 'rect',
          label: (node.className && String(node.className).slice(0, 24)) || tag,
          x, y, width: parentFlex ? 320 : 360, height: h,
          fill: st['background-color'] || st.background || '#F3F4F6',
          borderRadius: st['border-radius'] ? parseFloat(st['border-radius']) : 8,
        };
        yOff += h + 16;
      }

      elements[id] = el;
      layerOrder.push(id);
      return id;
    }

    Array.from(doc.body.children).forEach(/** Apply walk to this entry. */ c => walk(c, 0, false));
    return { elements, layerOrder };
  }

  /** Import html. Returns an object containing ok, mode, count. Records undo history. */
  async function importHtml(html, { pushHistory = true } = {}) {
    const bundle = parseTemplateBundle(html);
    if (bundle) return importBundle(bundle, { pushHistory });

    if (_richImporter) {
      if (pushHistory && typeof State !== 'undefined' && State.pushHistory) {
        State.pushHistory();
      }
      const run = /** Compute run. */ async () => {
        // One clean slate so a single Undo restores pre-import
        if (typeof State !== 'undefined' && State.clearCanvasSilent) {
          State.clearCanvasSilent();
        }
        if (typeof State !== 'undefined' && State.set) {
          State.set('rawPageHtml', null);
          State.set('rawPageHtmlDirty', false);
          State.set('htmlResponsive', {});
          const pg = State.getActivePage && State.getActivePage();
          if (pg) {
            pg.rawPageHtml = null;
            pg.rawPageHtmlDirty = false;
            pg.htmlResponsive = {};
          }
        }
        await _richImporter(html);
      };
      if (typeof State !== 'undefined' && State.runWithoutHistoryAsync) {
        await State.runWithoutHistoryAsync(run);
      } else {
        await run();
      }
      _toast('Imported HTML template');
      return { ok: true, mode: 'rich' };
    }

    const { elements, layerOrder } = parseHtmlSmart(html);
    if (!layerOrder.length) {
      _toast('No importable elements found');
      return { ok: false, error: 'empty' };
    }

    if (_previewFn && _applyFn) {
      await new Promise(/** Connect completion and rejection for the import html promise. */ resolve => {
        _previewFn('Import HTML', elements, layerOrder, /** Complete _previewFn; run _applyFn and _toast. */ () => {
          _applyFn(elements, layerOrder);
          _toast(`Imported ${layerOrder.length} elements`);
          resolve();
        });
      });
    } else if (_applyFn) {
      _applyFn(elements, layerOrder);
      _toast(`Imported ${layerOrder.length} elements`);
    }
    return { ok: true, mode: 'fallback', count: layerOrder.length };
  }

  /** Import bundle. Returns an object containing ok, mode. Records undo history. */
  async function importBundle(bundle, { pushHistory = true } = {}) {
    if (!_bundleImporter) {
      _toast('Multi-page import unavailable');
      return { ok: false, error: 'no_bundle_importer' };
    }
    if (pushHistory && typeof State !== 'undefined' && State.pushHistory) {
      State.pushHistory();
    }
    if (typeof State !== 'undefined' && State.runWithoutHistoryAsync) {
      await State.runWithoutHistoryAsync(/** Complete State.runWithoutHistoryAsync; run _bundleImporter. */ async () => {
        await _bundleImporter(bundle);
      });
    } else {
      await _bundleImporter(bundle);
    }
    _toast('Imported template bundle');
    return { ok: true, mode: 'bundle' };
  }

  /** Compute pick html file. */
  function pickHtmlFile() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.html,.htm,text/html';
    input.style.cssText = 'position:absolute;left:-9999px;opacity:0;';
    document.body.appendChild(input);
    input.addEventListener('change', /** Handle change for input; run document.body.removeChild and FileReader. */ () => {
      const file = input.files[0];
      document.body.removeChild(input);
      if (!file) return;
      const reader = new FileReader();
      reader.onload = /** Compute reader.onload. Returns the result of importHtml. */ e => importHtml(e.target.result);
      reader.readAsText(file);
    });
    input.click();
  }

  return {
    registerRichImporter,
    registerBundleImporter,
    registerPreviewHandlers,
    parseTemplateBundle,
    parseHtmlSmart,
    importHtml,
    importBundle,
    pickHtmlFile,
  };
})();

globalThis.moreHtmlImport = moreHtmlImport;
