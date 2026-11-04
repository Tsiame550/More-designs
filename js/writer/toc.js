/**
 * writer/toc.js — Table of contents from headings (refreshable block).
 */
const WriterToc = (/** Initialize the toc module in its private scope. */ () => {
  'use strict';

  /** Compute slug. Returns the value selected by the condition. */
  function slug(text, id) {
    const base = String(text || 'section')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section';
    const suffix = String(id || '').replace(/[^a-z0-9]+/gi, '').slice(-6);
    return suffix ? (base + '-' + suffix) : base;
  }

  /** Compute headings. Returns a derived array. */
  function headings(doc) {
    return (doc.content || []).filter(/** Report success. */ function (b) {
      if (!b || b.type !== 'heading') return false;
      const t = String(b.text || '').trim();
      if (!t) return false;
      const low = t.toLowerCase();
      if (low === 'contents' || low === 'table of contents') return false;
      return true;
    }).map(/** Build a result with headingId, level, text, anchor. */ function (b) {
      return {
        headingId: b.id,
        level: b.level || 1,
        text: String(b.text).trim(),
        anchor: slug(b.text, b.id),
      };
    });
  }

  /** Compute toc block. Returns an object containing id, type, title, maxLevel, entries. */
  function tocBlock(opts) {
    opts = opts || {};
    return {
      id: opts.id || ((typeof WriterModel !== 'undefined' && WriterModel.uid)
        ? WriterModel.uid('toc')
        : ('toc-' + Date.now().toString(36))),
      type: 'toc',
      title: opts.title || 'Contents',
      maxLevel: opts.maxLevel == null ? 3 : Number(opts.maxLevel) || 3,
      entries: Array.isArray(opts.entries) ? opts.entries : [],
    };
  }

  /** Refresh block and doc. Returns block. */
  function refresh(block, doc) {
    block = block || tocBlock();
    const max = block.maxLevel == null ? 3 : Number(block.maxLevel) || 3;
    block.entries = headings(doc).filter(/** Complete headings.filter; run doc.content.find and includes. */ function (h) {
      if (block.bookContents) {
        const heading = doc.content.find(/** Match b.id to h.heading id. */ b => b.id === h.headingId);
        if (heading && (heading.bookCompileGroup === 'front' || ['cover', 'title', 'copyright', 'dedication', 'contents', 'preface'].includes(heading.bookMatter))) return false;
      }
      return (h.level || 1) <= max;
    });
    return block;
  }

  /** Ensure in doc. Returns block. */
  function ensureInDoc(doc, block) {
    refresh(block, doc);
    return block;
  }

  /** Compute plain. Returns the result of lines.join. */
  function plain(block) {
    const title = (block && block.title) || 'Contents';
    const lines = [title];
    (block && block.entries || []).forEach(/** Apply join and Array to this entry. */ function (e) {
      const pad = new Array(Math.max(0, (e.level || 1) - 1) + 1).join('  ');
      lines.push(pad + (e.text || ''));
    });
    return lines.join('\n');
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /** Convert to html. */
  function toHtml(block, doc) {
    if (doc) refresh(block, doc);
    const title = esc((block && block.title) || 'Contents');
    const items = (block && block.entries || []).map(/** Complete map; run esc and slug. */ function (e) {
      const depth = Math.max(0, (e.level || 1) - 1);
      return '<li class="toc-l' + (e.level || 1) + '" style="margin-left:' + (depth * 16) + 'px">' +
        '<a href="#' + esc(e.anchor || slug(e.text, e.headingId)) + '">' + esc(e.text) + '</a></li>';
    }).join('');
    return '<nav class="toc" aria-label="Table of contents"><h2>' + title + '</h2>' +
      (items ? '<ol>' + items + '</ol>' : '<p class="toc-empty">No headings yet.</p>') +
      '</nav>';
  }

  /** Compute strip toc blocks. Returns the result of filter. */
  function stripTocBlocks(content) {
    return (content || []).filter(/** Exclude b or exclude b.type against toc. */ function (b) { return !b || b.type !== 'toc'; });
  }

  return { slug, headings, tocBlock, refresh, ensureInDoc, plain, toHtml, stripTocBlocks };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterToc = WriterToc;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterToc;
