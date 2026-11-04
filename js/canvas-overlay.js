/**
 * canvas-overlay.js — more Design Tool
 *
 * Full-canvas rendering layer: a single <canvas> element sits above
 * #canvas-surface and owns ALL visual rendering of design elements.
 * DOM <div>s for every element type are kept as transparent hit-targets
 * so existing selection, resize, rotate, and drag logic is untouched..
 *
 * Rendering capabilities:
 *  • rect / frame      — fillRect / strokeRect, border-radius via Path2D
 *  • ellipse           — ctx.ellipse() — true anti-aliased circles
 *  • text              — fillText with font/size/weight/color/align
 *  • image             — drawImage (cached per src)
 *  • pen paths         — Path2D bezier curves, sub-pixel smooth
 *  • SVG               — drawImage via blob URL
 *  • group / component — renders children recursively
 *  • gradients         — linear + radial
 *  • shadows           — drop + inner (inner via composite trick)
 *  • opacity           — globalAlpha
 *  • rotation/flip     — ctx.transform()
 *  • clip masks        — ellipse, circle, inset, polygon shapes
 *  • blend modes       — globalCompositeOperation
 *  • selection handles — drawn above all elements by canvas.js DOM layer
 */

const CanvasOverlay = (/** Initialize the canvas overlay module in its private scope. */ function () {

  // ── Internal state ──────────────────────────────────────────────────
  let _canvas  = null;   // HTMLCanvasElement
  let _ctx     = null;   // CanvasRenderingContext2D
  let _surface = null;   // #canvas-surface DOM node
  let _zoom    = 100;    // current zoom level
  let _dpr     = 1;      // device pixel ratio

  // Image cache: src → HTMLImageElement
  const _imgCache = new Map();
  // SVG-blob cache: key → HTMLImageElement
  const _svgCache = new Map();

  // ── Offscreen canvas pool ─────────────────────────────────────────────
  // Reused across frames to avoid GC pressure from group isolation layers.
  // We keep one canvas per unique size; sizes are rounded up to the nearest
  // 64px so small size changes (e.g. during resize drag) don't thrash.
  const _offscreenPool = new Map(); // `${w}x${h}` → HTMLCanvasElement

  /** Read offscreen. Returns off. */
  function _getOffscreen(w, h) {
    // Round up to 64px grid to maximise canvas reuse across nearby sizes
    const pw = Math.ceil(w / 64) * 64;
    const ph = Math.ceil(h / 64) * 64;
    const key = pw + 'x' + ph;
    let off = _offscreenPool.get(key);
    if (!off) {
      off = document.createElement('canvas');
      off.width  = pw;
      off.height = ph;
      _offscreenPool.set(key, off);
    }
    return off;
  }

  // rAF dedup. A full paint wins over dirty ids queued in the same frame.
  let _rafPending = false;
  let _forceFull = false;
  let _dirtyIds = null;
  const _drawn = new Map();
  let _lastPaint = { full: true, drawn: 0, skipped: 0 };

  /** Compute bounds. Returns an object containing x, y, w, h. */
  function _bounds(el) {
    const x = +el.x || 0;
    const y = +el.y || 0;
    const w = +el.width || 0;
    const h = +el.height || 0;
    const rot = ((+el.rotation || 0) % 360) * Math.PI / 180;
    if (!rot) return { x: x, y: y, w: w, h: h };
    const hw = w / 2;
    const hh = h / 2;
    const c = Math.abs(Math.cos(rot));
    const s = Math.abs(Math.sin(rot));
    const rw = hw * c + hh * s;
    const rh = hw * s + hh * c;
    return { x: x + hw - rw, y: y + hh - rh, w: rw * 2, h: rh * 2 };
  }

  // Lazy State accessor
  /** Compute s. Returns state from globalThis. */
  function _S() { return globalThis.State; }

  /** Apply the active breakpoint (auto-fit + manual overrides) before paint. */
  function _resolveEl(el) {
    if (!el) return el;
    const CF = globalThis.CanvasFeatures;
    return (CF && CF.resolveElement) ? CF.resolveElement(el) : el;
  }

  /** Compute child el. Returns the result of _resolveEl. */
  function _childEl(childId) {
    if (childId && typeof childId === 'object') return childId;
    const S = _S();
    const raw = S && S.peekElements ? S.peekElements()[childId] : null;
    return _resolveEl(raw);
  }

  /** Nested children are parent-relative; id refs are canvas-absolute. */
  function _drawChild(ctx, parentX, parentY, childId) {
    const child = _childEl(childId);
    if (!child) return;
    if (childId && typeof childId === 'object') {
      _drawElement(ctx, child, parentX + (+child.x || 0), parentY + (+child.y || 0));
    } else {
      _drawElement(ctx, child);
    }
  }

  // ── Every element type is now canvas-rendered ───────────────────────
  /** Check whether overlay type. */
  function _isOverlayType(/*el*/) { return true; }

  // ── Setup ────────────────────────────────────────────────────────────
  /** Initialize surface. */
  function init(surface) {
    _surface = surface;

    _canvas = document.createElement('canvas');
    _canvas.id = 'canvas-overlay';
    // z-index must sit ABOVE all DOM hit-target divs.
    // canvas.js assigns dom.style.zIndex = layerIndex + 1 (starts at 1).
    // A scene can have thousands of elements, so we sit at a safe ceiling
    // that's still below the selection/UI chrome (sel-handles are z:100+,
    // proto SVG is z:99998, group-overlay is z:5000, etc.).
    // 4000 gives room for ~3999 elements before a hit-target pokes through.
    _canvas.style.cssText = [
      'position:absolute',
      'top:0',
      'left:0',
      'width:100%',
      'height:100%',
      'pointer-events:none',
      'z-index:4000',
    ].join(';');

    _surface.appendChild(_canvas);
    _ctx = _canvas.getContext('2d');
    _dpr = window.devicePixelRatio || 1;

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(/** Complete ResizeObserver; run _resize and scheduleRender. */ () => { _resize(); scheduleRender(); }).observe(_surface);
    }
  }

  // ── Resize backing store ─────────────────────────────────────────────
  /** Resize the supplied value. */
  function _resize() {
    if (!_canvas || !_surface) return;
    const w = _surface.offsetWidth  || 1;
    const h = _surface.offsetHeight || 1;
    _canvas.width  = Math.round(w * _dpr);
    _canvas.height = Math.round(h * _dpr);
  }

  /** Synchronize zoom. */
  function syncZoom(zoom) {
    _zoom = zoom;
    _dpr  = window.devicePixelRatio || 1;
    _resize();
  }

  /** Queue paint. */
  function _queuePaint() {
    if (_rafPending) return;
    _rafPending = true;
    requestAnimationFrame(/** Defer render and renderDirty until this scheduled callback. */ () => {
      _rafPending = false;
      const full = _forceFull || !_dirtyIds || !_dirtyIds.size;
      const ids = _dirtyIds;
      _forceFull = false;
      _dirtyIds = null;
      if (full || !_drawn.size) render();
      else renderDirty(ids);
    });
  }

  /** Schedule render. */
  function scheduleRender() {
    _forceFull = true;
    _dirtyIds = null;
    _queuePaint();
  }

  /** Schedule dirty. */
  function scheduleDirty(id) {
    if (_forceFull) {
      _queuePaint();
      return;
    }
    if (!id) {
      scheduleRender();
      return;
    }
    if (!_dirtyIds) _dirtyIds = new Set();
    _dirtyIds.add(id);
    _queuePaint();
  }

  // ── Colour helper ────────────────────────────────────────────────────
  /** Compute col. Returns the value selected by the condition. */
  function _col(c) { return (!c || c === 'transparent') ? 'rgba(0,0,0,0)' : c; }

  /** Compute norm hex. */
  function _normHex(c) {
    if (!c) return null;
    const s = String(c).trim().toLowerCase();
    if (s === 'white') return '#ffffff';
    if (s === 'black') return '#000000';
    const m6 = s.match(/^#([0-9a-f]{6})$/);
    if (m6) return '#' + m6[1];
    const m3 = s.match(/^#([0-9a-f]{3})$/);
    if (m3) return '#' + m3[1][0] + m3[1][0] + m3[1][1] + m3[1][1] + m3[1][2] + m3[1][2];
    return null;
  }

  /** Compute rel l. */
  function _relL(hex) {
    const n = parseInt(String(hex).slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(/** Choose the value for the matching condition. */ function (v) {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }

  /** Compute contrast. */
  function _contrast(a, b) {
    const ha = _normHex(a);
    const hb = _normHex(b);
    if (!ha || !hb) return 21;
    const hi = Math.max(_relL(ha), _relL(hb));
    const lo = Math.min(_relL(ha), _relL(hb));
    return (hi + 0.05) / (lo + 0.05);
  }

  /** Compute ink. Returns the value selected by the condition. */
  function _ink(bg) {
    const hex = _normHex(bg) || '#ffffff';
    return _relL(hex) > 0.4 ? '#111827' : '#F7F4EF';
  }

  const _contrastFixes = [];
  let _behindCache = null;

  /** Compute fill behind. Returns bg. */
  function _fillBehind(el) {
    const S = _S();
    if (!S || !S.getLayerOrder || !S.peekElements) return '#ffffff';
    const order = S.getLayerOrder();
    const elements = S.peekElements();
    const cx = (el.x || 0) + (el.width || 0) / 2;
    const cy = (el.y || 0) + (el.height || 0) / 2;
    let bg = '#ffffff';
    for (let i = 0; i < order.length; i++) {
      const id = order[i];
      if (id === el.id) break;
      const raw = elements[id];
      if (!raw || raw.type === 'text') continue;
      if (!_behindCache) _behindCache = new Map();
      let other = _behindCache.get(raw);
      if (!other) { other = _resolveEl(raw); _behindCache.set(raw, other); }
      if (!other || other.visible === false) continue;
      if (cx < other.x || cy < other.y || cx > other.x + other.width || cy > other.y + other.height) continue;
      const fill = _normHex(_resolveFill(other.fill));
      if (fill) bg = fill;
    }
    return bg;
  }

  /** Compute readable text color. Returns next. */
  function _readableTextColor(el) {
    const current = el.textColor || '#111827';
    // Explicit tool edits preserve the requested ink; do not silently recolor them.
    if (el.preserveTextColor) return current;
    const bg = _fillBehind(el);
    if (_contrast(current, bg) >= 1.6) return current;
    const next = _ink(bg);
    if (el.id && current !== next) _contrastFixes.push({ id: el.id, textColor: next });
    return next;
  }

  // ── CSS variable resolution ──────────────────────────────────────────
  // Handles fill values like '--color-accent' → resolved CSS var
  /** Resolve fill. Returns fill. */
  function _resolveFill(fill) {
    if (!fill) return 'transparent';
    if (fill.startsWith('--')) {
      return getComputedStyle(document.documentElement).getPropertyValue(fill).trim() || fill;
    }
    return fill;
  }

  // ── Gradient builder ─────────────────────────────────────────────────
  /** Build gradient. */
  function _buildGradient(ctx, el, x, y, w, h) {
    if (el.fillType === 'linear' && el.gradient && el.gradient.stops) {
      const rad = ((el.gradient.angle || 90) - 90) * Math.PI / 180;
      const cx = x + w / 2, cy = y + h / 2;
      const len = Math.sqrt(w * w + h * h) / 2;
      const grd = ctx.createLinearGradient(
        cx - Math.cos(rad) * len, cy - Math.sin(rad) * len,
        cx + Math.cos(rad) * len, cy + Math.sin(rad) * len
      );
      (el.gradient.stops || []).forEach(/** Apply grd.addColorStop to this entry. */ s => {
        try { grd.addColorStop(s.position / 100, s.color); } catch (e) { /* skip malformed stop */ }
      });
      return grd;
    }
    if (el.fillType === 'radial' && el.gradient && el.gradient.stops) {
      const cx = x + w / 2, cy = y + h / 2;
      const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) / 2);
      (el.gradient.stops || []).forEach(/** Apply grd.addColorStop to this entry. */ s => {
        try { grd.addColorStop(s.position / 100, s.color); } catch (e) { /* skip malformed stop */ }
      });
      return grd;
    }
    return null;
  }

  // ── Shadow helper ────────────────────────────────────────────────────
  /** Apply shadow. */
  function _applyShadow(ctx, shadow) {
    if (shadow && shadow.blur) {
      ctx.shadowOffsetX = shadow.x     || 0;
      ctx.shadowOffsetY = shadow.y     || 0;
      ctx.shadowBlur    = shadow.blur  || 0;
      ctx.shadowColor   = shadow.color || 'rgba(0,0,0,0.15)';
    } else {
      ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
      ctx.shadowBlur    = 0; ctx.shadowColor   = 'transparent';
    }
  }

  /** Clear shadow. */
  function _clearShadow(ctx) {
    ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
    ctx.shadowBlur    = 0; ctx.shadowColor   = 'transparent';
  }

  // ── Collect effective shadows for an element ─────────────────────────
  /** Read shadows. Returns out. */
  function _getShadows(el) {
    const out = [];
    if (el.shadow && el.shadow.blur)  out.push(el.shadow);
    if (el.shadows) el.shadows.forEach(/** Collect this entry in out. */ s => { if (s.enabled !== false) out.push(s); });
    return out;
  }

  // ── Rounded-rect path helper ─────────────────────────────────────────
  /** Compute rounded rect path. */
  function _roundedRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, Math.min(w, h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  // ── Clip mask setup ───────────────────────────────────────────────────
  /** Apply clip mask. */
  function _applyClipMask(ctx, el) {
    const { x, y, width: w, height: h, clipMask, clipInset, borderRadius } = el;
    if (!clipMask || clipMask === 'none') return false;
    ctx.save();
    ctx.beginPath();
    if (clipMask === 'ellipse') {
      ctx.ellipse(x + w/2, y + h/2, w/2, h/2, 0, 0, Math.PI * 2);
    } else if (clipMask === 'circle') {
      const r = Math.min(w, h) / 2;
      ctx.arc(x + w/2, y + h/2, r, 0, Math.PI * 2);
    } else if (clipMask === 'inset') {
      const ri = clipInset || 0;
      _roundedRectPath(ctx, x + ri, y + ri, w - ri*2, h - ri*2, borderRadius || 0);
    } else if (clipMask === 'diamond') {
      ctx.moveTo(x + w/2, y);
      ctx.lineTo(x + w, y + h/2);
      ctx.lineTo(x + w/2, y + h);
      ctx.lineTo(x, y + h/2);
      ctx.closePath();
    } else if (clipMask === 'triangle') {
      ctx.moveTo(x + w/2, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
    } else if (clipMask === 'hexagon') {
      const pts = [
        [0.25, 0], [0.75, 0], [1, 0.5],
        [0.75, 1], [0.25, 1], [0, 0.5]
      ];
      ctx.moveTo(x + pts[0][0]*w, y + pts[0][1]*h);
      pts.slice(1).forEach(/** Apply ctx.lineTo to this entry. */ ([px, py]) => ctx.lineTo(x + px*w, y + py*h));
      ctx.closePath();
    } else {
      return false;
    }
    ctx.clip();
    return true; // caller must ctx.restore()
  }

  // ── Draw fill + border on a (possibly rounded) rect ──────────────────
  /** Draw rect. */
  function _drawRect(ctx, el, x, y, w, h, r, shadows) {
    const fill = _resolveFill(el.fill);
    const grad = _buildGradient(ctx, el, x, y, w, h);
    const hasFill = fill && fill !== 'transparent' && fill !== 'rgba(0,0,0,0)';

    // Drop shadows
    const dropShadows = shadows.filter(/** Exclude s.inner. */ s => !s.inner);
    const innerShadows = shadows.filter(/** Select s.inner. */ s => s.inner);

    if (dropShadows.length) {
      // Draw shape once per shadow then once clean for fill
      dropShadows.forEach(/** Update ctx.fillStyle from dropShadows. */ s => {
        ctx.save();
        _applyShadow(ctx, s);
        if (r > 0) _roundedRectPath(ctx, x, y, w, h, r);
        else { ctx.beginPath(); ctx.rect(x, y, w, h); }
        ctx.fillStyle = grad || _col(fill);
        ctx.fill();
        ctx.restore();
      });
    }

    // Fill (clean, no shadow)
    _clearShadow(ctx);
    if (hasFill || grad) {
      if (r > 0) _roundedRectPath(ctx, x, y, w, h, r);
      else { ctx.beginPath(); ctx.rect(x, y, w, h); }
      ctx.fillStyle = grad || _col(fill);
      ctx.fill();
    }

    // Inner shadows — paint a large opaque rect outside the clipped shape;
    // only the shadow colour bleeds inward through the clip region.
    // fillStyle must NOT be transparent or the shadow is never composited.
    if (innerShadows.length) {
      ctx.save();
      if (r > 0) _roundedRectPath(ctx, x, y, w, h, r);
      else { ctx.beginPath(); ctx.rect(x, y, w, h); }
      ctx.clip();
      innerShadows.forEach(/** Update ctx.shadowOffsetX, ctx.shadowOffsetY, ctx.shadowBlur from innerShadows. */ s => {
        ctx.save();
        ctx.shadowOffsetX = s.x    || 0;
        ctx.shadowOffsetY = s.y    || 0;
        ctx.shadowBlur    = s.blur || 0;
        ctx.shadowColor   = s.color || 'rgba(0,0,0,0.15)';
        // A near-transparent but non-zero fill so the shadow is composited
        ctx.fillStyle = 'rgba(0,0,0,0.002)';
        ctx.fillRect(x - 500, y - 500, w + 1000, h + 1000);
        ctx.restore();
      });
      ctx.restore();
    }

    // Border
    if (el.borderWidth && el.borderWidth > 0) {
      ctx.lineWidth   = el.borderWidth;
      ctx.strokeStyle = _col(el.borderColor || '#000');
      if (r > 0) _roundedRectPath(ctx, x, y, w, h, r);
      else { ctx.beginPath(); ctx.rect(x, y, w, h); }
      ctx.stroke();
    }
  }

  // ── Draw text ─────────────────────────────────────────────────────────
  /** Draw text. */
  function _drawText(ctx, el, ox, oy) {
    // ox/oy = element origin (for child rendering where el.x/y is relative)
    const x = (ox !== undefined ? ox : el.x);
    const y = (oy !== undefined ? oy : el.y);
    const w = el.width, h = el.height;

    const text = el.text || 'Text';
    const fontSize      = el.fontSize   || 14;
    const fontFamily    = el.fontFamily || 'Inter, system-ui, sans-serif';
    const fontWeight    = el.fontWeight || 400;
    const italic        = el.italic ? 'italic ' : '';
    const textColor     = _readableTextColor(el);
    const textAlign     = el.textAlign || 'left';
    const lineHeight    = (el.lineHeight || 1.5) * fontSize;
    const letterSpacing = el.letterSpacing || 0;
    const padding       = el.padding || 0;

    // ── Variable font support ─────────────────────────────────────────────
    // Canvas 2D ctx.font doesn't accept font-variation-settings directly.
    // However, if the font was loaded via FontFace API (which TextEngine does),
    // the browser matches the loaded face and honours variation axes encoded
    // in the font string weight when font-variation-settings would apply.
    // We build the most descriptive ctx.font string possible, then apply
    // variation settings via a temporary CSS custom property on the canvas
    // element so the browser's font matching uses the right instance.
    // This gets us the right glyph shapes for weight/width axes at minimum.
    const variation = window.TextEngine ? window.TextEngine.buildVariationSettings(el) : 'normal';
    if (variation !== 'normal' && _canvas) {
      // Temporarily set variation settings on the canvas so the 2D context
      // inherits the right font instance for measureText and fillText.
      // This is a known Canvas2D limitation workaround — the spec doesn't
      // expose font-variation-settings directly on CanvasRenderingContext2D.
      _canvas.style.fontVariationSettings = variation;
    }

    ctx.font         = `${italic}${fontWeight} ${fontSize}px ${fontFamily}`;
    ctx.fillStyle    = _col(textColor);
    ctx.textBaseline = 'top';
    ctx.textAlign    = textAlign === 'center' ? 'center' : textAlign === 'right' ? 'right' : 'left';

    // Restore variation settings after font is set (canvas uses it for matching)
    if (variation !== 'normal' && _canvas) {
      _canvas.style.fontVariationSettings = '';
    }

    const textX = textAlign === 'center' ? x + w / 2
                : textAlign === 'right'  ? x + w - padding
                : x + padding;
    const maxW  = w - padding * 2;

    // Vertical alignment: measure total text block height first
    const _countLines = /** Compute count lines. Returns count. */ (t) => {
      const paras = (t || '').split('\n');
      let count = 0;
      for (let p = 0; p < paras.length; p++) {
        if (!el.textWrap || !maxW) { count++; }
        else {
          const words = paras[p].split(' ');
          let line = '', lc = 1;
          for (let i = 0; i < words.length; i++) {
            const sep = line === '' ? '' : ' ';
            const test = line + sep + words[i];
            if (ctx.measureText(test).width <= maxW) { line = test; }
            else { lc++; line = words[i]; }
          }
          count += lc;
        }
        if (p < paras.length - 1) count++; // blank separator line
      }
      return count;
    };
    const totalTextHeight = _countLines(text) * lineHeight;
    const vAlign = el.verticalAlign || 'center';
    const textY = vAlign === 'top'    ? y + padding
                : vAlign === 'bottom' ? y + h - totalTextHeight - padding
                : y + (h - totalTextHeight) / 2;

    // Helper: measure a string respecting letterSpacing
    const _measure = /** Measure str. Returns total. */ (str) => {
      if (!letterSpacing) return ctx.measureText(str).width;
      let total = 0;
      for (let i = 0; i < str.length; i++) total += ctx.measureText(str[i]).width + letterSpacing;
      return total;
    };

    // Helper: fill a string respecting letterSpacing
    const _fillStr = /** Compute fill str. */ (str, sx, sy) => {
      if (!letterSpacing) {
        ctx.fillText(str, sx, sy);
        return;
      }
      let cx = sx;
      if (textAlign === 'center') cx = sx - _measure(str) / 2;
      else if (textAlign === 'right') cx = sx - _measure(str);
      else cx = sx;
      for (let i = 0; i < str.length; i++) {
        ctx.fillText(str[i], cx, sy);
        cx += ctx.measureText(str[i]).width + letterSpacing;
      }
    };

    // ── Line splitting ────────────────────────────────────────────────────
    // Delegate to TextEngine.splitLines when wrapping is on — this keeps
    // canvas rendering in sync with DOM rendering (both use the same engine).
    // Fall back to the inline word-wrap when TextEngine is not loaded.
    let lines;
    if (el.textWrap && window.TextEngine) {
      lines = window.TextEngine.splitLines(el, text, maxW);
    } else {
      // Inline wrap: handle explicit newlines and very long words
      lines = [];
      const paragraphs = (text || '').split('\n');
      for (let p = 0; p < paragraphs.length; p++) {
        const para = paragraphs[p];
        const words = para.split(' ');
        let line = '';
        for (let i = 0; i < words.length; i++) {
          const word = words[i];
          const sep = line === '' ? '' : ' ';
          const testLine = line + sep + word;
          if (_measure(testLine) <= maxW) {
            line = testLine;
            continue;
          }
          if (line !== '') {
            lines.push(line);
            line = '';
            i--;
            continue;
          }
          // Single word wider than maxW — break by characters
          let chunk = '';
          for (let ci = 0; ci < word.length; ci++) {
            chunk += word[ci];
            if (_measure(chunk) > maxW) {
              lines.push(chunk.slice(0, -1));
              chunk = word[ci];
            }
          }
          if (chunk) line = chunk;
        }
        lines.push(line); // flush paragraph (may be empty string for blank lines)
        // Insert the paragraph break for all but the last paragraph
        if (p < paragraphs.length - 1) lines.push(null); // null = paragraph separator
      }
    }

    // ── Render lines ──────────────────────────────────────────────────────
    let curY = textY;
    for (let i = 0; i < lines.length; i++) {
      if (curY >= y + h) break;
      const line = lines[i];
      if (line === null) {
        // Paragraph separator (blank line from explicit \n)
        curY += lineHeight;
        continue;
      }
      _fillStr(line, textX, curY);
      curY += lineHeight;
    }

    // ── Decorations ───────────────────────────────────────────────────────
    if (el.underline || el.strikethrough) {
      // Measure the first rendered line for decoration width
      const firstLine = lines.find(/** Complete lines.find. */ l => l !== null && l !== '') || '';
      const tw = Math.min(_measure(firstLine), maxW);
      const dx = textAlign === 'center' ? -tw/2 : textAlign === 'right' ? -tw : 0;
      ctx.fillStyle = _col(textColor); // ensure correct colour after any state changes
      if (el.underline) {
        ctx.fillRect(textX + dx, textY + fontSize + 2, tw, 1);
      }
      if (el.strikethrough) {
        ctx.fillRect(textX + dx, textY + fontSize / 2, tw, 1);
      }
    }
  }

  // ── Draw image element ────────────────────────────────────────────────
  /** Compute image placement. Returns an object containing x, y, width, height. */
  function imagePlacement(w,h,iw,ih,fit='cover',offsetX=50,offsetY=50) {
    const clamp=/** Clamp value. */ value=>Math.max(0,Math.min(100,Number.isFinite(+value)?+value:50))/100;
    let width=w,height=h;
    if(fit!=='fill'){
      const contain=Math.min(w/iw,h/ih),scale=fit==='none'?1:fit==='contain'?contain:fit==='scale-down'?Math.min(1,contain):Math.max(w/iw,h/ih);
      width=iw*scale;height=ih*scale;
    }
    return {x:(w-width)*clamp(offsetX),y:(h-height)*clamp(offsetY),width,height};
  }

  /** Draw image. */
  function _drawImage(ctx, el, x, y, w, h) {
    if (!el.src) {
      // Placeholder
      ctx.fillStyle = '#F3F4F6';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#9CA3AF';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.setLineDash([]);
      // Image icon
      ctx.strokeStyle = '#9CA3AF';
      ctx.lineWidth = 1.5;
      const ic = 16, ix = x + w/2 - ic/2, iy = y + h/2 - ic/2;
      ctx.strokeRect(ix + 1.5, iy + 1.5, ic - 3, ic - 3);
      ctx.beginPath(); ctx.arc(ix + 4.5, iy + 5.5, 1.5, 0, Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ix + 1.5, iy + ic - 3); ctx.lineTo(ix + ic/2 - 1, iy + ic/2 + 1); ctx.lineTo(ix + ic - 2.5, iy + ic - 3); ctx.stroke();
      return;
    }

    const key = el.src;
    if (_imgCache.has(key)) {
      const img = _imgCache.get(key);
      if (img.complete && (img.naturalWidth || img.naturalHeight)) {
        ctx.save();
        ctx.rect(x, y, w, h);
        ctx.clip();
        const fit = el.imageFit || 'cover';
        const iw = img.naturalWidth || w;
        const ih = img.naturalHeight || h;
        const placement=imagePlacement(w,h,iw,ih,fit,el.imageOffsetX??50,el.imageOffsetY??50);
        try { ctx.drawImage(img,x+placement.x,y+placement.y,placement.width,placement.height); } catch (_) { /* tainted or undecoded */ }
        ctx.restore();
      } else if (img.complete && w > 0 && h > 0) {
        try { ctx.drawImage(img, x, y, w, h); } catch (_) {}
      }
      return;
    }

    const img = new Image();
    _imgCache.set(key, img);
    img.onload  = /** Compute img.onload. */ () => { scheduleRender(); };
    img.onerror = /** Compute img.onerror. */ () => { _imgCache.delete(key); scheduleRender(); };
    img.src = key;
  }

  // ── Draw SVG element ──────────────────────────────────────────────────
  /** Compute icon svg markup. Returns svg content from el. */
  function _iconSvgMarkup(el) {
    let paint = el;
    if (typeof Geometry !== 'undefined' && Geometry.iconPaintColor) {
      const c = Geometry.iconPaintColor(el);
      if (typeof c === 'string' && c.charAt(0) === '-' && c.charAt(1) === '-' && typeof getComputedStyle === 'function') {
        const resolved = getComputedStyle(document.documentElement).getPropertyValue(c).trim();
        if (resolved) paint = Object.assign({}, el, { fill: resolved, strokeColor: resolved });
      }
    }
    if (typeof Geometry !== 'undefined' && Geometry.prepareIconSvg) {
      return Geometry.prepareIconSvg(el.svgContent, paint);
    }
    return el.svgContent;
  }

  /** Compute svg cache key. */
  function _svgCacheKey(el, svg) {
    const color = (typeof Geometry !== 'undefined' && Geometry.iconPaintColor)
      ? Geometry.iconPaintColor(el) : (el.strokeColor || '');
    const sw = el.strokeWidth || el.borderWidth || 0;
    let h = 0;
    for (let i = 0; i < svg.length; i++) h = (h * 31 + svg.charCodeAt(i)) | 0;
    return el.id + '|' + h + '|' + color + '|' + sw + '|' + (el.width || 0) + '|' + (el.height || 0);
  }

  /** Draw svg. */
  function _drawSVG(ctx, el) {
    if (!el.svgContent) return;
    const svg = _iconSvgMarkup(el);
    const key = _svgCacheKey(el, svg);
    const w = el.width || 24;
    const h = el.height || 24;

    if (_svgCache.has(key)) {
      const img = _svgCache.get(key);
      if (img.complete && img.naturalWidth) {
        ctx.save();
        ctx.globalAlpha = (el.opacity ?? 100) / 100;
        _applyShadow(ctx, el.shadow);
        ctx.drawImage(img, el.x, el.y, w, h);
        ctx.restore();
      }
      return;
    }

    for (const k of _svgCache.keys()) {
      if (String(k).startsWith(el.id + '|')) _svgCache.delete(k);
    }

    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url  = URL.createObjectURL(blob);
    const img  = new Image();
    img.onload = /** Compute img.onload. */ () => { URL.revokeObjectURL(url); scheduleRender(); };
    img.src = url;
    _svgCache.set(key, img);
  }

  // ── Build pen Path2D ──────────────────────────────────────────────────
  /** Build path2 d. Returns p2d. */
  function _buildPath2D(el) {
    const p2d = new Path2D();
    const pts = el.points;
    if (!pts || pts.length < 2) return p2d;
    pts.forEach(/** Apply p2d.closePath and p2d.moveTo to this entry. */ (p, i) => {
      if (i === 0 || p.moveTo) {
        if (i > 0) p2d.closePath();
        p2d.moveTo(p.x, p.y);
        return;
      }
      const prev = pts[i - 1];
      const cp1x = prev.cpOut ? prev.cpOut.x : prev.x;
      const cp1y = prev.cpOut ? prev.cpOut.y : prev.y;
      const cp2x = p.cpIn    ? p.cpIn.x      : p.x;
      const cp2y = p.cpIn    ? p.cpIn.y      : p.y;
      if (cp1x === prev.x && cp1y === prev.y && cp2x === p.x && cp2y === p.y)
        p2d.lineTo(p.x, p.y);
      else
        p2d.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p.x, p.y);
    });
    if (el.penClosed) p2d.closePath();
    return p2d;
  }

  // ── Draw pen-edit handles ─────────────────────────────────────────────
  /** Draw pen edit handles. */
  function _drawPenEditHandles(ctx, el) {
    // Interactive anchors are DOM SVG (canvas.js) above this layer in pen-edit mode.
  }

  // ── Core single-element draw ──────────────────────────────────────────
  // ox, oy: optional coordinate override (used when rendering group children
  // whose x/y are already absolute in canvas-space).
  /** Draw element. */
  function _drawElement(ctx, el, oxOverride, oyOverride) {
    if (!el) return;
    if (el.visible === false) return;

    // Resolve component instances
    if (el.mainId && window.Components) {
      el = Components.resolve(el);
    }

    const alpha   = (el.opacity ?? 100) / 100;
    const x       = oxOverride !== undefined ? oxOverride : el.x;
    const y       = oyOverride !== undefined ? oyOverride : el.y;
    const w       = el.width  || 0;
    const h       = el.height || 0;
    const r       = el.borderRadius || 0;
    const shadows = _getShadows(el);
    const blendMode = el.blendMode || 'normal';

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = _cssBlendToCanvas(blendMode);

    // Rotation & flip
    if (el.rotation || el.flipH || el.flipV) {
      const cx = x + w / 2, cy = y + h / 2;
      ctx.translate(cx, cy);
      if (el.rotation) ctx.rotate(el.rotation * Math.PI / 180);
      if (el.flipH || el.flipV) ctx.scale(el.flipH ? -1 : 1, el.flipV ? -1 : 1);
      ctx.translate(-cx, -cy);
    }

    // Clip mask
    let clipped = false;
    if (el.clipMask && el.clipMask !== 'none') {
      clipped = _applyClipMask(ctx, { ...el, x, y });
    }

    switch (el.type) {

      case 'rect': {
        _drawRect(ctx, el, x, y, w, h, r, shadows);
        if (el.text) {
          _clearShadow(ctx);
          _drawText(ctx, { ...el, x, y });
        }
        break;
      }

      case 'frame': {
        // Frame: fill + border (blue by default when selected, handled by DOM sel ring)
        const frameFill  = _resolveFill(el.fill) || '#ffffff';
        const frameGrad  = _buildGradient(ctx, el, x, y, w, h);
        // Drop shadows
        shadows.filter(/** Exclude s.inner. */ s => !s.inner).forEach(/** Update ctx.fillStyle from shadows.filter. */ s => {
          ctx.save(); _applyShadow(ctx, s);
          _roundedRectPath(ctx, x, y, w, h, r);
          ctx.fillStyle = frameGrad || _col(frameFill); ctx.fill();
          ctx.restore();
        });
        _clearShadow(ctx);
        _roundedRectPath(ctx, x, y, w, h, r);
        ctx.fillStyle = frameGrad || _col(frameFill);
        ctx.fill();

        // Frame border
        if (el.borderWidth) {
          ctx.lineWidth   = el.borderWidth;
          ctx.strokeStyle = _col(el.borderColor || '#1A56DB');
          _roundedRectPath(ctx, x, y, w, h, r);
          ctx.stroke();
        } else {
          // Subtle frame border for visibility
          ctx.lineWidth   = 1;
          ctx.strokeStyle = 'rgba(26,86,219,0.25)';
          _roundedRectPath(ctx, x, y, w, h, r);
          ctx.stroke();
        }

        // Clip children to frame bounds
        ctx.save();
        if (el.clipContent !== false) {
          _roundedRectPath(ctx, x, y, w, h, r);
          ctx.clip();
        }

        // Draw children (frame children store absolute coords already)
        const S = _S();
        if (S && el.children) {
          el.children.forEach(/** Apply _drawChild to this entry. */ childId => _drawChild(ctx, x, y, childId));
        }
        ctx.restore();
        break;
      }

      case 'group': {
        if (el._editing) { ctx.restore(); return; }
        const S = _S();

        // ── Offscreen compositing for groups ─────────────────────────────
        // The problem with drawing children directly onto the main canvas:
        //   • Each child calls _drawElement which sets ctx.globalAlpha = childAlpha,
        //     overwriting the group's alpha rather than multiplying with it.
        //   • Children with blend modes composite against the whole scene,
        //     not against the group as a unit (wrong Figma-equivalent behaviour).
        //
        // Fix: when the group has non-trivial opacity or a blend mode, render
        // all children onto an isolated offscreen canvas, then drawImage that
        // onto the main canvas with the group's globalAlpha applied once.
        //
        // For alpha=1 + normal blend with no shadows: skip offscreen (fast path).
        const needsIsolation = alpha < 1 || blendMode !== 'normal' || shadows.length > 0;

        if (needsIsolation && w > 0 && h > 0) {
          // Create or reuse an offscreen canvas sized to the group bounds.
          // We use a module-level pool to avoid GC pressure on every frame.
          const off = _getOffscreen(Math.ceil(w), Math.ceil(h));
          const offCtx = off.getContext('2d');
          offCtx.clearRect(0, 0, off.width, off.height);
          // Translate so children's absolute coords land correctly in the offscreen
          offCtx.save();
          offCtx.translate(-x, -y);
          if (S && el.children) {
            el.children.forEach(/** Apply _drawChild to this entry. */ childId => _drawChild(offCtx, x, y, childId));
          }
          offCtx.restore();
          // Drop shadow on the group as a whole (applied before compositing)
          shadows.filter(/** Exclude s.inner. */ s => !s.inner).forEach(/** Apply ctx.save and _applyShadow to this entry. */ s => {
            ctx.save();
            _applyShadow(ctx, s);
            ctx.drawImage(off, x, y, w, h);
            ctx.restore();
          });
          _clearShadow(ctx);
          // Composite the isolated group layer at the group's opacity
          // globalAlpha was already set to `alpha` by the outer _drawElement save block,
          // but we reset it here explicitly so it's unambiguous.
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.globalCompositeOperation = _cssBlendToCanvas(blendMode);
          ctx.drawImage(off, x, y, w, h);
          ctx.restore();
        } else {
          // Fast path: alpha=1, normal blend, no shadows — draw children directly.
          // globalAlpha is already 1 from outer save, so children set their own correctly.
          if (S && el.children) {
            el.children.forEach(/** Apply _drawChild to this entry. */ childId => _drawChild(ctx, x, y, childId));
          }
        }

        // Hover hint only — selected outline lives on shared DOM chrome.
        const _gSelId = S && S.get('selectedElementId');
        const _gHovId = S && S.get('hoveredElementId');
        if (el.id && el.id === _gHovId && el.id !== _gSelId) {
          ctx.save();
          ctx.globalAlpha = 1;
          ctx.lineWidth   = 1;
          ctx.strokeStyle = 'rgba(107,114,128,0.5)';
          ctx.setLineDash([4, 3]);
          ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
          ctx.setLineDash([]);
          ctx.restore();
        }
        break;
      }

      case 'ellipse': {
        const cx = x + w/2, cy = y + h/2;
        const rx = w/2, ry = h/2;
        const fill = _resolveFill(el.fill);
        const grad = _buildGradient(ctx, el, x, y, w, h);

        // Drop shadows
        shadows.filter(/** Exclude s.inner. */ s => !s.inner).forEach(/** Update ctx.fillStyle from shadows.filter. */ s => {
          ctx.save(); _applyShadow(ctx, s);
          ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI*2);
          ctx.fillStyle = grad || _col(fill); ctx.fill();
          ctx.restore();
        });
        _clearShadow(ctx);
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI*2);
        if (fill && fill !== 'transparent') {
          ctx.fillStyle = grad || _col(fill); ctx.fill();
        }
        if (el.borderWidth) {
          ctx.lineWidth = el.borderWidth; ctx.strokeStyle = _col(el.borderColor); ctx.stroke();
        }
        if (el.text) {
          // Clip text to the ellipse shape so long text doesn't leak outside
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI*2);
          ctx.clip();
          _clearShadow(ctx);
          _drawText(ctx, { ...el, x, y });
          ctx.restore();
        }
        break;
      }

      case 'text': {
        // Hover hint only — selected outline lives on shared DOM chrome (rotated with the box).
        const _selId  = _S() && _S().get('selectedElementId');
        const _hovId  = _S() && _S().get('hoveredElementId');
        if (el.id && el.id === _hovId && el.id !== _selId) {
          ctx.save();
          ctx.lineWidth   = 1;
          ctx.strokeStyle = 'rgba(26,86,219,0.35)';
          ctx.setLineDash([3, 2]);
          ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
          ctx.setLineDash([]);
          ctx.restore();
        }
        // Drop shadows on text
        shadows.filter(/** Exclude s.inner. */ s => !s.inner).forEach(/** Apply ctx.save and _applyShadow to this entry. */ s => {
          ctx.save();
          _applyShadow(ctx, s);
          _drawText(ctx, { ...el, x, y });
          ctx.restore();
        });
        _clearShadow(ctx);
        _drawText(ctx, { ...el, x, y });
        break;
      }

      case 'video':
        break;

      case 'image': {
        // Fill bg
        const fill = _resolveFill(el.fill);
        if (fill && fill !== 'transparent') {
          const grad = _buildGradient(ctx, el, x, y, w, h);
          shadows.filter(/** Exclude s.inner. */ s => !s.inner).forEach(/** Update ctx.fillStyle from shadows.filter. */ s => {
            ctx.save(); _applyShadow(ctx, s);
            if (r > 0) _roundedRectPath(ctx, x, y, w, h, r);
            else { ctx.beginPath(); ctx.rect(x, y, w, h); }
            ctx.fillStyle = grad || _col(fill); ctx.fill(); ctx.restore();
          });
          _clearShadow(ctx);
        } else {
          shadows.filter(/** Exclude s.inner. */ s => !s.inner).forEach(/** Update ctx.fillStyle from shadows.filter. */ s => {
            ctx.save(); _applyShadow(ctx, s);
            ctx.fillStyle = 'rgba(0,0,0,0.001)';
            if (r > 0) _roundedRectPath(ctx, x, y, w, h, r);
            else ctx.fillRect(x, y, w, h);
            ctx.restore();
          });
          _clearShadow(ctx);
        }
        ctx.save();
        ctx.beginPath();
        if (r > 0) _roundedRectPath(ctx, x, y, w, h, r); else ctx.rect(x, y, w, h);
        ctx.clip();
        _drawImage(ctx, el, x, y, w, h);
        ctx.restore();
        if (el.borderWidth) {
          if (r > 0) _roundedRectPath(ctx, x, y, w, h, r);
          else { ctx.beginPath(); ctx.rect(x, y, w, h); }
          ctx.lineWidth = el.borderWidth; ctx.strokeStyle = _col(el.borderColor); ctx.stroke();
        }
        break;
      }

      case 'lottie': {
        ctx.save();
        ctx.beginPath();
        if (r > 0) _roundedRectPath(ctx, x, y, w, h, r); else ctx.rect(x, y, w, h);
        ctx.fillStyle = '#EEF2FF';
        ctx.fill();
        ctx.fillStyle = '#7C3AED';
        ctx.font = '600 13px system-ui,sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Lottie', x + w / 2, y + h / 2);
        if (el.borderWidth) {
          ctx.lineWidth = el.borderWidth;
          ctx.strokeStyle = _col(el.borderColor || '#A78BFA');
          ctx.stroke();
        }
        ctx.restore();
        break;
      }

      case 'pen': {
        if (!el.points || el.points.length < 2) break;
        ctx.save();
        ctx.translate(x, y);
        _applyShadow(ctx, el.shadow);
        const p2d = _buildPath2D(el);
        ctx.lineCap  = 'round';
        ctx.lineJoin = 'round';

        // ── Fill (closed paths only) ──────────────────────────────────
        // MUST be set before stroke() so a leaked fillStyle from a previous
        // element never bleeds into this path. Default to transparent so
        // open paths are never accidentally filled.
        const hasPenFill = el.penClosed && el.penFill && el.penFill !== 'none' && el.penFill !== 'transparent';
        if (hasPenFill) {
          const penGrad = _buildGradient(ctx, el, 0, 0, el.width || w, el.height || h);
          ctx.fillStyle = penGrad || _col(el.penFill);
          ctx.fill(p2d, el.penEvenOdd ? 'evenodd' : 'nonzero');
        } else {
          // Explicitly clear any leaked fillStyle — Canvas2D fill() honours
          // whatever fillStyle was set by the previous draw call if not reset.
          ctx.fillStyle = 'rgba(0,0,0,0)';
        }

        // ── Stroke ───────────────────────────────────────────────────
        // el.fill stores the stroke colour for pen elements (named confusingly
        // for legacy reasons — the panel sets el.fill when you pick stroke colour).
        ctx.lineWidth   = el.borderWidth || el.strokeWidth || 2;
        ctx.strokeStyle = _col(el.strokeColor || el.fill || '#111827');
        ctx.stroke(p2d);

        ctx.restore();
        // Pen-edit anchor/handle overlay (only in pen-edit mode for selected element)
        _drawPenEditHandles(ctx, { ...el, x, y });
        break;
      }

      case 'svg': {
        _drawSVG(ctx, { ...el, x, y });
        break;
      }

      case 'component': {
        // Component: draw background then children.
        // Component children store absolute canvas coordinates (same as frame
        // children), so render them without adding the parent x/y offset.
        _drawRect(ctx, el, x, y, w, h, r, shadows);
        const S = _S();
        // Isolate children when component has non-trivial opacity or blend mode
        // (same correctness fix as group isolation above).
        const compNeedsIsolation = alpha < 1 || blendMode !== 'normal';
        if (compNeedsIsolation && w > 0 && h > 0 && S && el.children) {
          const off = _getOffscreen(Math.ceil(w), Math.ceil(h));
          const offCtx = off.getContext('2d');
          offCtx.clearRect(0, 0, off.width, off.height);
          offCtx.save();
          offCtx.translate(-x, -y);
          el.children.forEach(/** Apply _drawChild to this entry. */ child => _drawChild(offCtx, x, y, child));
          offCtx.restore();
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.globalCompositeOperation = _cssBlendToCanvas(blendMode);
          ctx.drawImage(off, x, y, w, h);
          ctx.restore();
        } else if (S && el.children) {
          el.children.forEach(/** Apply _drawChild to this entry. */ child => _drawChild(ctx, x, y, child));
        }
        break;
      }

      case 'line':
      case 'arrow': {
        // Line/arrow: stroke along the element's horizontal centre.
        // Rotation is already applied by the outer ctx.transform() block.
        const strokeCol = _col(el.strokeColor || el.fill || '#111827');
        const strokeW   = el.strokeWidth || el.borderWidth || 2;
        // Drop shadows
        shadows.filter(/** Exclude s.inner. */ s => !s.inner).forEach(/** Update ctx.strokeStyle, ctx.lineWidth, ctx.lineCap from shadows.filter. */ s => {
          ctx.save();
          _applyShadow(ctx, s);
          ctx.beginPath();
          ctx.moveTo(x,     y + h / 2);
          ctx.lineTo(x + w, y + h / 2);
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth   = strokeW;
          ctx.lineCap     = 'round';
          ctx.stroke();
          ctx.restore();
        });
        _clearShadow(ctx);

        // Arrowhead marker (drawn as a filled triangle at the tip)
        /** Compute arrow head. */
        function _arrowHead(tipX, tipY, dirX) {
          const hs = Math.max(strokeW * 3, 8); // head size scales with stroke
          ctx.save();
          ctx.fillStyle = strokeCol;
          ctx.beginPath();
          if (dirX > 0) {
            // pointing right
            ctx.moveTo(tipX,      tipY);
            ctx.lineTo(tipX - hs, tipY - hs * 0.4);
            ctx.lineTo(tipX - hs, tipY + hs * 0.4);
          } else {
            // pointing left
            ctx.moveTo(tipX,      tipY);
            ctx.lineTo(tipX + hs, tipY - hs * 0.4);
            ctx.lineTo(tipX + hs, tipY + hs * 0.4);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        ctx.beginPath();
        ctx.moveTo(x,     y + h / 2);
        ctx.lineTo(x + w, y + h / 2);
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth   = strokeW;
        ctx.lineCap     = el.lineCap || 'round';
        if (el.strokeDash) ctx.setLineDash(el.strokeDash.split(' ').map(Number));
        ctx.stroke();
        ctx.setLineDash([]);

        if (el.arrowEnd   || el.type === 'arrow') _arrowHead(x + w, y + h / 2,  1);
        if (el.arrowStart)                         _arrowHead(x,     y + h / 2, -1);
        break;
      }

      case 'polygon':
      case 'star': {
        // Polygon and star shapes rendered via Path2D
        const cx2 = x + w / 2, cy2 = y + h / 2;
        const polyR = Math.min(w, h) / 2 * 0.95;

        /** Compute poly path. Returns p2d2. */
        function _polyPath(isStar2) {
          const p2d2 = new Path2D();
          if (isStar2) {
            const pts2  = el.starPoints || 5;
            const innerR = polyR * ((el.innerRadius != null ? el.innerRadius : 40) / 100);
            const startA = -Math.PI / 2;
            for (let i = 0; i < pts2 * 2; i++) {
              const rr = i % 2 === 0 ? polyR : innerR;
              const a  = startA + (Math.PI * i) / pts2;
              const px = cx2 + rr * Math.cos(a);
              const py = cy2 + rr * Math.sin(a);
              i === 0 ? p2d2.moveTo(px, py) : p2d2.lineTo(px, py);
            }
          } else {
            const sides = el.sides || 3;
            const startA = -Math.PI / 2;
            for (let i = 0; i < sides; i++) {
              const a  = startA + (2 * Math.PI * i) / sides;
              const px = cx2 + polyR * Math.cos(a);
              const py = cy2 + polyR * Math.sin(a);
              i === 0 ? p2d2.moveTo(px, py) : p2d2.lineTo(px, py);
            }
          }
          p2d2.closePath();
          return p2d2;
        }

        const isStar2 = el.polygonType === 'star' || el.type === 'star';
        const polyPath = _polyPath(isStar2);
        const polyFill = _resolveFill(el.fill) || '#E5E7EB';
        const polyGrad = _buildGradient(ctx, el, x, y, w, h);

        // Drop shadows
        shadows.filter(/** Exclude s.inner. */ s => !s.inner).forEach(/** Update ctx.fillStyle from shadows.filter. */ s => {
          ctx.save(); _applyShadow(ctx, s);
          ctx.fillStyle = polyGrad || _col(polyFill);
          ctx.fill(polyPath);
          ctx.restore();
        });
        _clearShadow(ctx);

        ctx.fillStyle = polyGrad || _col(polyFill);
        ctx.fill(polyPath);

        if (el.borderWidth) {
          ctx.lineWidth   = el.borderWidth;
          ctx.strokeStyle = _col(el.borderColor || '#000');
          ctx.stroke(polyPath);
        }
        break;
      }

      case 'form-container':
      case 'form-input':
      case 'form-textarea':
      case 'form-select':
      case 'form-checkbox':
      case 'form-radio':
      case 'form-button':
      case 'form-validation':
      case 'form-db':
        // Form controls render as live DOM (forms.js) — skip canvas paint.
        break;

      case 'slice': {
        // Slice: invisible in canvas render — only a dashed outline when selected/hovered
        const selId2 = _S() && _S().get('selectedElementId');
        const hovId2 = _S() && _S().get('hoveredElementId');
        if (el.id && (el.id === selId2 || el.id === hovId2)) {
          ctx.save();
          ctx.strokeStyle = el.id === selId2 ? '#F59E0B' : 'rgba(245,158,11,0.4)';
          ctx.lineWidth   = 1.5;
          ctx.setLineDash([5, 3]);
          ctx.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
          ctx.setLineDash([]);
          // Label
          if (el.id === selId2) {
            const scale = el.sliceScale || 1;
            const lbl   = `${el.label || 'Slice'} · ${Math.round(w)}×${Math.round(h)} @${scale}x`;
            ctx.fillStyle = '#B45309';
            ctx.font      = '600 9px Inter, system-ui, sans-serif';
            ctx.textBaseline = 'top';
            ctx.fillText(lbl, x + 5, y + 4);
          }
          ctx.restore();
        }
        break;
      }

      default: {
        // Fallback: draw as rect — handles any unknown future element types gracefully.
        _drawRect(ctx, el, x, y, w, h, r, shadows);
        break;
      }
    }

    if (clipped) ctx.restore(); // pop clip
    ctx.restore(); // pop alpha/blend/transform
  }

  // ── CSS blend mode → Canvas compositeOperation ───────────────────────
  const _BLEND_MAP = {
    'normal':      'source-over',
    'multiply':    'multiply',
    'screen':      'screen',
    'overlay':     'overlay',
    'darken':      'darken',
    'lighten':     'lighten',
    'color-dodge': 'color-dodge',
    'color-burn':  'color-burn',
    'hard-light':  'hard-light',
    'soft-light':  'soft-light',
    'difference':  'difference',
    'exclusion':   'exclusion',
    'hue':         'hue',
    'saturation':  'saturation',
    'color':       'color',
    'luminosity':  'luminosity',
  };
  /** Compute css blend to canvas. */
  function _cssBlendToCanvas(blend) {
    return _BLEND_MAP[blend] || 'source-over';
  }

  // ── Main render ───────────────────────────────────────────────────────
  /** Render the supplied value. */
  function render() {
    if (!_ctx || !_canvas || !_surface) return;
    const S = _S();
    if (!S) return;

    // Imported templates paint via #canvas-passthrough iframe — skip overlay.
    const liveHtml = (typeof SiteTruth !== 'undefined' && SiteTruth.hasLiveHtml)
      ? SiteTruth.hasLiveHtml()
      : !!S.get('rawPageHtml');
    if (liveHtml) {
      _ctx.clearRect(0, 0, _canvas.width, _canvas.height);
      return;
    }

    // Sync backing store size
    const surfW = _surface.offsetWidth  || 1;
    const surfH = _surface.offsetHeight || 1;
    const needW = Math.round(surfW * _dpr);
    const needH = Math.round(surfH * _dpr);
    if (_canvas.width !== needW || _canvas.height !== needH) {
      _canvas.width  = needW;
      _canvas.height = needH;
    }

    _ctx.clearRect(0, 0, _canvas.width, _canvas.height);

    // Scale to match CSS transform:scale() on #canvas-surface
    // (surface is scaled by zoom; overlay lives inside it so we
    //  only need dpr scale — element coords are already in surface-space)
    _ctx.save();
    _ctx.scale(_dpr, _dpr);

    const elements   = S.peekElements();
    const layerOrder = S.getLayerOrder();
    const nextDrawn = new Map();

    // The element currently being inline-edited has a live contenteditable DOM
    // node that must show through. Skip it in canvas rendering so there is no
    // double-paint and the cursor/caret is visible.
    const _editingId = S.get('editingElementId') || globalThis._canvasEditingId || null;

    // ── Viewport culling ────────────────────────────────────────────────
    // Ask Canvas for the current viewport rect (in surface/canvas coords).
    // Elements whose bounding box doesn't intersect the viewport are skipped
    // entirely — no ctx.save/restore, no draw calls, no state mutation.
    // With 10k elements and a typical viewport showing ~50, this cuts the
    // per-frame draw call count by ~99%.
    // Selected elements are always rendered so handles/highlights stay visible
    // even when the user has scrolled them partly off-screen.
    const C  = globalThis.Canvas;
    const vp = C && C.getViewportBounds ? C.getViewportBounds() : null;
    const selectedIds = new Set(S.getSelectedIds ? S.getSelectedIds() : []);

    let drawn = 0;
    layerOrder.forEach(/** Update drawn from layerOrder. */ id => {
      const raw = elements[id];
      if (!raw) return;
      if (id === _editingId) return; // let DOM show through during text edit
      const el = _resolveEl(raw);

      // Viewport cull — skip elements fully outside the visible area.
      // Always draw selected elements regardless of position so selection
      // handles and outlines are never clipped mid-interaction.
      const b = _bounds(el);
      nextDrawn.set(id, b);
      if (vp && !selectedIds.has(id)) {
        if (b.x + b.w < vp.left || b.x > vp.right || b.y + b.h < vp.top || b.y > vp.bottom) return;
      }

      _drawElement(_ctx, el);
      drawn++;
    });

    _drawn.clear();
    nextDrawn.forEach(/** Collect this entry in _drawn. */ (b, id) => _drawn.set(id, b));
    _lastPaint = { full: true, drawn: drawn, skipped: Math.max(0, nextDrawn.size - drawn) };

    _ctx.restore();
    _flushContrastFixes();
  }

  /** Flush contrast fixes. Marks the document as changed. */
  function _flushContrastFixes() {
    _behindCache = null;
    if (!_contrastFixes.length) return;
    const fixes = _contrastFixes.splice(0, _contrastFixes.length);
    const S = _S();
    if (!S || !S.updateElementSilent || !S.peekElements) return;
    const elements = S.peekElements();
    const bp = S.get ? S.get('activeBreakpointId') : null;
    let changed = false;
    fixes.forEach(/** Update override.textColor, changed from fixes. */ function (fix) {
      const el = elements[fix.id];
      if (!el || el.preserveTextColor) return;
      const override = bp && bp !== 'desktop' && el.responsive && el.responsive[bp];
      if (override && override.textColor) {
        if (override.textColor === fix.textColor) return;
        override.textColor = fix.textColor;
        changed = true;
        return;
      }
      if (el.textColor === fix.textColor) return;
      S.updateElementSilent(fix.id, { textColor: fix.textColor });
      changed = true;
    });
    if (changed && S.markDirty) S.markDirty();
  }

  /** Render dirty. */
  function renderDirty(ids) {
    if (!_ctx || !_canvas || !_surface || !_drawn.size) {
      render();
      return;
    }
    const S = _S();
    if (!S) return;
    const liveHtml = (typeof SiteTruth !== 'undefined' && SiteTruth.hasLiveHtml)
      ? SiteTruth.hasLiveHtml()
      : !!S.get('rawPageHtml');
    if (liveHtml) {
      render();
      return;
    }

    const surfW = _surface.offsetWidth  || 1;
    const surfH = _surface.offsetHeight || 1;
    const needW = Math.round(surfW * _dpr);
    const needH = Math.round(surfH * _dpr);
    if (_canvas.width !== needW || _canvas.height !== needH) {
      render();
      return;
    }

    const elements = S.peekElements();
    const layerOrder = S.getLayerOrder();
    const C = globalThis.Canvas;
    const vp = C && C.getViewportBounds ? C.getViewportBounds() : null;
    const selectedIds = new Set(S.getSelectedIds ? S.getSelectedIds() : []);
    const editingId = S.get('editingElementId') || globalThis._canvasEditingId || null;
    const PAD = 80;
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    /** Compute grow. */
    function grow(b) {
      if (!b) return;
      left = Math.min(left, b.x - PAD);
      top = Math.min(top, b.y - PAD);
      right = Math.max(right, b.x + b.w + PAD);
      bottom = Math.max(bottom, b.y + b.h + PAD);
    }
    ids.forEach(/** Apply grow and _bounds to this entry. */ id => {
      grow(_drawn.get(id));
      const raw = elements[id];
      if (raw) grow(_bounds(_resolveEl(raw)));
    });
    if (!isFinite(left)) {
      render();
      return;
    }
    const area = Math.max(0, right - left) * Math.max(0, bottom - top);
    const vpArea = vp ? Math.max(1, (vp.right - vp.left) * (vp.bottom - vp.top)) : area;
    if (ids.size > 16 || area > vpArea * 0.55) {
      render();
      return;
    }

    _ctx.save();
    _ctx.scale(_dpr, _dpr);
    _ctx.beginPath();
    _ctx.rect(left, top, right - left, bottom - top);
    _ctx.clip();
    _ctx.clearRect(left, top, right - left, bottom - top);

    let drawn = 0;
    let skipped = 0;
    layerOrder.forEach(/** Update skipped, drawn from layerOrder. */ id => {
      const raw = elements[id];
      if (!raw || id === editingId) return;
      const el = _resolveEl(raw);
      const b = _bounds(el);
      const hits = b.x < right && b.x + b.w > left && b.y < bottom && b.y + b.h > top;
      if (!hits) {
        skipped++;
        return;
      }
      _drawn.set(id, b);
      if (vp && !selectedIds.has(id)) {
        if (b.x + b.w < vp.left || b.x > vp.right || b.y + b.h < vp.top || b.y > vp.bottom) {
          skipped++;
          return;
        }
      }
      _drawElement(_ctx, el);
      drawn++;
    });
    ids.forEach(/** Apply _drawn.delete to this entry. */ id => { if (!elements[id]) _drawn.delete(id); });
    _lastPaint = { full: false, drawn: drawn, skipped: skipped };
    _ctx.restore();
    _flushContrastFixes();
  }

  // ── Public API ────────────────────────────────────────────────────────
  return { imagePlacement, init, render, syncZoom, scheduleRender, scheduleDirty, lastPaint: /** Compute last paint. Returns last paint. */ () => _lastPaint, isOverlayType: _isOverlayType };

})();

globalThis.CanvasOverlay = CanvasOverlay;