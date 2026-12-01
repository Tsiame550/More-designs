/**
 * ship-power.js — Agency ship shortcuts for Design (app.html).
 * Copy production snippets, selection preview, multi-select code, power keys.
 * Differentiator: design → clipboard/browser/ZIP without leaving the canvas.
 */
(/** Initialize the ship power module in its private scope. */ function () {
  'use strict';

  /** Compute toast. */
  function toast(msg, isErr) {
    if (typeof UI !== 'undefined' && UI.showToast) UI.showToast(msg, isErr);
  }

  /** Compute selected ids. Returns the value selected by the condition. */
  function selectedIds() {
    if (typeof State === 'undefined') return [];
    const ids = State.getSelectedIds ? State.getSelectedIds() : [];
    if (ids && ids.length) return ids.slice();
    const one = State.get && State.get('selectedElementId');
    return one ? [one] : [];
  }

  /** Compute all visible ids. Returns a derived array. */
  function allVisibleIds() {
    if (typeof State === 'undefined') return [];
    const order = State.getLayerOrder ? State.getLayerOrder() : [];
    const els = State.getAllElements ? State.getAllElements() : {};
    return order.filter(/** Reuse el and exclude el.visible against false and exclude el. group child. */ function (id) {
      const el = els[id];
      return el && el.visible !== false && !el._groupChild;
    });
  }

  /** Read raw. */
  function getRaw(lang, id) {
    if (typeof CodeGen === 'undefined' || !CodeGen.getRaw) return '';
    try { return CodeGen.getRaw(lang, id) || ''; } catch (_) { return ''; }
  }

  /** Copy text. Returns a new Promise value. */
  function copyText(text) {
    if (!text) return Promise.reject(new Error('Nothing to copy'));
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(/** Connect completion and rejection for the copy text promise. */ function (resolve, reject) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;left:-9999px;top:0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        resolve();
      } catch (err) { reject(err); }
    });
  }

  /** Download text. */
  function downloadText(filename, text, mime) {
    const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(/** Defer URL.revokeObjectURL until this scheduled callback. */ function () { URL.revokeObjectURL(url); }, 1500);
  }

  /** Self-contained HTML document for selection (or full page if none). */
  function buildShipHtml(ids) {
    const list = (ids && ids.length) ? ids : allVisibleIds();
    if (!list.length) {
      if (typeof CodeGen !== 'undefined' && CodeGen.generatePage) {
        return CodeGen.generatePage('html') || '';
      }
      return '';
    }

    // Live HTML site wins when present — founders own the real page
    if (typeof SiteTruth !== 'undefined' && SiteTruth.getLiveHtml) {
      const live = SiteTruth.getLiveHtml();
      if (live && (!ids || !ids.length)) return live;
    }

    if (list.length > 8 && typeof CodeGen !== 'undefined' && CodeGen.generatePage && (!ids || !ids.length)) {
      return CodeGen.generatePage('html') || '';
    }

    const cssBlocks = [];
    const htmlBlocks = [];
    const seenCss = {};
    list.forEach(/** Update seenCss.css from list. */ function (id) {
      const css = getRaw('css', id);
      const html = getRaw('html', id);
      if (css && !seenCss[css]) {
        seenCss[css] = true;
        cssBlocks.push(css);
      }
      if (html) htmlBlocks.push(html);
    });

    // Motion / page CSS for these elements
    let motionCss = '';
    if (typeof MotionCompile !== 'undefined' && typeof State !== 'undefined') {
      const els = State.getAllElements ? State.getAllElements() : {};
      const subset = {};
      list.forEach(/** Update subset.id from list. */ function (id) { if (els[id]) subset[id] = els[id]; });
      motionCss = MotionCompile.collectPageCSS(subset, /** Complete MotionCompile.collectPageCSS; choose the value for the matching condition. */ function (el) {
        return (typeof CodeGen !== 'undefined' && CodeGen.elementClass)
          ? CodeGen.elementClass(el)
          : ('sv-' + (el.label || 'el'));
      }) || '';
    }

    const title = (typeof State !== 'undefined' && State.get('fileName')) || 'more export';
    const needsRuntime = typeof MotionCompile !== 'undefined'
      && MotionCompile.pageNeedsRuntime
      && (/** Initialize the local buildShipHtml subtask immediately. */ function () {
        const els = State.getAllElements ? State.getAllElements() : {};
        const subset = {};
        list.forEach(/** Update subset.id from list. */ function (id) { if (els[id]) subset[id] = els[id]; });
        return MotionCompile.pageNeedsRuntime(subset);
      })();

    return [
      '<!DOCTYPE html>',
      '<html lang="en">',
      '<head>',
      '<meta charset="UTF-8"/>',
      '<meta name="viewport" content="width=device-width, initial-scale=1.0"/>',
      '<title>' + String(title).replace(/</g, '') + '</title>',
      '<style>',
      '*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}',
      'body{font-family:system-ui,-apple-system,sans-serif;background:#fff;}',
      motionCss,
      cssBlocks.join('\n\n'),
      '</style>',
      '</head>',
      '<body>',
      htmlBlocks.join('\n\n'),
      needsRuntime ? ('<script>' + MotionCompile.runtimeScript() + '<\/script>') : '',
      '</body>',
      '</html>',
    ].filter(Boolean).join('\n');
  }

  /** Build selection css. Returns the result of parts.join. */
  function buildSelectionCss(ids) {
    let list = (ids && ids.length) ? ids.slice() : selectedIds();
    if (!list.length) list = allVisibleIds();
    const parts = [];
    const seen = {};
    list.forEach(/** Update seen.css from list. */ function (id) {
      const css = getRaw('css', id);
      if (css && !seen[css]) {
        seen[css] = true;
        parts.push('/* ' + id + ' */\n' + css);
      }
    });
    if (typeof MotionCompile !== 'undefined' && typeof State !== 'undefined') {
      const els = State.getAllElements ? State.getAllElements() : {};
      const subset = {};
      list.forEach(/** Update subset.id from list. */ function (id) { if (els[id]) subset[id] = els[id]; });
      const motion = MotionCompile.collectPageCSS(subset, /** Complete MotionCompile.collectPageCSS; choose the value for the matching condition. */ function (el) {
        return (typeof CodeGen !== 'undefined' && CodeGen.elementClass)
          ? CodeGen.elementClass(el) : ('sv-' + (el.label || 'el'));
      });
      if (motion) parts.unshift('/* Motion */\n' + motion);
    }
    return parts.join('\n\n');
  }

  /** Build selection react. Returns the result of list.map.filter.join. */
  function buildSelectionReact(ids) {
    const list = (ids && ids.length) ? ids : selectedIds();
    if (!list.length) return '';
    return list.map(/** Read raw. */ function (id) {
      return getRaw('react', id);
    }).filter(Boolean).join('\n\n');
  }

  /** Copy ship html. */
  async function copyShipHtml(ids) {
    const html = buildShipHtml(ids);
    if (!html) { toast('Nothing to export', true); return false; }
    await copyText(html);
    const n = (ids && ids.length) || selectedIds().length || 'page';
    toast('Ship HTML copied (' + n + ')');
    return true;
  }

  /** Copy selection css. */
  async function copySelectionCss(ids) {
    const css = buildSelectionCss(ids);
    if (!css) { toast('No CSS for selection', true); return false; }
    await copyText(css);
    toast('CSS copied');
    return true;
  }

  /** Copy selection react. */
  async function copySelectionReact(ids) {
    const jsx = buildSelectionReact(ids);
    if (!jsx) { toast('Select an element first', true); return false; }
    await copyText(jsx);
    toast('React copied');
    return true;
  }

  /** Open ship preview. */
  function openShipPreview(ids) {
    const html = buildShipHtml(ids);
    if (!html) { toast('Nothing to preview', true); return; }
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener');
    setTimeout(/** Defer URL.revokeObjectURL until this scheduled callback. */ function () { URL.revokeObjectURL(url); }, 60000);
    toast('Opened ship preview');
  }

  /** Download ship html. */
  function downloadShipHtml(ids) {
    const html = buildShipHtml(ids);
    if (!html) { toast('Nothing to download', true); return; }
    const name = ((typeof State !== 'undefined' && State.get('fileName')) || 'more')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'more';
    downloadText(name + '-ship.html', html, 'text/html;charset=utf-8');
    toast('Downloaded ' + name + '-ship.html');
  }

  /** Apply a motion preset to every selected element (agency batch). */
  function batchMotionPreset(presetId) {
    const ids = selectedIds();
    if (ids.length < 1) { toast('Select elements first', true); return; }
    if (typeof MotionPresets === 'undefined' || !MotionPresets.applyToElement) {
      toast('Motion unavailable', true); return;
    }
    ids.forEach(/** Apply MotionPresets.applyToElement to this entry. */ function (id) { MotionPresets.applyToElement(id, presetId); });
    if (typeof Canvas !== 'undefined') {
      Canvas.renderAll();
      if (Canvas.replayMotion) Canvas.replayMotion(ids);
    }
    toast('Motion “' + presetId + '” → ' + ids.length + ' elements');
  }

  /** Compute inject ui. */
  function injectUi() {
    // Preview dropdown extras
    const drop = document.getElementById('preview-dropdown');
    if (drop && !document.getElementById('ship-drop-copy-html')) {
      const sep = document.createElement('div');
      sep.className = 'context-sep';
      sep.style.cssText = 'height:1px;background:var(--border-subtle,#e5e5e0);margin:4px 0;';
      drop.appendChild(sep);

      /** Add item. */
      function addItem(id, label, shortcut, fn) {
        const el = document.createElement('div');
        el.className = 'context-item';
        el.id = id;
        el.setAttribute('role', 'menuitem');
        el.innerHTML = label + (shortcut
          ? '<span style="margin-left:auto;font-size:10px;color:var(--text-tertiary);">' + shortcut + '</span>'
          : '');
        el.addEventListener('click', /** Handle click for el; run fn. */ function () {
          drop.style.display = 'none';
          fn();
        });
        drop.appendChild(el);
      }

      addItem('ship-drop-copy-html', 'Copy ship HTML', 'Ctrl+Shift+C', /** Complete addItem; run copyShipHtml.catch and copyShipHtml. */ function () {
        copyShipHtml(selectedIds()).catch(/** Handle a rejected inject ui operation; run toast. */ function (e) { toast(e.message || 'Copy failed', true); });
      });
      addItem('ship-drop-copy-css', 'Copy selection CSS', 'Ctrl+Alt+C', /** Complete addItem; run copySelectionCss.catch and copySelectionCss. */ function () {
        copySelectionCss(selectedIds()).catch(/** Handle a rejected inject ui operation; run toast. */ function (e) { toast(e.message || 'Copy failed', true); });
      });
      addItem('ship-drop-preview-sel', 'Preview selection', '', /** Complete addItem; run openShipPreview and selectedIds. */ function () {
        openShipPreview(selectedIds());
      });
      addItem('ship-drop-download', 'Download ship HTML', '', /** Complete addItem; run downloadShipHtml and selectedIds. */ function () {
        downloadShipHtml(selectedIds());
      });
    }

    // Quickcode ship actions
    const qc = document.getElementById('prop-section-quickcode');
    if (qc && !document.getElementById('ship-quick-actions')) {
      const row = document.createElement('div');
      row.id = 'ship-quick-actions';
      row.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;';
      row.innerHTML = [
        '<button type="button" class="btn-secondary" id="ship-btn-copy-html" style="font-size:11px;padding:5px 8px;">Copy ship HTML</button>',
        '<button type="button" class="btn-secondary" id="ship-btn-copy-react" style="font-size:11px;padding:5px 8px;">Copy React</button>',
        '<button type="button" class="btn-secondary" id="ship-btn-preview" style="font-size:11px;padding:5px 8px;">Preview sel</button>',
        '<button type="button" class="btn-secondary" id="ship-btn-motion" style="font-size:11px;padding:5px 8px;" title="Fade in up on selection">Batch fade-in</button>',
      ].join('');
      qc.appendChild(row);
      document.getElementById('ship-btn-copy-html').addEventListener('click', /** Handle click for document.getElementById; run copyShipHtml.catch and copyShipHtml. */ function () {
        copyShipHtml(selectedIds()).catch(/** Handle a rejected inject ui operation; run toast. */ function (e) { toast(e.message || 'Copy failed', true); });
      });
      document.getElementById('ship-btn-copy-react').addEventListener('click', /** Handle click for document.getElementById; run copySelectionReact.catch and copySelectionReact. */ function () {
        copySelectionReact(selectedIds()).catch(/** Handle a rejected inject ui operation; run toast. */ function (e) { toast(e.message || 'Copy failed', true); });
      });
      document.getElementById('ship-btn-preview').addEventListener('click', /** Handle click for document.getElementById; run openShipPreview and selectedIds. */ function () {
        openShipPreview(selectedIds());
      });
      document.getElementById('ship-btn-motion').addEventListener('click', /** Handle click for document.getElementById; run batchMotionPreset. */ function () {
        batchMotionPreset('fade-in-up');
      });
    }

    // Export modal — clipboard ship
    const exportDl = document.querySelector('#export-modal .export-download-section');
    if (exportDl && !document.getElementById('ship-btn-export-copy')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ship-btn-export-copy';
      btn.className = 'btn-secondary';
      btn.style.cssText = 'width:100%;justify-content:center;margin-top:10px;padding:9px 12px;font-size:12px;';
      btn.textContent = 'Copy full page HTML to clipboard';
      btn.addEventListener('click', /** Handle click for btn; run copyShipHtml.catch and copyShipHtml. */ function () {
        copyShipHtml([]).catch(/** Handle a rejected inject ui operation; run toast. */ function (e) { toast(e.message || 'Copy failed', true); });
      });
      exportDl.appendChild(btn);
    }
  }

  /** Handle keydown. */
  function onKeydown(e) {
    const mod = e.ctrlKey || e.metaKey;
    if (!mod) return;
    // Don't steal from inputs
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;

    // Ctrl+Shift+C — copy ship HTML
    if (e.shiftKey && !e.altKey && (e.key === 'C' || e.key === 'c')) {
      e.preventDefault();
      copyShipHtml(selectedIds()).catch(/** Handle a rejected on keydown operation; run toast. */ function (err) { toast(err.message || 'Copy failed', true); });
      return;
    }
    // Ctrl+Alt+C — copy CSS
    if (e.altKey && !e.shiftKey && (e.key === 'C' || e.key === 'c')) {
      e.preventDefault();
      copySelectionCss(selectedIds()).catch(/** Handle a rejected on keydown operation; run toast. */ function (err) { toast(err.message || 'Copy failed', true); });
      return;
    }
    // Ctrl+Shift+B — open selection ship preview in browser
    if (e.shiftKey && !e.altKey && (e.key === 'B' || e.key === 'b')) {
      e.preventDefault();
      openShipPreview(selectedIds());
    }
  }

  /** Initialize the supplied value. */
  function init() {
    injectUi();
    document.addEventListener('keydown', onKeydown);
    // Re-inject if panel remounts late
    setTimeout(injectUi, 800);
  }

  const ShipPower = {
    buildShipHtml: buildShipHtml,
    buildSelectionCss: buildSelectionCss,
    copyShipHtml: copyShipHtml,
    copySelectionCss: copySelectionCss,
    copySelectionReact: copySelectionReact,
    openShipPreview: openShipPreview,
    downloadShipHtml: downloadShipHtml,
    batchMotionPreset: batchMotionPreset,
    init: init,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = ShipPower;
  globalThis.ShipPower = ShipPower;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      setTimeout(init, 0);
    }
  }
})();
