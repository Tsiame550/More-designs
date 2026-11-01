/* megstudio-ecosystem.js — Phase 10: template marketplace, shared kits, library sync */
(function (global) {
  'use strict';

  const MARKETPLACE_KEY = 'megstudio_marketplace_favorites';
  const TEAM_KITS_KEY = 'megstudio_team_brand_kits';

  const MARKETPLACE_TEMPLATES = [
    { id: 'daily', label: 'Daily tabloid', category: 'Newspaper', preset: 'daily', desc: 'Front page + inside spread for dailies.' },
    { id: 'feature', label: 'Feature magazine', category: 'Magazine', preset: 'feature', desc: 'Cover, TOC, and photo spreads.' },
    { id: 'newsletter', label: 'Newsletter', category: 'Newsletter', preset: 'newsletter', desc: 'Email-style multi-section layout.' },
    { id: 'classifieds', label: 'Classifieds special', category: 'Newspaper', preset: 'daily', pagePreset: 'classifieds', desc: 'Classified ads grid page.' },
    { id: 'breaking', label: 'Breaking news', category: 'Newspaper', preset: 'daily', pagePreset: 'breaking', desc: 'Dark live-update layout.' },
    { id: 'annual', label: 'Annual report', category: 'Corporate', preset: 'feature', desc: 'Charts, tables, and executive summary.' },
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function loadJson(key, fallback) {
    try {
      const raw = global.localStorage && global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveJson(key, data) {
    if (!global.localStorage) return;
    global.localStorage.setItem(key, JSON.stringify(data));
  }

  function normalizeEcosystemDoc(doc) {
    if (!doc) return doc;
    if (!doc.ecosystem) doc.ecosystem = {};
    if (!Array.isArray(doc.ecosystem.libraryRefs)) doc.ecosystem.libraryRefs = [];
    if (doc.ecosystem.marketplaceId == null) doc.ecosystem.marketplaceId = '';
    return doc;
  }

  function marketplaceTemplate(id) {
    return MARKETPLACE_TEMPLATES.find(function (t) { return t.id === id; });
  }

  function applyMarketplaceTemplate(doc, templateId) {
    normalizeEcosystemDoc(doc);
    const tpl = marketplaceTemplate(templateId);
    if (!tpl || !global.MegstudioData) return false;
    MegstudioData.applyTemplateToDocument(doc, tpl.preset);
    if (tpl.pagePreset && global.MegstudioNewspaper) {
      if (tpl.pagePreset === 'classifieds') MegstudioNewspaper.addClassifiedsPage(doc);
      else if (tpl.pagePreset === 'breaking') {
        doc.pages.push(MegstudioData.createPage('Breaking', 'breaking', doc.format || 'news'));
      }
    }
    doc.ecosystem.marketplaceId = tpl.id;
    return true;
  }

  function exportBrandKitJson(doc) {
    if (!global.MegstudioBrand) return '';
    const kit = MegstudioBrand.kitFromDoc(doc, doc.brandKit && doc.brandKit.label ? doc.brandKit.label : 'Exported kit');
    return JSON.stringify(kit, null, 2);
  }

  function importBrandKitJson(doc, json) {
    if (!global.MegstudioBrand) return false;
    try {
      const kit = typeof json === 'string' ? JSON.parse(json) : json;
      MegstudioBrand.applyBrandKit(doc, kit);
      const team = loadJson(TEAM_KITS_KEY, []);
      if (kit.id && !team.some(function (k) { return k.id === kit.id; })) {
        team.push({ id: kit.id, label: kit.label, exportedAt: new Date().toISOString() });
        saveJson(TEAM_KITS_KEY, team);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function toggleFavorite(templateId) {
    const favs = loadJson(MARKETPLACE_KEY, []);
    const i = favs.indexOf(templateId);
    if (i >= 0) favs.splice(i, 1);
    else favs.push(templateId);
    saveJson(MARKETPLACE_KEY, favs);
    return favs;
  }

  function listTeamKits() {
    const saved = global.MegstudioBrand ? MegstudioBrand.allBrandKits() : [];
    const meta = loadJson(TEAM_KITS_KEY, []);
    return saved.map(function (k) {
      const team = meta.find(function (m) { return m.id === k.id; });
      return Object.assign({}, k, { teamShared: !!team });
    });
  }

  function ecosystemTools() {
    return [
      {
        id: 'eco-marketplace',
        label: 'Template marketplace',
        category: 'Ecosystem',
        desc: 'Apply a curated starter template (daily, feature, newsletter…).',
        run: async function (ctx) {
          const list = MARKETPLACE_TEMPLATES.map(function (t, i) {
            return (i + 1) + '. ' + t.label + ' — ' + t.desc;
          }).join('\n');
          const pick = await ctx.prompt('Choose template number:\n' + list, '1');
          if (!pick) return;
          const idx = parseInt(pick, 10) - 1;
          const tpl = MARKETPLACE_TEMPLATES[idx];
          if (!tpl) { ctx.toast('Invalid choice'); return; }
          if (!await MoreDialog.confirm('Replace current layout with "' + tpl.label + '"?')) return;
          applyMarketplaceTemplate(ctx.doc, tpl.id);
          ctx.commit();
          ctx.toast('Applied: ' + tpl.label);
        },
      },
      {
        id: 'eco-favorite',
        label: 'Favorite template',
        category: 'Ecosystem',
        desc: 'Bookmark the current marketplace template ID.',
        run: async function (ctx) {
          normalizeEcosystemDoc(ctx.doc);
          const id = ctx.doc.ecosystem.marketplaceId || MARKETPLACE_TEMPLATES[0].id;
          const favs = toggleFavorite(id);
          ctx.toast('Favorites: ' + favs.length);
        },
      },
      {
        id: 'eco-export-kit',
        label: 'Export brand kit JSON',
        category: 'Ecosystem',
        desc: 'Download brand kit for sharing across team accounts.',
        run: async function (ctx) {
          const json = exportBrandKitJson(ctx.doc);
          if (!json) { ctx.toast('Brand module not loaded'); return; }
          const blob = new Blob([json], { type: 'application/json' });
          const a = global.document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = (ctx.fileName || 'brand-kit').replace(/[^\w\-]+/g, '-') + '-kit.json';
          a.click();
          ctx.toast('Brand kit exported');
        },
      },
      {
        id: 'eco-import-kit',
        label: 'Import brand kit JSON',
        category: 'Ecosystem',
        desc: 'Paste or load a shared brand kit JSON blob.',
        run: async function (ctx) {
          const raw = await ctx.prompt('Paste brand kit JSON');
          if (!raw) return;
          if (importBrandKitJson(ctx.doc, raw)) {
            ctx.commit();
            ctx.toast('Brand kit imported');
          } else {
            ctx.toast('Invalid brand kit JSON');
          }
        },
      },
      {
        id: 'eco-library-save',
        label: 'Save block to library',
        category: 'Ecosystem',
        desc: 'Push the selected frame to your dashboard Library.',
        run: async function (ctx) {
          const b = ctx.selectedBlock && ctx.selectedBlock();
          if (!b) { ctx.toast('Select a block first.'); return; }
          if (ctx.saveLibraryBlock) {
            ctx.saveLibraryBlock(b);
          } else {
            ctx.toast('Save the file and use dashboard Library.');
          }
        },
      },
      {
        id: 'eco-team-kits',
        label: 'Team brand kits',
        category: 'Ecosystem',
        desc: 'List saved and team-shared brand kits.',
        run: async function (ctx) {
          const kits = listTeamKits();
          ctx.toast(kits.length + ' brand kit(s) available');
        },
      },
    ];
  }

  if (global.MegstudioData) {
    const orig = MegstudioData.normalizeDocument;
    MegstudioData.normalizeDocument = function (doc) {
      orig(doc);
      normalizeEcosystemDoc(doc);
      return doc;
    };
  }

  global.MegstudioEcosystem = {
    MARKETPLACE_TEMPLATES: MARKETPLACE_TEMPLATES,
    normalizeEcosystemDoc: normalizeEcosystemDoc,
    marketplaceTemplate: marketplaceTemplate,
    applyMarketplaceTemplate: applyMarketplaceTemplate,
    exportBrandKitJson: exportBrandKitJson,
    importBrandKitJson: importBrandKitJson,
    toggleFavorite: toggleFavorite,
    listTeamKits: listTeamKits,
    ecosystemTools: ecosystemTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
