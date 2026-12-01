/**
 * Inspect.js — Developer inspect mode
 * Hover any element to see its CSS values. Click any value to copy.
 */
const Inspect = (/** Initialize the inspect module in its private scope. */ () => {

  let _active    = false;
  let _tooltip   = null;
  let _surface   = null;
  let _overlay   = null; // highlight box
  let _pinned    = null; // pinned element id (click to pin)

  // ── Tooltip creation ─────────────────────────

  /** Create tooltip. Returns el. */
  function _createTooltip() {
    const el = document.createElement('div');
    el.id = 'inspect-tooltip';
    el.style.cssText = `
      position: fixed; z-index: 9999; pointer-events: none;
      background: #1a1a2e; color: #e2e8f0;
      border: 1px solid #374151; border-radius: 8px;
      padding: 10px 12px; font-size: 11px; font-family: 'JetBrains Mono', 'Fira Mono', monospace;
      box-shadow: 0 8px 24px rgba(0,0,0,0.4); min-width: 200px; max-width: 280px;
      line-height: 1.6; display: none;
    `;
    document.body.appendChild(el);
    return el;
  }

  /** Create overlay. Returns el. */
  function _createOverlay() {
    const el = document.createElement('div');
    el.id = 'inspect-overlay';
    el.style.cssText = `
      position: absolute; pointer-events: none; z-index: 8000;
      border: 2px solid #06b6d4; border-radius: 2px;
      background: rgba(6,182,212,0.08);
      box-shadow: 0 0 0 1px rgba(6,182,212,0.3);
      transition: all 80ms ease; display: none;
    `;
    return el;
  }

  // ── Value formatting ──────────────────────────

  /** Compute fill value. Returns the value selected by the condition. */
  function _fillValue(el) {
    if (el.fillType === 'linear' && el.gradient) {
      const stops = (el.gradient.stops||[]).map(/** Build the formatted text. */ s=>`${s.color} ${s.position}%`).join(', ');
      return `linear-gradient(${el.gradient.angle||90}deg, ${stops})`;
    }
    if (el.fillType === 'radial' && el.gradient) {
      const stops = (el.gradient.stops||[]).map(/** Build the formatted text. */ s=>`${s.color} ${s.position}%`).join(', ');
      return `radial-gradient(circle, ${stops})`;
    }
    const f = el.fill || 'transparent';
    return f.startsWith('--') ? `var(${f})` : f;
  }

  /** Build rows. Returns rows. */
  function _buildRows(el) {
    const rows = [];

    // Layout
    rows.push({ label: 'x',      value: `${el.x}px`,      prop: 'x'      });
    rows.push({ label: 'y',      value: `${el.y}px`,      prop: 'y'      });
    rows.push({ label: 'width',  value: `${el.width}px`,  prop: 'width'  });
    rows.push({ label: 'height', value: el.height === 'auto' ? 'auto' : `${el.height}px`, prop: 'height' });

    if (el.borderRadius) rows.push({ label: 'border-radius', value: `${el.borderRadius}px`, prop: 'borderRadius' });
    if (el.rotation)     rows.push({ label: 'rotation',      value: `${el.rotation}deg`,    prop: 'rotation'     });
    if (el.opacity !== undefined && el.opacity !== 100)
      rows.push({ label: 'opacity', value: `${el.opacity}%`, prop: 'opacity' });

    // Fill
    const fill = _fillValue(el);
    if (fill && fill !== 'transparent') rows.push({ label: 'background', value: fill, prop: 'fill' });

    // Border
    if (el.borderWidth > 0) {
      rows.push({ label: 'border', value: `${el.borderWidth}px solid ${el.borderColor}`, prop: 'border' });
    }

    // Typography
    if (el.type === 'text' || el.fontSize) {
      rows.push({ label: 'font-family',  value: el.fontFamily,             prop: 'fontFamily'    });
      rows.push({ label: 'font-size',    value: `${el.fontSize}px`,        prop: 'fontSize'      });
      rows.push({ label: 'font-weight',  value: String(el.fontWeight),      prop: 'fontWeight'    });
      rows.push({ label: 'line-height',  value: String(el.lineHeight),      prop: 'lineHeight'    });
      rows.push({ label: 'color',        value: el.textColor || '#111827',  prop: 'textColor'     });
      if (el.letterSpacing) rows.push({ label: 'letter-spacing', value: `${el.letterSpacing}px`, prop: 'letterSpacing' });
    }

    // Shadow
    const allShadows = [];
    if (el.shadow && el.shadow.blur) allShadows.push(el.shadow);
    if (el.shadows) el.shadows.filter(/** Exclude s.enabled against false. */ s=>s.enabled!==false).forEach(/** Collect this entry in allShadows. */ s=>allShadows.push(s));
    if (allShadows.length) {
      const sv = allShadows.map(/** Build the formatted text. */ s=>`${s.inner?'inset ':''}${s.x||0}px ${s.y||0}px ${s.blur||0}px ${s.spread||0}px ${s.color}`).join(', ');
      rows.push({ label: 'box-shadow', value: sv, prop: 'shadow' });
    }

    return rows;
  }

  /** Render tooltip. */
  function _renderTooltip(el, rows) {
    const typeColor = { rect:'#86efac', ellipse:'#86efac', text:'#fde68a', frame:'#a5b4fc', image:'#f9a8d4', lottie:'#c4b5fd', component:'#c4b5fd', pen:'#6ee7b7' };
    const tc = typeColor[el.type] || '#e2e8f0';

    // Check for page navigation link
    const links   = (typeof State !== 'undefined') ? State.getProtoLinksFrom(el.id) : [];
    const navLink = links.find(/** Check l.action against navigate_page and select l.target page id. */ l => l.action === 'navigate_page' && l.targetPageId);
    const navPage = navLink ? (State.get('pages') || []).find(/** Match p.id to nav link.target page id. */ p => p.id === navLink.targetPageId) : null;

    let html = `<div style="margin-bottom:7px;padding-bottom:6px;border-bottom:1px solid #374151;display:flex;align-items:center;gap:6px;">
      <span style="color:${tc};font-weight:600;">${el.type}</span>
      <span style="color:#9ca3af;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${el.label}</span>
      <span style="color:#4b5563;font-size:10px;">${el.width}×${el.height}</span>
    </div>`;

    // Navigation badge — shown when element links to another page
    if (navPage) {
      html += `<div style="margin-bottom:7px;padding:5px 8px;background:rgba(6,182,212,0.12);border:1px solid rgba(6,182,212,0.3);border-radius:5px;display:flex;align-items:center;gap:6px;cursor:pointer;" title="Click element to navigate">
        <span style="color:#06b6d4;font-size:11px;">&#8594;</span>
        <span style="color:#06b6d4;font-size:10.5px;font-weight:500;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Click to go to “${navPage.name}”</span>
      </div>`;
    }

    rows.forEach(/** Update html from rows. */ row => {
      const short = row.value.length > 28 ? row.value.slice(0,26)+'…' : row.value;
      // Color swatch for color values
      const isColor = /^#|^rgb|^hsl|^transparent/.test(row.value);
      const swatch  = isColor ? `<span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${row.value};border:1px solid rgba(255,255,255,0.15);margin-right:4px;vertical-align:middle;"></span>` : '';
      html += `<div class="inspect-row" data-copy="${row.value}" style="display:flex;justify-content:space-between;align-items:center;padding:1px 0;cursor:pointer;border-radius:3px;gap:6px;" title="Click to copy">
        <span style="color:#94a3b8;white-space:nowrap;">${row.label}</span>
        <span style="color:#e2e8f0;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${swatch}${short}</span>
      </div>`;
    });

    html += `<div style="margin-top:6px;padding-top:5px;border-top:1px solid #374151;color:#4b5563;font-size:10px;">${navPage ? 'Click element to navigate · ' : ''}Click any value to copy</div>`;

    if (typeof CodeGen !== 'undefined' && CodeGen.getRaw) {
      try {
        const css = CodeGen.getRaw('css', el.id);
        if (css && css.trim()) {
          const short = css.length > 280 ? css.slice(0, 278) + '…' : css;
          html += `<div class="inspect-css-block" data-copy="${css.replace(/"/g, '&quot;')}" title="Click to copy CSS">${short.replace(/</g, '&lt;')}</div>`;
        }
      } catch (_) { /* skip */ }
    }

    _tooltip.innerHTML = html;
    _tooltip.style.pointerEvents = 'auto';

    // Copy click handlers
    _tooltip.querySelectorAll('.inspect-row, .inspect-css-block').forEach(/** Apply r.addEventListener to this entry. */ r => {
      r.addEventListener('mouseenter', /** Handle mouseenter for r; update r.style.background. */ () => r.style.background = 'rgba(255,255,255,0.05)');
      r.addEventListener('mouseleave', /** Handle mouseleave for r; update r.style.background. */ () => r.style.background = '');
      r.addEventListener('click', /** Handle click for r; run e.stopPropagation and navigator.clipboard.writeText.then. */ e => {
        e.stopPropagation();
        navigator.clipboard.writeText(r.dataset.copy).then(/** Continue the render tooltip workflow after completion. */ () => {
          const orig = r.style.background;
          r.style.background = 'rgba(6,182,212,0.2)';
          setTimeout(/** Defer render tooltip work until this scheduled callback. */ () => r.style.background = orig, 500);
          if (typeof UI !== 'undefined') UI.showToast('Copied: ' + r.dataset.copy.slice(0,30));
        });
      });
    });
  }

  /** Position tooltip. */
  function _positionTooltip(mouseX, mouseY) {
    if (!_tooltip) return;
    const tw = _tooltip.offsetWidth  || 240;
    const th = _tooltip.offsetHeight || 200;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let x = mouseX + 16;
    let y = mouseY + 16;
    if (x + tw > vw - 8) x = mouseX - tw - 12;
    if (y + th > vh - 8) y = mouseY - th - 12;
    _tooltip.style.left = x + 'px';
    _tooltip.style.top  = y + 'px';
  }

  // ── Overlay positioning ───────────────────────

  /** Position overlay. */
  function _positionOverlay(el, surface) {
    if (!_overlay) return;
    const zoom   = (typeof Canvas !== 'undefined') ? Canvas.getZoom() : 100;
    const scale  = zoom / 100;
    const vp     = document.getElementById('canvas-viewport');
    if (!vp) return;
    const vpRect = vp.getBoundingClientRect();
    const srRect = surface.getBoundingClientRect();

    const ox = srRect.left - vpRect.left + vp.scrollLeft;
    const oy = srRect.top  - vpRect.top  + vp.scrollTop;

    _overlay.style.left   = (ox + el.x * scale) + 'px';
    _overlay.style.top    = (oy + el.y * scale) + 'px';
    _overlay.style.width  = (el.width  * scale) + 'px';
    _overlay.style.height = (el.height === 'auto' ? 40 : el.height * scale) + 'px';
    _overlay.style.display = '';
  }

  // ── Mode activation ───────────────────────────

  /** Compute enable. */
  function enable() {
    if (_active) return;
    _active = true;
    _surface = document.getElementById('canvas-surface');
    if (!_surface) return;

    if (!_tooltip) _tooltip = _createTooltip();
    if (!_overlay) {
      _overlay = _createOverlay();
      const vp = document.getElementById('canvas-viewport');
      if (vp) vp.appendChild(_overlay);
    }

    _surface.addEventListener('mousemove', _onMove);
    _surface.addEventListener('mouseleave', _onLeave);
    _surface.addEventListener('click', _onClick, true);
    document.addEventListener('keydown', _onKey);

    // Visual indicator
    document.body.classList.add('inspect-mode');
  }

  /** Compute disable. */
  function disable() {
    if (!_active) return;
    _active = false;
    _surface && _surface.removeEventListener('mousemove', _onMove);
    _surface && _surface.removeEventListener('mouseleave', _onLeave);
    _surface && _surface.removeEventListener('click', _onClick, true);
    document.removeEventListener('keydown', _onKey);
    if (_tooltip) _tooltip.style.display = 'none';
    if (_overlay) _overlay.style.display = 'none';
    _pinned = null;
    document.body.classList.remove('inspect-mode');
  }

  /** Toggle the supplied value. Returns active. */
  function toggle() {
    _active ? disable() : enable();
    return _active;
  }

  /** Check whether active. Returns active. */
  function isActive() { return _active; }

  // ── Event handlers ────────────────────────────

  /** Handle move. */
  function _onMove(e) {
    if (_pinned) return; // stay on pinned element
    const domEl = e.target.closest('.canvas-element');
    if (!domEl) {
      if (_tooltip) _tooltip.style.display = 'none';
      if (_overlay) _overlay.style.display = 'none';
      return;
    }
    const id = domEl.dataset.elementId || domEl.dataset.id || domEl.id.replace('el-', '');
    const el = State.getElement(id);
    if (!el) return;

    const rows    = _buildRows(el);
    const links   = (typeof State !== 'undefined') ? State.getProtoLinksFrom(el.id) : [];
    const hasNav  = links.some(/** Check l.action against navigate_page and select l.target page id. */ l => l.action === 'navigate_page' && l.targetPageId);
    _tooltip.style.display = 'block';
    _renderTooltip(el, rows);
    _positionTooltip(e.clientX, e.clientY);
    _positionOverlay(el, _surface);
    // Show pointer cursor on navigable elements
    if (_overlay) _overlay.style.cursor = hasNav ? 'pointer' : 'default';
  }

  /** Handle leave. */
  function _onLeave() {
    if (_pinned) return;
    if (_tooltip) _tooltip.style.display = 'none';
    if (_overlay) _overlay.style.display = 'none';
  }

  /** Handle click. */
  function _onClick(e) {
    if (e.target.closest('#inspect-tooltip')) return;
    const domEl = e.target.closest('.canvas-element');
    if (!domEl) { _pinned = null; return; }
    const id = domEl.dataset.elementId || domEl.dataset.id || domEl.id.replace('el-', '');

    // ── Proto navigation ───────────────────────────
    // If the element has a navigate_page link, switch to that page.
    // Single-click navigates; inspect tooltip still appears on hover.
    const links = (typeof State !== 'undefined') ? State.getProtoLinksFrom(id) : [];
    const navLink = links.find(/** Check l.action against navigate_page and select l.target page id. */ l => l.action === 'navigate_page' && l.targetPageId);
    if (navLink) {
      e.stopPropagation();
      e.preventDefault();
      _pinned = null;
      if (_tooltip) _tooltip.style.display = 'none';
      if (_overlay) _overlay.style.display = 'none';

      // Use Pages.switchTo if exposed, otherwise call the chain directly
      if (window.Pages && typeof Pages.switchTo === 'function') {
        Pages.switchTo(navLink.targetPageId);
      } else {
        State._flushActivePage && State._flushActivePage();
        State.switchPage(navLink.targetPageId);
        const fw = State.get('frameWidth') || 1440;
        const fh = State.get('frameHeight') || 900;
        const frameEl = document.getElementById('canvas-frame');
        if (frameEl) {
          frameEl.style.width  = fw + 'px';
          frameEl.style.height = fh + 'px';
        }
        if (window.Canvas) { Canvas.renderAll(); Canvas.selectElement(null); }
        if (window.Panel)  Panel.refresh && Panel.refresh();
        if (window.Pages)  Pages.render && Pages.render();
        if (window.Icons)  Icons.refresh();
      }

      const pg = State.get('pages').find(/** Match p.id to nav link.target page id. */ p => p.id === navLink.targetPageId);
      if (typeof UI !== 'undefined') UI.showToast('→ ' + (pg ? pg.name : 'Page'));
      return;
    }

    // ── Pin / unpin ──────────────────────────────
    if (_pinned === id) {
      _pinned = null;
      return;
    }
    _pinned = id;
  }

  /** Handle key. */
  function _onKey(e) {
    if (e.key === 'Escape') {
      if (_pinned) { _pinned = null; return; }
      disable();
      // Deactivate inspect button
      const btn = document.getElementById('btn-inspect');
      if (btn) btn.classList.remove('active');
    }
  }

  return { enable, disable, toggle, isActive };

})();

globalThis.Inspect = Inspect;