/**
 * topbar.js — more Design Tool
 *
 * Responsive overflow (•••) + progressive disclosure More menu.
 * Deferred controls (.tb-defer) stay in the DOM for listeners; ui-clean hides
 * them until revealed via More or updateContextChrome (variant / multiselect).
 */

const Topbar = (() => {

  // Width overflow: collapse last → first. Deferred Image/Component live in More.
  const COLLAPSIBLE_GROUPS = [
    'tb-sep-after-group',
    'btn-ungroup',
    'btn-group',
    'tb-sep-after-draw',
    'tb-pen-group',
    'tool-text',
    'tool-ellipse',
    'tool-rect',
    'tool-frame',
  ];

  const OVERFLOW_META = {
    'tool-frame':     { label: 'Frame',       icon: 'square-dashed',  shortcut: 'F',         tool: 'frame'     },
    'tool-rect':      { label: 'Rectangle',   icon: 'square',         shortcut: 'R',         tool: 'rect'      },
    'tool-ellipse':   { label: 'Ellipse',     icon: 'circle',         shortcut: 'O',         tool: 'ellipse'   },
    'tool-text':      { label: 'Text',        icon: 'type',           shortcut: 'T',         tool: 'text'      },
    'tb-pen-group':   { label: 'Pen',         icon: 'pen-tool',       shortcut: 'P',         tool: 'pen'       },
    'btn-group':      { label: 'Group',       icon: null,             shortcut: 'Ctrl+G',    action: () => document.getElementById('btn-group')?.click() },
    'btn-ungroup':    { label: 'Ungroup',     icon: null,             shortcut: 'Ctrl+Shift+G', action: () => document.getElementById('btn-ungroup')?.click() },
  };

  const MORE_GROUP_ORDER = ['draw', 'tools', 'ship'];
  const MORE_GROUP_LABELS = {
    draw: 'Draw',
    tools: 'Tools',
    ship: 'Ship & view',
  };

  let _overflowIds = [];

  function _topbar()      { return document.getElementById('topbar'); }
  function _overflowBtn() { return document.getElementById('tb-overflow-btn'); }
  function _dropdown()    { return document.getElementById('tb-overflow-dropdown'); }
  function _moreBtn()     { return document.getElementById('tb-more'); }
  function _moreMenu()    { return document.getElementById('tb-more-menu'); }

  function _isOverflowing() {
    const tb = _topbar();
    if (!tb) return false;
    return tb.scrollWidth > tb.clientWidth + 2;
  }

  function _hide(id) {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  }

  function _show(id) {
    const el = document.getElementById(id);
    if (!el) return;
    // Don't fight ui-clean .tb-defer { display:none !important }
    if (el.classList.contains('tb-defer') && !el.classList.contains('is-context-visible')) {
      el.style.display = '';
      return;
    }
    el.style.display = '';
    if (id === 'tb-pen-group') el.style.display = 'inline-flex';
  }

  // ── Width overflow dropdown ───────────────────────────────────────────────

  function _buildDropdown() {
    const dd = _dropdown();
    if (!dd) return;
    dd.innerHTML = '';

    if (!_overflowIds.length) return;

    const toolIds   = _overflowIds.filter(id => OVERFLOW_META[id]?.tool);
    const actionIds = _overflowIds.filter(id => OVERFLOW_META[id] && !OVERFLOW_META[id]?.tool);

    if (toolIds.length) {
      const label = document.createElement('div');
      label.style.cssText = 'font-size:10px;font-weight:600;letter-spacing:0.6px;text-transform:uppercase;color:var(--text-tertiary);padding:5px 10px 3px;';
      label.textContent = 'Draw Tools';
      dd.appendChild(label);
    }

    [...toolIds, ...((toolIds.length && actionIds.length) ? ['__sep__'] : []), ...actionIds].forEach(id => {
      if (id === '__sep__') {
        const sep = document.createElement('div');
        sep.className = 'tb-overflow-sep';
        dd.appendChild(sep);
        return;
      }

      const meta = OVERFLOW_META[id];
      if (!meta) return;

      const btn = document.createElement('button');
      btn.className = 'tb-overflow-item';

      if (meta.icon) {
        const iconEl = document.createElement('i');
        iconEl.setAttribute('data-lucide', meta.icon);
        iconEl.style.cssText = 'width:14px;height:14px;flex-shrink:0;';
        btn.appendChild(iconEl);
      } else {
        const placeholder = document.createElement('span');
        placeholder.style.cssText = 'width:14px;height:14px;flex-shrink:0;display:inline-block;';
        btn.appendChild(placeholder);
      }

      const span = document.createElement('span');
      span.textContent = meta.label;
      btn.appendChild(span);

      if (meta.shortcut) {
        const kbd = document.createElement('kbd');
        kbd.textContent = meta.shortcut;
        kbd.style.cssText = 'margin-left:auto;font-size:10px;color:var(--text-tertiary);font-family:system-ui;font-weight:400;';
        btn.appendChild(kbd);
      }

      btn.addEventListener('click', () => {
        closeDropdown();
        if (meta.tool && window.Panel) {
          if (typeof SiteTruth !== 'undefined' && SiteTruth.hasLiveHtml && SiteTruth.hasLiveHtml()
              && SiteTruth.isFreeformTool && SiteTruth.isFreeformTool(meta.tool)) {
            SiteTruth.blockFreeformTools();
            return;
          }
          Panel.setTool(meta.tool);
        } else if (meta.action) {
          if (typeof SiteTruth !== 'undefined' && SiteTruth.hasLiveHtml && SiteTruth.hasLiveHtml()
              && (id === 'btn-group' || id === 'btn-ungroup')) {
            SiteTruth.blockFreeformTools('Group tools need a freeform page — Duplicate as freeform first');
            return;
          }
          meta.action();
        }
      });

      dd.appendChild(btn);
    });

    if (window.Icons) Icons.refresh();
  }

  function openDropdown() {
    _buildDropdown();
    const dd = _dropdown();
    if (dd) dd.classList.add('open');
    const btn = _overflowBtn();
    if (btn) btn.classList.add('active');
  }

  function closeDropdown() {
    const dd = _dropdown();
    if (dd) dd.classList.remove('open');
    const btn = _overflowBtn();
    if (btn) btn.classList.remove('active');
  }

  function toggleDropdown() {
    const dd = _dropdown();
    if (dd?.classList.contains('open')) closeDropdown();
    else openDropdown();
  }

  function recalculate() {
    _overflowIds = [];
    COLLAPSIBLE_GROUPS.forEach(id => _show(id));
    const overflowBtn = _overflowBtn();
    const moreSep = document.getElementById('tb-sep-overflow');
    if (overflowBtn) overflowBtn.classList.remove('visible');
    if (moreSep) moreSep.style.display = 'none';

    for (const id of COLLAPSIBLE_GROUPS) {
      if (!_isOverflowing()) break;
      _hide(id);
      if (OVERFLOW_META[id]) _overflowIds.unshift(id);
    }

    if (_overflowIds.length > 0) {
      if (overflowBtn) overflowBtn.classList.add('visible');
      if (moreSep) moreSep.style.display = '';
    }

    const dd = _dropdown();
    if (dd?.classList.contains('open')) _buildDropdown();
  }

  // ── Progressive More menu (.tb-defer) ─────────────────────────────────────

  function _deferredControls() {
    return Array.from(document.querySelectorAll('[data-more-label].tb-defer'));
  }

  function _cloneIcon(source) {
    const lucide = source.querySelector('[data-lucide]');
    if (lucide) {
      const iconEl = document.createElement('i');
      iconEl.setAttribute('data-lucide', lucide.getAttribute('data-lucide'));
      return iconEl;
    }
    const svg = source.querySelector('svg');
    if (svg) return svg.cloneNode(true);
    const spacer = document.createElement('span');
    spacer.style.cssText = 'width:14px;height:14px;flex-shrink:0;display:inline-block;';
    return spacer;
  }

  function _buildMoreMenu() {
    const menu = _moreMenu();
    if (!menu) return;

    menu.innerHTML = '';
    const byGroup = {};
    _deferredControls().forEach(el => {
      // Context-only chips stay out of More when they have no permanent home there —
      // variant is both More + context; keep it listed.
      const group = el.getAttribute('data-more-group') || 'tools';
      if (!byGroup[group]) byGroup[group] = [];
      byGroup[group].push(el);
    });

    let wrote = false;
    MORE_GROUP_ORDER.forEach(group => {
      const items = byGroup[group];
      if (!items?.length) return;
      if (wrote) {
        const sep = document.createElement('div');
        sep.className = 'tb-more-sep';
        sep.setAttribute('role', 'separator');
        menu.appendChild(sep);
      }
      const heading = document.createElement('div');
      heading.className = 'tb-more-heading';
      heading.textContent = MORE_GROUP_LABELS[group] || group;
      menu.appendChild(heading);

      items.forEach(src => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tb-more-item';
        btn.setAttribute('role', 'menuitem');
        btn.appendChild(_cloneIcon(src));

        const label = document.createElement('span');
        label.textContent = src.getAttribute('data-more-label') || src.title || src.id;
        btn.appendChild(label);

        const shortcut = src.getAttribute('data-more-shortcut');
        if (shortcut) {
          const kbd = document.createElement('kbd');
          kbd.textContent = shortcut;
          btn.appendChild(kbd);
        }

        btn.addEventListener('click', () => {
          closeMoreMenu();
          // Prefer tool switch when data-tool is set (covers deferred draw tools)
          const tool = src.getAttribute('data-tool');
          if (tool && window.Panel) {
            if (typeof SiteTruth !== 'undefined' && SiteTruth.hasLiveHtml && SiteTruth.hasLiveHtml()
                && SiteTruth.isFreeformTool && SiteTruth.isFreeformTool(tool)) {
              SiteTruth.blockFreeformTools();
              return;
            }
            Panel.setTool(tool);
            return;
          }
          src.click();
        });

        menu.appendChild(btn);
      });
      wrote = true;
    });

    if (window.Icons) Icons.refresh();
  }

  function openMoreMenu() {
    _buildMoreMenu();
    const menu = _moreMenu();
    const btn = _moreBtn();
    if (menu) {
      menu.hidden = false;
      menu.classList.add('open');
    }
    if (btn) {
      btn.classList.add('active');
      btn.setAttribute('aria-expanded', 'true');
    }
    closeDropdown();
  }

  function closeMoreMenu() {
    const menu = _moreMenu();
    const btn = _moreBtn();
    if (menu) {
      menu.classList.remove('open');
      menu.hidden = true;
    }
    if (btn) {
      btn.classList.remove('active');
      btn.setAttribute('aria-expanded', 'false');
    }
  }

  function toggleMoreMenu() {
    const menu = _moreMenu();
    if (menu && !menu.hidden && menu.classList.contains('open')) closeMoreMenu();
    else openMoreMenu();
  }

  // ── Context chrome (variant chip + group/ungroup) ─────────────────────────

  function _selectionHasVariants() {
    const S = globalThis.State;
    if (!S?.getElement) return false;
    const id = S.get('selectedElementId');
    if (!id) return false;
    const el = S.getElement(id);
    if (!el) return false;
    // Instance with variant set on main
    if (el.mainId) {
      const main = S.getElement(el.mainId);
      return !!(main?.variants && main.variants.length);
    }
    // Main component that defines variants
    if (el.variants && el.variants.length) return true;
    return false;
  }

  function updateContextChrome() {
    const S = globalThis.State;
    const ids = S?.getSelectedIds?.() || [];
    const multi = ids.length >= 2;
    const hasVariant = _selectionHasVariants();

    document.querySelectorAll('.tb-context[data-context="variant"]').forEach(el => {
      el.classList.toggle('is-context-visible', hasVariant);
      if (!hasVariant) el.style.display = '';
    });

    document.querySelectorAll('.stb-context[data-context="multiselect"]').forEach(el => {
      el.classList.toggle('is-context-visible', multi);
    });
  }

  // ── Init ──────────────────────────────────────────────────────────────────

  function init() {
    const topbar = _topbar();
    if (!topbar) return;

    const sepDraw  = topbar.querySelector('.tb-sep[data-sep="after-draw"]');
    const sepGroup = topbar.querySelector('.tb-sep[data-sep="after-group"]');
    if (sepDraw  && !sepDraw.id)  sepDraw.id  = 'tb-sep-after-draw';
    if (sepGroup && !sepGroup.id) sepGroup.id = 'tb-sep-after-group';

    const overflowBtn = _overflowBtn();
    if (overflowBtn) {
      overflowBtn.addEventListener('click', e => {
        e.stopPropagation();
        closeMoreMenu();
        toggleDropdown();
      });
    }

    const moreBtn = _moreBtn();
    if (moreBtn) {
      moreBtn.addEventListener('click', e => {
        e.stopPropagation();
        closeDropdown();
        toggleMoreMenu();
      });
    }

    document.addEventListener('click', e => {
      if (!e.target.closest('#tb-overflow-btn')) closeDropdown();
      if (!e.target.closest('#tb-more-wrap')) closeMoreMenu();
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        closeMoreMenu();
        closeDropdown();
      }
    });

    const ro = new ResizeObserver(() => recalculate());
    ro.observe(topbar);

    recalculate();
    updateContextChrome();

    // Selection hooks live here so chrome updates even before a separate wire-up
    const S = globalThis.State;
    if (S?.on) {
      S.on('selectedElementId', updateContextChrome);
      S.on('elements', updateContextChrome);
    }
  }

  return {
    init,
    recalculate,
    openDropdown,
    closeDropdown,
    openMoreMenu,
    closeMoreMenu,
    updateContextChrome,
  };

})();

globalThis.Topbar = Topbar;
