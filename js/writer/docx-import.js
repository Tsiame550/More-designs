/**
 * writer/docx-import.js — Mammoth DOCX → Writer blocks (tables, images, basic styles).
 */
const WriterDocxImport = (/** Initialize the docx import module in its private scope. */ () => {
  'use strict';

  /** Compute text of. Returns the result of replace.trim. */
  function textOf(node) {
    return (node && (node.textContent || '') || '').replace(/\s+/g, ' ').trim();
  }

  /** Compute marks from node. Returns an object containing text, marks. */
  function marksFromNode(node) {
    const marks = []; let text = '';
    /** Walk inline. */
    function walkInline(n, active = {}) {
      if (n.nodeType === 3) {
        const chunk = String(n.nodeValue || '').replace(/\r\n?/g, '\n').replace(/[ \t\f\v]+/g, ' ');
        const from = text.length; text += chunk;
        for (const type of ['bold', 'italic', 'underline', 'strike', 'code']) if (active[type] && chunk) marks.push({ type, from, to: text.length });
        if (active.href && chunk) marks.push({ type: 'link', from, to: text.length, href: active.href }); return;
      }
      if (n.nodeType !== 1) return;
      const tag = n.tagName.toLowerCase(), next = { ...active };
      if (tag === 'strong' || tag === 'b') next.bold = true;
      if (tag === 'em' || tag === 'i') next.italic = true;
      if (tag === 'u') next.underline = true;
      if (['s','strike','del'].includes(tag)) next.strike = true;
      if (tag === 'code') next.code = true;
      if (tag === 'a' && n.getAttribute('href')) next.href = n.getAttribute('href');
      if (tag === 'br') { text += '\n'; return; }
      Array.prototype.forEach.call(n.childNodes || [], /** Complete Array.prototype.forEach.call; walk inline. */ c => walkInline(c, next));
    }
    Array.prototype.forEach.call(node.childNodes || [], /** Complete Array.prototype.forEach.call; walk inline. */ c => walkInline(c));
    const leading = (text.match(/^\s*/) || [''])[0].length, result = text.trim();
    return { text: result, marks: mergeMarks(marks.map(/** Build a result with from, to. */ m => ({ ...m, from: m.from - leading, to: m.to - leading })), result) };
  }

  /** Merge marks. Returns a derived array. */
  function mergeMarks(marks, text) {
    const len = text.length;
    return (marks || []).filter(/** Complete filter. */ function (m) {
      return m && m.to > Math.max(0, m.from) && m.from < len;
    }).map(/** Compute assign. */ function (m) {
      return Object.assign({}, m, {
        from: Math.max(0, m.from),
        to: Math.min(len, m.to),
      });
    });
  }

  /** Compute blocks from html. Returns blocks. */
  function blocksFromHtml(html) {
    const blocks = [];
    if (typeof document === 'undefined') {
      return blocksFromHtmlNode(null, html);
    }
    const wrap = new DOMParser().parseFromString(String(html || ''), 'text/html').body;
    walk(wrap, blocks);
    if (!blocks.length) blocks.push({ type: 'paragraph', text: '', styleId: 'normal', marks: [] });
    return blocks;
  }

  /** Compute blocks from html node. Returns a derived array. */
  function blocksFromHtmlNode(root, htmlFallback) {
    // Node / test path without DOM: strip tags lightly, keep table rows if present
    const html = String(htmlFallback || '');
    if (/<table[\s>]/i.test(html)) {
      const rows = [];
      const trRe = /<tr[\s\S]*?<\/tr>/gi;
      let tr;
      while ((tr = trRe.exec(html))) {
        const cells = [];
        const tdRe = /<(td|th)[^>]*>([\s\S]*?)<\/\1>/gi;
        let td;
        while ((td = tdRe.exec(tr[0]))) {
          cells.push({
            text: td[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(),
            marks: [],
          });
        }
        if (cells.length) rows.push(cells);
      }
      if (rows.length) {
        return [{
          type: 'table',
          rows: rows,
          headerRow: true,
          footerRow: false,
          borders: 'all',
        }];
      }
    }
    const plain = html
      .replace(/<\/(p|h1|h2|h3|li|tr)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .split(/\n+/)
      .map(/** Trim the supplied value. */ function (s) { return s.replace(/\s+/g, ' ').trim(); })
      .filter(Boolean);
    if (!plain.length) return [{ type: 'paragraph', text: '', styleId: 'normal', marks: [] }];
    return plain.map(/** Build a result with type, text, styleId, marks. */ function (t) {
      return { type: 'paragraph', text: t, styleId: 'normal', marks: [] };
    });
  }

  /** Walk root and blocks and input. */
  function walk(root, blocks, listDepth = 0) {
    Array.prototype.forEach.call(root.childNodes || [], /** Complete Array.prototype.forEach.call; run node.tagName.toLowerCase and walk. */ function (node) {
      if (node.nodeType !== 1) return;
      const tag = node.tagName.toLowerCase();
      if (tag === 'hr') { blocks.push({ type: 'pageBreak' }); return; }
      if (tag === 'blockquote') { const start = blocks.length; walk(node, blocks, listDepth); for (const block of blocks.slice(start)) if (block.type === 'paragraph') block.styleId = 'quote'; return; }
      if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
        const level = Number(tag.charAt(1));
        const inline = marksFromNode(node);
        if (inline.text) {
          blocks.push({
            type: 'heading',
            level: level,
            styleId: 'h' + level,
            text: inline.text,
            marks: inline.marks,
          });
        }
        return;
      }
      if (tag === 'p') {
        const img = node.querySelector && node.querySelector('img');
        if (img && img.getAttribute('src')) {
          blocks.push({
            type: 'figure',
            src: img.getAttribute('src'),
            alt: img.getAttribute('alt') || '',
            width: 420,
          });
        }
        const inline = marksFromNode(node);
        if (inline.text) {
          blocks.push({ type: 'paragraph', text: inline.text, styleId: 'normal', marks: inline.marks });
        }
        return;
      }
      if (tag === 'ul' || tag === 'ol') {
        const ordered = tag === 'ol';
        Array.prototype.forEach.call(node.children || [], /** Complete Array.prototype.forEach.call; run li.tagName.toLowerCase and li.cloneNode. */ function (li) {
          if (li.tagName && li.tagName.toLowerCase() === 'li') {
            const own = li.cloneNode(true); for (const nested of [...own.children].filter(/** Test the text against this pattern. */ n => /^(ul|ol)$/i.test(n.tagName))) nested.remove();
            const inline = marksFromNode(own);
            if (inline.text) {
              blocks.push({
                type: 'listItem',
                ordered: ordered, indent: listDepth,
                text: inline.text,
                styleId: 'normal',
                marks: inline.marks,
              });
            }
            for (const nested of [...li.children].filter(/** Test the text against this pattern. */ n => /^(ul|ol)$/i.test(n.tagName))) walk({ childNodes: [nested] }, blocks, listDepth + 1);
          }
        });
        return;
      }
      if (tag === 'table') {
        const rows = [];
        Array.prototype.forEach.call(node.querySelectorAll('tr'), /** Complete Array.prototype.forEach.call. */ function (tr) {
          const cells = [];
          Array.prototype.forEach.call(tr.children || [], /** Complete Array.prototype.forEach.call; run test and marksFromNode. */ function (td) {
            if (td.tagName && /^(td|th)$/i.test(td.tagName)) {
              const inline = marksFromNode(td);
              cells.push({ text: inline.text, marks: inline.marks });
            }
          });
          if (cells.length) rows.push(cells);
        });
        if (rows.length) {
          const cols = rows.reduce(/** Compute max. */ function (n, r) { return Math.max(n, r.length); }, 0);
          rows.forEach(/** Collect this entry in r. */ function (r) {
            while (r.length < cols) r.push({ text: '', marks: [] });
          });
          blocks.push({
            type: 'table',
            rows: rows,
            headerRow: true,
            footerRow: false,
            borders: 'all',
          });
        }
        return;
      }
      if (tag === 'img') {
        const src = node.getAttribute('src');
        if (src) {
          blocks.push({
            type: 'figure',
            src: src,
            alt: node.getAttribute('alt') || '',
            width: 420,
          });
        }
        return;
      }
      if (tag === 'br') {
        blocks.push({ type: 'paragraph', text: '', styleId: 'normal', marks: [] });
        return;
      }
      walk(node, blocks, listDepth);
    });
  }

  /** Compute assign ids. Returns the result of map. */
  function assignIds(blocks) {
    const M = typeof WriterModel !== 'undefined' ? WriterModel : null;
    return (blocks || []).map(/** Compute assign. */ function (b) {
      if (b.id) return b;
      if (M && b.type === 'heading' && M.headingBlock) {
        const h = M.headingBlock(b.level || 1, b.text || '');
        h.marks = b.marks || [];
        return Object.assign(h, b, { id: h.id });
      }
      if (M && b.type === 'listItem' && M.listItemBlock) {
        const li = M.listItemBlock(!!b.ordered, b.text || '');
        li.marks = b.marks || [];
        return Object.assign(li, b, { id: li.id });
      }
      if (M && b.type === 'table' && M.tableBlock) {
        const rows = b.rows || [];
        const r = rows.length || 2;
        const c = (rows[0] && rows[0].length) || 2;
        const tbl = M.tableBlock(r, c, { headerRow: !!b.headerRow, borders: b.borders || 'all' });
        rows.forEach(/** Visit each entry while preparing assign ids. */ function (row, ri) {
          row.forEach(/** Update tbl.rows.ri.ci.text, tbl.rows.ri.ci.marks from row. */ function (cell, ci) {
            if (tbl.rows[ri] && tbl.rows[ri][ci]) {
              tbl.rows[ri][ci].text = cell.text || '';
              tbl.rows[ri][ci].marks = cell.marks || [];
            }
          });
        });
        return tbl;
      }
      if (M && b.type === 'pageBreak') return M.pageBreakBlock();
      if (M && b.type === 'figure' && M.figureBlock) {
        return M.figureBlock(b.src, { alt: b.alt || '', width: b.width || 420 });
      }
      if (M && M.emptyParagraph) {
        const p = M.emptyParagraph();
        p.text = b.text || '';
        p.marks = b.marks || [];
        return Object.assign(p, b, { id: p.id });
      }
      return Object.assign({ id: 'blk-' + Math.random().toString(36).slice(2, 10) }, b);
    });
  }

  /** Convert to document. Returns doc. */
  function toDocument(html, opts) {
    opts = opts || {};
    const raw = blocksFromHtml(html);
    const blocks = assignIds(raw);
    const title = opts.title || 'Imported document';
    const doc = {
      product: 'writer',
      schemaVersion: 1,
      pageSetup: {
        size: 'letter', width: 816, height: 1056, orientation: 'portrait',
        margins: { top: 96, right: 96, bottom: 96, left: 96 }, columns: 1, background: '#ffffff',
      },
      content: blocks.length ? blocks : [{ type: 'paragraph', text: '', styleId: 'normal', marks: [] }],
      objects: [],
      citations: { style: 'apa', sources: [] },
      fields: [],
      meta: { title: title, locale: 'en' },
    };
    if (typeof WriterModel !== 'undefined' && WriterModel.ensureDoc) WriterModel.ensureDoc(doc);
    return doc;
  }

  /** Compute mammoth api. */
  function mammothApi() {
    if (typeof mammoth !== 'undefined') return mammoth;
    if (typeof globalThis !== 'undefined' && globalThis.mammoth) return globalThis.mammoth;
    try {
      return require('mammoth');
    } catch (_) {
      return null;
    }
  }

  /** Convert from array buffer. Returns the result of api.convertToHtml.then. */
  function fromArrayBuffer(buffer, opts) {
    opts = opts || {};
    const api = mammothApi();
    if (!api || !api.convertToHtml) {
      return Promise.reject(new Error('DOCX import needs Mammoth'));
    }
    let input;
    if (typeof window === 'undefined') {
      const BufferCtor = typeof Buffer !== 'undefined' ? Buffer : null;
      if (!BufferCtor) return Promise.reject(new Error('DOCX import needs Buffer in Node'));
      input = {
        buffer: BufferCtor.from(buffer instanceof ArrayBuffer ? buffer : new Uint8Array(buffer)),
      };
    } else {
      input = {
        arrayBuffer: buffer instanceof ArrayBuffer
          ? buffer
          : (buffer.buffer
            ? buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)
            : buffer),
      };
    }
    const convertOpts = {
      styleMap: [
        "p[style-name='Heading 1'] => h1:fresh",
        "p[style-name='Heading 2'] => h2:fresh",
        "p[style-name='Heading 3'] => h3:fresh",
        "p[style-name='Title'] => h1:fresh",
        "r[style-name='Strong'] => strong",
        "p[style-name='Quote'] => p:fresh",
      ],
    };
    if (opts.bookMode) convertOpts.styleMap.unshift("p[style-name='Title'] => p.book-title:fresh", 'u => u', 'strike => s', "br[type='page'] => hr:fresh");
    if (api.images && api.images.imgElement) {
      convertOpts.convertImage = api.images.imgElement(/** Complete api.images.imgElement; compute then. */ function (image) {
        return image.read('base64').then(/** Build a result with src. */ function (imageBuffer) {
          return {
            src: 'data:' + image.contentType + ';base64,' + imageBuffer,
          };
        });
      });
    }
    return api.convertToHtml(input, convertOpts).then(/** Build a result with doc, messages, warnings. */ function (result) {
      const doc = toDocument(result.value || '', opts);
      return {
        doc: doc,
        messages: result.messages || [],
        warnings: (result.messages || []).map(/** Select m.message. */ function (m) { return m.message; }),
      };
    });
  }

  return { blocksFromHtml, toDocument, fromArrayBuffer };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterDocxImport = WriterDocxImport;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterDocxImport;

