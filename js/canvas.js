/**
 * canvas.js — more Design Tool
 * - Real element rendering from State
 * - Draw tools: rect, ellipse, text, frame, image, pen, component
 * - Drag to move (with snapping)
 * - Resize via handles
 * - Zoom & pan
 * - Grid, rulers
 * - Context menu with real delete/duplicate
 * - Keyboard: Delete, Escape, arrow nudge, Ctrl+D
 */


const Canvas = (/** Initialize the canvas module in its private scope. */ function () {
  // Lazy getters for sibling modules (to avoid redeclaration errors in concatenated bundle)
  let State, Panel, UI, Sync, Settings, AutoLayout, Components, BooleanOps;
  
  const _initModules = /** Initialize modules. */ () => {
    if (!State) {
      State = globalThis.State;
      Panel = globalThis.Panel;
      UI = globalThis.UI;
      Sync = globalThis.Sync;
      Settings = globalThis.Settings;
      AutoLayout = globalThis.AutoLayout;
      Components = globalThis.Components;
      BooleanOps = globalThis.BooleanOps;
    }
  };

  /** Geometry at the active breakpoint (auto-fit + any manual overrides). */
  function _layoutEl(el) {
    if (!el) return el;
    if (typeof CanvasFeatures !== 'undefined' && CanvasFeatures.resolveElement) {
      return CanvasFeatures.resolveElement(el);
    }
    return el;
  }

  /** Compute content bottom. Returns max y. */
  function _contentBottom(elements, fallbackH) {
    const list = elements ? Object.values(elements) : [];
    if (!list.length) return fallbackH || 0;
    let maxY = 0;
    for (let i = 0; i < list.length; i++) {
      const r = _layoutEl(list[i]);
      if (!r) continue;
      const bottom = _visualBounds(r).y2;
      if (bottom > maxY) maxY = bottom;
    }
    return maxY;
  }

  /** Hit-target + chrome transform — must match CanvasOverlay's center-origin rotate/flip. */
  function _elBoxTransform(x, y, el) {
    const parts = ['translate(' + x + 'px,' + y + 'px)'];
    const rot = el && el.rotation ? Number(el.rotation) : 0;
    if (rot) parts.push('rotate(' + rot + 'deg)');
    if (el && (el.flipH || el.flipV)) {
      parts.push('scale(' + (el.flipH ? -1 : 1) + ',' + (el.flipV ? -1 : 1) + ')');
    }
    return parts.join(' ');
  }

  /** Compute local delta. Returns an object containing dx, dy. */
  function _localDelta(dx, dy, rotation) {
    const deg = Number(rotation) || 0;
    if (!deg) return { dx, dy };
    const r = -deg * Math.PI / 180;
    const c = Math.cos(r), s = Math.sin(r);
    return { dx: dx * c - dy * s, dy: dx * s + dy * c };
  }

  // ── DOM ────────────────────────────────────────
  let viewport, frame, zoomShell, surface, canvasWorkspace, zoomLabel, statusZoom, statusCoords;

  // ── Internal ───────────────────────────────────
  let currentZoom   = 100;
  let isPanning     = false;
  let panStart      = { x: 0, y: 0 };
  let panOffset     = { x: 0, y: 0 };

  let isDragging    = false;
  let dragEl        = null;
  let dragElId      = null;
  let dragStartX    = 0;
  let dragStartY    = 0;
  let dragScrollTop = 0;
  let dragScrollFrame = 0;
  let dragOrigX     = 0;
  let dragOrigY     = 0;
  let dragGroupOrig = {}; // id → resolved geometry for multi-drag
  let dragChanged = false;
  let dragComposite = null;

  let isResizing    = false;
  let resizeId      = null;
  let resizeHandle  = '';
  let resizeStart   = {};
  let resizeOrig    = {};
  let resizeAspect  = null;
  let resizeChanged = false;

  let isRotating    = false;
  let rotateId      = null;
  let rotateOrigDeg = 0;
  let rotateStartAngle = 0;
  let rotateStart = {};
  let rotateChanged = false;
  let rotateCenterX = 0;
  let rotateCenterY = 0;

  // Shared selection chrome (8 handles + rotate + label) — one set for the whole canvas.
  // Avoids ~10 extra DOM nodes per element (Wall 3).
  let _selChrome = null;

  // ── DOM cache: id → DOM node (O(1) lookups, avoids querySelector loops) ──
  const _elDomMap = new Map();

  // ── Spatial index for snapping (grid buckets, rebuilt on element move) ────
  // Bucket size in canvas px — elements are indexed by which bucket(s) they touch.
  const _BUCKET_SIZE = 400;
  const _spatialBuckets = new Map(); // "bx,by" → Set of element IDs

  /** Compute spatial key. */
  function _spatialKey(bx, by) { return bx + ',' + by; }

  /** Compute spatial remove. */
  function _spatialRemove(id, el) {
    if (!el) return;
    const bx0 = Math.floor(el.x / _BUCKET_SIZE);
    const bx1 = Math.floor((el.x + el.width)  / _BUCKET_SIZE);
    const by0 = Math.floor(el.y / _BUCKET_SIZE);
    const by1 = Math.floor((el.y + el.height) / _BUCKET_SIZE);
    for (let bx = bx0; bx <= bx1; bx++) {
      for (let by = by0; by <= by1; by++) {
        const k = _spatialKey(bx, by);
        const bucket = _spatialBuckets.get(k);
        if (bucket) { bucket.delete(id); if (!bucket.size) _spatialBuckets.delete(k); }
      }
    }
  }

  /** Compute spatial add. */
  function _spatialAdd(id, el) {
    if (!el) return;
    const bx0 = Math.floor(el.x / _BUCKET_SIZE);
    const bx1 = Math.floor((el.x + el.width)  / _BUCKET_SIZE);
    const by0 = Math.floor(el.y / _BUCKET_SIZE);
    const by1 = Math.floor((el.y + el.height) / _BUCKET_SIZE);
    for (let bx = bx0; bx <= bx1; bx++) {
      for (let by = by0; by <= by1; by++) {
        const k = _spatialKey(bx, by);
        let bucket = _spatialBuckets.get(k);
        if (!bucket) { bucket = new Set(); _spatialBuckets.set(k, bucket); }
        bucket.add(id);
      }
    }
  }

  // Return IDs of elements within SNAP_PROXIMITY of (cx, cy)
  /** Compute spatial query. Returns result. */
  function _spatialQuery(cx, cy, radius) {
    const bx0 = Math.floor((cx - radius) / _BUCKET_SIZE);
    const bx1 = Math.floor((cx + radius) / _BUCKET_SIZE);
    const by0 = Math.floor((cy - radius) / _BUCKET_SIZE);
    const by1 = Math.floor((cy + radius) / _BUCKET_SIZE);
    const result = new Set();
    for (let bx = bx0; bx <= bx1; bx++) {
      for (let by = by0; by <= by1; by++) {
        const bucket = _spatialBuckets.get(_spatialKey(bx, by));
        if (bucket) bucket.forEach(/** Apply result.add to this entry. */ id => result.add(id));
      }
    }
    return result;
  }

  // Rebuild spatial index from scratch (called on full render or element delete)
  /** Compute spatial rebuild. */
  function _spatialRebuild() {
    _spatialBuckets.clear();
    const elements = State.peekElements();
    Object.keys(elements).forEach(/** Apply _spatialAdd and _layoutEl to this entry. */ id => _spatialAdd(id, _layoutEl(elements[id])));
  }
  // ── Text rendering using TextLayoutEngine ─────────────────────────
  /** Render text with engine. Returns layout. */
  async function _renderTextWithEngine(inner, el, ctxForMeasurement) {
    if (!el.text) return;
    
    if (TextLayoutEngine) {
      await TextLayoutEngine.ensureFontsReady();
      if (el.fontFamily) {
        await TextLayoutEngine.ensureFontFamilyLoaded(el.fontFamily);
      }
    }
    
    const box = {
      x: 0,
      y: 0,
      width: el.width,
      height: el.height,
    };
    
    const resolvedTextAlign = el.textAlign || 'left';

    const vAlign = el.verticalAlign || 'center';
    const textBaseline = vAlign === 'top' ? 'top' : vAlign === 'bottom' ? 'bottom' : 'middle';
    const justifyMap  = { top: 'flex-start', center: 'center', bottom: 'flex-end' };

    const options = {
      fontFamily: el.fontFamily || 'Inter, system-ui',
      fontSize: el.fontSize || 14,
      lineHeight: el.lineHeight || 1.5,
      letterSpacing: el.letterSpacing || 0,
      fontWeight: el.fontWeight || 400,
      fontStyle: el.italic ? 'italic' : 'normal',
      textAlign: resolvedTextAlign,
      textWrap: el.textWrap === true,
      maxWidth: el.textWrap === true ? el.width - (el.padding || 0) * 2 : null,
      padding: {
        top: el.padding || 0,
        right: el.padding || 0,
        bottom: el.padding || 0,
        left: el.padding || 0,
      },
      textColor: el.textColor || '#111827',
      ctx: ctxForMeasurement,
    };
    
    // Always use calculateLayout for DOM rendering — line y-coords are ignored
    // in DOM mode; vertical position is controlled by justifyContent instead.
    const layout = TextLayoutEngine.calculateLayout(el.text, box, options);
    
    inner.innerHTML = '';
    
    inner.style.display        = 'flex';
    inner.style.flexDirection  = 'column';
    inner.style.width          = '100%';
    inner.style.height         = '100%';
    inner.style.boxSizing      = 'border-box';
    inner.style.justifyContent = justifyMap[vAlign] || 'center';
    inner.style.alignItems     = resolvedTextAlign === 'center' ? 'center'
                               : resolvedTextAlign === 'right'  ? 'flex-end'
                               : 'flex-start';
    
    layout.lines.forEach(/** Update lineSpan.style.cssText, lineSpan.textContent from layout.lines. */ (line) => {
      const lineSpan = document.createElement('div');
      lineSpan.style.cssText = `
        font-family: ${options.fontFamily};
        font-size: ${options.fontSize}px;
        font-weight: ${options.fontWeight};
        font-style: ${options.fontStyle};
        line-height: ${options.lineHeight};
        letter-spacing: ${options.letterSpacing}px;
        color: ${options.textColor};
        text-align: ${options.textAlign};
        white-space: pre;
        font-feature-settings: "kern" 0, "liga" 0, "calt" 0;
        font-variation-settings: ${TextLayoutEngine.buildVariationSettings(el)};
        ${el.underline ? 'text-decoration: underline;' : ''}
        ${el.strikethrough ? 'text-decoration: line-through;' : ''}
        ${el.textTransform && el.textTransform !== 'none' ? `text-transform: ${el.textTransform};` : ''}
      `;
      lineSpan.textContent = line.text;
      inner.appendChild(lineSpan);
    });
    
    el._cachedLayout = layout;
    return layout;
  }
  // ── Smart snap guides ─────────────────────────
  // Red lines that appear when an element aligns with another
  let _guideLines   = []; // live DOM nodes
  let _shiftHeld    = false;

  document.addEventListener('keydown', /** Handle keydown for document; update _shiftHeld. */ e => { if (e.key === 'Shift') _shiftHeld = true; });
  document.addEventListener('keyup',   /** Handle keyup for document; update _shiftHeld. */ e => { if (e.key === 'Shift') _shiftHeld = false; });

  let isDrawing     = false;
  let drawStartX    = 0;
  let drawStartY    = 0;
  let drawGhost     = null;

  let contextTargetId = null;

  // ── Performance: dirty-flag rAF scheduler ─────────────────────────────────
  // Instead of renderAll() re-painting every element on every state change,
  // we collect dirty element IDs and only re-render those on the next frame.
  // A null entry means "full re-render needed" (layer order changed, etc).
  const _dirty       = new Set();   // element IDs that need re-rendering
  let   _fullRender  = false;       // true = re-render everything next frame
  let   _rafPending  = false;       // rAF already scheduled?
  // Snapshot of the last-rendered layerOrder key. If a full-render is triggered
  // solely because layerOrder changed (not elements), we only need to update
  // zIndex on existing DOM nodes — not re-run _renderElementNow for every element.
  let   _lastLayerOrderKey = '';    // layerOrder.join(',') from previous render
  let   _lastElementCount  = 0;    // element count from previous render
  // Set to true by the 'elementChanged' subscriber so the following 'elements'
  // event doesn't also trigger a full renderAll (would undo the dirty optimisation).
  let   _suppressNextElementsRender = false;

  /** Schedule dirty. */
  function _scheduleDirty(id) {
    if (!_fullRender) _dirty.add(id);
    _scheduleRaf();
  }
  /** Schedule full render. */
  function _scheduleFullRender() {
    _fullRender = true;
    _dirty.clear();
    _scheduleRaf();
  }
  /** Schedule raf. */
  function _scheduleRaf() {
    if (_rafPending) return;
    _rafPending = true;
    requestAnimationFrame(/** Defer _dirty.clear and _renderAllNow until this scheduled callback. */ () => {
      _rafPending = false;
      if (_fullRender) {
        _fullRender = false;
        _dirty.clear();
        _renderAllNow();
      } else {
        const ids = [];
        _dirty.forEach(/** Apply State.peekElements and _renderElementNow to this entry. */ id => {
          ids.push(id);
          const el = State.peekElements()[id];
          if (el) _renderElementNow(el);
          _cullElement(id);
        });
        _dirty.clear();
        _syncSelectionHighlight();
        _paintDirty(ids);
      }
    });
  }

  // ── Performance: viewport culling ─────────────────────────────────────────
  // Elements outside the visible viewport are kept as lightweight placeholders
  // (display:none) so the browser doesn't paint them. They are mounted/unmounted
  // as the user pans or zooms.
  /** Read viewport bounds. Returns an object containing left, top, right, bottom. */
  function _getViewportBounds() {
    if (!viewport || !surface) return null;
    const scale = currentZoom / 100;
    // Viewport scroll position in surface (canvas) coordinates
    const PAD   = 600; // matches setZoom PAD
    const left  = (viewport.scrollLeft - PAD) / scale;
    const top   = (viewport.scrollTop  - PAD) / scale;
    const right  = left + viewport.clientWidth  / scale;
    const bottom = top  + viewport.clientHeight / scale;
    // Add a generous margin so elements are mounted just before they appear
    const MARGIN = 200;
    return { left: left - MARGIN, top: top - MARGIN, right: right + MARGIN, bottom: bottom + MARGIN };
  }

  /** Compute cull element. */
  function _cullElement(id) {
    if (Date.now() < _cullingSuspendedUntil) return;
    if (!State.elementCount || State.elementCount() < CULL_MIN_ELEMENTS) return;
    const dom = _elDomMap.get(id);
    const el = State.peekElements()[id];
    if (!dom || !el) return;
    const vp = _getViewportBounds();
    const selected = State.getSelectedIds().indexOf(id) !== -1;
    dom.style.display = (selected || _inViewport(_layoutEl(el), vp)) ? '' : 'none';
  }

  /** Paint dirty. */
  function _paintDirty(ids) {
    if (!globalThis.CanvasOverlay) return;
    if (typeof CanvasOverlay.scheduleDirty === 'function') {
      ids.forEach(/** Apply CanvasOverlay.scheduleDirty to this entry. Marks the document as changed. */ id => { if (id) CanvasOverlay.scheduleDirty(id); });
      return;
    }
    CanvasOverlay.scheduleRender();
  }

  /** Compute in viewport. */
  function _inViewport(el, vp) {
    if (!vp) return true; // if we can't compute viewport, show everything
    return el.x < vp.right  && el.x + el.width  > vp.left &&
           el.y < vp.bottom && el.y + el.height > vp.top;
  }

  // Sync viewport visibility for all elements (called on pan/zoom)
  const CULL_MIN_ELEMENTS = 120;
  let _cullingSuspendedUntil = 0;

  /** Compute suspend viewport culling. */
  function suspendViewportCulling(ms) {
    _cullingSuspendedUntil = Date.now() + (ms || 5000);
    _elDomMap.forEach(/** Update dom.style.display from _elDomMap. */ dom => { dom.style.display = ''; });
  }

  /** Synchronize viewport culling. */
  function _syncViewportCulling() {
    if (Date.now() < _cullingSuspendedUntil) {
      _elDomMap.forEach(/** Update dom.style.display from _elDomMap. */ dom => { dom.style.display = ''; });
      return;
    }
    const elements = State.peekElements ? State.peekElements() : State.getAllElements();
    const count = elements ? Object.keys(elements).length : 0;
    if (count < CULL_MIN_ELEMENTS) {
      _elDomMap.forEach(/** Update dom.style.display from _elDomMap. */ dom => { dom.style.display = ''; });
      return;
    }
    if (!surface) return;
    const vp = _getViewportBounds();
    if (!vp) return;
    const selectedIds = State.getSelectedIds();
    // Use DOM cache instead of querySelectorAll — O(map) vs O(DOM scan)
    _elDomMap.forEach(/** Update dom.style.display from _elDomMap. */ (dom, id) => {
      const el = elements[id];
      if (!el) return;
      const r = _layoutEl(el);
      dom.style.display = (selectedIds.includes(id) || _inViewport(r, vp)) ? '' : 'none';
    });
  }

  const ZOOM_MIN  = 10;
  const ZOOM_MAX  = 400;
  const ZOOM_STEP = 10;
  const SNAP      = 8;

  const BREAKPOINT_VIEW_ZOOM = { desktop: null, tablet: 768, mobile: 390 };
  let _zoomBeforeBreakpoint = null;

  /** Compute center artboard in viewport. */
  function _centerArtboardInViewport() {
    if (!viewport || !frame) return;
    viewport.scrollLeft = Math.max(0, (frame.offsetWidth  - viewport.clientWidth)  / 2);
    viewport.scrollTop  = Math.max(0, (frame.offsetHeight - viewport.clientHeight) / 2);
  }

  /**
   * Real breakpoint artboard — frame is sized by setActiveBreakpoint; fit viewport.
   */
  function applyBreakpointCanvasView(bpId) {
    if (canvasWorkspace) {
      canvasWorkspace.classList.remove('bp-view-tablet', 'bp-view-mobile');
      if (bpId === 'tablet') canvasWorkspace.classList.add('bp-view-tablet');
      if (bpId === 'mobile') canvasWorkspace.classList.add('bp-view-mobile');
    }
    _zoomBeforeBreakpoint = null;
    zoomToFit();
    requestAnimationFrame(_centerArtboardInViewport);
  }

  // ── Zoom ──────────────────────────────────────
  /** Compute zoom origin. Returns an array. */
  function _zoomOrigin() {
    if (!viewport) return [undefined, undefined];
    return [viewport.clientWidth / 2, viewport.clientHeight / 2];
  }

  /** Set zoom. */
  function setZoom(val, originX, originY) {
    _initModules();
    const prevZoom  = currentZoom;
    currentZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round(val)));
    const scale = currentZoom / 100;
    const fw    = State.get('frameWidth')  || 1440;
    const fh    = State.get('frameHeight') || 900;

    // Padding around the artboard — generous like Figma so there's
    // always comfortable empty canvas space on all sides.
    const PAD = 600;

    if (surface && frame && viewport) {
      // Size the surface to the logical artboard dimensions (unscaled).
      // Freeform pages include sections below frameHeight. Live HTML templates
      // paint in the iframe at frame size — hidden backup layers must not
      // inflate the shell or the viewport centers on empty gray.
      const passthrough = _isPassthroughMode();
      const _maxY = passthrough ? fh : _contentBottom(State.peekElements ? State.peekElements() : {}, fh);
      const surfaceH = passthrough ? fh : Math.max(fh, _maxY);
      surface.style.width  = fw + 'px';
      surface.style.height = surfaceH + 'px';

      // Scale inside zoom-shell so scroll extents match the visual footprint.
      surface.style.transform       = `scale(${scale})`;
      surface.style.transformOrigin = 'top left';
      surface.style.position        = 'absolute';
      surface.style.left            = '0';
      surface.style.top             = '0';

      const scaledW = Math.round(fw * scale);
      const scaledH = Math.round(surfaceH * scale);
      frame.style.width  = scaledW + PAD * 2 + 'px';
      frame.style.height = scaledH + PAD * 2 + 'px';

      if (zoomShell) {
        zoomShell.style.position = 'absolute';
        zoomShell.style.left     = PAD + 'px';
        zoomShell.style.top      = PAD + 'px';
        zoomShell.style.width    = scaledW + 'px';
        zoomShell.style.height   = scaledH + 'px';
        zoomShell.style.overflow = 'hidden';
      }

      // Zoom toward the provided origin (cursor position in viewport coords).
      // If no origin given, zoom toward viewport centre.
      if (originX !== undefined && originY !== undefined) {
        const prevScale = prevZoom / 100;
        const shellLeft = PAD;
        const shellTop  = PAD;
        const contentX = viewport.scrollLeft + originX;
        const contentY = viewport.scrollTop  + originY;
        const docX = (contentX - shellLeft) / prevScale;
        const docY = (contentY - shellTop) / prevScale;
        viewport.scrollLeft = Math.max(0, shellLeft + docX * scale - originX);
        viewport.scrollTop  = Math.max(0, shellTop + docY * scale - originY);
      } else {
        // Centre the artboard in the viewport on first load / zoom-reset.
        const vpW = viewport.clientWidth;
        const vpH = viewport.clientHeight;
        viewport.scrollLeft = Math.max(0, (frame.offsetWidth - vpW) / 2);
        viewport.scrollTop  = Math.max(0, (frame.offsetHeight - vpH) / 2);
      }
    }

    const str = currentZoom + '%';
    if (zoomLabel)  zoomLabel.textContent  = str;
    if (statusZoom) statusZoom.textContent = str;
    State.set('zoom', currentZoom);

    // Keep the Canvas 2D overlay in sync with the new zoom level
    if (globalThis.CanvasOverlay) {
      CanvasOverlay.syncZoom(currentZoom);
      CanvasOverlay.scheduleRender();
    }
    // Re-evaluate which elements are in the viewport after zoom
    _syncViewportCulling();
    _syncRulers();
    _updateEmptyState();
    if (_isPassthroughMode()) _syncPassthrough();
  }

  /** Compute zoom in. */
  function zoomIn()    { const o = _zoomOrigin(); setZoom(currentZoom + _configuredZoomStep(), o[0], o[1]); }
  /** Compute zoom out. */
  function zoomOut()   { const o = _zoomOrigin(); setZoom(currentZoom - _configuredZoomStep(), o[0], o[1]); }
  /** Compute zoom reset. */
  function zoomReset() { const o = _zoomOrigin(); setZoom(typeof Settings !== 'undefined' ? Number(Settings.get('defaultZoom')) || 100 : 100, o[0], o[1]); }

  /** Use the saved zoom increment, bounded to the supported range. */
  function _configuredZoomStep() {
    const step = typeof Settings !== 'undefined' ? Number(Settings.get('zoomStep')) : ZOOM_STEP;
    return Number.isFinite(step) && step >= 1 && step <= 100 ? step : ZOOM_STEP;
  }

  /** Compute zoom to fit. */
  function zoomToFit() {
    if (!viewport) return;
    const fw  = State.get('frameWidth')  || 1440;
    const fh  = State.get('frameHeight') || 900;
    const PAD = 80;
    const vpW = viewport.clientWidth  - PAD * 2;
    const vpH = viewport.clientHeight - PAD * 2;
    const z   = Math.min(vpW / fw, vpH / fh, 1) * 100;
    setZoom(Math.max(ZOOM_MIN, Math.round(z)));
  }

  /** Compute zoom to selection. */
  function zoomToSelection(options = {}) {
    const ids = State.getSelectedIds();
    if (!ids.length || !viewport) return;
    const els = ids.map(/** Use the selected layers at the active device size. */ id => _layoutEl(State.getElement(id))).filter(Boolean);
    if (!els.length) return;
    const minX = Math.min(...els.map(/** Select e.x. */ e => e.x));
    const minY = Math.min(...els.map(/** Select e.y. */ e => e.y));
    const maxX = Math.max(...els.map(/** Combine e.x and e.width. */ e => e.x + e.width));
    const maxY = Math.max(...els.map(/** Combine e.y and e.height. */ e => e.y + e.height));
    const selW = maxX - minX;
    const selH = maxY - minY;
    if (selW < 1 || selH < 1) return;
    const PAD  = 80;
    const vpW  = viewport.clientWidth  - PAD * 2;
    const vpH  = viewport.clientHeight - PAD * 2;
    // Insertion reveals the component without magnifying small controls.
    // Explicit Zoom to selection still fits and enlarges the chosen layers.
    const limit = options.zoomIn === false ? currentZoom : ZOOM_MAX;
    const z = Math.min(Math.min(vpW / selW, vpH / selH) * 100, limit);
    setZoom(Math.max(ZOOM_MIN, Math.round(z)));
    // After zoom settles, scroll to centre on selection
    requestAnimationFrame(/** Defer zoom to selection work until this scheduled callback. */ () => {
      const scale = currentZoom / 100;
      const SURF_PAD = 600; // matches PAD in setZoom
      const cx = (minX + selW / 2) * scale + SURF_PAD;
      const cy = (minY + selH / 2) * scale + SURF_PAD;
      viewport.scrollLeft = cx - viewport.clientWidth  / 2;
      viewport.scrollTop  = cy - viewport.clientHeight / 2;
    });
  }

  // ── Smart snap guides + distance labels ──────
  const GUIDE_THRESH = 5;
  let _distanceLabels = [];

  /** Clear guides. */
  function _clearGuides() {
    _guideLines.forEach(/** Apply l.remove to this entry. */ l => l.remove());
    _guideLines = [];
    _distanceLabels.forEach(/** Apply l.remove to this entry. */ l => l.remove());
    _distanceLabels = [];
  }

  /** Draw guide. */
  function _drawGuide(axis, pos) {
    const line = document.createElement('div');
    line.className = 'snap-guide snap-guide-' + axis;
    if (axis === 'v') line.style.left = pos + 'px';
    else line.style.top = pos + 'px';
    surface.appendChild(line);
    _guideLines.push(line);
  }

  /** Draw distance label. */
  function _drawDistanceLabel(x, y, text) {
    const lbl = document.createElement('div');
    lbl.className = 'snap-distance-label';
    lbl.style.left = x + 'px';
    lbl.style.top = y + 'px';
    lbl.textContent = Math.round(parseFloat(text)) + 'px';
    surface.appendChild(lbl);
    _distanceLabels.push(lbl);
  }

  // Snap throttling: only check elements within a 600px proximity radius
  // to avoid iterating the full element list on every mousemove.
  const SNAP_PROXIMITY = 600;

  /** Snap to elements. Returns an object containing x, y. */
  function _snapToElements(x, y, w, h, excludeIds) {
    if (!State.get('snapEnabled')) { _clearGuides(); return { x, y }; }

    const elements = State.peekElements();
    // Use spatial index — only checks elements in nearby grid buckets (~O(local))
    // instead of iterating all 10k+ elements in the layer order
    const cx = x + w / 2, cy = y + h / 2;
    const nearbyIds = _spatialQuery(cx, cy, SNAP_PROXIMITY);
    const excludeSet = new Set(excludeIds);
    const others = [...nearbyIds].filter(/** Reuse el and exclude el.visible against false. */ id => {
      if (excludeSet.has(id)) return false;
      const el = elements[id];
      return el && _layoutEl(el).visible !== false;
    });

    let snapX = x, snapY = y;
    let guideV = null, guideH = null;
    const threshold = GUIDE_THRESH / Math.max(0.01, currentZoom / 100);
    let bestDX = Infinity, bestDY = Infinity;

    const mLeft   = x,     mRight  = x + w,     mCX = x + w / 2;
    const mTop    = y,     mBottom = y + h,       mCY = y + h / 2;

    let closestH = null; // {id, dist, side} for distance labels when Shift held

    const boxes = others.map(/** Snap against each neighboring layer's current-device geometry. */ id => _layoutEl(elements[id]));
    boxes.unshift({ x: 0, y: 0, width: State.get('frameWidth') || 1440, height: State.get('frameHeight') || 900, _artboard: true });
    boxes.forEach(/** Update closestH from boxes. */ o => {
      const oLeft = o.x, oRight = o.x + o.width, oCX = o.x + o.width / 2;
      const oTop  = o.y, oBottom = o.y + o.height, oCY = o.y + o.height / 2;

      const vCandidates = [
        { my: mLeft,  other: oLeft,   guide: oLeft  },
        { my: mLeft,  other: oRight,  guide: oRight },
        { my: mRight, other: oLeft,   guide: oLeft  },
        { my: mRight, other: oRight,  guide: oRight },
        { my: mCX,    other: oCX,     guide: oCX    },
      ];
      vCandidates.forEach(/** Update bestDX, snapX, guideV from vCandidates. */ c => {
        const d = Math.abs(c.my - c.other);
        if (d <= threshold && d < bestDX) { bestDX = d; snapX = x + (c.other - c.my); guideV = c.guide; }
      });

      const hCandidates = [
        { my: mTop,    other: oTop,    guide: oTop    },
        { my: mTop,    other: oBottom, guide: oBottom },
        { my: mBottom, other: oTop,    guide: oTop    },
        { my: mBottom, other: oBottom, guide: oBottom },
        { my: mCY,     other: oCY,     guide: oCY     },
      ];
      hCandidates.forEach(/** Update bestDY, snapY, guideH from hCandidates. */ c => {
        const d = Math.abs(c.my - c.other);
        if (d <= threshold && d < bestDY) { bestDY = d; snapY = y + (c.other - c.my); guideH = c.guide; }
      });

      // Distance measurement: nearest element when Shift is held
      if (_shiftHeld && !o._artboard) {
        // Gap to the right
        if (oLeft > mRight) {
          const gap = oLeft - mRight;
          if (!closestH || gap < closestH.gap) closestH = { id: o.id, gap, fromX: mRight, toX: oLeft, atY: mCY };
        }
        // Gap to the left
        if (oRight < mLeft) {
          const gap = mLeft - oRight;
          if (!closestH || gap < closestH.gap) closestH = { id: o.id, gap, fromX: oRight, toX: mLeft, atY: mCY };
        }
      }
    });

    _clearGuides();
    if (guideV !== null && bestDX <= threshold) _drawGuide('v', guideV);
    if (guideH !== null && bestDY <= threshold) _drawGuide('h', guideH);

    // Distance labels (Shift held = show spacing)
    if (_shiftHeld && closestH) {
      // Draw a measurement line
      const lx = (closestH.fromX + closestH.toX) / 2;
      _drawDistanceLabel(lx, closestH.atY - 14, closestH.gap);

      // Small bracket lines
      const bracket = document.createElement('div');
      bracket.style.cssText = `
        position:absolute; pointer-events:none; z-index:100000;
        height:1px; background:#E91E63;
        left:${closestH.fromX}px; top:${closestH.atY}px;
        width:${closestH.toX - closestH.fromX}px;
      `;
      surface.appendChild(bracket);
      _distanceLabels.push(bracket);
    }

    return { x: snapX, y: snapY };
  }

  // ── Snap ─────────────────────────────────────
  /** Snap val. */
  function snap(val) {
    if (!State.get('snapEnabled')) return val;
    return Math.round(val / SNAP) * SNAP;
  }

  /** Axis-aligned size of a w×h box rotated around its center. */
  function _rotatedAabbSize(w, h, rotation) {
    const rad = ((Number(rotation) || 0) * Math.PI) / 180;
    const c = Math.abs(Math.cos(rad));
    const s = Math.abs(Math.sin(rad));
    return {
      aw: Math.abs(w) * c + Math.abs(h) * s,
      ah: Math.abs(w) * s + Math.abs(h) * c,
    };
  }

  /**
   * Horizontal bounds = active frame width.
   * Vertical bounds = full freeform document (content below frameHeight), not just
   * the first viewport — otherwise long pages can't drag past ~900px and elements
   * already lower get yanked into the top frame (looks like they vanished).
   */
  function _clampArtboardSize(extraBottom) {
    const fw = State.get('frameWidth')  || 1440;
    const fh = State.get('frameHeight') || 900;
    if (_isPassthroughMode()) return { fw, fh };
    const els = State.peekElements ? State.peekElements() : {};
    const contentH = _contentBottom(els, fh);
    const grow = typeof extraBottom === 'number' && isFinite(extraBottom) ? extraBottom : 0;
    return { fw, fh: Math.max(fh, contentH + 80, grow) };
  }

  /** Grow the scrollable surface when content moves past the current shell. */
  function _syncSurfaceHeight() {
    if (!surface || _isPassthroughMode()) return;
    const fw = State.get('frameWidth')  || 1440;
    const fh = State.get('frameHeight') || 900;
    const maxY = _contentBottom(State.peekElements ? State.peekElements() : {}, fh);
    const surfaceH = Math.max(fh, maxY);
    const cur = parseFloat(surface.style.height) || 0;
    if (surfaceH > cur + 0.5) {
      surface.style.height = surfaceH + 'px';
      _fitShellToSurface(fw, surfaceH);
    }
  }

  /** Keep the rotated visual inside the document artboard (not the unrotated local box). */
  function _clampPosition(x, y, width, height, rotation) {
    const w  = typeof width  === 'number' ? width  : 100;
    const h  = typeof height === 'number' ? height : 40;
    const { aw, ah } = _rotatedAabbSize(w, h, rotation);
    // Include the proposed bottom so dragging downward can extend the page.
    const { fw, fh } = _clampArtboardSize(y + h + 80);
    const cx = x + w / 2;
    const cy = y + h / 2;
    const ncx = aw >= fw ? fw / 2 : Math.max(aw / 2, Math.min(cx, fw - aw / 2));
    const ncy = ah >= fh ? fh / 2 : Math.max(ah / 2, Math.min(cy, fh - ah / 2));
    return {
      x: ncx - w / 2,
      y: ncy - h / 2,
    };
  }

  /** Clamp rect. Returns an object containing x, y, width, height. */
  function _clampRect(x, y, width, height, rotation) {
    let w = Math.max(10, width);
    let h = Math.max(10, typeof height === 'number' ? height : 40);
    const { fw, fh } = _clampArtboardSize(y + h + 80);
    const { aw, ah } = _rotatedAabbSize(w, h, rotation);
    // If the rotated box is larger than the artboard, shrink the local size
    // so the visual can still sit on the canvas.
    if (aw > fw && aw > 0) {
      const k = fw / aw;
      w = Math.max(10, w * k);
      h = Math.max(10, h * k);
    }
    if (ah > fh && ah > 0) {
      const { ah: ah2 } = _rotatedAabbSize(w, h, rotation);
      if (ah2 > fh) {
        const k = fh / ah2;
        w = Math.max(10, w * k);
        h = Math.max(10, h * k);
      }
    }
    const pos = _clampPosition(x, y, w, h, rotation);
    return { x: pos.x, y: pos.y, width: w, height: h };
  }

  // ── Surface coords from client ────────────────
  /** Compute client to surface. Returns an object containing x, y. */
  function clientToSurface(cx, cy) {
    const rect  = surface.getBoundingClientRect();
    const scale = currentZoom / 100;
    return {
      x: (cx - rect.left)  / scale,
      y: (cy - rect.top)   / scale,
    };
  }

  // ── Shared selection chrome ───────────────────
  /** Ensure sel chrome. Returns sel chrome. */
  function _ensureSelChrome() {
    if (_selChrome && _selChrome.root && _selChrome.root.isConnected) return _selChrome;
    if (!surface) return null;

    const root = document.createElement('div');
    root.id = 'sv-sel-chrome';
    root.className = 'sv-sel-chrome';
    root.setAttribute('aria-hidden', 'true');

    const label = document.createElement('div');
    label.className = 'sel-label';
    root.appendChild(label);

    ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].forEach(/** Update handle.className, handle.dataset.handle from the current entry. */ h => {
      const handle = document.createElement('div');
      handle.className = 'sel-handle ' + h;
      handle.dataset.handle = h;
      root.appendChild(handle);
    });

    const rotHandle = document.createElement('div');
    rotHandle.className = 'rot-handle';
    rotHandle.dataset.handle = 'rotate';
    rotHandle.title = 'Drag to rotate (hold Shift for 15° steps)';
    root.appendChild(rotHandle);

    root.addEventListener('mousedown', /** Handle mousedown for root; run e.target.closest and State.getElement. */ function (e) {
      const handleEl = e.target.closest('[data-handle]');
      if (!handleEl) return;
      const id = root.dataset.elementId;
      if (!id) return;
      const elCheck = State.getElement(id);
      if (!elCheck || elCheck.locked) return;
      e.preventDefault();
      e.stopPropagation();
      if (handleEl.dataset.handle === 'rotate') startRotate(e, id);
      else startResize(e, id, handleEl.dataset.handle);
    });

    surface.appendChild(root);
    _selChrome = { root, label };
    return _selChrome;
  }

  /** Synchronize multi rings. */
  function _syncMultiRings(ids) {
    if (!surface) return;
    let box = document.getElementById('sv-multi-sel');
    if (!ids || ids.length < 2) {
      if (box) box.remove();
      return;
    }
    if (!box) {
      box = document.createElement('div');
      box.id = 'sv-multi-sel';
      surface.appendChild(box);
    }
    const rings = box.children;
    while (rings.length > ids.length) rings[rings.length - 1].remove();
    ids.forEach(/** Update ring, ring.className, ring.style.display from ids. */ function (id, i) {
      const el = State.getElement(id);
      let ring = rings[i];
      if (!ring) {
        ring = document.createElement('div');
        ring.className = 'sv-multi-ring';
        box.appendChild(ring);
      }
      if (!el || el.visible === false) {
        ring.style.display = 'none';
        return;
      }
      const resolved = (typeof CanvasFeatures !== 'undefined' && CanvasFeatures.resolveElement)
        ? CanvasFeatures.resolveElement(el) : el;
      ring.style.display = '';
      ring.style.transform = _elBoxTransform(resolved.x, resolved.y, resolved);
      ring.style.width = Math.max(1, resolved.width) + 'px';
      ring.style.height = Math.max(1, resolved.height) + 'px';
    });
  }

  /** Compute selectable layer ids. Returns a derived array. */
  function _selectableLayerIds() {
    const activeGroup = State.getActiveGroupId && State.getActiveGroupId();
    return State.getLayerOrder().filter(/** Exclude el. group child. */ function (id) {
      const el = State.getElement(id);
      if (!el) return false;
      if (activeGroup) return !!(el._groupChild && el._groupId === activeGroup);
      return !el._groupChild;
    });
  }

  /** Select all elements. */
  function selectAllElements() {
    if (_isPassthroughMode()) {
      const iframe = document.getElementById('canvas-passthrough');
      if (iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage({ type: 'more:html-select-all' }, '*');
      }
      return;
    }
    const ids = _selectableLayerIds();
    if (!ids.length) {
      if (typeof UI !== 'undefined') UI.showToast('Nothing to select');
      return;
    }
    State.setSelectedIds(ids);
    _prevSelectedIds = [];
    _syncSelectionHighlight();
    if (typeof UI !== 'undefined') {
      UI.showToast(ids.length + (ids.length === 1 ? ' element selected' : ' elements selected'));
    }
  }

  /** Hide sel chrome. */
  function _hideSelChrome() {
    if (!_selChrome || !_selChrome.root) return;
    _selChrome.root.classList.remove('is-visible');
    _selChrome.root.dataset.elementId = '';
  }

  /** Position sel chrome. */
  function _positionSelChrome(override) {
    const chrome = _ensureSelChrome();
    if (!chrome) return;

    const ids = State.getSelectedIds();
    _syncMultiRings(ids);
    // Resize/rotate handles only for a single unlocked selection.
    if (ids.length !== 1) {
      _hideSelChrome();
      return;
    }

    const id = ids[0];
    let el = State.getElement(id);
    if (!el || el.visible === false) {
      _hideSelChrome();
      return;
    }
    if (typeof CanvasFeatures !== 'undefined' && CanvasFeatures.resolveElement) {
      el = CanvasFeatures.resolveElement(el);
    }

    const x = override && override.x != null ? override.x : el.x;
    const y = override && override.y != null ? override.y : el.y;
    const w = override && override.width != null ? override.width : el.width;
    const h = override && override.height != null ? override.height : el.height;

    chrome.root.dataset.elementId = id;
    chrome.root.style.transformOrigin = 'center center';
    chrome.root.style.transform = _elBoxTransform(x, y, el);
    chrome.root.style.width = Math.max(1, w) + 'px';
    chrome.root.style.height = Math.max(1, h) + 'px';
    chrome.root.classList.toggle('is-locked', !!el.locked);
    chrome.root.classList.add('is-visible');

    if (chrome.label) {
      const lockNote = (override && override.lockAspect) ? ' 🔒' : '';
      chrome.label.textContent = (el.label || el.type || 'Element') + ' · ' +
        Math.round(w) + '×' + Math.round(h) + lockNote;
      // Clear prior badges then re-add
      chrome.label.querySelectorAll('span').forEach(/** Apply s.remove to this entry. */ s => s.remove());
      if (el.autoLayout && el.autoLayout.enabled) {
        const badge = document.createElement('span');
        badge.className = 'sel-badge sel-badge-auto';
        badge.textContent = 'AUTO';
        chrome.label.appendChild(badge);
      }
      if (el._isMain) {
        const badge = document.createElement('span');
        badge.className = 'sel-badge sel-badge-main';
        badge.textContent = 'MAIN';
        chrome.label.appendChild(badge);
      } else if (el.mainId) {
        const badge = document.createElement('span');
        badge.className = 'sel-badge sel-badge-inst';
        badge.textContent = 'INST';
        chrome.label.appendChild(badge);
      }
    }

    // Keep chrome above element hit-targets
    if (chrome.root.parentNode === surface) surface.appendChild(chrome.root);
  }

  /** Compute strip legacy element chrome. */
  function _stripLegacyElementChrome(dom) {
    if (!dom || (dom.dataset && dom.dataset.svChromeStripped === '1' && !dom.querySelector('.sel-handle, .rot-handle, .sel-label'))) return;
    const doomed = dom.querySelectorAll('.sel-handle, .rot-handle, .sel-label');
    if (doomed.length) doomed.forEach(/** Apply n.remove to this entry. */ n => n.remove());
    if (dom.dataset) dom.dataset.svChromeStripped = '1';
  }

  // ── Render element DOM ────────────────────────
  /** Render element now. Returns dom. */
  function _renderElementNow(el) {
    if (typeof CanvasFeatures !== 'undefined' && CanvasFeatures.resolveElement) {
      el = CanvasFeatures.resolveElement(el);
    }
    let dom = _elDomMap.get(el.id);  // O(1) cache lookup instead of querySelector
    if (!dom) {
      dom = document.createElement('div');
      dom.className = 'canvas-element';
      dom.dataset.elementId = el.id;

      // Inner visual / hit content only — selection handles live on shared chrome.
      const inner = document.createElement('div');
      inner.className = 'el-inner';
      dom.appendChild(inner);

      surface.appendChild(dom);
      _elDomMap.set(el.id, dom);  // register in O(1) cache
      _spatialAdd(el.id, el);     // register in spatial index
      bindElementEvents(dom);
    } else {
      _stripLegacyElementChrome(dom);
    }

    applyElementStyles(dom, el);
    _syncElementMotionMarker(dom, el);
    return dom;
  }

  /** Compute element has motion. */
  function _elementHasMotion(el) {
    if (!el) return false;
    if (el.motion && el.motion.tracks && el.motion.tracks.length) return true;
    if (el.motionPreset) return true;
    if (typeof MotionPresets !== 'undefined' && MotionPresets.resolveApplied) {
      return MotionPresets.resolveApplied(el).length > 0;
    }
    return false;
  }

  /** Synchronize element motion marker. */
  function _syncElementMotionMarker(dom, el) {
    if (!dom) return;
    const has = _elementHasMotion(el);
    dom.classList.toggle('has-motion', has);
    let badge = dom.querySelector(':scope > .sv-motion-badge');
    if (has) {
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'sv-motion-badge';
        badge.title = 'Has motion';
        badge.textContent = 'M';
        dom.appendChild(badge);
      }
    } else if (badge) {
      badge.remove();
    }
  }

  /** Synchronize all motion markers. */
  function _syncAllMotionMarkers() {
    if (typeof State === 'undefined') return;
    const elements = State.peekElements ? State.peekElements() : {};
    _elDomMap.forEach(/** Apply _syncElementMotionMarker to this entry. */ function (dom, id) {
      _syncElementMotionMarker(dom, elements[id]);
    });
  }

  let _motionReplayStyle = null;
  let _motionReplayLayer = null;
  let _motionReplayTimer = null;

  /** Ensure motion replay layer. Returns motion replay layer. */
  function _ensureMotionReplayLayer() {
    if (_motionReplayLayer && _motionReplayLayer.isConnected) return _motionReplayLayer;
    _motionReplayLayer = document.createElement('div');
    _motionReplayLayer.id = 'sv-motion-replay-layer';
    _motionReplayLayer.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:50;overflow:visible;';
    surface.appendChild(_motionReplayLayer);
    return _motionReplayLayer;
  }

  /** Clear motion replay. */
  function _clearMotionReplay() {
    if (_motionReplayTimer) {
      clearTimeout(_motionReplayTimer);
      _motionReplayTimer = null;
    }
    if (_motionReplayStyle && _motionReplayStyle.parentNode) _motionReplayStyle.remove();
    _motionReplayStyle = null;
    if (_motionReplayLayer) _motionReplayLayer.innerHTML = '';
    _elDomMap.forEach(/** Apply dom.classList.remove to this entry. */ function (dom) {
      dom.classList.remove('sv-motion-replaying');
    });
  }

  /**
   * Replay element motion on the design canvas (ghost layer + CSS), no LCR.
   * ids: optional array; defaults to selection, or all motion elements if empty selection.
   */
  function replayMotion(ids) {
    if (typeof State === 'undefined') return 0;
    const elements = State.peekElements ? State.peekElements() : {};
    let list = Array.isArray(ids) ? ids.slice() : [];
    if (!list.length && State.getSelectedIds) list = State.getSelectedIds() || [];
    if (!list.length) {
      list = Object.keys(elements).filter(/** Compute element has motion. */ function (id) {
        return _elementHasMotion(elements[id]);
      });
    }
    list = list.filter(/** Compute element has motion. */ function (id) { return _elementHasMotion(elements[id]); });
    if (!list.length) return 0;

    _clearMotionReplay();
    const layer = _ensureMotionReplayLayer();
    const cssChunks = [];
    let maxMs = 400;

    list.forEach(/** Update ghost.className, ghost.style.cssText, block from list. */ function (id, i) {
      const el = elements[id];
      if (!el) return;
      const motion = (typeof MotionCompile !== 'undefined' && MotionCompile.resolveMotion)
        ? MotionCompile.resolveMotion(el)
        : (typeof MotionTimeline !== 'undefined' ? MotionTimeline.motionFromElement(el) : null);
      if (!motion) return;

      const ghost = document.createElement('div');
      const cls = 'sv-mreplay-' + i + '-' + String(id).replace(/[^a-zA-Z0-9_-]/g, '');
      ghost.className = 'sv-motion-ghost ' + cls;
      const fill = (el.fill && el.fill !== 'transparent') ? el.fill : 'rgba(124,58,237,0.28)';
      ghost.style.cssText = [
        'position:absolute',
        'left:' + (el.x || 0) + 'px',
        'top:' + (el.y || 0) + 'px',
        'width:' + (el.width || 40) + 'px',
        'height:' + (el.height || 40) + 'px',
        'box-sizing:border-box',
        'border-radius:' + (el.borderRadius || 0) + 'px',
        'background:' + fill,
        'border:' + ((el.borderWidth || 0) > 0 ? (el.borderWidth + 'px solid ' + (el.borderColor || '#7c3aed')) : '1px solid rgba(124,58,237,0.45)'),
        'pointer-events:none',
        'transform-origin:center center',
      ].join(';');
      layer.appendChild(ghost);

      const animName = 'sv-canvas-replay-' + i;
      let block = '';
      if (typeof MotionCompile !== 'undefined' && MotionCompile.buildKeyframes) {
        block = MotionCompile.buildKeyframes(motion, animName);
        const span = MotionCompile.totalSpanMs ? MotionCompile.totalSpanMs(motion) : 500;
        maxMs = Math.max(maxMs, span + 80);
        const ease = (typeof MotionTimeline !== 'undefined' && MotionTimeline.resolveEase)
          ? MotionTimeline.resolveEase(motion.ease) : 'ease';
        block += '\n.' + cls + '{animation:' + animName + ' ' + span + 'ms ' + ease + ' 1 both;}';
      } else if (typeof MotionPresets !== 'undefined' && el.motionPreset) {
        const preset = MotionPresets.get(el.motionPreset);
        if (preset && preset.keyframes) {
          block = preset.keyframes + '\n.' + cls + '{' + (preset.rule ? preset.rule(el.motionDuration || preset.duration || 500) : '') + '}';
          maxMs = Math.max(maxMs, (el.motionDuration || preset.duration || 500) + 80);
        }
      }
      if (block) cssChunks.push(block);

      const liveDom = _elDomMap.get(id);
      if (liveDom) liveDom.classList.add('sv-motion-replaying');
    });

    if (!cssChunks.length) {
      _clearMotionReplay();
      return 0;
    }

    _motionReplayStyle = document.createElement('style');
    _motionReplayStyle.id = 'sv-motion-replay-style';
    _motionReplayStyle.textContent = cssChunks.join('\n');
    document.head.appendChild(_motionReplayStyle);

    // Restart: force reflow
    void layer.offsetWidth;

    _motionReplayTimer = setTimeout(/** Defer _clearMotionReplay until this scheduled callback. */ function () {
      _clearMotionReplay();
    }, maxMs + 120);

    return list.length;
  }

  // ── Auto Layout renderer ──────────────────────
  // Delegates to AutoLayout module when available, falls back to inline stub.
  /** Apply auto layout. */
  function _applyAutoLayout(innerEl, el) {
    if (window.AutoLayout) {
      AutoLayout.applyToContainer(innerEl, el);
      return;
    }
    // Inline fallback
    const al = el.autoLayout;
    if (!al || !al.enabled) {
      innerEl.style.display = ''; innerEl.style.flexDirection = '';
      innerEl.style.gap = ''; innerEl.style.alignItems = '';
      innerEl.style.justifyContent = ''; innerEl.style.flexWrap = '';
      innerEl.style.padding = ''; return;
    }
    const dir = al.direction || 'row';
    innerEl.style.display        = 'flex';
    innerEl.style.flexDirection  = dir === 'column' ? 'column' : 'row';
    innerEl.style.flexWrap       = dir === 'row-wrap' ? 'wrap' : 'nowrap';
    innerEl.style.gap            = (al.gap ?? 8) + 'px';
    innerEl.style.alignItems     = al.align   || 'flex-start';
    innerEl.style.justifyContent = al.justify || 'flex-start';
    const pad = al.padding || {};
    innerEl.style.padding = `${pad.top||0}px ${pad.right||0}px ${pad.bottom||0}px ${pad.left||0}px`;
    innerEl.style.boxSizing = 'border-box';
  }

  // ── Shared child visual renderer ──────────────
  // Applies fill, border, shadow, text, image styles to a child DOM node.
  // Used by both the group and component child rendering loops.
  // When CanvasOverlay is active, child DOM nodes are transparent hit-targets
  // just like top-level elements — no visual styles should be applied.
  /** Apply child visuals. */
  function _applyChildVisuals(childDom, child) {
    if (globalThis.CanvasOverlay) {
      // Hit-target only: keep it transparent so canvas shows through.
      childDom.style.cssText = 'position:absolute;box-sizing:border-box;pointer-events:none;background:transparent !important;border:none !important;box-shadow:none !important;opacity:1 !important;';
      return;
    }
    childDom.style.boxSizing    = 'border-box';
    childDom.style.overflow     = 'hidden';
    childDom.style.borderRadius = (child.borderRadius || 0) + 'px';
    childDom.style.border       = child.borderWidth
      ? `${child.borderWidth}px solid ${child.borderColor}` : 'none';
    childDom.style.opacity      = (child.opacity ?? 100) / 100;

    // Fill / gradient
    if (child.fillType === 'linear' && child.gradient && child.gradient.stops) {
      const stops = child.gradient.stops.map(/** Build the formatted text. */ s => `${s.color} ${s.position}%`).join(', ');
      childDom.style.background = `linear-gradient(${child.gradient.angle||90}deg, ${stops})`;
    } else if (child.fillType === 'radial' && child.gradient && child.gradient.stops) {
      const stops = child.gradient.stops.map(/** Build the formatted text. */ s => `${s.color} ${s.position}%`).join(', ');
      childDom.style.background = `radial-gradient(circle at center, ${stops})`;
    } else {
      childDom.style.background = child.fill || 'transparent';
    }

    // Shadow
    if (child.shadow && child.shadow.blur) {
      childDom.style.boxShadow =
        `${child.shadow.x||0}px ${child.shadow.y||0}px ${child.shadow.blur}px ` +
        `${child.shadow.spread||0}px ${child.shadow.color||'rgba(0,0,0,0.1)'}`;
    } else {
      childDom.style.boxShadow = '';
    }

    // Shape
    if (child.type === 'ellipse') childDom.style.borderRadius = '50%';

    // Image
    if (child.type === 'image' || child.src) {
      if (child.src) {
        childDom.style.backgroundImage    = `url(${child.src})`;
        childDom.style.backgroundSize     = 'cover';
        childDom.style.backgroundPosition = 'center';
        childDom.style.backgroundRepeat   = 'no-repeat';
        childDom.textContent = '';
      } else {
        childDom.style.background = '#F3F4F6';
        childDom.innerHTML = `<svg width="16" height="16" fill="none" stroke="#9CA3AF" stroke-width="1.5"
          viewBox="0 0 24 24" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
          <circle cx="8.5" cy="8.5" r="1.5"/>
          <path d="m21 15-5-5L5 21"/>
        </svg>`;
      }
      return; // image: skip text rendering
    }

    // Nested form controls use the same renderer as top-level controls.
    if (window.Forms && Forms.isFormType(child.type)) { Forms.renderFormElement(childDom, child); return; }

    // Text
    if (child.text) {
      childDom.style.display        = 'flex';
      childDom.style.alignItems     = 'center';
      const ta = child.type === 'text'
        ? (child.textAlign || 'left')
        : (child.textAlign && child.textAlign !== 'left' ? child.textAlign : 'center');
      childDom.style.justifyContent = ta === 'center' ? 'center'
                                    : ta === 'right'  ? 'flex-end'
                                    : 'flex-start';
      childDom.style.fontFamily          = child.fontFamily    || 'Inter, system-ui';
      childDom.style.fontSize            = (child.fontSize     || 14) + 'px';
      childDom.style.fontWeight          = child.fontWeight    || 400;
      childDom.style.lineHeight          = child.lineHeight    || 1.5;
      childDom.style.letterSpacing       = (child.letterSpacing || 0) + 'px';
      childDom.style.color               = child.textColor     || '#111827';
      childDom.style.padding             = (child.padding      || 0) + 'px';
      childDom.style.fontFeatureSettings = '"kern" 0, "liga" 0, "calt" 0';
      childDom.style.fontVariationSettings = TextEngine.buildVariationSettings(child);
      // No wrapping engine — single-line, no overflow wrap
      childDom.style.wordBreak           = 'normal';
      childDom.style.overflowWrap        = 'normal';
      childDom.style.whiteSpace          = child.textWrap === true ? 'pre-wrap' : 'pre';
      childDom.textContent               = child.text;
    }
  }

  /** Render nested children inside frame/group containers (import + auto-layout rows). */
  function _renderEmbeddedChildren(inner, el) {
    if(el._editing){inner.querySelectorAll('[data-child-id]').forEach(node=>node.remove());return;}
    if (!el.children || !el.children.length) return;
    const alEnabled = !!(el.autoLayout && el.autoLayout.enabled);
    inner.style.position = 'relative';

    const childIds = new Set(el.children.map(/** Select c.id. */ c => c.id));
    inner.querySelectorAll('[data-child-id]').forEach(/** Apply n.remove to this entry. */ n => {
      if (!childIds.has(n.dataset.childId)) n.remove();
    });

    el.children.forEach(/** Update childDom, childDom.dataset.childId, childDom.style.boxSizing from el.children. */ child => {
      let childDom = inner.querySelector(`[data-child-id="${child.id}"]`);
      if (!childDom) {
        childDom = document.createElement('div');
        childDom.dataset.childId = child.id;
        childDom.style.boxSizing = 'border-box';
        childDom.style.overflow  = 'hidden';
        inner.appendChild(childDom);
      }
      if (window.AutoLayout) {
        AutoLayout.applyToChild(childDom, child, el);
      } else if (alEnabled) {
        childDom.style.position = 'relative';
        childDom.style.left = ''; childDom.style.top = '';
        childDom.style.flexShrink = '0';
        childDom.style.width  = child.width  + 'px';
        childDom.style.height = child.height + 'px';
      } else {
        childDom.style.position = 'absolute';
        childDom.style.left   = child.x + 'px';
        childDom.style.top    = child.y + 'px';
        childDom.style.width  = child.width  + 'px';
        childDom.style.height = child.height + 'px';
      }
      _applyChildVisuals(childDom, child);
    });
  }

  /** Synchronize pen anchor export. */
  function _syncPenAnchorExport() {
    globalThis._penSelectedAnchorExport = _penSelectedAnchor;
  }

  /** Interactive SVG anchors for pen-edit (required when CanvasOverlay paints the path). */
  function _mountPenEditHandles(inner, el, opts = {}) {
    const handlesOnly = opts.handlesOnly === true;
    if (!el.points || el.points.length < 2) return;

    const inPenEdit = State.get('tool') === 'pen-edit' && State.get('selectedElementId') === el.id;
    const showHandles = handlesOnly ? true : inPenEdit;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.style.overflow = 'visible';
    svg.style.pointerEvents = showHandles ? 'auto' : 'none';

    const d = (typeof Geometry !== 'undefined' && Geometry.buildPenPathD)
      ? Geometry.buildPenPathD(el.points, el.penClosed, el.penEvenOdd)
      : '';

    if (!handlesOnly && d) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      if (el.penEvenOdd) path.setAttribute('fill-rule', 'evenodd');
      path.setAttribute('stroke', el.fill || '#111827');
      const zoomScale = currentZoom / 100;
      const visualStroke = Math.max(el.borderWidth || 2, 1.5 / zoomScale);
      path.setAttribute('stroke-width', visualStroke);
      path.setAttribute('fill', el.penClosed ? (el.penFill || 'none') : 'none');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(path);
    } else if (handlesOnly && d) {
      const hitPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      hitPath.setAttribute('d', d);
      hitPath.setAttribute('fill', 'none');
      hitPath.setAttribute('stroke', 'transparent');
      const zoomScale = currentZoom / 100;
      hitPath.setAttribute('stroke-width', Math.max(14, 10 / zoomScale));
      hitPath.style.pointerEvents = 'stroke';
      svg.appendChild(hitPath);
    }

    if (showHandles) {
      const ezs  = currentZoom / 100;
      const edsw = Math.max(1, 1 / ezs);
      const ear  = Math.max(5, 5 / ezs);
      const ehr  = Math.max(4, 4 / ezs);
      const edash = `${Math.max(2, 2 / ezs)},${Math.max(2, 2 / ezs)}`;

      el.points.forEach(/** Update dot.style.cursor, dot.style.pointerEvents, dot.dataset.pointIndex from el.points. */ (p, i) => {
        const isSelAnchor = _penSelectedAnchor === i;
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('cx', p.x);
        dot.setAttribute('cy', p.y);
        dot.setAttribute('r', isSelAnchor ? ear * 1.25 : ear);
        dot.setAttribute('fill', isSelAnchor ? '#1A56DB' : '#fff');
        dot.setAttribute('stroke', '#1A56DB');
        dot.setAttribute('stroke-width', edsw);
        dot.style.cursor = 'move';
        dot.style.pointerEvents = 'all';
        dot.dataset.pointIndex = String(i);
        dot.dataset.handleType = 'anchor';
        svg.appendChild(dot);

        if (p.cpOut) {
          const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
          line.setAttribute('x1', p.x);
          line.setAttribute('y1', p.y);
          line.setAttribute('x2', p.cpOut.x);
          line.setAttribute('y2', p.cpOut.y);
          line.setAttribute('stroke', '#1A56DB');
          line.setAttribute('stroke-width', edsw);
          line.setAttribute('stroke-dasharray', edash);
          line.style.pointerEvents = 'none';
          svg.appendChild(line);
          const h = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          h.setAttribute('cx', p.cpOut.x);
          h.setAttribute('cy', p.cpOut.y);
          h.setAttribute('r', ehr);
          h.setAttribute('fill', '#1A56DB');
          h.style.cursor = 'crosshair';
          h.style.pointerEvents = 'all';
          h.dataset.pointIndex = String(i);
          h.dataset.handleType = 'cpOut';
          svg.appendChild(h);
        }
        if (p.cpIn) {
          const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
          line.setAttribute('x1', p.x);
          line.setAttribute('y1', p.y);
          line.setAttribute('x2', p.cpIn.x);
          line.setAttribute('y2', p.cpIn.y);
          line.setAttribute('stroke', '#E91E63');
          line.setAttribute('stroke-width', edsw);
          line.setAttribute('stroke-dasharray', edash);
          line.style.pointerEvents = 'none';
          svg.appendChild(line);
          const h = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          h.setAttribute('cx', p.cpIn.x);
          h.setAttribute('cy', p.cpIn.y);
          h.setAttribute('r', ehr);
          h.setAttribute('fill', '#E91E63');
          h.style.cursor = 'crosshair';
          h.style.pointerEvents = 'all';
          h.dataset.pointIndex = String(i);
          h.dataset.handleType = 'cpIn';
          svg.appendChild(h);
        }
      });
    }

    inner.appendChild(svg);
  }

  /** Apply element styles. Returns dom. */
  function applyElementStyles(dom, el) {
    // ── Component instance: resolve through override cascade ──
    // Instances carry mainId; we merge main → variant → overrides → slots
    // before doing any rendering. Main components render as-is.
    if (el.mainId && window.Components) {
      el = Components.resolve(el);
    }
    const scale = currentZoom / 100;

    // Tag the DOM node with the element type so CSS selectors can target it
    dom.dataset.type = el.type;

    // ── Hit-target geometry (Canvas 2D overlay owns ALL visuals) ──────────
    // The DOM div is a transparent hit-target only. It must match the
    // canvas-painted bounding box so clicks/drags/resizes land correctly.
    //
    // Hit-target geometry matches the overlay: translate to x/y, then rotate/flip
    // around the box center. Do NOT set opacity on the div — overlay uses
    // globalAlpha and a DOM opacity would composite twice.
    // Rotate/flip the hit-target to match CanvasOverlay so clicks land on the visual.
    dom.style.setProperty('--el-w',  el.width  + 'px');
    dom.style.setProperty('--el-h',  el.height + 'px');
    dom.style.opacity   = '';   // always unset — canvas owns alpha
    dom.style.transformOrigin = 'center center';
    dom.style.transform = _elBoxTransform(el.x, el.y, el);

    // Hidden layers stay in the document and Layers panel, but their transparent
    // hit targets must not intercept clicks on visible content beneath them.
    dom.style.display  = '';
    dom.style.visibility = el.visible === false ? 'hidden' : '';
    if (el.visible === false) {
      dom.dataset.hidden = 'true';
    } else {
      delete dom.dataset.hidden;
    }

    // Locked — prevent interaction
    if (el.locked) {
      dom.dataset.locked = 'true';
      dom.style.cursor   = 'not-allowed';
    } else {
      delete dom.dataset.locked;
      dom.style.cursor   = '';
    }

    // Component instance gets a subtle purple selection ring
    if (el.mainId) {
      dom.dataset.instance = 'true';
    } else {
      delete dom.dataset.instance;
    }
    if (el._isMain) {
      dom.dataset.mainComp = 'true';
    } else {
      delete dom.dataset.mainComp;
    }

    // ── Inner element: canvas overlay path vs. DOM fallback ────────────────
    const inner = dom.querySelector('.el-inner');
    if (!inner) return;

    // ── CANVAS OVERLAY PATH ─────────────────────────
    // CanvasOverlay owns ALL visual rendering. The DOM <div> is a transparent
    // hit-target only — no fills, no borders, no shadows, no clip-paths.
    //
    // The inner must be COMPLETELY EMPTY of visual styles; any CSS left on it
    // (background, border, box-shadow, clipPath, opacity) will paint a ghost
    // layer that bleeds through or doubles the canvas-painted result,
    // causing colour-shift, fringe artefacts, and incorrect opacity at zoom.
    if (globalThis.CanvasOverlay) {
      if (el.type === 'video' && el.src) {
        _mountCanvasVideo(inner, el);
        return;
      }
      const isFormEl = window.Forms && Forms.isFormType(el.type);
      if (isFormEl) {
        const interactive = State.get('viewMode') === 'proto';
        Forms.mountOnCanvas(inner, el, interactive);
        return;
      }
      inner.style.cssText = 'position:absolute;inset:0;box-sizing:border-box;pointer-events:none;background:transparent !important;border:none !important;box-shadow:none !important;clip-path:none !important;opacity:1 !important;';
      inner.innerHTML = '';
      // The 2D overlay skips form controls. Mount their live DOM even inside cards/groups.
      if (window.Forms && el.children && el.children.length) {
        const containsForms = /** Check whether forms. Returns the result of some. */ children => (children || []).some(/** Check whether form type or check whether forms. */ child => Forms.isFormType(child.type) || containsForms(child.children));
        const mountForms = /** Mount forms. Returns the result of forEach. */ (host, children) => (children || []).forEach(/** Update box.dataset.childId from the current entry. */ child => {
          if (child.visible === false || (!Forms.isFormType(child.type) && !containsForms(child.children))) return;
          const box = document.createElement('div'); box.dataset.childId = child.id;
          Object.assign(box.style, { position:'absolute', left:(child.x||0)+'px', top:(child.y||0)+'px', width:child.width+'px', height:child.height+'px', transform:'rotate('+(child.rotation||0)+'deg)', transformOrigin:'center', opacity:String((child.opacity??100)/100), pointerEvents:'none' });
          host.appendChild(box);
          if (Forms.isFormType(child.type)) { const content=document.createElement('div');box.appendChild(content);Forms.mountOnCanvas(content,child,State.get('viewMode')==='proto'); }
          else mountForms(box,child.children);
        });
        mountForms(inner, el.children);
      }
      const inPenEdit = State.get('tool') === 'pen-edit'
        && State.get('selectedElementId') === el.id
        && el.type === 'pen';
      if (inPenEdit) {
        inner.style.pointerEvents = 'auto';
        inner.style.overflow = 'visible';
        inner.style.zIndex = '5001';
        _mountPenEditHandles(inner, el, { handlesOnly: true });
      }
      return;
    }

    // ── DOM FALLBACK PATH (no CanvasOverlay) ─────────────────────────────
    // Reached only when CanvasOverlay is unavailable. Applies all CSS visuals
    // directly to the inner div — the legacy approach.
    inner.style.cssText = '';
    inner.style.width        = '100%';
    inner.style.height       = '100%';
    inner.style.boxSizing    = 'border-box';

    // ── Fill: solid or gradient ──
    if (el.fillType === 'linear' && el.gradient) {
      const stops = (el.gradient.stops || [])
        .map(/** Build the formatted text. */ s => `${s.color} ${s.position}%`).join(', ');
      inner.style.background = `linear-gradient(${el.gradient.angle || 90}deg, ${stops})`;
    } else if (el.fillType === 'radial' && el.gradient) {
      const stops = (el.gradient.stops || [])
        .map(/** Build the formatted text. */ s => `${s.color} ${s.position}%`).join(', ');
      inner.style.background = `radial-gradient(circle at center, ${stops})`;
    } else {
      const f = el.fill || 'transparent';
      inner.style.background = f.startsWith('--') ? `var(${f})` : f;
    }

    inner.style.borderRadius = (el.borderRadius || 0) + 'px';
    inner.style.border       = el.borderWidth ? `${el.borderWidth}px solid ${el.borderColor}` : 'none';
    inner.style.padding      = (el.padding || 0) + 'px';
    inner.style.overflow     = 'hidden';
    inner.style.mixBlendMode = el.blendMode || 'normal';

    // ── Clip mask ──
    if (el.clipMask === 'ellipse') {
      inner.style.clipPath = 'ellipse(50% 50% at 50% 50%)';
    } else if (el.clipMask === 'circle') {
      inner.style.clipPath = 'circle(50% at 50% 50%)';
    } else if (el.clipMask === 'inset') {
      const r = el.clipInset || 0;
      inner.style.clipPath = `inset(${r}px round ${el.borderRadius || 0}px)`;
    } else if (el.clipMask === 'diamond') {
      inner.style.clipPath = 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)';
    } else if (el.clipMask === 'triangle') {
      inner.style.clipPath = 'polygon(50% 0%, 100% 100%, 0% 100%)';
    } else if (el.clipMask === 'hexagon') {
      inner.style.clipPath = 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)';
    } else {
      inner.style.clipPath = '';
    }

    // ── Shadow: legacy single + new multi-shadow array ──
    const allShadows = [];
    if (el.shadow && el.shadow.blur) allShadows.push(el.shadow);
    if (el.shadows && el.shadows.length) {
      el.shadows.forEach(/** Collect this entry in allShadows. */ s => { if (s.enabled !== false) allShadows.push(s); });
    }
    if (allShadows.length) {
      const dropShadows = allShadows.filter(/** Exclude s.inner. */ s => !s.inner);
      const innerShadows = allShadows.filter(/** Select s.inner. */ s => s.inner);
      const parts = [
        ...dropShadows.map(/** Build the formatted text. */ s => `${s.x}px ${s.y}px ${s.blur}px ${s.spread || 0}px ${s.color}`),
        ...innerShadows.map(/** Build the formatted text. */ s => `inset ${s.x}px ${s.y}px ${s.blur}px ${s.spread || 0}px ${s.color}`),
      ];
      inner.style.boxShadow = parts.join(', ');
    } else {
      inner.style.boxShadow = '';
    }

    // Shared text style helper
    const textColor = el.textColor || '#111827';
    const textAlign = el.textAlign || 'left';
    const alignItems = textAlign === 'center' ? 'center' : textAlign === 'right' ? 'flex-end' : 'flex-start';

    /** Apply text span styles. */
    function _applyTextSpanStyles(span) {
      span.style.fontFamily            = el.fontFamily;
      span.style.fontSize              = el.fontSize + 'px';
      span.style.fontWeight            = el.fontWeight;
      span.style.lineHeight            = el.lineHeight;
      span.style.letterSpacing         = el.letterSpacing + 'px';
      span.style.textAlign             = textAlign;
      span.style.width                 = '100%';
      // ── Text Engine: no OpenType features ──────────────────────────
      span.style.fontFeatureSettings   = '"kern" 0, "liga" 0, "calt" 0';
      // ── Variable font axes ──────────────────────────────────────────
      span.style.fontVariationSettings = TextEngine.buildVariationSettings(el);
      // ── No wrapping engine ──────────────────────────────────────────
      span.style.wordBreak             = 'normal';
      span.style.overflowWrap          = 'normal';
      span.style.whiteSpace            = el.textWrap === true ? 'pre-wrap' : 'pre';
      if (el.italic)        span.style.fontStyle      = 'italic';
      if (el.underline)     span.style.textDecoration = 'underline';
      if (el.strikethrough) span.style.textDecoration = (el.underline ? 'underline ' : '') + 'line-through';
      if (el.textTransform && el.textTransform !== 'none') span.style.textTransform = el.textTransform;
    }

    // Render rich inline text: supports textSpans per-character overrides
    /** Render rich text. */
    function _renderRichText(container) {
      const hasSpans = el.textSpans && el.textSpans.length > 0;
      if (!hasSpans) {
        const span = document.createElement('div');
        _applyTextSpanStyles(span);
        span.style.color = textColor;
        span.textContent = el.text || 'Text';
        container.appendChild(span);
        return;
      }
      const segments = (window.TextStyles && TextStyles.buildSegments)
        ? TextStyles.buildSegments(el)
        : [{ text: el.text || '', props: {} }];

      const wrapper = document.createElement('div');
      _applyTextSpanStyles(wrapper);
      wrapper.style.color = textColor;

      segments.forEach(/** Update node.href, node.target, node.style.color from segments. */ seg => {
        const p = seg.props;
        const tag = p.link ? 'a' : 'span';
        const node = document.createElement(tag);
        if (p.link) { node.href = p.link; node.target = '_blank'; node.style.color = 'inherit'; }
        if (p.bold)          node.style.fontWeight    = '700';
        if (p.italic)        node.style.fontStyle     = 'italic';
        if (p.underline && !p.strike) node.style.textDecoration = 'underline';
        if (p.strike && !p.underline) node.style.textDecoration = 'line-through';
        if (p.underline && p.strike)  node.style.textDecoration = 'underline line-through';
        if (p.color)         node.style.color         = p.color;
        if (p.highlight)     { node.style.background  = p.highlight; node.style.padding = '0 2px'; node.style.borderRadius = '2px'; }
        if (p.fontSize)      node.style.fontSize      = p.fontSize + 'px';
        if (p.fontFamily)    node.style.fontFamily     = p.fontFamily;
        if (p.code)          { node.style.fontFamily  = 'monospace'; node.style.background = 'rgba(0,0,0,0.06)'; node.style.padding = '0 3px'; node.style.borderRadius = '3px'; }
        if (p.sup)           node.style.verticalAlign = 'super', node.style.fontSize = '0.75em';
        if (p.sub)           node.style.verticalAlign = 'sub',   node.style.fontSize = '0.75em';
        node.textContent = seg.text;
        wrapper.appendChild(node);
      });
      container.appendChild(wrapper);
    }

    inner.innerHTML = '';

    switch (el.type) {
     case 'text': {
  inner.style.background   = 'transparent';
  inner.style.border       = '1px dashed rgba(26,86,219,0.3)';
  inner.style.borderRadius = '2px';
  inner.style.cursor       = 'text';
  inner.style.display      = 'block';
  
  if (typeof TextLayoutEngine !== 'undefined' && TextLayoutEngine) {
    // Use new engine
    _renderTextWithEngine(inner, el, null);
    
    // Auto-height: measure and update state after render
    if (el.height === 'auto' || el.height === 0) {
      requestAnimationFrame(/** Defer State.updateElementSilent and dom.style.setProperty until this scheduled callback. */ () => {
        const natural = inner.scrollHeight;
        if (natural > 0 && natural !== el.height) {
          State.updateElementSilent(el.id, { height: natural });
          dom.style.setProperty('--el-h', natural + 'px');
        }
      });
    }
  } else {
    // Fallback to your existing rich text rendering
    _renderRichText(inner);
  }
  break;
}
      case 'ellipse': {
  inner.style.borderRadius = '50%';
  if (el.text) {
    if (typeof TextLayoutEngine !== 'undefined' && TextLayoutEngine) {
      _renderTextWithEngine(inner, el, null);
    } else {
      const span = document.createElement('div');
      _applyTextSpanStyles(span);
      span.style.color = textColor;
      span.style.textAlign = 'center';
      span.textContent = el.text;
      inner.appendChild(span);
    }
  }
  break;
}
      case 'image': {
        if (el.src) {
          const fit    = el.imageFit || 'cover';
          const posX   = (el.imageOffsetX ?? 50) + '%';
          const posY   = (el.imageOffsetY ?? 50) + '%';
          inner.style.backgroundImage    = `url(${el.src})`;
          inner.style.backgroundRepeat   = 'no-repeat';
          inner.style.backgroundPosition = `${posX} ${posY}`;
          if (fit === 'cover') {
            inner.style.backgroundSize = 'cover';
          } else if (fit === 'contain') {
            inner.style.backgroundSize = 'contain';
          } else if (fit === 'fill') {
            inner.style.backgroundSize = '100% 100%';
          } else if (fit === 'none') {
            inner.style.backgroundSize = 'auto';
          } else {
            inner.style.backgroundSize = fit;
          }
        } else {
          inner.style.background = '#F3F4F6';
          inner.style.border     = '1px dashed #9CA3AF';
          inner.style.display    = 'flex';
          inner.style.alignItems = 'center';
          inner.style.justifyContent = 'center';
          inner.style.color      = '#9CA3AF';
          inner.style.fontSize   = '12px';
          inner.innerHTML = `<svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>`;
        }
        break;
      }
      case 'lottie': {
        if (inner.dataset.lottieHost && typeof moreLottie !== 'undefined') moreLottie.destroy(inner);
        inner.style.overflow = 'hidden';
        inner.dataset.lottieHost = '1';
        if (typeof moreLottie !== 'undefined') {
          moreLottie.mount(inner, el);
        } else {
          inner.innerHTML = '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#eef2ff;color:#5b21b6;font:12px system-ui,sans-serif;">Lottie</div>';
        }
        break;
      }
      case 'rect': {
  if (el.text) {
    if (typeof TextLayoutEngine !== 'undefined' && TextLayoutEngine) {
      _renderTextWithEngine(inner, el, null);
    } else {
      inner.style.display = 'flex';
      const vAlign = el.verticalAlign || 'center';
      inner.style.alignItems = vAlign === 'top' ? 'flex-start' : vAlign === 'bottom' ? 'flex-end' : 'center';
      inner.style.justifyContent = textAlign === 'center' ? 'center'
                                 : textAlign === 'right'  ? 'flex-end'
                                 : 'flex-start';
      const span = document.createElement('div');
      _applyTextSpanStyles(span);
      span.style.color = textColor;
      span.textContent = el.text || 'Text';
      inner.appendChild(span);
    }
  }
  _applyAutoLayout(inner, el);
  break;
}
      case 'frame': {
  inner.style.border = el.borderWidth
    ? `${el.borderWidth}px solid ${el.borderColor}`
    : '1px solid #1A56DB';
  inner.style.borderRadius = (el.borderRadius || 0) + 'px';
  inner.style.overflow = el.clipContent === false ? 'visible' : 'hidden';
  
  if (el.text) {
    if (typeof TextLayoutEngine !== 'undefined' && TextLayoutEngine) {
      _renderTextWithEngine(inner, el, null);
    } else {
      inner.style.display = 'flex';
      const vAlignF = el.verticalAlign || 'center';
      inner.style.alignItems = vAlignF === 'top' ? 'flex-start' : vAlignF === 'bottom' ? 'flex-end' : 'center';
      inner.style.justifyContent = textAlign === 'center' ? 'center'
                                 : textAlign === 'right'  ? 'flex-end'
                                 : 'flex-start';
      const span = document.createElement('div');
      _applyTextSpanStyles(span);
      span.style.color = textColor;
      span.textContent = el.text;
      inner.appendChild(span);
    }
  }
  _applyAutoLayout(inner, el);
  _renderEmbeddedChildren(inner, el);
  break;
}
      case 'group': {
        // While in group-edit mode, hide the wrapper so only promoted children show
        if (el._editing) {
          dom.style.display = 'none';
          return dom;
        }
        dom.style.display = '';
        // Group: dashed outline, transparent background.
        // When auto layout is ON children flow as flex items (no absolute pos).
        // When OFF they are absolutely positioned as before.
        inner.style.background   = 'transparent';
        inner.style.border       = 'none';
        inner.style.overflow     = 'visible';

        const alEnabled = !!(el.autoLayout && el.autoLayout.enabled);
        if (alEnabled) {
          inner.style.position = 'relative';
          _applyAutoLayout(inner, el);
        } else {
          inner.style.position = 'relative';
          inner.style.display  = '';
        }

        _renderEmbeddedChildren(inner, el);
        break;
      }
      case 'line':
      case 'arrow': {
        if (window.ToolsExtra) ToolsExtra.renderLine(inner, el);
        break;
      }
      case 'polygon':
      case 'star': {
        if (window.ToolsExtra) ToolsExtra.renderPolygon(inner, el);
        break;
      }
      case 'slice': {
        if (window.ToolsExtra) ToolsExtra.renderSlice(inner, el);
        break;
      }
      case 'pen': {
        inner.style.background = 'transparent';
        inner.style.border     = 'none';
        inner.style.overflow   = 'visible';
        if (el.points && el.points.length > 1) {
          _mountPenEditHandles(inner, el, { handlesOnly: false });
        }
        break;
      }
      case 'svg': {
        if (el.svgContent) {
          inner.style.background = 'transparent';
          inner.style.border     = 'none';
          // strokeColor / fill / text color resolve currentColor on Lucide paths.
          const iconColor = (typeof Geometry !== 'undefined' && Geometry.iconPaintColor)
            ? Geometry.iconPaintColor(el)
            : (el.strokeColor || el.textColor || '#111827');
          inner.style.color = iconColor;
          inner.innerHTML = (typeof Geometry !== 'undefined' && Geometry.prepareIconSvg)
            ? Geometry.prepareIconSvg(el.svgContent, el)
            : el.svgContent;
          const svgEl = inner.querySelector('svg');
          if (svgEl) {
            svgEl.style.width  = '100%';
            svgEl.style.height = '100%';
            svgEl.style.color  = iconColor;
            svgEl.removeAttribute('width');
            svgEl.removeAttribute('height');
          }
        }
        break;
      }
      case 'component': {
        // ── Component (main or resolved instance) ───────────────
        // Draw the frame background (already applied above via fill logic).
        // Then render children absolutely positioned inside.
        inner.style.overflow  = 'hidden';
        inner.style.position  = 'relative';

        // Apply auto layout if enabled on the component frame itself
        if (el.autoLayout && el.autoLayout.enabled) {
          _applyAutoLayout(inner, el);
        }

        // ── Direct text on the component element itself ──────────
        // Handles cases like Button preset where text lives on el.text
        // rather than as a child element. Only rendered when no children.
        if (el.text && (!el.children || el.children.length === 0)) {
          if (typeof TextLayoutEngine !== 'undefined' && TextLayoutEngine) {
            _renderTextWithEngine(inner, el, null);
          } else {
            inner.style.display = 'flex';
            const vAlign = el.verticalAlign || 'center';
            inner.style.alignItems = vAlign === 'top' ? 'flex-start' : vAlign === 'bottom' ? 'flex-end' : 'center';
            inner.style.justifyContent = textAlign === 'center' ? 'center'
                                       : textAlign === 'right'  ? 'flex-end'
                                       : 'flex-start';
            const span = document.createElement('div');
            _applyTextSpanStyles(span);
            span.style.color = textColor;
            span.style.width = '100%';
            span.textContent = el.text;
            inner.appendChild(span);
          }
        }

        // Render children — same logic as 'group' case
        const compChildIds = new Set((el.children || []).map(/** Select c.id. */ c => c.id));
        inner.querySelectorAll('[data-child-id]').forEach(/** Apply n.remove to this entry. */ n => {
          if (!compChildIds.has(n.dataset.childId)) n.remove();
        });

        const alEnabled = !!(el.autoLayout && el.autoLayout.enabled);
        (el.children || []).forEach(/** Update childDom, childDom.dataset.childId, childDom.style.boxSizing from the current entry. */ child => {
          if (child.visible === false) return;
          let childDom = inner.querySelector(`[data-child-id="${child.id}"]`);
          if (!childDom) {
            childDom = document.createElement('div');
            childDom.dataset.childId = child.id;
            childDom.style.boxSizing = 'border-box';
            childDom.style.overflow  = 'hidden';
            inner.appendChild(childDom);
          }
          // Position + sizing via AutoLayout module (handles fixed/fill/hug/stretch)
          if (window.AutoLayout) {
            AutoLayout.applyToChild(childDom, child, el);
          } else if (alEnabled) {
            childDom.style.position   = 'relative';
            childDom.style.left       = ''; childDom.style.top = '';
            childDom.style.flexShrink = '0';
            childDom.style.width  = child.width  + 'px';
            childDom.style.height = child.height + 'px';
          } else {
            childDom.style.position = 'absolute';
            childDom.style.left     = child.x + 'px';
            childDom.style.top      = child.y + 'px';
            childDom.style.width    = child.width  + 'px';
            childDom.style.height   = child.height + 'px';
          }
          _applyChildVisuals(childDom, child);
          childDom.style.display = child.visible === false ? 'none' : (childDom.style.display || '');
        });
        break;
      }
      // -- Form Elements --
      case 'form-container':
      case 'form-input':
      case 'form-textarea':
      case 'form-select':
      case 'form-checkbox':
      case 'form-radio':
      case 'form-button':
      case 'form-validation':
      case 'form-db': {
        inner.style.background = 'transparent';
        inner.style.border     = 'none';
        inner.style.overflow   = 'hidden';
        if (window.Forms) {
          Forms.renderFormElement(inner, el);
        }
        break;
      }
      default: {
        // rect — apply auto layout OR text flex layout
        if (el.autoLayout && el.autoLayout.enabled) {
          _applyAutoLayout(inner, el);
        } else if (el.text) {
          if (typeof TextLayoutEngine !== 'undefined' && TextLayoutEngine) {
            _renderTextWithEngine(inner, el, null);
          } else {
            inner.style.display = 'flex';
            inner.style.alignItems = 'center';
            inner.style.justifyContent = textAlign === 'center' ? 'center'
                                       : textAlign === 'right'  ? 'flex-end'
                                       : 'flex-start';
            const span = document.createElement('div');
            _applyTextSpanStyles(span);
            span.style.color = textColor;
            span.style.width = '100%';
            span.textContent = el.text;
            inner.appendChild(span);
          }
        }
        break;
      }
    }
  }

  // ── Full re-render from State ──────────────────
  // ── Chunked render ────────────────────────────────────────────────────────
  // New DOM nodes are expensive to create. When there are many new elements
  // (e.g. after a batch addElements call), we spread the work across frames
  // so the browser stays responsive. Existing DOM nodes are always updated
  // immediately (cheap — just style writes). Only *new* nodes are chunked.
  // CHUNK_BUDGET_MS: max ms to spend mounting new nodes per frame.
  // 8ms leaves headroom for the rest of the frame at 60fps (16ms budget total).
  const CHUNK_BUDGET_MS = 8;
  let   _chunkQueue   = []; // [{el, idx}] waiting to be mounted
  let   _chunkRafId   = null;

  /** Flush chunk. */
  function _flushChunk() {
    _chunkRafId = null;
    if (!_chunkQueue.length) return;
    const deadline = performance.now() + CHUNK_BUDGET_MS;
    while (_chunkQueue.length && performance.now() < deadline) {
      const { el, idx } = _chunkQueue.shift();
      const dom = _renderElementNow(el);
      dom.style.zIndex = _layerZ(el, idx);
    }
    _syncSelectionHighlight();
    // Only sync viewport culling on the final chunk — avoids O(n) map scan
    // per batch. Newly mounted off-screen nodes start visible and get culled
    // at the end, which is the same net result with far fewer iterations.
    if (!_chunkQueue.length) {
      _syncViewportCulling();
      if (globalThis.CanvasOverlay) CanvasOverlay.render();
    }
    if (_chunkQueue.length) {
      _chunkRafId = requestAnimationFrame(_flushChunk);
    }
  }

  // ── HTML passthrough (imported templates) ─────────────────────────────
  // Show the real template HTML on-canvas (clean like Preview). Canvas element
  // conversion alone cannot preserve flex/grid, so we keep the iframe for paint
  // and edit text/images in-place via an injected bridge. Structural canvas
  // tools still work after convertPassthroughToLayers().
  let _passthroughIframe = null;
  let _passthroughHash   = '';
  let _passthroughEditWired = false;

  /** Check whether passthrough mode. */
  function _isPassthroughMode() {
    // Live HTML is the only site surface when present (ignore legacy dirty flag).
    if (typeof SiteTruth !== 'undefined' && SiteTruth.hasLiveHtml) {
      return SiteTruth.hasLiveHtml();
    }
    return typeof State !== 'undefined' && !!State.get('rawPageHtml');
  }

  /** Compute passthrough cache key. */
  function _passthroughCacheKey(html) {
    const from = (typeof TemplateNav !== 'undefined' && TemplateNav.getCurrentSlug)
      ? TemplateNav.getCurrentSlug() : '';
    const resp = (typeof HtmlResponsive !== 'undefined' && HtmlResponsive.fingerprint)
      ? HtmlResponsive.fingerprint(HtmlResponsive.getMap())
      : '';
    return from + '\0' + html + '\0' + resp;
  }

  /** Hash passthrough html. Returns the result of String. */
  function _hashPassthroughHtml(html) {
    const key = _passthroughCacheKey(html);
    let h = 0;
    for (let i = 0; i < key.length; i++) {
      h = ((h << 5) - h + key.charCodeAt(i)) | 0;
    }
    return String(h);
  }

  /** Compute invalidate passthrough. */
  function invalidatePassthrough() {
    _passthroughHash = '';
    if (_isPassthroughMode()) _syncPassthrough();
    else _clearPassthrough();
  }

  /** Clear passthrough. */
  function _clearPassthrough() {
    if (surface) surface.classList.remove('canvas-passthrough-mode');
    if (_passthroughIframe) {
      _passthroughIframe.remove();
      _passthroughIframe = null;
    }
    _passthroughHash = '';
    const leftover = surface && surface.querySelector('#canvas-passthrough');
    if (leftover) leftover.remove();
    const overlay = document.getElementById('canvas-overlay');
    if (overlay) {
      // Paint layer must NEVER capture hits — it sits at z-index 4000 above
      // transparent .canvas-element hit-targets. Clearing pointerEvents to ''
      // restores the canvas default (auto) and kills select/drag/resize/dbl-click.
      overlay.style.visibility = '';
      overlay.style.pointerEvents = 'none';
    }
    if (typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.onPassthroughExit) {
      HtmlWebEdit.onPassthroughExit();
    }
  }

  /** Build canvas edit bridge script. */
  function _buildCanvasEditBridgeScript() {
    if (typeof TemplateNav !== 'undefined' && TemplateNav.buildCanvasEditBridgeScript) {
      return TemplateNav.buildCanvasEditBridgeScript();
    }
    return '';
  }

  /** Connect passthrough edit messages. */
  function _wirePassthroughEditMessages() {
    if (_passthroughEditWired) return;
    _passthroughEditWired = true;
    window.addEventListener('message', /** Handle message for window; run HtmlWebEdit.handleMessage and _isPassthroughMode. */ function (e) {
      if (!e.data || typeof e.data !== 'object') return;
      if (typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.handleMessage && HtmlWebEdit.handleMessage(e.data)) {
        return;
      }
      if (e.data.type === 'more:html-edit' && typeof e.data.html === 'string') {
        if (!_isPassthroughMode()) return;
        var next = e.data.html;
        if (typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.prepareTemplateHtml) {
          next = HtmlWebEdit.prepareTemplateHtml(next);
        }
        if (next.indexOf('<!DOCTYPE') !== 0 && next.indexOf('<html') === -1) {
          next = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"></head><body>' + next + '</body></html>';
        } else if (next.indexOf('<!DOCTYPE') !== 0) {
          next = '<!DOCTYPE html>' + next;
        }
        State.set('rawPageHtml', next);
        State.set('rawPageHtmlDirty', false);
        var pg = State.getActivePage && State.getActivePage();
        if (pg) {
          pg.rawPageHtml = next;
          pg.rawPageHtmlDirty = false;
          if (pg.slug && typeof TemplateNav !== 'undefined' && TemplateNav.syncBundlePageHtml) {
            TemplateNav.syncBundlePageHtml(pg.slug, next);
          }
        }
        if (typeof TemplateImages !== 'undefined' && TemplateImages.renderPanel) {
          TemplateImages.renderPanel();
        }
        if (typeof CanvasPreview !== 'undefined' && CanvasPreview.syncNow) {
          CanvasPreview.syncNow();
        }
        if (typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.renderPanel) {
          HtmlWebEdit.renderPanel();
        }
        return;
      }
      if (e.data.type === 'more:pick-image' && e.data.slot) {
        if (typeof TemplateImages !== 'undefined' && TemplateImages.replaceSlotFromFile) {
          TemplateImages.replaceSlotFromFile(e.data.slot);
        }
        return;
      }
      if (e.data.type === 'more:canvas-context') {
        var iframe = document.getElementById('canvas-passthrough');
        if (!iframe) return;
        var rect = iframe.getBoundingClientRect();
        var iw = iframe.clientWidth || rect.width || 1;
        var ih = iframe.clientHeight || rect.height || 1;
        var sx = rect.width / iw;
        var sy = rect.height / ih;
        showContextMenu({
          clientX: rect.left + (Number(e.data.x) || 0) * sx,
          clientY: rect.top + (Number(e.data.y) || 0) * sy,
          preventDefault: /** Prevent default. */ function () {},
          stopPropagation: /** Stop propagation. */ function () {}
        }, null, {
          page: true,
          htmlDelete: !!e.data.hasSelection,
          imageSrc: e.data.imageSrc || '',
          imageSlot: e.data.imageSlot || '',
        });
        return;
      }
      if (e.data.type === 'more:html-selected-count') {
        const n = Number(e.data.count) || 0;
        if (typeof UI !== 'undefined') {
          UI.showToast(n ? (n + (n === 1 ? ' element selected' : ' elements selected')) : 'Nothing to select');
        }
      }
    });
  }

  /** Convert passthrough to layers. */
  function convertPassthroughToLayers() {
    // Never replace live HTML in place — freeform is a separate page.
    if (typeof SiteTruth !== 'undefined' && SiteTruth.duplicateAsFreeform) {
      SiteTruth.duplicateAsFreeform();
      return true;
    }
    if (typeof UI !== 'undefined') {
      UI.showToast('Live HTML is the site — use Duplicate as freeform for a layers copy', true);
    }
    return false;
  }

  /**
   * Live HTML is never abandoned on the same page; heal legacy dirty flags.
   */
  function restorePassthroughHtml() {
    if (typeof SiteTruth !== 'undefined' && SiteTruth.healDirtyFlags) {
      SiteTruth.healDirtyFlags();
    }
    if (typeof State !== 'undefined') {
      State.set('rawPageHtmlDirty', false);
      const pg = State.getActivePage && State.getActivePage();
      if (pg) pg.rawPageHtmlDirty = false;
    }
    invalidatePassthrough();
    renderAll();
    if (typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.onPassthroughEnter) {
      HtmlWebEdit.onPassthroughEnter();
    }
    if (typeof CanvasModeBadge !== 'undefined') {
      if (CanvasModeBadge.hideFidelityBanner) CanvasModeBadge.hideFidelityBanner();
      if (CanvasModeBadge.update) CanvasModeBadge.update();
    }
    if (typeof UI !== 'undefined') {
      UI.showToast('Live HTML is already the canvas');
    }
    return true;
  }

  /**
   * Live HTML occupies the frame only. Shrink a shell that was sized to
   * hidden layer bounds and bring that page back into the viewport.
   */
  function _fitPassthroughShell(fw, fh) {
    if (!zoomShell || !frame || !viewport) return;
    const scale = currentZoom / 100;
    const PAD = 600;
    const scaledW = Math.round(fw * scale);
    const scaledH = Math.round(fh * scale);
    const prevH = parseFloat(zoomShell.style.height) || 0;
    zoomShell.style.position = 'absolute';
    zoomShell.style.left = PAD + 'px';
    zoomShell.style.top = PAD + 'px';
    zoomShell.style.width = scaledW + 'px';
    zoomShell.style.height = scaledH + 'px';
    zoomShell.style.overflow = 'hidden';
    frame.style.width = (scaledW + PAD * 2) + 'px';
    frame.style.height = (scaledH + PAD * 2) + 'px';
    if (prevH > scaledH + 40) {
      viewport.scrollLeft = Math.max(0, (frame.offsetWidth - viewport.clientWidth) / 2);
      viewport.scrollTop = Math.max(0, (frame.offsetHeight - viewport.clientHeight) / 2);
    }
  }

  /** Synchronize passthrough. */
  function _syncPassthrough() {
    if (!surface) return;
    _wirePassthroughEditMessages();
    const html = State.get('rawPageHtml');
    const fw = State.get('frameWidth')  || 1440;
    const fh = State.get('frameHeight') || 900;

    surface.style.width  = fw + 'px';
    surface.style.height = fh + 'px';
    surface.classList.add('canvas-passthrough-mode');

    const hash = _hashPassthroughHtml(html);
    const htmlChanged = hash !== _passthroughHash;
    if (htmlChanged) _passthroughHash = hash;

    let created = false;
    if (!_passthroughIframe) {
      created = true;
      _passthroughIframe = document.createElement('iframe');
      _passthroughIframe.id = 'canvas-passthrough';
      _passthroughIframe.title = 'Imported template — click to select, double-click text to edit';
      _passthroughIframe.setAttribute('allow', 'autoplay');
      _passthroughIframe.setAttribute('sandbox', 'allow-scripts allow-popups');
      _passthroughIframe.setAttribute('referrerpolicy', 'no-referrer');
      surface.appendChild(_passthroughIframe);
    }

    _passthroughIframe.style.width  = fw + 'px';
    _passthroughIframe.style.height = fh + 'px';
    _fitPassthroughShell(fw, fh);

    // Skip full srcdoc reload when HTML is unchanged (zoom/layout/notify churn).
    if (htmlChanged || created) {
      var editBridge = _buildCanvasEditBridgeScript();
      var guard = (typeof TemplateNav !== 'undefined' && TemplateNav.buildHardNavGuardScript)
        ? TemplateNav.buildHardNavGuardScript() : '';
      var doc = html;
      if (typeof TemplateNav !== 'undefined' && TemplateNav.prepareEditorIframeHtml) {
        // Edit/select bridge first so it can stopPropagation before nav navigates.
        doc = TemplateNav.prepareEditorIframeHtml(html, guard, { prepend: editBridge });
      }
      if (typeof HtmlResponsive !== 'undefined' && HtmlResponsive.injectIntoHtml) {
        doc = HtmlResponsive.injectIntoHtml(doc);
      }
      doc = _enableCanvasVideos(doc);
      _passthroughIframe.removeAttribute('src');
      _passthroughIframe.srcdoc = doc;
      _passthroughIframe.onload = /** Compute passthrough iframe.onload. */ function () {
        try {
          if (typeof HtmlWebEdit === 'undefined' || !HtmlWebEdit.getSelection) return;
          var sel = HtmlWebEdit.getSelection();
          if (!sel || !sel.editId || !_passthroughIframe.contentWindow) return;
          _passthroughIframe.contentWindow.postMessage(
            { type: 'more:html-reselect', editId: sel.editId },
            '*'
          );
        } catch (_) { /* ignore */ }
      };
    }

    const overlay = document.getElementById('canvas-overlay');
    if (overlay) {
      overlay.style.visibility = 'hidden';
      overlay.style.pointerEvents = 'none';
    }

    if (typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.onPassthroughEnter) {
      HtmlWebEdit.onPassthroughEnter();
    }
  }

  /** Compute fit shell to surface. */
  function _fitShellToSurface(fw, surfaceH) {
    if (!zoomShell || !frame) return;
    const scale = currentZoom / 100;
    const PAD = 600;
    const scaledW = Math.round(fw * scale);
    const scaledH = Math.round(surfaceH * scale);
    zoomShell.style.width = scaledW + 'px';
    zoomShell.style.height = scaledH + 'px';
    frame.style.width = (scaledW + PAD * 2) + 'px';
    frame.style.height = (scaledH + PAD * 2) + 'px';
  }

  /** Render all now. */
  function _renderAllNow() {
    if (_isPassthroughMode()) {
      _syncPassthrough();
      _updateEmptyState();
      return;
    }
    _clearPassthrough();

    const elements   = State.peekElements();
    const layerOrder = State.getLayerOrder();

    const fw = State.get('frameWidth')  || 1440;
    const fh = State.get('frameHeight') || 900;
    // Use the real bottom edge of all elements so sections positioned below
    // frameHeight are never clipped by an under-sized surface div.
    const _maxY   = _contentBottom(elements, fh);
    const surfaceH = Math.max(fh, _maxY);
    surface.style.width  = fw + 'px';
    surface.style.height = surfaceH + 'px';
    _fitShellToSurface(fw, surfaceH);

    _elDomMap.forEach(/** Apply _stripLegacyElementChrome to this entry. */ dom => _stripLegacyElementChrome(dom));

    // Remove DOM nodes for deleted elements — use cache, not querySelectorAll
    _elDomMap.forEach(/** Apply dom.remove and _elDomMap.delete to this entry. */ (dom, id) => {
      if (!elements[id]) {
        dom.remove();
        _elDomMap.delete(id);
        _spatialRemove(id, null);  // already removed from elements; just clear bucket
      }
    });
    // Also rebuild spatial index cleanly after deletions
    _spatialRebuild();

    // Cancel any in-progress chunk render — we're doing a full re-render now
    if (_chunkRafId) { cancelAnimationFrame(_chunkRafId); _chunkRafId = null; }
    _chunkQueue = [];

    const newItems    = []; // elements that need a new DOM node
    const updateItems = []; // elements whose DOM node already exists

    // ── Reorder-only fast path ──────────────────────────────────────────────
    // If the set of elements hasn't changed (same count, no new/deleted ids) and
    // only the layer order shifted, skip _renderElementNow entirely — just patch zIndex.
    const currentLayerKey = layerOrder.join(',');
    const elementCount    = Object.keys(elements).length;
    const isReorderOnly   = (
      elementCount === _lastElementCount &&
      currentLayerKey !== _lastLayerOrderKey &&
      layerOrder.every(/** Check membership in el dom map. */ id => _elDomMap.has(id))
    );
    _lastLayerOrderKey = currentLayerKey;
    _lastElementCount  = elementCount;

    if (isReorderOnly) {
      // Only zIndex writes needed — no layout, no style recalc
      layerOrder.forEach(/** Update dom.style.zIndex from layerOrder. */ (id, idx) => {
        const dom = _elDomMap.get(id);
        if (dom) dom.style.zIndex = _layerZ(elements[id], idx);
      });
      _syncSelectionHighlight();
      _syncViewportCulling();
      _updateEmptyState();
      if (globalThis.CanvasOverlay) CanvasOverlay.render();
      return;
    }
    // ── End reorder-only fast path ──────────────────────────────────────────

    layerOrder.forEach(/** Update dom.style.zIndex from layerOrder. */ (id, idx) => {
      const el = elements[id];
      if (!el) return;
      if (id === _editingElementId) {
        const dom = _elDomMap.get(id);  // O(1) cache lookup
        if (dom) dom.style.zIndex = _layerZ(el, idx);
        return;
      }
      const existing = _elDomMap.get(id);  // O(1) cache lookup
      if (existing) {
        updateItems.push({ el, idx });
      } else {
        newItems.push({ el, idx });
      }
    });

    // Always update existing nodes immediately — they're just style writes, very cheap
    updateItems.forEach(/** Update dom.style.zIndex from updateItems. */ ({ el, idx }) => {
      const dom = _renderElementNow(el);
      dom.style.zIndex = _layerZ(el, idx);
    });

    // For new nodes: render the first chunk immediately (viewport-visible ones first),
    // then spread the rest across frames
    const vp = _getViewportBounds();
    const visible = newItems.filter(/** Compute in viewport. */ ({ el }) => _inViewport(_layoutEl(el), vp));
    const offscreen = newItems.filter(/** Exclude in viewport. */ ({ el }) => !_inViewport(_layoutEl(el), vp));

    // Render visible new nodes immediately so the user sees content at once
    visible.forEach(/** Update dom.style.zIndex from visible. */ ({ el, idx }) => {
      const dom = _renderElementNow(el);
      dom.style.zIndex = _layerZ(el, idx);
    });

    // Chunk off-screen new nodes across subsequent frames
    _chunkQueue = offscreen;
    if (_chunkQueue.length) {
      _chunkRafId = requestAnimationFrame(_flushChunk);
    }

    _syncSelectionHighlight();
    _syncAllMotionMarkers();
    _syncViewportCulling();
    _updateEmptyState();
    if (globalThis.CanvasOverlay) CanvasOverlay.render();
  }

  // ── Public render API (goes through rAF scheduler) ─────────────────────────
  /** Render all. */
  function renderAll() {
    _scheduleFullRender();
  }

  /** Mark dirty. */
  function markDirty(id) {
    if (!id) _scheduleFullRender();
    else _scheduleDirty(id);
  }

  /** Render element. Returns the result of _renderElementNow. */
  function renderElement(el) {
    if (el && el.id) {
      const dom = _renderElementNow(el);
      _cullElement(el.id);
      _paintDirty([el.id]);
      return dom;
    }
    _scheduleFullRender();
    return _renderElementNow(el);
  }

  function editFrameContents(id) {
    const source=State.getElement(id);
    if(source?.mainId){UI.showToast('This is a linked instance. Edit its main component or detach it in Properties.');return false;}
    if(!State.enterFrameEdit(id)){UI.showToast('This layer cannot be opened. Check whether its parent is locked.');return false;}
    _directComponentRoot=null;_lastDirectPick=null;
    renderAll();
    const first=State.getLayerOrder().find(id=>State.getElement(id)?._groupChild);
    if(first)selectElement(first);
    UI.showToast('Editing frame contents · Esc to finish');return true;
  }

  // ── Selection ────────────────────────────────
  /** Select element. */
  function selectElement(id) {
    _initModules();
    if(_directComponentRoot&&State.getActiveFrameEdit?.()?.rootId===_directComponentRoot&&!State.getElement(id)?._groupChild){
      State.exitGroupEdit();_directComponentRoot=null;_lastDirectPick=null;renderAll();
    }
    State.selectElement(id);
    _syncSelectionHighlight();
  }

  let _prevSelectedIds = [];

  /** Synchronize selection highlight. */
  function _syncSelectionHighlight() {
    const ids = State.getSelectedIds();
    const idsSet = new Set(ids);
    const prevSet = new Set(_prevSelectedIds);

    // Only touch nodes whose selection state actually changed — O(changed) not O(all)
    const toDeselect = _prevSelectedIds.filter(/** Exclude ids set.has. */ id => !idsSet.has(id));
    const toSelect   = ids.filter(/** Exclude prev set.has. */ id => !prevSet.has(id));

    toDeselect.forEach(/** Apply dom.classList.remove to this entry. */ id => {
      const dom = _elDomMap.get(id);
      if (dom) dom.classList.remove('selected', 'has-motion-applied');
    });
    toSelect.forEach(/** Apply dom.classList.add to this entry. */ id => {
      const dom = _elDomMap.get(id);
      if (dom) dom.classList.add('selected');
    });

    ids.forEach(/** Apply State.getElement and MotionPresets.resolveApplied to this entry. */ id => {
      const dom = _elDomMap.get(id);
      if (!dom) return;
      const el = State.getElement(id);
      const applied = (typeof MotionPresets !== 'undefined' && MotionPresets.resolveApplied)
        ? MotionPresets.resolveApplied(el) : [];
      const hasMotion = applied.length || (el && el.motion && el.motion.tracks && el.motion.tracks.length);
      if (hasMotion) dom.classList.add('has-motion-applied');
      else dom.classList.remove('has-motion-applied');
    });

    _prevSelectedIds = ids;
    _positionSelChrome();
  }

  // ── Drag-box (marquee) selection ──────────────
  let isMarquee   = false;
  let marqueeEl   = null;
  let marqueeStart = { x: 0, y: 0 };

  let _lastDirectPick=null,_directComponentRoot=null;
  function _pickComponentContent(e,raw){
    if(!raw||e.button!==0||e.altKey||e.shiftKey||e.ctrlKey||e.metaKey||raw.locked||raw.mainId||!globalThis.FrameEdit?.pick)return null;
    const session=State.getActiveFrameEdit?.();
    const owner=State.getElement(raw._groupId||raw.id);
    if(!raw.children?.length)return null;
    let view=FrameEdit.layoutTree(_layoutEl(raw)),geometry;
    try{geometry=LayerActions.describe({elements:{[view.id]:view},order:[view.id]});}catch(_){return null;}
    const rect=surface.getBoundingClientRect(),scale=currentZoom/100;
    let hit=FrameEdit.pick(view,geometry,{x:(e.clientX-rect.left)/scale,y:(e.clientY-rect.top)/scale});
    if(!hit||!hit.path.length)return null;
    if(!owner?.interactive&&!owner?._isMain&&!owner?.designPreset&&![...hit.path,hit.node].some(n=>n.interactive||n._isMain||n.designPreset))return null;
    // A header click reveals its state and still selects the label for editing.
    const trigger=[...hit.path,hit.node].find(n=>n.componentPart?.role==='trigger');
    if(raw.interactive&&trigger&&raw.interactive.initial!==trigger.componentPart.index){
      const leafId=hit.node.id;
      InteractiveComponents.setState(raw.id,trigger.componentPart.index);
      raw=State.getElement(raw.id);if(!raw)return null;
      view=FrameEdit.layoutTree(_layoutEl(raw));const found=FrameEdit.find(view,leafId);
      if(found&&found.node.visible!==false)hit=found;
      else {const heading=FrameEdit.find(view,trigger.id);if(!heading)return null;const text=heading.node.children?.find(n=>n.type==='text'&&!n.componentPart);hit=text?{node:text,path:[...heading.path,heading.node]}:heading;}
    }
    if(session&&!raw._groupChild&&session.rootId!==raw.id)State.exitGroupEdit();
    if(!State.enterFrameEdit(raw.id))return null;
    const parent=hit.path.at(-1);
    if(parent.id!==view.id&&!State.enterFrameEdit(parent.id))return null;
    const proxy=Object.values(State.peekElements()).find(n=>n._groupChild&&n._origChildId===hit.node.id);
    if(!proxy)return null;
    if(!session||session.rootId===_directComponentRoot)_directComponentRoot=State.getActiveFrameEdit()?.rootId;
    renderAll();_renderElementNow(proxy);selectElement(proxy.id);
    return _elDomMap.get(proxy.id);
  }
  function _directTextDoubleClick(e,dom){
    const el=State.getElement(dom.dataset.elementId),key=el?._origChildId;
    if(!key)return false;
    const previous=_lastDirectPick;
    _lastDirectPick={key,time:e.timeStamp,x:e.clientX,y:e.clientY};
    if(previous?.key===key&&e.timeStamp-previous.time<500&&Math.hypot(e.clientX-previous.x,e.clientY-previous.y)<5&&el.type==='text'){
      _lastDirectPick=null;e.preventDefault();startInlineEdit(dom,_layoutEl(el));return true;
    }
    return false;
  }

  // ── Bind events to an element DOM node ───────
  /** Bind element events. */
  function bindElementEvents(dom) {
    dom.addEventListener('mousedown', /** Handle mousedown for dom; run e.stopPropagation and startPen. */ function (e) {
      if (State.get('tool') === 'pen-edit' && e.target.dataset && e.target.dataset.handleType) {
        e.stopPropagation();
        startPen(e);
        return;
      }
      if (State.get('tool') === 'pen-edit' && (e.target.tagName === 'path' || e.target.tagName === 'svg')) {
        e.stopPropagation();
        startPen(e);
        return;
      }

      if (State.get('tool') !== 'select') return;
      e.stopPropagation();
      if(_editingElementId===this.dataset.elementId&&e.target.isContentEditable)return;
      if(_editingElementId&&_editingElementId!==this.dataset.elementId)document.activeElement.blur();

      if (e.shiftKey) {
        State.toggleSelectElement(this.dataset.elementId);
        _syncSelectionHighlight();
        return;
      }

      const clicked=State.getElement(this.dataset.elementId);
      if(e.altKey&&State.getActiveFrameEdit?.()?.rootId===_directComponentRoot&&_directComponentRoot){const rootId=clicked._groupId||clicked.id;_lastDirectPick=null;_directComponentRoot=null;State.exitGroupEdit();renderAll();selectElement(rootId);startDrag(e,_elDomMap.get(rootId));return;}
      const direct=_pickComponentContent(e,clicked);
      if(direct){if(!_directTextDoubleClick(e,direct))startDrag(e,direct);return;}
      if(!e.altKey&&_directTextDoubleClick(e,this))return;
      if (!State.getSelectedIds().includes(this.dataset.elementId)) selectElement(this.dataset.elementId);
      const elCheck = State.getElement(this.dataset.elementId);
      if (elCheck && elCheck.locked) return; // locked — no drag
      startDrag(e, this);
    });

    dom.addEventListener('contextmenu', /** Handle contextmenu for dom; run e.preventDefault and e.stopPropagation. */ function (e) {
      e.preventDefault();
      e.stopPropagation();
      if(!State.getSelectedIds().includes(this.dataset.elementId))selectElement(this.dataset.elementId);
      showContextMenu(e, this.dataset.elementId);
    });

    dom.addEventListener('dblclick', /** Handle dblclick for dom; run State.getElement and e.stopPropagation. */ function (e) {
      const el = State.getElement(this.dataset.elementId);
      if (!el) return;
      if (el.locked || _editingElementId===el.id) return;
      if((['frame','component'].includes(el.type) || el.type==='group' && (State.getActiveFrameEdit?.() || State.get('activeBreakpointId')!=='desktop')) && el.children?.length){e.stopPropagation();editFrameContents(el.id);return;}
      if (el.type === 'group') {
        e.stopPropagation();
        if ((el.children || []).length) {
          if (State.enterGroupEdit(el.id)) {
            renderAll();
            _showGroupEditOverlay(el.id);
            // Select first child
            const promoted = State.getLayerOrder().filter(/** Reuse e2 and match e2. group id to el.id. */ id => {
              const e2 = State.getElement(id);
              return e2 && e2._groupId === el.id;
            });
            if (promoted.length) selectElement(promoted[0]);
            UI.showToast('Double-click to edit children · Esc to exit group');
          }
        }
        return;
      }
      if (el.type === 'image') {
        _promptImageFile(el.id);
      } else if (el.type === 'lottie') {
        _promptLottieFile(el.id);
      } else if (el.type === 'pen') {
        e.stopPropagation();
        enterPenEditMode(el.id);
      } else if(el.type!=='frame' || el.text) {
        startInlineEdit(this, _layoutEl(el));
      }
    });
  }

  // ── Drag ─────────────────────────────────────
  /** Start drag. Records undo history. */
  function startDrag(e, dom) {
    if (e.button !== 0) return;
    isDragging = true;
    dragEl     = dom;
    dragElId   = dom.dataset.elementId;
    const el   = State.getElement(dragElId);
    if (!el || el.locked) { isDragging=false;dragEl=null;dragElId=null;return; }
    dragChanged=false; // History starts at the first actual movement, not a selection click.
    dragComposite=null;
    const session=State.getActiveFrameEdit?.();
    if(el._groupChild&&session?.rootId===_directComponentRoot){
      const root=State.getElement(session.rootId),view=_layoutEl(root),hit=FrameEdit.find(view,el._origChildId);
      // Direct picking is for editing a click's content. A drag moves the enclosing
      // control, rather than pulling a painted child out of its clipping frame.
      const target=hit&&[...hit.path,hit.node].reverse().find(n=>n.buttonType&&n.children?.length)||view;
      const found=FrameEdit.find(view,target.id);
      dragComposite={rootId:root.id,targetId:target.id,parentId:found?.path.at(-1)?.id};
    }

    const resolved = (typeof CanvasFeatures !== 'undefined' && CanvasFeatures.getResolvedLayout)
      ? CanvasFeatures.getResolvedLayout(el) : el;
    dragOrigX  = resolved.x;
    dragOrigY  = resolved.y;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragScrollTop = viewport.scrollTop;

    // Capture origins for every selected element (for group drag)
    dragGroupOrig = {};
    State.getSelectedIds().forEach(/** Update dragGroupOrig.id from State.getSelectedIds. */ id => {
      const sEl = State.getElement(id);
      if (sEl && !sEl.locked) {
        const r = (typeof CanvasFeatures !== 'undefined' && CanvasFeatures.getResolvedLayout)
          ? CanvasFeatures.getResolvedLayout(sEl) : sEl;
        dragGroupOrig[id] = {x:r.x,y:r.y,width:r.width,height:r.height,rotation:r.rotation};
      }
    });
    // Ensure dragged element is always in the group
    dragGroupOrig[dragElId] = {x:dragOrigX,y:dragOrigY,width:resolved.width,height:resolved.height,rotation:resolved.rotation};

    dom.style.cursor = 'grabbing';
    dom.style.willChange = 'transform'; // promote to compositor layer during drag
    e.preventDefault();
  }

  // ── Resize ───────────────────────────────────
  /** Start resize. Records undo history. */
  function startResize(e, elementId, handleName) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    isResizing   = true;
    resizeId     = elementId;
    resizeHandle = handleName || (e.target && e.target.dataset && e.target.dataset.handle) || 'se';
    const el     = State.getElement(resizeId);
    if (!el || el.locked) { isResizing = false;resizeId=null;return; }
    resizeChanged=false;
    const resolved = (typeof CanvasFeatures !== 'undefined' && CanvasFeatures.getResolvedLayout)
      ? CanvasFeatures.getResolvedLayout(el) : el;
    resizeStart  = { x: e.clientX, y: e.clientY };
    resizeOrig   = { x: resolved.x, y: resolved.y, width: resolved.width, height: resolved.height };
    // Capture current aspect ratio — used when Shift is held during drag
    resizeAspect = resolved.width / (resolved.height || 1);
    const resizeDom = _elDomMap.get(resizeId)  // O(1) cache;
    if (resizeDom) resizeDom.style.willChange = 'transform';
    selectElement(resizeId);
  }

  // ── Rotate ───────────────────────────────────
  /** Start rotate. */
  function startRotate(e, elementId) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    const id = elementId;
    const raw=State.getElement(id);if(!raw||raw.locked)return;
    const el=_layoutEl(raw);
    rotateChanged=false;rotateStart={x:e.clientX,y:e.clientY};
    isRotating    = true;
    rotateId      = id;
    rotateOrigDeg = Number(el.rotation) || 0;

    // Element center in surface (canvas-space) coords — same origin overlay uses.
    rotateCenterX = el.x + el.width  / 2;
    rotateCenterY = el.y + el.height / 2;
    const start=clientToSurface(e.clientX,e.clientY);
    rotateStartAngle=Math.atan2(start.y-rotateCenterY,start.x-rotateCenterX)*180/Math.PI;

    selectElement(id);
    const rotStartDom = _elDomMap.get(id)  // O(1) cache;
    if (rotStartDom) rotStartDom.style.willChange = 'transform';
    document.body.classList.add('is-rotating');
  }

  // ── Draw ─────────────────────────────────────
  /** Start draw. */
  function startDraw(e) {
    const tool = State.get('tool');
    if (tool === 'select' || tool === 'pen' || tool === 'pen-edit' || tool === 'pencil') return;
    if (typeof SiteTruth !== 'undefined' && SiteTruth.blockFreeformTools()) return;
    if (e.button !== 0) return;
    e.preventDefault();

    isDrawing = true;
    const pos = clientToSurface(e.clientX, e.clientY);
    drawStartX = snap(pos.x);
    drawStartY = snap(pos.y);

    // Ghost element
    drawGhost = document.createElement('div');
    drawGhost.className = 'draw-ghost';
    drawGhost.style.cssText = `
      position: absolute;
      border: 2px dashed #1A56DB;
      background: rgba(26,86,219,0.08);
      pointer-events: none;
      left: ${drawStartX}px;
      top:  ${drawStartY}px;
      width: 0px;
      height: 0px;
      border-radius: ${tool === 'ellipse' ? '50%' : '0'};
      opacity: ${(tool === 'line' || tool === 'arrow') ? '0.5' : '1'};
      z-index: 9999;
    `;
    surface.appendChild(drawGhost);
  }

  /** Update draw. */
  function updateDraw(e) {
    if (!isDrawing || !drawGhost) return;
    const pos  = clientToSurface(e.clientX, e.clientY);
    const curX = snap(pos.x);
    const curY = snap(pos.y);

    const x = Math.min(drawStartX, curX);
    const y = Math.min(drawStartY, curY);
    const w = Math.abs(curX - drawStartX);
    const h = Math.abs(curY - drawStartY);

    drawGhost.style.left   = x + 'px';
    drawGhost.style.top    = y + 'px';
    drawGhost.style.width  = w + 'px';
    drawGhost.style.height = h + 'px';
  }

  /** Compute finish draw. */
  function finishDraw(e) {
    if (!isDrawing) return;
    isDrawing = false;

    if (drawGhost) { drawGhost.remove(); drawGhost = null; }

    const tool = State.get('tool');
    const pos  = clientToSurface(e.clientX, e.clientY);
    const endX = snap(pos.x);
    const endY = snap(pos.y);

    let x = Math.min(drawStartX, endX);
    let y = Math.min(drawStartY, endY);
    let w = Math.abs(endX - drawStartX);
    let h = Math.abs(endY - drawStartY);

    // Minimum size
    if (w < 10) w = 120;
    if (h < 10) h = 80;

    const typeMap = {
      rect:      'rect',
      ellipse:   'ellipse',
      text:      'text',
      frame:     'frame',
      image:     'image',
      lottie:    'lottie',
      component: 'component',
      line:      'line',
      arrow:     'arrow',
      polygon:   'polygon',
      star:      'star',
      slice:     'slice',
    };

    const defaults = {
      rect:      { fill: '#E5E7EB', borderRadius: 4, borderWidth: 0 },
      ellipse:   { fill: '#E5E7EB', borderRadius: 0 },
      text:      { fill: 'transparent', text: 'Double-click to edit', fontSize: 16, borderWidth: 0, height: 40 },
      frame:     { fill: '#FFFFFF', borderRadius: 0, borderWidth: 1, borderColor: '#1A56DB' },
      image:     { fill: '#F3F4F6', borderRadius: 4, borderWidth: 0 },
      lottie:    { fill: '#EEF2FF', borderRadius: 8, borderWidth: 1, borderColor: '#A78BFA', lottieLoop: true, lottieAutoplay: true, lottieSpeed: 1 },
      component: { fill: '#EEF2FF', borderRadius: 8, borderWidth: 1, borderColor: '#818CF8' },
      line:      { fill: '#111827', strokeWidth: 2, borderWidth: 0, arrowEnd: false, lineCap: 'round' },
      arrow:     { fill: '#111827', strokeWidth: 2, borderWidth: 0, arrowEnd: true, arrowStart: false, lineCap: 'round' },
      polygon:   { fill: '#E5E7EB', borderWidth: 0, sides: 3, polygonType: 'polygon' },
      star:      { fill: '#FCD34D', borderWidth: 0, polygonType: 'star', starPoints: 5, innerRadius: 40 },
      slice:     { fill: 'transparent', borderWidth: 0, sliceScale: 1, sliceFormat: 'png' },
    };

    const extra = defaults[tool] || {};
    if (tool === 'text'  && h < 40) h = 40;
    if ((tool === 'line' || tool === 'arrow') && h < 4) h = 4;

    const el = State.addElement({
      type:   typeMap[tool] || tool,
      label:  _labelForTool(tool),
      x, y, w, // note: addElement uses width/height
      width: w,
      height: h,
      ...extra,
    });

    selectElement(el.id);

    // If user drew an image element, immediately open file picker
    if (tool === 'image') {
      _promptImageFile(el.id);
    } else if (tool === 'lottie') {
      _promptLottieFile(el.id);
    }

    // Switch back to select after drawing
    window.Panel && Panel.setTool('select');
  }

  /** Compute label for tool. */
  function _labelForTool(tool) {
    const map = { rect: 'Rectangle', ellipse: 'Ellipse', text: 'Text', frame: 'Frame', image: 'Image', lottie: 'Lottie', component: 'Component', pen: 'Path', line: 'Line', arrow: 'Arrow', polygon: 'Polygon', star: 'Star', slice: 'Slice' };
    return map[tool] || 'Element';
  }

  // ── Pen tool ─────────────────────────────────
  let penPoints   = [];
  let penAbsolute = []; // absolute canvas coords for bbox calculation
  let penEl       = null;
  let isPenMode   = false;
  let _penDragStart = null;   // { abs, pointIndex } for drag-to-curve
  let _penPreviewLine = null; // live DOM preview SVG while placing
  let _penHoverClose  = false; // true when cursor is near first point (close indicator)

  // pen-edit mode: drag anchor/handle on existing path
  let _penEditDrag = null; // { elementId, pointIndex, handleType }
  let _penSelectedAnchor = null; // index of anchor selected in pen-edit (for delete)

  // ── Pencil (freehand) ──────────────────────────
  let _pencilActive = false;
  let _pencilPoints = []; // raw mouse points
  let _pencilEl     = null;

  /** Compute pen build path. Returns an object containing points, x, y, width, height. */
  function _penBuildPath(absolutePoints) {
    // absolutePoints: [{x,y,cpIn?,cpOut?}]
    if (!absolutePoints.length) return { points: [], x: 0, y: 0, width: 1, height: 1 };
    const xs = absolutePoints.map(/** Reuse vals. */ p => {
      const vals = [p.x];
      if (p.cpIn)  { vals.push(p.cpIn.x);  }
      if (p.cpOut) { vals.push(p.cpOut.x); }
      return vals;
    }).flat();
    const ys = absolutePoints.map(/** Reuse vals. */ p => {
      const vals = [p.y];
      if (p.cpIn)  { vals.push(p.cpIn.y);  }
      if (p.cpOut) { vals.push(p.cpOut.y); }
      return vals;
    }).flat();
    const minX = Math.min(...xs), minY = Math.min(...ys);
    const maxX = Math.max(...xs), maxY = Math.max(...ys);
    const relPoints = absolutePoints.map(/** Build a result with x, y. */ p => ({
      x: p.x - minX, y: p.y - minY,
      ...(p.cpIn  ? { cpIn:  { x: p.cpIn.x  - minX, y: p.cpIn.y  - minY } } : {}),
      ...(p.cpOut ? { cpOut: { x: p.cpOut.x - minX, y: p.cpOut.y - minY } } : {}),
    }));
    return { points: relPoints, x: minX, y: minY, width: Math.max(1, maxX - minX), height: Math.max(1, maxY - minY) };
  }

  /** Remove pen preview. */
  function _removePenPreview() {
    if (_penPreviewLine) { _penPreviewLine.remove(); _penPreviewLine = null; }
  }

  // Build a live preview SVG overlay showing:
  //  - the committed path so far
  //  - a dashed curve from the last anchor to the cursor (using last cpOut if any)
  //  - a close-circle indicator when near first anchor
  /** Update pen preview. */
  function _updatePenPreview(cursorX, cursorY) {
    _removePenPreview();
    if (!penAbsolute.length) return;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:99998;';

    const zs = currentZoom / 100; // zoom scale
    const sw  = Math.max(1.5, 1.5 / zs);  // stroke width — always visually ~1.5px
    const dsw = Math.max(1,   1   / zs);  // dashed preview line
    const dotr = Math.max(4,  4   / zs);  // cursor dot radius
    const ringr = Math.max(8, 8   / zs);  // close-path ring radius
    const hdotr = Math.max(3, 3   / zs);  // handle dot radius
    const dashArr = `${Math.max(4, 4/zs)},${Math.max(3, 3/zs)}`;

    // Draw committed segments of the in-progress path
    if (penAbsolute.length > 1) {
      let d = '';
      penAbsolute.forEach(/** Update d from penAbsolute. */ (p, i) => {
        if (i === 0) { d += `M${p.x},${p.y}`; return; }
        const prev = penAbsolute[i - 1];
        const cp1x = (prev.cpOut && prev.cpOut.x != null) ? prev.cpOut.x : prev.x;
        const cp1y = (prev.cpOut && prev.cpOut.y != null) ? prev.cpOut.y : prev.y;
        const cp2x = (p.cpIn  && p.cpIn.x  != null) ? p.cpIn.x  : p.x;
        const cp2y = (p.cpIn  && p.cpIn.y  != null) ? p.cpIn.y  : p.y;
        d += (cp1x === prev.x && cp1y === prev.y && cp2x === p.x && cp2y === p.y)
          ? ` L${p.x},${p.y}` : ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${p.x},${p.y}`;
      });
      const committed = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      committed.setAttribute('d', d);
      committed.setAttribute('stroke', '#1A56DB');
      committed.setAttribute('stroke-width', sw);
      committed.setAttribute('fill', 'none');
      committed.setAttribute('stroke-linecap', 'round');
      committed.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(committed);
    }

    // Dashed preview segment from last point to cursor
    const last = penAbsolute[penAbsolute.length - 1];
    const cp1x = (last.cpOut && last.cpOut.x != null) ? last.cpOut.x : last.x;
    const cp1y = (last.cpOut && last.cpOut.y != null) ? last.cpOut.y : last.y;
    const preview = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const pD = (cp1x === last.x && cp1y === last.y)
      ? `M${last.x},${last.y} L${cursorX},${cursorY}`
      : `M${last.x},${last.y} C${cp1x},${cp1y} ${cursorX},${cursorY} ${cursorX},${cursorY}`;
    preview.setAttribute('d', pD);
    preview.setAttribute('stroke', '#1A56DB');
    preview.setAttribute('stroke-width', dsw);
    preview.setAttribute('stroke-dasharray', dashArr);
    preview.setAttribute('fill', 'none');
    preview.setAttribute('stroke-linecap', 'round');
    svg.appendChild(preview);

    // Cursor dot
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('cx', cursorX); dot.setAttribute('cy', cursorY); dot.setAttribute('r', dotr);
    dot.setAttribute('fill', '#1A56DB'); dot.setAttribute('stroke', '#fff'); dot.setAttribute('stroke-width', dsw);
    svg.appendChild(dot);

    // "Close path" circle indicator near first anchor
    if (penAbsolute.length >= 3) {
      const first = penAbsolute[0];
      const dist  = Math.hypot(cursorX - first.x, cursorY - first.y);
      _penHoverClose = dist < 14 / zs;
      if (_penHoverClose) {
        const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        ring.setAttribute('cx', first.x); ring.setAttribute('cy', first.y); ring.setAttribute('r', ringr);
        ring.setAttribute('fill', 'rgba(26,86,219,0.15)');
        ring.setAttribute('stroke', '#1A56DB'); ring.setAttribute('stroke-width', dsw);
        svg.appendChild(ring);
      }
    } else {
      _penHoverClose = false;
    }

    // Outgoing handle line while drag is active
    if (_penDragStart && penAbsolute[_penDragStart.pointIndex]) {
      const anchor = penAbsolute[_penDragStart.pointIndex];
      if (anchor.cpOut) {
        const hl = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        hl.setAttribute('x1', anchor.x); hl.setAttribute('y1', anchor.y);
        hl.setAttribute('x2', anchor.cpOut.x); hl.setAttribute('y2', anchor.cpOut.y);
        hl.setAttribute('stroke', '#1A56DB'); hl.setAttribute('stroke-width', dsw);
        svg.appendChild(hl);
        const hd = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        hd.setAttribute('cx', anchor.cpOut.x); hd.setAttribute('cy', anchor.cpOut.y); hd.setAttribute('r', hdotr);
        hd.setAttribute('fill', '#fff'); hd.setAttribute('stroke', '#1A56DB'); hd.setAttribute('stroke-width', dsw);
        svg.appendChild(hd);
      }
    }

    surface.appendChild(svg);
    _penPreviewLine = svg;
  }

  // Ramer–Douglas–Peucker simplification for pencil freehand
  /** Compute rdp. Returns an array. */
  function _rdp(pts, epsilon) {
    if (pts.length < 3) return pts.slice();
    let maxDist = 0, idx = 0;
    const start = pts[0], end = pts[pts.length - 1];
    const dx = end.x - start.x, dy = end.y - start.y;
    const len = Math.hypot(dx, dy);
    for (let i = 1; i < pts.length - 1; i++) {
      const dist = len === 0
        ? Math.hypot(pts[i].x - start.x, pts[i].y - start.y)
        : Math.abs(dy * pts[i].x - dx * pts[i].y + end.x * start.y - end.y * start.x) / len;
      if (dist > maxDist) { maxDist = dist; idx = i; }
    }
    if (maxDist > epsilon) {
      const l = _rdp(pts.slice(0, idx + 1), epsilon);
      const r = _rdp(pts.slice(idx), epsilon);
      return [...l.slice(0, -1), ...r];
    }
    return [start, end];
  }

  // Convert simplified polyline to smooth bezier points (Catmull-Rom → cubic)
  /** Compute smooth path. Returns a derived array. */
  function _smoothPath(pts) {
    if (pts.length < 2) return pts.map(/** Build a result with x, y. */ p => ({ x: p.x, y: p.y }));
    return pts.map(/** Build a result with x, y, cpIn, cpOut. */ (p, i) => {
      const prev = pts[i - 1] || p;
      const next = pts[i + 1] || p;
      const tension = 0.35;
      return {
        x: p.x, y: p.y,
        cpIn:  i > 0              ? { x: p.x - (next.x - prev.x) * tension, y: p.y - (next.y - prev.y) * tension } : undefined,
        cpOut: i < pts.length - 1 ? { x: p.x + (next.x - prev.x) * tension, y: p.y + (next.y - prev.y) * tension } : undefined,
      };
    });
  }

  /** Start pen. */
  function startPen(e) {
    const tool = State.get('tool');

    // ── pencil freehand ──
    if (tool === 'pencil') {
      if (e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      const pos = clientToSurface(e.clientX, e.clientY);
      _pencilActive = true;
      _pencilPoints = [{ x: pos.x, y: pos.y }];
      _pencilEl = null; // created only on mouseup once stroke exists
      return;
    }

    // ── pen-edit mode: drag existing handles ──
    if (tool === 'pen-edit') {
      const svgEl = e.target;
      const pIdx  = parseInt(svgEl.dataset.pointIndex);
      const hType = svgEl.dataset.handleType;
      if (!isNaN(pIdx) && hType) {
        const elId = State.get('selectedElementId');
        if (!elId) return;
        e.preventDefault(); e.stopPropagation();
        if (hType === 'anchor') {
          _penSelectedAnchor = pIdx;
          _syncPenAnchorExport();
          Canvas.renderAll();
        }
        _penEditDrag = { elementId: elId, pointIndex: pIdx, handleType: hType };
        return;
      }
      // Click on path/svg → insert a new point
      if (svgEl.tagName === 'path' || svgEl.tagName === 'svg') {
        const elId = State.get('selectedElementId');
        const el   = elId && State.getElement(elId);
        if (!el || !el.points || el.points.length < 2) return;
        e.preventDefault(); e.stopPropagation();
        const pos = clientToSurface(e.clientX, e.clientY);
        const newPt = { x: pos.x - el.x, y: pos.y - el.y };
        const pts = el.points;
        // Find the segment (i → i+1) whose midpoint is closest to the click,
        // which correctly handles curved paths regardless of anchor spacing.
        let bestSeg = 0, bestDist = Infinity;
        const segCount = el.penClosed ? pts.length : pts.length - 1;
        for (let i = 0; i < segCount; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % pts.length];
          // Sample the cubic bezier segment at t=0.25, 0.5, 0.75
          const cp1x = (a.cpOut && a.cpOut.x != null) ? a.cpOut.x : a.x;
          const cp1y = (a.cpOut && a.cpOut.y != null) ? a.cpOut.y : a.y;
          const cp2x = (b.cpIn  && b.cpIn.x  != null) ? b.cpIn.x  : b.x;
          const cp2y = (b.cpIn  && b.cpIn.y  != null) ? b.cpIn.y  : b.y;
          for (const t of [0.25, 0.5, 0.75]) {
            const mt = 1 - t;
            const sx = mt*mt*mt*a.x + 3*mt*mt*t*cp1x + 3*mt*t*t*cp2x + t*t*t*b.x;
            const sy = mt*mt*mt*a.y + 3*mt*mt*t*cp1y + 3*mt*t*t*cp2y + t*t*t*b.y;
            const d = Math.hypot(sx - newPt.x, sy - newPt.y);
            if (d < bestDist) { bestDist = d; bestSeg = i; }
          }
        }
        const insertIdx = bestSeg + 1;
        const newPts = pts.slice();
        newPts.splice(insertIdx, 0, newPt);
        State.updateElement(elId, { points: newPts });
        _penSelectedAnchor = insertIdx;
        _syncPenAnchorExport();
        Canvas.renderAll();
        UI.showToast('Point added');
        return;
      }
      return;
    }

    if (tool !== 'pen') return;
    if (typeof SiteTruth !== 'undefined' && SiteTruth.blockFreeformTools()) return;
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    const pos = clientToSurface(e.clientX, e.clientY);
    const sx = snap(pos.x), sy = snap(pos.y);

    // Close path if clicking near first anchor
    if (isPenMode && penAbsolute.length >= 3 && _penHoverClose) {
      finishPen(true);
      return;
    }

    if (!isPenMode) {
      // First click — record start, don't create element yet (no bbox, no layer entry)
      isPenMode     = true;
      penAbsolute   = [{ x: sx, y: sy }];
      penEl         = null;
      _penDragStart = { abs: { x: sx, y: sy }, pointIndex: 0 };
    } else {
      // Second+ click — a real segment now exists, create/update element
      const newPt = { x: sx, y: sy };
      penAbsolute.push(newPt);
      _penDragStart = { abs: newPt, pointIndex: penAbsolute.length - 1 };

      if (!penEl) {
        // First segment: create the element now with 2 points
        const built = _penBuildPath(penAbsolute);
        penEl = State.addElement({
          type: 'pen', label: 'Path',
          fill: '#111827', borderWidth: 2,
          ...built,
        });
        selectElement(penEl.id);
      } else {
        const built = _penBuildPath(penAbsolute);
        State.updateElementSilent(penEl.id, { ...built });
        Canvas.renderAll();
      }
    }
  }

  /** Handle pen mouse move. */
  function _onPenMouseMove(e) {
    const tool = State.get('tool');

    // ── pencil freehand move ──
    if (tool === 'pencil' && _pencilActive && e.buttons === 1) {
      const pos = clientToSurface(e.clientX, e.clientY);
      _pencilPoints.push({ x: pos.x, y: pos.y });
      // Draw a live freehand preview using smooth Catmull-Rom curves
      if (_penPreviewLine) { _penPreviewLine.remove(); _penPreviewLine = null; }
      if (_pencilPoints.length > 1) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:99998;';
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const pts = _pencilPoints;
        let d = `M${pts[0].x},${pts[0].y}`;
        if (pts.length === 2) {
          d += ` L${pts[1].x},${pts[1].y}`;
        } else {
          // Catmull-Rom → cubic bezier conversion for smooth live preview
          const tension = 0.4;
          for (let i = 1; i < pts.length; i++) {
            const p0 = pts[Math.max(0, i - 2)];
            const p1 = pts[i - 1];
            const p2 = pts[i];
            const p3 = pts[Math.min(pts.length - 1, i + 1)];
            const cp1x = p1.x + (p2.x - p0.x) * tension;
            const cp1y = p1.y + (p2.y - p0.y) * tension;
            const cp2x = p2.x - (p3.x - p1.x) * tension;
            const cp2y = p2.y - (p3.y - p1.y) * tension;
            d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x},${p2.y}`;
          }
        }
        path.setAttribute('d', d);
        path.setAttribute('stroke', '#111827');
        path.setAttribute('stroke-width', String(Math.max(2, 1.5 / (currentZoom / 100))));
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('stroke-linejoin', 'round');
        svg.appendChild(path);
        surface.appendChild(svg);
        _penPreviewLine = svg;
      }
      return;
    }

    // pen-edit drag
    if (_penEditDrag) {
      const pos   = clientToSurface(e.clientX, e.clientY);
      const elId  = _penEditDrag.elementId;
      const el    = State.getElement(elId);
      if (!el || !el.points) return;
      const pts   = JSON.parse(JSON.stringify(el.points));
      const p     = pts[_penEditDrag.pointIndex];
      if (!p) return;
      const ax = pos.x - el.x, ay = pos.y - el.y;

      if (_penEditDrag.handleType === 'anchor') {
        const dx = ax - p.x, dy = ay - p.y;
        p.x = ax; p.y = ay;
        if (p.cpIn)  { p.cpIn.x  += dx; p.cpIn.y  += dy; }
        if (p.cpOut) { p.cpOut.x += dx; p.cpOut.y += dy; }
      } else if (_penEditDrag.handleType === 'cpOut') {
        p.cpOut = { x: ax, y: ay };
        if (!e.altKey) p.cpIn = { x: p.x + (p.x - ax), y: p.y + (p.y - ay) };
      } else if (_penEditDrag.handleType === 'cpIn') {
        p.cpIn = { x: ax, y: ay };
        if (!e.altKey) p.cpOut = { x: p.x + (p.x - ax), y: p.y + (p.y - ay) };
      }
      State.updateElementSilent(elId, { points: pts });
      Canvas.renderAll();
      return;
    }

    if (tool !== 'pen' || !isPenMode) return;

    const pos = clientToSurface(e.clientX, e.clientY);

    // Drag-to-curve: set bezier handles on current anchor while button held
    if (_penDragStart && e.buttons === 1) {
      const pidx = _penDragStart.pointIndex;
      const abs  = penAbsolute[pidx];
      const dx   = pos.x - _penDragStart.abs.x;
      const dy   = pos.y - _penDragStart.abs.y;
      abs.cpOut = { x: abs.x + dx, y: abs.y + dy };
      abs.cpIn  = { x: abs.x - dx, y: abs.y - dy };
      // Only update state if element exists (not on first point before second click)
      if (penEl) {
        const built = _penBuildPath(penAbsolute);
        State.updateElementSilent(penEl.id, { ...built });
        Canvas.renderAll();
      }
    }

    // Always update the live preview curve
    _updatePenPreview(pos.x, pos.y);
  }

  /** Handle pen mouse up. */
  function _onPenMouseUp(e) {
    const tool = State.get('tool');

    // ── pencil finish ──
    if (tool === 'pencil' && _pencilActive) {
      _pencilActive = false;
      // Remove live preview first
      if (_penPreviewLine) { _penPreviewLine.remove(); _penPreviewLine = null; }
      const pts = _pencilPoints.slice();
      _pencilPoints = [];
      _pencilEl = null;
      // Switch tool to select temporarily so renderAll (triggered by addElement) sees 'select',
      // then restore pencil so the user can keep drawing strokes.
      window.Panel && Panel.setTool('select');
      if (pts.length > 1) {
        const simplified = _rdp(pts, 2);
        const abs = _smoothPath(simplified);
        const built = _penBuildPath(abs);
        State.addElement({
          type: 'pen', label: 'Path',
          fill: '#111827', borderWidth: 2,
          ...built,
        });
        // Deselect and restore pencil tool so next mousedown draws a new stroke
        selectElement(null);
      }
      window.Panel && Panel.setTool('pencil');
      return;
    }

    if (_penEditDrag) {
      const el = State.getElement(_penEditDrag.elementId);
      if (el) State.updateElement(_penEditDrag.elementId, { points: el.points });
      _penEditDrag = null;
    }
    _penDragStart = null;
  }

  /** Compute finish pen. */
  function finishPen(close) {
    if (!isPenMode) return;
    _removePenPreview();
    isPenMode      = false;
    penPoints      = [];
    _penDragStart  = null;
    _penHoverClose = false;
    // Switch tool first — State.updateElement triggers renderAll, must see 'select'
    window.Panel && Panel.setTool('select');
    if (penEl && close && penAbsolute.length > 2) {
      State.updateElement(penEl.id, { penClosed: true });
    } else if (penEl) {
      const built = _penBuildPath(penAbsolute);
      State.updateElement(penEl.id, { ...built });
    }
    penAbsolute = [];
    penEl       = null;
  }

  // Enter pen-edit mode on selected path double-click
  /** Enter pen edit mode. */
  function enterPenEditMode(id) {
    State.set('tool', 'pen-edit');
    window.Panel && Panel.setTool('pen-edit');
    selectElement(id);
    _syncPenAnchorExport();
    renderAll();
    UI.showToast('Path edit — drag anchors · Esc to exit');
  }

  let _editingElementId = null;

  /** Start inline edit. */
  function startInlineEdit(dom, el) {
    if (_editingElementId) return;
    const inner = dom.querySelector('.el-inner');
    if (!inner) return;

    const previousZ=dom.style.zIndex;
    _editingElementId = el.id;
    // Keep the editable text above the canvas; the painter retains the shape
    // and suppresses only its text while this DOM editor is active.
    globalThis._canvasEditingId = el.id;
    dom.style.zIndex='4001';
    dom.classList.add('editing');

    // While editing: make inner visible as a styled text container.
    // The canvas keeps fills, borders and shadows; this layer draws editable text.
    if (globalThis.CanvasOverlay) {
      inner.style.cssText = '';
      inner.style.position    = 'absolute';
      inner.style.inset       = '0';
      inner.style.boxSizing   = 'border-box';
      inner.style.background  = 'transparent';
      inner.style.opacity = String((el.opacity ?? 100)/100);
      inner.style.borderRadius = (el.borderRadius || 0) + 'px';
      inner.style.padding     = (el.padding || 0) + 'px';
      inner.style.display        = 'block';
      // Ellipses need clip-path so typed text doesn't bleed outside the oval.
      if (el.type === 'ellipse') {
        inner.style.overflow    = 'hidden';
        inner.style.clipPath    = 'ellipse(50% 50% at 50% 50%)';
        inner.style.borderRadius = '50%';
      } else {
        inner.style.overflow    = 'hidden';
        inner.style.clipPath    = '';
      }
      inner.style.zIndex      = '4001'; // above canvas overlay
      _paintDirty([el.id]);
    }

    // Find existing text span or create one.
    // Important: skip [data-child-id] divs — those are component children,
    // not text spans. We only want the text span we own.
    let textSpan = inner.querySelector('div:not([data-child-id]), span, p');
    if (!textSpan) {
      textSpan = document.createElement('div');
      textSpan.style.width     = '100%';
      textSpan.style.textAlign = el.textAlign || 'center';
      inner.appendChild(textSpan);
    }

    // Apply current text styles so editing matches the final render
    textSpan.style.fontFamily            = el.fontFamily  || 'Inter, system-ui';
    textSpan.style.fontSize              = (el.fontSize   || 14) + 'px';
    textSpan.style.fontWeight            = el.fontWeight  || 400;
    textSpan.style.color                 = el.textColor   || '#111827';
    textSpan.style.lineHeight            = el.lineHeight  || 1.5;
    textSpan.style.letterSpacing         = (el.letterSpacing || 0) + 'px';
    textSpan.style.outline               = 'none';
    // ── Text Engine: no OpenType features ────────────────────────────
    textSpan.style.fontFeatureSettings   = '"kern" 0, "liga" 0, "calt" 0';
    // ── Variable font axes ────────────────────────────────────────────
    textSpan.style.fontVariationSettings = TextEngine.buildVariationSettings(el);
    // ── Layout: mirror _drawText in canvas-overlay.js exactly ──────────
    // Canvas renders text from (x+padding, y+padding) top-left.
    // textAlign is applied per-line via ctx.textAlign, not via flex centering.
    // So the edit overlay must also start top-left and use CSS text-align only.
    textSpan.style.width        = '100%';
    textSpan.style.minHeight    = '1em';
    textSpan.style.textAlign    = el.textAlign  || 'left';
    textSpan.style.wordBreak    = 'break-word';
    textSpan.style.overflowWrap = 'break-word';
    textSpan.style.whiteSpace   = el.textWrap === true ? 'pre-wrap' : 'pre-wrap';

    if(globalThis.CanvasOverlay || !textSpan.textContent)textSpan.textContent = el.text || '';
    textSpan.contentEditable = 'true';
    textSpan.focus();

    // Select all existing text
    const range = document.createRange();
    range.selectNodeContents(textSpan);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);

    // Track selection changes so TextStyles Inline Spans panel knows the offset
    /** Handle selection change. */
    function _onSelectionChange() {
      if (!window.TextStyles) return;
      const s = window.getSelection();
      if (!s || !s.rangeCount) return;
      const r = s.getRangeAt(0);
      if (!textSpan.contains(r.startContainer)) return;
      let start = 0, end = 0, counted = 0;
      /** Walk node. */
      function walk(node) {
        if (node.nodeType === 3) {
          const len = node.textContent.length;
          if (node === r.startContainer) start = counted + r.startOffset;
          if (node === r.endContainer)   end   = counted + r.endOffset;
          counted += len;
        } else { node.childNodes.forEach(walk); }
      }
      walk(textSpan);
      if (end === 0 && textSpan.textContent.length) end = textSpan.textContent.length;
      TextStyles.notifyTextSelection(el.id, start, end);
    }
    document.addEventListener('selectionchange', _onSelectionChange);

    /** Commit the supplied value. */
    function commit() {
      document.removeEventListener('selectionchange', _onSelectionChange);
      textSpan.contentEditable = 'false';
      dom.classList.remove('editing');
      const newText = textSpan.textContent;
      _editingElementId = null;
      globalThis._canvasEditingId = null;
      dom.style.zIndex=previousZ;
      // Restore inner to transparent hit-target and trigger canvas repaint
      if (globalThis.CanvasOverlay) {
        inner.style.cssText = 'position:absolute;inset:0;box-sizing:border-box;pointer-events:none;background:transparent !important;border:none !important;box-shadow:none !important;clip-path:none !important;opacity:1 !important;';
        inner.style.zIndex = '';
      }
      if(newText!==(el.text || ''))State.updateElement(el.id, { text: newText });
      else {const current=State.getElement(el.id);if(current)_renderElementNow(current);_paintDirty([el.id]);}
    }

    textSpan.addEventListener('blur', commit, { once: true });
    textSpan.addEventListener('keydown', /** Handle key. */ function onKey(e) {
      if (e.key === 'Escape') {
        textSpan.textContent = el.text || '';
        textSpan.removeEventListener('keydown', onKey);
        textSpan.blur();
      }
      // Enter without Shift = commit (Shift+Enter = newline)
      if (e.key === 'Enter' && !e.shiftKey && el.type !== 'text') {
        e.preventDefault();
        textSpan.removeEventListener('keydown', onKey);
        textSpan.blur();
      }
    });
  }

  // ── Context menu ─────────────────────────────
  const ctxMenu = document.getElementById('context-menu');

  let _ctxHtmlDelete = false;
  let _ctxHtmlImage = null;

  /** Show context menu. */
  function showContextMenu(e, id, opts) {
    opts = opts || {};
    if (e && e.preventDefault) e.preventDefault();
    if (!opts.page && !id && State.getSelectedIds) {
      const sel = State.getSelectedIds();
      if (sel.length) id = sel[0];
    }
    if (opts.page) id = null;
    contextTargetId = id || null;
    _ctxHtmlDelete = !!opts.htmlDelete;
    _ctxHtmlImage = (opts.imageSrc) ? { src: opts.imageSrc, slot: opts.imageSlot || '' } : null;
    const pageMode = !contextTargetId;
    const el = contextTargetId ? State.getElement(contextTargetId) : null;
    const pageCount = (State.getPages && State.getPages()) ? State.getPages().length : 1;
    ctxMenu.querySelectorAll('.context-item, .context-sep').forEach(/** Update show from ctxMenu.querySelectorAll. */ function (item) {
      const when = item.getAttribute('data-when') || 'element';
      let show = when === 'always' || when === (pageMode ? 'page' : 'element');
      if (when === 'image') {
        show = !!((el && (el.type === 'image' || el.type === 'video') && el.src) || (_ctxHtmlImage && _ctxHtmlImage.src));
      }
      if (item.getAttribute('data-action') === 'delete') show = !!(contextTargetId || _ctxHtmlDelete);
      if (item.getAttribute('data-action') === 'delete-page') show = pageMode && pageCount > 1;
      if (item.getAttribute('data-action') === 'select-all') {
        const layerCount = State.getLayerOrder ? State.getLayerOrder().length : 0;
        const live = typeof _isPassthroughMode === 'function' && _isPassthroughMode();
        show = live || layerCount > 1;
      }
      item.classList.toggle('hidden', !show);
    });
    const makeCompItem     = ctxMenu.querySelector('[data-action="component"]');
    const createInstItem   = document.getElementById('ctx-create-instance');
    const detachInstItem   = document.getElementById('ctx-detach-instance');
    if (el) {
      if (makeCompItem)   makeCompItem.style.display   = (!el._isMain && !el.mainId) ? '' : 'none';
      if (createInstItem) createInstItem.style.display = el._isMain ? '' : 'none';
      if (detachInstItem) detachInstItem.style.display = el.mainId  ? '' : 'none';
    }
    ctxMenu.style.maxHeight=Math.max(80,window.innerHeight-16)+'px';
    ctxMenu.style.maxWidth=Math.max(80,window.innerWidth-16)+'px';
    ctxMenu.style.overflowY='auto';ctxMenu.scrollTop=0;
    ctxMenu.classList.remove('hidden');
    const menuBox=ctxMenu.getBoundingClientRect();
    ctxMenu.style.left=Math.max(8,Math.min(e.clientX,window.innerWidth-menuBox.width-8))+'px';
    ctxMenu.style.top=Math.max(8,Math.min(e.clientY,window.innerHeight-menuBox.height-8))+'px';
  }

  /** Clear current canvas. Records undo history. */
  async function _clearCurrentCanvas() {
    if (!await MoreDialog.confirm('Clear this canvas? Everything on this page will be removed. Undo brings it back.')) return;
    if(State.getActiveGroupId?.())State.exitGroupEdit();
    if (State.pushHistory) State.pushHistory({includeProtoLinks:true});
    if (State.pauseHistory) State.pauseHistory();
    try {
      const ids = State.getLayerOrder().slice();
      State.deleteElements(ids,{force:true});
      State.set('rawPageHtml', null);
      State.set('rawPageHtmlDirty', false);
      State.set('htmlResponsive', {});
      const pg = State.getActivePage && State.getActivePage();
      if (pg) {
        pg.rawPageHtml = null;
        pg.rawPageHtmlDirty = false;
        pg.htmlResponsive = {};
        pg.elements = {};
        pg.layerOrder = [];
        if (pg.templateBundle) delete pg.templateBundle;
        if (State.get) {
          const pages = State.getPages ? State.getPages() : [];
          const idx = pages.findIndex(/** Reuse p and match p.id to pg.id. */ function (p) { return p && p.id === pg.id; });
          const bundle = (State.get('templateBundlePages') || []).map(/** Reuse b. */ function (b, i) {
            if (!b) return b;
            if ((pg.slug && b.slug === pg.slug) || i === idx) {
              return Object.assign({}, b, { html: '' });
            }
            return b;
          });
          State.set('templateBundlePages', bundle);
        }
      }
      if (State.setSelectedIds) State.setSelectedIds([]);
    } finally {
      if (State.resumeHistory) State.resumeHistory();
    }
    invalidatePassthrough();
    renderAll();
    if (typeof Pages !== 'undefined' && Pages.render) Pages.render();
    if (typeof CanvasPreview !== 'undefined' && CanvasPreview.syncNow) CanvasPreview.syncNow();
    if (typeof CanvasModeBadge !== 'undefined' && CanvasModeBadge.update) CanvasModeBadge.update();
    if (typeof UI !== 'undefined') UI.showToast('Canvas cleared');
  }

  /** Hide context menu. */
  function hideContextMenu() {
    ctxMenu.classList.add('hidden');
    contextTargetId = null;
    _ctxHtmlDelete = false;
    _ctxHtmlImage = null;
  }

  /** Compute design file id. */
  function _designFileId() {
    if (window.ApiBridge && ApiBridge.fileId) return ApiBridge.fileId;
    if (typeof API !== 'undefined' && API.cloudSave && API.cloudSave._fileId) return API.cloudSave._fileId;
    const hash = String(location.hash || '').match(/[#&]file=([a-zA-Z0-9-]+)/);
    if (hash && hash[1]) return hash[1];
    try {
      const uid = window.ApiBridge && ApiBridge.user && ApiBridge.user.id;
      if (uid) {
        const perUser = localStorage.getItem('more_cloud_file_id:' + uid);
        if (perUser) return perUser;
      }
    } catch (_) {}
    return localStorage.getItem('more_cloud_file_id') || localStorage.getItem('more_current_file') || '';
  }

  /** Attach design file. */
  function _attachDesignFile(id, name) {
    if (!id) return;
    if (window.ApiBridge && ApiBridge.attachFile) ApiBridge.attachFile(id, name);
    else if (typeof API !== 'undefined' && API.cloudSave && API.cloudSave.init) API.cloudSave.init(id);
  }

  /** Ensure design file for photo lab. Returns id from file. */
  async function _ensureDesignFileForPhotoLab() {
    const existing = _designFileId();
    if (existing) {
      if (!window.ApiBridge || !ApiBridge.fileId) _attachDesignFile(existing);
      return existing;
    }
    if (typeof API === 'undefined' || !API.files || !API.files.create) return '';
    const name = (typeof State !== 'undefined' && State.get && State.get('fileName')) || 'Untitled';
    const data = typeof API.serializeDocument === 'function' ? API.serializeDocument() : null;
    const created = await API.files.create(name, data, 'design');
    const file = created && created.file;
    if (!file || !file.id) return '';
    _attachDesignFile(file.id, file.name);
    return file.id;
  }

  /** Handle context action. */
  async function handleContextAction(action) {
    const id = contextTargetId;
    const htmlDelete = _ctxHtmlDelete;
    const htmlImage = _ctxHtmlImage;
    hideContextMenu();

    if (action === 'edit-photolab') {
      const el = id ? State.getElement(id) : null;
      const src = (el && (el.type === 'image' || el.type === 'video') && el.src) ? el.src : (htmlImage && htmlImage.src);
      if (!src || !window.PhotoLabHandoff) {
        if (typeof UI !== 'undefined') UI.showToast('This picture cannot be opened in PhotoLab');
        return;
      }
      try {
        if (el && el.type === 'image' && el.locked) throw new Error('Unlock the image before editing');
        const fileId = await _ensureDesignFileForPhotoLab();
        if (!fileId) {
          if (typeof UI !== 'undefined') UI.showToast('Could not save this design');
          return;
        }
        if (typeof API !== 'undefined' && API.cloudSave && API.cloudSave.push) {
          await API.cloudSave.push();
        }
        const isSlot = !(el && el.type === 'image') && htmlImage;
        await PhotoLabHandoff.open({
          embedded: !(el && el.type === 'video'),
          onApply: /** Handle apply. Records undo history. */ async function (result) {
            if (isSlot && htmlImage.slot && window.TemplateImages && TemplateImages.replaceSlot) {
              TemplateImages.replaceSlot(htmlImage.slot, result.src);
            } else if (isSlot) {
              const html = State.get('rawPageHtml') || '';
              if (!html.includes(src)) throw new Error('The image changed while PhotoLab was open');
              const next = html.split(src).join(result.src);
              if (State.pushHistory) State.pushHistory();
              State.set('rawPageHtml', next);
              const pg = State.getActivePage && State.getActivePage();
              if (pg) pg.rawPageHtml = next;
            } else {
              const current = State.getElement(el.id);
              if (!current || current.src !== src) throw new Error('The image changed while PhotoLab was open');
              if (current.locked) throw new Error('Unlock the image before applying edits');
              State.updateElement(el.id, { src: result.src, photolabFile: result.photoFile });
            }
            Canvas.renderAll();
            if (typeof API !== 'undefined' && API.cloudSave) await API.cloudSave.push();
            if (typeof UI !== 'undefined') UI.showToast('Photo updated');
          },
          src: src,
          fileId: (el && el.photolabFile) || '',
          name: (el && el.label) || 'Photo',
          returnTo: 'design',
          returnFile: fileId,
          returnTarget: isSlot ? (htmlImage.slot || src) : el.id,
          returnKind: isSlot ? (htmlImage.slot ? 'html-slot' : 'html-src') : 'element',
          returnHref: 'app.html#file=' + encodeURIComponent(fileId),
        });
      } catch (err) {
        if (typeof UI !== 'undefined') UI.showToast((err && err.message) || 'Could not open PhotoLab');
      }
      return;
    }
    if (action === 'clear-canvas') {
      _clearCurrentCanvas();
      return;
    }
    if (action === 'select-all') {
      selectAllElements();
      return;
    }
    if (action === 'delete-page') {
      const pages = State.getPages ? State.getPages() : [];
      const active = State.getActivePage && State.getActivePage();
      if (!active || pages.length <= 1) {
        if (typeof UI !== 'undefined') UI.showToast('Cannot delete the only page');
        return;
      }
      if (!await MoreDialog.confirm('Delete this page?')) return;
      if (typeof Pages !== 'undefined' && Pages.deletePage) Pages.deletePage(active.id);
      else if (State.deletePage) State.deletePage(active.id);
      return;
    }
    if (action === 'paste-in-place') { _pasteFromClipboard(true); return; }
    if (action === 'paste' && !id) { _pasteFromClipboard(); return; }
    if (!id) return;

    switch (action) {
      case 'delete':
        if(State.getSelectedIds().includes(id))deleteSelected();
        else {const removed=State.deleteElements([id]);UI.showToast(removed.length?'Element deleted':'Element is locked');}
        break;
      case 'duplicate': {
        const ids = State.getSelectedIds().includes(id) ? State.getSelectedIds() : [id];
        const copies = State.duplicateElements(ids);
        if (copies.length) { State.setSelectedIds(copies.map(/** Select el.id. */ el => el.id)); _syncSelectionHighlight(); renderAll(); UI.showToast('Selection duplicated'); }
      }
        break;
      case 'copy': {
        // Respect multi-selection — copy all selected elements, fall back to right-clicked one
        const copyIds = State.getSelectedIds();
        const toCopy = copyIds.length > 0 ? copyIds : [id];
        _copySelection(toCopy);
        UI.showToast(_clipboard.length > 1 ? `Copied ${_clipboard.length} elements` : 'Copied');
        break;
      }
      case 'paste':
        _pasteFromClipboard();
        break;
      case 'bring-front': {
        State.moveToFront(id);
        UI.showToast('Brought to front');
        break;
      }
      case 'send-back': {
        State.moveToBack(id);
        UI.showToast('Sent to back');
        break;
      }
      case 'bring-forward': {
        const order = State.getLayerOrder();
        const idx   = order.indexOf(id);
        if (idx < order.length - 1) State.reorderLayer(id, 'up');
        UI.showToast('Brought forward');
        break;
      }
      case 'send-backward': {
        const order = State.getLayerOrder();
        const idx   = order.indexOf(id);
        if (idx > 0) State.reorderLayer(id, 'down');
        UI.showToast('Sent backward');
        break;
      }
      case 'flip-h': {
        const el = State.getElement(id);
        if (el) State.updateElement(id, { flipH: !el.flipH });
        UI.showToast('Flipped horizontal');
        break;
      }
      case 'flip-v': {
        const el = State.getElement(id);
        if (el) State.updateElement(id, { flipV: !el.flipV });
        UI.showToast('Flipped vertical');
        break;
      }
      case 'component':
        if (window.Components) {
          Components.makeComponent(id);
          Components.renderComponentsSidebar();
          Components.renderComponentPanel(State.getElement(id));
        } else {
          State.makeComponent(id);
          renderAll();
        }
        UI.showToast('Main component created');
        break;
      case 'create-instance': {
        const inst = window.Components
          ? Components.createInstance(id)
          : State.createInstance(id);
        if (inst) {
          renderAll();
          selectElement(inst.id);
          if (window.Components) Components.renderComponentsSidebar();
          UI.showToast('Instance created');
        }
        break;
      }
      case 'detach-instance':
        if (window.Components) Components.detachInstance(id);
        else { State.detachInstance(id); renderAll(); }
        UI.showToast('Instance detached');
        break;
      case 'group': {
        const selIds = State.getSelectedIds();
        const toGroup = selIds.length >= 2 ? selIds : [id];
        if (toGroup.length < 2) { UI.showToast('Select 2+ elements to group'); break; }
        const grp = State.groupElements(toGroup);
        if (grp) { renderAll(); UI.showToast(`Grouped ${toGroup.length} elements`); }
        break;
      }
      case 'ungroup': {
        const el = State.getElement(id);
        if (!el || el.type !== 'group') { UI.showToast('Select a group to ungroup'); break; }
        const restored = State.ungroupElements(id);
        if (restored.length) { renderAll(); _syncSelectionHighlight(); UI.showToast(`Ungrouped into ${restored.length} elements`); }
        break;
      }
      case 'bool-union':
        if (window.BooleanOps) BooleanOps.union();
        break;
      case 'bool-subtract':
        if (window.BooleanOps) BooleanOps.subtract();
        break;
      case 'bool-intersect':
        if (window.BooleanOps) BooleanOps.intersect();
        break;
      case 'bool-exclude':
        if (window.BooleanOps) BooleanOps.exclude();
        break;
      default: break;
    }
  }

  let _clipboard = [];
  let _pasteCount = 0;
  let _clipboardLinks = [];

  /** Copy selection. */
  function _copySelection(ids) {
    _clipboard = ids.map(/** Read element. */ id => State.getElement(id)).filter(Boolean).map(/** Parse the supplied value. */ el => JSON.parse(JSON.stringify(el)));
    const copied = new Set();
    /** Visit el. */
    function visit(el) { copied.add(el.id); (el.children || []).forEach(visit);for(const variant of Object.values(el.responsive||{}))(variant.children||[]).forEach(visit); }
    _clipboard.forEach(visit);
    _clipboardLinks = State.getProtoLinks().filter(/** Check membership in copied. */ link => copied.has(link.sourceId));
    _pasteCount = 0;
    try { navigator.clipboard?.writeText(JSON.stringify({ _moreClip: true, items: _clipboard, links: _clipboardLinks }))?.catch(/** Ignore this rejected optional operation. */ () => {}); } catch (_) {}
  }

  /** Compute paste from clipboard. */
  function _pasteFromClipboard(inPlace = false) {
    if (!_clipboard || !_clipboard.length) return;
    const copies = State.insertCopies(_clipboard, { offset: inPlace ? 0 : 20 * (++_pasteCount), links: _clipboardLinks });
    if (!copies.length) return;
    State.setSelectedIds(copies.map(/** Select el.id. */ el => el.id));
    _syncSelectionHighlight(); renderAll();
  }

  // ── Marquee (drag-box) select ──────────────────
  /** Start marquee. */
  function _startMarquee(e) {
    if (State.get('tool') !== 'select') return;
    if (e.button !== 0) return;
    isMarquee = true;
    const pos = clientToSurface(e.clientX, e.clientY);
    marqueeStart = { x: pos.x, y: pos.y };

    marqueeEl = document.createElement('div');
    marqueeEl.style.cssText = `
      position: absolute;
      border: 1.5px solid #1A56DB;
      background: rgba(26,86,219,0.06);
      pointer-events: none;
      z-index: 99999;
      left: ${pos.x}px; top: ${pos.y}px;
      width: 0; height: 0;
    `;
    surface.appendChild(marqueeEl);
  }

  /** Update marquee. */
  function _updateMarquee(e) {
    if (!isMarquee || !marqueeEl) return;
    const pos = clientToSurface(e.clientX, e.clientY);
    const x = Math.min(marqueeStart.x, pos.x);
    const y = Math.min(marqueeStart.y, pos.y);
    const w = Math.abs(pos.x - marqueeStart.x);
    const h = Math.abs(pos.y - marqueeStart.y);
    marqueeEl.style.left   = x + 'px';
    marqueeEl.style.top    = y + 'px';
    marqueeEl.style.width  = w + 'px';
    marqueeEl.style.height = h + 'px';
  }

  /** Compute finish marquee. */
  function _finishMarquee(e) {
    if (!isMarquee) return;
    isMarquee = false;
    if (marqueeEl) { marqueeEl.remove(); marqueeEl = null; }

    const pos = clientToSurface(e.clientX, e.clientY);
    const rx1 = Math.min(marqueeStart.x, pos.x);
    const ry1 = Math.min(marqueeStart.y, pos.y);
    const rx2 = Math.max(marqueeStart.x, pos.x);
    const ry2 = Math.max(marqueeStart.y, pos.y);

    // Only activate if the box is meaningful
    if (rx2 - rx1 < 4 && ry2 - ry1 < 4) return;

    // Find all elements whose bounding box intersects the marquee rect
    const elements   = State.peekElements();
    const layerOrder = State.getLayerOrder();
    const activeGroup = State.getActiveGroupId();
    const hit = layerOrder.filter(/** Complete layerOrder.filter. */ id => {
      const el = elements[id];
      if (!el) return false;
      // During group edit: only select promoted children of the active group
      if (activeGroup) {
        if (!el._groupChild || el._groupId !== activeGroup) return false;
      } else {
        // Normal mode: skip hidden group wrappers and promoted children
        if (el._groupChild) return false;
        if (el._editing) return false;
      }
      return el.x < rx2 && el.x + el.width > rx1 &&
             el.y < ry2 && el.y + el.height > ry1;
    });

    if (hit.length > 0) {
      State.setSelectedIds(hit);
      _syncSelectionHighlight();
    }
  }

  // ── Image file picker ─────────────────────────
  const _imageReplaceRequests = new Map();
  /** Prompt for image file. */
  function _promptImageFile(elementId) {
    const original=State.getElement(elementId);if(!original||original.locked)return;
    const pageId=State.get('activePageId'),request={};_imageReplaceRequests.set(elementId,request);
    const canApply=/** Check whether apply. Returns valid. */ ()=>{const current=_imageReplaceRequests.get(elementId)===request;const valid=current&&State.get('activePageId')===pageId&&State.getElement(elementId)===original&&!original.locked;if(current&&!valid)_imageReplaceRequests.delete(elementId);return valid;};
    const input    = document.createElement('input');
    input.type     = 'file';
    input.accept   = 'image/*';
    input.style.cssText = 'position:absolute;left:-9999px;opacity:0;';
    document.body.appendChild(input);

    input.addEventListener('change', /** Handle change for input; run document.body.removeChild and _imageReplaceRequests.delete. */ function () {
      const file = this.files[0];
      if (!file) { document.body.removeChild(input);if(_imageReplaceRequests.get(elementId)===request)_imageReplaceRequests.delete(elementId);return; }
      document.body.removeChild(input);

      const applySrc = /** Apply src. */ function (src, label, note) {
        if(!canApply())return;
        const props = { src: src, label: label };
        // Fit frame to optimized pixel size when we know it
        State.updateElement(elementId, props);
        _imageReplaceRequests.delete(elementId);
        UI.showToast(note || 'Image loaded');
      };

      if (typeof ImageOptimize !== 'undefined' && ImageOptimize.optimizeImageFile) {
        ImageOptimize.optimizeImageFile(file).then(/** Continue the prompt image file workflow after completion. */ function (opt) {
          if(!canApply())return;
          const el = State.getElement(elementId);
          const props = {
            src: opt.dataUrl,
            label: file.name.replace(/\.[^.]+$/, ''),
          };
          if (opt.width && opt.height && el) {
            // Keep existing box unless it's still the default placeholder size
            if (!el.src && (!el.width || el.width === 200 || el.width === 320)) {
              const maxW = 640;
              const scale = Math.min(1, maxW / opt.width);
              props.width = Math.round(opt.width * scale);
              props.height = Math.round(opt.height * scale);
            }
          }
          State.updateElement(elementId, props);
          _imageReplaceRequests.delete(elementId);
          const savings = ImageOptimize.formatSavings(opt);
          UI.showToast(savings ? ('Image optimized (' + savings + ')') : 'Image loaded');
        }).catch(/** Handle a rejected prompt image file operation; run FileReader and reader.readAsDataURL. */ function () {
          const reader = new FileReader();
          reader.onload = /** Compute reader.onload. */ function (e) {
            applySrc(e.target.result, file.name.replace(/\.[^.]+$/, ''));
          };
          reader.readAsDataURL(file);
        });
        return;
      }

      const reader = new FileReader();
      reader.onload = /** Compute reader.onload. */ function (e) {
        applySrc(e.target.result, file.name.replace(/\.[^.]+$/, ''));
      };
      reader.readAsDataURL(file);
    });

    input.addEventListener('cancel', /** Handle cancel for input; run document.body.removeChild and _imageReplaceRequests.delete. */ () => {
      if (input.parentNode) document.body.removeChild(input);
      if(_imageReplaceRequests.get(elementId)===request)_imageReplaceRequests.delete(elementId);
    });
    input.click();
  }

  /** Prompt for lottie file. */
  function _promptLottieFile(elementId) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.style.cssText = 'position:absolute;left:-9999px;opacity:0;';
    document.body.appendChild(input);

    input.addEventListener('change', /** Handle change for input; run document.body.removeChild and FileReader. */ function () {
      const file = this.files[0];
      if (!file) { document.body.removeChild(input); return; }
      const reader = new FileReader();
      reader.onload = /** Compute reader.onload. */ function (e) {
        try {
          JSON.parse(e.target.result);
          State.updateElement(elementId, {
            lottieSrc: e.target.result,
            label: file.name.replace(/\.[^.]+$/, ''),
          });
          UI.showToast('Lottie loaded');
        } catch (_) {
          UI.showToast('Invalid Lottie JSON', true);
        }
      };
      reader.readAsText(file);
      document.body.removeChild(input);
    });

    input.addEventListener('cancel', /** Handle cancel for input; run document.body.removeChild. */ () => document.body.removeChild(input));
    input.click();
  }

  // ── Delete selected ───────────────────────────
  /** Delete selected. */
  function deleteSelected() {
    const ids = State.getSelectedIds();
    if (ids.length === 0) return;
    const toDelete = ids.filter(/** Reuse el and exclude el.locked. */ id => {
      const el = State.getElement(id);
      return el && !el.locked;
    });
    if (toDelete.length === 0) { UI.showToast('Element is locked'); return; }
    State.deleteElements(toDelete);
    UI.showToast(toDelete.length > 1 ? `${toDelete.length} elements deleted` : 'Element deleted');
  }

  // ── Alignment ─────────────────────────────────
  // Aligns or distributes the currently selected elements.
  // With 1 element selected: aligns relative to the canvas frame.
  // With 2+ elements selected: aligns relative to the group bounding box.

  /** Compute visual bounds. Returns an object containing x1, y1, x2, y2, w, h. */
  function _visualBounds(el) {
    const {aw,ah}=_rotatedAabbSize(el.width,el.height,el.rotation);
    const cx=el.x+el.width/2,cy=el.y+el.height/2;
    return {x1:cx-aw/2,y1:cy-ah/2,x2:cx+aw/2,y2:cy+ah/2,w:aw,h:ah};
  }
  /** Read bounds. Returns an object containing x1, y1, x2, y2, w, h. */
  function _getBounds(ids) {
    const boxes=ids.map(/** Read current-device geometry for selected layers. */ id=>_layoutEl(State.getElement(id))).filter(Boolean).map(_visualBounds);
    if(!boxes.length)return null;
    const x1=Math.min(...boxes.map(/** Select b.x1. */ b=>b.x1)),y1=Math.min(...boxes.map(/** Select b.y1. */ b=>b.y1));
    const x2=Math.max(...boxes.map(/** Select b.x2. */ b=>b.x2)),y2=Math.max(...boxes.map(/** Select b.y2. */ b=>b.y2));
    return {x1,y1,x2,y2,w:x2-x1,h:y2-y1};
  }
  /** Commit precision edit. Marks the document as changed. */
  function _commitPrecisionEdit() {
    State.notifyElements(); State.markDirty(); renderAll();
  }

  /** Fit a plain text layer's wrapped height using the same metrics as canvas rendering.
   * Font loading is awaited; changes of document, selection or device cancel the pending action.
   */
  async function fitTextHeight(id){
    const original=State.getElement(id),bp=typeof CanvasFeatures!=='undefined'?CanvasFeatures.getActiveBreakpointId():'desktop',page=State.get('activePageId');
    if(!original||original.type!=='text'||original.locked||original._groupChild||original.textSpans?.length||!_layoutEl(original).text?.trim()||typeof TextLayoutEngine==='undefined')return false;
    await TextLayoutEngine.ensureFontsReady();await TextLayoutEngine.ensureFontFamilyLoaded(original.fontFamily||'Arial');
    if(State.getElement(id)!==original||State.get('activePageId')!==page||State.get('selectedElementId')!==id||(typeof CanvasFeatures!=='undefined'&&CanvasFeatures.getActiveBreakpointId()!==bp))return false;
    const el=_layoutEl(original);if(el.locked||el._groupChild||el.textSpans?.length||!el.text?.trim())return false;
    const width=Number(el.width),fontSize=Number(el.fontSize)||14,pad=Math.max(0,Number(el.padding)||0);
    if(!Number.isFinite(width)||width<=pad*2)return false;
    const layout=TextLayoutEngine.calculateLayout(el.text,{x:0,y:0,width,height:Number(el.height)||0},{fontFamily:el.fontFamily||'Arial',fontSize,fontWeight:el.fontWeight||400,fontStyle:el.italic?'italic':'normal',lineHeight:Number(el.lineHeight)||1.5,letterSpacing:Number(el.letterSpacing)||0,textWrap:true,maxWidth:width-pad*2,padding:{top:pad,right:pad,bottom:pad,left:pad}});
    // Browser wrapping can differ slightly from the canvas word metrics; keep enough room for both.
    const ruler=document.createElement('div');ruler.dataset.moreTextMeasure='';
    ruler.style.cssText='position:fixed;left:-100000px;top:0;visibility:hidden;pointer-events:none;box-sizing:border-box;display:block;height:auto;min-height:0;max-height:none;margin:0;border:0;white-space:pre-wrap;overflow-wrap:anywhere;word-break:normal;';
    Object.assign(ruler.style,{width:width+'px',fontFamily:el.fontFamily||'Arial',fontSize:fontSize+'px',fontWeight:String(el.fontWeight||400),fontStyle:el.italic?'italic':'normal',lineHeight:String(el.lineHeight||1.5),letterSpacing:(Number(el.letterSpacing)||0)+'px',padding:pad+'px',textTransform:el.textTransform||'none'});ruler.textContent=el.text;
    let browserHeight=0;try{document.body.appendChild(ruler);browserHeight=ruler.getBoundingClientRect().height;}finally{ruler.remove();}
    const height=Math.max(1,Math.ceil(layout.totalHeight+pad*2),Math.ceil(browserHeight));if(!Number.isFinite(height)||height>100000)return false;
    if(el.textWrap===true&&el.height===height)return false;
    State.pushHistory();State.updateElementSilent(id,{height,textWrap:true});_commitPrecisionEdit();return true;
  }

  /** Scale selection. Records undo history. */
  function scaleSelection(percent, scaleAppearance = true) {
    const factor = Number(percent) / 100;
    if (!Number.isFinite(factor) || factor < 0.01 || factor > 10 || factor === 1) return false;
    const ids = State.getSelectedIds().filter(/** Reuse el and exclude el.locked and exclude el. group child. */ id => { const el = State.getElement(id); return el && !el.locked && !el._groupChild; });
    if (ids.length < 2) return false;
    const resolved = ids.map(/** Read element. */ id => State.getElement(id));
    /** Check whether instance. */
    function hasInstance(el) { return !!el.mainId || (el.children || []).some(hasInstance); }
    if (resolved.some(hasInstance)) {
      if (typeof UI !== 'undefined') UI.showToast('Detach component instances before scaling their contents.');
      return false;
    }
    const boxes = resolved.map(_visualBounds), left = Math.min(...boxes.map(/** Select box.x1. */ box => box.x1)), top = Math.min(...boxes.map(/** Select box.y1. */ box => box.y1));
    const dimensions = ['x','y','width','height'];
    const appearance = ['fontSize','letterSpacing','borderWidth','borderRadius','cornerRadius','strokeWidth','padding','paddingX','paddingY'];
    /** Compute scaled. Returns copy. */
    function scaled(el, root) {
      const copy = JSON.parse(JSON.stringify(el));
      dimensions.forEach(/** Update copy.key from dimensions. */ key => { if (typeof copy[key] === 'number') copy[key] = root && (key === 'x' || key === 'y') ? (key === 'x' ? left : top) + (copy[key] - (key === 'x' ? left : top)) * factor : copy[key] * factor; });
      if (scaleAppearance) appearance.forEach(/** Update copy.key from appearance. */ key => { if (typeof copy[key] === 'number') copy[key] *= factor; });
      if (copy.autoLayout) ['gap','rowGap','columnGap','padding','paddingTop','paddingRight','paddingBottom','paddingLeft'].forEach(/** Update copy.autoLayout.key from the current entry. */ key => { if (typeof copy.autoLayout[key] === 'number') copy.autoLayout[key] *= factor; });
      if (copy.autoLayout && copy.autoLayout.padding && typeof copy.autoLayout.padding === 'object') {
        Object.keys(copy.autoLayout.padding).forEach(/** Update copy.autoLayout.padding.key from Object.keys. */ key => { if (typeof copy.autoLayout.padding[key] === 'number') copy.autoLayout.padding[key] *= factor; });
      }
      if (copy.points) copy.points = copy.points.map(/** Reuse result. */ point => {
        const result = Object.assign({}, point);
        ['x','y'].forEach(/** Update result.key from the current entry. */ key => { if (typeof result[key] === 'number') result[key] *= factor; });
        ['cpIn','cpOut'].forEach(/** Update result.key from the current entry. */ key => { if (result[key]) result[key] = { x: result[key].x * factor, y: result[key].y * factor }; });
        return result;
      });
      if (copy.children) copy.children = copy.children.map(/** Compute scaled. */ child => scaled(child, false));
      return copy;
    }
    const updates = resolved.map(/** Compute scaled. */ el => scaled(el, true));
    if (updates.some(/** Exclude number.is finite or exclude number.is finite or check el.width against 100000 or check el.height against 100000. */ el => !Number.isFinite(el.width) || !Number.isFinite(el.height) || el.width > 100000 || el.height > 100000)) return false;
    State.pushHistory();
    updates.forEach(/** Apply State.updateElementSilent to this entry. */ el => State.updateElementSilent(el.id, el));
    _commitPrecisionEdit();
    return true;
  }

  /** Translate editable selected layers by one shared device-space delta, preserving visual spacing.
   * Boundary-limited and locked-only requests are no-ops; rapid keyboard repeats can share one undo entry.
   */
  function nudgeSelection(dx,dy,coalesce=false){
    dx=Number(dx);dy=Number(dy);if(!Number.isFinite(dx)||!Number.isFinite(dy)||(!dx&&!dy)||_isPassthroughMode())return false;
    const activeGroup=State.getActiveGroupId?.();if(activeGroup&&State.getElement(activeGroup)?.locked)return false;
    const items=State.getSelectedIds().map(/** Pair raw mutation targets with effective device coordinates. */ id=>({id,raw:State.getElement(id),el:_layoutEl(State.getElement(id))})).filter(/** Skip locked and malformed geometry rather than corrupting positions. */ item=>item.raw&&!item.raw.locked&&[item.el.x,item.el.y,item.el.width,item.el.height].every(Number.isFinite));
    if(!items.length)return false;
    const boxes=items.map(/** Use rotated visible bounds for common boundary constraints. */ item=>_visualBounds(item.el));
    const left=Math.min(...boxes.map(/** Find the selection's leading edge. */ box=>box.x1)),right=Math.max(...boxes.map(/** Find the selection's trailing edge. */ box=>box.x2)),top=Math.min(...boxes.map(/** Find the topmost visual edge. */ box=>box.y1));
    const requested=dx+','+dy,fw=State.get('frameWidth')||1440;
    dx=Math.max(Math.min(0,-left),Math.min(dx,Math.max(0,fw-right)));dy=Math.max(Math.min(0,-top),dy);
    if(Math.abs(dx)<.001&&Math.abs(dy)<.001)return false;
    const key='nudge:'+State.get('activePageId')+':'+State.get('activeBreakpointId')+':'+items.map(/** Keep selection order from splitting an otherwise identical repeat burst. */ item=>item.id).sort().join(',')+':'+requested;
    State.pushHistory(coalesce?{coalesceKey:key}:undefined);
    items.forEach(/** Apply only moved axes and keep promoted child updates on their existing editing path. */ item=>{
      const patch={};if(Math.abs(dx)>=.001)patch.x=item.el.x+dx;if(Math.abs(dy)>=.001)patch.y=item.el.y+dy;
      if(item.raw._groupChild)State.updateGroupChildSilent(item.id,patch);else State.updateElementSilent(item.id,patch);
    });_commitPrecisionEdit();return true;
  }

  /** Align current-device visible bounds against the selection or artboard as one undoable edit. */
  function align(direction,reference='auto') {
    if(!['left','center-h','right','top','center-v','bottom'].includes(direction)||!['auto','selection','artboard'].includes(reference))return false;
    const ids=State.getSelectedIds().filter(/** Protect locked layers and promoted nested children. */ id=>{const el=State.getElement(id);return el&&!el.locked&&!el._groupChild;});
    if(!ids.length)return false;
    const fw=State.get('frameWidth')||1440,fh=State.get('frameHeight')||900;
    const useFrame=reference==='artboard'||(reference==='auto'&&ids.length===1);
    const box=useFrame?{x1:0,y1:0,x2:fw,y2:fh,w:fw,h:fh}:_getBounds(ids);if(!box)return false;
    const horizontal=['left','center-h','right'].includes(direction),axis=horizontal?'x':'y',updates=[];
    ids.forEach(/** Compute only the changed axis from effective device size and rotation. */ id=>{
      const el=_layoutEl(State.getElement(id)),{aw,ah}=_rotatedAabbSize(el.width,el.height,el.rotation);
      let center=horizontal?el.x+el.width/2:el.y+el.height/2;
      switch(direction){
        case 'left':center=box.x1+aw/2;break;
        case 'center-h':center=box.x1+box.w/2;break;
        case 'right':center=box.x2-aw/2;break;
        case 'top':center=box.y1+ah/2;break;
        case 'center-v':center=box.y1+box.h/2;break;
        case 'bottom':center=box.y2-ah/2;break;
      }
      const value=Math.round(center-(horizontal?el.width:el.height)/2);
      if(Number.isFinite(value)&&Math.abs(value-el[axis])>.001)updates.push({id,value});
    });
    if(!updates.length)return false;
    State.pushHistory();updates.forEach(/** Commit only the chosen position axis, preserving independent device overrides. */ ({id,value})=>State.updateElementSilent(id,{[axis]:value}));
    _commitPrecisionEdit();UI.showToast('Aligned');return true;
  }

  /** Distribute current-device rotated visual gaps while preserving locked layers and unrelated axes. */
  function distribute(axis) {
    if(!['h','v'].includes(axis))return false;
    const ids=State.getSelectedIds().filter(/** Keep precision commands restricted to editable top-level layers. */ id=>{const el=State.getElement(id);return el&&!el.locked&&!el._groupChild;});
    if(ids.length<3){UI.showToast('Select 3+ elements to distribute');return false;}
    const horizontal=axis==='h',begin=horizontal?'x1':'y1',end=horizontal?'x2':'y2',size=horizontal?'w':'h',positionKey=horizontal?'x':'y';
    const items=ids.map(/** Read effective device geometry before sorting visual edges. */ id=>{const el=_layoutEl(State.getElement(id));return {id,el,box:_visualBounds(el)};}).sort(/** Order layers along the distribution axis. */ (a,b)=>a.box[begin]-b.box[begin]);
    const first=Math.min(...items.map(/** Find the leading visual edge. */ item=>item.box[begin])),last=Math.max(...items.map(/** Find the trailing visual edge. */ item=>item.box[end]));
    const gap=(last-first-items.reduce(/** Sum visual layer sizes rather than desktop box widths. */ (sum,item)=>sum+item.box[size],0))/(items.length-1);
    let cursor=first;const updates=[];
    items.forEach(/** Keep endpoint extent and equalize intermediate gaps using current-device sizes. */ item=>{
      const value=Math.round(cursor+item.box[size]/2-(horizontal?item.el.width:item.el.height)/2);cursor+=item.box[size]+gap;
      if(Number.isFinite(value)&&Math.abs(value-item.el[positionKey])>.001)updates.push({id:item.id,value});
    });
    if(!updates.length)return false;
    State.pushHistory();updates.forEach(/** Apply only actual moves as one history entry. */ ({id,value})=>State.updateElementSilent(id,{[positionKey]:value}));
    _commitPrecisionEdit();UI.showToast('Distributed');return true;
  }

  // ── Grid ──────────────────────────────────────
  /** Apply grid visual. */
  function _applyGridVisual(show) {
    if (frame) frame.classList.toggle('show-grid', show);
    if (surface) surface.classList.toggle('show-artboard-grid', show);
    if (canvasWorkspace) canvasWorkspace.classList.toggle('grid-on', show);
  }

  /** Toggle grid. */
  function toggleGrid() {
    _initModules();
    if (!State) return;
    const show = !State.get('showGrid');
    State.set('showGrid', show);
    _applyGridVisual(show);
    const btn = document.getElementById('btn-grid');
    const tbGrid = document.getElementById('tb-grid');
    if (btn) btn.classList.toggle('active', show);
    if (tbGrid) {
      tbGrid.classList.toggle('active', show);
      tbGrid.setAttribute('aria-pressed', show ? 'true' : 'false');
    }
  }

  // ── Rulers ───────────────────────────────────
  const RULER_INNER = { h: 'ruler-h-inner', v: 'ruler-v-inner' };

  /** Draw ruler. */
  function _drawRuler(el, orientation) {
    if (!el) return;
    const innerId = orientation === 'h' ? RULER_INNER.h : RULER_INNER.v;
    let inner = document.getElementById(innerId);
    if (!inner) {
      inner = document.createElement('div');
      inner.className = 'ruler-inner';
      inner.id = innerId;
      el.appendChild(inner);
    }
    inner.innerHTML = '';
    const isH = orientation === 'h';
    const length = isH ? (State.get('frameWidth') || 1440) : (State.get('frameHeight') || 900);
    const fragment = document.createDocumentFragment();
    for (let px = 0; px <= length; px += 10) {
      const major = px % 100 === 0;
      const minor = px % 50 === 0;
      const tick = document.createElement('div');
      tick.className = 'ruler-tick' + (major ? ' major' : minor ? ' minor' : '');
      if (isH) tick.style.left = px + 'px';
      else tick.style.top = px + 'px';
      if (major) {
        const lbl = document.createElement('span');
        lbl.className = 'ruler-label';
        lbl.textContent = px;
        tick.appendChild(lbl);
      }
      fragment.appendChild(tick);
    }
    inner.appendChild(fragment);
  }

  /** Synchronize rulers. */
  function _syncRulers() {
    if (!State.get('showRulers') || !viewport) return;
    const shell = zoomShell || document.getElementById('canvas-zoom-shell');
    const rh = document.getElementById('ruler-h');
    const rv = document.getElementById('ruler-v');
    const hInner = document.getElementById(RULER_INNER.h);
    const vInner = document.getElementById(RULER_INNER.v);
    if (!shell || !rh || !rv || !hInner || !vInner) return;
    const scale = currentZoom / 100;
    const rulerHRect = rh.getBoundingClientRect();
    const rulerVRect = rv.getBoundingClientRect();
    const shellRect = shell.getBoundingClientRect();
    hInner.style.transform = 'translateX(' + (shellRect.left - rulerHRect.left) + 'px) scaleX(' + scale + ')';
    vInner.style.transform = 'translateY(' + (shellRect.top - rulerVRect.top) + 'px) scaleY(' + scale + ')';
  }

  /** Set rulers. */
  function setRulers(show) {
    _initModules();
    if (!State) return;
    const on = !!show;
    if (State.get('showRulers') !== on) State.set('showRulers', on);
    if (canvasWorkspace) canvasWorkspace.classList.toggle('rulers-on', on);
    const rh = document.getElementById('ruler-h');
    const rv = document.getElementById('ruler-v');
    if (on && rh && rv) {
      _drawRuler(rh, 'h');
      _drawRuler(rv, 'v');
      if (viewport) _syncRulers();
    }
    const btn = document.getElementById('btn-rulers');
    const stbRulers = document.getElementById('stb-rulers');
    if (btn) btn.classList.toggle('active', on);
    if (stbRulers) stbRulers.classList.toggle('active', on);
  }

  /** Toggle rulers. */
  function toggleRulers() {
    _initModules();
    if (!State) return;
    setRulers(!State.get('showRulers'));
  }

  /** Update empty state. */
  function _updateEmptyState() {
    const empty = document.getElementById('canvas-empty');
    if (!empty) return;
    const raw = State.get && State.get('rawPageHtml');
    const hasHtml = !!(raw && String(raw).replace(/<[^>]+>/g, '').replace(/\s+/g, '').length > 0);
    const hasElements = State.getLayerOrder().length > 0;
    const hasContent = hasElements || hasHtml;
    empty.classList.toggle('hidden', hasContent);
    empty.hidden = hasContent;
    if (!hasContent && typeof window.resetDocumentTitleIfEmpty === 'function') {
      window.resetDocumentTitleIfEmpty();
    }
  }

  // ── Snapping ──────────────────────────────────
  /** Toggle snap. */
  function toggleSnap() {
    const enabled = !State.get('snapEnabled');
    State.set('snapEnabled', enabled);
    const btn = document.getElementById('btn-snap');
    if (btn) btn.setAttribute('aria-pressed', String(enabled));
    UI.showToast('Snapping ' + (enabled ? 'on' : 'off'));
  }

  // ── Frame preset ──────────────────────────────
  /** Synchronize frame preset selects. */
  function _syncFramePresetSelects(value) {
    ['frame-preset', 'stb-frame-preset'].forEach(/** Update opt.value, opt.textContent, sel.value from the current entry. */ function (id) {
      const sel = document.getElementById(id);
      if (!sel || value == null) return;
      if (value && !Array.from(sel.options).some(/** Match o.value to value. */ function (o) { return o.value === value; })) {
        const opt = document.createElement('option');
        opt.value = value;
        opt.textContent = 'Custom — ' + String(value).replace('x', '×');
        const customOpt = sel.querySelector('option[value="custom"]');
        if (customOpt) sel.insertBefore(opt, customOpt);
        else sel.appendChild(opt);
      }
      sel.value = value;
    });
  }

  /** Prompt for custom frame size. */
  async function _promptCustomFrameSize() {
    const curW = State.get('frameWidth') || 1440;
    const curH = State.get('frameHeight') || 900;
    const prev = State.get('framePreset') || (curW + 'x' + curH);
    const raw = await MoreDialog.prompt('Custom canvas size (width × height)', curW + 'x' + curH);
    if (raw == null) {
      _syncFramePresetSelects(prev);
      return null;
    }
    const m = String(raw).trim().match(/^(\d+)\s*[x×,\s]\s*(\d+)$/i);
    if (!m) {
      if (typeof UI !== 'undefined' && UI.showToast) {
        UI.showToast('Use a size like 1200x800', true);
      }
      _syncFramePresetSelects(prev);
      return null;
    }
    const w = Math.max(320, Math.min(10000, parseInt(m[1], 10)));
    const h = Math.max(240, Math.min(20000, parseInt(m[2], 10)));
    return w + 'x' + h;
  }

  /** Apply frame preset. */
  async function applyFramePreset(preset) {
    if (preset === 'custom') {
      preset = await _promptCustomFrameSize();
      if (!preset) return;
    }
    const parts = String(preset).split(/[x×]/i);
    const w = parseInt(parts[0], 10);
    const h = parseInt(parts[1], 10);
    if (!w || !h) return;
    const oldW = State.get('frameWidth')  || 1440;
    const oldH = State.get('frameHeight') || 900;
    if (frame) {
      frame.dataset.width  = w;
      frame.dataset.height = h;
    }
    State.set('framePreset', preset);
    State.set('frameWidth',  w);
    State.set('frameHeight', h);
    _syncFramePresetSelects(preset);

    // Keep the active breakpoint entry in sync when editing a named BP size.
    if (typeof State.get === 'function') {
      const bpId = State.get('activeBreakpointId') || 'desktop';
      const bps = (State.get('breakpoints') || []).slice();
      const idx = bps.findIndex(/** Reuse b and match b.id to bp id. */ function (b) { return b && b.id === bpId; });
      if (idx >= 0) {
        bps[idx] = Object.assign({}, bps[idx], { width: w, height: h });
        State.set('breakpoints', bps);
      }
      const chip = document.querySelector('#breakpoint-bar .bp-chip[data-bp="' + bpId + '"]');
      if (chip) {
        chip.title = w + '×' + h;
        const sizeEl = chip.querySelector('.bp-size');
        if (sizeEl) sizeEl.textContent = String(w);
      }
    }
    if (typeof CanvasFeatures !== 'undefined' && CanvasFeatures.updateCanvasBreakpointBadge) {
      CanvasFeatures.updateCanvasBreakpointBadge();
    }

    // Apply constraints — move/resize elements according to their constraint settings
    State.applyConstraints(oldW, oldH, w, h);
    renderAll();
    // Re-apply zoom to resize the frame container for the new canvas dimensions
    setZoom(currentZoom);
    if (State.get('showRulers')) {
      _drawRuler(document.getElementById('ruler-h'), 'h');
      _drawRuler(document.getElementById('ruler-v'), 'v');
      _syncRulers();
    }
    UI.showToast(`Canvas: ${w}×${h}`);
  }

  // ── Mouse move ───────────────────────────────
  /** Handle mouse move. */
  function onMouseMove(e) {
    if (dragScrollFrame) cancelAnimationFrame(dragScrollFrame);
    dragScrollFrame = 0;
    // Drag to move
    if (isDragging && dragEl && dragElId) {
      if(dragComposite){
        if(Math.hypot(e.clientX-dragStartX,e.clientY-dragStartY)<4)return;
        const target=dragComposite,startX=dragStartX,startY=dragStartY;
        dragComposite=null;_directComponentRoot=null;_lastDirectPick=null;
        if(dragEl){dragEl.style.cursor='';dragEl.style.willChange='auto';}
        State.exitGroupEdit();
        let selected=State.getElement(target.rootId);
        if(target.targetId!==target.rootId){
          if(!State.enterFrameEdit(target.rootId)){isDragging=false;return;}
          if(target.parentId!==target.rootId&&!State.enterFrameEdit(target.parentId)){isDragging=false;return;}
          selected=Object.values(State.peekElements()).find(n=>n._groupChild&&n._origChildId===target.targetId);
        }
        if(!selected||selected.locked){isDragging=false;return;}
        selectElement(selected.id);renderAll();
        const dom=_renderElementNow(selected);
        startDrag({button:0,clientX:startX,clientY:startY,preventDefault(){}},dom);
        if(target.targetId!==target.rootId)_directComponentRoot=target.rootId;
      }
      const scale = currentZoom / 100;
      const dx = (e.clientX - dragStartX) / scale;
      const dy = (e.clientY - dragStartY + viewport.scrollTop - dragScrollTop) / scale;
      if (dragChanged || Math.abs(dx) + Math.abs(dy) >= .001) {
        const edge = viewport.getBoundingClientRect().bottom - e.clientY;
        if (edge < 48 && e.clientY >= viewport.getBoundingClientRect().top) {
          dragScrollFrame = requestAnimationFrame(() => {
            dragScrollFrame = 0;
            if (!isDragging) return;
            const previous = viewport.scrollTop;
            viewport.scrollTop += Math.min(24, Math.max(1, (48 - edge) / 2));
            if (viewport.scrollTop !== previous) onMouseMove(e);
          });
        }
      }

      // Compute raw snapped position for the primary element
      const primaryOrig = dragGroupOrig[dragElId];
      const primaryEl = _layoutEl(State.getElement(dragElId));
      if(!dragChanged&&Math.abs(dx)+Math.abs(dy)<.001)return;
      let rawX = e.altKey ? primaryOrig.x + dx : snap(primaryOrig.x + dx);
      let rawY = e.altKey ? primaryOrig.y + dy : snap(primaryOrig.y + dy);
      if (e.altKey) _clearGuides();

      // Smart element-to-element snapping (only for primary element)
      const excludeIds  = Object.keys(dragGroupOrig);
      const snapped     = e.altKey ? { x: rawX, y: rawY } : _snapToElements(
        rawX, rawY,
        primaryEl ? primaryEl.width  : 0,
        primaryEl ? primaryEl.height : 0,
        excludeIds
      );
      const snapOffsetX = snapped.x - rawX;
      const snapOffsetY = snapped.y - rawY;

      // Use one translation for the selection: independently rounding/clamping each
      // layer changes spacing, especially when their origins are off the grid.
      let moveX = rawX + snapOffsetX - primaryOrig.x;
      let moveY = rawY + snapOffsetY - primaryOrig.y;
      const bounds=Object.values(dragGroupOrig).map(_visualBounds),fw=State.get('frameWidth')||1440;
      const left=Math.min(...bounds.map(/** Read the selection's leftmost visual edge. */ box=>box.x1)),right=Math.max(...bounds.map(/** Read the selection's rightmost visual edge. */ box=>box.x2)),top=Math.min(...bounds.map(/** Read the selection's topmost visual edge. */ box=>box.y1));
      moveX=Math.max(Math.min(0,-left),Math.min(moveX,Math.max(0,fw-right)));moveY=Math.max(Math.min(0,-top),moveY);
      if (Math.abs(moveX - (snapped.x - primaryOrig.x)) > 0.01 || Math.abs(moveY - (snapped.y - primaryOrig.y)) > 0.01) _clearGuides();
      const updates=[];
      Object.keys(dragGroupOrig).forEach(/** Prepare only changed device axes for each unlocked selected layer. */ id=>{
        const raw=State.getElement(id),current=_layoutEl(raw),orig=dragGroupOrig[id];if(!raw||raw.locked)return;
        const patch={};if(Math.abs(orig.x+moveX-current.x)>.001)patch.x=orig.x+moveX;if(Math.abs(orig.y+moveY-current.y)>.001)patch.y=orig.y+moveY;
        if(Object.keys(patch).length)updates.push({id,raw,patch});
      });
      if(!updates.length)return;
      if(!dragChanged){State.pushHistory();dragChanged=true;}
      updates.forEach(/** Apply one shared translation without changing base positions on smaller devices. */ ({id,raw,patch})=>{if(raw._groupChild)State.updateGroupChildSilent(id,patch);else State.updateElementSilent(id,patch);});
      if(typeof CanvasFeatures!=='undefined')CanvasFeatures.invalidateAutoLayout();
      Object.keys(dragGroupOrig).forEach(/** Refresh compositor transforms from current-device positions. */ id=>{
        const dom=_elDomMap.get(id),resolved=_layoutEl(State.getElement(id));if(dom&&resolved)dom.style.transform=_elBoxTransform(resolved.x,resolved.y,resolved);
      });

      // Update status bar from primary dragged element
      const primary = _layoutEl(State.getElement(dragElId));
      if (statusCoords && primary) {
        statusCoords.textContent = `X: ${Math.round(primary.x)} · Y: ${Math.round(primary.y)}`;
      }

      // Keep the shell tall enough so overflow:hidden doesn't clip mid-drag
      _syncSurfaceHeight();

      // Repaint canvas overlay so the visual follows the DOM hit-target in sync
      _paintDirty(Object.keys(dragGroupOrig));
      _positionSelChrome();
    }

    // Resize
    if (isResizing && resizeId) {
      const scale = currentZoom / 100;
      const dx    = (e.clientX - resizeStart.x) / scale;
      const dy    = (e.clientY - resizeStart.y) / scale;
      applyResize(dx, dy);
      // Update status bar with new dimensions
      const rel = _layoutEl(State.getElement(resizeId));
      if (statusCoords && rel) {
        statusCoords.textContent = `W: ${Math.round(rel.width)} · H: ${Math.round(rel.height)}`;
      }

      _paintDirty([resizeId]);
      _positionSelChrome({
        x: rel && rel.x,
        y: rel && rel.y,
        width: rel && rel.width,
        height: rel && rel.height,
        lockAspect: _shiftHeld,
      });
    }

    // Rotate around the current device's center, retaining the initial pointer offset.
    if(isRotating&&rotateId){
      const raw=State.getElement(rotateId),current=_layoutEl(raw);
      if(!raw||raw.locked)return;
      if(!rotateChanged&&Math.abs(e.clientX-rotateStart.x)+Math.abs(e.clientY-rotateStart.y)<.001)return;
      const pos=clientToSurface(e.clientX,e.clientY),angle=Math.atan2(pos.y-rotateCenterY,pos.x-rotateCenterX)*180/Math.PI;
      let deg=rotateOrigDeg+angle-rotateStartAngle;
      if(_shiftHeld)deg=Math.round(deg/15)*15;
      deg=((Math.round(deg)%360)+360)%360;
      if(deg!==(Number(current.rotation)||0)){
        if(!rotateChanged){State.pushHistory();rotateChanged=true;}
        if(raw._groupChild)State.updateGroupChildSilent(rotateId,{rotation:deg});else State.updateElementSilent(rotateId,{rotation:deg});
        if(typeof CanvasFeatures!=='undefined')CanvasFeatures.invalidateAutoLayout();
      }
      const resolved=_layoutEl(State.getElement(rotateId)),dom=_elDomMap.get(rotateId);
      if(dom&&resolved)dom.style.transform=_elBoxTransform(resolved.x,resolved.y,resolved);
      if(statusCoords)statusCoords.textContent='Rotation: '+deg+'°';
      _paintDirty([rotateId]);_positionSelChrome();
    }

    // Drawing ghost
    if (isDrawing) updateDraw(e);

    // Pen tool (bezier preview + handle drag)
    _onPenMouseMove(e);

    // Marquee selection
    if (isMarquee) _updateMarquee(e);

    // Pan (middle mouse or space+drag)
    if (isPanning) {
      const dx = e.clientX - panStart.x;
      const dy = e.clientY - panStart.y;
      viewport.scrollLeft = panOffset.x - dx;
      viewport.scrollTop  = panOffset.y - dy;
    }
  }

  /** Handle mouse up. Marks the document as changed. */
  function onMouseUp(e) {
    if (dragScrollFrame) cancelAnimationFrame(dragScrollFrame);
    dragScrollFrame = 0;
    if (isDragging && dragElId) {
      _clearGuides();
      if(dragChanged){
        Object.keys(dragGroupOrig).forEach(/** Reindex the released device positions without writing desktop coordinates over them. */ id=>{const el=_layoutEl(State.getElement(id));if(el){_spatialRemove(id,dragGroupOrig[id]);_spatialAdd(id,el);}});
        State.notifyElements();State.markDirty();renderAll();State.set('selectedElementId',State.get('selectedElementId'));
      }
      if(dragEl){dragEl.style.cursor='';dragEl.style.willChange='auto';}
      isDragging=false;dragEl=null;dragElId=null;dragGroupOrig={};dragChanged=false;dragComposite=null;
    }

    if (isResizing && resizeId) {
      _clearGuides();
      if(resizeChanged){
        // Pointer movement already wrote the correct device geometry; never copy base dimensions over it.
        State.notifyElements();State.markDirty();
        if(AutoLayout?.hugContainer&&State.get('activeBreakpointId')==='desktop'){
          const target=State.getElement(resizeId);if(target?.autoLayout?.enabled&&target.alSizing==='hug')AutoLayout.hugContainer(resizeId);
        }
        renderAll();State.set('selectedElementId',State.get('selectedElementId'));
      }
      const resEndDom=_elDomMap.get(resizeId);if(resEndDom)resEndDom.style.willChange='auto';
      isResizing=false;resizeId=null;resizeChanged=false;
    }

    if(isRotating&&rotateId){
      if(rotateChanged){State.notifyElements();State.markDirty();renderAll();State.set('selectedElementId',State.get('selectedElementId'));}
      const dom=_elDomMap.get(rotateId);if(dom)dom.style.willChange='auto';
      isRotating=false;rotateId=null;rotateChanged=false;document.body.classList.remove('is-rotating');
      if(surface)surface.style.cursor='';_positionSelChrome();
    }

    if (isDrawing) finishDraw(e);
    if (isMarquee) _finishMarquee(e);
    _onPenMouseUp(e);
    isPanning = false;
  }

  /** Apply resize. */
  function applyResize(dx, dy) {
    const raw=State.getElement(resizeId),el=_layoutEl(raw);
    if(!el||raw.locked||Math.abs(dx)+Math.abs(dy)<.001)return;
    const local = _localDelta(dx, dy, el.rotation);
    dx = local.dx;
    dy = local.dy;
    let { x, y, width, height } = resizeOrig;

    switch (resizeHandle) {
      case 'se': width  = Math.max(10, snap(width  + dx)); height = Math.max(10, snap(height + dy)); break;
      case 'sw': x = snap(x + dx); width  = Math.max(10, snap(width  - dx)); height = Math.max(10, snap(height + dy)); break;
      case 'ne': width  = Math.max(10, snap(width  + dx)); y = snap(y + dy); height = Math.max(10, snap(height - dy)); break;
      case 'nw': x = snap(x + dx); y = snap(y + dy); width = Math.max(10, snap(width - dx)); height = Math.max(10, snap(height - dy)); break;
      case 'e':  width  = Math.max(10, snap(width  + dx)); break;
      case 'w':  x = snap(x + dx); width  = Math.max(10, snap(width  - dx)); break;
      case 's':  height = Math.max(10, snap(height + dy)); break;
      case 'n':  y = snap(y + dy); height = Math.max(10, snap(height - dy)); break;
    }

    // ── Aspect ratio lock (Shift held) ──────────
    // Only for corner handles (ne/nw/se/sw) — side handles stay free.
    const isCorner = ['ne','nw','se','sw'].includes(resizeHandle);
    if (_shiftHeld && isCorner && resizeAspect) {
      // Determine which dimension changed more proportionally and lock the other.
      const origW = resizeOrig.width, origH = resizeOrig.height;
      const dw = width  - origW;
      const dh = height - origH;
      // Use whichever delta is larger in absolute terms as the driver.
      if (Math.abs(dw) >= Math.abs(dh)) {
        height = Math.max(10, Math.round(width / resizeAspect));
        // For north handles, reposition y so the top edge moves
        if (resizeHandle === 'ne' || resizeHandle === 'nw') {
          y = resizeOrig.y + resizeOrig.height - height;
        }
      } else {
        width = Math.max(10, Math.round(height * resizeAspect));
        // For west handles, reposition x so the left edge moves
        if (resizeHandle === 'nw' || resizeHandle === 'sw') {
          x = resizeOrig.x + resizeOrig.width - width;
        }
      }
    }

    const clamped = _clampRect(x, y, width, height, el.rotation);
    x = clamped.x; y = clamped.y; width = clamped.width; height = clamped.height;

    const values={x,y,width,height},patch={};
    Object.keys(values).forEach(/** Do not pin untouched axes or dimensions on a narrower device. */ key=>{if(Math.abs(values[key]-el[key])>.001)patch[key]=values[key];});
    if(!Object.keys(patch).length)return;
    if(!resizeChanged){State.pushHistory();resizeChanged=true;}
    const dom = _elDomMap.get(resizeId)  // O(1) cache;
    if (dom) {
      const live = Object.assign({}, el, { x, y, width, height });
      dom.style.transform = _elBoxTransform(x, y, live);
      dom.style.setProperty('--el-w', width  + 'px');
      dom.style.setProperty('--el-h', height + 'px');
    }

    // One snapshot per gesture; update effective flow before the next canvas paint.
    if(raw._groupChild)State.updateGroupChildSilent(resizeId,patch);else State.updateElementSilent(resizeId,patch);
    AutoLayout?.syncLayout?.(resizeId);
    if(typeof CanvasFeatures!=='undefined')CanvasFeatures.invalidateAutoLayout();
    _syncSurfaceHeight();
  }


  // ── Group edit mode ──────────────────────────
  let _groupOverlay = null;

  /** Show group edit overlay. */
  function _showGroupEditOverlay(groupId) {
    _removeGroupEditOverlay();
    const group = State.getElement(groupId);
    if (!group) return;

    // Dim overlay covering everything except the group bounds
    _groupOverlay = document.createElement('div');
    _groupOverlay.id = 'group-edit-overlay';
    _groupOverlay.style.cssText = `
      position: absolute;
      inset: 0;
      z-index: 5000;
      pointer-events: none;
    `;

    // Four dim panels around the group
    const fw = State.get('frameWidth')  || 1440;
    const fh = State.get('frameHeight') || 900;
    const { x, y, width, height } = group;
    const panels = [
      // top
      { left:0, top:0, width:fw, height:y },
      // bottom
      { left:0, top:y+height, width:fw, height:fh-(y+height) },
      // left
      { left:0, top:y, width:x, height:height },
      // right
      { left:x+width, top:y, width:fw-(x+width), height:height },
    ];
    panels.forEach(/** Update d.style.cssText from panels. */ p => {
      const d = document.createElement('div');
      d.style.cssText = `position:absolute;background:rgba(0,0,0,0.22);pointer-events:auto;
        left:${p.left}px;top:${p.top}px;width:${p.width}px;height:${p.height}px;`;
      d.addEventListener('mousedown', /** Handle mousedown for d; run e.stopPropagation and _exitGroupEditMode. */ e => {
        e.stopPropagation();
        _exitGroupEditMode();
      });
      _groupOverlay.appendChild(d);
    });

    // Label badge
    const badge = document.createElement('div');
    badge.style.cssText = `
      position:absolute;
      left:${x}px; top:${Math.max(0, y-26)}px;
      background:#7C3AED; color:#fff;
      font-size:11px; font-weight:500; padding:3px 8px;
      border-radius:4px; pointer-events:none; white-space:nowrap;
    `;
    badge.textContent = (group.label || 'Group') + ' — Esc to exit';
    _groupOverlay.appendChild(badge);

    surface.appendChild(_groupOverlay);
  }

  /** Remove group edit overlay. */
  function _removeGroupEditOverlay() {
    if (_groupOverlay) { _groupOverlay.remove(); _groupOverlay = null; }
  }

  /** Exit group edit mode. */
  function _exitGroupEditMode() {
    const frame=!!State.getActiveFrameEdit?.();
    _removeGroupEditOverlay();
    State.exitGroupEdit();
    renderAll();
    UI.showToast(frame?'Finished editing frame contents':'Exited group');
  }

  // ── Init ─────────────────────────────────────
  /** Initialize the supplied value. */
  function init() {
    _initModules();
    viewport   = document.getElementById('canvas-viewport');
    canvasWorkspace = document.getElementById('canvas-workspace');
    frame      = document.getElementById('canvas-frame');
    zoomShell  = document.getElementById('canvas-zoom-shell');
    surface    = document.getElementById('canvas-surface');
    zoomLabel  = document.getElementById('zoom-label');
    statusZoom = document.getElementById('status-zoom');
    statusCoords = document.getElementById('status-coords');

    if (!viewport || !frame || !surface) {
      console.error('[Canvas] Missing DOM elements');
      return;
    }

    // Initialise the Canvas 2D overlay for GPU-quality pen/ellipse/svg rendering
    if (globalThis.CanvasOverlay) CanvasOverlay.init(surface);

    // Inject ruler tick styles once
    if (!document.getElementById('ruler-tick-styles')) {
      const s = document.createElement('style');
      s.id = 'ruler-tick-styles';
      s.textContent = `
        .ruler-tick { position: absolute; background: #9CA3AF; pointer-events: none; }
        .ruler-h .ruler-tick { width: 1px; height: 4px; bottom: 0; }
        .ruler-h .ruler-tick.minor { height: 6px; }
        .ruler-h .ruler-tick.major { height: 10px; background: #6B7280; }
        .ruler-v .ruler-tick { height: 1px; width: 4px; right: 0; }
        .ruler-v .ruler-tick.minor { width: 6px; }
        .ruler-v .ruler-tick.major { width: 10px; background: #6B7280; }
        .ruler-label {
          position: absolute; font-size: 9px; color: #6B7280;
          line-height: 1; white-space: nowrap; pointer-events: none;
        }
        .ruler-h .ruler-label { bottom: 12px; left: 3px; }
        .ruler-v .ruler-label { right: 12px; top: 3px;
          writing-mode: vertical-rl; transform: rotate(180deg); }
      `;
      document.head.appendChild(s);
    }

    // Inject rotation handle styles once
    if (!document.getElementById('rot-handle-styles')) {
      const s = document.createElement('style');
      s.id = 'rot-handle-styles';
      s.textContent = `
        /* Rotation handle — only visible on shared selection chrome */
        .rot-handle {
          display: none;
          position: absolute;
          width: 14px; height: 14px;
          border-radius: 50%;
          background: #ffffff;
          border: 2px solid #1A56DB;
          box-shadow: 0 1px 4px rgba(0,0,0,0.18);
          cursor: grab;
          z-index: 4103;
          /* Centre horizontally at the top, offset up by 28px */
          left: 50%;
          top: -28px;
          transform: translateX(-50%);
          transition: background 0.12s, border-color 0.12s;
        }
        .rot-handle::after {
          /* Stem connecting handle to element top edge */
          content: '';
          position: absolute;
          left: 50%; top: 100%;
          transform: translateX(-50%);
          width: 1px; height: 14px;
          background: #1A56DB;
          opacity: 0.5;
        }
        .rot-handle:hover {
          background: #1A56DB;
          border-color: #1A56DB;
          cursor: grab;
        }
        .rot-handle:active { cursor: grabbing; }
        .sv-sel-chrome.is-visible .rot-handle { display: block; }
        /* Rotation cursor override while actively rotating */
        body.is-rotating * { cursor: grabbing !important; }

        /* Group element outline */
        .canvas-element[data-type="group"] .el-inner {
          outline: none;
        }

        /* Context menu shortcut hint */
        .ctx-shortcut {
          margin-left: auto;
          padding-left: 16px;
          font-size: 10px;
          color: #9CA3AF;
          font-family: 'SF Mono', 'Fira Code', monospace;
          pointer-events: none;
        }
      `;
      document.head.appendChild(s);
    }

    // Rulers + grid from state (on by default)
    _applyGridVisual(!!State.get('showGrid'));
    setRulers(!!State.get('showRulers'));
    document.getElementById('btn-grid')?.classList.toggle('active', !!State.get('showGrid'));
    document.getElementById('btn-rulers')?.classList.toggle('active', !!State.get('showRulers'));

    viewport.addEventListener('scroll', /** Handle scroll for viewport; run _syncRulers. */ function () {
      _syncRulers();
    }, { passive: true });

    // Zoom controls
    document.getElementById('btn-zoom-in') .addEventListener('click', zoomIn);
    document.getElementById('btn-zoom-out').addEventListener('click', zoomOut);
    document.getElementById('zoom-display').addEventListener('click', zoomReset);
    viewport.addEventListener('wheel', /** Handle wheel for viewport; run e.preventDefault and viewport.getBoundingClientRect. */ function (e) {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const rect = viewport.getBoundingClientRect();
      const towardCursor = typeof Settings === 'undefined' || Settings.get('zoomTowardCursor') !== false;
      const origin = towardCursor ? [e.clientX - rect.left, e.clientY - rect.top] : _zoomOrigin();
      setZoom(currentZoom + (e.deltaY > 0 ? -_configuredZoomStep() : _configuredZoomStep()), origin[0], origin[1]);
    }, { passive: false });

    // Canvas toolbar
    document.getElementById('btn-grid')   .addEventListener('click', toggleGrid);
    document.getElementById('btn-rulers') .addEventListener('click', toggleRulers);
    document.getElementById('btn-snap')   .addEventListener('click', toggleSnap);
    document.getElementById('btn-undo')   .addEventListener('click', /** Handle click for document.getElementById; run State.undo and UI.showToast. */ () => { if (State.undo()) UI.showToast('Undo'); });
    document.getElementById('btn-redo')   .addEventListener('click', /** Handle click for document.getElementById; run State.redo and UI.showToast. */ () => { if (State.redo()) UI.showToast('Redo'); });

    document.getElementById('frame-preset').addEventListener('change', /** Handle change for document.getElementById; run applyFramePreset. */ function () {
      applyFramePreset(this.value);
    });

    // Surface mouse events
    surface.addEventListener('mousedown', /** Handle mousedown for surface; run startPen and e.target.closest. */ function (e) {
      const tool = State.get('tool');

      if (tool === 'pen')      { startPen(e); return; }
      if (tool === 'pen-edit') { startPen(e); return; }
      if (tool === 'pencil')   { startPen(e); return; }

      const el = e.target.closest('.canvas-element');
      if (e.target.closest('#sv-sel-chrome')) return;
      if (el && !e.target.classList.contains('sel-handle')) {
        if (tool === 'select') {
          // drag handled inside bindElementEvents
          return;
        }
      }

      if (tool !== 'select') {
        startDraw(e);
        return;
      }

      // Click on background = deselect + start marquee
      if (e.target === surface || e.target === frame || e.target === zoomShell) {
        if (!e.shiftKey) selectElement(null);
        _startMarquee(e);
      }
    });

    // Viewport culling on scroll (pan via scrollbars or inertia)
    viewport.addEventListener('scroll', /** Handle scroll for viewport; run _syncViewportCulling and CanvasOverlay.scheduleRender. */ () => {
      _syncViewportCulling();
      if (globalThis.CanvasOverlay) CanvasOverlay.scheduleRender();
    }, { passive: true });

    // Middle mouse pan
    viewport.addEventListener('mousedown', /** Handle mousedown for viewport; run e.preventDefault. */ function (e) {
      if (e.button === 1) {
        isPanning = true;
        panStart  = { x: e.clientX, y: e.clientY };
        panOffset = { x: viewport.scrollLeft, y: viewport.scrollTop };
        e.preventDefault();
      }
    });

    // Pen double-click to finish / close path
    surface.addEventListener('dblclick', /** Handle dblclick for surface; run _removePenPreview and finishPen. */ function (e) {
      if (isPenMode) {
        // Double-click = finish path. If hovering first point, close it.
        _removePenPreview();
        finishPen(_penHoverClose || e.altKey);
        return;
      }
    });

    // Global mouse
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup',   onMouseUp);

    // Context menu
    ctxMenu.addEventListener('click', /** Handle click for ctxMenu; run e.target.closest and handleContextAction. */ function (e) {
      const item = e.target.closest('.context-item');
      if (item && item.dataset.action) handleContextAction(item.dataset.action);
    });
    document.addEventListener('click', /** Handle click for document; run ctxMenu.contains and hideContextMenu. */ function (e) {
      if (!ctxMenu.contains(e.target)) hideContextMenu();
    });
    /** Handle canvas background context. */
    function _onCanvasBackgroundContext(ev) {
      if (ev.target.closest && ev.target.closest('.canvas-element')) return;
      if (ctxMenu.contains(ev.target)) return;
      ev.preventDefault();
      ev.stopPropagation();
      showContextMenu(ev, null);
    }
    if (surface) surface.addEventListener('contextmenu', _onCanvasBackgroundContext);
    if (frame) frame.addEventListener('contextmenu', _onCanvasBackgroundContext);
    if (viewport) viewport.addEventListener('contextmenu', _onCanvasBackgroundContext);
    document.addEventListener('contextmenu', /** Handle contextmenu for document; run ctxMenu.contains and e.target.closest. */ function (e) {
      if (ctxMenu.contains(e.target)) return;
      const onCanvas = e.target.closest && e.target.closest('#canvas-viewport, #canvas-frame, #canvas-surface, .canvas-element');
      if (onCanvas) return;
      hideContextMenu();
    });


    // ── Template drag-and-drop onto canvas (from sidebar Templates panel) ──
    surface.addEventListener('dragover', /** Handle dragover for surface; run e.preventDefault. */ e => {
      if (e.dataTransfer.types.includes('application/x-more-template')) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        surface.style.outline = '3px dashed #4f46e5';
      }
    });
    surface.addEventListener('drop', /** Handle drop for surface; run e.preventDefault and e.dataTransfer.getData. */ e => {
      if (!e.dataTransfer.types.includes('application/x-more-template')) return;
      e.preventDefault();
      surface.style.outline = '';
      let tpl;
      try {
        tpl = JSON.parse(e.dataTransfer.getData('application/x-more-template'));
      } catch (err) {
        console.error('[Canvas] Invalid template drop payload:', err);
        return;
      }
      if (!tpl) return;
      if (tpl.format === 'native' && window.Templates) { window.Templates.use(tpl); return; }
      if (typeof window.TemplateChoicePopover !== 'undefined') {
        window.TemplateChoicePopover.show({
          tpl,
          x: e.clientX,
          y: e.clientY,
          onEdit: /** Handle edit. */ function (t) {
            if (typeof window.Templates !== 'undefined' && window.Templates.use) {
              window.Templates.use(t);
            }
          },
        });
      } else if (typeof window.Templates !== 'undefined' && window.Templates.use) {
        window.Templates.use(tpl);
      }
    });

    // ── SVG file drag-and-drop onto canvas ──────
    surface.addEventListener('dragover', /** Handle dragover for surface; run e.preventDefault. */ e => {
      const types = e.dataTransfer.types;
      const library = types && (types.includes('application/more-library') || types.includes('application/more-asset'));
      if (library || (types && types.includes('Files'))) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        surface.style.outline = '3px dashed #6366f1';
      }
    });
    surface.addEventListener('dragleave', /** Handle dragleave for surface; update surface.style.outline. */ () => { surface.style.outline = ''; });
    surface.addEventListener('drop', /** Handle drop for surface; run e.preventDefault and e.dataTransfer.getData. */ e => {
      e.preventDefault();
      surface.style.outline = '';
      const raw = e.dataTransfer.getData('application/more-library') || e.dataTransfer.getData('application/more-asset');
      if (raw) {
        let payload = null;
        try { payload = JSON.parse(raw); } catch (_) { payload = null; }
        if (payload && payload.src) {
          const scale = currentZoom / 100;
          const sr = surface.getBoundingClientRect();
          placeImage({
            src: payload.type === 'video' && payload.poster ? payload.poster : payload.src,
            poster: payload.poster || '',
            videoSrc: payload.type === 'video' ? payload.src : '',
            kind: payload.type === 'video' ? 'video' : '',
            name: payload.name || payload.label || 'Image',
            width: payload.width,
            height: payload.height,
            category: payload.category,
            x: (e.clientX - sr.left) / scale,
            y: (e.clientY - sr.top) / scale,
          });
          return;
        }
      }
      const file = Array.from(e.dataTransfer.files || []).find(/** Compute ends with. */ f => f.name.endsWith('.svg'));
      if (!file) return;
      const reader = new FileReader();
      reader.onload = /** Compute reader.onload. */ ev => {
        const svgText = ev.target.result;
        // Determine drop position in canvas coords
        const scale  = currentZoom / 100;
        const sr     = surface.getBoundingClientRect();
        const vp     = document.getElementById('canvas-viewport');
        const vpR    = vp ? vp.getBoundingClientRect() : sr;
        const mx     = (e.clientX - sr.left) / scale;
        const my     = (e.clientY - sr.top)  / scale;
        // Parse natural width/height from SVG
        const parser = new DOMParser();
        const doc    = parser.parseFromString(svgText, 'image/svg+xml');
        const root   = doc.documentElement;
        let sw = parseInt(root.getAttribute('width'))  || 200;
        let sh = parseInt(root.getAttribute('height')) || 200;
        const vb = root.getAttribute('viewBox');
        if (vb) { const p = vb.split(' '); sw = parseFloat(p[2]) || sw; sh = parseFloat(p[3]) || sh; }
        const el = State.addElement({
          type: 'svg', label: file.name.replace('.svg',''),
          x: Math.round(mx - sw/2), y: Math.round(my - sh/2),
          width: sw, height: sh, fill: 'transparent',
          svgContent: svgText,
        });
        if (el) { renderAll(); selectElement(el.id); UI.showToast('SVG imported'); }
      };
      reader.readAsText(file);
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', /** Handle keydown for document; run e.preventDefault and State.getElement. */ function (e) {
      const tag = document.activeElement.tagName;
      if(e.key==='Escape' && State.getActiveFrameEdit?.() && document.activeElement.contentEditable!=='true') {
        document.activeElement.blur();_exitGroupEditMode();e.preventDefault();return;
      }
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (document.activeElement.contentEditable === 'true') return;
      if (_editingElementId) return; // suppress all shortcuts during text edit

      const ctrl = e.ctrlKey || e.metaKey;

      // Delete / Backspace — delete selected
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        // In pen-edit mode, delete the selected anchor point
        if (State.get('tool') === 'pen-edit' && _penSelectedAnchor !== null) {
          const elId = State.get('selectedElementId');
          const el   = elId && State.getElement(elId);
          if (el && el.points && el.points.length > 2) {
            const pts = el.points.filter(/** Exclude matching i and pen selected anchor. */ (_, i) => i !== _penSelectedAnchor);
            State.updateElement(elId, { points: pts });
            _penSelectedAnchor = null;
            Canvas.renderAll();
            UI.showToast('Point deleted');
          } else if (el && el.points && el.points.length <= 2) {
            UI.showToast('Path needs at least 2 points');
          }
          return;
        }
        deleteSelected();
        return;
      }

      // Escape
      if (e.key === 'Escape') {
        hideContextMenu();
        if (isPenMode) finishPen();
        if (_pencilActive) { _pencilActive = false; _pencilPoints = []; _pencilEl = null; window.Panel && Panel.setTool('select'); }
        if (State.get('tool') === 'pen-edit') {
          _penSelectedAnchor = null;
          window.Panel && Panel.setTool('select');
          State.set('tool', 'select');
          Canvas.renderAll();
          return;
        }
        if (State.getActiveGroupId()) {
          _exitGroupEditMode();
          return;
        }
        selectElement(null);
        window.Panel && Panel.setTool('select');
        return;
      }

      // Undo / Redo
      if (ctrl && e.key === 'z' && !e.shiftKey) { e.preventDefault(); if (State.undo()) UI.showToast('Undo'); return; }
      if ((ctrl && e.shiftKey && e.key === 'Z') || (ctrl && e.key === 'y')) { e.preventDefault(); if (State.redo()) UI.showToast('Redo'); return; }

      // Preview
      if (ctrl && e.shiftKey && e.key === 'P') { e.preventDefault(); UI.handlePreview(); return; }

      // Zoom
      if (ctrl && (e.key === '=' || e.key === '+')) { e.preventDefault(); zoomIn();             return; }
      if (ctrl && e.key === '-')                    { e.preventDefault(); zoomOut();            return; }
      if (ctrl && e.key === '0')                    { e.preventDefault(); zoomReset();          return; }
      if (ctrl && e.shiftKey && e.key === 'H')      { e.preventDefault(); zoomToSelection();   return; }

      // Select all
      if (ctrl && e.key === 'a') {
        e.preventDefault();
        selectAllElements();
        return;
      }

      // Duplicate
      if (ctrl && e.key === 'd') {
        e.preventDefault();
        const ids = State.getSelectedIds();
        if (ids.length === 0) return;
        const copies = State.duplicateElements(ids);
        if (copies.length === 1) {
          selectElement(copies[0].id);
        } else if (copies.length > 1) {
          State.setSelectedIds(copies.map(/** Select c.id. */ c => c.id));
          _syncSelectionHighlight();
        }
        return;
      }

      if(!ctrl&&e.shiftKey&&e.key.toLowerCase()==='a'&&window.AutoLayout){
        e.preventDefault();AutoLayout.wrapSelection();return;
      }

      // Group (Ctrl+G) / Ungroup (Ctrl+Shift+G)
      if (ctrl && e.key === 'g' && !e.shiftKey) {
        e.preventDefault();
        if (State.getActiveGroupId()) { UI.showToast('Exit group first to re-group'); return; }
        const ids = State.getSelectedIds();
        if (ids.length < 2) { UI.showToast('Select 2+ elements to group'); return; }
        const group = State.groupElements(ids);
        if (group) {
          renderAll();
          UI.showToast(`Grouped ${ids.length} elements`);
        }
        return;
      }
      if (ctrl && e.shiftKey && e.key === 'G') {
        e.preventDefault();
        const id = State.get('selectedElementId');
        const el = id && State.getElement(id);
        if (!el || el.type !== 'group') { UI.showToast('Select a group to ungroup'); return; }
        const restored = State.ungroupElements(id);
        if (restored.length) {
          renderAll();
          _syncSelectionHighlight();
          UI.showToast(`Ungrouped into ${restored.length} elements`);
        }
        return;
      }

      // Copy / Paste
      if (ctrl && e.key === 'c') {
        const ids = State.getSelectedIds();
        if (ids.length === 0) return;
        e.preventDefault();
        _copySelection(ids);
        UI.showToast(_clipboard.length > 1 ? `Copied ${_clipboard.length} elements` : 'Copied');
        return;
      }
      if (ctrl && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        const inPlace = e.shiftKey;
        // Try system clipboard first (handles cross-tab + image paste)
        if (navigator.clipboard?.read) {
          navigator.clipboard.read().then(/** Continue the init workflow after completion. */ async items => {
            for (const item of items) {
              // Image paste from system clipboard
              if (item.types.includes('image/png') || item.types.includes('image/jpeg')) {
                const mimeType = item.types.find(/** Compute starts with. */ t => t.startsWith('image/'));
                const blob = await item.getType(mimeType);
                const place = /** Compute place. */ async function (src, w, h) {
                  const maxW = 640;
                  const scale = (w && h) ? Math.min(1, maxW / w) : 1;
                  const el = State.addElement({
                    type: 'image', label: 'Pasted Image',
                    x: 100, y: 100,
                    width: w ? Math.round(w * scale) : 320,
                    height: h ? Math.round(h * scale) : 200,
                    src: src, opacity: 100, rotation: 0,
                    borderRadius: 0, borderWidth: 0, borderColor: 'transparent',
                  });
                  if (el) { renderAll(); selectElement(el.id); UI.showToast('Image pasted'); }
                };
                if (typeof ImageOptimize !== 'undefined' && ImageOptimize.optimizeImageSource) {
                  try {
                    const opt = await ImageOptimize.optimizeImageSource(blob);
                    await place(opt.dataUrl, opt.width, opt.height);
                    return;
                  } catch (_) { /* fall through */ }
                }
                const reader = new FileReader();
                reader.onload = /** Compute reader.onload. */ ev => { place(ev.target.result); };
                reader.readAsDataURL(blob);
                return;
              }
              // Text — try to parse as more JSON
              if (item.types.includes('text/plain')) {
                const blob = await item.getType('text/plain');
                const text = await blob.text();
                try {
                  const parsed = JSON.parse(text);
                  if (parsed._moreClip && Array.isArray(parsed.items)) {
                    if (JSON.stringify(_clipboard) !== JSON.stringify(parsed.items)) _pasteCount = 0;
                    _clipboard = parsed.items;
                    _clipboardLinks = Array.isArray(parsed.links) ? parsed.links : [];
                  }
                } catch(_) {}
              }
            }
            // Fall through to internal clipboard paste
            _pasteFromClipboard(inPlace);
          }).catch(/** Handle a rejected init operation; run _pasteFromClipboard. */ () => _pasteFromClipboard(inPlace));
        } else {
          _pasteFromClipboard(inPlace);
        }
        return;
      }

      // Grid
      if (e.key === "'") { e.preventDefault(); toggleGrid(); return; }

      // Nudge from the active device's geometry, using one shared translation and history entry.
      const selIds=State.getSelectedIds();
      if(selIds.length&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        if(document.activeElement.closest?.('.ww-disclosure[open]'))return;
        e.preventDefault();
        const configured=typeof Settings!=='undefined'?Settings.get(e.shiftKey?'nudgeLarge':'nudgeSmall'):null;
        const step=Number(configured)>0?Number(configured):e.shiftKey?10:1;
        const dx=e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0,dy=e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0;
        nudgeSelection(dx,dy,true);return;
      }

      // Tool shortcuts
      if (!ctrl) {
        const toolMap = { v: 'select', f: 'frame', r: 'rect', o: 'ellipse', t: 'text', p: 'pen', i: 'image', m: 'lottie', k: 'component', l: 'line', a: 'arrow', s: 'slice' };
        if (e.shiftKey && e.key === 'P') { e.preventDefault(); window.Panel && Panel.setTool('pencil'); return; }
        if (toolMap[e.key]) window.Panel && Panel.setTool(toolMap[e.key]);
      }
    });

    // State listeners — re-render on change
    // 'elementChanged' fires from updateElement(id, ...) and carries the element id.
    // We schedule a targeted dirty render instead of a full renderAll so that editing
    // a single element's properties doesn't re-style every element on the canvas.
    State.on('elementChanged', /** Handle elementChanged for State; run _scheduleDirty. */ id => {
      _scheduleDirty(id);
      // Suppress the 'elements' event that follows — it would schedule a full render
      // and undo the targeted optimisation. We use a one-shot flag read by the
      // 'elements' handler below.
      _suppressNextElementsRender = true;
    });

    // 'elements' fires for ALL mutations (structural: add/delete/reorder AND single updates).
    // For single updates we already queued a dirty render above, so skip the full render.
    State.on('elements', /** Handle elements for State; run renderAll. */ () => {
      if (_suppressNextElementsRender) {
        _suppressNextElementsRender = false;
        return;
      }
      renderAll();
    });
    State.on('layerOrder', renderAll);
    State.on('rawPageHtml', renderAll);
    State.on('rawPageHtmlDirty', renderAll);
    State.on('htmlResponsive', renderAll);
    State.on('selectedElementId', /** Handle selectedElementId for State; run _syncSelectionHighlight. */ () => {
      _syncSelectionHighlight();
    });

    // Initial render
    renderAll();
    setZoom(100);

    let _bpResizeTimer = null;
    window.addEventListener('resize', /** Handle resize for window; run clearTimeout and setTimeout. */ () => {
      const bpId = State.get('activeBreakpointId') || 'desktop';
      if (bpId === 'desktop') return;
      clearTimeout(_bpResizeTimer);
      _bpResizeTimer = setTimeout(/** Defer applyBreakpointCanvasView until this scheduled callback. */ () => applyBreakpointCanvasView(bpId), 120);
    });
  }

  // ── Group / Ungroup public helpers ───────────────
  /** Compute do group. */
  function doGroup() {
    const ids = State.getSelectedIds();
    if (ids.length < 2) { UI.showToast('Select 2+ elements to group'); return; }
    const group = State.groupElements(ids);
    if (group) { renderAll(); selectElement(group.id); UI.showToast('Grouped ' + ids.length + ' elements — Ctrl+Shift+G to ungroup'); }
  }
  /** Compute do ungroup. */
  function doUngroup() {
    const id = State.get('selectedElementId');
    const el = id && State.getElement(id);
    if (!el || el.type !== 'group') { UI.showToast('Select a group first'); return; }
    const restored = State.ungroupElements(id);
    if (restored.length) { renderAll(); _syncSelectionHighlight(); UI.showToast('Ungrouped into ' + restored.length + ' elements'); }
  }

  /** Check whether busy. */
  function isBusy() {
    return !!(isDragging || isResizing || isPanning);
  }

  /** Compute esc attr. Returns the transformed text. */
  function _escAttr(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  /** Commit live html. */
  function _commitLiveHtml(next) {
    State.set('rawPageHtml', next);
    State.set('rawPageHtmlDirty', false);
    const pg = State.getActivePage && State.getActivePage();
    if (pg) {
      pg.rawPageHtml = next;
      pg.rawPageHtmlDirty = false;
      if (pg.slug && typeof TemplateNav !== 'undefined' && TemplateNav.syncBundlePageHtml) {
        TemplateNav.syncBundlePageHtml(pg.slug, next);
      }
    }
    invalidatePassthrough();
    if (typeof CanvasPreview !== 'undefined' && CanvasPreview.syncNow) CanvasPreview.syncNow();
  }

  /** Compute enable canvas videos. */
  function _enableCanvasVideos(html) {
    const source = String(html || '');
    if (!/<video\b/i.test(source)) return source;
    const withAttrs = source.replace(/<video\b([^>]*)>/gi, /** Complete source.replace; run test. */ function (_tag, attrs) {
      let next = attrs || '';
      if (!/\bautoplay\b/i.test(next)) next += ' autoplay';
      if (!/\bmuted\b/i.test(next)) next += ' muted';
      if (!/\bloop\b/i.test(next)) next += ' loop';
      if (!/\bplaysinline\b/i.test(next)) next += ' playsinline';
      if (!/\bcontrols\b/i.test(next)) next += ' controls';
      return '<video' + next + '>';
    });
    const boot = '<script>(function(){function start(){document.querySelectorAll("video").forEach(function(v){v.muted=true;v.loop=true;if(v.paused){var p=v.play();if(p&&p.catch)p.catch(function(){});}});}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();})();<\/script>';
    if (/<\/body>/i.test(withAttrs)) return withAttrs.replace(/<\/body>/i, boot + '</body>');
    return withAttrs + boot;
  }

  /** Paint video toggle. */
  function _paintVideoToggle(btn, video) {
    const paused = !video || video.paused;
    btn.textContent = paused ? 'Play' : 'Pause';
    btn.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
  }

  /** Compute video fill background. Returns the value selected by the condition. */
  function _videoFillBackground(el) {
    if (!el) return '';
    if (el.fillType === 'linear' && el.gradient && el.gradient.stops) {
      const stops = el.gradient.stops.map(/** Complete el.gradient.stops.map. */ function (s) { return s.color + ' ' + s.position + '%'; }).join(', ');
      return 'linear-gradient(' + (el.gradient.angle ?? 90) + 'deg, ' + stops + ')';
    }
    if (el.fillType === 'radial' && el.gradient && el.gradient.stops) {
      const stops = el.gradient.stops.map(/** Complete el.gradient.stops.map. */ function (s) { return s.color + ' ' + s.position + '%'; }).join(', ');
      return 'radial-gradient(circle at center, ' + stops + ')';
    }
    const fill = el.fill || '';
    if (!fill || fill === 'transparent' || fill === 'none') return '';
    return String(fill).indexOf('--') === 0 ? 'var(' + fill + ')' : fill;
  }

  /** Apply canvas video chrome. */
  function _applyCanvasVideoChrome(inner, video, el) {
    const fill = _videoFillBackground(el);
    inner.style.background = fill || '#111';
    inner.style.borderRadius = (el.borderRadius || 0) + 'px';
    inner.style.opacity = (el.opacity != null && el.opacity !== 100) ? String(el.opacity / 100) : '';
    if (el.borderWidth) {
      inner.style.border = el.borderWidth + 'px solid ' + (el.borderColor || '#111827');
    } else {
      inner.style.border = 'none';
    }
    const shadows = [];
    if (el.shadow && el.shadow.blur) shadows.push(el.shadow);
    if (el.shadows && el.shadows.length) {
      el.shadows.forEach(/** Collect this entry in shadows. */ function (s) { if (s.enabled !== false) shadows.push(s); });
    }
    inner.style.boxShadow = shadows.map(/** Complete shadows.map. */ function (s) {
      return (s.inner ? 'inset ' : '') + s.x + 'px ' + s.y + 'px ' + s.blur + 'px ' + (s.spread || 0) + 'px ' + s.color;
    }).join(', ');
    if (el.clipMask === 'ellipse') inner.style.clipPath = 'ellipse(50% 50% at 50% 50%)';
    else if (el.clipMask === 'circle') inner.style.clipPath = 'circle(50% at 50% 50%)';
    else if (el.clipMask === 'diamond') inner.style.clipPath = 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)';
    else inner.style.clipPath = '';

    video.style.objectFit = el.imageFit || 'cover';
    video.style.objectPosition = (el.imageOffsetX ?? 50) + '% ' + (el.imageOffsetY ?? 50) + '%';
    video.loop = el.videoLoop !== false;
    const muted = el.videoMuted !== false;
    video.muted = muted;
    video.defaultMuted = muted;
    if (muted) video.setAttribute('muted', '');
    else video.removeAttribute('muted');

    let tint = inner.querySelector('.canvas-video-tint');
    if (fill) {
      if (!tint) {
        tint = document.createElement('div');
        tint.className = 'canvas-video-tint';
        inner.appendChild(tint);
      }
      tint.style.background = fill;
    } else if (tint) {
      tint.remove();
    }

    let cap = inner.querySelector('.canvas-video-caption');
    const text = el.text ? String(el.text) : '';
    if (!text.trim()) {
      if (cap) cap.remove();
    } else {
      if (!cap) {
        cap = document.createElement('div');
        cap.className = 'canvas-video-caption';
        inner.appendChild(cap);
      }
      cap.textContent = text;
      cap.style.fontFamily = el.fontFamily || 'Inter, system-ui, sans-serif';
      cap.style.fontSize = (el.fontSize || 16) + 'px';
      cap.style.fontWeight = el.fontWeight || 600;
      cap.style.fontStyle = el.fontStyle || 'normal';
      cap.style.lineHeight = el.lineHeight || 1.3;
      cap.style.letterSpacing = (el.letterSpacing || 0) + 'px';
      cap.style.color = el.textColor || '#fafaf9';
      cap.style.textAlign = el.textAlign || 'center';
      const vAlign = el.verticalAlign || 'center';
      cap.style.top = vAlign === 'top' ? '8px' : 'auto';
      cap.style.bottom = vAlign === 'bottom' ? '40px' : 'auto';
      if (vAlign === 'center') {
        cap.style.top = '50%';
        cap.style.transform = 'translateY(-50%)';
      } else {
        cap.style.transform = '';
      }
    }
  }

  // The paint overlay (z-index 4000) never leaves holes, so live DOM controls and
  // videos must stack above it or they vanish behind any painted frame.
  /** Compute layer z. */
  function _layerZ(el, idx) {
    if(el?.id===_editingElementId)return 4001;
    const live = !!el && (el.type === 'video' || (window.Forms && Forms.isFormType(el.type)));
    return idx + 1 + (live ? 4001 : 0);
  }

  /** Mount canvas video. */
  function _mountCanvasVideo(inner, el) {
    let video = inner.querySelector('video.canvas-video');
    if (!video || video.dataset.src !== el.src) {
      inner.innerHTML = '';
      inner.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;background:#111;';
      video = document.createElement('video');
      video.className = 'canvas-video';
      video.dataset.src = el.src;
      video.src = el.src;
      if (el.poster) video.poster = el.poster;
      video.muted = true;
      video.defaultMuted = true;
      video.loop = true;
      video.playsInline = true;
      video.autoplay = true;
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      video.style.objectFit = el.imageFit || 'cover';
      inner.appendChild(video);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'canvas-video-toggle';
      btn.addEventListener('mousedown', /** Handle mousedown for btn; run e.preventDefault and e.stopPropagation. */ function (e) {
        e.preventDefault();
        e.stopPropagation();
      });
      btn.addEventListener('click', /** Handle click for btn; run e.preventDefault and e.stopPropagation. */ function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (video.paused) {
          const pending = video.play();
          if (pending && pending.then) {
            pending.then(/** Continue the mount canvas video workflow after completion. */ function () {
              State.updateElement(el.id, { videoPaused: false });
            }).catch(/** Handle a rejected mount canvas video operation; run _paintVideoToggle. */ function () { _paintVideoToggle(btn, video); });
          }
        } else {
          video.pause();
          State.updateElement(el.id, { videoPaused: true });
        }
        _paintVideoToggle(btn, video);
      });
      inner.appendChild(btn);
    }
    video.style.objectFit = el.imageFit || 'cover';
    const btn = inner.querySelector('.canvas-video-toggle');
    video.onplay = /** Compute video.onplay. */ function () { if (btn) _paintVideoToggle(btn, video); };
    video.onpause = /** Compute video.onpause. */ function () { if (btn) _paintVideoToggle(btn, video); };
    if (el.videoPaused) video.pause();
    else {
      const pending = video.play();
      if (pending && pending.catch) {
        pending.catch(/** Handle a rejected mount canvas video operation; run _paintVideoToggle. */ function () { if (btn) _paintVideoToggle(btn, video); });
      }
    }
    if (btn && !el.videoPaused && !video.paused) _paintVideoToggle(btn, video);
    else if (btn && el.videoPaused) _paintVideoToggle(btn, video);
    else if (btn && !el.videoPaused) {
      btn.textContent = 'Pause';
      btn.setAttribute('aria-label', 'Pause video');
    }
    _applyCanvasVideoChrome(inner, video, el);
  }

  /**
   * Put a library image on the canvas immediately.
   * Live HTML pages get a real img in the page. Freeform pages get a sized layer.
   * x/y, when set, are the drop point (the image is centered on it).
   */
  function placeImage(opts) {
    opts = opts || {};
    const src = opts.src;
    if (!src || typeof State === 'undefined') return null;
    let abs = src;
    try { abs = new URL(src, location.origin).href; } catch (_) { abs = src; }
    const fw = State.get('frameWidth') || 1440;
    const fh = State.get('frameHeight') || 900;
    let iw = Number(opts.width) || 0;
    let ih = Number(opts.height) || 0;
    if (iw < 8 || ih < 8) { iw = 256; ih = 256; }
    else if (iw < 48 || ih < 48) {
      const up = 160 / Math.max(iw, ih);
      iw = Math.round(iw * up);
      ih = Math.round(ih * up);
    }
    const maxW = Math.min(iw, fw * 0.5, 480);
    const scale = maxW / iw;
    const w = Math.max(24, Math.round(iw * scale));
    const h = Math.max(24, Math.round(ih * scale));
    const x = opts.x == null ? Math.round((fw - w) / 2) : Math.round(opts.x - w / 2);
    const y = opts.y == null ? Math.round((fh - h) / 2) : Math.round(opts.y - h / 2);
    const fit = opts.fit
      || ((opts.category === 'logos' || opts.category === 'icons') ? 'contain' : (iw <= 320 ? 'contain' : 'cover'));
    const name = String(opts.name || 'Image');

    if (_isPassthroughMode()) {
      const video = opts.kind === 'video' && opts.videoSrc;
      let videoAbs = '';
      if (video) {
        try { videoAbs = new URL(opts.videoSrc, location.origin).href; } catch (_) { videoAbs = opts.videoSrc; }
      }
      const tag = video
        ? '<video src="' + _escAttr(videoAbs) + '" poster="' + _escAttr(abs) + '" autoplay muted loop playsinline controls style="position:absolute;left:' +
          Math.max(0, x) + 'px;top:' + Math.max(0, y) + 'px;width:' + w + 'px;height:' + h +
          'px;object-fit:' + fit + ';z-index:20"></video>'
        : '<img src="' + _escAttr(abs) + '" alt="' + _escAttr(name) + '" style="position:absolute;left:' +
          Math.max(0, x) + 'px;top:' + Math.max(0, y) + 'px;width:' + w + 'px;height:' + h +
          'px;object-fit:' + fit + ';z-index:20">';
      const html = State.get('rawPageHtml') || '';
      const next = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, tag + '</body>') : (html + tag);
      _commitLiveHtml(next);
      if (typeof UI !== 'undefined') UI.showToast(name + ' added');
      return { html: true };
    }

    const isVideo = opts.kind === 'video' && opts.videoSrc;
    let mediaSrc = abs;
    if (isVideo) {
      try { mediaSrc = new URL(opts.videoSrc, location.origin).href; } catch (_) { mediaSrc = opts.videoSrc; }
    }
    const el = State.addElement({
      type: isVideo ? 'video' : 'image',
      label: name.slice(0, 20),
      x: x, y: y, width: w, height: h,
      src: mediaSrc,
      poster: isVideo ? abs : '',
      imageFit: fit,
      fill: 'transparent',
      videoPaused: false,
    });
    if (el) {
      renderAll();
      selectElement(el.id);
      if (globalThis.CanvasOverlay && CanvasOverlay.render) CanvasOverlay.render();
      if (typeof UI !== 'undefined') UI.showToast(name + ' added');
    }
    return el;
  }

  return {
    init, setZoom, zoomIn, zoomOut, zoomReset, zoomToFit, zoomToSelection,
    applyBreakpointCanvasView, suspendViewportCulling,
    getZoom: /** Read zoom. Returns current zoom. */ () => currentZoom,   // exposed for sync.js cursor coordinate transform
    getViewportBounds: _getViewportBounds, // exposed for canvas-overlay culling
    selectElement, editFrameContents, selectAllElements, toggleGrid, toggleRulers, setRulers,
    renderAll, renderElement, markDirty, invalidatePassthrough, convertPassthroughToLayers,
    restorePassthroughHtml, placeImage,
    isPassthroughMode: _isPassthroughMode,
    isBusy,
    align, distribute, nudgeSelection, scaleSelection, fitTextHeight,
    doGroup, doUngroup,
    enterPenEditMode,
    exitGroupEdit:   _exitGroupEditMode,
    isEditing:       /** Check whether editing. */ () => !!_editingElementId,
    _syncHighlight:  /** Synchronize highlight. Returns the result of _syncSelectionHighlight. */ () => _syncSelectionHighlight(),
    replayMotion,
    _promptImageFile,
    _promptLottieFile,
  };

})()

// Expose to globalThis for cross-module access in Vite bundle
globalThis.Canvas = Canvas;
