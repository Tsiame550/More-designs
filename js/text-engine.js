/**
 * text-engine.js — more Full Text Engine
 *
 * Responsibilities:
 *   1. buildVariationSettings(el) → CSS font-variation-settings string
 *   2. loadVariableFont(url, family) → registers a FontFace, returns Promise
 *   3. measureText(el, text?) → { width, height, lines } using OffscreenCanvas
 *      or a hidden DOM ruler (fallback)
 *   4. splitLines(el, text, maxWidth) → string[] — manual line-break logic,
 *      no browser wrapping engine involved
 *   5. applyToNode(node, el) — apply all text styles without any OpenType
 *      features and without wrap engine
 *
 * Design constraints
 *   • No OpenType features: font-feature-settings is always '"kern" 0, "liga" 0, "calt" 0'
 *   • No wrapping engine: white-space is always 'pre' unless el.textWrap === true
 *   • Variable fonts: font-variation-settings is built from el.variationAxes object
 *
 * Usage:
 *   window.TextEngine.applyToNode(domNode, elementData);
 *   const settings = window.TextEngine.buildVariationSettings(elementData);
 */

(/** Initialize the text engine module in its private scope. */ function (global) {
  'use strict';

  // ── Constants ──────────────────────────────────────────────────────────────

  /**
   * Known variable font families and their supported axes.
   * Each entry maps CSS font-family name → array of registered axes.
   * Axis values here are defaults; the canvas el.variationAxes overrides them.
   */
  const VARIABLE_FONT_AXES = {
    // Google Fonts variable fonts
    'Inter Variable': ['wght', 'slnt'],
    'Geist':          ['wght'],
    'DM Sans':        ['wght', 'ital', 'opsz'],
    'Fraunces':       ['wght', 'SOFT', 'WONK', 'opsz'],
    'Recursive':      ['wght', 'CASL', 'CRSV', 'MONO', 'slnt'],
    'Bricolage Grotesque': ['wght', 'wdth', 'opsz'],
    'Roboto Flex':    ['wght', 'wdth', 'opsz', 'GRAD', 'slnt', 'XTRA', 'XOPQ', 'YOPQ', 'YTLC', 'YTUC', 'YTAS', 'YTDE', 'YTFI'],
    'Source Serif 4': ['wght', 'opsz', 'ital'],
    'Nunito':         ['wght'],
    'Outfit':         ['wght'],
    'Raleway':        ['wght'],
    'Playfair Display': ['wght', 'ital'],
    'Caveat':         ['wght'],
    'DM Mono':        ['wght', 'ital'],
  };

  /**
   * Axis default values used when el.variationAxes doesn't specify the axis.
   * Keyed by 4-char axis tag.
   */
  const AXIS_DEFAULTS = {
    wght: 400,
    wdth: 100,
    ital: 0,
    slnt: 0,
    opsz: 14,
    GRAD: 0,
    CASL: 0,
    CRSV: 0.5,
    MONO: 0,
    SOFT: 0,
    WONK: 0,
    XTRA: 468,
    XOPQ: 96,
    YOPQ: 79,
    YTLC: 514,
    YTUC: 712,
    YTAS: 750,
    YTDE: -203,
    YTFI: 738,
  };

  // ── Core API ───────────────────────────────────────────────────────────────

  /**
   * Build the CSS font-variation-settings string from an element's data.
   *
   * Reads el.variationAxes: { wght: 700, wdth: 90, … }
   * Falls back to el.fontWeight for 'wght' when variationAxes is absent.
   *
   * Returns 'normal' when there is nothing to set (non-variable font).
   *
   * @param {object} el - Canvas element data
   * @returns {string} - CSS font-variation-settings value
   */
  function buildVariationSettings(el) {
    if (!el) return 'normal';

    const family = (el.fontFamily || '').split(',')[0].trim().replace(/['"]/g, '');
    const knownAxes = VARIABLE_FONT_AXES[family];

    // If this font has no known axes AND no explicit variationAxes, skip
    const axes = el.variationAxes || {};
    const hasAxes = knownAxes || Object.keys(axes).length > 0;
    if (!hasAxes) return 'normal';

    const parts = [];

    // Merge knownAxes defaults with el.variationAxes overrides
    const allAxes = new Set([
      ...(knownAxes || []),
      ...Object.keys(axes),
    ]);

    for (const tag of allAxes) {
      let value;
      if (axes[tag] !== undefined) {
        value = axes[tag];
      } else if (tag === 'wght' && el.fontWeight) {
        // Fall through: use fontWeight as wght default for variable fonts
        value = Number(el.fontWeight);
      } else {
        value = AXIS_DEFAULTS[tag] ?? 0;
      }
      parts.push(`"${tag}" ${value}`);
    }

    return parts.length > 0 ? parts.join(', ') : 'normal';
  }

  /**
   * Apply all text engine styles to a DOM node.
   *
   * This is the single source of truth for text styling. It:
   *   - Disables all OpenType features
   *   - Disables the browser wrapping engine (white-space: pre)
   *   - Applies variable font axes
   *   - Sets all standard text properties
   *
   * @param {HTMLElement} node
   * @param {object} el  - Canvas element data
   * @param {object} [overrides] - Optional style overrides
   */
  function applyToNode(node, el, overrides = {}) {
    if (!node || !el) return;

    const s = node.style;

    // Typography
    s.fontFamily    = overrides.fontFamily    ?? (el.fontFamily    || 'Inter, system-ui');
    s.fontSize      = overrides.fontSize      ?? ((el.fontSize     || 14) + 'px');
    s.fontWeight    = overrides.fontWeight    ?? (el.fontWeight    || 400);
    s.lineHeight    = overrides.lineHeight    ?? (el.lineHeight    || 1.5);
    s.letterSpacing = overrides.letterSpacing ?? ((el.letterSpacing || 0) + 'px');
    s.color         = overrides.color         ?? (el.textColor     || '#111827');
    s.textAlign     = overrides.textAlign     ?? (el.textAlign     || 'left');

    // Decorations
    if (el.italic)        s.fontStyle      = 'italic';
    if (el.underline && !el.strikethrough) s.textDecoration = 'underline';
    if (el.strikethrough && !el.underline) s.textDecoration = 'line-through';
    if (el.underline && el.strikethrough)  s.textDecoration = 'underline line-through';
    if (el.textTransform && el.textTransform !== 'none') s.textTransform = el.textTransform;

    // ── No OpenType features ─────────────────────────────────────────────────
    s.fontFeatureSettings = '"kern" 0, "liga" 0, "calt" 0';

    // ── Variable font axes ───────────────────────────────────────────────────
    s.fontVariationSettings = buildVariationSettings(el);

    // ── No wrapping engine ───────────────────────────────────────────────────
    // el.textWrap: true  → allow manual newlines only (pre)
    //              false → single line, clip (pre, overflow hidden on parent)
    s.wordBreak    = 'normal';
    s.overflowWrap = 'normal';
    s.whiteSpace   = el.textWrap === true ? 'pre-wrap' : 'pre';
  }

  // ── Variable Font Loading ──────────────────────────────────────────────────

  const _loadedFonts = new Map(); // url → Promise<FontFace>

  /**
   * Dynamically load a variable font by URL and register it.
   *
   * @param {string} url     - woff2 or woff URL
   * @param {string} family  - CSS font-family name
   * @param {object} [descriptors] - FontFace descriptors (weight, style, etc.)
   * @returns {Promise<FontFace>}
   */
  function loadVariableFont(url, family, descriptors = {}) {
    if (_loadedFonts.has(url)) return _loadedFonts.get(url);

    const defaults = {
      weight: '100 900',  // Variable weight range
      style:  'normal',
      ...descriptors,
    };

    const promise = new Promise(/** Connect completion and rejection for the load variable font promise. */ (resolve, reject) => {
      if (typeof FontFace === 'undefined') {
        reject(new Error('FontFace API not supported'));
        return;
      }
      const face = new FontFace(family, `url(${url})`, defaults);
      face.load().then(/** Continue the load variable font workflow after completion. */ loaded => {
        document.fonts.add(loaded);
        resolve(loaded);
      }).catch(reject);
    });

    _loadedFonts.set(url, promise);
    return promise;
  }

  /**
   * Load all Google Fonts variable fonts used in the font picker.
   * Called once on init. Fonts not already in the page's @font-face
   * are fetched from fonts.bunny.net (privacy-friendly Google Fonts proxy).
   */
  function loadDefaultVariableFonts() {
    const BUNNY = 'https://fonts.bunny.net/css2?family=';

    const families = [
      { name: 'Inter Variable', query: 'Inter:ital,opsz,wght@0,14..32,100..900' },
      { name: 'DM Sans',        query: 'DM+Sans:ital,opsz,wght@0,9..40,100..1000' },
      { name: 'Fraunces',       query: 'Fraunces:ital,opsz,wght@0,9..144,100..900' },
      { name: 'Recursive',      query: 'Recursive:slnt,wght@-15..0,300..1000' },
      { name: 'Bricolage Grotesque', query: 'Bricolage+Grotesque:opsz,wght@12..96,200..800' },
      { name: 'Outfit',         query: 'Outfit:wght@100..900' },
      { name: 'Raleway',        query: 'Raleway:ital,wght@0,100..900' },
      { name: 'Playfair Display', query: 'Playfair+Display:ital,wght@0,400..900' },
      { name: 'Caveat',         query: 'Caveat:wght@400..700' },
    ];

    families.forEach(/** Update link.id, link.rel, link.href from families. */ ({ name, query }) => {
      const id = `te-font-${name.replace(/\s+/g, '-').toLowerCase()}`;
      if (!document.getElementById(id)) {
        const link = document.createElement('link');
        link.id   = id;
        link.rel  = 'stylesheet';
        link.href = `${BUNNY}${query}&display=swap`;
        document.head.appendChild(link);
      }
    });
  }

  // ── Text Measurement ───────────────────────────────────────────────────────

  let _ruler = null;

  /** Read ruler. Returns ruler. */
  function _getRuler() {
    if (_ruler) return _ruler;
    _ruler = document.createElement('div');
    _ruler.style.cssText = [
      'position:fixed',
      'visibility:hidden',
      'pointer-events:none',
      'top:-9999px',
      'left:-9999px',
      'white-space:pre',          // no wrapping — matches engine
      'word-break:normal',
      'overflow-wrap:normal',
    ].join(';');
    document.body.appendChild(_ruler);
    return _ruler;
  }

  /**
   * Measure the rendered size of text for a given element config.
   *
   * @param {object} el    - Canvas element data
   * @param {string} [text] - Override el.text
   * @returns {{ width: number, height: number, lines: string[] }}
   */
  function measureText(el, text) {
    const content = text ?? (el.text || '');
    const ruler   = _getRuler();

    // Apply styles matching the no-feature, no-wrap engine
    applyToNode(ruler, { ...el, text: content, textWrap: el.textWrap });
    ruler.style.fontSize   = (el.fontSize || 14) + 'px';
    ruler.style.lineHeight = el.lineHeight || 1.5;
    ruler.textContent      = content;

    const rect = ruler.getBoundingClientRect();
    const lines = content.split('\n');

    return {
      width:  Math.ceil(rect.width),
      height: Math.ceil(rect.height),
      lines,
    };
  }

  /**
   * Split text into lines that fit within maxWidth, respecting explicit
   * newlines. Does NOT use the browser wrap engine — measures each word
   * manually using measureText.
   *
   * Only meaningful when el.textWrap === true.
   *
   * @param {object} el
   * @param {string} text
   * @param {number} maxWidth - pixels
   * @returns {string[]}
   */
  function splitLines(el, text, maxWidth) {
    const hardLines = text.split('\n');
    const result    = [];

    const measure = /** Measure str. Returns width from measureText. */ (str) => measureText({ ...el, text: str, textWrap: false }).width;

    for (const hard of hardLines) {
      if (!hard) { result.push(''); continue; }

      const words = hard.split(' ');
      let line    = '';

      for (const word of words) {
        const candidate = line ? line + ' ' + word : word;
        if (measure(candidate) <= maxWidth) {
          line = candidate;
        } else {
          if (line) result.push(line);
          // Word wider than maxWidth? Push it as-is (single-word overflow)
          line = word;
        }
      }
      if (line) result.push(line);
    }

    return result;
  }

  // ── Axis UI helpers ────────────────────────────────────────────────────────

  /**
   * Return the list of known axis tags for a given font family string.
   * @param {string} fontFamily
   * @returns {string[]}
   */
  function getAxesForFamily(fontFamily) {
    const family = (fontFamily || '').split(',')[0].trim().replace(/['"]/g, '');
    return VARIABLE_FONT_AXES[family] || [];
  }

  /**
   * Human-readable labels for common axis tags.
   */
  const AXIS_LABELS = {
    wght: 'Weight',
    wdth: 'Width',
    ital: 'Italic',
    slnt: 'Slant',
    opsz: 'Optical Size',
    GRAD: 'Grade',
    CASL: 'Casual',
    CRSV: 'Cursive',
    MONO: 'Monospace',
    SOFT: 'Softness',
    WONK: 'Wonky',
  };

  /**
   * Typical min/max ranges for common axes.
   */
  const AXIS_RANGES = {
    wght: [100, 900, 1],
    wdth: [50, 200, 1],
    ital: [0, 1, 0.1],
    slnt: [-15, 0, 0.5],
    opsz: [8, 144, 1],
    GRAD: [-200, 150, 1],
    CASL: [0, 1, 0.1],
    CRSV: [0, 1, 0.1],
    MONO: [0, 1, 0.1],
    SOFT: [0, 100, 1],
    WONK: [0, 1, 1],
  };

  /**
   * Get [min, max, step] for an axis tag.
   * @param {string} tag
   * @returns {[number, number, number]}
   */
  function getAxisRange(tag) {
    return AXIS_RANGES[tag] || [0, 100, 1];
  }

  /**
   * Get a human-readable label for an axis tag.
   * @param {string} tag
   * @returns {string}
   */
  function getAxisLabel(tag) {
    return AXIS_LABELS[tag] || tag;
  }

  // ── Codegen helpers ────────────────────────────────────────────────────────

  /**
   * Generate the CSS declarations for text engine styles.
   * Used by codegen.js when exporting text elements.
   *
   * @param {object} el
   * @returns {string[]} - Array of CSS declaration strings (no semicolons)
   */
  function toCSS(el) {
    const lines = [];

    lines.push(`font-family: ${el.fontFamily || 'Inter, system-ui'}`);
    lines.push(`font-size: ${el.fontSize || 14}px`);
    lines.push(`font-weight: ${el.fontWeight || 400}`);
    if (el.lineHeight && el.lineHeight !== 1.5) lines.push(`line-height: ${el.lineHeight}`);
    if (el.letterSpacing) lines.push(`letter-spacing: ${el.letterSpacing}px`);
    if (el.textColor)     lines.push(`color: ${el.textColor}`);
    if (el.textAlign && el.textAlign !== 'left') lines.push(`text-align: ${el.textAlign}`);

    // No OpenType features
    lines.push('font-feature-settings: "kern" 0, "liga" 0, "calt" 0');

    // Variable font axes
    const variation = buildVariationSettings(el);
    if (variation !== 'normal') lines.push(`font-variation-settings: ${variation}`);

    // No wrapping engine
    lines.push(el.textWrap === true ? 'white-space: pre-wrap' : 'white-space: pre');
    lines.push('word-break: normal');
    lines.push('overflow-wrap: normal');

    return lines;
  }

  // ── Init ───────────────────────────────────────────────────────────────────

  /** Initialize the supplied value. */
  function init() {
    loadDefaultVariableFonts();
  }

  // ── Export ─────────────────────────────────────────────────────────────────

  global.TextEngine = {
    init,
    buildVariationSettings,
    applyToNode,
    loadVariableFont,
    loadDefaultVariableFonts,
    measureText,
    splitLines,
    getAxesForFamily,
    getAxisRange,
    getAxisLabel,
    toCSS,
    VARIABLE_FONT_AXES,
    AXIS_LABELS,
    AXIS_RANGES,
  };

})(window);