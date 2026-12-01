/**
 * pages.js — more Design Tool
 * Multi-page support: page strip (hidden) + Pages sidebar rail (primary UI).
 *
 * Responsibilities:
 *   • Render the page tab strip (#page-strip) and sidebar (#pages-panel-list)
 *   • Handle add / rename / duplicate / delete pages
 *   • On page switch: flush live canvas → State, load new page → canvas, re-render
 *   • Keep the canvas frame dimensions in sync when switching pages
 *   • Persist nothing itself — State owns all data, autosave picks it up
 */

const Pages = (/** Initialize the pages module in its private scope. */ function () {

  let _strip = null;   // the DOM strip element

  // ── Render ────────────────────────────────────

  /** Render the supplied value. */
  function render() {
    _renderStrip();
    _renderSidebar();
    _updateStatusBar();
  }

  /** Render strip. */
  function _renderStrip() {
    _strip = document.getElementById('page-strip');
    if (!_strip) return;
    const pages      = State.getPages();
    const activeId   = State.getActivePageId();
    _strip.innerHTML = '';

    pages.forEach(/** Update tab.className, tab.dataset.id, tab.title from pages. */ pg => {
      const tab = document.createElement('div');
      tab.className   = 'page-tab' + (pg.id === activeId ? ' active' : '');
      tab.dataset.id  = pg.id;
      tab.title       = pg.name;

      const nameSpan = document.createElement('span');
      nameSpan.className   = 'page-tab-name';
      nameSpan.textContent = pg.name;
      tab.appendChild(nameSpan);

      const menuBtn = document.createElement('button');
      menuBtn.className   = 'page-tab-menu';
      menuBtn.innerHTML   = '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><circle cx="8" cy="3" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="8" cy="13" r="1.5"/></svg>';
      menuBtn.title       = 'Page options';
      menuBtn.addEventListener('click', /** Handle click for menuBtn; run e.stopPropagation and _showPageMenu. */ e => { e.stopPropagation(); _showPageMenu(e, pg.id, pg.name); });
      tab.appendChild(menuBtn);

      tab.addEventListener('click', /** Handle click for tab; run _switchTo. */ () => _switchTo(pg.id));
      nameSpan.addEventListener('dblclick', /** Handle dblclick for nameSpan; run e.stopPropagation and _startRename. */ e => { e.stopPropagation(); _startRename(tab, nameSpan, pg.id); });

      _strip.appendChild(tab);
    });

    const addBtn = document.createElement('button');
    addBtn.className = 'page-add-btn';
    addBtn.title     = 'Add page';
    addBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="2" x2="8" y2="14"/><line x1="2" y1="8" x2="14" y2="8"/></svg>';
    addBtn.addEventListener('click', _addPage);
    _strip.appendChild(addBtn);
  }

  /** Render sidebar. */
  function _renderSidebar() {
    const listEl = document.getElementById('pages-panel-list');
    const emptyEl = document.getElementById('pages-panel-empty');
    if (!listEl) return;

    const pages = State.getPages();
    const activeId = State.getActivePageId();

    // Keep empty marker node if present
    listEl.querySelectorAll('.pages-panel-item').forEach(/** Apply n.remove to this entry. */ function (n) { n.remove(); });

    if (!pages.length) {
      if (emptyEl) emptyEl.style.display = '';
      return;
    }
    if (emptyEl) emptyEl.style.display = 'none';

    pages.forEach(/** Update item.className, item.dataset.id, item.title from pages. */ function (pg) {
      const item = document.createElement('div');
      item.className = 'pages-panel-item' + (pg.id === activeId ? ' active' : '');
      item.dataset.id = pg.id;
      item.title = (pg.slug ? '/' + pg.slug + ' — ' : '') + 'Double-click to rename';

      item.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">' +
          '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>' +
        '</svg>' +
        '<span class="pages-panel-item-name"></span>' +
        '<button type="button" class="pages-panel-item-menu" title="Page options">' +
          '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">' +
            '<circle cx="8" cy="3" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="8" cy="13" r="1.5"/>' +
          '</svg>' +
        '</button>';

      const nameSpan = item.querySelector('.pages-panel-item-name');
      nameSpan.textContent = pg.name;
      if (pg.slug) {
        const slug = document.createElement('span');
        slug.className = 'pages-panel-item-slug';
        slug.textContent = '/' + pg.slug;
        nameSpan.after(slug);
      }

      item.addEventListener('click', /** Handle click for item; run e.target.closest and _switchTo. */ function (e) {
        if (e.target.closest('.pages-panel-item-menu')) return;
        _switchTo(pg.id);
      });
      nameSpan.addEventListener('dblclick', /** Handle dblclick for nameSpan; run e.stopPropagation and _startRenameSidebar. */ function (e) {
        e.stopPropagation();
        _startRenameSidebar(nameSpan, pg.id);
      });
      item.querySelector('.pages-panel-item-menu').addEventListener('click', /** Handle click for item.querySelector; run e.stopPropagation and _showPageMenu. */ function (e) {
        e.stopPropagation();
        _showPageMenu(e, pg.id, pg.name);
      });

      listEl.appendChild(item);
    });
  }

  /** Start rename sidebar. */
  function _startRenameSidebar(nameSpan, id) {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'page-tab-rename-input';
    input.value = nameSpan.textContent;
    nameSpan.replaceWith(input);
    input.focus();
    input.select();

    /** Commit the supplied value. */
    function commit() {
      const val = input.value.trim() || nameSpan.textContent;
      State.renamePage(id, val);
      render();
    }

    input.addEventListener('blur', commit);
    input.addEventListener('keydown', /** Handle keydown for input; run e.preventDefault and input.blur. */ function (e) {
      if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
      if (e.key === 'Escape') { input.value = nameSpan.textContent; input.blur(); }
      e.stopPropagation();
    });
  }

  // ── Switch page ──────────────────────────────

  /** Compute switch to. */
  function _switchTo(id) {
    if (id === State.getActivePageId()) return;

    State._flushActivePage();
    State.switchPage(id);
    _syncFrameDimensions();

    if (window.Canvas) {
      Canvas.renderAll();
      Canvas.selectElement(null);
    }
    if (window.Panel) Panel.refresh && Panel.refresh();
    if (window.Icons) Icons.refresh();
    if (typeof CanvasPreview !== 'undefined' && CanvasPreview.syncNow) {
      CanvasPreview.syncNow();
    }

    render();
  }

  /** Synchronize frame dimensions. */
  function _syncFrameDimensions() {
    const bpId = (typeof CanvasFeatures !== 'undefined' && CanvasFeatures.getActiveBreakpointId)
      ? CanvasFeatures.getActiveBreakpointId()
      : 'desktop';

    if (bpId !== 'desktop' && typeof CanvasFeatures !== 'undefined' && CanvasFeatures.setActiveBreakpoint) {
      CanvasFeatures.setActiveBreakpoint(bpId, { silent: true });
      return;
    }

    const fw = State.get('frameWidth')  || 1440;
    const fh = State.get('frameHeight') || 900;
    const frameEl = document.getElementById('canvas-frame');
    if (frameEl) {
      frameEl.style.width    = fw + 'px';
      frameEl.style.height   = fh + 'px';
      frameEl.dataset.width  = fw;
      frameEl.dataset.height = fh;
    }
    const presetSel = document.getElementById('frame-preset');
    if (presetSel) {
      const preset = State.get('framePreset') || '1440x900';
      presetSel.value = preset;
    }
    if (window.Canvas && Canvas.zoomToFit) Canvas.zoomToFit();
  }

  // ── Add page ─────────────────────────────────

  /** Add page. */
  function _addPage() {
    State._flushActivePage();

    const pg = State.addPage();
    State.switchPage(pg.id);
    _syncFrameDimensions();

    if (window.Canvas) {
      Canvas.renderAll();
      Canvas.selectElement(null);
    }
    if (window.Icons) Icons.refresh();
    render();

    const newItem = document.querySelector('#pages-panel-list .pages-panel-item[data-id="' + pg.id + '"] .pages-panel-item-name');
    if (newItem) _startRenameSidebar(newItem, pg.id);
    else {
      const newTab = _strip && _strip.querySelector(`.page-tab[data-id="${pg.id}"]`);
      if (newTab) {
        const nameSpan = newTab.querySelector('.page-tab-name');
        if (nameSpan) _startRename(newTab, nameSpan, pg.id);
      }
    }

    if (window.UI) UI.showToast('New page added');
  }

  // ── Inline rename (strip) ────────────────────

  /** Start rename. */
  function _startRename(tab, nameSpan, id) {
    const input = document.createElement('input');
    input.type      = 'text';
    input.className = 'page-tab-rename-input';
    input.value     = nameSpan.textContent;
    tab.replaceChild(input, nameSpan);
    input.focus();
    input.select();

    /** Commit the supplied value. */
    function commit() {
      const val = input.value.trim() || nameSpan.textContent;
      State.renamePage(id, val);
      nameSpan.textContent = val;
      tab.replaceChild(nameSpan, input);
      render();
    }

    input.addEventListener('blur',  commit);
    input.addEventListener('keydown', /** Handle keydown for input; run e.preventDefault and input.blur. */ e => {
      if (e.key === 'Enter')  { e.preventDefault(); input.blur(); }
      if (e.key === 'Escape') { input.value = nameSpan.textContent; input.blur(); }
      e.stopPropagation();
    });
  }

  // ── Context menu ─────────────────────────────

  let _activeMenu = null;

  /** Show page menu. */
  function _showPageMenu(e, id, name) {
    e.preventDefault();
    e.stopPropagation();
    _closeMenu();

    const menu = document.createElement('ul');
    menu.className = 'page-ctx-menu';
    menu.setAttribute('role', 'menu');

    const items = [
      { label: 'Rename',    action: /** Compute action. */ () => {
          const side = document.querySelector('#pages-panel-list .pages-panel-item[data-id="' + id + '"] .pages-panel-item-name');
          if (side) { _startRenameSidebar(side, id); return; }
          const tab = _strip && _strip.querySelector(`.page-tab[data-id="${id}"]`);
          const nameSpan = tab && tab.querySelector('.page-tab-name');
          if (tab && nameSpan) _startRename(tab, nameSpan, id);
        }
      },
      { label: 'Duplicate', action: /** Compute action. Returns the result of _duplicatePage. */ () => _duplicatePage(id) },
      { label: 'separator' },
      { label: 'Delete',    action: /** Compute action. Returns the result of _deletePage. */ () => _deletePage(id), danger: true },
    ];

    items.forEach(/** Update sep.className, li.className, li.textContent from items. */ item => {
      if (item.label === 'separator') {
        const sep = document.createElement('li');
        sep.className = 'page-ctx-sep';
        sep.setAttribute('role', 'separator');
        menu.appendChild(sep);
        return;
      }
      const li = document.createElement('li');
      li.className = 'page-ctx-item' + (item.danger ? ' danger' : '');
      li.setAttribute('role', 'menuitem');
      li.textContent = item.label;
      li.addEventListener('click', /** Handle click for li; run ev.preventDefault and ev.stopPropagation. */ (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        _closeMenu();
        item.action();
      });
      menu.appendChild(li);
    });

    // Keep clicks inside the menu from immediately closing via document listener
    menu.addEventListener('mousedown', /** Handle mousedown for menu; run ev.stopPropagation. */ (ev) => ev.stopPropagation());
    menu.addEventListener('click', /** Handle click for menu; run ev.stopPropagation. */ (ev) => ev.stopPropagation());

    document.body.appendChild(menu);
    _activeMenu = menu;

    const anchor = e.currentTarget || e.target;
    const rect = anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : { left: e.clientX, bottom: e.clientY, right: e.clientX };
    const mw = Math.max(menu.offsetWidth || 0, 148);
    const mh = menu.offsetHeight || 120;
    let left = rect.left;
    let top  = rect.bottom + 4;
    if (left + mw > window.innerWidth - 4) left = Math.max(4, window.innerWidth - mw - 4);
    if (top + mh > window.innerHeight - 4) top = Math.max(4, rect.top - mh - 4);
    menu.style.left = left + 'px';
    menu.style.top  = top  + 'px';

    // Close on outside mousedown (more reliable than click with stopPropagation)
    setTimeout(/** Defer document.addEventListener until this scheduled callback. */ () => {
      document.addEventListener('mousedown', _onDocCloseMenu, true);
      document.addEventListener('keydown', _onEscCloseMenu, true);
    }, 0);
  }

  /** Handle doc close menu. */
  function _onDocCloseMenu(ev) {
    if (_activeMenu && !_activeMenu.contains(ev.target)) _closeMenu();
  }

  /** Handle esc close menu. */
  function _onEscCloseMenu(ev) {
    if (ev.key === 'Escape') _closeMenu();
  }

  /** Close menu. */
  function _closeMenu() {
    if (_activeMenu) { _activeMenu.remove(); _activeMenu = null; }
    document.removeEventListener('mousedown', _onDocCloseMenu, true);
    document.removeEventListener('keydown', _onEscCloseMenu, true);
  }

  // ── Duplicate / Delete ───────────────────────

  /** Duplicate page. */
  function _duplicatePage(id) {
    const copy = State.duplicatePage(id);
    if (!copy) return;
    State.switchPage(copy.id);
    _syncFrameDimensions();
    if (window.Canvas) { Canvas.renderAll(); Canvas.selectElement(null); }
    if (window.Icons)  Icons.refresh();
    render();
    if (window.UI) UI.showToast('Page duplicated');
  }

  /** Delete page. */
  async function _deletePage(id) {
    if (State.getPages().length <= 1) {
      if (window.UI) UI.showToast('Cannot delete the only page');
      return;
    }
    const page = State.getPages().find(candidate => candidate.id === id);
    if (!page) return;
    const message = 'Delete page "' + page.name + '"? You can undo this from the remaining page.';
    const confirmed = typeof MoreDialog !== 'undefined'
      ? await MoreDialog.confirm(message) : window.confirm(message);
    if (!confirmed) return;
    const deleted = State.deletePage(id);
    if (!deleted) return;
    _syncFrameDimensions();
    if (window.Canvas) { Canvas.renderAll(); Canvas.selectElement(null); }
    if (window.Icons)  Icons.refresh();
    render();
    if (window.UI) UI.showToast('Page deleted');
  }

  /** Open the Pages rail after multi-page template import. */
  function focusPagesRail() {
    if (typeof window.moreSwitchRailTab === 'function') {
      window.moreSwitchRailTab('pages');
    } else {
      const btn = document.querySelector('.rail-btn[data-rail-tab="pages"]');
      if (btn) btn.click();
    }
    render();
  }

  // ── Init ─────────────────────────────────────

  /** Initialize the supplied value. */
  function init() {
    _strip = document.getElementById('page-strip');
    if (!_strip) {
      console.warn('[Pages] #page-strip not found — will retry on render');
    }

    State.on('pages', /** Handle pages for State; run render. */ () => { render(); });
    State.on('activePageId', /** Handle activePageId for State; run render. */ () => { render(); });

    const addBtn = document.getElementById('btn-add-page-panel');
    if (addBtn && !addBtn._pagesWired) {
      addBtn._pagesWired = true;
      addBtn.addEventListener('click', _addPage);
    }

    document.addEventListener('keydown', /** Handle keydown for document; run State.getPages and State.getActivePageId. */ e => {
      if (!e.altKey) return;
      const pages    = State.getPages();
      const activeId = State.getActivePageId();
      const idx      = pages.findIndex(/** Match p.id to active id. */ p => p.id === activeId);
      if (e.key === 'ArrowLeft'  && idx > 0)              { e.preventDefault(); _switchTo(pages[idx - 1].id); }
      if (e.key === 'ArrowRight' && idx < pages.length - 1) { e.preventDefault(); _switchTo(pages[idx + 1].id); }
    });

    render();
  }

  /** Update status bar. */
  function _updateStatusBar() {
    const pages  = State.getPages();
    const active = State.getActivePageId();
    const idx    = pages.findIndex(/** Match p.id to active. */ p => p.id === active);
    const pg     = pages[idx];
    const el     = document.getElementById('status-page-info');
    if (el && pg) {
      const slug = pg.slug ? ' · /' + pg.slug : '';
      el.textContent = pg.name + slug + (pages.length > 1 ? ` (${idx + 1}/${pages.length})` : '');
    }
  }

  return {
    init, render, switchTo: _switchTo, addPage: _addPage,
    renamePage: _startRename, duplicatePage: _duplicatePage, deletePage: _deletePage,
    focusPagesRail,
  };

})();

globalThis.Pages = Pages;
