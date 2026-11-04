/* studio-typography.js — Magazine typography: fonts, spacing, wrap, AI rewrite */
(/** Initialize the studio typography module in its private scope. */ function (global) {
  'use strict';

  const TEXT_TYPES = [
    'headline', 'subhead', 'body', 'pullquote', 'caption', 'pagenum', 'masthead',
    'byline', 'dateline', 'deck', 'sidebar', 'folio', 'kicker', 'credit',
  ];

  const DISPLAY_CONDENSED = "'Bebas Neue', Impact, sans-serif";
  const DISPLAY_DIDOT = "'Bodoni Moda', Didot, Georgia, serif";
  const FONT_STYLESHEET = 'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Bodoni+Moda:opsz,wght@6..96,500;6..96,700&family=Fraunces:ital,opsz,wght@0,9..144,300;1,9..144,300&family=Geist:wght@300;400;500;600&display=swap';

  const BUILTIN_FONTS = [
    { id: 'geist', label: 'Geist', stack: 'Geist, system-ui, sans-serif' },
    { id: 'bebas', label: 'Bebas Neue', stack: DISPLAY_CONDENSED },
    { id: 'bodoni', label: 'Bodoni Moda', stack: DISPLAY_DIDOT },
    { id: 'fraunces', label: 'Fraunces', stack: 'Fraunces, Georgia, serif' },
    { id: 'georgia', label: 'Georgia', stack: 'Georgia, Times New Roman, serif' },
    { id: 'helvetica', label: 'Helvetica Neue', stack: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
    { id: 'times', label: 'Times', stack: '"Times New Roman", Times, serif' },
    { id: 'courier', label: 'Courier', stack: '"Courier New", Courier, monospace' },
    { id: 'playfair', label: 'Playfair Display', stack: '"Playfair Display", Georgia, serif' },
    { id: 'lora', label: 'Lora', stack: 'Lora, Georgia, serif' },
  ];

  const FONT_PAIRINGS = [
    { id: 'editorial', label: 'Editorial classic', headline: 'Fraunces, Georgia, serif', body: 'Geist, system-ui, sans-serif' },
    { id: 'newspaper', label: 'Newspaper', headline: '"Playfair Display", Georgia, serif', body: 'Georgia, Times New Roman, serif' },
    { id: 'modern', label: 'Modern sans', headline: 'Geist, system-ui, sans-serif', body: 'Geist, system-ui, sans-serif' },
    { id: 'literary', label: 'Literary serif', headline: 'Lora, Georgia, serif', body: 'Lora, Georgia, serif' },
    { id: 'zine', label: 'Indie zine', headline: '"Helvetica Neue", Helvetica, Arial, sans-serif', body: 'Georgia, Times New Roman, serif' },
  ];

  const OPENTYPE_PRESETS = [
    { id: '', label: 'Default' },
    { id: 'liga', label: 'Ligatures', value: '"liga" 1, "clig" 1' },
    { id: 'smcp', label: 'Small caps', value: '"smcp" 1' },
    { id: 'onum', label: 'Oldstyle figures', value: '"onum" 1' },
    { id: 'swash', label: 'Swash', value: '"swsh" 1' },
  ];

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** Resolve the API base URL used by this module’s requests. Returns the value selected by the condition. */
  function apiBase() {
    const h = global.location && global.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return 'http://localhost:3001';
    const m = global.document && global.document.querySelector('meta[name="more-api"]');
    return m ? m.content : 'http://localhost:3001';
  }

  /** Compute auth headers. Returns headers. */
  function authHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    const token = global.localStorage && global.localStorage.getItem('more_api_token');
    if (token) headers.Authorization = 'Bearer ' + token;
    return headers;
  }

  /** Check whether text block. */
  function isTextBlock(b) {
    return b && TEXT_TYPES.indexOf(b.type) >= 0;
  }

  /** Normalize typo fields. Returns b. */
  function normalizeTypoFields(b) {
    if (!b) return b;
    if (b.kerning == null) b.kerning = 0;
    if (b.columnCount == null) b.columnCount = 1;
    if (b.paragraphSpacing == null) b.paragraphSpacing = 0;
    if (b.hyphenate == null) b.hyphenate = false;
    if (b.textVertical == null) b.textVertical = false;
    if (b.textOnPath == null) b.textOnPath = null;
    if (b.textWrap == null) b.textWrap = false;
    if (b.wrapMargin == null) b.wrapMargin = 12;
    if (b.openTypeFeatures == null) b.openTypeFeatures = '';
    if (b.fontKerning == null) b.fontKerning = 'auto';
    if (b.spellCheck == null) b.spellCheck = true;
    if (b.textStrokeWidth == null) b.textStrokeWidth = 0;
    if (b.textStrokeColor == null) b.textStrokeColor = '#ffffff';
    if (b.textShadowBlur == null) b.textShadowBlur = 0;
    if (b.textShadowX == null) b.textShadowX = 0;
    if (b.textShadowY == null) b.textShadowY = 0;
    if (b.textShadowColor == null) b.textShadowColor = '#ffffff';
    if (b.fontStretch == null) b.fontStretch = 'normal';
    if (b.textNoWrap == null) b.textNoWrap = false;
    return b;
  }

  /** Compute text effect css. Returns parts. */
  function textEffectCss(rb) {
    const parts = [];
    const stroke = Number(rb.textStrokeWidth) || 0;
    if (stroke > 0) {
      parts.push('-webkit-text-stroke:' + stroke + 'px ' + (rb.textStrokeColor || '#ffffff'));
      parts.push('paint-order:stroke fill');
    }
    const blur = Number(rb.textShadowBlur) || 0;
    const sx = Number(rb.textShadowX) || 0;
    const sy = Number(rb.textShadowY) || 0;
    if (blur || sx || sy) {
      parts.push('text-shadow:' + sx + 'px ' + sy + 'px ' + blur + 'px ' + (rb.textShadowColor || '#ffffff'));
    }
    if (rb.fontStretch && rb.fontStretch !== 'normal') parts.push('font-stretch:' + rb.fontStretch);
    if (rb.textNoWrap) parts.push('white-space:nowrap', 'word-break:normal');
    return parts;
  }

  /** Resolve typo. Returns the result of normalizeTypoFields. */
  function resolveTypo(b, doc) {
    if (!b) return b;
    const rb = global.StudioData && doc
      ? StudioData.resolveBlockProps(b, doc)
      : b;
    return normalizeTypoFields(rb);
  }

  /** Compute font list. Returns the result of BUILTIN_FONTS.concat. */
  function fontList(doc) {
    const custom = (doc && doc.customFonts) || [];
    return BUILTIN_FONTS.concat(custom);
  }

  /** Compute custom font face css. Returns the result of doc.customFonts.map.join. */
  function customFontFaceCss(doc) {
    if (!doc || !doc.customFonts || !doc.customFonts.length) return '';
    return doc.customFonts.map(/** Complete doc.customFonts.map; run replace. */ function (f) {
      return '@font-face{font-family:"' + (f.family || f.label).replace(/"/g, '') + '";src:url("' + f.dataUrl + '");font-display:swap;}';
    }).join('\n');
  }

  /** Compute inject custom fonts. */
  function injectCustomFonts(doc) {
    if (!doc || !global.document) return;
    let style = global.document.getElementById('studio-custom-fonts');
    if (!style) {
      style = global.document.createElement('style');
      style.id = 'studio-custom-fonts';
      global.document.head.appendChild(style);
    }
    style.textContent = customFontFaceCss(doc);
  }

  /** Register custom font. Returns entry. */
  function registerCustomFont(doc, name, dataUrl) {
    if (!doc) return null;
    if (!doc.customFonts) doc.customFonts = [];
    const label = (name || 'Custom font').replace(/\.(woff2?|ttf|otf)$/i, '').trim() || 'Custom font';
    const stack = "'" + label.replace(/'/g, '') + "', sans-serif";
    const entry = { id: 'custom-' + Date.now().toString(36), label: label, stack: stack, dataUrl: dataUrl };
    doc.customFonts.push(entry);
    injectCustomFonts(doc);
    return entry;
  }

  /** Compute total letter spacing. */
  function totalLetterSpacing(rb) {
    const tracking = rb.letterSpacing || 0;
    const kerning = rb.kerning || 0;
    return tracking + kerning;
  }

  /** Open type css. Returns the value selected by the condition. */
  function openTypeCss(rb) {
    if (!rb.openTypeFeatures) return '';
    const preset = OPENTYPE_PRESETS.find(/** Match p.id to rb.open type features. */ function (p) { return p.id === rb.openTypeFeatures; });
    const val = preset && preset.value ? preset.value : rb.openTypeFeatures;
    return val ? 'font-feature-settings:' + val + ';font-variant-ligatures:common-ligatures;' : '';
  }

  /** Compute typography css. Returns the result of parts.join. */
  function typographyCss(rb, doc) {
    rb = resolveTypo(rb, doc);
    const parts = [
      'font-size:' + (rb.fontSize || 14) + 'px',
      'font-family:' + (rb.fontFamily || 'Geist, system-ui, sans-serif'),
      'font-weight:' + (rb.fontWeight || 400),
      'font-style:' + (rb.fontStyle || 'normal'),
      'letter-spacing:' + totalLetterSpacing(rb) + 'px',
      'font-kerning:' + (rb.fontKerning || 'auto'),
      'color:' + (rb.color || '#111827'),
      'text-align:' + (rb.align || 'left'),
      'line-height:' + (rb.lineHeight || 1.4),
    ];
    if (rb.uppercase) parts.push('text-transform:uppercase');
    if (rb.textVertical) parts.push('writing-mode:vertical-rl', 'text-orientation:mixed');
    if (rb.columnCount > 1) {
      parts.push('column-count:' + rb.columnCount, 'column-gap:24px');
    }
    if (rb.hyphenate) {
      parts.push('hyphens:auto', '-webkit-hyphens:auto');
    }
    if (rb.align === 'justify') {
      parts.push('text-align:justify', 'text-align-last:left');
    }
    const ot = openTypeCss(rb);
    if (ot) parts.push(ot);
    textEffectCss(rb).forEach(/** Collect this entry in parts. */ function (part) { parts.push(part); });
    return parts.join(';');
  }

  /** Compute typography classes. Returns the result of c.join. */
  function typographyClasses(rb) {
    const c = [];
    if (rb.dropcap) c.push('dropcap');
    if (rb.uppercase) c.push('uppercase');
    if (rb.textVertical) c.push('text-vertical');
    if (rb.columnCount > 1) c.push('text-columns');
    if (rb.hyphenate) c.push('text-hyphenate');
    if (rb.textWrap) c.push('text-wrap-around');
    if (rb.textOnPath) c.push('text-on-path');
    return c.join(' ');
  }

  /** Format paragraphs. Returns the result of paras.map.join. */
  function formatParagraphs(text, spacing, escFn) {
    const e = escFn || esc;
    const paras = String(text || '').split(/\n\n+/);
    if (paras.length <= 1 && !spacing) return e(text || '');
    const gap = spacing || 0;
    return paras.map(/** Complete paras.map; run e. */ function (p, i) {
      const margin = i < paras.length - 1 ? 'margin:0 0 ' + gap + 'px 0;' : 'margin:0;';
      return '<p class="studio-para" style="' + margin + 'white-space:pre-wrap;">' + e(p) + '</p>';
    }).join('');
  }

  /** Render text on path. */
  function renderTextOnPath(rb) {
    const pid = 'tp-' + (rb.id || 'x');
    const w = rb.width || 200;
    const h = rb.height || 80;
    const d = rb.textOnPath || ('M 8,' + (h / 2) + ' L ' + (w - 8) + ',' + (h / 2));
    return '<svg class="text-on-path-svg" width="100%" height="100%" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' +
      '<defs><path id="' + pid + '" d="' + esc(d) + '" fill="none"/></defs>' +
      '<text fill="' + esc(rb.color || '#111827') + '" font-size="' + (rb.fontSize || 14) + '" ' +
      'font-family="' + esc(rb.fontFamily || 'Geist, sans-serif') + '" font-weight="' + (rb.fontWeight || 400) + '">' +
      '<textPath href="#' + pid + '" startOffset="2%">' + esc(rb.text || 'Text on path') + '</textPath></text></svg>';
  }

  /** Compute wrap padding. Returns an object containing top, right, bottom, left. */
  function computeWrapPadding(b, pageBlocks) {
    if (!b || !b.textWrap || !pageBlocks) return null;
    const margin = b.wrapMargin != null ? b.wrapMargin : 12;
    const bx1 = b.x;
    const by1 = b.y;
    const bx2 = b.x + b.width;
    const by2 = b.y + b.height;
    let padTop = 0;
    let padRight = 0;
    let padBottom = 0;
    let padLeft = 0;
    pageBlocks.forEach(/** Update padTop, padBottom, padLeft from pageBlocks. */ function (ob) {
      if (!ob || ob.id === b.id || ob.type === 'divider') return;
      if (ob.type !== 'image' && ob.type !== 'shape') return;
      const ox1 = ob.x;
      const oy1 = ob.y;
      const ox2 = ob.x + ob.width;
      const oy2 = ob.y + ob.height;
      if (ox2 <= bx1 || ox1 >= bx2 || oy2 <= by1 || oy1 >= by2) return;
      const cx = (ox1 + ox2) / 2;
      const cy = (oy1 + oy2) / 2;
      const tcx = (bx1 + bx2) / 2;
      const tcy = (by1 + by2) / 2;
      if (cy < tcy) padTop = Math.max(padTop, oy2 - by1 + margin);
      else padBottom = Math.max(padBottom, by2 - oy1 + margin);
      if (cx < tcx) padLeft = Math.max(padLeft, ox2 - bx1 + margin);
      else padRight = Math.max(padRight, bx2 - ox1 + margin);
    });
    if (!padTop && !padRight && !padBottom && !padLeft) return null;
    return { top: padTop, right: padRight, bottom: padBottom, left: padLeft };
  }

  /** Wrap padding style. */
  function wrapPaddingStyle(pad) {
    if (!pad) return '';
    return 'padding:' + pad.top + 'px ' + pad.right + 'px ' + pad.bottom + 'px ' + pad.left + 'px;';
  }

  /** Compute css url. */
  function cssUrl(src) {
    return 'url("' + String(src == null ? '' : src).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '")';
  }

  /** Wrap exclusions html. Returns the result of parts.join. */
  function wrapExclusionsHtml(b, pageBlocks) {
    if (!b || !b.textWrap || !pageBlocks) return '';
    const margin = b.wrapMargin != null ? b.wrapMargin : 12;
    const parts = [];
    pageBlocks.forEach(/** Update shape from pageBlocks. */ function (ob) {
      if (!ob || ob.id === b.id || ob.layerHidden) return;
      if (ob.type !== 'image' && ob.type !== 'shape') return;
      const ox1 = ob.x || 0;
      const oy1 = ob.y || 0;
      const ox2 = ox1 + (ob.width || 0);
      const oy2 = oy1 + (ob.height || 0);
      const bx1 = b.x || 0;
      const by1 = b.y || 0;
      const bx2 = bx1 + (b.width || 0);
      const by2 = by1 + (b.height || 0);
      if (ox2 <= bx1 || ox1 >= bx2 || oy2 <= by1 || oy1 >= by2) return;
      const relX = ox1 - bx1;
      const relY = oy1 - by1;
      const floatSide = (ox1 + ox2) / 2 < (bx1 + bx2) / 2 ? 'left' : 'right';
      let shape = 'inset(0 round 0)';
      if (ob.type === 'image' && ob.src) shape = cssUrl(ob.src);
      else if (ob.shapeKind === 'ellipse') shape = 'ellipse(50% 50%)';
      const edge = floatSide === 'left'
        ? 'margin-left:' + relX + 'px;margin-right:' + margin + 'px;'
        : 'margin-right:' + Math.max(0, (b.width || 0) - (relX + (ob.width || 0))) + 'px;margin-left:' + margin + 'px;';
      parts.push('<span class="studio-wrap-exclude" aria-hidden="true" style="float:' + floatSide +
        ';width:' + (ob.width || 0) + 'px;height:' + (ob.height || 0) + 'px;shape-outside:' + shape +
        ';shape-margin:' + margin + 'px;margin-top:' + relY + 'px;' + edge + '"></span>');
    });
    return parts.join('');
  }

  /** Render text content. Returns the value selected by the condition. */
  function renderTextContent(b, doc, pageBlocks) {
    const rb = resolveTypo(b, doc);
    if (rb.textOnPath) return renderTextOnPath(rb);
    const exclusions = wrapExclusionsHtml(rb, pageBlocks);
    const inner = formatParagraphs(rb.text, rb.paragraphSpacing, esc);
    const html='<div class="text-flow">' + exclusions + inner + '</div>';
    return global.StudioTextMaterials?StudioTextMaterials.wrap(rb,html):html;
  }

  /** Apply font pairing. */
  function applyFontPairing(doc, pairingId, page) {
    const pair = FONT_PAIRINGS.find(/** Match p.id to pairing id. */ function (p) { return p.id === pairingId; });
    if (!pair || !page) return false;
    (page.blocks || []).forEach(/** Update b.fontFamily from the current entry. */ function (b) {
      if (!isTextBlock(b)) return;
      if (b.type === 'headline' || b.type === 'masthead' || b.type === 'pullquote') {
        b.fontFamily = pair.headline;
      } else if (b.type === 'body' || b.type === 'caption' || b.type === 'deck' || b.type === 'byline') {
        b.fontFamily = pair.body;
      }
    });
    return true;
  }

  /** Compute path from shape. */
  function pathFromShape(shape) {
    if (!shape || shape.type !== 'shape' || !global.StudioShapes) return null;
    const b = StudioShapes.normalizeShapeBlock(shape);
    const w = b.width || 100;
    const h = b.height || 100;
    if (b.pathData) return b.pathData;
    if (b.shapeKind === 'ellipse') {
      return 'M ' + (w / 2) + ',0 A ' + (w / 2) + ',' + (h / 2) + ' 0 1,1 ' + (w / 2) + ',' + h + ' A ' + (w / 2) + ',' + (h / 2) + ' 0 1,1 ' + (w / 2) + ',0';
    }
    if (b.shapeKind === 'line' || b.shapeKind === 'arrow') {
      return 'M 4,' + (h / 2) + ' L ' + (w - 4) + ',' + (h / 2);
    }
    return 'M 8,' + (h * 0.7) + ' Q ' + (w / 2) + ',8 ' + (w - 8) + ',' + (h * 0.7);
  }

  /** Compute ai rewrite. Returns the result of trim. Performs a network request and writes the HTTP response. */
  async function aiRewrite(text, mode) {
    const instruction = mode === 'shorten'
      ? 'Shorten this magazine copy while keeping the tone and key facts.'
      : mode === 'expand'
        ? 'Expand this magazine copy with vivid detail suitable for a feature article.'
        : mode === 'headline'
          ? 'Rewrite as a compelling magazine headline (max 12 words). Return only the headline.'
          : 'Rewrite this magazine/editorial text for clarity and flow. Return only the rewritten text.';
    const res = await fetch(apiBase() + '/ai/messages', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({
        max_tokens: 2048,
        system: 'You are an expert magazine editor. Return only the rewritten text — no quotes, labels, or markdown.',
        messages: [{ role: 'user', content: instruction + '\n\n---\n' + text }],
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(/** Handle a rejected ai rewrite operation. */ function () { return {}; });
      throw new Error(err.error || 'AI rewrite failed');
    }
    const data = await res.json();
    return (data.text || '').trim();
  }

  /** Open spell modal. */
  function openSpellModal(text, onApply) {
    const overlay = global.document.createElement('div');
    overlay.className = 'studio-spell-overlay';
    overlay.innerHTML =
      '<div class="studio-spell-modal">' +
      '<div class="studio-spell-head"><strong>Spell check</strong><button type="button" class="studio-spell-close">×</button></div>' +
      '<p class="studio-spell-hint">Misspelled words are underlined. Edit below, then apply.</p>' +
      '<div class="studio-spell-editor" contenteditable="true" spellcheck="true"></div>' +
      '<div class="studio-spell-actions">' +
      '<button type="button" class="tb-btn studio-spell-cancel">Cancel</button>' +
      '<button type="button" class="tb-btn primary studio-spell-apply">Apply</button>' +
      '</div></div>';
    global.document.body.appendChild(overlay);
    const editor = overlay.querySelector('.studio-spell-editor');
    editor.textContent = text || '';
    /** Close the supplied value. */
    function close() { overlay.remove(); }
    overlay.querySelector('.studio-spell-close').addEventListener('click', close);
    overlay.querySelector('.studio-spell-cancel').addEventListener('click', close);
    overlay.querySelector('.studio-spell-apply').addEventListener('click', /** Handle click for overlay.querySelector; run onApply and close. */ function () {
      if (onApply) onApply(editor.innerText || editor.textContent || '');
      close();
    });
    overlay.addEventListener('click', /** Handle click for overlay; run close. */ function (e) { if (e.target === overlay) close(); });
    requestAnimationFrame(/** Defer editor.focus until this scheduled callback. */ function () { editor.focus(); });
  }

  /** Compute typography tools. Returns an array. */
  function typographyTools() {
    return [
      {
        id: 'typo-text-box',
        label: 'Text box',
        category: 'Typography',
        desc: 'Place a body text frame on the page.',
        run: /** Compute run. */ async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const nb = global.StudioData.createBlock('body', {
            x: 56, y: 160, width: page.width - 112, height: 280,
            zIndex: global.StudioData.nextZIndex(page),
          });
          page.blocks.push(nb);
          ctx.selectBlock(nb.id);
          ctx.commit();
        },
      },
      {
        id: 'typo-vertical',
        label: 'Vertical text',
        category: 'Typography',
        desc: 'Toggle vertical writing mode on selected text.',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b || !isTextBlock(b)) { ctx.toast('Select a text block.'); return; }
          b.textVertical = !b.textVertical;
          ctx.commit();
        },
      },
      {
        id: 'typo-on-path',
        label: 'Text on path',
        category: 'Typography',
        desc: 'Flow selected text along a shape path (select a shape first).',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b) { ctx.toast('Select a text or shape block.'); return; }
          if (b.type === 'shape') {
            const path = pathFromShape(b);
            const nb = global.StudioData.createBlock('headline', {
              x: b.x, y: b.y, width: b.width, height: b.height,
              text: 'Text along path', textOnPath: path,
              zIndex: global.StudioData.nextZIndex(ctx.page()),
            });
            ctx.page().blocks.push(nb);
            ctx.selectBlock(nb.id);
            ctx.commit();
            return;
          }
          if (!isTextBlock(b)) { ctx.toast('Select text or a shape.'); return; }
          b.textOnPath = b.textOnPath
            ? null
            : ('M 8,' + (b.height * 0.65) + ' Q ' + (b.width / 2) + ',12 ' + (b.width - 8) + ',' + (b.height * 0.65));
          ctx.commit();
        },
      },
      {
        id: 'typo-font-picker',
        label: 'Font picker',
        category: 'Typography',
        desc: 'Choose a font for the selected text block.',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b || !isTextBlock(b)) { ctx.toast('Select a text block.'); return; }
          const fonts = fontList(ctx.doc);
          const labels = fonts.map(/** Complete fonts.map. */ function (f, i) { return (i + 1) + '. ' + f.label; }).join('\n');
          const pick = await ctx.prompt('Font (enter number):\n' + labels, '1');
          if (!pick) return;
          const idx = parseInt(pick, 10) - 1;
          const font = fonts[idx] || fonts[0];
          if (!font) return;
          b.fontFamily = font.stack;
          ctx.commit();
          ctx.toast('Font: ' + font.label);
          if (global.moreSpine && moreSpine.recordFont) moreSpine.recordFont(font.stack);
          if (typeof ctx.openTextTab === 'function') ctx.openTextTab();
        },
      },
      {
        id: 'typo-font-pairing',
        label: 'Font pairing',
        category: 'Typography',
        desc: 'Apply a headline + body font pairing to this page.',
        run: /** Compute run. */ async function (ctx) {
          const labels = FONT_PAIRINGS.map(/** Complete FONT_PAIRINGS.map. */ function (p, i) { return (i + 1) + '. ' + p.label; }).join('\n');
          const pick = await ctx.prompt('Font pairing (enter number):\n' + labels, '1');
          if (!pick) return;
          const idx = parseInt(pick, 10) - 1;
          const pair = FONT_PAIRINGS[idx] || FONT_PAIRINGS[0];
          if (applyFontPairing(ctx.doc, pair.id, ctx.page())) {
            ctx.commit();
            ctx.toast('Applied pairing: ' + pair.label);
            if (global.moreSpine && moreSpine.recordFont) {
              if (pair.headline) moreSpine.recordFont(pair.headline);
              if (pair.body) moreSpine.recordFont(pair.body);
            }
          }
        },
      },
      {
        id: 'typo-tracking',
        label: 'Tracking (letter-spacing)',
        category: 'Typography',
        desc: 'Adjust letter-spacing on selected text.',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b || !isTextBlock(b)) { ctx.toast('Select a text block.'); return; }
          const v = await ctx.prompt('Tracking (px)', String(b.letterSpacing || 0));
          if (v == null) return;
          b.letterSpacing = parseFloat(v) || 0;
          ctx.commit();
        },
      },
      {
        id: 'typo-kerning',
        label: 'Kerning adjust',
        category: 'Typography',
        desc: 'Fine-tune kerning offset (added to tracking).',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b || !isTextBlock(b)) { ctx.toast('Select a text block.'); return; }
          const v = await ctx.prompt('Kerning offset (px)', String(b.kerning || 0));
          if (v == null) return;
          b.kerning = parseFloat(v) || 0;
          ctx.commit();
        },
      },
      {
        id: 'typo-leading',
        label: 'Leading (line height)',
        category: 'Typography',
        desc: 'Set line height multiplier on selected text.',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b || !isTextBlock(b)) { ctx.toast('Select a text block.'); return; }
          const v = await ctx.prompt('Leading (e.g. 1.55)', String(b.lineHeight || 1.4));
          if (v == null) return;
          b.lineHeight = parseFloat(v) || 1.4;
          ctx.commit();
        },
      },
      {
        id: 'typo-paragraph-spacing',
        label: 'Paragraph spacing',
        category: 'Typography',
        desc: 'Space between paragraphs (px).',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b || !isTextBlock(b)) { ctx.toast('Select a text block.'); return; }
          const v = await ctx.prompt('Paragraph spacing (px)', String(b.paragraphSpacing || 0));
          if (v == null) return;
          b.paragraphSpacing = parseInt(v, 10) || 0;
          ctx.commit();
        },
      },
      {
        id: 'typo-hyphenate',
        label: 'Hyphenation',
        category: 'Typography',
        desc: 'Toggle automatic hyphenation.',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b || !isTextBlock(b)) { ctx.toast('Select a text block.'); return; }
          b.hyphenate = !b.hyphenate;
          ctx.commit();
        },
      },
      {
        id: 'typo-justify',
        label: 'Justification',
        category: 'Typography',
        desc: 'Cycle alignment: left → center → right → justify.',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b || !isTextBlock(b)) { ctx.toast('Select a text block.'); return; }
          const order = ['left', 'center', 'right', 'justify'];
          const i = order.indexOf(b.align || 'left');
          b.align = order[(i + 1) % order.length];
          ctx.commit();
          ctx.toast('Align: ' + b.align);
        },
      },
      {
        id: 'typo-opentype',
        label: 'OpenType features',
        category: 'Typography',
        desc: 'Apply ligatures, small caps, or oldstyle figures.',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b || !isTextBlock(b)) { ctx.toast('Select a text block.'); return; }
          const labels = OPENTYPE_PRESETS.map(/** Complete OPENTYPE_PRESETS.map. */ function (p, i) { return (i + 1) + '. ' + p.label; }).join('\n');
          const pick = await ctx.prompt('OpenType preset:\n' + labels, '2');
          if (pick == null) return;
          const idx = parseInt(pick, 10) - 1;
          const preset = OPENTYPE_PRESETS[idx];
          if (preset) {
            b.openTypeFeatures = preset.id;
            ctx.commit();
            ctx.toast('OpenType: ' + preset.label);
          }
        },
      },
      {
        id: 'typo-text-wrap',
        label: 'Text wrap around objects',
        category: 'Typography',
        desc: 'Flow text around a cutout’s silhouette, or around a shape.',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b || !isTextBlock(b)) { ctx.toast('Select a text block.'); return; }
          b.textWrap = !b.textWrap;
          if (b.textWrap && b.wrapMargin == null) b.wrapMargin = 12;
          ctx.commit();
          ctx.toast(b.textWrap ? 'Text follows the silhouette' : 'Wrap off');
        },
      },
      {
        id: 'typo-spell',
        label: 'Spell check',
        category: 'Typography',
        desc: 'Review spelling in a check-as-you-type editor.',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b || !isTextBlock(b)) { ctx.toast('Select a text block.'); return; }
          openSpellModal(b.text || '', /** Complete openSpellModal; run ctx.commit and ctx.toast. */ function (next) {
            b.text = next;
            ctx.commit();
            ctx.toast('Spelling updates applied.');
          });
        },
      },
      {
        id: 'typo-ai-rewrite',
        label: 'AI rewrite assistant',
        category: 'Typography',
        desc: 'Rewrite selected text with AI (clarity, shorten, expand, headline).',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b || !isTextBlock(b)) { ctx.toast('Select a text block.'); return; }
          if (!b.text || !b.text.trim()) { ctx.toast('Add text first.'); return; }
          const mode = await ctx.prompt('Mode: rewrite | shorten | expand | headline', 'rewrite');
          if (!mode) return;
          ctx.toast('Rewriting with AI…');
          aiRewrite(b.text, mode.toLowerCase())
            .then(/** Continue the typography tools workflow after completion. */ function (next) {
              b.text = next;
              ctx.commit();
              ctx.toast('AI rewrite applied.');
            })
            .catch(/** Handle a rejected typography tools operation; run ctx.toast. */ function (err) {
              ctx.toast(err.message || 'AI failed');
            });
        },
      },
      {
        id: 'typo-font-upload',
        label: 'Upload font',
        category: 'Typography',
        desc: 'Add a custom font (woff, woff2, ttf, otf) to this document.',
        run: /** Compute run. */ async function (ctx) {
          const input = global.document.createElement('input');
          input.type = 'file';
          input.accept = '.woff,.woff2,.ttf,.otf,font/woff,font/woff2';
          input.onchange = /** Compute input.onchange. */ function () {
            const file = input.files && input.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = /** Compute reader.onload. */ function () {
              const entry = registerCustomFont(ctx.doc, file.name, reader.result);
              if (entry) {
                ctx.commit();
                ctx.toast('Font uploaded: ' + entry.label);
              }
            };
            reader.readAsDataURL(file);
          };
          input.click();
        },
      },
    ];
  }

  global.StudioTypography = {
    TEXT_TYPES: TEXT_TYPES,
    DISPLAY_CONDENSED: DISPLAY_CONDENSED,
    DISPLAY_DIDOT: DISPLAY_DIDOT,
    FONT_STYLESHEET: FONT_STYLESHEET,
    BUILTIN_FONTS: BUILTIN_FONTS,
    FONT_PAIRINGS: FONT_PAIRINGS,
    OPENTYPE_PRESETS: OPENTYPE_PRESETS,
    isTextBlock: isTextBlock,
    normalizeTypoFields: normalizeTypoFields,
    resolveTypo: resolveTypo,
    fontList: fontList,
    customFontFaceCss: customFontFaceCss,
    injectCustomFonts: injectCustomFonts,
    registerCustomFont: registerCustomFont,
    typographyCss: typographyCss,
    typographyClasses: typographyClasses,
    renderTextContent: renderTextContent,
    computeWrapPadding: computeWrapPadding,
    wrapExclusionsHtml: wrapExclusionsHtml,
    applyFontPairing: applyFontPairing,
    pathFromShape: pathFromShape,
    aiRewrite: aiRewrite,
    openSpellModal: openSpellModal,
    typographyTools: typographyTools,
    formatParagraphs: formatParagraphs,
    totalLetterSpacing: totalLetterSpacing,
  };
})(typeof window !== 'undefined' ? window : globalThis);
