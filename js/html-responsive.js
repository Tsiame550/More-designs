/**
 * html-responsive.js — Simple responsive overrides for live HTML templates.
 * Per data-sv-edit id × tablet/mobile → CSS @media, injected at canvas/preview/export.
 * Desktop = authored HTML; overrides never rewrite rawPageHtml.
 */
'use strict';

const HtmlResponsive = (function () {
  const STYLE_ID = 'more-html-responsive';

  const PROP_KEYS = ['hide', 'maxWidth', 'fontSize', 'flexDirection', 'padding', 'textAlign'];

  function _clone(obj) {
    try { return JSON.parse(JSON.stringify(obj || {})); }
    catch (_) { return {}; }
  }

  function _bps() {
    if (typeof State !== 'undefined' && State.get) {
      return State.get('breakpoints') || [];
    }
    return [
      { id: 'desktop', name: 'Desktop', width: 1440 },
      { id: 'tablet', name: 'Tablet', width: 768 },
      { id: 'mobile', name: 'Mobile', width: 390 },
    ];
  }

  function overrideBpIds() {
    return _bps()
      .filter(function (b) { return b && b.id && b.id !== 'desktop' && b.width; })
      .map(function (b) { return b.id; });
  }

  function bpMeta(bpId) {
    return _bps().find(function (b) { return b && b.id === bpId; }) || null;
  }

  function getMap() {
    if (typeof State === 'undefined' || !State.get) return {};
    return _clone(State.get('htmlResponsive') || {});
  }

  function setMap(map, opts) {
    if (typeof State === 'undefined') return;
    const next = _clone(map);
    // Drop empty bp buckets / empty element patches
    Object.keys(next).forEach(function (bp) {
      const bucket = next[bp];
      if (!bucket || typeof bucket !== 'object') {
        delete next[bp];
        return;
      }
      Object.keys(bucket).forEach(function (eid) {
        const ov = bucket[eid];
        if (!ov || !Object.keys(ov).length) delete bucket[eid];
      });
      if (!Object.keys(bucket).length) delete next[bp];
    });
    State.set('htmlResponsive', next);
    const pg = State.getActivePage && State.getActivePage();
    if (pg) pg.htmlResponsive = _clone(next);
    if (typeof State.markDirty === 'function') State.markDirty();
    if (!(opts && opts.silent)) {
      if (typeof Canvas !== 'undefined' && Canvas.invalidatePassthrough) {
        Canvas.invalidatePassthrough();
      }
      if (typeof CanvasPreview !== 'undefined' && CanvasPreview.syncNow) {
        CanvasPreview.syncNow();
      }
    }
  }

  function getOverride(editId, bpId) {
    const map = getMap();
    const bucket = map[bpId] || {};
    return _clone(bucket[String(editId)] || {});
  }

  function setOverride(editId, bpId, patch) {
    if (!editId || !bpId || bpId === 'desktop') return;
    const map = getMap();
    if (!map[bpId]) map[bpId] = {};
    const key = String(editId);
    const merged = Object.assign({}, map[bpId][key] || {}, patch || {});
    // Normalize / drop empties
    PROP_KEYS.forEach(function (k) {
      if (!(k in merged)) return;
      const v = merged[k];
      if (v === '' || v === null || v === undefined || v === false) delete merged[k];
      if (k === 'hide' && v === true) merged.hide = true;
    });
    if (!Object.keys(merged).length) {
      delete map[bpId][key];
    } else {
      map[bpId][key] = merged;
    }
    setMap(map);
  }

  function clearOverride(editId, bpId) {
    if (!editId || !bpId) return;
    const map = getMap();
    if (map[bpId]) {
      delete map[bpId][String(editId)];
      setMap(map);
    }
  }

  function _escIdent(id) {
    return String(id).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  }

  function _decls(ov) {
    if (!ov) return [];
    const lines = [];
    if (ov.hide) lines.push('display:none !important');
    if (ov.maxWidth != null && ov.maxWidth !== '' && !isNaN(Number(ov.maxWidth))) {
      lines.push('max-width:' + Number(ov.maxWidth) + 'px');
      lines.push('width:100%');
    }
    if (ov.fontSize != null && ov.fontSize !== '' && !isNaN(Number(ov.fontSize))) {
      lines.push('font-size:' + Number(ov.fontSize) + 'px');
    }
    if (ov.flexDirection === 'row' || ov.flexDirection === 'column') {
      lines.push('display:flex');
      lines.push('flex-direction:' + ov.flexDirection);
    }
    if (ov.padding && String(ov.padding).trim()) {
      lines.push('padding:' + String(ov.padding).trim());
    }
    if (ov.textAlign === 'left' || ov.textAlign === 'center' || ov.textAlign === 'right') {
      lines.push('text-align:' + ov.textAlign);
    }
    return lines;
  }

  /**
   * Build @media CSS from a map { tablet: { "12": { hide: true } }, ... }
   */
  function buildCss(map, breakpoints) {
    map = map || {};
    const bps = breakpoints || _bps();
    const targets = bps.filter(function (b) {
      return b && b.id && b.id !== 'desktop' && b.width && map[b.id] && Object.keys(map[b.id]).length;
    });
    if (!targets.length) return '';

    // Narrower breakpoints first so mobile can override tablet when both match
    targets.sort(function (a, b) { return Number(b.width) - Number(a.width); });

    let css = '/* more responsive overrides */\n';
    targets.forEach(function (bp) {
      const rules = [];
      const bucket = map[bp.id] || {};
      Object.keys(bucket).forEach(function (eid) {
        const decls = _decls(bucket[eid]);
        if (!decls.length) return;
        rules.push(
          '  [data-sv-edit="' + _escIdent(eid) + '"]{' + decls.join(';') + ';}'
        );
      });
      if (!rules.length) return;
      css += '@media (max-width:' + Number(bp.width) + 'px){\n' + rules.join('\n') + '\n}\n';
    });
    return css.trim() ? css : '';
  }

  function fingerprint(map) {
    try { return JSON.stringify(map || {}); }
    catch (_) { return ''; }
  }

  function stripInjected(html) {
    if (!html) return html;
    return String(html)
      .replace(new RegExp('<style[^>]*\\bid=["\']?' + STYLE_ID + '["\']?[^>]*>[\\s\\S]*?<\\/style>', 'gi'), '')
      .replace(new RegExp('<style[^>]*\\bid=' + STYLE_ID + '[^>]*>[\\s\\S]*?<\\/style>', 'gi'), '');
  }

  function injectCss(html, css) {
    if (!html) return html;
    let doc = stripInjected(html);
    if (!css || !String(css).trim()) return doc;
    const tag = '<style id="' + STYLE_ID + '">\n' + css + '\n</style>';
    if (/<\/head>/i.test(doc)) {
      return doc.replace(/<\/head>/i, tag + '\n</head>');
    }
    if (/<body[\s>]/i.test(doc)) {
      return doc.replace(/<body([^>]*)>/i, '<body$1>' + tag);
    }
    return tag + doc;
  }

  function injectIntoHtml(html, map, breakpoints) {
    const css = buildCss(map != null ? map : getMap(), breakpoints);
    return injectCss(html, css);
  }

  /** Inject using a page record or active State map. */
  function injectForPage(html, page) {
    let map = {};
    if (page && page.htmlResponsive) map = page.htmlResponsive;
    else if (typeof State !== 'undefined' && State.getActivePage) {
      const active = State.getActivePage();
      if (page && active && page.id === active.id) map = getMap();
      else if (!page) map = getMap();
      else map = (page && page.htmlResponsive) || {};
    }
    return injectIntoHtml(html, map);
  }

  function countOverrides(map) {
    map = map || getMap();
    let n = 0;
    Object.keys(map).forEach(function (bp) {
      n += Object.keys(map[bp] || {}).length;
    });
    return n;
  }

  return {
    STYLE_ID,
    PROP_KEYS,
    overrideBpIds,
    bpMeta,
    getMap,
    setMap,
    getOverride,
    setOverride,
    clearOverride,
    buildCss,
    fingerprint,
    stripInjected,
    injectCss,
    injectIntoHtml,
    injectForPage,
    countOverrides,
  };
})();

if (typeof window !== 'undefined') window.HtmlResponsive = HtmlResponsive;
