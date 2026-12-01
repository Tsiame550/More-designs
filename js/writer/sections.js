/**
 * writer/sections.js — Section/column breaks, regions, and page chrome.
 */
const WriterSections = (/** Initialize the sections module in its private scope. */ () => {
  'use strict';

  /** Compute uid. */
  function uid(prefix) {
    if (typeof WriterModel !== 'undefined' && WriterModel.uid) return WriterModel.uid(prefix);
    return (prefix || 'sec') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  /** Normalize section. Returns sec. */
  function normalizeSection(sec) {
    sec = sec || {};
    if (!sec.id) sec.id = uid('sec');
    if (!sec.header) sec.header = { enabled: false, content: [] };
    if (!sec.footer) sec.footer = { enabled: false, content: [], pageNumbers: false };
    if (!Array.isArray(sec.header.content)) sec.header.content = [];
    if (!Array.isArray(sec.footer.content)) sec.footer.content = [];
    if (sec.header.enabled == null) sec.header.enabled = false;
    if (sec.footer.enabled == null) sec.footer.enabled = false;
    if (sec.footer.pageNumbers == null) sec.footer.pageNumbers = false;
    if (sec.header.right == null) sec.header.right = '';
    if (sec.header.firstText == null) sec.header.firstText = '';
    if (sec.header.firstRight == null) sec.header.firstRight = '';
    if (sec.footer.firstText == null) sec.footer.firstText = '';
    if (sec.differentFirstPage == null) sec.differentFirstPage = false;
    if (sec.locked == null) sec.locked = false;
    return sec;
  }

  /** Ensure sections. Returns sections from doc. */
  function ensureSections(doc) {
    if (!doc || typeof doc !== 'object') return [];
    if (!Array.isArray(doc.sections) || !doc.sections.length) {
      doc.sections = [normalizeSection({ id: uid('sec') })];
    }
    doc.sections = doc.sections.map(normalizeSection);
    return doc.sections;
  }

  /** Compute slot text. */
  function slotText(slot) {
    if (!slot) return '';
    const c = slot.content;
    if (c && c.length) return c.map(/** Select b.text or build the formatted text. */ function (b) { return b.text || ''; }).join(' ');
    return slot.text || '';
  }

  /** Set slot text. */
  function setSlotText(slot, text) {
    if (!slot) return;
    const M = typeof WriterModel !== 'undefined' ? WriterModel : null;
    slot.content = text
      ? [{ id: (M && M.uid) ? M.uid('chr') : uid('chr'), type: 'paragraph', styleId: 'normal', text: text, marks: [] }]
      : [];
    slot.text = text || '';
  }

  /** Compute base columns. Returns the result of Math.max. */
  function baseColumns(doc) {
    const n = doc && doc.pageSetup && doc.pageSetup.columns;
    return Math.max(1, Math.min(3, Number(n) || 1));
  }

  /** Compute columns at. Returns cols. */
  function columnsAt(doc, index) {
    let cols = baseColumns(doc);
    const content = (doc && doc.content) || [];
    for (let i = 0; i < index && i < content.length; i++) {
      const b = content[i];
      if (b && b.type === 'sectionBreak' && b.columns != null) {
        cols = Math.max(1, Math.min(3, Number(b.columns) || 1));
      }
    }
    return cols;
  }

  /** Compute regions. Returns out. */
  function regions(doc) {
    const content = (doc && doc.content) || [];
    let cols = baseColumns(doc);
    const out = [];
    let cur = { columns: cols, start: 0, blockIds: [] };
    content.forEach(/** Update cols, cur from content. */ function (b, i) {
      if (!b) return;
      if (b.type === 'sectionBreak') {
        if (cur.blockIds.length) out.push(cur);
        if (b.columns != null) cols = Math.max(1, Math.min(3, Number(b.columns) || 1));
        cur = { columns: cols, start: i + 1, blockIds: [], breakId: b.id };
        return;
      }
      cur.blockIds.push(b.id);
    });
    if (cur.blockIds.length || !out.length) out.push(cur);
    return out;
  }

  /** Apply region style. */
  function applyRegionStyle(el, columns) {
    const n = Math.max(1, Math.min(3, Number(columns) || 1));
    if (n > 1) {
      el.style.columnCount = String(n);
      el.style.columnGap = '28px';
      el.style.columnRule = '1px solid #E5E7EB';
      el.style.columnFill = 'balance';
    } else {
      el.style.columnCount = '';
      el.style.columnGap = '';
      el.style.columnRule = '';
      el.style.columnFill = '';
    }
  }

  /** Compute section index from break. Returns the result of Math.min. */
  function sectionIndexFromBreak(doc, breakBlock, fallback) {
    const sections = ensureSections(doc);
    if (breakBlock && breakBlock.sectionId) {
      const found = sections.findIndex(/** Match s.id to break block.section id. */ function (s) { return s.id === breakBlock.sectionId; });
      if (found >= 0) return found;
    }
    return Math.min(sections.length - 1, Math.max(0, fallback));
  }

  /** Compute section index at content. Returns the result of Math.max. */
  function sectionIndexAtContent(doc, contentIndex) {
    const sections = ensureSections(doc);
    const content = doc.content || [];
    let secIdx = 0;
    const lim = Math.max(0, Math.min(content.length - 1, contentIndex));
    for (let i = 0; i <= lim; i++) {
      const b = content[i];
      if (b && b.type === 'sectionBreak') {
        secIdx = sectionIndexFromBreak(doc, b, secIdx + 1);
      }
    }
    return Math.max(0, Math.min(sections.length - 1, secIdx));
  }

  /** Compute section index for page. Returns the result of sectionIndexAtContent. */
  function sectionIndexForPage(doc, page) {
    const content = doc.content || [];
    const ids = (page && page.blockIds) || [];
    if (!ids.length) return 0;
    let idx = content.findIndex(/** Reuse b and match b.id to ids. */ function (b) { return b && b.id === ids[0]; });
    if (idx < 0) idx = 0;
    return sectionIndexAtContent(doc, idx);
  }

  /** Compute page in section. */
  function pageInSection(doc, pages, pageIndex) {
    const want = sectionIndexForPage(doc, pages[pageIndex]);
    let n = 0;
    for (let p = 0; p <= pageIndex; p++) {
      if (sectionIndexForPage(doc, pages[p]) === want) {
        if (p === pageIndex) return n;
        n += 1;
      }
    }
    return 0;
  }

  /** Compute chrome for page. Returns an object containing sectionIndex, sectionId, pageInSection, useFirst, headerOn, footerOn. */
  function chromeForPage(doc, pages, pageIndex) {
    if (typeof WriterPublishing !== 'undefined') { const book = WriterPublishing.chrome(doc, pages, pageIndex); if (book) return book; }
    const sections = ensureSections(doc);
    const secIdx = sectionIndexForPage(doc, pages[pageIndex]);
    const sec = sections[secIdx] || sections[0];
    const pin = pageInSection(doc, pages, pageIndex);
    const useFirst = !!(sec.differentFirstPage && pin === 0);
    const headerOn = !!(sec.header && sec.header.enabled === true);
    const footerOn = !!(sec.footer && sec.footer.enabled === true);
    const pageNums = !!(sec.footer && sec.footer.pageNumbers === true);
    let header = '';
    let headerRight = '';
    let footer = '';
    if (useFirst) {
      header = sec.header.firstText || '';
      headerRight = sec.header.firstRight || '';
      footer = sec.footer.firstText || '';
    } else {
      header = slotText(sec.header);
      headerRight = sec.header.right || '';
      footer = slotText(sec.footer);
    }
    if (sec.header && sec.header.bookPageNumbers) headerRight = [headerRight, String(pageIndex + 1)].filter(Boolean).join(' ');
    return {
      sectionIndex: secIdx,
      sectionId: sec.id,
      pageInSection: pin,
      useFirst: useFirst,
      headerOn: headerOn,
      footerOn: footerOn,
      pageNumbers: pageNums,
      header: header,
      headerRight: headerRight,
      footer: footer,
      pageLabel: String(pageIndex + 1),
    };
  }

  /** Set different first page. Returns sec. */
  function setDifferentFirstPage(doc, on, sectionIndex) {
    const sections = ensureSections(doc);
    const i = sectionIndex == null ? 0 : sectionIndex;
    const sec = sections[i] || sections[0];
    sec.differentFirstPage = !!on;
    if (sec.differentFirstPage) {
      if (!sec.header.firstText && slotText(sec.header)) {
        // leave first page blank by default for cover-style letters
        sec.header.firstText = sec.header.firstText || '';
      }
    }
    return sec;
  }

  /** Set chrome. */
  function setChrome(doc, which, text, opts) {
    opts = opts || {};
    const sections = ensureSections(doc);
    const i = opts.sectionIndex == null ? 0 : opts.sectionIndex;
    const sec = sections[Math.max(0, Math.min(sections.length - 1, i))];
    const first = !!opts.first;
    if (which === 'headerRight') {
      if (first) sec.header.firstRight = text || '';
      else sec.header.right = text || '';
      return;
    }
    if (which === 'header') {
      if (first) sec.header.firstText = text || '';
      else setSlotText(sec.header, text || '');
      return;
    }
    if (which === 'footer') {
      if (first) sec.footer.firstText = text || '';
      else setSlotText(sec.footer, text || '');
    }
  }

  /** Start new section. Returns an object containing section, block. */
  function startNewSection(doc, opts) {
    opts = opts || {};
    const sections = ensureSections(doc);
    const prev = sections[sections.length - 1];
    const sec = normalizeSection({
      id: uid('sec'),
      differentFirstPage: false,
      header: {
        enabled: !(prev.header && prev.header.enabled === false),
        content: JSON.parse(JSON.stringify((prev.header && prev.header.content) || [])),
        right: (prev.header && prev.header.right) || '',
        firstText: '',
        firstRight: '',
        text: prev.header && prev.header.text,
      },
      footer: {
        enabled: !(prev.footer && prev.footer.enabled === false),
        content: JSON.parse(JSON.stringify((prev.footer && prev.footer.content) || [])),
        pageNumbers: !(prev.footer && prev.footer.pageNumbers === false),
        firstText: '',
        text: prev.footer && prev.footer.text,
      },
    });
    sections.push(sec);
    const M = typeof WriterModel !== 'undefined' ? WriterModel : null;
    const block = M && M.sectionBreakBlock
      ? M.sectionBreakBlock({ columns: opts.columns, sectionId: sec.id })
      : { id: uid('sbrk'), type: 'sectionBreak', startPage: true, sectionId: sec.id, columns: opts.columns };
    if (opts.columns != null) block.columns = Math.max(1, Math.min(3, Number(opts.columns) || 1));
    block.sectionId = sec.id;
    return { section: sec, block: block };
  }

  /** Set locked. Returns sec. */
  function setLocked(doc, sectionIndex, on) {
    const sections = ensureSections(doc);
    const i = sectionIndex == null ? 0 : Math.max(0, Math.min(sections.length - 1, sectionIndex));
    const sec = sections[i];
    sec.locked = !!on;
    return sec;
  }

  /** Check whether locked. */
  function isLocked(doc, sectionIndex) {
    const sections = ensureSections(doc);
    const i = sectionIndex == null ? 0 : Math.max(0, Math.min(sections.length - 1, sectionIndex));
    return !!(sections[i] && sections[i].locked);
  }

  /** Check whether content index locked. Returns the result of isLocked. */
  function isContentIndexLocked(doc, contentIndex) {
    return isLocked(doc, sectionIndexAtContent(doc, contentIndex));
  }

  /** Check whether block locked. Returns the result of isContentIndexLocked. */
  function isBlockLocked(doc, blockId) {
    const content = (doc && doc.content) || [];
    const idx = content.findIndex(/** Reuse b and match b.id to block id. */ function (b) { return b && b.id === blockId; });
    if (idx < 0) return false;
    return isContentIndexLocked(doc, idx);
  }

  return {
    baseColumns, columnsAt, regions, applyRegionStyle,
    ensureSections, normalizeSection, slotText,
    sectionIndexAtContent, sectionIndexForPage, pageInSection, chromeForPage,
    setDifferentFirstPage, setChrome, startNewSection,
    setLocked, isLocked, isContentIndexLocked, isBlockLocked,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterSections = WriterSections;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterSections;
