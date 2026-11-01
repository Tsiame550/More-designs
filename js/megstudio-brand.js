/* megstudio-brand.js — Phase 9: brand kits & publication identity */
(function (global) {
  'use strict';

  
  function megInspectPrompt(label, def, opts) {
    if (typeof global !== 'undefined' && global.MegstudioInspect && global.MegstudioInspect.prompt) {
      return global.MegstudioInspect.prompt(label, def, opts);
    }
    if (typeof window !== 'undefined' && window.MegstudioInspect && window.MegstudioInspect.prompt) {
      return window.MegstudioInspect.prompt(label, def, opts);
    }
    const p = (typeof global !== 'undefined' && global.prompt) || (typeof window !== 'undefined' && window.prompt);
    return Promise.resolve(p ? p(label, def != null ? def : '') : null);
  }
const STORAGE_KEY = 'megstudio_brand_kits';

  const DEFAULT_KITS = [
    {
      id: 'classic-herald',
      label: 'Classic Herald',
      theme: 'classic',
      mastheadText: 'THE DAILY HERALD',
      colors: { headline: '#111827', body: '#374151', accent: '#000000', pageBg: '#ffffff' },
      fonts: { headline: 'Fraunces, Georgia, serif', body: 'Geist, system-ui, sans-serif' },
    },
    {
      id: 'noir-weekly',
      label: 'Noir Weekly',
      theme: 'noir',
      mastheadText: 'MIDNIGHT EDITION',
      colors: { headline: '#f9fafb', body: '#d1d5db', accent: '#a78bfa', pageBg: '#0f0f0f' },
      fonts: { headline: 'Fraunces, Georgia, serif', body: 'Geist, system-ui, sans-serif' },
    },
    {
      id: 'warm-print',
      label: 'Warm Print Co.',
      theme: 'warm',
      mastheadText: 'THE GAZETTE',
      colors: { headline: '#292524', body: '#57534e', accent: '#b45309', pageBg: '#faf7f2' },
      fonts: { headline: 'Fraunces, Georgia, serif', body: 'Geist, system-ui, sans-serif' },
    },
  ];

  function loadSavedKits() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveKits(kits) {
    if (!global.localStorage) return;
    global.localStorage.setItem(STORAGE_KEY, JSON.stringify(kits));
  }

  function allBrandKits() {
    const local = DEFAULT_KITS.concat(loadSavedKits());
    return local;
  }

  /** Async: merge server spine kits with local defaults (spine kits first). */
  async function allBrandKitsAsync() {
    const local = allBrandKits();
    if (!global.moreSpine || !moreSpine.listBrandKits) return local;
    try {
      const remote = await moreSpine.listBrandKits();
      if (!remote || !remote.length) return local;
      const mapped = remote.map(function (k) {
        return {
          id: k.id,
          label: k.label,
          theme: (k.extra && k.extra.theme) || 'classic',
          mastheadText: (k.extra && k.extra.mastheadText) || '',
          issue: (k.extra && k.extra.issue) || {},
          textStyles: (k.extra && k.extra.textStyles) || [],
          colors: k.colors || {},
          fonts: k.fonts || {},
          custom: true,
          fromSpine: true,
        };
      });
      const ids = new Set(mapped.map(function (k) { return k.id; }));
      return mapped.concat(local.filter(function (k) { return !ids.has(k.id); }));
    } catch (_) {
      return local;
    }
  }

  function normalizeBrandDoc(doc) {
    if (!doc) return doc;
    if (!doc.brandKit) doc.brandKit = { id: '', label: '' };
    if (doc.brandKitId == null || doc.brandKitId === '') {
      doc.brandKitId = doc.brandKit.id || null;
    } else if (!doc.brandKit.id) {
      doc.brandKit.id = doc.brandKitId;
    }
    if (doc.brandKitId && doc.brandKit.id && doc.brandKitId !== doc.brandKit.id) {
      // Envelope id wins when both are set differently
      doc.brandKit.id = doc.brandKitId;
    }
    return doc;
  }

  function mapSpineKit(kit) {
    if (!kit) return null;
    const colors = Object.assign({}, kit.colors || {});
    if (!colors.pageBg && colors.surface) colors.pageBg = colors.surface;
    if (!colors.headline && (colors.text || colors.textPrimary)) {
      colors.headline = colors.text || colors.textPrimary;
    }
    if (!colors.body && colors.textSecondary) colors.body = colors.textSecondary;
    const fonts = Object.assign({}, kit.fonts || {});
    if (!fonts.headline && fonts.heading) fonts.headline = fonts.heading;
    if (!fonts.body && fonts.heading) fonts.body = fonts.heading;
    return {
      id: kit.id,
      label: kit.label,
      theme: (kit.extra && kit.extra.theme) || kit.theme || 'classic',
      mastheadText: (kit.extra && kit.extra.mastheadText) || kit.mastheadText || '',
      issue: (kit.extra && kit.extra.issue) || kit.issue || {},
      textStyles: (kit.extra && kit.extra.textStyles) || kit.textStyles || [],
      colors: colors,
      fonts: fonts,
      custom: true,
      fromSpine: !!kit.fromSpine || !String(kit.id || '').startsWith('custom-'),
    };
  }

  async function resolveKitById(id) {
    if (!id) return null;
    if (global.moreSpine && moreSpine.getBrandKit) {
      try {
        const remote = await moreSpine.getBrandKit(id);
        if (remote) return mapSpineKit(Object.assign({ fromSpine: true }, remote));
      } catch (_) { /* fall through */ }
    }
    const kits = await allBrandKitsAsync();
    return kits.find(function (k) { return k.id === id; }) || null;
  }

  /**
   * On open: resolve brandKitId from the save envelope and soft-hydrate
   * identity (theme / text styles / page bg). Block-level colors stay unless
   * soft is false (manual Apply uses full apply).
   */
  async function hydrateOnOpen(doc, opts) {
    opts = opts || {};
    if (!doc) return false;
    normalizeBrandDoc(doc);
    const id = doc.brandKitId || (doc.brandKit && doc.brandKit.id) || '';
    if (!id) return false;
    const kit = await resolveKitById(id);
    if (!kit) {
      doc.brandKitId = id;
      if (!doc.brandKit.id) doc.brandKit.id = id;
      return false;
    }
    const soft = opts.soft !== false;
    return applyBrandKit(doc, kit, { soft: soft });
  }

  async function applyWorkspaceDefaultIfNeeded(doc) {
    if (!doc) return false;
    normalizeBrandDoc(doc);
    if (doc.brandKitId || (doc.brandKit && doc.brandKit.id)) return false;
    if (!global.moreSpine || !moreSpine.getWorkspaceDefaultKit) return false;
    try {
      const remote = await moreSpine.getWorkspaceDefaultKit();
      if (!remote || !remote.id) return false;
      const kit = await resolveKitById(remote.id) || mapSpineKit(remote);
      if (!kit) return false;
      return applyBrandKit(doc, kit, { soft: true });
    } catch (_) {
      return false;
    }
  }

  function kitFromDoc(doc, label) {
    normalizeBrandDoc(doc);
    const theme = (global.MegstudioData && MegstudioData.THEMES || []).find(function (t) {
      return t.id === (doc.theme || 'classic');
    }) || { headline: '#111827', body: '#374151', accent: '#000000', pageBg: '#ffffff' };
    const styles = doc.textStyles || [];
    const headlineStyle = styles.find(function (s) { return /headline|display|title/i.test(s.name || ''); }) || styles[0];
    const bodyStyle = styles.find(function (s) { return /body|text|paragraph/i.test(s.name || ''); }) || styles[1] || styles[0];
    const pageBg = (doc.pages && doc.pages[0] && doc.pages[0].background) || theme.pageBg || '#ffffff';
    return {
      id: 'custom-' + Date.now().toString(36),
      label: label || 'My brand',
      theme: doc.theme || 'classic',
      mastheadText: doc.mastheadText || '',
      issue: doc.issue ? JSON.parse(JSON.stringify(doc.issue)) : {},
      textStyles: doc.textStyles ? JSON.parse(JSON.stringify(doc.textStyles)) : [],
      colors: {
        headline: (headlineStyle && headlineStyle.color) || theme.headline || '#111827',
        body: (bodyStyle && bodyStyle.color) || theme.body || '#374151',
        accent: theme.accent || '#000000',
        pageBg: pageBg.startsWith('#') ? pageBg : (theme.pageBg || '#ffffff'),
      },
      fonts: {
        headline: (headlineStyle && headlineStyle.fontFamily) || 'Fraunces, Georgia, serif',
        body: (bodyStyle && bodyStyle.fontFamily) || 'Geist, system-ui, sans-serif',
      },
      custom: true,
    };
  }

  /** Active brand / theme palette for props chrome (colors + fonts). */
  function paletteFromDoc(doc) {
    normalizeBrandDoc(doc);
    if (doc.brandPalette && doc.brandPalette.colors) {
      return {
        source: 'kit',
        label: doc.brandPalette.label || (doc.brandKit && doc.brandKit.label) || 'Brand',
        colors: doc.brandPalette.colors,
        fonts: doc.brandPalette.fonts || {
          headline: 'Fraunces, Georgia, serif',
          body: 'Geist, system-ui, sans-serif',
        },
      };
    }
    const kitId = (doc.brandKit && doc.brandKit.id) || doc.brandKitId || '';
    const kits = allBrandKits();
    const kit = kitId ? kits.find(function (k) { return k.id === kitId; }) : null;
    if (kit && kit.colors) {
      return {
        source: 'kit',
        label: kit.label || 'Brand',
        colors: {
          headline: kit.colors.headline || '#111827',
          body: kit.colors.body || '#374151',
          accent: kit.colors.accent || '#000000',
          pageBg: kit.colors.pageBg || '#ffffff',
        },
        fonts: {
          headline: (kit.fonts && kit.fonts.headline) || 'Fraunces, Georgia, serif',
          body: (kit.fonts && kit.fonts.body) || 'Geist, system-ui, sans-serif',
        },
      };
    }
    const theme = (global.MegstudioData && MegstudioData.THEMES || []).find(function (t) {
      return t.id === (doc.theme || 'classic');
    }) || { id: 'classic', label: 'Classic', headline: '#111827', body: '#374151', accent: '#000000', pageBg: '#ffffff' };
    return {
      source: 'theme',
      label: theme.label || 'Theme',
      colors: {
        headline: theme.headline || '#111827',
        body: theme.body || '#374151',
        accent: theme.accent || '#000000',
        pageBg: theme.pageBg || '#ffffff',
      },
      fonts: {
        headline: 'Fraunces, Georgia, serif',
        body: 'Geist, system-ui, sans-serif',
      },
    };
  }

  function saveBrandKitFromDoc(doc, label) {
    const kit = kitFromDoc(doc, label);
    const saved = loadSavedKits();
    saved.unshift(kit);
    if (saved.length > 12) saved.length = 12;
    saveKits(saved);
    doc.brandKit = { id: kit.id, label: kit.label };
    // Dual-write to invisible spine (account-wide, cross-tool)
    if (global.moreSpine && moreSpine.saveBrandKit) {
      moreSpine.saveBrandKit({
        label: kit.label,
        colors: kit.colors || {},
        fonts: kit.fonts || {},
        logos: [],
        extra: {
          theme: kit.theme,
          mastheadText: kit.mastheadText,
          issue: kit.issue || {},
          textStyles: kit.textStyles || [],
        },
      }).then(function (remote) {
        if (remote && remote.id) {
          doc.brandKit = { id: remote.id, label: remote.label };
          if (kit.colors) {
            Object.keys(kit.colors).forEach(function (key) {
              if (moreSpine.recordColor) moreSpine.recordColor(kit.colors[key]);
            });
          }
        }
      }).catch(function () {});
    }
    return kit;
  }

  function applyBrandKit(doc, kit, opts) {
    if (!kit || !doc) return false;
    opts = opts || {};
    const soft = !!opts.soft;
    normalizeBrandDoc(doc);
    if (kit.theme) {
      if (soft) {
        doc.theme = kit.theme;
      } else if (global.MegstudioData) {
        MegstudioData.applyTheme(doc, kit.theme);
      }
    }
    if (kit.mastheadText) {
      doc.mastheadText = kit.mastheadText;
      if (doc.issue) doc.issue.publication = kit.mastheadText;
      if (!soft) {
        (doc.pages || []).forEach(function (p) {
          (p.blocks || []).forEach(function (b) {
            if (b.type === 'masthead') b.text = kit.mastheadText;
          });
        });
      }
    }
    if (kit.issue && doc.issue) Object.assign(doc.issue, kit.issue);
    if (Array.isArray(kit.textStyles) && kit.textStyles.length) {
      doc.textStyles = JSON.parse(JSON.stringify(kit.textStyles));
    }
    if (kit.colors) {
      (doc.pages || []).forEach(function (p) {
        if (kit.colors.pageBg) p.background = kit.colors.pageBg;
        if (soft) return;
        (p.blocks || []).forEach(function (b) {
          if (b.type === 'headline' || b.type === 'subhead' || b.type === 'masthead') {
            if (kit.colors.headline) b.color = kit.colors.headline;
            if (kit.fonts && kit.fonts.headline) b.fontFamily = kit.fonts.headline;
          } else if (b.type === 'body' || b.type === 'caption') {
            if (kit.colors.body) b.color = kit.colors.body;
            if (kit.fonts && kit.fonts.body) b.fontFamily = kit.fonts.body;
          } else if (b.type === 'pullquote' && kit.colors.accent) {
            b.color = kit.colors.accent;
          }
        });
      });
      if (global.moreSpine && moreSpine.recordColor) {
        Object.keys(kit.colors).forEach(function (key) {
          moreSpine.recordColor(kit.colors[key]);
        });
      }
    }
    if (kit.fonts && global.moreSpine && moreSpine.recordFont) {
      Object.keys(kit.fonts).forEach(function (key) {
        if (kit.fonts[key]) moreSpine.recordFont(kit.fonts[key]);
      });
    }
    doc.brandKit = { id: kit.id, label: kit.label };
    doc.brandKitId = kit.id || null;
    doc.brandPalette = {
      label: kit.label || 'Brand',
      colors: {
        headline: (kit.colors && kit.colors.headline) || '#111827',
        body: (kit.colors && kit.colors.body) || '#374151',
        accent: (kit.colors && kit.colors.accent) || '#000000',
        pageBg: (kit.colors && kit.colors.pageBg) || '#ffffff',
      },
      fonts: {
        headline: (kit.fonts && (kit.fonts.headline || kit.fonts.heading)) || 'Fraunces, Georgia, serif',
        body: (kit.fonts && kit.fonts.body) || 'Geist, system-ui, sans-serif',
      },
    };
    return true;
  }

  function openBrandKitPicker(doc, onApply) {
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    overlay.innerHTML =
      '<div class="meg-mag-modal"><div class="meg-mag-head"><strong>Brand kits</strong>' +
      '<button type="button" class="meg-mag-close">×</button></div>' +
      '<p class="meg-onboard-lead">Apply a saved publication identity — colors, masthead, and text styles.</p>' +
      '<div class="meg-brand-list"></div>' +
      '<div class="meg-mag-actions">' +
      '<button type="button" class="tb-btn meg-brand-save">Save current as kit</button>' +
      '<button type="button" class="tb-btn meg-mag-close-btn">Close</button></div></div>';
    global.document.body.appendChild(overlay);
    const brandList = overlay.querySelector('.meg-brand-list');
    if (window.moreLoad) moreLoad.pane(brandList, 'Loading kits…');
    else if (brandList) brandList.textContent = 'Loading…';

    function close() { overlay.remove(); }
    overlay.querySelectorAll('.meg-mag-close, .meg-mag-close-btn').forEach(function (b) {
      b.addEventListener('click', close);
    });
    overlay.querySelector('.meg-brand-save').addEventListener('click', async function () {
      const label = await megInspectPrompt('Brand kit name', doc.mastheadText || 'My publication');
      if (label == null) return;
      const kit = saveBrandKitFromDoc(doc, label.trim() || 'My brand');
      if (onApply) onApply('Saved: ' + kit.label);
      close();
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });

    function paintKits() {
    allBrandKitsAsync().then(function (kits) {
      const list = overlay.querySelector('.meg-brand-list');
      if (!list) return;
      list.innerHTML = kits.map(function (k) {
        return '<button type="button" class="meg-brand-row" data-kit="' + k.id + '">' +
          '<strong>' + k.label + '</strong><small>' + (k.mastheadText || k.theme || '') + '</small></button>';
      }).join('');
      list.querySelectorAll('[data-kit]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const kit = kits.find(function (k) { return k.id === btn.dataset.kit; });
          if (kit && applyBrandKit(doc, kit) && onApply) onApply(kit.label);
          close();
        });
      });
    }).catch(function (err) {
      const list = overlay.querySelector('.meg-brand-list');
      if (!list) return;
      const msg = window.moreLoad
        ? moreLoad.say((err && err.message) || 'Couldn’t load kits')
        : 'Couldn’t load kits. Try again.';
      if (window.moreLoad) moreLoad.failInline(list, { message: msg, retry: paintKits });
      else list.textContent = msg;
    });
    }
    paintKits();
  }

  function brandTools() {
    return [
      {
        id: 'brand-apply',
        label: 'Apply brand kit',
        category: 'Brand',
        desc: 'Load colors, masthead, and text styles from a saved kit.',
        run: async function (ctx) {
          openBrandKitPicker(ctx.doc, function (label) {
            ctx.commit();
            ctx.toast('Brand applied: ' + label);
          });
        },
      },
      {
        id: 'brand-save',
        label: 'Save brand kit',
        category: 'Brand',
        desc: 'Store this issue’s masthead, theme, and styles for future issues.',
        run: async function (ctx) {
          const label = await ctx.prompt('Brand kit name', ctx.doc.mastheadText || 'My publication');
          if (label == null) return;
          saveBrandKitFromDoc(ctx.doc, label.trim() || 'My brand');
          ctx.commit();
          ctx.toast('Brand kit saved');
        },
      },
      {
        id: 'brand-theme-sync',
        label: 'Sync theme to pages',
        category: 'Brand',
        desc: 'Re-apply the current theme colors across all pages.',
        run: async function (ctx) {
          if (!global.MegstudioData) return;
          MegstudioData.applyTheme(ctx.doc, ctx.doc.theme || 'classic');
          ctx.commit();
          ctx.toast('Theme synced to all pages');
        },
      },
    ];
  }

  if (global.MegstudioData) {
    const orig = MegstudioData.normalizeDocument;
    MegstudioData.normalizeDocument = function (doc) {
      orig(doc);
      normalizeBrandDoc(doc);
      return doc;
    };
  }

  global.MegstudioBrand = {
    DEFAULT_KITS: DEFAULT_KITS,
    allBrandKits: allBrandKits,
    allBrandKitsAsync: allBrandKitsAsync,
    normalizeBrandDoc: normalizeBrandDoc,
    kitFromDoc: kitFromDoc,
    paletteFromDoc: paletteFromDoc,
    saveBrandKitFromDoc: saveBrandKitFromDoc,
    applyBrandKit: applyBrandKit,
    hydrateOnOpen: hydrateOnOpen,
    applyWorkspaceDefaultIfNeeded: applyWorkspaceDefaultIfNeeded,
    resolveKitById: resolveKitById,
    openBrandKitPicker: openBrandKitPicker,
    brandTools: brandTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
