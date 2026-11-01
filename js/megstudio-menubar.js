/* megstudio-menubar.js — Mode-filtered, thinned module menus */
(function (global) {
  'use strict';

  /**
   * Structured menu groups. Only `primary` items are listed in the dropdown;
   * everything else lives in the Tools panel via panelAction.
   * `category` maps to MegstudioWorkspace.MODES[].categories.
   */
  const MENU_GROUPS = [
    {
      id: 'design',
      label: 'Design',
      sections: [
        {
          label: 'Layout',
          category: 'Layout',
          panelAction: 'open-layout',
          panelLabel: 'All layout tools…',
          items: [
            { tool: 'layout-master', label: 'Master page', primary: true },
            { tool: 'span-spread', label: 'Span the spread', primary: true },
            { tool: 'edit-editorial-grid', label: 'Column grid…' },
            { tool: 'layout-auto-paginate', label: 'Auto pagination', primary: true },
            { tool: 'layout-insert-section', label: 'Insert section', primary: true },
            { tool: 'layout-template', label: 'Layout template' },
            { tool: 'layout-overflow', label: 'Overflow detection' },
            { tool: 'layout-anchor', label: 'Anchoring' },
            { tool: 'layout-constraints', label: 'Constraints' },
            { tool: 'layout-auto-layout', label: 'Auto layout' },
            { tool: 'layout-responsive', label: 'Responsive scaling' },
            { tool: 'layout-link-component', label: 'Linked component' },
            { tool: 'layout-save-section', label: 'Save section' },
          ],
        },
        {
          label: 'Typography',
          category: 'Typography',
          panelAction: 'open-typography',
          panelLabel: 'All typography tools…',
          items: [
            { action: 'open-styles', label: 'Text styles', primary: true },
            { tool: 'typo-font-picker', label: 'Font picker', primary: true },
            { tool: 'find-replace', label: 'Find & replace', primary: true },
            { tool: 'typo-spell', label: 'Spell check', primary: true },
            { tool: 'typo-text-box', label: 'Text box' },
            { tool: 'typo-vertical', label: 'Vertical text' },
            { tool: 'typo-on-path', label: 'Text on path' },
            { tool: 'typo-font-pairing', label: 'Font pairing' },
            { tool: 'typo-font-upload', label: 'Upload font' },
            { tool: 'typo-tracking', label: 'Tracking' },
            { tool: 'typo-kerning', label: 'Kerning' },
            { tool: 'typo-leading', label: 'Leading' },
            { tool: 'typo-paragraph-spacing', label: 'Paragraph spacing' },
            { tool: 'style-dropcap', label: 'Drop cap' },
            { tool: 'columns-2', label: '2 columns' },
            { tool: 'toggle-baseline', label: 'Baseline grid' },
            { tool: 'typo-hyphenate', label: 'Hyphenation' },
            { tool: 'typo-justify', label: 'Justification' },
            { tool: 'typo-opentype', label: 'OpenType features' },
            { tool: 'typo-text-wrap', label: 'Wrap around silhouette' },
            { tool: 'typo-ai-rewrite', label: 'AI rewrite' },
          ],
        },
        {
          label: 'Images',
          category: 'Images',
          panelAction: 'open-images',
          panelLabel: 'All image tools…',
          items: [
            { action: 'open-assets', label: 'Asset library', primary: true },
            { tool: 'img-upload', label: 'Image upload', primary: true },
            { tool: 'img-crop', label: 'Crop', primary: true },
            { tool: 'img-mask', label: 'Masking' },
            { tool: 'img-bg-remove', label: 'Background remover' },
            { tool: 'img-edge-refine', label: 'Refine edge' },
            { tool: 'img-filters', label: 'Image filters' },
            { tool: 'img-brightness', label: 'Brightness' },
            { tool: 'img-contrast', label: 'Contrast' },
            { tool: 'img-saturation', label: 'Saturation' },
            { tool: 'img-blur', label: 'Blur' },
            { tool: 'img-shadow', label: 'Shadow' },
            { tool: 'img-corner-radius', label: 'Corner radius' },
            { tool: 'img-smart-fill', label: 'Smart fill' },
            { tool: 'img-ai-upscale', label: 'AI upscale' },
            { tool: 'img-auto-enhance', label: 'Auto enhance' },
            { tool: 'img-compress', label: 'Image compression' },
          ],
        },
        {
          label: 'Magazine',
          category: 'Magazine',
          panelAction: 'open-magazine',
          panelLabel: 'All magazine tools…',
          items: [
            { tool: 'mag-cover', label: 'Cover generator', primary: true },
            { tool: 'mag-toc', label: 'Table of contents', primary: true },
            { tool: 'mag-issue', label: 'Issue manager', primary: true },
            { tool: 'pdfx-desk', label: 'PDF/X-intent…', primary: true },
            { tool: 'rip-desk', label: 'RIP adjacency…', primary: true },
            { tool: 'pkg-desk', label: 'Press package…', primary: true },
            { tool: 'preflight-gate', label: 'Commercial preflight', primary: true },
            { tool: 'proof-checklist', label: 'Print proof checklist' },
            { tool: 'color-prepare-intent', label: 'Prepare print-intent' },
            { tool: 'color-report', label: 'Color / separation report' },
            { tool: 'mag-preflight', label: 'Print preflight' },
            { tool: 'mag-header-footer', label: 'Header / footer manager' },
            { tool: 'mag-page-numbers', label: 'Page numbering' },
            { tool: 'mag-column-flow', label: 'Column flow engine' },
            { tool: 'mag-pullquote', label: 'Pull quote' },
            { tool: 'mag-continuation', label: 'Article continuation' },
            { tool: 'mag-ad', label: 'Ad placement' },
          ],
        },
        {
          label: 'Brand',
          category: 'Brand',
          panelAction: 'open-brand',
          panelLabel: 'Brand tools…',
          items: [
            { tool: 'brand-apply', label: 'Apply brand kit', primary: true },
            { tool: 'brand-save', label: 'Save brand kit', primary: true },
            { tool: 'brand-theme-sync', label: 'Sync theme to pages', primary: true },
          ],
        },
      ],
    },
    {
      id: 'editorial',
      label: 'Editorial',
      sections: [
        {
          label: 'Editorial',
          category: 'Editorial',
          panelAction: 'open-editorial',
          panelLabel: 'All editorial tools…',
          items: [
            { tool: 'editorial-headline-deck', label: 'AI headline & deck', primary: true },
            { tool: 'editorial-caption', label: 'AI photo caption', primary: true },
            { tool: 'editorial-read-badge', label: 'Read-time badge', primary: true },
            { tool: 'editorial-sync-stats', label: 'Refresh read badges' },
            { tool: 'editorial-social-crop', label: 'Social crop export' },
          ],
        },
        {
          label: 'Newspaper',
          category: 'Newspaper',
          panelAction: 'open-newspaper',
          panelLabel: 'All newspaper tools…',
          items: [
            { tool: 'news-breaking', label: 'Breaking page', primary: true },
            { tool: 'news-wire', label: 'Wire brief', primary: true },
            { tool: 'news-classifieds-page', label: 'Classifieds page', primary: true },
            { tool: 'news-ad-grid', label: 'Ad booking grid', primary: true },
            { tool: 'news-classifieds-repair', label: 'Fix classifieds layout' },
            { tool: 'news-classified-ad', label: 'Classified listing' },
            { tool: 'news-obituary', label: 'Obituary block' },
          ],
        },
        {
          label: 'Workflow',
          category: 'Workflow',
          panelAction: 'open-workflow',
          panelLabel: 'All workflow tools…',
          items: [
            { tool: 'nr-desk', label: 'Newsroom desk', primary: true },
            { tool: 'nr-add-article', label: 'Add article' },
            { tool: 'nr-place-article', label: 'Place article on page' },
            { tool: 'workflow-add-comment', label: 'Pin comment' },
            { tool: 'workflow-page-approval', label: 'Cycle page approval', primary: true },
            { tool: 'workflow-page-lock', label: 'Lock / unlock page', primary: true },
            { tool: 'nr-role-cycle', label: 'Cycle newsroom role' },
            { tool: 'workflow-compare-snapshots', label: 'Compare snapshots' },
            { tool: 'workflow-resolve-all', label: 'Resolve page comments' },
          ],
        },
        {
          label: 'Operations',
          category: 'Operations',
          panelAction: 'open-operations',
          panelLabel: 'All operations tools…',
          items: [
            { tool: 'ops-wire-rss', label: 'Import wire RSS', primary: true },
            { tool: 'ops-edition', label: 'Edition schedule', primary: true },
            { tool: 'plat-schedule-publish', label: 'Run edition & publish', primary: true },
            { tool: 'plat-schedule-wire', label: 'Schedule wire ingest' },
            { tool: 'ops-ad-sync', label: 'Sync ad bookings' },
            { tool: 'ops-ad-book', label: 'Book ad slot' },
            { tool: 'ops-ad-apply', label: 'Apply booked ads' },
          ],
        },
      ],
    },
    {
      id: 'production',
      label: 'Production',
      sections: [
        {
          label: 'Print',
          category: 'Print',
          panelAction: 'open-print',
          panelLabel: 'All print tools…',
          items: [
            { tool: 'print-safe-zone', label: 'Safe zone guides', primary: true },
            { tool: 'print-bleed-check', label: 'Bleed & trim check', primary: true },
            { tool: 'print-pdf-marks', label: 'Print PDF (crop marks)', primary: true },
            { tool: 'prod-autofix', label: 'Preflight auto-fix', primary: true },
            { tool: 'print-cmyk', label: 'CMYK preview' },
            { tool: 'print-font-embed', label: 'Font embedding check' },
            { tool: 'print-ink', label: 'Ink coverage report' },
            { tool: 'print-2up', label: 'Imposition 2-up' },
            { tool: 'print-booklet', label: 'Booklet imposition' },
            { tool: 'print-snapshot', label: 'Issue snapshot' },
            { tool: 'printshop-preset', label: 'Print preset (PDF/X)' },
            { tool: 'printshop-dpi', label: '300 DPI image check' },
            { tool: 'printshop-spot', label: 'Spot color label' },
            { tool: 'printshop-subset', label: 'Font subsetting' },
            { tool: 'printshop-export-2up', label: 'Export imposed PDF (2-up)' },
            { tool: 'printshop-export-booklet', label: 'Export booklet PDF' },
            { tool: 'prod-icc', label: 'ICC output profile' },
            { tool: 'prod-pdfx-check', label: 'Validate PDF/X export' },
            { tool: 'print-wire', label: 'Wire brief' },
            { tool: 'print-weather', label: 'Weather box' },
            { tool: 'print-stocks', label: 'Stock ticker' },
          ],
        },
        {
          label: 'Data',
          category: 'Data',
          panelAction: 'open-data',
          panelLabel: 'All data tools…',
          items: [
            { tool: 'data-bar-chart', label: 'Bar chart', primary: true },
            { tool: 'data-line-chart', label: 'Line chart', primary: true },
            { tool: 'data-table', label: 'Insert table', primary: true },
            { tool: 'data-csv-table', label: 'CSV → table', primary: true },
          ],
        },
        {
          label: 'Ecosystem',
          category: 'Ecosystem',
          panelAction: 'open-ecosystem',
          panelLabel: 'Ecosystem tools…',
          items: [
            { tool: 'eco-marketplace', label: 'Template marketplace', primary: true },
            { tool: 'eco-library-save', label: 'Save block to library', primary: true },
            { tool: 'eco-export-kit', label: 'Export brand kit' },
            { tool: 'eco-import-kit', label: 'Import brand kit' },
          ],
        },
      ],
    },
    {
      id: 'publish',
      label: 'Publish',
      sections: [
        {
          label: 'Ship',
          category: 'Publish',
          panelAction: 'open-publish-desk',
          panelLabel: 'Open publish desk…',
          items: [
            { action: 'open-publish-desk', label: 'Publish desk → Readly', primary: true },
            { action: 'open-readly-preview', label: 'Preview on Readly', primary: true },
            { tool: 'publish-package', label: 'Full publish package', primary: true },
            { tool: 'publish-seo', label: 'SEO description' },
          ],
        },
      ],
    },
  ];

  function findTool(toolId) {
    const tools = global.MegstudioTools && MegstudioTools.TOOLS;
    if (!tools || !toolId) return null;
    return tools.find(function (t) { return t.id === toolId; }) || null;
  }

  function itemVisible(item, doc) {
    const WS = global.MegstudioWorkspace;
    if (!item) return false;
    if (item.action && !item.tool) return true;
    if (!item.tool) return true;
    if (!WS) return true;
    const tool = findTool(item.tool);
    if (!tool) {
      // Tool id may exist as menu entry before registry load — keep if not mode-hidden
      const mode = WS.MODES[WS.getMode(doc)];
      if (mode && mode.hideToolIds && mode.hideToolIds.indexOf(item.tool) >= 0) return false;
      return true;
    }
    return WS.toolVisible(tool, doc);
  }

  function sectionVisible(section, doc) {
    const WS = global.MegstudioWorkspace;
    if (!WS) return true;
    const mode = WS.MODES[WS.getMode(doc)];
    if (!mode) return true;
    return mode.categories.indexOf(section.category) >= 0;
  }

  function filterSection(section, doc) {
    if (!sectionVisible(section, doc)) return null;
    const visible = (section.items || []).filter(function (it) { return itemVisible(it, doc); });
    const primary = visible.filter(function (it) { return it.primary; });
    if (!primary.length && !visible.length && !section.panelAction) return null;
    return {
      label: section.label,
      category: section.category,
      panelAction: section.panelAction,
      panelLabel: section.panelLabel,
      items: primary.length ? primary : visible.slice(0, 4),
      hasMore: !!section.panelAction,
    };
  }

  function filterGroups(doc) {
    return MENU_GROUPS.map(function (group) {
      const sections = (group.sections || []).map(function (s) {
        return filterSection(s, doc);
      }).filter(Boolean);
      if (!sections.length) return null;
      return { id: group.id, label: group.label, sections: sections };
    }).filter(Boolean);
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderSection(section) {
    let html = '<div class="menu-label">' + esc(section.label) + '</div>';
    section.items.forEach(function (t) {
      if (t.action) {
        html += '<button type="button" class="menu-item" data-action="' + esc(t.action) + '">' + esc(t.label) + '</button>';
      } else if (t.tool) {
        html += '<button type="button" class="menu-item" data-tool="' + esc(t.tool) + '">' + esc(t.label) + '</button>';
      }
    });
    if (section.panelAction) {
      html += '<button type="button" class="menu-item menu-item-more" data-action="' + esc(section.panelAction) + '">' +
        esc(section.panelLabel || 'More…') + '</button>';
    }
    return html;
  }

  /**
   * One Studio menu. Each category opens the tools panel.
   * Ship actions stay listed; the rest are not repeated in the menubar.
   */
  function renderPackedStudio(doc) {
    const groups = filterGroups(doc || null);
    let body = '';
    groups.forEach(function (group) {
      const sections = group.sections || [];
      if (!sections.length) return;
      body += '<div class="menu-label">' + esc(group.label) + '</div>';
      sections.forEach(function (section) {
        if (section.category === 'Publish') {
          body += renderSection(section);
          return;
        }
        if (!section.panelAction) return;
        body += '<button type="button" class="menu-item" data-action="' + esc(section.panelAction) + '">' +
          esc(section.label) + '</button>';
      });
    });
    body += '<div class="menu-sep"></div>' +
      '<button type="button" class="menu-item" data-action="shortcuts">Keyboard shortcuts</button>';
    return (
      '<div class="menu-wrap" data-module-group="studio">' +
      '<button type="button" class="menu-trigger" data-menu="studio">Studio</button>' +
      '<div class="menu-dropdown menu-dropdown-mega" data-panel="studio">' +
      body +
      '</div></div>'
    );
  }

  function renderModuleMenus(anchor, doc) {
    if (!anchor) return;
    anchor.innerHTML = renderPackedStudio(doc || null);
  }

  global.MegstudioMenubar = {
    MENU_GROUPS: MENU_GROUPS,
    /** @deprecated use MENU_GROUPS */
    GROUPS: MENU_GROUPS,
    filterGroups: filterGroups,
    renderModuleMenus: renderModuleMenus,
  };
})(typeof window !== 'undefined' ? window : globalThis);
