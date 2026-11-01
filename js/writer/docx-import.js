/**
 * writer/docx-import.js — Mammoth DOCX → Writer blocks (tables, images, basic styles).
 */
const WriterDocxImport = (() => {
  'use strict';

  function textOf(node) {
    return (node && (node.textContent || '') || '').replace(/\s+/g, ' ').trim();
  }

  function marksFromNode(node) {
    const marks = [];
    let text = '';
    function walkInline(n, active) {
      active = active || {};
      if (n.nodeType === 3) {
        const chunk = String(n.nodeValue || '').replace(/\s+/g, ' ');
        if (!chunk) return;
        const from = text.length;
        text += chunk;
        const to = text.length;
        if (active.bold) marks.push({ type: 'bold', from: from, to: to });
        if (active.italic) marks.push({ type: 'italic', from: from, to: to });
        if (active.strike) marks.push({ type: 'strike', from: from, to: to });
        if (active.code) marks.push({ type: 'code', from: from, to: to });
        if (active.href) marks.push({ type: 'link', from: from, to: to, href: active.href });
        return;
      }
      if (n.nodeType !== 1) return;
      const tag = n.tagName.toLowerCase();
      const next = Object.assign({}, active);
      if (tag === 'strong' || tag === 'b') next.bold = true;
      if (tag === 'em' || tag === 'i') next.italic = true;
      if (tag === 's' || tag === 'strike' || tag === 'del') next.strike = true;
      if (tag === 'code') next.code = true;
      if (tag === 'a' && n.getAttribute('href')) next.href = n.getAttribute('href');
      if (tag === 'br') {
        text += ' ';
        return;
      }
      Array.prototype.forEach.call(n.childNodes || [], function (c) { walkInline(c, next); });
    }
    Array.prototype.forEach.call(node.childNodes || [], function (c) { walkInline(c, {}); });
    text = text.replace(/\s+/g, ' ').trim();
    // Recompute mark offsets after trim is lossy — rebuild from walk on a clone without edge spaces
    return { text: text, marks: mergeMarks(marks, text) };
  }

  function mergeMarks(marks, text) {
    const len = text.length;
    return (marks || []).filter(function (m) {
      return m && m.to > m.from && m.from < len;
    }).map(function (m) {
      return Object.assign({}, m, {
        from: Math.max(0, m.from),
        to: Math.min(len, m.to),
      });
    });
  }

  function blocksFromHtml(html) {
    const blocks = [];
    if (typeof document === 'undefined') {
      return blocksFromHtmlNode(null, html);
    }
    const wrap = document.createElement('div');
    wrap.innerHTML = String(html || '');
    walk(wrap, blocks);
    if (!blocks.length) blocks.push({ type: 'paragraph', text: '', styleId: 'normal', marks: [] });
    return blocks;
  }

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
      .map(function (s) { return s.replace(/\s+/g, ' ').trim(); })
      .filter(Boolean);
    if (!plain.length) return [{ type: 'paragraph', text: '', styleId: 'normal', marks: [] }];
    return plain.map(function (t) {
      return { type: 'paragraph', text: t, styleId: 'normal', marks: [] };
    });
  }

  function walk(root, blocks) {
    Array.prototype.forEach.call(root.childNodes || [], function (node) {
      if (node.nodeType !== 1) return;
      const tag = node.tagName.toLowerCase();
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
        Array.prototype.forEach.call(node.children || [], function (li) {
          if (li.tagName && li.tagName.toLowerCase() === 'li') {
            const inline = marksFromNode(li);
            if (inline.text) {
              blocks.push({
                type: 'listItem',
                ordered: ordered,
                text: inline.text,
                styleId: 'normal',
                marks: inline.marks,
              });
            }
          }
        });
        return;
      }
      if (tag === 'table') {
        const rows = [];
        Array.prototype.forEach.call(node.querySelectorAll('tr'), function (tr) {
          const cells = [];
          Array.prototype.forEach.call(tr.children || [], function (td) {
            if (td.tagName && /^(td|th)$/i.test(td.tagName)) {
              const inline = marksFromNode(td);
              cells.push({ text: inline.text, marks: inline.marks });
            }
          });
          if (cells.length) rows.push(cells);
        });
        if (rows.length) {
          const cols = rows.reduce(function (n, r) { return Math.max(n, r.length); }, 0);
          rows.forEach(function (r) {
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
      walk(node, blocks);
    });
  }

  function assignIds(blocks) {
    const M = typeof WriterModel !== 'undefined' ? WriterModel : null;
    return (blocks || []).map(function (b) {
      if (b.id) return b;
      if (M && b.type === 'heading' && M.headingBlock) {
        const h = M.headingBlock(b.level || 1, b.text || '');
        h.marks = b.marks || [];
        return h;
      }
      if (M && b.type === 'listItem' && M.listItemBlock) {
        const li = M.listItemBlock(!!b.ordered, b.text || '');
        li.marks = b.marks || [];
        return li;
      }
      if (M && b.type === 'table' && M.tableBlock) {
        const rows = b.rows || [];
        const r = rows.length || 2;
        const c = (rows[0] && rows[0].length) || 2;
        const tbl = M.tableBlock(r, c, { headerRow: !!b.headerRow, borders: b.borders || 'all' });
        rows.forEach(function (row, ri) {
          row.forEach(function (cell, ci) {
            if (tbl.rows[ri] && tbl.rows[ri][ci]) {
              tbl.rows[ri][ci].text = cell.text || '';
              tbl.rows[ri][ci].marks = cell.marks || [];
            }
          });
        });
        return tbl;
      }
      if (M && b.type === 'figure' && M.figureBlock) {
        return M.figureBlock(b.src, { alt: b.alt || '', width: b.width || 420 });
      }
      if (M && M.emptyParagraph) {
        const p = M.emptyParagraph();
        p.text = b.text || '';
        p.marks = b.marks || [];
        return p;
      }
      return Object.assign({ id: 'blk-' + Math.random().toString(36).slice(2, 10) }, b);
    });
  }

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

  function mammothApi() {
    if (typeof mammoth !== 'undefined') return mammoth;
    if (typeof globalThis !== 'undefined' && globalThis.mammoth) return globalThis.mammoth;
    try {
      return require('mammoth');
    } catch (_) {
      return null;
    }
  }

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
    if (api.images && api.images.imgElement) {
      convertOpts.convertImage = api.images.imgElement(function (image) {
        return image.read('base64').then(function (imageBuffer) {
          return {
            src: 'data:' + image.contentType + ';base64,' + imageBuffer,
          };
        });
      });
    }
    return api.convertToHtml(input, convertOpts).then(function (result) {
      const doc = toDocument(result.value || '', opts);
      return {
        doc: doc,
        messages: result.messages || [],
        warnings: (result.messages || []).map(function (m) { return m.message; }),
      };
    });
  }

  return { blocksFromHtml, toDocument, fromArrayBuffer };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterDocxImport = WriterDocxImport;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterDocxImport;
