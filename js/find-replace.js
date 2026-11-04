/**
 * find-replace.js — more Design Tool
 *
 * Global find & replace for text across all canvas layers.
 *
 * Features:
 *  - Ctrl+F  → open Find (search only)
 *  - Ctrl+H  → open Find & Replace
 *  - Search matches layer labels AND text content
 *  - Case-sensitive toggle, whole-word toggle
 *  - Navigate between matches (next / prev / Enter)
 *  - Replace single match or replace all
 *  - Highlights matched elements on canvas by selecting them
 *  - Match count badge
 *
 * Public API:
 *   FindReplace.openFind()       — open in find-only mode
 *   FindReplace.openReplace()    — open in find+replace mode
 *   FindReplace.close()          — close the panel
 *
 * Integration:
 *   1. Add this file to app.html before </body>
 *   2. In ui.js Edit menu:
 *        { label: 'Find…',    shortcut: 'Ctrl+F', action: () => FindReplace.openFind()    },
 *        { label: 'Replace…', shortcut: 'Ctrl+H', action: () => FindReplace.openReplace() },
 *   3. Ctrl+F and Ctrl+H keyboard shortcuts are registered in init() below.
 */

const FindReplace = (/** Initialize the find replace module in its private scope. */ () => {

  // ─────────────────────────────────────────────
  // State
  // ─────────────────────────────────────────────

  let _panel       = null;
  let _mode        = 'find';          // 'find' | 'replace'
  let _query       = '';
  let _replacement = '';
  let _caseSensitive = false;
  let _wholeWord     = false;
  let _matches       = [];            // [ { id, field, text, index } ]
  let _currentIdx    = -1;

  // ─────────────────────────────────────────────
  // Search engine
  // ─────────────────────────────────────────────

  /** Build regex. Returns a new RegExp value. */
  function _buildRegex(query) {
    if (!query) return null;
    let pattern = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (_wholeWord) pattern = `\\b${pattern}\\b`;
    return new RegExp(pattern, _caseSensitive ? 'g' : 'gi');
  }

  /** Compute run search. */
  function _runSearch() {
    _matches  = [];
    _currentIdx = -1;

    const query = _query.trim();
    if (!query) { _renderResults(); return; }

    const re = _buildRegex(query);
    if (!re) { _renderResults(); return; }

    const elements = (typeof State !== 'undefined') ? Object.values(State.peekElements()) : [];

    for (const el of elements) {
      // Search layer label
      if (el.label) {
        const m = el.label.match(re);
        if (m) _matches.push({ id: el.id, field: 'label', text: el.label });
      }
      // Search text content (text elements and rich-text spans)
      if (el.text && el.text.trim()) {
        const m = el.text.match(re);
        if (m) _matches.push({ id: el.id, field: 'text', text: el.text });
      }
      // Search rich-text spans
      if (el.richText) {
        const joined = el.richText.map(/** Select s.text or build the formatted text. */ s => s.text || '').join('');
        const m = joined.match(re);
        if (m) _matches.push({ id: el.id, field: 'richText', text: joined });
      }
    }

    // Deduplicate by element id (an element might match on both label + text)
    const seen = new Set();
    _matches = _matches.filter(/** Report success. */ m => {
      const key = m.id + ':' + m.field;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    if (_matches.length > 0) {
      _currentIdx = 0;
      _selectMatch(0);
    }

    _renderResults();
  }

  /** Select match. */
  function _selectMatch(idx) {
    if (!_matches.length) return;
    _currentIdx = ((idx % _matches.length) + _matches.length) % _matches.length;
    const match = _matches[_currentIdx];
    if (typeof Canvas !== 'undefined' && Canvas.selectElement) {
      Canvas.selectElement(match.id);
      // Scroll to element: zoom to selection if zoomToSelection is available
      if (typeof Canvas.zoomToSelection === 'function') {
        // Don't auto-zoom — just scroll to it
        const dom = document.querySelector(`[data-element-id="${match.id}"], [data-id="${match.id}"]`);
        if (dom) dom.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
    _renderResults();
  }

  /** Compute next. */
  function _next() { _selectMatch(_currentIdx + 1); }
  /** Compute prev. */
  function _prev() { _selectMatch(_currentIdx - 1); }

  // ─────────────────────────────────────────────
  // Replace engine
  // ─────────────────────────────────────────────

  /** Replace current. */
  function _replaceCurrent() {
    if (!_matches.length || _currentIdx < 0) return;
    const match = _matches[_currentIdx];
    _doReplace(match);
    // Re-run search to update match list
    setTimeout(_runSearch, 0);
  }

  /** Replace all. */
  function _replaceAll() {
    if (!_matches.length) return;
    const count = _matches.length;
    _matches.forEach(/** Apply _doReplace to this entry. */ match => _doReplace(match));
    if (typeof UI !== 'undefined' && UI.showToast) {
      UI.showToast(`Replaced ${count} match${count !== 1 ? 'es' : ''}`);
    }
    setTimeout(_runSearch, 0);
  }

  /** Compute do replace. */
  function _doReplace(match) {
    if (typeof State === 'undefined') return;
    const el = State.getElement(match.id);
    if (!el) return;

    const re = _buildRegex(_query);
    if (!re) return;

    if (match.field === 'label') {
      const newLabel = el.label.replace(re, _replacement);
      State.updateElement(match.id, { label: newLabel });
    } else if (match.field === 'text') {
      const newText = el.text.replace(re, _replacement);
      State.updateElement(match.id, { text: newText });
    } else if (match.field === 'richText' && el.richText) {
      const newRichText = el.richText.map(/** Build a result with text. */ span => ({
        ...span,
        text: (span.text || '').replace(re, _replacement),
      }));
      State.updateElement(match.id, { richText: newRichText });
    }
  }

  // ─────────────────────────────────────────────
  // UI
  // ─────────────────────────────────────────────

  /** Render results. */
  function _renderResults() {
    const badge = document.getElementById('fr-badge');
    const prevBtn = document.getElementById('fr-prev');
    const nextBtn = document.getElementById('fr-next');
    const replaceBtn = document.getElementById('fr-replace-one');
    const replaceAllBtn = document.getElementById('fr-replace-all');
    const resultsList = document.getElementById('fr-results');

    const count = _matches.length;
    const hasQuery = _query.trim().length > 0;

    if (badge) {
      if (!hasQuery) {
        badge.textContent = '';
        badge.style.display = 'none';
      } else if (count === 0) {
        badge.textContent = 'No results';
        badge.style.background = 'var(--color-danger-light,#FEF2F2)';
        badge.style.color = 'var(--color-danger,#EF4444)';
        badge.style.display = 'flex';
      } else {
        badge.textContent = `${_currentIdx + 1} / ${count}`;
        badge.style.background = 'var(--color-accent-light,#EFF6FF)';
        badge.style.color = 'var(--color-accent,#1A56DB)';
        badge.style.display = 'flex';
      }
    }

    if (prevBtn) prevBtn.disabled = count === 0;
    if (nextBtn) nextBtn.disabled = count === 0;
    if (replaceBtn) replaceBtn.disabled = count === 0;
    if (replaceAllBtn) replaceAllBtn.disabled = count === 0;

    if (!resultsList) return;

    if (!hasQuery || !count) {
      resultsList.innerHTML = !hasQuery ? '' :
        `<div style="padding:12px 16px;text-align:center;color:var(--color-text-tertiary,#9CA3AF);font-size:12px;">
          No layers or text match "${_query}"
        </div>`;
      return;
    }

    const re = _buildRegex(_query);

    resultsList.innerHTML = _matches.map(/** Build the formatted text. */ (m, i) => {
      const isActive = i === _currentIdx;
      let preview = m.text;
      if (re) {
        preview = preview.replace(re, /** Complete preview.replace; build the formatted text. */ s =>
          `<mark style="background:#FEF08A;color:#92400E;border-radius:2px;padding:0 1px;">${s}</mark>`
        );
      }
      // Truncate preview
      if (preview.length > 60) preview = preview.slice(0, 60) + '…';
      const fieldLabel = m.field === 'label' ? 'Layer name' : 'Text content';

      return `<div class="fr-result-row" data-idx="${i}"
        style="
          padding:8px 12px;cursor:pointer;
          border-bottom:1px solid var(--color-border,#E5E7EB);
          background:${isActive ? 'var(--color-accent-light,#EFF6FF)' : 'transparent'};
          transition:background 100ms;
        ">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;">
          <span style="font-size:10px;font-weight:600;color:var(--color-text-tertiary,#9CA3AF);text-transform:uppercase;letter-spacing:.04em;">${fieldLabel}</span>
          ${isActive ? `<span style="font-size:9px;padding:1px 5px;border-radius:3px;background:var(--color-accent,#1A56DB);color:#fff;font-weight:700;">SELECTED</span>` : ''}
        </div>
        <div style="font-size:12px;color:var(--color-text-primary,#111827);line-height:1.4;">${preview}</div>
      </div>`;
    }).join('');

    // Bind click
    resultsList.querySelectorAll('.fr-result-row').forEach(/** Apply row.addEventListener to this entry. */ row => {
      row.addEventListener('click', /** Handle click for row; run _selectMatch and parseInt. */ () => {
        _selectMatch(parseInt(row.dataset.idx, 10));
      });
    });
  }

  // ─────────────────────────────────────────────
  // Build panel DOM
  // ─────────────────────────────────────────────

  /** Build panel. */
  function _buildPanel() {
    const isReplace = _mode === 'replace';

    const panel = document.createElement('div');
    panel.id = 'fr-panel';
    panel.style.cssText = `
      position:fixed;
      top:52px;
      right:300px;
      z-index:9900;
      width:320px;
      background:var(--color-surface,#fff);
      border:1px solid var(--color-border,#E5E7EB);
      border-radius:10px;
      box-shadow:0 8px 32px rgba(0,0,0,0.16);
      font-family:var(--font-sans,system-ui,sans-serif);
      display:flex;
      flex-direction:column;
      overflow:hidden;
      max-height:420px;
    `;

    panel.innerHTML = `
      <!-- Header -->
      <div style="
        display:flex;align-items:center;
        padding:10px 12px 8px;
        border-bottom:1px solid var(--color-border,#E5E7EB);
        gap:6px;flex-shrink:0;
      ">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent,#1A56DB)" stroke-width="2.5">
          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <span style="font-size:12px;font-weight:700;color:var(--color-text-primary,#111827);flex:1;">
          ${isReplace ? 'Find & Replace' : 'Find in Layers'}
        </span>
        <!-- Mode toggle -->
        <button id="fr-toggle-mode" title="${isReplace ? 'Switch to Find only' : 'Switch to Find & Replace'}"
          style="background:none;border:1px solid var(--color-border,#E5E7EB);border-radius:5px;cursor:pointer;padding:2px 7px;font-size:10px;font-weight:600;color:var(--color-text-secondary,#6B7280);">
          ${isReplace ? 'Find only' : '+ Replace'}
        </button>
        <button id="fr-close" title="Close (Escape)"
          style="background:none;border:none;cursor:pointer;color:var(--color-text-tertiary,#9CA3AF);padding:2px;border-radius:4px;display:flex;align-items:center;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>

      <!-- Find row -->
      <div style="padding:10px 12px 6px;flex-shrink:0;">
        <div style="display:flex;gap:6px;align-items:center;">
          <div style="flex:1;position:relative;">
            <input id="fr-find-input" type="text" value="${_escHtml(_query)}"
              placeholder="Find in layers…"
              style="
                width:100%;box-sizing:border-box;
                padding:7px 10px;
                border:1px solid var(--color-border,#E5E7EB);
                border-radius:7px;
                font-size:12px;font-family:inherit;
                background:var(--color-surface-2,#F9FAFB);
                color:var(--color-text-primary,#111827);
                outline:none;
              " />
          </div>
          <!-- Match badge -->
          <div id="fr-badge" style="
            font-size:11px;font-weight:600;
            padding:3px 8px;border-radius:5px;
            white-space:nowrap;display:none;align-items:center;flex-shrink:0;
          "></div>
        </div>

        <!-- Options -->
        <div style="display:flex;gap:10px;margin-top:6px;">
          <label style="display:flex;align-items:center;gap:4px;font-size:11px;color:var(--color-text-secondary,#6B7280);cursor:pointer;">
            <input type="checkbox" id="fr-case" ${_caseSensitive ? 'checked' : ''} style="margin:0;accent-color:var(--color-accent,#1A56DB);" />
            Aa case
          </label>
          <label style="display:flex;align-items:center;gap:4px;font-size:11px;color:var(--color-text-secondary,#6B7280);cursor:pointer;">
            <input type="checkbox" id="fr-word" ${_wholeWord ? 'checked' : ''} style="margin:0;accent-color:var(--color-accent,#1A56DB);" />
            Whole word
          </label>
          <div style="flex:1;"></div>
          <button id="fr-prev" title="Previous match (Shift+Enter)" disabled
            style="background:none;border:1px solid var(--color-border,#E5E7EB);border-radius:5px;cursor:pointer;padding:2px 7px;font-size:13px;color:var(--color-text-secondary,#6B7280);">↑</button>
          <button id="fr-next" title="Next match (Enter)" disabled
            style="background:none;border:1px solid var(--color-border,#E5E7EB);border-radius:5px;cursor:pointer;padding:2px 7px;font-size:13px;color:var(--color-text-secondary,#6B7280);">↓</button>
        </div>
      </div>

      ${isReplace ? `
      <!-- Replace row -->
      <div style="padding:4px 12px 10px;border-bottom:1px solid var(--color-border,#E5E7EB);flex-shrink:0;">
        <div style="display:flex;gap:6px;align-items:center;">
          <input id="fr-replace-input" type="text" value="${_escHtml(_replacement)}"
            placeholder="Replace with…"
            style="
              flex:1;box-sizing:border-box;
              padding:7px 10px;
              border:1px solid var(--color-border,#E5E7EB);
              border-radius:7px;
              font-size:12px;font-family:inherit;
              background:var(--color-surface-2,#F9FAFB);
              color:var(--color-text-primary,#111827);
              outline:none;
            " />
          <button id="fr-replace-one" disabled
            style="
              padding:6px 10px;border-radius:7px;
              border:1px solid var(--color-border,#E5E7EB);
              background:var(--color-surface,#fff);
              font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;
              color:var(--color-text-primary,#111827);
            ">Replace</button>
          <button id="fr-replace-all" disabled
            style="
              padding:6px 10px;border-radius:7px;border:none;
              background:var(--color-accent,#1A56DB);color:#fff;
              font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;
            ">All</button>
        </div>
      </div>
      ` : ''}

      <!-- Results list -->
      <div id="fr-results" style="overflow-y:auto;flex:1;min-height:0;"></div>
    `;

    document.body.appendChild(panel);
    _panel = panel;

    // ── Wire events ──────────────────────────────
    document.getElementById('fr-close').addEventListener('click', close);
    document.getElementById('fr-toggle-mode').addEventListener('click', /** Handle click for document.getElementById; run _rebuildPanel. */ () => {
      _mode = _mode === 'find' ? 'replace' : 'find';
      _rebuildPanel();
    });

    const findInput = document.getElementById('fr-find-input');
    findInput.addEventListener('input', /** Handle input for findInput; run _runSearch. */ e => {
      _query = e.target.value;
      _runSearch();
    });
    findInput.addEventListener('keydown', /** Handle keydown for findInput; run e.preventDefault and _prev. */ e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (e.shiftKey) _prev(); else _next();
      }
      if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
    // Focus & select all on open
    setTimeout(/** Defer findInput.focus and findInput.select until this scheduled callback. */ () => { findInput.focus(); findInput.select(); }, 60);

    document.getElementById('fr-case').addEventListener('change', /** Handle change for document.getElementById; run _runSearch. */ e => {
      _caseSensitive = e.target.checked;
      _runSearch();
    });
    document.getElementById('fr-word').addEventListener('change', /** Handle change for document.getElementById; run _runSearch. */ e => {
      _wholeWord = e.target.checked;
      _runSearch();
    });
    document.getElementById('fr-prev').addEventListener('click', _prev);
    document.getElementById('fr-next').addEventListener('click', _next);

    if (isReplace) {
      document.getElementById('fr-replace-input').addEventListener('input', /** Handle input for document.getElementById; update _replacement. */ e => {
        _replacement = e.target.value;
      });
      document.getElementById('fr-replace-one').addEventListener('click', _replaceCurrent);
      document.getElementById('fr-replace-all').addEventListener('click', _replaceAll);
    }

    // Run initial search if there's a query
    if (_query) _runSearch();
    else _renderResults();

    // Global keydown for Escape
    panel._escListener = /** Compute panel. esc listener. */ (e) => {
      if (e.key === 'Escape') { close(); }
    };
    document.addEventListener('keydown', panel._escListener);
  }

  /** Compute rebuild panel. */
  function _rebuildPanel() {
    if (_panel) {
      if (_panel._escListener) document.removeEventListener('keydown', _panel._escListener);
      _panel.remove();
      _panel = null;
    }
    _buildPanel();
    if (_query) _runSearch();
  }

  /** Compute esc html. Returns the transformed text. */
  function _escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ─────────────────────────────────────────────
  // Public API
  // ─────────────────────────────────────────────

  /** Open find. */
  function openFind() {
    if (_panel && _mode === 'find') {
      document.getElementById('fr-find-input')?.focus();
      return;
    }
    _mode = 'find';
    _rebuildPanel();
  }

  /** Open replace. */
  function openReplace() {
    if (_panel && _mode === 'replace') {
      document.getElementById('fr-find-input')?.focus();
      return;
    }
    _mode = 'replace';
    _rebuildPanel();
  }

  /** Close the supplied value. */
  function close() {
    if (!_panel) return;
    if (_panel._escListener) document.removeEventListener('keydown', _panel._escListener);
    _panel.remove();
    _panel = null;
  }

  // ─────────────────────────────────────────────
  // Init: register Ctrl+F / Ctrl+H shortcuts
  // ─────────────────────────────────────────────

  /** Initialize the supplied value. */
  function init() {
    document.addEventListener('keydown', /** Handle keydown for document; run e.preventDefault and openFind. */ e => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const tag = document.activeElement?.tagName;
      // Allow Ctrl+F inside the find panel itself
      if (e.key === 'f' || e.key === 'F') {
        // Always intercept so browser's native find doesn't open
        e.preventDefault();
        openFind();
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        openReplace();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { openFind, openReplace, close, init };

})();