/* megstudio-workspace.js — Modes, merged categories, contextual tools */
(function (global) {
  'use strict';

  const MODES = {
    magazine: {
      id: 'magazine',
      label: 'Magazine',
      desc: 'Covers, features, TOC, print export',
      categories: ['Layout', 'Typography', 'Images', 'Magazine', 'Brand', 'Editorial', 'Workflow', 'Print', 'Data', 'Publish', 'Ecosystem'],
      hideToolIds: ['news-classifieds-page', 'news-ad-grid', 'ops-wire-rss', 'plat-schedule-wire'],
    },
    newspaper: {
      id: 'newspaper',
      label: 'Newspaper',
      desc: 'Wire, ads, classifieds, daily editions',
      categories: ['Layout', 'Typography', 'Images', 'Newspaper', 'Editorial', 'Workflow', 'Operations', 'Print', 'Publish'],
      hideToolIds: ['mag-cover', 'mag-toc', 'eco-marketplace', 'print-booklet'],
    },
    newsletter: {
      id: 'newsletter',
      label: 'Newsletter',
      desc: 'Digital-first, Readly publish, minimal print',
      categories: ['Layout', 'Typography', 'Images', 'Editorial', 'Data', 'Workflow', 'Publish'],
      hideToolIds: ['print-2up', 'print-booklet', 'printshop-export-2up', 'printshop-export-booklet', 'print-cmyk', 'mag-ad', 'news-ad-grid'],
    },
  };

  const DISPLAY_CATEGORIES = [
    'Layout', 'Typography', 'Images', 'Magazine', 'Newspaper', 'Editorial',
    'Workflow', 'Operations', 'Print', 'Data', 'Publish', 'Brand', 'Ecosystem',
  ];

  const CATEGORY_ALIASES = {
    'Layout Engine': 'Layout',
    Production: 'Print',
    Printshop: 'Print',
    Distribute: 'Publish',
    Text: 'Typography',
    Export: 'Publish',
  };

  const CONTEXTUAL = {
    headline: ['typo-tracking', 'typo-leading', 'editorial-headline-deck', 'find-replace'],
    subhead: ['typo-leading', 'typo-justify', 'find-replace'],
    body: ['columns-2', 'typo-hyphenate', 'typo-justify', 'flow-thread', 'typo-spell', 'find-replace'],
    deck: ['typo-leading', 'editorial-headline-deck'],
    caption: ['typo-leading', 'editorial-caption'],
    image: ['img-crop', 'img-mask', 'typo-text-wrap', 'img-compress', 'printshop-dpi'],
    chart: ['data-bar-chart', 'data-line-chart'],
    table: ['data-table', 'data-csv-table'],
    masthead: ['brand-apply', 'mag-header-footer'],
    pullquote: ['mag-pullquote', 'typo-tracking'],
    default_page: ['mag-preflight', 'workflow-page-approval', 'workflow-page-lock', 'print-safe-zone'],
  };

  const PRIMARY_ACTIONS = [
    { id: 'wf-insert', label: 'Insert', icon: '+', action: 'wf-insert' },
    { id: 'wf-styles', label: 'Styles', icon: 'Aa', action: 'open-styles', secondary: true },
    { id: 'wf-issue', label: 'Issue', icon: '№', action: 'open-issue-props', secondary: true },
  ];

  /** Kept for menus / tools — not always on the subbar */
  const SECONDARY_ACTIONS = [
    { id: 'wf-flow', label: 'Flow', icon: '↪', tool: 'flow-thread' },
    { id: 'wf-preflight', label: 'Preflight', icon: '✓', tool: 'mag-preflight' },
  ];

  function getMode(doc) {
    const m = doc && doc.publicationMode;
    return MODES[m] ? m : 'magazine';
  }

  function setMode(doc, modeId) {
    if (!doc || !MODES[modeId]) return doc;
    doc.publicationMode = modeId;
    return doc;
  }

  function displayCategory(raw) {
    return CATEGORY_ALIASES[raw] || raw;
  }

  function toolVisible(tool, doc) {
    if (!tool) return false;
    const mode = MODES[getMode(doc)];
    const cat = displayCategory(tool.category);
    if (mode.categories.indexOf(cat) < 0) return false;
    if (mode.hideToolIds && mode.hideToolIds.indexOf(tool.id) >= 0) return false;
    return true;
  }

  function filterTools(tools, doc, opts) {
    opts = opts || {};
    let list = (tools || []).filter(function (t) { return toolVisible(t, doc); });
    if (opts.category) {
      list = list.filter(function (t) { return displayCategory(t.category) === opts.category; });
    }
    if (opts.query) {
      const q = opts.query.toLowerCase();
      list = list.filter(function (t) {
        return (t.label + ' ' + t.desc + ' ' + displayCategory(t.category)).toLowerCase().indexOf(q) >= 0;
      });
    }
    return list;
  }

  function categoriesForDoc(doc) {
    const mode = MODES[getMode(doc)];
    return DISPLAY_CATEGORIES.filter(function (cat) {
      return mode.categories.indexOf(cat) >= 0;
    });
  }

  function contextualToolIds(doc, ctx) {
    const ids = [];
    const block = ctx && ctx.selectedBlock && ctx.selectedBlock();
    if (block && block.type && CONTEXTUAL[block.type]) {
      ids.push.apply(ids, CONTEXTUAL[block.type]);
    } else if (!block) {
      ids.push.apply(ids, CONTEXTUAL.default_page || []);
    }
    const tools = (ctx && (typeof ctx.allTools === 'function' ? ctx.allTools() : ctx.allTools)) || [];
    return ids.filter(function (id) {
      const t = tools.find(function (x) { return x.id === id; });
      return t && toolVisible(t, doc);
    });
  }

  function readlyBase() {
    if (global._READLY_ORIGIN) return String(global._READLY_ORIGIN).replace(/\/$/, '');
    return '';
  }

  function readlyHubPath(slug) {
    return '/readly/p/' + encodeURIComponent(slug);
  }

  function readlyReadPath(pub, editionSlug) {
    return '/readly/read/' + encodeURIComponent(pub) + '/' + encodeURIComponent(editionSlug);
  }

  function readlyHubUrl(slug, origin) {
    const base = (origin || location.origin || '').replace(/\/$/, '');
    return base + readlyHubPath(slug);
  }

  function readlyReadUrl(pub, editionSlug, origin) {
    const base = (origin || location.origin || '').replace(/\/$/, '');
    return base + readlyReadPath(pub, editionSlug);
  }

  global.MegstudioWorkspace = {
    MODES: MODES,
    DISPLAY_CATEGORIES: DISPLAY_CATEGORIES,
    PRIMARY_ACTIONS: PRIMARY_ACTIONS,
    SECONDARY_ACTIONS: SECONDARY_ACTIONS,
    getMode: getMode,
    setMode: setMode,
    displayCategory: displayCategory,
    toolVisible: toolVisible,
    filterTools: filterTools,
    categoriesForDoc: categoriesForDoc,
    contextualToolIds: contextualToolIds,
    readlyHubPath: readlyHubPath,
    readlyReadPath: readlyReadPath,
    readlyHubUrl: readlyHubUrl,
    readlyReadUrl: readlyReadUrl,
  };
})(typeof window !== 'undefined' ? window : globalThis);
