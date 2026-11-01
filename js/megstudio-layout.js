/* megstudio-layout.js — Advanced layout: anchors, pagination, sections, components */
(function (global) {
  'use strict';

  const LAYOUT_TEMPLATES = [
    { id: 'article-1col', label: 'Article (1 column)', desc: 'Single full-width body column.' },
    { id: 'article-2col', label: 'Article (2 columns)', desc: 'Two equal body columns.' },
    { id: 'hero-article', label: 'Hero + article', desc: 'Full-width image with body below.' },
    { id: 'sidebar-right', label: 'Sidebar right', desc: 'Main column + narrow sidebar.' },
    { id: 'photo-spread', label: 'Photo spread', desc: 'Full-bleed image with caption.' },
  ];

  const ANCHOR_H = ['left', 'center', 'right'];
  const ANCHOR_V = ['top', 'center', 'bottom'];

  function uid(prefix) {
    return (prefix || 'lay') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function normalizeLayoutFields(b) {
    if (!b) return b;
    if (b.autoLayout == null) b.autoLayout = '';
    if (b.anchorH == null) b.anchorH = '';
    if (b.anchorV == null) b.anchorV = '';
    if (b.constraintH == null) b.constraintH = 'fixed';
    if (b.constraintV == null) b.constraintV = 'fixed';
    if (b.componentId == null) b.componentId = null;
    if (b.autoPaginate == null) b.autoPaginate = true;
    if (b.hasOverflow == null) b.hasOverflow = false;
    return b;
  }

  function normalizeLayoutDoc(doc) {
    if (!doc) return doc;
    if (doc.autoPaginate == null) doc.autoPaginate = true;
    if (doc.responsiveScale == null) doc.responsiveScale = 1;
    if (!Array.isArray(doc.sections)) doc.sections = [];
    if (!Array.isArray(doc.components)) doc.components = [];
    return doc;
  }

  function pageSize(page, doc) {
    const fmt = (doc && doc.format) || 'letter';
    const f = global.MegstudioData && MegstudioData.FORMATS[fmt]
      ? MegstudioData.FORMATS[fmt]
      : { width: 816, height: 1056 };
    return { width: page.width || f.width, height: page.height || f.height, margin: page.margin || 56 };
  }

  function applyAnchors(block, page, doc) {
    normalizeLayoutFields(block);
    if (!block.anchorH && !block.anchorV) return block;
    const sz = pageSize(page, doc);
    const m = sz.margin;
    if (block.anchorH === 'center') block.x = Math.round((sz.width - block.width) / 2);
    else if (block.anchorH === 'right') block.x = sz.width - m - block.width;
    else if (block.anchorH === 'left') block.x = m;
    if (block.anchorV === 'center') block.y = Math.round((sz.height - block.height) / 2);
    else if (block.anchorV === 'bottom') block.y = sz.height - m - block.height;
    else if (block.anchorV === 'top') block.y = m;
    return block;
  }

  function applyConstraints(block, page, doc) {
    normalizeLayoutFields(block);
    const sz = pageSize(page, doc);
    const m = sz.margin;
    if (block.constraintH === 'stretch') {
      block.x = m;
      block.width = sz.width - m * 2;
    }
    if (block.constraintV === 'stretch') {
      block.y = m;
      block.height = sz.height - m * 2;
    }
    return block;
  }

  function resolvedBlock(b, page, doc) {
    const c = Object.assign({}, b);
    applyConstraints(c, page, doc);
    applyAnchors(c, page, doc);
    return c;
  }

  function childrenOf(page, parentId) {
    return (page.blocks || []).filter(function (b) {
      return b.parentId === parentId;
    }).sort(function (a, b) { return (a.zIndex || 0) - (b.zIndex || 0); });
  }

  function applyAutoLayout(page, parentId, gap) {
    gap = gap != null ? gap : 12;
    const kids = childrenOf(page, parentId);
    if (!kids.length) return false;
    const mode = kids[0].autoLayout || 'stack-v';
    let x = kids[0].x;
    let y = kids[0].y;
    kids.forEach(function (b, i) {
      if (i === 0) return;
      if (mode === 'stack-h') {
        x += (kids[i - 1].width || 0) + gap;
        b.x = x;
        b.y = kids[0].y;
      } else {
        y += (kids[i - 1].height || 0) + gap;
        b.y = y;
        b.x = kids[0].x;
      }
    });
    return true;
  }

  function detectOverflow(b, doc) {
    if (!b || b.type !== 'body') return false;
    if (!global.MegstudioThread) return false;
    const text = (b.text || '').trim();
    if (!text) return false;
    return !MegstudioThread.textFits(text, b, doc);
  }

  function scanPageOverflow(page, doc) {
    let count = 0;
    (page.blocks || []).forEach(function (b) {
      const over = detectOverflow(b, doc);
      b.hasOverflow = over;
      if (over) count++;
    });
    return count;
  }

  function findExistingNextFrame(doc, pageIndex, refBlock) {
    const nextPage = doc.pages[pageIndex + 1];
    if (!nextPage) return null;
    let target = (nextPage.blocks || []).find(function (b) {
      return b.type === 'body' && b.threadId && b.threadId === refBlock.threadId;
    });
    if (target) return { page: nextPage, block: target, pageIndex: pageIndex + 1 };
    target = (nextPage.blocks || []).find(function (b) {
      return b.type === 'body' && !b.threadNext && !(b.text || '').trim();
    });
    if (target) {
      global.MegstudioData.linkThread(refBlock, target);
      return { page: nextPage, block: target, pageIndex: pageIndex + 1 };
    }
    return null;
  }

  function createContinuationPage(doc, pageIndex, refBlock) {
    if (!global.MegstudioData) return null;
    const srcPage = doc.pages[pageIndex];
    if (!srcPage) return null;
    const fmt = doc.format || 'letter';
    const f = MegstudioData.FORMATS[fmt] || { width: 816, height: 1056 };
    const m = srcPage.margin || 56;
    const contNum = (doc.pages || []).filter(function (p) {
      return (p.name || '').indexOf(srcPage.name || 'Article') === 0;
    }).length + 1;
    const baseName = (srcPage.name || 'Article').replace(/\s+\d+$/, '').trim();
    const newPage = MegstudioData.createPage(baseName + ' ' + contNum, null, fmt);
    newPage.masterId = srcPage.masterId || null;
    const bodyH = (newPage.height || f.height) - m * 2 - 56;
    const nb = MegstudioData.createBlock('body', {
      x: refBlock.x,
      y: m + 32,
      width: refBlock.width,
      height: Math.max(120, bodyH),
      textStyleId: refBlock.textStyleId || null,
      fontSize: refBlock.fontSize,
      fontFamily: refBlock.fontFamily,
      lineHeight: refBlock.lineHeight,
      letterSpacing: refBlock.letterSpacing,
      color: refBlock.color,
      autoPaginate: refBlock.autoPaginate !== false,
      zIndex: MegstudioData.nextZIndex(newPage),
    });
    newPage.blocks.push(nb);
    doc.pages.splice(pageIndex + 1, 0, newPage);
    if (MegstudioData.assignSpreadRoles) MegstudioData.assignSpreadRoles(doc);
    if (MegstudioData.syncPageNumbers) MegstudioData.syncPageNumbers(doc);
    MegstudioData.linkThread(refBlock, nb);
    return { page: newPage, block: nb, pageIndex: pageIndex + 1, created: true };
  }

  function findOrCreateNextFrame(doc, pageIndex, refBlock) {
    if (!doc || !refBlock) return null;
    const existing = findExistingNextFrame(doc, pageIndex, refBlock);
    if (existing) return existing;
    if (refBlock.autoPaginate === false || doc.autoPaginate === false) return null;
    return createContinuationPage(doc, pageIndex, refBlock);
  }

  function autoPaginateFromBlock(doc, blockId) {
    if (!doc || !blockId || !global.MegstudioThread) return { changed: false, pagesCreated: 0 };
    const start = MegstudioData.findBlockById(doc, blockId);
    if (!start || start.block.type !== 'body') return { changed: false, pagesCreated: 0 };
    let pagesCreated = 0;
    let changed = false;
    let guard = 0;
    while (detectOverflow(start.block, doc) && guard < 24) {
      guard++;
      const next = findOrCreateNextFrame(doc, start.pageIndex, start.block);
      if (!next) break;
      if (next.created) pagesCreated++;
      if (MegstudioThread.flowFromBlock(doc, blockId)) changed = true;
      else break;
    }
    if (MegstudioThread.flowFromBlock(doc, blockId)) changed = true;
    scanPageOverflow(start.page, doc);
    return { changed: changed, pagesCreated: pagesCreated };
  }

  function autoPaginateDocument(doc) {
    let totalPages = 0;
    let changed = false;
    (doc.pages || []).forEach(function (page) {
      (page.blocks || []).forEach(function (b) {
        if (b.type !== 'body' || !(b.text || '').trim()) return;
        const r = autoPaginateFromBlock(doc, b.id);
        if (r.changed) changed = true;
        totalPages += r.pagesCreated;
      });
    });
    return { changed: changed, pagesCreated: totalPages };
  }

  function applyLayoutTemplate(page, templateId, doc) {
    if (!page || !global.MegstudioData) return false;
    const fmt = (doc && doc.format) || 'letter';
    const f = MegstudioData.FORMATS[fmt] || { width: 816, height: 1056 };
    const w = page.width || f.width;
    const h = page.height || f.height;
    const m = page.margin || 56;
    const z = MegstudioData.nextZIndex(page);
    page.blocks = (page.blocks || []).filter(function (b) { return b.locked; });
    if (templateId === 'article-1col') {
      page.blocks.push(MegstudioData.createBlock('headline', { x: m, y: m, width: w - m * 2, height: 72, fontSize: 36, zIndex: z + 1 }));
      page.blocks.push(MegstudioData.createBlock('body', {
        x: m, y: m + 88, width: w - m * 2, height: h - m - 120, autoPaginate: true, zIndex: z,
      }));
    } else if (templateId === 'article-2col') {
      const gap = 24;
      const colW = Math.floor((w - m * 2 - gap) / 2);
      page.blocks.push(MegstudioData.createBlock('headline', { x: m, y: m, width: w - m * 2, height: 72, fontSize: 36, zIndex: z + 2 }));
      page.blocks.push(MegstudioData.createBlock('body', {
        x: m, y: m + 88, width: colW, height: h - m - 120, autoPaginate: true, zIndex: z,
      }));
      page.blocks.push(MegstudioData.createBlock('body', {
        x: m + colW + gap, y: m + 88, width: colW, height: h - m - 120, text: 'Column two…', zIndex: z + 1,
      }));
    } else if (templateId === 'hero-article') {
      page.blocks.push(MegstudioData.createBlock('image', { x: m, y: m, width: w - m * 2, height: 280, zIndex: z }));
      page.blocks.push(MegstudioData.createBlock('headline', { x: m, y: m + 296, width: w - m * 2, height: 64, fontSize: 32, zIndex: z + 2 }));
      page.blocks.push(MegstudioData.createBlock('body', {
        x: m, y: m + 372, width: w - m * 2, height: h - m - 400, autoPaginate: true, zIndex: z + 1,
      }));
    } else if (templateId === 'sidebar-right') {
      const mainW = Math.floor((w - m * 2) * 0.62);
      const sideW = w - m * 2 - mainW - 20;
      page.blocks.push(MegstudioData.createBlock('headline', { x: m, y: m, width: mainW, height: 64, fontSize: 32, zIndex: z + 2 }));
      page.blocks.push(MegstudioData.createBlock('body', {
        x: m, y: m + 80, width: mainW, height: h - m - 110, autoPaginate: true, zIndex: z,
      }));
      page.blocks.push(MegstudioData.createBlock('sidebar', {
        x: m + mainW + 20, y: m, width: sideW, height: h - m * 2, text: 'Sidebar notes…', zIndex: z + 1,
      }));
    } else if (templateId === 'photo-spread') {
      page.blocks.push(MegstudioData.createBlock('image', { x: 0, y: 0, width: w, height: h - 80, zIndex: z }));
      page.blocks.push(MegstudioData.createBlock('caption', {
        x: m, y: h - 64, width: w - m * 2, height: 40, align: 'center', color: '#6B7280', zIndex: z + 1,
      }));
    } else {
      return false;
    }
    return true;
  }

  function scalePageForFormat(page, fromFmt, toFmt) {
    const from = MegstudioData.FORMATS[fromFmt] || MegstudioData.FORMATS.letter;
    const to = MegstudioData.FORMATS[toFmt] || MegstudioData.FORMATS.letter;
    const sx = to.width / from.width;
    const sy = to.height / from.height;
    page.width = to.width;
    page.height = to.height;
    (page.blocks || []).forEach(function (b) {
      b.x = Math.round(b.x * sx);
      b.y = Math.round(b.y * sy);
      b.width = Math.round(b.width * sx);
      b.height = Math.round(b.height * sy);
      if (b.fontSize) b.fontSize = Math.max(8, Math.round(b.fontSize * Math.min(sx, sy)));
    });
    return page;
  }

  function responsiveScaleDocument(doc, newFormat) {
    if (!doc || !newFormat) return false;
    const old = doc.format || 'letter';
    if (old === newFormat) return false;
    (doc.pages || []).forEach(function (p) { scalePageForFormat(p, old, newFormat); });
    doc.format = newFormat;
    return true;
  }

  function saveSection(doc, page, blockIds, name) {
    normalizeLayoutDoc(doc);
    const blocks = (page.blocks || []).filter(function (b) { return blockIds.indexOf(b.id) >= 0; });
    if (!blocks.length) return null;
    const minX = Math.min.apply(null, blocks.map(function (b) { return b.x; }));
    const minY = Math.min.apply(null, blocks.map(function (b) { return b.y; }));
    const section = {
      id: uid('sec'),
      name: name || 'Section',
      blocks: blocks.map(function (b) {
        const c = JSON.parse(JSON.stringify(b));
        c.x -= minX;
        c.y -= minY;
        delete c.id;
        delete c.threadId;
        delete c.threadNext;
        return c;
      }),
    };
    doc.sections.push(section);
    return section;
  }

  function insertSection(doc, page, sectionId, x, y) {
    const section = (doc.sections || []).find(function (s) { return s.id === sectionId; });
    if (!section || !page) return [];
    const ids = [];
    (section.blocks || []).forEach(function (tpl) {
      const nb = MegstudioData.createBlock(tpl.type, Object.assign({}, tpl, {
        x: (x || 0) + (tpl.x || 0),
        y: (y || 0) + (tpl.y || 0),
        zIndex: MegstudioData.nextZIndex(page),
      }));
      page.blocks.push(nb);
      ids.push(nb.id);
    });
    return ids;
  }

  function linkAsComponent(doc, block, name) {
    normalizeLayoutDoc(doc);
    if (!block) return null;
    let comp = block.componentId
      ? doc.components.find(function (c) { return c.id === block.componentId; })
      : null;
    if (!comp) {
      comp = { id: uid('cmp'), name: name || MegstudioData.blockLabel(block), props: snapshotComponentProps(block) };
      doc.components.push(comp);
      block.componentId = comp.id;
    } else {
      comp.props = snapshotComponentProps(block);
      comp.name = name || comp.name;
    }
    return comp;
  }

  function snapshotComponentProps(b) {
    return {
      type: b.type,
      text: b.text,
      fontSize: b.fontSize,
      fontFamily: b.fontFamily,
      fontWeight: b.fontWeight,
      color: b.color,
      align: b.align,
      lineHeight: b.lineHeight,
      width: b.width,
      height: b.height,
      src: b.src,
      fill: b.fill,
      textStyleId: b.textStyleId,
    };
  }

  function syncComponent(doc, componentId) {
    const comp = (doc.components || []).find(function (c) { return c.id === componentId; });
    if (!comp || !comp.props) return 0;
    let n = 0;
    (doc.pages || []).forEach(function (page) {
      (page.blocks || []).forEach(function (b) {
        if (b.componentId !== componentId) return;
        Object.assign(b, JSON.parse(JSON.stringify(comp.props)), {
          id: b.id, x: b.x, y: b.y, componentId: componentId, zIndex: b.zIndex,
        });
        n++;
      });
    });
    return n;
  }

  function pushComponentEdits(doc, block) {
    if (!block || !block.componentId) return 0;
    const comp = (doc.components || []).find(function (c) { return c.id === block.componentId; });
    if (!comp) return 0;
    comp.props = snapshotComponentProps(block);
    return syncComponent(doc, block.componentId);
  }

  function applyMasterToPage(page, masterId, doc) {
    if (!page) return false;
    page.masterId = masterId || null;
    return true;
  }

  function layoutTools() {
    return [
      {
        id: 'layout-auto-layout',
        label: 'Auto layout',
        category: 'Layout Engine',
        desc: 'Stack children vertically or horizontally under a group parent.',
        run: async function (ctx) {
          const page = ctx.page();
          const b = ctx.selectedBlock();
          if (!page || !b) { ctx.toast('Select a layer with children.'); return; }
          const mode = await ctx.prompt('Auto layout: stack-v or stack-h', b.autoLayout || 'stack-v');
          if (!mode) return;
          b.autoLayout = mode === 'stack-h' ? 'stack-h' : 'stack-v';
          applyAutoLayout(page, b.id);
          (page.blocks || []).forEach(function (child) {
            if (child.parentId === b.id) child.autoLayout = b.autoLayout;
          });
          ctx.commit();
          ctx.toast('Auto layout applied.');
        },
      },
      {
        id: 'layout-constraints',
        label: 'Constraints',
        category: 'Layout Engine',
        desc: 'Pin width/height to page margins (stretch) or fixed.',
        run: async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b) { ctx.toast('Select a block.'); return; }
          const h = await ctx.prompt('Horizontal: fixed or stretch', b.constraintH || 'fixed');
          const v = await ctx.prompt('Vertical: fixed or stretch', b.constraintV || 'fixed');
          if (h == null || v == null) return;
          b.constraintH = h === 'stretch' ? 'stretch' : 'fixed';
          b.constraintV = v === 'stretch' ? 'stretch' : 'fixed';
          applyConstraints(b, ctx.page(), ctx.doc);
          ctx.commit();
        },
      },
      {
        id: 'layout-anchor',
        label: 'Anchoring',
        category: 'Layout Engine',
        desc: 'Anchor block to page edges or center.',
        run: async function (ctx) {
          const b = ctx.selectedBlock();
          const page = ctx.page();
          if (!b || !page) { ctx.toast('Select a block.'); return; }
          const h = await ctx.prompt('Horizontal anchor: left, center, right (blank=none)', b.anchorH || '');
          const v = await ctx.prompt('Vertical anchor: top, center, bottom (blank=none)', b.anchorV || '');
          if (h == null || v == null) return;
          b.anchorH = ANCHOR_H.indexOf(h) >= 0 ? h : '';
          b.anchorV = ANCHOR_V.indexOf(v) >= 0 ? v : '';
          applyAnchors(b, page, ctx.doc);
          ctx.commit();
        },
      },
      {
        id: 'layout-responsive',
        label: 'Responsive scaling',
        category: 'Layout Engine',
        desc: 'Scale all pages when switching document format.',
        run: async function (ctx) {
          const formats = Object.keys(MegstudioData.FORMATS);
          const pick = await ctx.prompt('Target format: ' + formats.join(', '), ctx.doc.format || 'letter');
          if (!pick || formats.indexOf(pick) < 0) return;
          if (responsiveScaleDocument(ctx.doc, pick)) {
            ctx.commit();
            ctx.toast('Scaled to ' + pick);
          }
        },
      },
      {
        id: 'layout-master',
        label: 'Master page',
        category: 'Layout Engine',
        desc: 'Apply, create, or edit a master for the current page.',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const masters = ctx.doc.masters || [];
          const choices = [{ value: 'none', label: 'None — clear master' }];
          masters.forEach(function (m) {
            const used = MegstudioData.pagesUsingMaster
              ? MegstudioData.pagesUsingMaster(ctx.doc, m.id).length
              : 0;
            const cur = page.masterId === m.id ? ' · current' : '';
            choices.push({
              value: m.id,
              label: m.name + (used ? ' (' + used + ' page' + (used === 1 ? '' : 's') + ')' : '') + cur,
            });
          });
          choices.push({ value: '__new__', label: 'Save this page as a new master…' });
          if (page.masterId) {
            choices.push({ value: '__edit__', label: 'Edit applied master on canvas…' });
          }
          const pick = await ctx.prompt('Master page', page.masterId || 'none', {
            kind: 'choice',
            choices: choices,
            confirmLabel: 'Apply',
          });
          if (pick == null) return;
          if (pick === '__new__') {
            const name = await ctx.prompt('Master name', (page.name || 'Page') + ' master');
            if (!name) return;
            const m = MegstudioData.createMaster(name, page.blocks);
            if (!ctx.doc.masters) ctx.doc.masters = [];
            ctx.doc.masters.push(m);
            page.masterId = m.id;
            ctx.commit();
            ctx.toast('Master saved: ' + m.name);
            return;
          }
          if (pick === '__edit__') {
            if (ctx.enterMasterEdit) ctx.enterMasterEdit(page.masterId);
            else ctx.toast('Open Edit master from the Design panel.');
            return;
          }
          page.masterId = pick === 'none' ? null : pick;
          ctx.commit();
          ctx.toast(page.masterId ? 'Master applied' : 'Master cleared');
        },
      },
      {
        id: 'layout-link-component',
        label: 'Linked component',
        category: 'Layout Engine',
        desc: 'Link selected block as a reusable component (sync copies).',
        run: async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b) { ctx.toast('Select a block.'); return; }
          const name = await ctx.prompt('Component name', MegstudioData.blockLabel(b));
          if (!name) return;
          linkAsComponent(ctx.doc, b, name);
          ctx.commit();
          ctx.toast('Component linked: ' + name);
        },
      },
      {
        id: 'layout-save-section',
        label: 'Save reusable section',
        category: 'Layout Engine',
        desc: 'Save selected blocks as a reusable section.',
        run: async function (ctx) {
          const page = ctx.page();
          const ids = ctx.selectedIds ? ctx.selectedIds() : [];
          if (!page || !ids.length) { ctx.toast('Select blocks to save.'); return; }
          const name = await ctx.prompt('Section name', 'Section');
          if (!name) return;
          const sec = saveSection(ctx.doc, page, ids, name);
          if (sec) { ctx.commit(); ctx.toast('Section saved: ' + sec.name); }
        },
      },
      {
        id: 'layout-insert-section',
        label: 'Insert section',
        category: 'Layout Engine',
        desc: 'Place a saved section on the current page.',
        run: async function (ctx) {
          const page = ctx.page();
          const sections = ctx.doc.sections || [];
          if (!sections.length) { ctx.toast('No saved sections.'); return; }
          const labels = sections.map(function (s, i) { return (i + 1) + '. ' + s.name; }).join('\n');
          const pick = await ctx.prompt('Section (number):\n' + labels, '1');
          if (!pick) return;
          const sec = sections[parseInt(pick, 10) - 1] || sections[0];
          insertSection(ctx.doc, page, sec.id, 80, 120);
          ctx.commit();
          ctx.toast('Inserted: ' + sec.name);
        },
      },
      {
        id: 'layout-template',
        label: 'Layout template',
        category: 'Layout Engine',
        desc: 'Apply a page layout template (article, hero, sidebar…).',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const labels = LAYOUT_TEMPLATES.map(function (t, i) { return (i + 1) + '. ' + t.label; }).join('\n');
          const pick = await ctx.prompt('Template (number):\n' + labels, '1');
          if (!pick) return;
          const tpl = LAYOUT_TEMPLATES[parseInt(pick, 10) - 1] || LAYOUT_TEMPLATES[0];
          if (!await MoreDialog.confirm('Replace unlocked blocks on this page with “' + tpl.label + '”?')) return;
          applyLayoutTemplate(page, tpl.id, ctx.doc);
          ctx.commit();
          ctx.toast('Layout: ' + tpl.label);
        },
      },
      {
        id: 'layout-auto-paginate',
        label: 'Auto pagination',
        category: 'Layout Engine',
        desc: 'Flow overflow text to new pages automatically (creates Page 2, 3…).',
        run: async function (ctx) {
          const b = ctx.selectedBlock();
          if (b && b.type === 'body') {
            const r = autoPaginateFromBlock(ctx.doc, b.id);
            if (r.pagesCreated) ctx.toast('Created ' + r.pagesCreated + ' continuation page(s).');
            else if (r.changed) ctx.toast('Text reflowed across pages.');
            else ctx.toast('No overflow to paginate.');
            ctx.commit();
            return;
          }
          const r = autoPaginateDocument(ctx.doc);
          ctx.commit();
          ctx.toast(r.pagesCreated
            ? 'Auto pagination: ' + r.pagesCreated + ' new page(s).'
            : (r.changed ? 'Reflowed threaded text.' : 'No overflow detected.'));
        },
      },
      {
        id: 'layout-overflow',
        label: 'Overflow detection',
        category: 'Layout Engine',
        desc: 'Scan current page and mark overflowing text frames.',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const n = scanPageOverflow(page, ctx.doc);
          ctx.commit();
          ctx.toast(n ? n + ' overflowing frame(s) marked.' : 'No overflow on this page.');
        },
      },
    ];
  }

  global.MegstudioLayout = {
    LAYOUT_TEMPLATES: LAYOUT_TEMPLATES,
    normalizeLayoutFields: normalizeLayoutFields,
    normalizeLayoutDoc: normalizeLayoutDoc,
    applyAnchors: applyAnchors,
    applyConstraints: applyConstraints,
    resolvedBlock: resolvedBlock,
    applyAutoLayout: applyAutoLayout,
    detectOverflow: detectOverflow,
    scanPageOverflow: scanPageOverflow,
    findOrCreateNextFrame: findOrCreateNextFrame,
    createContinuationPage: createContinuationPage,
    autoPaginateFromBlock: autoPaginateFromBlock,
    autoPaginateDocument: autoPaginateDocument,
    applyLayoutTemplate: applyLayoutTemplate,
    responsiveScaleDocument: responsiveScaleDocument,
    saveSection: saveSection,
    insertSection: insertSection,
    linkAsComponent: linkAsComponent,
    syncComponent: syncComponent,
    pushComponentEdits: pushComponentEdits,
    applyMasterToPage: applyMasterToPage,
    layoutTools: layoutTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
