/**
 * TextLayoutEngine.js — more Design Tool
 * Unified text metric calculation engine.
 *
 * Single source of truth for text positioning across:
 *   - canvas.js (Canvas 2D rendering)
 *   - canvas-preview.js (DOM/CSS preview)
 *   - codegen.js (CSS/HTML export)
 *
 * Features:
 *   - Font loading guards (await document.fonts.ready)
 *   - Multi-line text support with wrapping
 *   - Fallback estimation for SSR/Node environments
 *   - Precise measurement via Canvas 2D API when available
 *   - Serialization support for codegen
 */

const TextLayoutEngine = (/** Initialize the Text Layout Engine module in its private scope. */ function() {
  'use strict';

  // ── Configuration ────────────────────────────────────────────────────────
  const DEFAULTS = {
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    fontSize: 14,
    lineHeight: 1.5,
    letterSpacing: 0,
    fontWeight: 400,
    fontStyle: 'normal',
    textAlign: 'left',
    textWrap: false,
    maxWidth: null,  // for wrapping, null = no wrap
  };

  // Cache for measured text widths (cleared on font load or after 10 seconds)
  const _measureCache = new Map();
  let _cacheTimeout = null;

  // ── Font Loading Guard ──────────────────────────────────────────────────
  // Ensures custom fonts are loaded before measurement
  let _fontsReadyPromise = null;
  let _fontsLoaded = false;

  /** Ensure fonts ready. Returns fonts ready promise. */
  async function _ensureFontsReady() {
    if (_fontsLoaded) return true;
    if (!_fontsReadyPromise) {
      _fontsReadyPromise = (/** Initialize the local _ensureFontsReady subtask immediately. */ async () => {
        try {
          if (document && document.fonts && document.fonts.ready) {
            await document.fonts.ready;
          }
          _fontsLoaded = true;
          _clearCache(); // Clear cache after fonts load — metrics may have changed
          return true;
        } catch (e) {
          console.warn('[TextLayoutEngine] Font loading error:', e);
          return false;
        }
      })();
    }
    return _fontsReadyPromise;
  }

  // Wait for specific font family to load (more precise than document.fonts.ready)
  /** Ensure font family loaded. */
  async function _ensureFontFamilyLoaded(fontFamily) {
    if (!document || !document.fonts || !document.fonts.load) return;
    try {
      await document.fonts.load(`16px "${fontFamily.split(',')[0].replace(/['"]/g, '').trim()}"`);
    } catch (e) {
      // Silently fail — fallback will be used
    }
  }

  // ── Cache Management ────────────────────────────────────────────────────
  /** Read cache key. */
  function _getCacheKey(text, fontFamily, fontSize, letterSpacing, fontWeight, fontStyle, maxWidth) {
    return `${text}|${fontFamily}|${fontSize}|${letterSpacing}|${fontWeight}|${fontStyle}|${maxWidth ?? 'inf'}`;
  }

  /** Set cache. */
  function _setCache(key, value) {
    _measureCache.set(key, { value, timestamp: Date.now() });
    // Clear cache after 10 seconds to allow font loading to update metrics
    if (_cacheTimeout) clearTimeout(_cacheTimeout);
    _cacheTimeout = setTimeout(/** Defer _clearCache until this scheduled callback. */ () => _clearCache(), 10000);
  }

  /** Read cache. */
  function _getCache(key) {
    const entry = _measureCache.get(key);
    if (entry && Date.now() - entry.timestamp < 10000) {
      return entry.value;
    }
    _measureCache.delete(key);
    return null;
  }

  /** Clear cache. */
  function _clearCache() {
    _measureCache.clear();
    if (_cacheTimeout) {
      clearTimeout(_cacheTimeout);
      _cacheTimeout = null;
    }
  }

  // ── Canvas Context Manager (lazy singleton) ────────────────────────────
  let _measureCanvas = null;
  let _measureCtx = null;

  /** Read measure context. */
  function _getMeasureContext() {
    if (_measureCtx) return _measureCtx;
    try {
      _measureCanvas = document.createElement('canvas');
      _measureCtx = _measureCanvas.getContext('2d');
      return _measureCtx;
    } catch (e) {
      return null;
    }
  }

  // ── Single Line Width Measurement ───────────────────────────────────────
  // Uses Canvas 2D API when available, falls back to DOM or estimation
  /** Measure text width. Returns width. */
  function measureTextWidth(text, options = {}) {
    const {
      fontFamily = DEFAULTS.fontFamily,
      fontSize = DEFAULTS.fontSize,
      letterSpacing = DEFAULTS.letterSpacing,
      fontWeight = DEFAULTS.fontWeight,
      fontStyle = DEFAULTS.fontStyle,
    } = options;

    if (!text || text.length === 0) return 0;

    const cacheKey = _getCacheKey(text, fontFamily, fontSize, letterSpacing, fontWeight, fontStyle, null);
    const cached = _getCache(cacheKey);
    if (cached !== null) return cached;

    let width = 0;
    const ctx = _getMeasureContext();

    if (ctx) {
      // Precise Canvas 2D measurement
      const fontString = `${fontStyle} ${fontWeight} ${fontSize}px "${fontFamily.split(',')[0].replace(/['"]/g, '').trim()}", ${fontFamily.split(',').slice(1).join(',')}`;
      ctx.font = fontString;
      const metrics = ctx.measureText(text);
      width = metrics.width;
    } else if (typeof document !== 'undefined') {
      // DOM fallback (less precise but works in SSR-like scenarios)
      const span = document.createElement('span');
      span.style.cssText = `
        position: absolute;
        visibility: hidden;
        top: -9999px;
        left: -9999px;
        white-space: pre;
        font-family: ${fontFamily};
        font-size: ${fontSize}px;
        font-weight: ${fontWeight};
        font-style: ${fontStyle};
        letter-spacing: ${letterSpacing}px;
      `;
      span.textContent = text;
      document.body.appendChild(span);
      width = span.offsetWidth;
      document.body.removeChild(span);
    } else {
      // Estimation fallback for pure Node/SSR environments
      // Average character width approximation: 0.5em for proportional fonts
      const avgCharWidth = fontSize * 0.5;
      width = text.length * avgCharWidth + (text.length - 1) * letterSpacing;
    }

    // Add letter spacing contribution (Canvas measureText doesn't include it)
    if (letterSpacing !== 0 && text.length > 1) {
      width += (text.length - 1) * letterSpacing;
    }

    _setCache(cacheKey, width);
    return width;
  }

  // ── Multi-line Text Processing ─────────────────────────────────────────
  // Splits text into lines based on maxWidth and word boundaries
  /** Wrap text. Returns lines. */
  function wrapText(text, options = {}) {
    const {
      maxWidth = DEFAULTS.maxWidth,
      fontFamily = DEFAULTS.fontFamily,
      fontSize = DEFAULTS.fontSize,
      letterSpacing = DEFAULTS.letterSpacing,
      fontWeight = DEFAULTS.fontWeight,
      fontStyle = DEFAULTS.fontStyle,
    } = options;

    if (!text || !maxWidth || maxWidth <= 0) {
      return [{ text: text || '', width: measureTextWidth(text || '', options) }];
    }

    const words = text.split(/(\s+)/);
    const lines = [];
    let currentLine = '';
    let currentWidth = 0;

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      if (word.length === 0) continue;

      const wordWidth = measureTextWidth(word, options);
      const testWidth = currentWidth + (currentLine ? wordWidth : wordWidth);

      if (testWidth > maxWidth && currentLine.length > 0) {
        // Commit current line
        lines.push({
          text: currentLine.trim(),
          width: currentWidth,
        });
        currentLine = word;
        currentWidth = wordWidth;
      } else {
        currentLine += word;
        currentWidth = testWidth;
      }
    }

    // Add last line
    if (currentLine.length > 0) {
      lines.push({
        text: currentLine.trim(),
        width: currentWidth,
      });
    }

    return lines;
  }

  // ── Core Layout Calculation ────────────────────────────────────────────
  // Returns exact coordinates for text placement
  /** Calculate layout. Returns an object containing drawX, drawY, totalWidth, totalHeight, lines, lineCount. */
  function calculateLayout(text, box, options = {}) {
    const {
      fontFamily = DEFAULTS.fontFamily,
      fontSize = DEFAULTS.fontSize,
      lineHeight = DEFAULTS.lineHeight,
      letterSpacing = DEFAULTS.letterSpacing,
      fontWeight = DEFAULTS.fontWeight,
      fontStyle = DEFAULTS.fontStyle,
      textAlign = DEFAULTS.textAlign,
      textWrap = DEFAULTS.textWrap,
      maxWidth = null,
      padding = { top: 0, right: 0, bottom: 0, left: 0 },
      // Canvas context for precise measurement (optional)
      ctx = null,
    } = options;

    const effectiveMaxWidth = textWrap ? (maxWidth || box.width - padding.left - padding.right) : null;
    const measureOptions = { fontFamily, fontSize, letterSpacing, fontWeight, fontStyle };

    let lines;
    let totalHeight;

    if (effectiveMaxWidth && effectiveMaxWidth > 0) {
      lines = wrapText(text, { ...measureOptions, maxWidth: effectiveMaxWidth });
      totalHeight = lines.length * (fontSize * lineHeight);
    } else {
      const singleWidth = ctx
        ? (/** Initialize the local calculateLayout subtask immediately. */ () => {
            ctx.font = `${fontStyle} ${fontWeight} ${fontSize}px ${fontFamily}`;
            return ctx.measureText(text).width;
          })()
        : measureTextWidth(text, measureOptions);
      lines = [{ text, width: singleWidth }];
      totalHeight = fontSize * lineHeight;
    }

    // Horizontal positioning
    const contentWidth = Math.max(...lines.map(/** Select l.width. */ l => l.width));
    let drawX;

    switch (textAlign) {
      case 'center':
        drawX = box.x + (box.width - contentWidth) / 2;
        break;
      case 'right':
        drawX = box.x + box.width - contentWidth;
        break;
      case 'left':
      default:
        drawX = box.x;
        break;
    }

    // Apply horizontal padding
    drawX += padding.left;

    // Vertical positioning — top-aligned by default (centering handled by caller via textBaseline)
    const drawY = box.y + padding.top;

    // For multi-line, return per-line coordinates
    const lineLayouts = lines.map(/** Build a result with text, width, x, y. */ (line, index) => ({
      text: line.text,
      width: line.width,
      x: drawX,
      y: drawY + (index * fontSize * lineHeight),
    }));

    return {
      drawX,
      drawY,
      totalWidth: contentWidth,
      totalHeight,
      lines: lineLayouts,
      lineCount: lines.length,
    };
  }

  // ── Canvas-Specific Layout (with baseline support) ─────────────────────
  // For Canvas 2D rendering with textBaseline = 'middle' or 'top'
  /** Calculate canvas layout. Returns an object containing lines, offsetY. */
  function calculateCanvasLayout(text, box, options = {}) {
    const {
      textBaseline = 'top', // 'top', 'middle', 'bottom'
      ctx = null,
      ...rest
    } = options;

    const layout = calculateLayout(text, box, { ...rest, ctx });

    let offsetY = 0;
    const lineHeight = (rest.fontSize || DEFAULTS.fontSize) * (rest.lineHeight || DEFAULTS.lineHeight);

    switch (textBaseline) {
      case 'middle':
        offsetY = (box.height - layout.totalHeight) / 2;
        break;
      case 'bottom':
        offsetY = box.height - layout.totalHeight;
        break;
      case 'top':
      default:
        offsetY = 0;
        break;
    }

    return {
      ...layout,
      lines: layout.lines.map(/** Build a result with y. */ line => ({
        ...line,
        y: line.y + offsetY,
      })),
      offsetY,
    };
  }

  // ── DOM/CSS Layout (no baseline, uses CSS top/left) ────────────────────
  /** Calculate dom layout. Returns layout. */
  function calculateDOMLayout(text, box, options = {}) {
    const layout = calculateLayout(text, box, options);
    // DOM uses top-left origin, no baseline adjustment needed
    return layout;
  }

  // ── Codegen Serialization ──────────────────────────────────────────────
  // Generates CSS classes or inline styles from pre-calculated layout
  /** Generate css text styles. Returns lines. */
  function generateCSSTextStyles(element, layout = null) {
    const {
      fontFamily = DEFAULTS.fontFamily,
      fontSize = DEFAULTS.fontSize,
      lineHeight = DEFAULTS.lineHeight,
      letterSpacing = DEFAULTS.letterSpacing,
      fontWeight = DEFAULTS.fontWeight,
      fontStyle = DEFAULTS.fontStyle,
      textAlign = DEFAULTS.textAlign,
      textColor = '#111827',
      textWrap = false,
    } = element;

    const lines = [];

    lines.push(`font-family: ${fontFamily};`);
    lines.push(`font-size: ${fontSize}px;`);
    lines.push(`font-weight: ${fontWeight};`);
    lines.push(`line-height: ${lineHeight};`);
    lines.push(`letter-spacing: ${letterSpacing}px;`);
    lines.push(`color: ${textColor};`);
    lines.push(`text-align: ${textAlign};`);
    lines.push(`font-feature-settings: "kern" 0, "liga" 0, "calt" 0;`);
    lines.push(`white-space: ${textWrap ? 'pre-wrap' : 'pre'};`);
    lines.push(`word-break: normal;`);
    lines.push(`overflow-wrap: normal;`);

    if (fontStyle === 'italic') lines.push(`font-style: italic;`);
    if (element.underline) lines.push(`text-decoration: underline;`);
    if (element.strikethrough) lines.push(`text-decoration: line-through;`);
    if (element.textTransform && element.textTransform !== 'none') {
      lines.push(`text-transform: ${element.textTransform};`);
    }

    // If layout is provided, add positioning
    if (layout) {
      lines.push(`position: absolute;`);
      lines.push(`left: ${layout.drawX}px;`);
      lines.push(`top: ${layout.drawY}px;`);
      lines.push(`width: ${layout.totalWidth}px;`);
    }

    return lines;
  }

  // ── React Native / Expo layout helpers ─────────────────────────────────
  // For future mobile export support
  /** Calculate react native layout. Returns an object containing text, textAlign, fontSize, fontWeight, lineHeight, letterSpacing. */
  function calculateReactNativeLayout(text, box, options = {}) {
    const layout = calculateLayout(text, box, options);
    return {
      text,
      textAlign: options.textAlign || DEFAULTS.textAlign,
      fontSize: options.fontSize || DEFAULTS.fontSize,
      fontWeight: String(options.fontWeight || DEFAULTS.fontWeight),
      lineHeight: (options.fontSize || DEFAULTS.fontSize) * (options.lineHeight || DEFAULTS.lineHeight),
      letterSpacing: options.letterSpacing || DEFAULTS.letterSpacing,
      color: options.textColor || '#111827',
      position: 'absolute',
      left: layout.drawX,
      top: layout.drawY,
      width: layout.totalWidth,
    };
  }

  // ── Public API ─────────────────────────────────────────────────────────
  return {
    // Core measurement
    measureTextWidth,
    wrapText,
    calculateLayout,
    calculateCanvasLayout,
    calculateDOMLayout,
    calculateReactNativeLayout,

    // Codegen helpers
    generateCSSTextStyles,
    toCSS: generateCSSTextStyles,  // Alias for compatibility with existing code

    // Font management
    ensureFontsReady: _ensureFontsReady,
    ensureFontFamilyLoaded: _ensureFontFamilyLoaded,
    clearCache: _clearCache,

    // Utilities
    buildVariationSettings: /** Build variation settings. Returns the value selected by the condition. */ (el) => {
      if (!el || !el.variationAxes) return 'normal';
      const axes = el.variationAxes;
      const parts = [];
      for (const [axis, value] of Object.entries(axes)) {
        parts.push(`"${axis}" ${value}`);
      }
      return parts.length ? parts.join(', ') : 'normal';
    },

    // Defaults accessor
    defaults: DEFAULTS,
  };
})();

// Expose to globalThis for cross-module access
if (typeof globalThis !== 'undefined') {
  globalThis.TextLayoutEngine = TextLayoutEngine;
}

// Support CommonJS/Node for codegen in SSR contexts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TextLayoutEngine;
}