/**
 * writer/brand.js — Apply Spine brand kits to Writer styles / page chrome.
 */
const WriterBrand = (/** Initialize the brand module in its private scope. */ () => {
  'use strict';

  /** Compute pick. */
  function pick(obj, keys) {
    if (!obj) return '';
    for (let i = 0; i < keys.length; i++) {
      const v = obj[keys[i]];
      if (v != null && String(v).trim()) return String(v).trim();
    }
    return '';
  }

  /** Normalize kit. Returns an object containing id, label, colors, fonts, extra. */
  function normalizeKit(kit) {
    if (!kit) return null;
    const colors = Object.assign({}, kit.colors || {});
    const fonts = Object.assign({}, kit.fonts || {});
    const extra = kit.extra || {};
    return {
      id: kit.id || '',
      label: kit.label || kit.name || 'Brand',
      colors: {
        headline: pick(colors, ['headline', 'text', 'textPrimary', 'primary', 'ink']) || '#111827',
        body: pick(colors, ['body', 'textSecondary', 'muted', 'inkMuted']) || '#374151',
        accent: pick(colors, ['accent', 'brand', 'secondary', 'link']) || '#1D4ED8',
        pageBg: pick(colors, ['pageBg', 'surface', 'background', 'bg', 'paper']) || '#ffffff',
      },
      fonts: {
        headline: pick(fonts, ['headline', 'heading', 'display', 'title']) || 'Georgia, serif',
        body: pick(fonts, ['body', 'paragraph', 'text', 'ui']) || 'Inter, sans-serif',
      },
      extra: extra,
    };
  }

  /** Ensure spine. Returns doc. */
  function ensureSpine(doc) {
    if (!doc || typeof doc !== 'object') return doc;
    if (!('brandKitId' in doc)) doc.brandKitId = null;
    if (!Array.isArray(doc.assetIds)) doc.assetIds = [];
    if (!Array.isArray(doc.libraryRefs)) doc.libraryRefs = [];
    if (!doc.brandKit || typeof doc.brandKit !== 'object') doc.brandKit = { id: '', label: '' };
    return doc;
  }

  /** Compute style by id. */
  function styleById(doc, id) {
    return (doc.styles || []).find(/** Match s.id to id. */ function (s) { return s.id === id; }) || null;
  }

  /** Apply kit. */
  function applyKit(doc, rawKit, opts) {
    opts = opts || {};
    if (!doc || !rawKit) return false;
    ensureSpine(doc);
    const kit = normalizeKit(rawKit);
    if (!kit) return false;

    const soft = !!opts.soft;
    const normal = styleById(doc, 'normal');
    const h1 = styleById(doc, 'h1');
    const h2 = styleById(doc, 'h2');
    const h3 = styleById(doc, 'h3');

    if (normal) {
      if (kit.fonts.body) normal.fontFamily = kit.fonts.body;
      if (!soft && kit.colors.body) normal.color = kit.colors.body;
    }
    [h1, h2, h3].forEach(/** Update st.fontFamily, st.color from the current entry. */ function (st) {
      if (!st) return;
      if (kit.fonts.headline) st.fontFamily = kit.fonts.headline;
      if (!soft && kit.colors.headline) st.color = kit.colors.headline;
    });

    if (!doc.pageSetup) doc.pageSetup = {};
    if (kit.colors.pageBg) doc.pageSetup.background = kit.colors.pageBg;

    if (!soft) {
      const M = typeof WriterModel !== 'undefined' ? WriterModel : null;
      if (M && M.setChromeText && kit.label) {
        const cur = M.headerText(doc);
        if (!cur || cur === 'more' || cur === (doc.brandKit && doc.brandKit.label)) {
          M.setChromeText(doc, 'header', kit.label.toUpperCase().slice(0, 40));
        }
      }
    }

    doc.brandKitId = kit.id || null;
    doc.brandKit = { id: kit.id || '', label: kit.label || 'Brand' };
    doc.brandPalette = {
      label: kit.label || 'Brand',
      colors: kit.colors,
      fonts: kit.fonts,
    };

    if (typeof moreSpine !== 'undefined') {
      if (moreSpine.recordColor) {
        Object.keys(kit.colors).forEach(/** Apply moreSpine.recordColor to this entry. */ function (k) { moreSpine.recordColor(kit.colors[k]); });
      }
      if (moreSpine.recordFont) {
        Object.keys(kit.fonts).forEach(/** Apply moreSpine.recordFont to this entry. */ function (k) { if (kit.fonts[k]) moreSpine.recordFont(kit.fonts[k]); });
      }
    }
    return true;
  }

  /** Compute list kits. Returns an array. */
  async function listKits() {
    if (typeof moreSpine === 'undefined' || !moreSpine.listBrandKits) return [];
    try {
      const remote = await moreSpine.listBrandKits({ mine: 1 });
      return Array.isArray(remote) ? remote.map(normalizeKit).filter(Boolean) : [];
    } catch (_) {
      return [];
    }
  }

  /** Resolve kit. */
  async function resolveKit(id) {
    if (!id) return null;
    if (typeof moreSpine !== 'undefined' && moreSpine.getBrandKit) {
      try {
        const remote = await moreSpine.getBrandKit(id);
        if (remote) return normalizeKit(remote);
      } catch (_) { /* fall through */ }
    }
    const kits = await listKits();
    return kits.find(/** Match k.id to id. */ function (k) { return k.id === id; }) || null;
  }

  /** Compute hydrate on open. Returns the result of applyKit. */
  async function hydrateOnOpen(doc) {
    ensureSpine(doc);
    const id = doc.brandKitId || (doc.brandKit && doc.brandKit.id) || '';
    if (!id) {
      if (typeof moreSpine !== 'undefined' && moreSpine.getWorkspaceDefaultKit) {
        try {
          const def = await moreSpine.getWorkspaceDefaultKit();
          if (def && def.id) return applyKit(doc, def, { soft: true });
        } catch (_) { /* ignore */ }
      }
      return false;
    }
    const kit = await resolveKit(id);
    if (!kit) return false;
    return applyKit(doc, kit, { soft: true });
  }

  /** Track asset. */
  function trackAsset(doc, assetId) {
    ensureSpine(doc);
    if (!assetId) return;
    if (doc.assetIds.indexOf(assetId) < 0) doc.assetIds.push(assetId);
  }

  // ── Palette, tokens, drift ────────────────────────────────────────────────

  /** The kit currently applied to the document (colors + fonts), or null. */
  function palette(doc) {
    const p = doc && doc.brandPalette;
    if (!p || !p.colors) return null;
    return { label: p.label || (doc.brandKit && doc.brandKit.label) || 'Brand', colors: p.colors, fonts: p.fonts || {} };
  }

  /** Compute norm color. Returns s. */
  function normColor(c) {
    let s = String(c || '').trim().toLowerCase();
    if (!s) return '';
    const m = s.match(/^#([0-9a-f]{3})$/);
    if (m) s = '#' + m[1].split('').map(/** Combine ch and ch. */ function (ch) { return ch + ch; }).join('');
    const rgb = s.match(/^rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (rgb) {
      s = '#' + [rgb[1], rgb[2], rgb[3]].map(/** Select a bounded part of. */ function (n) { return ('0' + Number(n).toString(16)).slice(-2); }).join('');
    }
    return s;
  }

  /** Compute first family. Returns the result of String.split.replace.trim. */
  function firstFamily(stack) {
    return String(stack || '').split(',')[0].replace(/["']/g, '').trim();
  }

  /** Compute same family. */
  function sameFamily(a, b) {
    return firstFamily(a).toLowerCase() === firstFamily(b).toLowerCase();
  }

  const NEUTRALS = ['#000000', '#ffffff', '#111827', '#374151', '#6b7280', '#9ca3af', '#d1d5db', '#e5e7eb', '#f3f4f6', '#f9fafb'];

  /** CSS custom properties for the kit, consumed by export.toCss and the live page. */
  function tokens(doc) {
    const kit = palette(doc);
    const out = {};
    if (!kit) return out;
    out['--wr-brand-headline'] = kit.colors.headline || '#111827';
    out['--wr-brand-body'] = kit.colors.body || '#374151';
    out['--wr-brand-accent'] = kit.colors.accent || '#1D4ED8';
    out['--wr-brand-page-bg'] = kit.colors.pageBg || '#ffffff';
    out['--wr-font-headline'] = kit.fonts.headline || 'Georgia, serif';
    out['--wr-font-body'] = kit.fonts.body || 'Inter, sans-serif';
    return out;
  }

  const SYSTEM_FAMILIES = ['georgia', 'serif', 'sans-serif', 'monospace', 'system-ui', 'arial', 'helvetica', 'times new roman', 'times', 'courier new', 'courier', 'verdana', 'tahoma', 'segoe ui', 'inter', 'ui-sans-serif', 'ui-serif', 'ui-monospace', 'cursive', 'fantasy', '-apple-system', 'blinkmacsystemfont'];

  /** Google Fonts stylesheet URL for every non-system family used by the styles. */
  function googleFontsHref(doc) {
    const fams = {};
    (doc && doc.styles || []).forEach(/** Update fams.f from the current entry. */ function (s) {
      const f = firstFamily(s && s.fontFamily);
      if (f && SYSTEM_FAMILIES.indexOf(f.toLowerCase()) < 0) fams[f] = true;
    });
    const kit = palette(doc);
    if (kit) {
      [kit.fonts.headline, kit.fonts.body].forEach(/** Update fams.f from the current entry. */ function (st) {
        const f = firstFamily(st);
        if (f && SYSTEM_FAMILIES.indexOf(f.toLowerCase()) < 0) fams[f] = true;
      });
    }
    const names = Object.keys(fams);
    if (!names.length) return '';
    return 'https://fonts.googleapis.com/css2?' + names.map(/** Complete names.map; run encodeURIComponent. */ function (n) {
      return 'family=' + encodeURIComponent(n).replace(/%20/g, '+') + ':wght@400;600;700';
    }).join('&') + '&display=swap';
  }

  /**
   * Colors and fonts used in the document that are not part of the applied kit.
   * Each hit names the block so the ship gate can jump to it.
   */
  function drift(doc) {
    const kit = palette(doc);
    if (!kit) return [];
    const okColors = {};
    Object.keys(kit.colors).forEach(/** Update okColors from Object.keys. */ function (k) { okColors[normColor(kit.colors[k])] = true; });
    NEUTRALS.forEach(/** Update okColors.c from NEUTRALS. */ function (c) { okColors[c] = true; });
    const okFonts = [kit.fonts.headline, kit.fonts.body].filter(Boolean);
    const fontOk = /** Compute font ok. */ function (f) { return !f || okFonts.some(/** Compute same family. */ function (k) { return sameFamily(k, f); }); };
    const hits = [];
    (doc.styles || []).forEach(/** Apply normColor and fontOk to this entry. */ function (s) {
      if (!s) return;
      if (s.color && !okColors[normColor(s.color)]) hits.push({ kind: 'color', where: 'style', styleId: s.id, value: s.color });
      if (s.fontFamily && !fontOk(s.fontFamily)) hits.push({ kind: 'font', where: 'style', styleId: s.id, value: s.fontFamily });
    });
    (doc.content || []).forEach(/** Apply fontOk and normColor to this entry. */ function (b) {
      if (!b) return;
      if (b.fontFamily && !fontOk(b.fontFamily)) hits.push({ kind: 'font', where: 'block', blockId: b.id, value: b.fontFamily });
      if (b.color && !okColors[normColor(b.color)]) hits.push({ kind: 'color', where: 'block', blockId: b.id, value: b.color });
      (b.marks || []).forEach(/** Apply normColor to this entry. */ function (m) {
        if (m && m.type === 'color' && m.color && !okColors[normColor(m.color)]) {
          hits.push({ kind: 'color', where: 'mark', blockId: b.id, value: m.color });
        }
      });
      if (b.type === 'table') {
        ['headerBg', 'borderColor', 'stripeBg', 'headerColor'].forEach(/** Apply normColor to this entry. */ function (k) {
          if (b[k] && !okColors[normColor(b[k])]) hits.push({ kind: 'color', where: 'table', blockId: b.id, value: b[k] });
        });
      }
    });
    return hits;
  }

  /**
   * One-click "apply kit": re-applies the palette to styles and folds every
   * off-kit color/font in the content back onto the kit (accent for inline
   * colors, headline/body fonts by block kind). Mutates `doc`; returns hit count.
   */
  function conform(doc) {
    const kit = palette(doc);
    if (!kit) return 0;
    const hits = drift(doc);
    if (!hits.length) return 0;
    applyKit(doc, { id: doc.brandKitId || (doc.brandKit && doc.brandKit.id) || '', label: kit.label, colors: kit.colors, fonts: kit.fonts }, { soft: false });
    const byId = {};
    (doc.content || []).forEach(/** Update byId from the current entry. */ function (b) { if (b && b.id) byId[b.id] = b; });
    hits.forEach(/** Apply forEach to this entry. */ function (h) {
      const b = h.blockId ? byId[h.blockId] : null;
      if (!b) return;
      if (h.where === 'block' && h.kind === 'font') delete b.fontFamily;
      if (h.where === 'block' && h.kind === 'color') delete b.color;
      if (h.where === 'mark') {
        (b.marks || []).forEach(/** Update m.color from the current entry. */ function (m) { if (m && m.type === 'color' && m.color === h.value) m.color = kit.colors.accent; });
      }
      if (h.where === 'table') {
        ['headerBg', 'borderColor', 'stripeBg', 'headerColor'].forEach(/** Update b.k from the current entry. */ function (k) {
          if (b[k] === h.value) b[k] = k === 'headerColor' ? kit.colors.headline : (k === 'headerBg' ? kit.colors.accent : kit.colors.body);
        });
      }
    });
    return hits.length;
  }

  return {
    normalizeKit, ensureSpine, applyKit, listKits, resolveKit, hydrateOnOpen, trackAsset,
    palette, tokens, drift, conform, googleFontsHref, normColor, firstFamily, NEUTRALS,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterBrand = WriterBrand;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterBrand;
