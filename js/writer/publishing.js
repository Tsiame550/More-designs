/* Book production settings and preflight. Original scene documents are never changed. */
const WriterPublishing = (/** Initialize the publishing module in its private scope. */ () => {
  'use strict';
  const TRIMS = { '6x9': [152.4, 228.6], '5.5x8.5': [139.7, 215.9], '5x8': [127, 203.2], a5: [148, 210], a4: [210, 297], letter: [215.9, 279.4] };
  const DEFAULTS = { trim: '6x9', widthMm: 152.4, heightMm: 228.6, insideMm: 19, outsideMm: 15, topMm: 18, bottomMm: 20, gutterMm: 3, fontSize: 11, lineHeight: 1.4, indentMm: 4, pageNumbers: true, runningHeader: true };
  let packPromise;
  /** Compute fonts. Returns pack promise. */
  async function fonts() {
    if (!packPromise) packPromise = (/** Initialize the local fonts subtask immediately. */ async () => {
      const pack = {};
      for (const [kind, name] of Object.entries({ regular: 'Regular', bold: 'Bold', italic: 'Italic', boldItalic: 'BoldItalic' })) {
        const response = await fetch('/fonts/book/LiberationSerif-' + name + '.ttf'); if (!response.ok) throw Error('The book font could not be loaded. Go online once, then retry.');
        const bytes = new Uint8Array(await response.arrayBuffer()), face = WriterPdfFont.parse(bytes); if (!face.embeddable) throw Error('This font does not permit embedding.'); pack[kind] = face;
        if (typeof FontFace !== 'undefined') { const font = new FontFace('Liberation Serif', bytes, { weight: /bold/i.test(kind) ? '700' : '400', style: /italic/i.test(kind) ? 'italic' : 'normal' }); await font.load(); document.fonts.add(font); }
      }
      return pack;
    })().catch(/** Handle a rejected fonts operation. */ error => { packPromise = null; throw error; });
    return packPromise;
  }
  /** Compute settings. Returns out. */
  function settings(options = {}) {
    const out = { ...DEFAULTS, ...options };
    for (const name of ['widthMm', 'heightMm', 'insideMm', 'outsideMm', 'topMm', 'bottomMm', 'gutterMm', 'fontSize', 'lineHeight', 'indentMm']) { out[name] = Number(out[name]); if (!Number.isFinite(out[name])) throw Error('Enter a valid number for ' + name + '.'); }
    if (out.trim !== 'custom') { if (!TRIMS[out.trim]) throw Error('Choose a supported trim size.'); [out.widthMm, out.heightMm] = TRIMS[out.trim]; }
    if (out.widthMm < 100 || out.widthMm > 300 || out.heightMm < 150 || out.heightMm > 420) throw Error('Book sizes must be 100–300 mm wide and 150–420 mm high.');
    if (['insideMm', 'outsideMm', 'topMm', 'bottomMm'].some(/** Check out.k against 10 or check out.k against 50. */ k => out[k] < 10 || out[k] > 50) || out.gutterMm < 0 || out.gutterMm > 20) throw Error('Use margins of 10–50 mm and a gutter of 0–20 mm.');
    if (out.widthMm - out.insideMm - out.outsideMm - out.gutterMm < 65 || out.heightMm - out.topMm - out.bottomMm < 90) throw Error('The selected margins leave too little room for text.');
    if (out.fontSize < 8 || out.fontSize > 18 || out.lineHeight < 1 || out.lineHeight > 2.5 || out.indentMm < 0 || out.indentMm > 12) throw Error('Use 8–18 pt text, line spacing 1–2.5, and indentation 0–12 mm.');
    out.pageNumbers = out.pageNumbers !== false; out.runningHeader = out.runningHeader !== false; return out;
  }
  /** Apply doc and input. Returns doc. */
  function apply(doc, options = {}) {
    const opts = settings(options), submission = options.preset === 'submission', mm = /** Compute mm. */ value => value * 96 / 25.4;
    const size = submission ? [215.9, 279.4] : [opts.widthMm, opts.heightMm];
    doc.pageSetup = { size: submission || opts.trim === 'letter' ? 'letter' : opts.trim === 'a4' ? 'a4' : 'custom', width: mm(size[0]), height: mm(size[1]), orientation: 'portrait', columns: 1, background: '#ffffff', widowControl: true,
      margins: submission ? { top: 96, bottom: 96, left: 96, right: 96 } : { top: mm(opts.topMm), bottom: mm(opts.bottomMm), left: mm(opts.insideMm + opts.gutterMm), right: mm(opts.outsideMm) } };
    const fontSize = submission ? 12 : opts.fontSize, lineHeight = submission ? 2 : opts.lineHeight;
    doc.styles.forEach(/** Update s.fontFamily, s.fontSize, s.lineHeight from doc.styles. */ s => { s.fontFamily = 'Liberation Serif, serif'; s.fontSize = fontSize; s.lineHeight = lineHeight; s.spaceAfter = 0; s.color = '#000000'; });
    let afterBreak = true;
    for (const block of doc.content) {
      if (['heading', 'pageBreak', 'sectionBreak'].includes(block.type) || block.bookSceneBreak) afterBreak = true;
      if (typeof block.text === 'string') { block.fontFamily = 'Liberation Serif, serif'; block.fontSize = block.type === 'heading' && !submission ? Math.max(fontSize + 3, 20 - (block.level || 1) * 2) : fontSize; block.color = '#000000';
        block.bookIndent = block.type === 'paragraph' && !afterBreak && !block.bookSceneBreak ? mm(opts.indentMm) : 0;
        if (block.type === 'paragraph' && block.text.trim() && !block.bookSceneBreak) afterBreak = false;
        if (block.type === 'heading') block.keepWithNext = true;
      }
    }
    doc.meta.book.publishing = { ...opts, preset: options.preset || 'paperback', submission, font: 'Liberation Serif' };
    doc.sections = [{ id: 'book-production', header: { enabled: submission || opts.runningHeader, content: [{ text: [doc.meta.book.author, doc.meta.title].filter(Boolean).join(' / ') }], right: '', bookPageNumbers: submission }, footer: { enabled: !submission && opts.pageNumbers, pageNumbers: !submission && opts.pageNumbers, content: [] } }];
    return doc;
  }
  /** Compute roman. Returns out. */
  function roman(number) { let n = number, out = ''; for (const [value, text] of [[1000,'m'],[900,'cm'],[500,'d'],[400,'cd'],[100,'c'],[90,'xc'],[50,'l'],[40,'xl'],[10,'x'],[9,'ix'],[5,'v'],[4,'iv'],[1,'i']]) while (n >= value) { out += text; n -= value; } return out; }
  /** Compute chrome. Returns an object containing headerOn, footerOn, pageNumbers, header, headerRight, footer. */
  function chrome(doc, pages, index) {
    const production = doc.meta?.book?.publishing; if (!production) return null;
    const blocks = new Map(doc.content.map(/** Build a result tuple. */ b => [b.id, b])), first = /** Compute first. Returns the result of map.find. */ page => (page.blockIds || []).map(/** Read the supplied value. */ id => blocks.get(id)).find(/** Reuse b and exclude includes. */ b => b && !['pageBreak', 'sectionBreak'].includes(b.type));
    const page = first(pages[index]), cover = page?.bookCover || !production.submission && page?.bookNoFolio;
    let frontCount = 0, bodyCount = 0;
    for (let i = 0; i <= index; i++) { const item = first(pages[i]); if (item?.bookCover) continue; if (item?.bookGroup === 'front') frontCount++; else bodyCount++; }
    const label = production.submission ? String(index + 1) : page?.bookGroup === 'front' ? roman(frontCount) : String(bodyCount);
    return { headerOn: !cover && (production.submission || production.runningHeader), footerOn: !cover && !production.submission && production.pageNumbers, pageNumbers: !cover && !production.submission && production.pageNumbers,
      header: !cover ? [doc.meta.book.author, doc.meta.title].filter(Boolean).join(' / ') : '', headerRight: production.submission && !cover ? label : '', footer: '', pageLabel: page?.bookCover ? 'Cover' : label };
  }
  /** Compute inspect. Returns an object containing errors, warnings. */
  function inspect(doc, format = 'epub') {
    const errors = [], warnings = [], allowed = new Set(['paragraph', 'heading', 'listItem', 'table', 'figure', 'pageBreak', 'sectionBreak', 'toc']);
    if (!String(doc.meta?.title || '').trim()) errors.push('Add a book title.');
    if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(doc.meta?.locale || '')) errors.push('Set a language code such as en, fr or pt-BR in Book settings.');
    if (!doc.meta?.book?.author) warnings.push('No author name is set.');
    if (!['pdf', 'epub', 'epub2'].includes(format)) { if (format === 'docx') warnings.push('DOCX references Liberation Serif but does not embed its files. Install it for consistent editing in Word.'); return { errors, warnings }; }
    for (const b of doc.content) {
      if (b.type === 'listItem' && Number(b.indent) > 0) errors.push('Nested lists require flattening or DOCX export for this publishing layout.');
      if (format === 'pdf' && b.type === 'table') errors.push('Tables are not yet supported in the book PDF layout. Export DOCX or EPUB instead.');
      if (!allowed.has(b.type)) errors.push('Unsupported ' + b.type + ' content: convert it to text or an embedded image before publishing.');
      if (b.type === 'figure' && !/^data:image\/(?:png|jpeg);base64,/.test(b.src || '')) errors.push('Use embedded PNG or JPEG images for publishing.');
      if (b.type === 'figure' && !b.alt?.trim()) warnings.push('An image is missing alternative text.');
      if ((b.marks || []).some(/** Exclude includes. */ m => !['bold', 'italic', 'underline', 'strike'].includes(m.type))) errors.push('A passage has unsupported inline formatting or a reference. Resolve it before publishing.');
    }
    if ((doc.footnotes || []).length || (doc.fields || []).length) errors.push('Footnotes or dynamic fields require conversion to explicit text before this publishing export.');
    if (format === 'pdf') warnings.push('Proof the PDF before sending it to a printer. Bleed and wraparound covers are not included.');
    return { errors: [...new Set(errors)], warnings: [...new Set(warnings)] };
  }
  /** Prepare doc and format. Returns an object containing pack, report, faces. */
  async function prepare(doc, format) {
    const report = inspect(doc, format); if (report.errors.length) throw Error(report.errors.join('\n'));
    for (const block of doc.content.filter(/** Check b.type against figure. */ b => b.type === 'figure')) {
      try { const img = new Image(); img.src = block.src; await img.decode(); if (!img.naturalWidth || !img.naturalHeight) throw Error();
        if (format === 'pdf' && block.width && img.naturalWidth / (block.width / 96) < 150) report.warnings.push('An image may be too low-resolution for print. Check it in the PDF proof.');
      } catch (_) { throw Error('An embedded image could not be decoded. Replace it before publishing.'); }
    }
    const pack = await fonts(), text = doc.content.map(/** Select b.text or compute join. */ b => b.text || (b.rows || []).flat().map(/** Select c.text or build the formatted text. */ c => c.text || '').join(' ')).join(' ') + ' ' + doc.meta.title + ' ' + (doc.meta.book.author || '');
    const missing = [...new Set(Array.from(text).filter(/** Exclude test and exclude pack.regular.glyph id. */ ch => !/[\s\u200b\u00ad]/u.test(ch) && !pack.regular.glyphId(ch.codePointAt(0))))];
    if (missing.length) throw Error('The bundled book font cannot render: ' + missing.slice(0, 12).join(' ') + '. Use a compatible manuscript before exporting.');
    if (/[\u0590-\u08ff\u0900-\u0dff]/u.test(text)) throw Error('This export does not yet support the shaping required by this manuscript’s script.');
    return { pack, report, faces: { 'Liberation Serif': pack } };
  }
  /** Compute plan. Returns an object containing box, pages, layout. */
  function plan(doc, flow, box, pack) {
    const pages = [], byId = new Map(doc.content.map(/** Build a result tuple. */ b => [b.id, b]));
    const width = box.contentWidth, capacity = box.pageH - box.marginT - box.marginB - 4;
    let page = { blockIds: [], columns: 1, items: [] }, used = 0;
    const flush = /** Flush the supplied value. */ () => { if (page.items.length) pages.push(page); page = { blockIds: [], columns: 1, items: [] }; used = 0; };
    const add = /** Add item and height. */ (item, height) => { if (used + height > capacity + .01 && page.items.length) flush(); page.items.push(item); if (item.blockId && !page.blockIds.includes(item.blockId)) page.blockIds.push(item.blockId); used += height; };
    /** Compute ranges. Returns the value selected by the condition. */
    function ranges(item, indent) {
      const text = item.text || '', lines = []; let start = 0;
      const advance = /** Compute advance. */ (cp, index) => { const marks = item.marks || [], bold = item.bold || marks.some(/** Complete marks.some. */ m => m.type === 'bold' && m.from <= index && m.to > index), italic = marks.some(/** Complete marks.some. */ m => m.type === 'italic' && m.from <= index && m.to > index), face = pack[bold ? italic ? 'boldItalic' : 'bold' : italic ? 'italic' : 'regular']; return face.advance(face.glyphId(cp)) / face.unitsPerEm * item.size; };
      while (start < text.length) {
        const limit = width - (lines.length ? 0 : indent); let end = start, lastSpace = -1, length = 0;
        while (end < text.length) { const cp = text.codePointAt(end), step = cp > 65535 ? 2 : 1; if (cp === 10) break; const next = advance(cp, end); if (length + next > limit && end > start) break; length += next; if (text[end] === ' ') lastSpace = end; end += step; }
        if (end < text.length && text[end] !== '\n' && lastSpace > start) end = lastSpace;
        if (end === start && text[end] !== '\n') end += text.codePointAt(end) > 65535 ? 2 : 1;
        let to = end; while (to > start && text[to - 1] === ' ') to--;
        lines.push({ from: start, to }); start = end;
        if (text[start] === '\n') start++; else while (text[start] === ' ') start++;
      }
      return lines.length ? lines : [{ from: 0, to: 0 }];
    }
    for (const item of flow) {
      const block = byId.get(item.blockId) || {};
      if (item.kind === 'break') { flush(); continue; }
      if (item.kind === 'spacer') { if (page.items.length && used + (item.h || 6) <= capacity) add(item, item.h || 6); continue; }
      if (item.kind === 'image') { const r = item.item.raster; item.bookImageScale = Math.min(1, width / r.width, (capacity - (item.item.caption ? 45 : 8)) / r.height); const height = r.height * item.bookImageScale + 8; add(item, height); continue; }
      if (item.kind !== 'text') throw Error('This content cannot be laid out in a book PDF. Use DOCX or convert it to text first.');
      item.family = 'Liberation Serif, serif'; item.leading = item.leading || 1.4; item.spaceAfter = item.spaceAfter || 0;
      const indent = (block.bookIndent || 0) * .75, lines = ranges(item, indent), leading = item.size * item.leading;
      if (block.type === 'heading' && used && capacity - used < lines.length * leading + leading * 2) flush();
      for (let i = 0; i < lines.length;) {
        let fit = Math.floor((capacity - used + .001) / leading);
        if (fit < 1 || fit === 1 && lines.length - i > 1) { flush(); fit = Math.floor(capacity / leading); }
        if (fit < 1) throw Error('The selected page has no room for a line of text.');
        let take = Math.min(fit, lines.length - i);
        if (lines.length - i - take === 1) { if (take > 2) take--; else if (used > 0) { flush(); continue; } }
        for (let n = 0; n < take; n++, i++) {
          const range = lines[i], last = i === lines.length - 1;
          const marks = (item.marks || []).filter(/** Complete filter. */ m => m.to > range.from && m.from < range.to).map(/** Build a result with from, to. */ m => ({ ...m, from: Math.max(0, m.from - range.from), to: Math.min(range.to - range.from, m.to - range.from) }));
          add({ ...item, text: item.text.slice(range.from, range.to), marks, bookLine: true, bookFinal: last, bookIndentPoints: i === 0 ? indent : 0, spaceAfter: last ? item.spaceAfter : 0 }, leading + (last ? item.spaceAfter : 0));
        }
        if (i < lines.length) flush();
      }
    }
    flush(); if (!pages.length) pages.push(page);
    return { box, pages, layout: { pages } };
  }
  return { plan, TRIMS, DEFAULTS, fonts, settings, apply, roman, chrome, inspect, prepare };
})();
if (typeof globalThis !== 'undefined') globalThis.WriterPublishing = WriterPublishing;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterPublishing;
