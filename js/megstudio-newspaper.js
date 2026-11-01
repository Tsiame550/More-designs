/* megstudio-newspaper.js — Phase 9: classifieds, obits, wire, ad booking */
(function (global) {
  'use strict';

  const CLASSIFIED_CATEGORIES = [
    { id: 'for-sale', label: 'For Sale' },
    { id: 'help-wanted', label: 'Help Wanted' },
    { id: 'real-estate', label: 'Real Estate' },
    { id: 'services', label: 'Services' },
    { id: 'legal', label: 'Legal Notices' },
    { id: 'garage', label: 'Garage Sales' },
    { id: 'announce', label: 'Announcements' },
  ];

  const WIRE_PRESETS = [
    'WIRE — City council approves transit expansion plan',
    'WIRE — Regional schools announce early dismissal',
    'WIRE — Storm warning issued for coastal counties',
    'WIRE — Markets close mixed amid earnings season',
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normalizeNewspaperDoc(doc) {
    if (!doc) return doc;
    if (!Array.isArray(doc.adPlacements)) doc.adPlacements = [];
    if (!doc.newspaper) doc.newspaper = { wireEnabled: true, classifiedsColumns: 3 };
    return doc;
  }

  const AD_HEIGHT = 84;
  const AD_ROW_GAP = 96;
  const AD_START_Y = 100;

  function colWidth(page, cols) {
    const w = page.width || 816;
    const margin = page.margin || 56;
    const gap = 12;
    return (w - margin * 2 - gap * (cols - 1)) / cols;
  }

  function colX(page, col, cols) {
    const margin = page.margin || 56;
    const cw = colWidth(page, cols);
    return margin + col * (cw + 12);
  }

  function nextClassifiedSlot(page, cols) {
    cols = cols || 3;
    const rowCounts = [];
    for (let c = 0; c < cols; c++) rowCounts[c] = 0;
    (page.blocks || []).forEach(function (b) {
      if (b.type !== 'body' || b.y < AD_START_Y - 8) return;
      const cw = colWidth(page, cols);
      const margin = page.margin || 56;
      const col = Math.max(0, Math.min(cols - 1, Math.round((b.x - margin) / (cw + 12))));
      const row = Math.max(0, Math.round((b.y - AD_START_Y) / AD_ROW_GAP));
      rowCounts[col] = Math.max(rowCounts[col], row + 1);
    });
    let bestCol = 0;
    for (let c = 1; c < cols; c++) {
      if (rowCounts[c] < rowCounts[bestCol]) bestCol = c;
    }
    return { col: bestCol, row: rowCounts[bestCol] };
  }

  function insertClassifiedAd(page, categoryId, text, col, row, cols) {
    if (!page || !global.MegstudioData) return null;
    cols = cols || 3;
    if (col == null || row == null) {
      const slot = nextClassifiedSlot(page, cols);
      col = slot.col;
      row = slot.row;
    }
    const cat = CLASSIFIED_CATEGORIES.find(function (c) { return c.id === categoryId; }) || CLASSIFIED_CATEGORIES[0];
    const cw = colWidth(page, cols);
    const nb = MegstudioData.createBlock('body', {
      x: colX(page, col, cols),
      y: AD_START_Y + row * AD_ROW_GAP,
      width: cw,
      height: AD_HEIGHT,
      text: cat.label.toUpperCase() + '\n' + (text || 'Your classified text here…'),
      fontSize: 10,
      lineHeight: 1.45,
      classifiedCategory: cat.id,
    });
    nb.zIndex = MegstudioData.nextZIndex(page);
    page.blocks.push(nb);
    return nb;
  }

  function buildClassifiedsPage(doc, opts) {
    opts = opts || {};
    const cols = opts.columns || 3;
    const fmt = doc.format || 'news';
    const page = MegstudioData.createPage('Classifieds', null, fmt);
    const w = page.width || 816;
    page.blocks.push(MegstudioData.createBlock('headline', {
      x: 40,
      y: 40,
      width: w - 80,
      height: 48,
      text: 'Classifieds',
      fontSize: 32,
      zIndex: 2,
    }));
    const samples = [
      ['for-sale', '2019 sedan, low miles, $12,500 OBO'],
      ['help-wanted', 'Part-time clerk, downtown office'],
      ['real-estate', '2BR apartment, utilities included'],
      ['services', 'Plumbing & HVAC — licensed'],
      ['legal', 'Public hearing notice — March 15'],
      ['garage', 'Saturday 8am — tools & furniture'],
      ['announce', 'Birth announcement — Smith family'],
      ['for-sale', 'Dining set, excellent condition'],
      ['help-wanted', 'Weekend delivery driver'],
    ];
    samples.forEach(function (s, i) {
      insertClassifiedAd(page, s[0], s[1], i % cols, Math.floor(i / cols), cols);
    });
    return page;
  }

  /** Remove preset full-column blocks that overlap individual classified ads. */
  function repairClassifiedsPage(page) {
    if (!page || !Array.isArray(page.blocks)) return 0;
    const hasAds = page.blocks.some(function (b) { return b.classifiedCategory; });
    if (!hasAds) return 0;
    const before = page.blocks.length;
    page.blocks = page.blocks.filter(function (b) {
      if (b.type === 'headline') return true;
      if (b.classifiedCategory) return true;
      if (b.type === 'body' && (b.height || 0) > 120 && b.y >= AD_START_Y - 8) return false;
      return true;
    });
    return before - page.blocks.length;
  }

  function insertObituary(page, opts) {
    if (!page || !global.MegstudioData) return null;
    opts = opts || {};
    const name = opts.name || 'Jane Marie Doe';
    const dates = opts.dates || '1948 — 2026';
    const text = opts.text || 'Beloved teacher and community volunteer. Services Saturday at 2 p.m. Memorial contributions to the local library.';
    const w = page.width || 816;
    const blocks = [
      MegstudioData.createBlock('kicker', { x: 56, y: 56, width: 200, height: 20, text: 'OBITUARY', letterSpacing: 1, color: '#6B7280' }),
      MegstudioData.createBlock('headline', { x: 56, y: 80, width: w - 112, height: 48, text: name, fontSize: 28 }),
      MegstudioData.createBlock('credit', { x: 56, y: 132, width: 300, height: 20, text: dates, color: '#6B7280', fontSize: 11 }),
      MegstudioData.createBlock('body', { x: 56, y: 160, width: w - 112, height: 120, text: text, fontSize: 13, lineHeight: 1.55 }),
    ];
    blocks.forEach(function (b) {
      b.zIndex = MegstudioData.nextZIndex(page);
      b.obituary = true;
      page.blocks.push(b);
    });
    return blocks[0];
  }

  function ingestWireLine(page, line) {
    if (!page || !global.MegstudioData) return null;
    const text = line || WIRE_PRESETS[Math.floor(Math.random() * WIRE_PRESETS.length)];
    const nb = MegstudioData.createBlock('kicker', {
      x: page.margin || 56, y: 48, width: (page.width || 816) - (page.margin || 56) * 2, height: 22,
      text: text, fontSize: 10, letterSpacing: 0.5, color: '#000000',
      wireLine: true,
    });
    nb.zIndex = MegstudioData.nextZIndex(page);
    page.blocks.push(nb);
    return nb;
  }

  function createAdBookingGrid(page, rows, cols) {
    if (!page || !global.MegstudioData) return [];
    rows = rows || 2;
    cols = cols || 3;
    const margin = page.margin || 56;
    const gap = 10;
    const cellW = ((page.width || 816) - margin * 2 - gap * (cols - 1)) / cols;
    const cellH = 140;
    const placed = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = margin + c * (cellW + gap);
        const y = 120 + r * (cellH + gap);
        const ad = MegstudioData.createBlock('shape', {
          x: x, y: y, width: cellW, height: cellH,
          fill: '#F3F4F6', stroke: '#D1D5DB', adSlot: true,
        });
        const label = MegstudioData.createBlock('credit', {
          x: x + 8, y: y + cellH / 2 - 10, width: cellW - 16, height: 20,
          text: 'Ad ' + (r * cols + c + 1), align: 'center', color: '#9CA3AF', adSlot: true,
        });
        ad.zIndex = MegstudioData.nextZIndex(page);
        label.zIndex = MegstudioData.nextZIndex(page);
        page.blocks.push(ad, label);
        placed.push({ ad: ad, label: label, row: r, col: c });
      }
    }
    return placed;
  }

  function addClassifiedsPage(doc) {
    const page = buildClassifiedsPage(doc);
    doc.pages.push(page);
    return page;
  }

  function newspaperTools() {
    return [
      {
        id: 'news-classifieds-page',
        label: 'Classifieds page',
        category: 'Newspaper',
        desc: 'Add a 3-column classifieds page with sample listings.',
        run: async function (ctx) {
          const page = buildClassifiedsPage(ctx.doc);
          ctx.doc.pages.push(page);
          ctx.commit();
          ctx.toast('Classifieds page added');
        },
      },
      {
        id: 'news-classifieds-repair',
        label: 'Fix classifieds layout',
        category: 'Newspaper',
        desc: 'Remove duplicate column blocks overlapping individual ads on this page.',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const n = repairClassifiedsPage(page);
          ctx.commit();
          ctx.toast(n ? 'Removed ' + n + ' overlapping block(s)' : 'No overlapping blocks found');
        },
      },
      {
        id: 'news-classified-ad',
        label: 'Classified listing',
        category: 'Newspaper',
        desc: 'Place a single classified ad on the current page.',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const text = await ctx.prompt('Classified text', 'For sale — contact 555-0100');
          if (text == null) return;
          insertClassifiedAd(page, CLASSIFIED_CATEGORIES[0].id, text);
          ctx.commit();
          ctx.toast('Classified placed.');
        },
      },
      {
        id: 'news-obituary',
        label: 'Obituary block',
        category: 'Newspaper',
        desc: 'Insert a formatted obituary (name, dates, body).',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const name = await ctx.prompt('Name', 'Jane Marie Doe');
          if (name == null) return;
          insertObituary(page, { name: name.trim() });
          ctx.commit();
          ctx.toast('Obituary placed');
        },
      },
      {
        id: 'news-wire',
        label: 'Wire brief',
        category: 'Newspaper',
        desc: 'Insert a wire-service headline strip.',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const line = await ctx.prompt('Wire line', WIRE_PRESETS[0]);
          if (line == null) return;
          ingestWireLine(page, line.trim());
          ctx.commit();
          ctx.toast('Wire brief placed');
        },
      },
      {
        id: 'news-ad-grid',
        label: 'Ad booking grid',
        category: 'Newspaper',
        desc: 'Place a 2×3 ad slot grid for sales booking.',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          createAdBookingGrid(page, 2, 3);
          ctx.commit();
          ctx.toast('Ad grid placed');
        },
      },
      {
        id: 'news-breaking',
        label: 'Breaking page',
        category: 'Newspaper',
        desc: 'Add a dark breaking-news page template.',
        run: async function (ctx) {
          if (!global.MegstudioData) return;
          const p = MegstudioData.createPage('Breaking', 'breaking', ctx.doc.format || 'news');
          ctx.doc.pages.push(p);
          ctx.commit();
          ctx.toast('Breaking page added');
        },
      },
    ];
  }

  if (global.MegstudioData) {
    const orig = MegstudioData.normalizeDocument;
    MegstudioData.normalizeDocument = function (doc) {
      orig(doc);
      normalizeNewspaperDoc(doc);
      return doc;
    };
  }

  global.MegstudioNewspaper = {
    CLASSIFIED_CATEGORIES: CLASSIFIED_CATEGORIES,
    normalizeNewspaperDoc: normalizeNewspaperDoc,
    insertClassifiedAd: insertClassifiedAd,
    nextClassifiedSlot: nextClassifiedSlot,
    repairClassifiedsPage: repairClassifiedsPage,
    buildClassifiedsPage: buildClassifiedsPage,
    insertObituary: insertObituary,
    ingestWireLine: ingestWireLine,
    createAdBookingGrid: createAdBookingGrid,
    addClassifiedsPage: addClassifiedsPage,
    newspaperTools: newspaperTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
