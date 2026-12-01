/**
 * site-truth.js — Single source of truth for template / site pages.
 *
 * Rule: if a page has rawPageHtml, that HTML IS the site.
 * Canvas, Preview, Open-in-tab, and export always use it.
 * There is no “layers mode” that replaces the site on the same page.
 *
 * Freeform (absolute layers) only exists on pages WITHOUT rawPageHtml
 * (blank pages, or “Duplicate as freeform”).
 */
'use strict';

const SiteTruth = (/** Initialize the site truth module in its private scope. */ function () {

  /** Compute page html. */
  function pageHtml(page) {
    if (!page) return '';
    return page.rawPageHtml || '';
  }

  /** Non-empty live HTML string (ignore whitespace / junk leftovers). */
  function isLiveHtmlString(html) {
    if (html == null || typeof html !== 'string') return false;
    const t = html.trim();
    if (!t) return false;
    if (t === 'null' || t === 'undefined') return false;
    return true;
  }

  /** Active page (or given page) has live site HTML. */
  function hasLiveHtml(page) {
    if (typeof State === 'undefined') return false;
    if (page) return isLiveHtmlString(pageHtml(page));
    return isLiveHtmlString(State.get('rawPageHtml'));
  }

  /**
   * Prefer live HTML string for a page record (active page uses State).
   * Ignores rawPageHtmlDirty — dirty is legacy and must not hide the site.
   */
  function getLiveHtml(page) {
    if (typeof State === 'undefined') return '';
    if (!page) {
      const html = State.get('rawPageHtml') || '';
      return isLiveHtmlString(html) ? html : '';
    }
    const activeId = State.getActivePageId && State.getActivePageId();
    if (page.id === activeId && isLiveHtmlString(State.get('rawPageHtml'))) {
      return State.get('rawPageHtml');
    }
    const html = page.rawPageHtml || '';
    return isLiveHtmlString(html) ? html : '';
  }

  /**
   * Wipe live HTML + template seeds so Preview / title / passthrough
   * cannot keep showing a template that is no longer the document.
   */
  function clearDocumentSiteState(opts) {
    opts = opts || {};
    if (typeof State === 'undefined' || !State.set) return false;

    if (typeof State._flushActivePage === 'function') {
      try { State._flushActivePage(); } catch (_) { /* ignore */ }
    }

    State.set('rawPageHtml', null);
    State.set('rawPageHtmlDirty', false);
    State.set('templateBundlePages', []);
    State.set('templateNavigation', null);
    State.set('moreTemplate', null);
    State.set('fileNameFromTemplate', null);
    State.set('htmlResponsive', {});

    const pages = State.get('pages') || [];
    pages.forEach(/** Update p.rawPageHtml, p.rawPageHtmlDirty, p.htmlResponsive from pages. */ function (p) {
      if (!p) return;
      p.rawPageHtml = null;
      p.rawPageHtmlDirty = false;
      p.htmlResponsive = {};
      if (p.templateBundle) delete p.templateBundle;
    });

    if (opts.resetTitle !== false) {
      const title = opts.title || 'Untitled Project';
      State.set('fileName', title);
      const nameEl = document.getElementById('file-name');
      if (nameEl) nameEl.textContent = title;
    }

    if (typeof Canvas !== 'undefined') {
      if (Canvas.invalidatePassthrough) Canvas.invalidatePassthrough();
    }
    if (typeof CanvasPreview !== 'undefined' && CanvasPreview.syncNow) {
      try { CanvasPreview.syncNow(); } catch (_) { /* ignore */ }
    }
    if (typeof CanvasModeBadge !== 'undefined' && CanvasModeBadge.update) {
      CanvasModeBadge.update();
    }
    syncToolbar();
    return true;
  }

  /** Clear legacy dirty flags so old saves stop lying. */
  function healDirtyFlags() {
    if (typeof State === 'undefined' || !State.get) return false;
    let changed = false;
    if (State.get('rawPageHtml') && State.get('rawPageHtmlDirty')) {
      State.set('rawPageHtmlDirty', false);
      changed = true;
    }
    const pages = State.get('pages') || [];
    pages.forEach(/** Update p.rawPageHtmlDirty, changed from pages. */ function (p) {
      if (p && p.rawPageHtml && p.rawPageHtmlDirty) {
        p.rawPageHtmlDirty = false;
        changed = true;
      }
    });
    const pg = State.getActivePage && State.getActivePage();
    if (pg && pg.rawPageHtml) pg.rawPageHtmlDirty = false;
    return changed;
  }

  /** Compute toast. */
  function _toast(msg, isErr) {
    if (typeof UI !== 'undefined' && UI.showToast) UI.showToast(msg, isErr);
  }

  const FREEFORM_TOOLS = {
    frame: 1, rect: 1, ellipse: 1, text: 1,
    pen: 1, pencil: 1, 'pen-edit': 1,
    image: 1, lottie: 1, component: 1,
    line: 1, arrow: 1, polygon: 1, star: 1, slice: 1,
  };

  const FREEFORM_TOOL_BTN_IDS = [
    'tool-frame', 'tool-rect', 'tool-ellipse', 'tool-text',
    'tool-pen', 'tb-pen-group', 'tb-pen-chevron',
    'tool-image', 'tool-lottie', 'tool-component',
    'btn-group', 'btn-ungroup',
  ];

  /** Check whether freeform tool. */
  function isFreeformTool(tool) {
    return !!(tool && FREEFORM_TOOLS[tool]);
  }

  /** Set tool btn enabled. */
  function _setToolBtnEnabled(el, enabled, titleWhenDisabled) {
    if (!el) return;
    if (enabled) {
      el.disabled = false;
      el.removeAttribute('aria-disabled');
      el.classList.remove('tb-tool-html-disabled');
      if (el.dataset.titleHtmlMode) {
        el.title = el.dataset.titleHtmlMode;
        delete el.dataset.titleHtmlMode;
      }
    } else {
      if (!el.dataset.titleHtmlMode) el.dataset.titleHtmlMode = el.title || '';
      el.disabled = true;
      el.setAttribute('aria-disabled', 'true');
      el.classList.add('tb-tool-html-disabled');
      el.title = titleWhenDisabled || 'Not available on live HTML — Duplicate as freeform to draw';
      el.classList.remove('active');
      el.setAttribute('aria-pressed', 'false');
    }
  }

  /**
   * Disable freeform draw/group tools when the active page is live HTML.
   * Keep Select available for... well, select is mostly no-op on iframe; still OK.
   */
  function syncToolbar() {
    const live = hasLiveHtml();
    if (typeof document === 'undefined' || !document.getElementById) return;

    if (document.body) {
      document.body.classList.toggle('html-site-mode', live);
    }

    const tip = live
      ? 'Not available on live HTML pages — use Web inspector, or Duplicate as freeform'
      : '';

    FREEFORM_TOOL_BTN_IDS.forEach(/** Apply _setToolBtnEnabled and document.getElementById to this entry. */ function (id) {
      _setToolBtnEnabled(document.getElementById(id), !live, tip);
    });

    // Pen dropdown options
    document.querySelectorAll('#tb-pen-dropdown [data-tool]').forEach(/** Apply _setToolBtnEnabled to this entry. */ function (btn) {
      _setToolBtnEnabled(btn, !live, tip);
    });

    if (live) {
      const cur = (typeof State !== 'undefined' && State.get) ? State.get('tool') : 'select';
      if (isFreeformTool(cur)) {
        if (typeof Panel !== 'undefined' && Panel.setTool) Panel.setTool('select');
        else if (typeof State !== 'undefined' && State.set) State.set('tool', 'select');
      }
      const sel = document.getElementById('tool-select');
      if (sel) {
        sel.classList.add('active');
        sel.setAttribute('aria-pressed', 'true');
      }
    }

    // Hint chip near draw tools (create once)
    let chip = document.getElementById('tb-html-tools-hint');
    const group = document.querySelector('.tb-group[aria-label="Draw tools"]');
    if (live && group) {
      if (!chip) {
        chip = document.createElement('span');
        chip.id = 'tb-html-tools-hint';
        chip.className = 'tb-html-tools-hint';
        chip.textContent = 'HTML edit';
        chip.title = 'Live site page — edit with the Web inspector. Duplicate as freeform for draw tools.';
        group.appendChild(chip);
      }
      chip.hidden = false;
    } else if (chip) {
      chip.hidden = true;
    }
  }

  /** Block freeform tools. */
  function blockFreeformTools(reason) {
    if (!hasLiveHtml()) return false;
    _toast(
      reason || 'This page is live HTML — edit with the Web inspector. Use “Duplicate as freeform” to draw boxes.',
      true
    );
    if (typeof Panel !== 'undefined' && Panel.setTool) Panel.setTool('select');
    else if (typeof State !== 'undefined' && State.set) State.set('tool', 'select');
    syncToolbar();
    return true;
  }

  /** Guard for Panel.setTool / shortcuts — returns allowed tool name. */
  function gateTool(tool) {
    if (!hasLiveHtml()) return tool;
    if (!isFreeformTool(tool)) return tool;
    blockFreeformTools();
    return 'select';
  }

  /**
   * Create a NEW page that is freeform layers only (copy measured from HTML).
   * Original HTML page is untouched.
   */
  async function duplicateAsFreeform() {
    if (typeof State === 'undefined') return null;
    const html = State.get('rawPageHtml');
    if (!html) {
      _toast('No live HTML on this page to duplicate', true);
      return null;
    }

    const ok = await MoreDialog.confirm(
      'Duplicate as freeform?\n\n' +
      'Creates a NEW page of absolute canvas boxes (for drawing tools).\n' +
      'Your live HTML page stays intact — Preview and Export still use HTML there.\n\n' +
      'Freeform layout will not match the live site.'
    );
    if (!ok) return null;

    if (State.pushHistory) State.pushHistory();

    const srcName = (State.getActivePage && State.getActivePage() && State.getActivePage().name) || 'Page';
    const run = /** Compute run. */ async function () {
      const added = State.addPage(srcName + ' (freeform)');
      if (!added || !added.id) throw new Error('Could not create page');
      added.slug = (added.slug || 'freeform') + '-layers';
      added.rawPageHtml = null;
      added.rawPageHtmlDirty = false;

      State.switchPage(added.id);
      State.set('rawPageHtml', null);
      State.set('rawPageHtmlDirty', false);
      State.set('htmlResponsive', {});

      if (typeof window.moreRebuildLayersFromHtml === 'function') {
        await window.moreRebuildLayersFromHtml(html, { discardHtml: true });
      } else if (typeof moreHtmlImport !== 'undefined' && moreHtmlImport) {
        /* fallback: leave empty freeform page */
      }

      // Critical: freeform page must NOT keep live HTML
      State.set('rawPageHtml', null);
      State.set('rawPageHtmlDirty', false);
      const pg = State.getActivePage && State.getActivePage();
      if (pg) {
        pg.rawPageHtml = null;
        pg.rawPageHtmlDirty = false;
      }

      if (typeof Canvas !== 'undefined') {
        if (Canvas.invalidatePassthrough) Canvas.invalidatePassthrough();
        if (Canvas.renderAll) Canvas.renderAll();
      }
      if (typeof Pages !== 'undefined' && Pages.render) Pages.render();
      if (typeof CanvasModeBadge !== 'undefined' && CanvasModeBadge.update) {
        CanvasModeBadge.update();
      }
      return pg || added;
    };

    try {
      const page = State.runWithoutHistoryAsync
        ? await State.runWithoutHistoryAsync(run)
        : await run();
      _toast('Freeform copy created — switch pages to return to live HTML');
      syncToolbar();
      return page;
    } catch (err) {
      console.error('[SiteTruth] duplicateAsFreeform failed:', err);
      _toast(err.message || 'Could not duplicate as freeform', true);
      return null;
    }
  }

  /** Initialize the supplied value. */
  function init() {
    if (typeof State === 'undefined' || !State.on) return;
    healDirtyFlags();
    syncToolbar();
    State.on('rawPageHtml', /** Handle rawPageHtml for State; run healDirtyFlags and syncToolbar. */ function () {
      healDirtyFlags();
      syncToolbar();
    });
    State.on('activePageId', /** Handle activePageId for State; run healDirtyFlags and syncToolbar. */ function () {
      healDirtyFlags();
      syncToolbar();
    });
    State.on('pages', /** Handle pages for State; run healDirtyFlags and syncToolbar. */ function () {
      healDirtyFlags();
      syncToolbar();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    setTimeout(init, 0);
  }

  return {
    hasLiveHtml,
    getLiveHtml,
    pageHtml,
    isLiveHtmlString,
    healDirtyFlags,
    clearDocumentSiteState,
    isFreeformTool,
    gateTool,
    blockFreeformTools,
    syncToolbar,
    duplicateAsFreeform,
    init,
  };
})();

if (typeof window !== 'undefined') window.SiteTruth = SiteTruth;
