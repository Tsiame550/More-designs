/**
 * writer/model.js — Canonical document mutations (no DOM).
 */
const WriterModel = (/** Initialize the model module in its private scope. */ () => {
  'use strict';

  const TEXT_TYPES = { paragraph: 1, heading: 1, listItem: 1 };
  const MAX_BLOCKS = 10000;

  /** Clone doc. Returns the parsed JSON value. */
  function clone(doc) {
    return JSON.parse(JSON.stringify(doc));
  }

  /** Compute uid. */
  function uid(prefix) {
    return (prefix || 'blk') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  /** Ensure doc. Returns doc. */
  function ensureDoc(doc) {
    if (!doc || typeof doc !== 'object') return doc;
    if (!Array.isArray(doc.content) || !doc.content.length) {
      doc.content = [{ id: uid('blk'), type: 'paragraph', styleId: 'normal', text: '', marks: [] }];
    }
    if (!doc.pageSetup) {
      doc.pageSetup = {
        size: 'letter', width: 816, height: 1056, orientation: 'portrait',
        margins: { top: 96, right: 96, bottom: 96, left: 96 }, columns: 1,
      };
    }
    if (!doc.pageSetup.margins) doc.pageSetup.margins = { top: 96, right: 96, bottom: 96, left: 96 };
    if (!Array.isArray(doc.styles) || !doc.styles.length) {
      doc.styles = [
        { id: 'normal', name: 'Normal', kind: 'paragraph', fontFamily: 'Calibri, sans-serif', fontSize: 11, lineHeight: 1.55, spaceAfter: 8 },
        { id: 'h1', name: 'Heading 1', kind: 'heading', level: 1, fontFamily: 'Calibri, sans-serif', fontSize: 26, fontWeight: 700, lineHeight: 1.2, spaceAfter: 8 },
        { id: 'h2', name: 'Heading 2', kind: 'heading', level: 2, fontFamily: 'Calibri, sans-serif', fontSize: 16, fontWeight: 600, lineHeight: 1.3, spaceAfter: 8 },
        { id: 'h3', name: 'Heading 3', kind: 'heading', level: 3, fontFamily: 'Calibri, sans-serif', fontSize: 13, fontWeight: 600, lineHeight: 1.35, spaceAfter: 8 },
      ];
    }
    if (!Array.isArray(doc.sections) || !doc.sections.length) {
      doc.sections = [{ id: uid('sec'), header: { enabled: false, content: [] }, footer: { enabled: false, content: [], pageNumbers: false } }];
    }
    if (typeof WriterSections !== 'undefined' && WriterSections.ensureSections) {
      WriterSections.ensureSections(doc);
    } else {
      doc.sections.forEach(/** Update sec.header, sec.footer, sec.header.content from doc.sections. */ function (sec) {
        if (!sec.header) sec.header = { enabled: false, content: [] };
        if (!sec.footer) sec.footer = { enabled: false, content: [], pageNumbers: false };
        if (!Array.isArray(sec.header.content)) sec.header.content = [];
        if (!Array.isArray(sec.footer.content)) sec.footer.content = [];
        if (sec.header.right == null) sec.header.right = '';
        if (sec.differentFirstPage == null) sec.differentFirstPage = false;
        if (sec.header.firstText == null) sec.header.firstText = '';
        if (sec.header.firstRight == null) sec.header.firstRight = '';
        if (sec.footer.firstText == null) sec.footer.firstText = '';
      });
    }
    if (!doc.pageSetup.background) doc.pageSetup.background = '#ffffff';
    if (doc.pageSetup.columns == null) doc.pageSetup.columns = 1;
    const sec = doc.sections[0];
    // Strip automatic chrome seeded by older Writer builds.
    if (sec.header && sec.header.seeded) {
      if (headerText(doc) === 'more') setChromeText(doc, 'header', '');
      if (sec.header.right) sec.header.right = '';
      sec.header.enabled = false;
      sec.footer.enabled = false;
      sec.footer.pageNumbers = false;
      delete sec.header.seeded;
    }
    if (sec.header.enabled == null) sec.header.enabled = false;
    if (sec.footer.enabled == null) sec.footer.enabled = false;
    if (sec.header.right == null) sec.header.right = '';
    if (!doc.citations || typeof doc.citations !== 'object') doc.citations = { style: 'apa', sources: [] };
    if (!doc.citations.style) doc.citations.style = 'apa';
    if (!Array.isArray(doc.citations.sources)) doc.citations.sources = [];
    doc.citations.sources = doc.citations.sources.filter(/** Reuse s and select s.verified and select s.doi and select s.title. */ function (s) {
      return s && s.verified && s.doi && s.title;
    });
    if (!Array.isArray(doc.fields)) doc.fields = [];
    if (!Array.isArray(doc.footnotes)) doc.footnotes = [];
    if (!doc.publish || typeof doc.publish !== 'object') {
      doc.publish = { url: '', publishedAt: '', provider: '', count: 0 };
    }
    if (!doc.trackChanges || typeof doc.trackChanges !== 'object') {
      doc.trackChanges = { enabled: false, suggestions: [], activeId: '' };
    }
    if (!Array.isArray(doc.objects)) doc.objects = [];
    if (!('brandKitId' in doc)) doc.brandKitId = null;
    if (!Array.isArray(doc.assetIds)) doc.assetIds = [];
    if (!Array.isArray(doc.libraryRefs)) doc.libraryRefs = [];
    if (!doc.brandKit || typeof doc.brandKit !== 'object') doc.brandKit = { id: '', label: '' };
    if (!doc.meta) doc.meta = { title: 'Untitled document', locale: 'en' };
    doc.content.forEach(/** Update b.text, b.marks from doc.content. */ function (b) {
      if (TEXT_TYPES[b.type]) {
        if (typeof b.text !== 'string') b.text = '';
        if (!Array.isArray(b.marks)) b.marks = [];
      }
    });
    return doc;
  }

  /** Compute style by id. */
  function styleById(doc, id) {
    return (doc.styles || []).find(/** Match s.id to id. */ function (s) { return s.id === id; }) || null;
  }

  /** Block index. Returns the result of doc.content.findIndex. */
  function blockIndex(doc, id) {
    return doc.content.findIndex(/** Match b.id to id. */ function (b) { return b.id === id; });
  }

  /** Check whether text block. */
  function isTextBlock(b) {
    return !!(b && TEXT_TYPES[b.type]);
  }

  /** Compute empty paragraph. Returns an object containing id, type, styleId, text, marks. */
  function emptyParagraph() {
    return { id: uid('blk'), type: 'paragraph', styleId: 'normal', text: '', marks: [] };
  }

  /** Compute heading block. Returns an object containing id, type, styleId, level, text, marks. */
  function headingBlock(level, text) {
    const styleId = level === 1 ? 'h1' : level === 2 ? 'h2' : 'h3';
    return { id: uid('blk'), type: 'heading', styleId: styleId, level: level, text: text || '', marks: [] };
  }

  /** Compute list item block. Returns an object containing id, type, ordered, indent, text, marks. */
  function listItemBlock(ordered, text) {
    return { id: uid('blk'), type: 'listItem', ordered: !!ordered, indent: 0, text: text || '', marks: [] };
  }

  /** Compute page break block. Returns an object containing id, type. */
  function pageBreakBlock() {
    return { id: uid('brk'), type: 'pageBreak' };
  }

  /** Compute column break block. Returns an object containing id, type. */
  function columnBreakBlock() {
    return { id: uid('cbrk'), type: 'columnBreak' };
  }

  /** Compute section break block. Returns block. */
  function sectionBreakBlock(opts) {
    opts = opts || {};
    const block = { id: uid('sbrk'), type: 'sectionBreak', startPage: true };
    if (opts.columns != null) {
      block.columns = Math.max(1, Math.min(3, Number(opts.columns) || 1));
    }
    if (opts.sectionId) block.sectionId = opts.sectionId;
    return block;
  }

  /** Compute citation group block. Returns an object containing id, type, heading. */
  function citationGroupBlock() {
    return { id: uid('bib'), type: 'citationGroup', heading: 'References' };
  }

  /** Compute toc block. Returns an object containing id, type, title, maxLevel, entries. */
  function tocBlock(opts) {
    if (typeof WriterToc !== 'undefined' && WriterToc.tocBlock) return WriterToc.tocBlock(opts);
    opts = opts || {};
    return {
      id: uid('toc'),
      type: 'toc',
      title: opts.title || 'Contents',
      maxLevel: opts.maxLevel == null ? 3 : Number(opts.maxLevel) || 3,
      entries: Array.isArray(opts.entries) ? opts.entries : [],
    };
  }

  /** Compute figure block. Returns an object containing id, type, src, alt, caption, width. */
  function figureBlock(src, opts) {
    opts = opts || {};
    return {
      id: uid('fig'),
      type: 'figure',
      src: src || '',
      alt: opts.alt || '',
      caption: opts.caption || opts.alt || '',
      width: opts.width || 480,
      height: opts.height || 320,
      ocr: !!opts.ocr,
      assetId: opts.assetId || '',
    };
  }

  /** Compute field block. Returns field. */
  function fieldBlock(opts) {
    const F = typeof WriterForms !== 'undefined' ? WriterForms : null;
    const raw = Object.assign({ id: uid('fld') }, opts || {});
    const field = F ? F.normalize(raw) : raw;
    field.id = raw.id || uid('fld');
    field.type = 'field';
    return field;
  }

  /** Compute chart block. Returns an object containing id, type, chartType, title, color, color2. */
  function chartBlock(opts) {
    opts = opts || {};
    return {
      id: uid('cht'),
      type: 'chart',
      chartType: opts.chartType === 'line' ? 'line' : 'bar',
      title: opts.title || '',
      color: opts.color || '#1D4ED8',
      color2: opts.color2 || '#0F766E',
      seriesName: opts.seriesName || '',
      seriesName2: opts.seriesName2 || '',
      labels: Array.isArray(opts.labels) ? opts.labels : ['A', 'B', 'C'],
      values: Array.isArray(opts.values) ? opts.values.map(Number) : [40, 64, 88],
      values2: Array.isArray(opts.values2) ? opts.values2.map(Number) : null,
      tableId: opts.tableId || '',
      fromTable: opts.fromTable || { labelCol: 0, valueCol: 1, valueCol2: null, skipFooter: true },
      width: opts.width || 420,
      height: opts.height || 200,
    };
  }

  /** Compute qr block. Returns an object containing id, type, value, size. */
  function qrBlock(value, size) {
    return { id: uid('obj'), type: 'qr', value: value || '', size: size || 128 };
  }

  /** Compute barcode block. Returns an object containing id, type, value, format, height, barWidth. */
  function barcodeBlock(value, opts) {
    opts = opts || {};
    return {
      id: uid('obj'),
      type: 'barcode',
      value: value || '',
      format: opts.format || 'code128',
      height: opts.height || 64,
      barWidth: opts.barWidth || 2,
      showText: opts.showText !== false,
    };
  }

  /** Compute stamp block. Returns an object containing id, type, label, src, color, size. */
  function stampBlock(label, opts) {
    opts = opts || {};
    const design = Object.assign({
      shape: 'ring',
      ink: opts.color || '#8B1E1E',
      fill: 'none',
      outer: 'more',
      center: label || 'APPROVED',
      sub: '',
      weight: 4,
      rotate: -8,
      size: opts.size || 180,
      rings: 2,
    }, opts.design || {});
    if (label) design.center = label;
    return {
      id: uid('obj'),
      type: 'stamp',
      label: design.center,
      src: opts.src || '',
      color: design.ink,
      size: design.size,
      design: design,
    };
  }

  /** Compute signature block. Returns an object containing id, type, name, src, method. */
  function signatureBlock(opts) {
    opts = opts || {};
    return {
      id: uid('obj'),
      type: 'signature',
      name: opts.name || '',
      src: opts.src || '',
      method: opts.method || 'draw',
    };
  }

  /** Register object. */
  function registerObject(doc, block) {
    if (!Array.isArray(doc.objects)) doc.objects = [];
    doc.objects = doc.objects.filter(/** Reuse o and exclude matching o.block id and block.id. */ function (o) { return o && o.blockId !== block.id; });
    doc.objects.push({ id: block.id, kind: block.type, blockId: block.id });
  }

  /** Compute table block. Returns an object containing id, type, rows, headerRow, headerCol, footerRow. */
  function tableBlock(rows, cols, opts) {
    opts = opts || {};
    const r = Math.max(1, Math.min(50, Number(rows) || 2));
    const c = Math.max(1, Math.min(20, Number(cols) || 2));
    const body = [];
    const headerRow = !!opts.headerRow;
    const headerCol = !!opts.headerCol;
    const footerRow = !!opts.footerRow;
    const numbered = !!opts.numbered;
    for (let i = 0; i < r; i++) {
      const row = [];
      for (let j = 0; j < c; j++) {
        let text = '';
        if (headerRow && i === 0) text = opts.headers && opts.headers[j] ? opts.headers[j] : ('Column ' + (j + 1));
        else if (footerRow && i === r - 1) text = j === 0 ? 'Total' : '';
        else if (numbered && j === 0 && !(headerRow && i === 0)) text = String(headerRow ? i : i + 1);
        else if (headerCol && j === 0) text = 'Row ' + (headerRow ? i : i + 1);
        row.push({ text: text, marks: [] });
      }
      body.push(row);
    }
    return {
      id: uid('tbl'),
      type: 'table',
      rows: body,
      headerRow: headerRow,
      headerCol: headerCol,
      footerRow: footerRow,
      firstCol: !!opts.firstCol,
      lastCol: !!opts.lastCol,
      caption: opts.caption || '',
      captionPos: opts.captionPos || 'top',
      borders: opts.borders || 'all',
      borderColor: opts.borderColor || '#D1D5DB',
      borderWidth: opts.borderWidth == null ? 1 : Number(opts.borderWidth),
      borderStyle: opts.borderStyle || 'solid',
      headerFill: opts.headerFill || '#F3F4F6',
      headerColor: opts.headerColor || '#111827',
      bodyFill: opts.bodyFill || '#ffffff',
      stripeFill: opts.stripeFill || '#F9FAFB',
      stripe: opts.stripe || (opts.striped ? 'row' : 'none'),
      striped: opts.stripe === 'row' || opts.stripe === 'both' || !!opts.striped,
      textColor: opts.textColor || '#374151',
      accent: opts.accent || '#111827',
      fontFamily: opts.fontFamily || 'Calibri, sans-serif',
      fontSize: opts.fontSize == null ? 13 : Number(opts.fontSize),
      headerSize: opts.headerSize == null ? 13 : Number(opts.headerSize),
      align: opts.align || 'left',
      valign: opts.valign || 'top',
      tableAlign: opts.tableAlign || 'stretch',
      cellPad: opts.cellPad == null ? 8 : Number(opts.cellPad),
      compact: !!opts.compact,
      minHeight: opts.minHeight == null ? 0 : Number(opts.minHeight),
      widthPct: opts.widthPct == null ? 100 : Number(opts.widthPct),
      colWidth: opts.colWidth || 'equal',
      radius: opts.radius == null ? 0 : Number(opts.radius),
      shadow: !!opts.shadow,
      numbered: numbered,
      repeatHeader: opts.repeatHeader !== false,
      lineHeight: opts.lineHeight == null ? 1.4 : Number(opts.lineHeight),
      stylePreset: opts.stylePreset || 'grid',
    };
  }

  /** Normalize marks. Returns the result of filter.map.sort. */
  function normalizeMarks(marks) {
    return (marks || [])
      .filter(/** Complete filter. */ function (m) { return m && m.to > m.from; })
      .map(/** Reuse n. */ function (m) {
        const n = { type: m.type, from: m.from, to: m.to };
        if (m.href) n.href = m.href;
        if (m.sourceId) n.sourceId = m.sourceId;
        if (m.noteId) n.noteId = m.noteId;
        if (m.targetId) n.targetId = m.targetId;
        if (m.kind) n.kind = m.kind;
        return n;
      })
      .sort(/** Compare a.from with b.from or compare a.to with b.to. */ function (a, b) { return a.from - b.from || a.to - b.to; });
  }

  /** Compute range has mark. */
  function rangeHasMark(marks, from, to, type) {
    if (to <= from) return false;
    let covered = 0;
    (marks || []).forEach(/** Update covered from the current entry. */ function (m) {
      if (m.type !== type) return;
      const a = Math.max(from, m.from);
      const b = Math.min(to, m.to);
      if (b > a) covered += b - a;
    });
    return covered >= (to - from);
  }

  /** Remove mark type. Returns the result of normalizeMarks. */
  function removeMarkType(marks, from, to, type) {
    const next = [];
    (marks || []).forEach(/** Collect this entry in next. */ function (m) {
      if (m.type !== type) { next.push(m); return; }
      if (m.to <= from || m.from >= to) { next.push(m); return; }
      if (m.from < from) next.push(Object.assign({}, m, { to: from }));
      if (m.to > to) next.push(Object.assign({}, m, { from: to }));
    });
    return normalizeMarks(next);
  }

  /** Add mark. Returns the result of normalizeMarks. */
  function addMark(marks, from, to, type, attrs) {
    if (to <= from) return normalizeMarks(marks);
    const cleaned = removeMarkType(marks, from, to, type);
    const mark = { type: type, from: from, to: to };
    if (attrs && attrs.href) mark.href = attrs.href;
    if (attrs && attrs.color) mark.color = attrs.color;
    if (attrs && attrs.sourceId) mark.sourceId = attrs.sourceId;
    if (attrs && attrs.noteId) mark.noteId = attrs.noteId;
    if (attrs && attrs.targetId) mark.targetId = attrs.targetId;
    if (attrs && attrs.kind) mark.kind = attrs.kind;
    cleaned.push(mark);
    return normalizeMarks(cleaned);
  }

  /** Toggle mark. Returns the result of addMark. */
  function toggleMark(marks, from, to, type, attrs) {
    if (rangeHasMark(marks, from, to, type) && !(type === 'link' && attrs && attrs.href)) {
      return removeMarkType(marks, from, to, type);
    }
    return addMark(marks, from, to, type, attrs);
  }

  /** Compute shift marks. Returns the result of normalizeMarks. */
  function shiftMarks(marks, index, delta) {
    if (!delta) return normalizeMarks(marks);
    return normalizeMarks((marks || []).map(/** Compute assign. */ function (m) {
      let from = m.from;
      let to = m.to;
      if (from >= index) from += delta;
      if (to > index) to += delta;
      return Object.assign({}, m, { from: Math.max(0, from), to: Math.max(0, to) });
    }));
  }

  /** Set block style. Returns block. */
  function setBlockStyle(block, styleId) {
    if (styleId === 'h1' || styleId === 'h2' || styleId === 'h3') {
      block.type = 'heading';
      block.styleId = styleId;
      block.level = styleId === 'h1' ? 1 : styleId === 'h2' ? 2 : 3;
      delete block.ordered;
    } else if (styleId === 'ul' || styleId === 'ol') {
      block.type = 'listItem';
      block.ordered = styleId === 'ol';
      block.styleId = 'normal';
      delete block.level;
    } else {
      block.type = 'paragraph';
      block.styleId = 'normal';
      delete block.level;
      delete block.ordered;
    }
    return block;
  }

  /** Split text block. Returns next. */
  function splitTextBlock(block, offset) {
    const text = block.text || '';
    const i = Math.max(0, Math.min(offset, text.length));
    const leftMarks = [];
    const rightMarks = [];
    (block.marks || []).forEach(/** Collect this entry in leftMarks and rightMarks. */ function (m) {
      if (m.to <= i) leftMarks.push(m);
      else if (m.from >= i) rightMarks.push(Object.assign({}, m, { from: m.from - i, to: m.to - i }));
      else {
        leftMarks.push(Object.assign({}, m, { to: i }));
        rightMarks.push(Object.assign({}, m, { from: 0, to: m.to - i }));
      }
    });
    const next = clone(block);
    next.id = uid('blk');
    next.text = text.slice(i);
    next.marks = normalizeMarks(rightMarks);
    block.text = text.slice(0, i);
    block.marks = normalizeMarks(leftMarks);
    return next;
  }

  /** Merge text blocks. Returns a. */
  function mergeTextBlocks(a, b) {
    const len = (a.text || '').length;
    a.text = (a.text || '') + (b.text || '');
    const shifted = (b.marks || []).map(/** Compute assign. */ function (m) {
      return Object.assign({}, m, { from: m.from + len, to: m.to + len });
    });
    a.marks = normalizeMarks((a.marks || []).concat(shifted));
    return a;
  }

  /** Insert text. Returns block. */
  function insertText(block, index, str, markAttrs) {
    const text = block.text || '';
    const at = Math.max(0, Math.min(text.length, index == null ? text.length : index));
    const chunk = String(str || '');
    block.text = text.slice(0, at) + chunk + text.slice(at);
    block.marks = shiftMarks(block.marks || [], at, chunk.length);
    if (markAttrs && markAttrs.type && chunk.length) {
      block.marks = addMark(block.marks, at, at + chunk.length, markAttrs.type, markAttrs);
    }
    return block;
  }

  /** Delete text. Returns block. */
  function deleteText(block, from, to) {
    const text = block.text || '';
    const a = Math.max(0, Math.min(Number(from) || 0, text.length));
    const b = Math.max(a, Math.min(Number(to) || 0, text.length));
    if (b <= a) return block;
    const delta = b - a;
    const next = [];
    (block.marks || []).forEach(/** Collect this entry in next. */ function (m) {
      if (m.to <= a) next.push(m);
      else if (m.from >= b) {
        next.push(Object.assign({}, m, { from: m.from - delta, to: m.to - delta }));
      } else {
        const nf = m.from < a ? m.from : a;
        const nt = m.to > b ? m.to - delta : a;
        if (nt > nf) next.push(Object.assign({}, m, { from: nf, to: nt }));
      }
    });
    block.text = text.slice(0, a) + text.slice(b);
    block.marks = normalizeMarks(next);
    return block;
  }

  /** Insert after. Returns new block. */
  function insertAfter(doc, blockId, newBlock) {
    if ((doc.content || []).length >= MAX_BLOCKS) return null;
    const i = blockIndex(doc, blockId);
    if (i < 0) { doc.content.push(newBlock); }
    else doc.content.splice(i + 1, 0, newBlock);
    if (newBlock && (newBlock.type === 'qr' || newBlock.type === 'barcode' || newBlock.type === 'stamp' || newBlock.type === 'signature' || newBlock.type === 'chart')) {
      registerObject(doc, newBlock);
    }
    if (newBlock && newBlock.type === 'chart' && !newBlock.tableId) {
      for (let k = (i < 0 ? doc.content.length - 2 : i); k >= 0; k--) {
        const prev = doc.content[k];
        if (prev && prev.type === 'table') {
          if (typeof WriterChart !== 'undefined' && WriterChart.bindToTable) WriterChart.bindToTable(newBlock, prev);
          else newBlock.tableId = prev.id;
          break;
        }
      }
    }
    if (newBlock && newBlock.type === 'field' && typeof WriterForms !== 'undefined') {
      WriterForms.upsertField(doc, newBlock);
    }
    return newBlock;
  }

  /** Remove block. Returns removed. */
  function removeBlock(doc, blockId) {
    const i = blockIndex(doc, blockId);
    if (i < 0) return null;
    const [removed] = doc.content.splice(i, 1);
    if (Array.isArray(doc.objects)) {
      doc.objects = doc.objects.filter(/** Reuse o and exclude matching o.block id and block id. */ function (o) { return o && o.blockId !== blockId; });
    }
    if (removed && removed.type === 'field' && typeof WriterForms !== 'undefined') {
      WriterForms.removeField(doc, blockId);
    }
    if (!doc.content.length) doc.content.push(emptyParagraph());
    return removed;
  }

  /** Clone block. Returns next. */
  function cloneBlock(block) {
    if (!block) return null;
    const next = JSON.parse(JSON.stringify(block));
    next.id = uid((block.type || 'blk').slice(0, 3));
    return next;
  }

  /** Move block. */
  function moveBlock(doc, fromId, toId, place) {
    if (!fromId || fromId === toId) return false;
    const from = blockIndex(doc, fromId);
    if (from < 0) return false;
    const [block] = doc.content.splice(from, 1);
    let to = blockIndex(doc, toId);
    if (to < 0) {
      doc.content.push(block);
      return true;
    }
    if (place === 'before') doc.content.splice(to, 0, block);
    else doc.content.splice(to + 1, 0, block);
    return true;
  }

  /** Compute header text. Returns the result of c.map.join. */
  function headerText(doc) {
    const sec = (doc.sections || [])[0];
    const c = sec && sec.header && sec.header.content;
    if (!c || !c.length) return (sec && sec.header && sec.header.text) || '';
    return c.map(/** Select b.text or build the formatted text. */ function (b) { return b.text || ''; }).join(' ');
  }

  /** Compute footer text. Returns the result of c.map.join. */
  function footerText(doc) {
    const sec = (doc.sections || [])[0];
    const c = sec && sec.footer && sec.footer.content;
    if (!c || !c.length) return (sec && sec.footer && sec.footer.text) || '';
    return c.map(/** Select b.text or build the formatted text. */ function (b) { return b.text || ''; }).join(' ');
  }

  /** Compute header right. */
  function headerRight(doc) {
    const sec = (doc.sections || [])[0];
    return (sec && sec.header && sec.header.right) || '';
  }

  /** Set chrome text. */
  function setChromeText(doc, which, text, opts) {
    if (typeof WriterSections !== 'undefined' && WriterSections.setChrome) {
      WriterSections.setChrome(doc, which, text, opts || {});
      return;
    }
    const sec = doc.sections[0];
    if (which === 'headerRight') {
      sec.header.right = text || '';
      return;
    }
    const slot = which === 'header' ? sec.header : sec.footer;
    slot.content = text
      ? [{ id: uid('chr'), type: 'paragraph', styleId: 'normal', text: text, marks: [] }]
      : [];
  }

  /** Set different first page. Returns sec. */
  function setDifferentFirstPage(doc, on, sectionIndex) {
    if (typeof WriterSections !== 'undefined' && WriterSections.setDifferentFirstPage) {
      return WriterSections.setDifferentFirstPage(doc, on, sectionIndex);
    }
    const sec = doc.sections[sectionIndex || 0];
    if (sec) sec.differentFirstPage = !!on;
    return sec;
  }

  /** Set header enabled. */
  function setHeaderEnabled(doc, on) {
    doc.sections[0].header.enabled = !!on;
  }

  /** Set footer enabled. */
  function setFooterEnabled(doc, on) {
    doc.sections[0].footer.enabled = !!on;
  }

  /** Set page numbers. */
  function setPageNumbers(doc, on) {
    doc.sections[0].footer.pageNumbers = !!on;
  }

  /** Compute word count. Returns length from parts. */
  function wordCount(doc) {
    let t = '';
    (doc.content || []).forEach(/** Update t from the current entry. */ function (b) {
      if (typeof b.text === 'string') t += b.text + ' ';
      if (b.type === 'table') {
        (b.rows || []).forEach(/** Visit each entry while preparing word count. */ function (row) {
          row.forEach(/** Update t from row. */ function (cell) { t += (cell.text || '') + ' '; });
        });
      }
    });
    const parts = t.trim().split(/\s+/).filter(Boolean);
    return parts.length;
  }

  /** Set block align. Returns block. */
  function setBlockAlign(block, align) {
    block.align = align === 'center' || align === 'right' || align === 'justify' ? align : 'left';
    return block;
  }

  /** Set block font. Returns block. */
  function setBlockFont(block, family, size) {
    if (family) block.fontFamily = family;
    if (size) block.fontSize = size;
    return block;
  }

  /** Find replace. Returns count. */
  function findReplace(doc, query, replacement, opts) {
    opts = opts || {};
    if (!query) return 0;
    const flags = opts.caseSensitive ? 'g' : 'gi';
    let count = 0;
    let re;
    try {
      const body = opts.regex ? query : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const wrapped = opts.wholeWord && !opts.regex ? ('\\b' + body + '\\b') : body;
      re = new RegExp(wrapped, flags);
    } catch (_) {
      return 0;
    }
    /** Compute in text. */
    function inText(obj, key) {
      const src = obj[key] || '';
      const next = src.replace(re, /** Complete src.replace; reuse replacement. */ function () { count += 1; return replacement; });
      obj[key] = next;
      if (next !== src) obj.marks = [];
    }
    doc.content.forEach(/** Apply isTextBlock and inText to this entry. */ function (b) {
      if (isTextBlock(b)) inText(b, 'text');
      if (b.type === 'table') {
        (b.rows || []).forEach(/** Visit each entry while preparing find replace. */ function (row) {
          row.forEach(/** Apply inText to this entry. */ function (cell) { inText(cell, 'text'); });
        });
      }
    });
    return count;
  }

  /** Compute page sizes. Returns an object containing letter, a4, legal. */
  function pageSizes() {
    return {
      letter: { width: 816, height: 1056 },
      a4: { width: 794, height: 1123 },
      legal: { width: 816, height: 1344 },
    };
  }

  /** Apply page size. */
  function applyPageSize(doc, sizeId, orientation) {
    const sizes = pageSizes();
    const sz = sizes[sizeId] || sizes.letter;
    doc.pageSetup.size = sizes[sizeId] ? sizeId : 'letter';
    doc.pageSetup.orientation = orientation === 'landscape' ? 'landscape' : 'portrait';
    if (doc.pageSetup.orientation === 'landscape') {
      doc.pageSetup.width = sz.height;
      doc.pageSetup.height = sz.width;
    } else {
      doc.pageSetup.width = sz.width;
      doc.pageSetup.height = sz.height;
    }
  }

  return {
    TEXT_TYPES, MAX_BLOCKS, clone, uid, ensureDoc, styleById, blockIndex, isTextBlock,
    emptyParagraph, headingBlock, listItemBlock, pageBreakBlock, columnBreakBlock, sectionBreakBlock,
    citationGroupBlock, tocBlock, figureBlock, tableBlock,
    fieldBlock, chartBlock, qrBlock, barcodeBlock, stampBlock, signatureBlock, registerObject,
    normalizeMarks, toggleMark, addMark, removeMarkType, rangeHasMark, shiftMarks,
    setBlockStyle, splitTextBlock, mergeTextBlocks, insertText, deleteText, insertAfter, removeBlock,
    cloneBlock, moveBlock,
    headerText, footerText, headerRight, setChromeText, setDifferentFirstPage, setHeaderEnabled, setFooterEnabled, setPageNumbers,
    wordCount, setBlockAlign, setBlockFont, findReplace, pageSizes, applyPageSize,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterModel = WriterModel;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterModel;
