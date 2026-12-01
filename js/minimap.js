/**
 * minimap.js — more Design Tool
 *
 * A floating minimap in the bottom-right of the canvas viewport.
 * Shows a scaled-down thumbnail of the full artboard with a draggable
 * viewport indicator. Clicking or dragging on the minimap scrolls the
 * canvas to that position.
 *
 * Hooks into:
 *   State       — reads elements, layerOrder, frameWidth/Height
 *   Canvas      — reads getZoom(), listens to renderAll events
 *   canvas-viewport / canvas-surface DOM nodes
 *
 * Usage: Minimap.init() called after Canvas.init() in app.js
 */

const Minimap = (/** Initialize the minimap module in its private scope. */ function () {

  // ── Config ────────────────────────────────────
  const MAP_W     = 180;   // minimap width  px
  const MAP_H     = 120;   // minimap height px
  const PADDING   = 12;    // distance from canvas-viewport edges
  const DEBOUNCE  = 60;    // ms between redraws on scroll/resize

  // ── State ─────────────────────────────────────
  let _wrap     = null;   // outer container div
  let _canvas   = null;   // HTMLCanvasElement for drawing
  let _ctx      = null;
  let _vp       = null;   // #canvas-viewport
  let _surface  = null;   // #canvas-surface
  let _visible  = false; // start hidden — user opens it manually
  let _dragging = false;
  let _dpr      = window.devicePixelRatio || 1;
  let _raf      = null;
  let _dirty    = true;
  let _scrollTimer = null;

  // ── Build DOM ─────────────────────────────────
  /** Build the supplied value. */
  function _build() {
    if (_wrap) return true; // already built
    _vp      = document.getElementById('canvas-viewport');
    _surface = document.getElementById('canvas-surface');
    if (!_vp || !_surface) return false;

    _wrap = document.createElement('div');
    _wrap.id = 'minimap-wrap';
    _wrap.title = 'Canvas minimap — click or drag to navigate. Double-click to toggle.';
    _wrap.style.cssText = [
      'position:absolute',
      `bottom:${PADDING}px`,
      `right:${PADDING}px`,
      `width:${MAP_W}px`,
      `height:${MAP_H + 24}px`, // +24 for header bar
      'z-index:4000',
      'border-radius:8px',
      'overflow:hidden',
      'box-shadow:0 4px 20px rgba(0,0,0,0.22)',
      'border:1px solid rgba(255,255,255,0.12)',
      'background:#1a1a2e',
      'user-select:none',
      'transition:opacity 0.2s',
    ].join(';');

    // Header bar
    const header = document.createElement('div');
    header.style.cssText = [
      'height:24px',
      'background:#252535',
      'display:flex',
      'align-items:center',
      'justify-content:space-between',
      'padding:0 8px',
      'flex-shrink:0',
      'cursor:default',
    ].join(';');
    header.innerHTML = `
      <span style="font-size:9.5px;font-weight:500;color:rgba(255,255,255,0.45);letter-spacing:0.07em;text-transform:uppercase;font-family:var(--font-code,'DM Mono',monospace)">Map</span>
      <button id="minimap-toggle-btn" title="Hide minimap" style="width:14px;height:14px;background:none;border:none;cursor:pointer;color:rgba(255,255,255,0.3);display:flex;align-items:center;justify-content:center;padding:0;border-radius:3px;transition:color 0.1s">
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
          <line x1="1" y1="1" x2="9" y2="9"/><line x1="9" y1="1" x2="1" y2="9"/>
        </svg>
      </button>`;
    _wrap.appendChild(header);

    // Canvas
    _canvas = document.createElement('canvas');
    _canvas.style.cssText = `display:block;width:${MAP_W}px;height:${MAP_H}px;cursor:crosshair;`;
    _canvas.width  = Math.round(MAP_W  * _dpr);
    _canvas.height = Math.round(MAP_H  * _dpr);
    _ctx = _canvas.getContext('2d');
    _ctx.scale(_dpr, _dpr);
    _wrap.appendChild(_canvas);

    // Append to canvas-wrapper (parent of viewport) so it's not clipped by viewport overflow
    const _canvasWrapper = document.getElementById('canvas-wrapper') || _vp;
    _canvasWrapper.style.position = 'relative';
    _canvasWrapper.appendChild(_wrap);

    // Close button
    header.querySelector('#minimap-toggle-btn').addEventListener('click', /** Handle click for header.querySelector; run e.stopPropagation and hide. */ e => {
      e.stopPropagation();
      hide();
    });

    // Click / drag on canvas to scroll
    _canvas.addEventListener('mousedown', _onMapMouseDown);

    // Keyboard shortcut: Ctrl+M  to toggle
    document.addEventListener('keydown', /** Handle keydown for document; run e.preventDefault and hide. */ e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'm') {
        e.preventDefault();
        _visible ? hide() : show();
      }
    });

    return true;
  }

  // ── Coordinate helpers ────────────────────────
  // Convert minimap canvas pixel → artboard pixel
  /** Map to artboard. Returns an object containing ax, ay. */
  function _mapToArtboard(mx, my) {
    const fw = State.get('frameWidth')  || 1440;
    const fh = State.get('frameHeight') || 900;
    const scaleX = MAP_W / fw;
    const scaleY = MAP_H / fh;
    const s = Math.min(scaleX, scaleY);
    const offX = (MAP_W - fw * s) / 2;
    const offY = (MAP_H - fh * s) / 2;
    return {
      ax: (mx - offX) / s,
      ay: (my - offY) / s,
    };
  }

  // Convert artboard pixel → minimap canvas pixel
  /** Compute artboard to map. Returns an object containing mx, my. */
  function _artboardToMap(ax, ay) {
    const fw = State.get('frameWidth')  || 1440;
    const fh = State.get('frameHeight') || 900;
    const scaleX = MAP_W / fw;
    const scaleY = MAP_H / fh;
    const s = Math.min(scaleX, scaleY);
    const offX = (MAP_W - fw * s) / 2;
    const offY = (MAP_H - fh * s) / 2;
    return {
      mx: ax * s + offX,
      my: ay * s + offY,
    };
  }

  // Scroll viewport so the artboard point ax,ay is centered
  /** Compute scroll to artboard. */
  function _scrollToArtboard(ax, ay) {
    const zoom    = (window.Canvas ? Canvas.getZoom() : 100);
    const scale   = zoom / 100;
    const PAD     = 600; // must match canvas.js setZoom PAD
    const vpCX    = _vp.clientWidth  / 2;
    const vpCY    = _vp.clientHeight / 2;
    _vp.scrollLeft = ax * scale + PAD - vpCX;
    _vp.scrollTop  = ay * scale + PAD - vpCY;
  }

  // ── Mouse interaction ─────────────────────────
  /** Handle map mouse down. */
  function _onMapMouseDown(e) {
    e.preventDefault();
    _dragging = true;
    _handleMapClick(e);

    const onMove = /** Handle move. */ ev => { if (_dragging) _handleMapClick(ev); };
    const onUp   = /** Handle up. */ ()  => { _dragging = false; document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup',   onUp);
  }

  /** Handle map click. */
  function _handleMapClick(e) {
    const rect = _canvas.getBoundingClientRect();
    const mx   = e.clientX - rect.left;
    const my   = e.clientY - rect.top;
    const { ax, ay } = _mapToArtboard(mx, my);
    _scrollToArtboard(ax, ay);
  }

  // ── Draw ──────────────────────────────────────
  /** Draw the supplied value. */
  function _draw() {
    if (!_ctx || !_visible) return;
    _dirty = false;

    const fw    = State.get('frameWidth')  || 1440;
    const fh    = State.get('frameHeight') || 900;
    const scaleX = MAP_W / fw;
    const scaleY = MAP_H / fh;
    const s      = Math.min(scaleX, scaleY);
    const offX   = (MAP_W - fw * s) / 2;
    const offY   = (MAP_H - fh * s) / 2;

    _ctx.clearRect(0, 0, MAP_W, MAP_H);

    // Background
    _ctx.fillStyle = '#0e0e16';
    _ctx.fillRect(0, 0, MAP_W, MAP_H);

    // Artboard bg
    _ctx.fillStyle = '#ffffff';
    _roundRect(_ctx, offX, offY, fw * s, fh * s, 2);
    _ctx.fill();

    // Elements
    const elements    = State.peekElements();
    const layerOrder  = State.getLayerOrder();

    layerOrder.forEach(/** Update fill, _ctx.fillStyle, _ctx.font from layerOrder. */ id => {
      const el = elements[id];
      if (!el || el.visible === false) return;
      const ex = offX + el.x * s;
      const ey = offY + el.y * s;
      const ew = Math.max(1, el.width  * s);
      const eh = Math.max(1, el.height * s);

      _ctx.save();

      // Fill
      let fill = el.fill || 'transparent';
      if (el.fillType === 'linear' && el.gradient?.stops) {
        try {
          const grd = _ctx.createLinearGradient(ex, ey, ex + ew, ey + eh);
          el.gradient.stops.forEach(/** Apply grd.addColorStop to this entry. */ st => grd.addColorStop(st.position / 100, st.color));
          fill = grd;
        } catch (_) { fill = el.fill || '#ccc'; }
      }

      if (el.type === 'text') {
        _ctx.fillStyle = el.textColor || '#111827';
        _ctx.font = `${Math.max(4, (el.fontSize || 14) * s)}px system-ui,sans-serif`;
        _ctx.fillText(el.text || '', ex, ey + eh * 0.7, ew);
      } else if (el.type === 'ellipse') {
        _ctx.fillStyle = fill;
        _ctx.beginPath();
        _ctx.ellipse(ex + ew / 2, ey + eh / 2, ew / 2, eh / 2, 0, 0, Math.PI * 2);
        _ctx.fill();
      } else {
        _ctx.fillStyle = fill;
        const r = Math.min((el.borderRadius || 0) * s, ew / 2, eh / 2);
        _roundRect(_ctx, ex, ey, ew, eh, r);
        _ctx.fill();
        if (el.borderWidth && el.borderColor) {
          _ctx.strokeStyle = el.borderColor;
          _ctx.lineWidth   = Math.max(0.5, el.borderWidth * s);
          _roundRect(_ctx, ex, ey, ew, eh, r);
          _ctx.stroke();
        }
      }

      _ctx.restore();
    });

    // Artboard border
    _ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    _ctx.lineWidth   = 0.5;
    _roundRect(_ctx, offX, offY, fw * s, fh * s, 2);
    _ctx.stroke();

    // Viewport indicator
    _drawViewportRect(offX, offY, s, fw, fh);
  }

  /** Draw viewport rect. */
  function _drawViewportRect(offX, offY, s, fw, fh) {
    const zoom   = (window.Canvas ? Canvas.getZoom() : 100);
    const scale  = zoom / 100;
    const PAD    = 600;

    // Current viewport in artboard coords
    const vpLeft   = (_vp.scrollLeft - PAD) / scale;
    const vpTop    = (_vp.scrollTop  - PAD) / scale;
    const vpRight  = vpLeft + _vp.clientWidth  / scale;
    const vpBottom = vpTop  + _vp.clientHeight / scale;

    // Clamp to artboard
    const x1 = Math.max(0, vpLeft);
    const y1 = Math.max(0, vpTop);
    const x2 = Math.min(fw, vpRight);
    const y2 = Math.min(fh, vpBottom);

    if (x2 <= x1 || y2 <= y1) return;

    const rx = offX + x1 * s;
    const ry = offY + y1 * s;
    const rw = (x2 - x1) * s;
    const rh = (y2 - y1) * s;

    // Dim overlay outside viewport
    _ctx.fillStyle = 'rgba(0,0,0,0.35)';
    _ctx.fillRect(offX, offY, fw * s, (y1) * s);
    _ctx.fillRect(offX, ry,   x1 * s, rh);
    _ctx.fillRect(rx + rw, ry, (fw - x2) * s, rh);
    _ctx.fillRect(offX, ry + rh, fw * s, (fh - y2) * s);

    // Viewport box
    _ctx.strokeStyle = '#7c3aed';
    _ctx.lineWidth   = 1.5;
    _ctx.setLineDash([]);
    _roundRect(_ctx, rx, ry, rw, rh, 2);
    _ctx.stroke();

    // Corner handle dots
    _ctx.fillStyle = '#7c3aed';
    [[rx, ry], [rx + rw, ry], [rx, ry + rh], [rx + rw, ry + rh]].forEach(/** Apply _ctx.beginPath and _ctx.arc to this entry. */ ([cx, cy]) => {
      _ctx.beginPath();
      _ctx.arc(cx, cy, 2, 0, Math.PI * 2);
      _ctx.fill();
    });
  }

  /** Compute round rect. */
  function _roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // ── Scheduling ────────────────────────────────
  /** Schedule draw. */
  function _scheduleDraw() {
    if (_raf) return;
    _raf = requestAnimationFrame(/** Defer _draw until this scheduled callback. */ () => {
      _raf = null;
      _draw();
    });
  }

  /** Handle scroll. */
  function _onScroll() {
    clearTimeout(_scrollTimer);
    _scrollTimer = setTimeout(_scheduleDraw, DEBOUNCE);
  }

  // ── Public ────────────────────────────────────
  /** Show the supplied value. */
  function show() {
    _visible = true;
    if (_wrap) _wrap.style.opacity = '1';
    if (_wrap) _wrap.style.pointerEvents = 'auto';
    _scheduleDraw();
    if (window.UI) UI.showToast('Minimap on  (Ctrl+M to toggle)');
  }

  /** Hide the supplied value. */
  function hide() {
    _visible = false;
    if (_wrap) _wrap.style.opacity = '0';
    if (_wrap) _wrap.style.pointerEvents = 'none';
    if (window.UI) UI.showToast('Minimap off  (Ctrl+M to toggle)');
  }

  /** Compute redraw. */
  function redraw() {
    _dirty = true;
    _scheduleDraw();
  }

  /** Initialize the supplied value. */
  function init() {
    if (!_build()) {
      console.warn('[Minimap] Could not find #canvas-viewport or #canvas-surface');
      return;
    }

    // Redraw when elements change
    State.on('elements',  redraw);
    State.on('layerOrder', redraw);
    State.on('zoom',       redraw);

    // Redraw on scroll (viewport indicator moves)
    _vp.addEventListener('scroll', _onScroll, { passive: true });

    // Redraw on viewport resize
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(redraw).observe(_vp);
    }

    // Initial draw
    redraw();
    // Start hidden — user can enable via Ctrl+M or the minimap button
    hide();
  }

  return { init, show, hide, redraw };

})();

globalThis.Minimap = Minimap;

// Self-boot: retries until canvas DOM and State/Canvas globals are ready.
(/** Compute auto init. */ function _autoInit() {
  let _attempts = 0;
  /** Compute try. */
  function _try() {
    _attempts++;
    const vp = document.getElementById('canvas-viewport');
    const sf = document.getElementById('canvas-surface');
    const hasState  = !!globalThis.State;
    const hasCanvas = !!globalThis.Canvas;
    if (vp && sf && hasState && hasCanvas) {
      console.log('[Minimap] booting after', _attempts, 'attempt(s)');
      Minimap.init();
    } else if (_attempts < 40) {
      if (_attempts === 1) console.log('[Minimap] waiting... vp:', !!vp, 'sf:', !!sf, 'State:', hasState, 'Canvas:', hasCanvas);
      setTimeout(_try, 150);
    } else {
      console.warn('[Minimap] gave up. vp:', !!vp, 'sf:', !!sf, 'State:', hasState, 'Canvas:', hasCanvas);
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _try);
  } else {
    _try();
  }
})();