/**
 * writer/layout.js — Paginate flow content into page slices.
 *
 * One geometry for every surface: the canvas, print, and the PDF all read
 * `geometry(doc)` and `paginate(doc)` so a header, footer, page number, column,
 * or break lands in the same place everywhere.
 *
 * Uses canvas text metrics when available; accepts measured DOM heights.
 */
const WriterLayout = (/** Initialize the layout module in its private scope. */ () => {
  'use strict';

  const DEFAULT_MARGINS = { top: 96, right: 96, bottom: 96, left: 96 };
  const CHROME_H = 44;
  const COLUMN_GAP = 28;
  const MIN_LINES = 2; // widow / orphan floor

  /** Compute style metrics. Returns an object containing fontSize, lineHeight, spaceAfter, fontWeight, fontFamily. */
  function styleMetrics(doc, block) {
    const M = typeof WriterModel !== 'undefined' ? WriterModel : null;
    const sid = block.styleId || (block.type === 'heading' ? ('h' + (block.level || 1)) : 'normal');
    const st = M && M.styleById ? M.styleById(doc, sid) : null;
    return {
      fontSize: Number(block.fontSize) || (st && st.fontSize) || (block.type === 'heading' ? 18 : 12),
      lineHeight: (st && st.lineHeight) || 1.5,
      spaceAfter: (st && st.spaceAfter) || 8,
      fontWeight: (st && st.fontWeight) || (block.type === 'heading' ? 700 : 400),
      fontFamily: block.fontFamily || (st && st.fontFamily) || 'Calibri, sans-serif',
    };
  }

  /** Compute canvas ctx. Returns x from canvasCtx. */
  function canvasCtx() {
    if (typeof document === 'undefined') return null;
    if (!canvasCtx._c) {
      canvasCtx._c = document.createElement('canvas');
      canvasCtx._x = canvasCtx._c.getContext('2d');
    }
    return canvasCtx._x;
  }

  /** Wrap text. Returns lines. */
  function wrapText(text, fontSize, fontFamily, fontWeight, contentWidth) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    if (!words.length) return [''];
    const ctx = canvasCtx();
    if (!ctx) {
      const avg = (Number(fontSize) || 12) * 0.52;
      const chars = Math.max(1, Math.floor((Number(contentWidth) || 1) / Math.max(avg, 6)));
      const lines = [];
      let cur = '';
      words.forEach(/** Update cur from words. */ function (w) {
        const next = cur ? cur + ' ' + w : w;
        if (next.length > chars && cur) {
          lines.push(cur);
          cur = w;
        } else cur = next;
      });
      if (cur) lines.push(cur);
      return lines;
    }
    ctx.font = (fontWeight >= 600 ? '600 ' : '400 ') + fontSize + 'px ' + (fontFamily || 'Calibri, sans-serif');
    const lines = [];
    let line = '';
    words.forEach(/** Update line from words. */ function (w) {
      const next = line ? line + ' ' + w : w;
      if (ctx.measureText(next).width > contentWidth && line) {
        lines.push(line);
        line = w;
      } else line = next;
    });
    if (line) lines.push(line);
    return lines;
  }

  /** Wrap line count. Returns length from wrapText. */
  function wrapLineCount(text, fontSize, fontFamily, fontWeight, contentWidth) {
    return wrapText(text, fontSize, fontFamily, fontWeight, contentWidth).length;
  }

  /** Compute line count. Returns the result of wrapLineCount. */
  function lineCount(doc, block, contentWidth) {
    if (!block || typeof block.text !== 'string') return 1;
    const m = styleMetrics(doc, block);
    const px = m.fontSize * 1.333; // pt → px
    return wrapLineCount(block.text || ' ', px, m.fontFamily, m.fontWeight, contentWidth);
  }

  /** Estimate height. */
  function estimateHeight(doc, block, contentWidth, measured) {
    if (!block) return 0;
    if (measured && measured[block.id] != null) {
      return Math.max(0, Number(measured[block.id]) || 0);
    }
    if (block.type === 'pageBreak' || block.type === 'sectionBreak') return 0;
    if (block.type === 'columnBreak') return 0;
    if (block.type === 'figure') return Math.min(block.height || 200, 480) + 16;
    if (block.type === 'qr' || block.type === 'stamp' || block.type === 'signature') {
      return Math.min(block.size || 140, 220) + 28;
    }
    if (block.type === 'barcode') {
      return Math.min((block.height || 64) + (block.showText === false ? 8 : 22), 160) + 16;
    }
    if (block.type === 'citationGroup') {
      const n = (typeof WriterResearch !== 'undefined' && WriterResearch.verifiedSources)
        ? WriterResearch.verifiedSources(doc).length
        : 1;
      return 36 + Math.max(1, n) * 40;
    }
    if (block.type === 'chart') return Math.min(block.height || 200, 240) + 20;
    if (block.type === 'toc') {
      const n = (block.entries && block.entries.length) || 4;
      return 36 + n * 22;
    }
    if (block.type === 'field') return 56;
    if (block.type === 'table') {
      const rows = (block.rows || []).length || 1;
      const pad = (block.cellPad == null ? 8 : block.cellPad) * 2;
      const fs = block.fontSize || 13;
      const extra = block.caption ? 22 : 0;
      return rows * (fs * (block.lineHeight || 1.4) + pad + (block.minHeight || 0) * 0.2) + 16 + extra;
    }
    const m = styleMetrics(doc, block);
    const px = m.fontSize * 1.333;
    const lines = wrapLineCount(block.text || ' ', px, m.fontFamily, m.fontWeight, contentWidth);
    return lines * px * m.lineHeight + m.spaceAfter;
  }

  /** Compute section at. */
  function sectionAt(doc, index) {
    if (typeof WriterSections !== 'undefined' && WriterSections.sectionIndexAtContent) {
      const i = WriterSections.sectionIndexAtContent(doc, index);
      return (doc.sections || [])[i] || (doc.sections || [])[0] || {};
    }
    return (doc.sections || [])[0] || {};
  }

  /** Compute chrome heights for. Returns an object containing header, footer. */
  function chromeHeightsFor(sec) {
    sec = sec || {};
    const headerOn = !!(sec.header && sec.header.enabled === true);
    const footerOn = !!(sec.footer && (sec.footer.enabled === true || sec.footer.pageNumbers === true));
    return { header: headerOn ? CHROME_H : 0, footer: footerOn ? CHROME_H : 0 };
  }

  /** Compute chrome heights. Returns the result of chromeHeightsFor. */
  function chromeHeights(doc) {
    return chromeHeightsFor((doc.sections || [])[0]);
  }

  /** Page box shared by canvas, print, and PDF. */
  function geometry(doc) {
    const setup = (doc && doc.pageSetup) || {};
    const m = Object.assign({}, DEFAULT_MARGINS, setup.margins || {});
    const pageWidth = Number(setup.width) || 816;
    const pageHeight = Number(setup.height) || 1056;
    const contentWidth = Math.max(120, pageWidth - m.left - m.right);
    const ch = chromeHeights(doc || {});
    return {
      size: setup.size || 'letter',
      orientation: setup.orientation || 'portrait',
      pageWidth: pageWidth,
      pageHeight: pageHeight,
      margins: m,
      chrome: ch,
      chromeHeight: CHROME_H,
      columnGap: COLUMN_GAP,
      contentWidth: contentWidth,
      usable: Math.max(120, pageHeight - m.top - m.bottom - ch.header - ch.footer),
      background: setup.background || '#ffffff',
      columns: Math.max(1, Math.min(3, Number(setup.columns) || 1)),
      widowControl: setup.widowControl !== false,
      headerTop: 28,
      footerBottom: 28,
    };
  }

  /** Compute column width. */
  function columnWidth(geo, cols) {
    const n = Math.max(1, cols || 1);
    return (geo.contentWidth - COLUMN_GAP * (n - 1)) / n;
  }

  /** Check whether heading. */
  function isHeading(b) {
    return !!(b && b.type === 'heading');
  }

  /** Check whether break. */
  function isBreak(b) {
    return !!(b && (b.type === 'pageBreak' || b.type === 'sectionBreak'));
  }

  /** Check whether object. */
  function isObject(b) {
    return !!(b && (b.type === 'figure' || b.type === 'table' || b.type === 'chart'));
  }

  /** Check whether like caption. */
  function looksLikeCaption(b) {
    return !!(b && b.type === 'paragraph' && /^(figure|table|chart|source|note)\b/i.test(String(b.text || '')));
  }

  /**
   * Blocks that must travel with the one after them:
   *  - headings (never alone at the bottom of a page)
   *  - the lead item of a list (no single bullet stranded)
   *  - any block with keepWithNext:true
   */
  function keepsWithNext(block, next) {
    if (!block || !next || isBreak(next)) return false;
    if (block.keepWithNext === true) return true;
    if (isHeading(block)) return true;
    return false;
  }

  /** Captions (or anything with keepWithPrev) stay under their object. */
  function keepsWithPrev(prev, block) {
    if (!prev || !block) return false;
    if (block.keepWithPrev === true) return true;
    return isObject(prev) && looksLikeCaption(block);
  }

  /** Compute paginate. Returns an object containing pages, pageWidth, pageHeight, margins, chrome, contentWidth. */
  function paginate(doc, opts) {
    opts = opts || {};
    const measured = opts.heights || null;
    const geo = geometry(doc);
    const blocks = (doc && doc.content) || [];
    const pages = [];
    let ids = [];
    let used = 0;
    let colCount = geo.columns;
    let sectionIndex = 0;
    let usable = geo.usable;
    let nextOpener = null;

    /** Compute usable for. Returns the result of Math.max. */
    function usableFor(index) {
      const sec = sectionAt(doc, index);
      const ch = chromeHeightsFor(sec);
      return Math.max(120, geo.pageHeight - geo.margins.top - geo.margins.bottom - ch.header - ch.footer);
    }

    /** Flush closer id. */
    function flush(closerId) {
      pages.push({
        blockIds: ids.slice(),
        columns: colCount,
        sectionIndex: sectionIndex,
        openerBreakId: nextOpener,
        closerBreakId: closerId || null,
        createdByBreakId: null,
      });
      nextOpener = closerId || null;
      ids = [];
      used = 0;
    }

    const heights = new Array(blocks.length);
    /** Compute h. Returns i from heights. */
    function h(i) {
      if (heights[i] == null) {
        heights[i] = estimateHeight(doc, blocks[i], columnWidth(geo, colCount), measured);
      }
      return heights[i];
    }

    /** Height of the group that must land together with block i (keep-with-next chain + trailing caption). */
    function groupHeight(i) {
      let total = h(i);
      let j = i;
      while (j + 1 < blocks.length && keepsWithNext(blocks[j], blocks[j + 1])) {
        j += 1;
        total += h(j);
      }
      if (j + 1 < blocks.length && keepsWithPrev(blocks[j], blocks[j + 1])) {
        total += h(j + 1);
      }
      return total;
    }

    if (blocks.length) usable = usableFor(0);

    for (let bi = 0; bi < blocks.length; bi++) {
      const block = blocks[bi];
      if (!block) continue;
      if (block.type === 'pageBreak') {
        if (ids.length) flush(block.id);
        else {
          pages.push({
            blockIds: [],
            columns: colCount,
            sectionIndex: sectionIndex,
            openerBreakId: nextOpener,
            closerBreakId: null,
            createdByBreakId: block.id,
          });
          nextOpener = block.id;
        }
        continue;
      }
      if (block.type === 'sectionBreak') {
        if (ids.length) flush();
        if (block.columns != null) colCount = Math.max(1, Math.min(3, Number(block.columns) || 1));
        sectionIndex = (typeof WriterSections !== 'undefined' && WriterSections.sectionIndexAtContent)
          ? WriterSections.sectionIndexAtContent(doc, bi)
          : sectionIndex + 1;
        usable = usableFor(bi);
        for (let k = bi; k < heights.length; k++) heights[k] = null;
        ids.push(block.id);
        used = 0;
        continue;
      }
      const own = h(bi);
      const prev = bi > 0 ? blocks[bi - 1] : null;
      const glued = ids.length && prev && keepsWithPrev(prev, block) && ids[ids.length - 1] === prev.id;
      const need = groupHeight(bi);
      const fitsGroup = used + need <= usable;
      const fitsOwn = used + own <= usable;

      if (ids.length && !glued) {
        const kwn = keepsWithNext(block, blocks[bi + 1]);
        const kwp = bi + 1 < blocks.length && keepsWithPrev(block, blocks[bi + 1]);
        if (kwn || kwp) {
          // Keep-with-next chains: move the whole group when it will not fit.
          // If the group is taller than a page, at least keep this block with the next one.
          const minNeed = own + h(bi + 1);
          if (!fitsGroup && (need <= usable || used + minNeed > usable)) flush();
        } else if (!fitsOwn) {
          flush();
        } else if (geo.widowControl && typeof block.text === 'string' && !isHeading(block)) {
          // Orphan floor: a multi-line paragraph should not leave a single line's worth of space.
          const lines = lineCount(doc, block, columnWidth(geo, colCount));
          const perLine = own / Math.max(1, lines);
          const remaining = usable - used;
          if (lines >= MIN_LINES && remaining < perLine * MIN_LINES && remaining < own) flush();
        }
      } else if (glued && !fitsOwn) {
        // Pull the object back with its caption rather than orphan the caption.
        const prevId = ids.pop();
        used -= h(bi - 1);
        if (ids.length) flush();
        ids.push(prevId);
        used = h(bi - 1);
      }
      ids.push(block.id);
      used += own;
    }
    if (ids.length || !pages.length) flush();

    return {
      pages: pages,
      pageWidth: geo.pageWidth,
      pageHeight: geo.pageHeight,
      margins: geo.margins,
      chrome: geo.chrome,
      contentWidth: geo.contentWidth,
      geometry: geo,
      measured: !!measured,
    };
  }

  /** Compute pages signature. Returns the result of map.join. */
  function pagesSignature(layout) {
    return (layout.pages || []).map(/** Compute join. */ function (p) {
      return (p.blockIds || []).join(',');
    }).join('|');
  }

  /**
   * Put a page break on every soft page boundary so later edits cannot
   * merge or split neighboring sheets.
   */
  function ensureSheetBreaks(doc, layout) {
    const pages = (layout && layout.pages) || [];
    const content = (doc && doc.content) || [];
    for (let i = pages.length - 1; i >= 1; i--) {
      const page = pages[i];
      if (!page || page.openerBreakId || page.createdByBreakId) continue;
      const first = (page.blockIds || [])[0];
      if (!first) continue;
      const idx = content.findIndex(/** Reuse b and match b.id to first. */ function (b) { return b && b.id === first; });
      if (idx <= 0) continue;
      const prev = content[idx - 1];
      if (prev && (prev.type === 'pageBreak' || prev.type === 'sectionBreak')) continue;
      const br = (typeof WriterModel !== 'undefined' && WriterModel.pageBreakBlock)
        ? WriterModel.pageBreakBlock()
        : { id: 'brk-sheet-' + i + '-' + first, type: 'pageBreak' };
      content.splice(idx, 0, br);
    }
  }

  /**
   * Insert one blank sheet after pageIndex (last page when omitted).
   * A following break keeps the new paragraph from sharing the next sheet.
   */
  function insertSheet(doc, pageIndex, heights) {
    const layout = paginate(doc, { heights: heights || null });
    const pages = layout.pages || [];
    if (!pages.length || !doc) return layout;
    const idx = pageIndex == null ? pages.length - 1 : pageIndex;
    const page = pages[idx] || pages[pages.length - 1];
    const para = WriterModel.emptyParagraph();
    const br = WriterModel.pageBreakBlock();
    const anchor = (page.blockIds && page.blockIds.length)
      ? page.blockIds[page.blockIds.length - 1]
      : (page.createdByBreakId || page.closerBreakId || page.openerBreakId || null);
    const anchorBlock = anchor && (doc.content || []).find(/** Reuse b and match b.id to anchor. */ function (b) { return b && b.id === anchor; });
    const blank = anchorBlock && (!page.blockIds || !page.blockIds.length) && anchorBlock.type === 'pageBreak';
    if (!anchor) {
      doc.content.push(br, para);
    } else if (blank) {
      const anchorIdx = doc.content.findIndex(/** Reuse b and match b.id to anchor. */ function (b) { return b && b.id === anchor; });
      const next = anchorIdx >= 0 ? doc.content[anchorIdx + 1] : null;
      WriterModel.insertAfter(doc, anchor, para);
      const follows = next && next.type !== 'pageBreak' && next.type !== 'sectionBreak';
      if (follows) WriterModel.insertAfter(doc, para.id, WriterModel.pageBreakBlock());
    } else {
      const anchorIdx = doc.content.findIndex(/** Reuse b and match b.id to anchor. */ function (b) { return b && b.id === anchor; });
      const next = anchorIdx >= 0 ? doc.content[anchorIdx + 1] : null;
      WriterModel.insertAfter(doc, anchor, br);
      WriterModel.insertAfter(doc, br.id, para);
      const follows = next && next.type !== 'pageBreak' && next.type !== 'sectionBreak';
      if (follows) WriterModel.insertAfter(doc, para.id, WriterModel.pageBreakBlock());
    }
    const nextLayout = paginate(doc, { heights: heights || null });
    nextLayout.insertedId = para.id;
    return nextLayout;
  }

  /**
   * Remove exactly one sheet. Neighbors are pinned with page breaks first.
   * Returns the removed nodes and where they sat, or null if it is the only page.
   */
  function extractSheet(doc, pageIndex, heights) {
    let layout = paginate(doc, { heights: heights || null });
    if (!layout.pages || layout.pages.length <= 1) return null;
    if (pageIndex == null || pageIndex < 0 || pageIndex >= layout.pages.length) return null;
    ensureSheetBreaks(doc, layout);
    layout = paginate(doc, { heights: heights || null });
    if (!layout.pages || layout.pages.length <= 1) return null;
    if (pageIndex >= layout.pages.length) return null;
    const ids = pageRemovalIds(layout, pageIndex);
    if (!ids || !ids.length) return null;
    const idSet = {};
    ids.forEach(/** Update idSet.id from ids. */ function (id) { idSet[id] = 1; });
    const removed = [];
    let insertBeforeId = null;
    let seen = false;
    (doc.content || []).forEach(/** Update seen, insertBeforeId from the current entry. */ function (b) {
      if (!b) return;
      if (idSet[b.id]) {
        seen = true;
        removed.push(JSON.parse(JSON.stringify(b)));
        return;
      }
      if (seen && !insertBeforeId) insertBeforeId = b.id;
    });
    ids.forEach(/** Apply WriterModel.removeBlock to this entry. */ function (id) { WriterModel.removeBlock(doc, id); });
    return { removed: removed, insertBeforeId: insertBeforeId, pageIndex: pageIndex };
  }

  /** Restore sheet. */
  function restoreSheet(doc, item) {
    if (!doc || !item || !item.removed || !item.removed.length) return false;
    const blocks = item.removed.map(/** Reuse copy. */ function (b) {
      const copy = JSON.parse(JSON.stringify(b));
      const clash = (doc.content || []).some(/** Reuse x and match x.id to copy.id. */ function (x) { return x && x.id === copy.id; });
      if (clash && WriterModel.uid) copy.id = WriterModel.uid(copy.type === 'pageBreak' ? 'brk' : 'blk');
      return copy;
    });
    const idx = item.insertBeforeId
      ? (doc.content || []).findIndex(/** Reuse b and match b.id to item.insert before id. */ function (b) { return b && b.id === item.insertBeforeId; })
      : -1;
    if (idx >= 0) {
      blocks.forEach(/** Apply doc.content.splice to this entry. */ function (b, k) { doc.content.splice(idx + k, 0, b); });
    } else {
      blocks.forEach(/** Collect this entry in doc.content. */ function (b) { doc.content.push(b); });
    }
    return true;
  }

  /**
   * Block ids to remove so this page disappears.
   * Includes the page break that kept the sheet, not only the text on it.
   * Returns null when this is the only page.
   */
  function pageRemovalIds(layout, pageIndex) {
    const pages = (layout && layout.pages) || [];
    if (pages.length <= 1) return null;
    if (pageIndex == null || pageIndex < 0 || pageIndex >= pages.length) return null;
    const page = pages[pageIndex];
    const ids = (page.blockIds || []).slice();
    const breakId = page.createdByBreakId || (pageIndex === 0 ? page.closerBreakId : page.openerBreakId);
    if (breakId && ids.indexOf(breakId) < 0) ids.push(breakId);
    return ids.length ? ids : null;
  }

  /** Map blockId → page index (0-based). */
  function pageIndexMap(layout) {
    const map = {};
    (layout.pages || []).forEach(/** Apply forEach to this entry. */ function (p, i) {
      (p.blockIds || []).forEach(/** Update map.id from the current entry. */ function (id) { map[id] = i; });
    });
    return map;
  }

  /** Compute page of. Returns the value selected by the condition. */
  function pageOf(doc, blockId, layout) {
    const lay = layout || paginate(doc);
    const map = pageIndexMap(lay);
    return map[blockId] == null ? -1 : map[blockId];
  }

  /** Pages whose block membership changed between two layouts. */
  function dirtyPages(prevLayout, nextLayout) {
    const a = (prevLayout && prevLayout.pages) || [];
    const b = (nextLayout && nextLayout.pages) || [];
    const out = [];
    const n = Math.max(a.length, b.length);
    for (let i = 0; i < n; i++) {
      const pa = a[i] ? (a[i].blockIds || []).join(',') + '#' + (a[i].columns || 1) : null;
      const pb = b[i] ? (b[i].blockIds || []).join(',') + '#' + (b[i].columns || 1) : null;
      if (pa !== pb) out.push(i);
    }
    return out;
  }

  /**
   * Pages that must be measured and painted again given a set of changed
   * block ids. Membership changes (dirtyPages) are unioned in.
   */
  function pagesForBlocks(layout, blockIds) {
    const map = pageIndexMap(layout);
    const out = [];
    (blockIds || []).forEach(/** Apply out.indexOf to this entry. */ function (id) {
      const i = map[id];
      if (i == null) return;
      if (out.indexOf(i) < 0) out.push(i);
    });
    return out;
  }

  /** `@page` rule matching the canvas box (px → pt). */
  function printPageRule(doc) {
    const geo = geometry(doc);
    const paper = { letter: [612, 792], a4: [595.28, 841.89], legal: [612, 1008] }[geo.size];
    let w;
    let h;
    if (paper) {
      const landscape = geo.orientation === 'landscape';
      w = landscape ? paper[1] : paper[0];
      h = landscape ? paper[0] : paper[1];
    } else {
      w = Math.round(geo.pageWidth * 0.75 * 100) / 100;
      h = Math.round(geo.pageHeight * 0.75 * 100) / 100;
    }
    return '@page{size:' + w + 'pt ' + h + 'pt;margin:0}';
  }

  /**
   * Stamp the live document's page box onto the editor so print uses the
   * same boxes as the canvas — no second layout, no hardcoded letter.
   */
  function applyPrintGeometry(doc, root) {
    const geo = geometry(doc);
    if (typeof document === 'undefined') return geo;
    const el = root || document.documentElement;
    if (el && el.style && el.style.setProperty) {
      el.style.setProperty('--wr-page-width', geo.pageWidth + 'px');
      el.style.setProperty('--wr-page-height', geo.pageHeight + 'px');
      el.style.setProperty('--wr-margin-top', geo.margins.top + 'px');
      el.style.setProperty('--wr-margin-right', geo.margins.right + 'px');
      el.style.setProperty('--wr-margin-bottom', geo.margins.bottom + 'px');
      el.style.setProperty('--wr-margin-left', geo.margins.left + 'px');
      el.setAttribute('data-writer-page', geo.size || 'letter');
    }
    let tag = document.getElementById('wr-print-geo');
    if (!tag) {
      tag = document.createElement('style');
      tag.id = 'wr-print-geo';
      document.head.appendChild(tag);
    }
    tag.textContent = '@media print{' + printPageRule(doc) +
      '.w-page{width:var(--wr-page-width) !important;height:var(--wr-page-height) !important;' +
      'min-height:var(--wr-page-height) !important;transform:none !important}}';
    return geo;
  }

  return {
    DEFAULT_MARGINS, CHROME_H, COLUMN_GAP, MIN_LINES,
    estimateHeight, lineCount, paginate, geometry, columnWidth, chromeHeights, chromeHeightsFor,
    wrapText,
    pagesSignature, pageIndexMap, pageOf, dirtyPages, pagesForBlocks, wrapLineCount,
    keepsWithNext, keepsWithPrev, printPageRule, applyPrintGeometry, pageRemovalIds,
    ensureSheetBreaks, insertSheet, extractSheet, restoreSheet,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterLayout = WriterLayout;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterLayout;
