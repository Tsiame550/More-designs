/**
 * writer/markdown.js — Ownable Markdown in and out (agency / git merge path).
 */
const WriterMarkdown = (/** Initialize the markdown module in its private scope. */ () => {
  'use strict';

  /** Compute m. Returns the value selected by the condition. */
  function M() { return typeof WriterModel !== 'undefined' ? WriterModel : null; }

  /** Compute inline md. Returns out. */
  function inlineMd(text, marks) {
    text = String(text || '');
    marks = marks || [];
    if (!marks.length) return escapeMd(text);
    const pts = { 0: 1 };
    pts[text.length] = 1;
    marks.forEach(/** Update pts from marks. */ function (m) {
      if (m.from >= 0) pts[m.from] = 1;
      if (m.to >= 0) pts[m.to] = 1;
    });
    const uniq = Object.keys(pts).map(Number).sort(/** Compare a with b. */ function (a, b) { return a - b; });
    let out = '';
    for (let i = 0; i < uniq.length - 1; i++) {
      const a = uniq[i];
      const b = uniq[i + 1];
      if (b <= a) continue;
      let chunk = escapeMd(text.slice(a, b));
      marks.filter(/** Complete marks.filter. */ function (m) { return m.from <= a && m.to >= b; }).forEach(/** Update chunk from marks.filter. */ function (m) {
        if (m.type === 'bold') chunk = '**' + chunk + '**';
        else if (m.type === 'italic') chunk = '*' + chunk + '*';
        else if (m.type === 'strike') chunk = '~~' + chunk + '~~';
        else if (m.type === 'link') chunk = '[' + chunk + '](' + String(m.href || '') + ')';
        else if (m.type === 'code') chunk = '`' + chunk + '`';
      });
      out += chunk;
    }
    return out;
  }

  /** Escape md. Returns the transformed text. */
  function escapeMd(s) {
    return String(s || '').replace(/([\\`*_[\]~])/g, '\\$1');
  }

  /** Convert to markdown. */
  function toMarkdown(doc) {
    const lines = [];
    const title = doc && doc.meta && doc.meta.title;
    if (title) {
      lines.push('---');
      lines.push('title: ' + String(title).replace(/\n/g, ' '));
      lines.push('---');
      lines.push('');
    }
    (doc.content || []).forEach(/** Apply Array and inlineMd to this entry. */ function (b) {
      if (!b) return;
      if (b.type === 'heading') {
        const n = Math.max(1, Math.min(3, b.level || 1));
        lines.push(Array(n + 1).join('#') + ' ' + inlineMd(b.text, b.marks));
        lines.push('');
      } else if (b.type === 'listItem') {
        const pad = Array((b.indent || 0) + 1).join('  ');
        lines.push(pad + (b.ordered ? '1. ' : '- ') + inlineMd(b.text, b.marks));
      } else if (b.type === 'pageBreak') {
        lines.push('');
        lines.push('---');
        lines.push('');
      } else if (b.type === 'columnBreak') {
        lines.push('<!-- column-break -->');
      } else if (b.type === 'sectionBreak') {
        lines.push('<!-- section-break columns=' + (b.columns || 1) + ' -->');
      } else if (b.type === 'toc') {
        lines.push('<!-- toc -->');
        lines.push('');
      } else if (b.type === 'citationGroup') {
        lines.push('## ' + (b.heading || 'References'));
        lines.push('');
      } else if (b.type === 'table') {
        const rows = b.rows || [];
        if (rows.length) {
          const head = rows[0].map(/** Replace the supplied value. */ function (c) { return (c.text || '').replace(/\|/g, '\\|'); });
          lines.push('| ' + head.join(' | ') + ' |');
          lines.push('| ' + head.map(/** Build the formatted text. */ function () { return '---'; }).join(' | ') + ' |');
          rows.slice(1).forEach(/** Collect this entry in lines. */ function (row) {
            lines.push('| ' + row.map(/** Replace the supplied value. */ function (c) { return (c.text || '').replace(/\|/g, '\\|'); }).join(' | ') + ' |');
          });
          lines.push('');
        }
      } else if (b.type === 'figure') {
        lines.push('![' + (b.alt || b.caption || 'figure') + '](' + (b.src || 'figure') + ')');
        if (b.caption) lines.push('*' + b.caption + '*');
        lines.push('');
      } else if (b.type === 'qr') {
        lines.push('<!-- qr: ' + String(b.value || '') + ' -->');
      } else if (b.type === 'barcode') {
        lines.push('<!-- barcode: ' + String(b.value || '') + ' -->');
      } else if (b.type === 'field') {
        lines.push('<!-- field:' + (b.name || b.label || 'field') + ' kind=' + (b.kind || 'text') + ' -->');
      } else if (b.type === 'stamp') {
        const center = (b.design && b.design.center) || b.label || 'APPROVED';
        lines.push('<!-- stamp: ' + String(center).replace(/-->/g, '') + ' -->');
      } else if (b.type === 'signature') {
        lines.push('<!-- signature: ' + String(b.name || '').replace(/-->/g, '') +
          (b.src ? ' src=' + String(b.src).replace(/\s+/g, '') : '') + ' -->');
      } else if (b.type === 'chart') {
        const labels = Array.isArray(b.labels) ? b.labels.join(',') : '';
        const values = Array.isArray(b.values) ? b.values.join(',') : '';
        lines.push('<!-- chart: title=' + String(b.title || 'chart').replace(/-->/g, '') +
          ' type=' + (b.chartType || 'bar') +
          ' labels=' + labels +
          ' values=' + values + ' -->');
      } else if (b.type === 'paragraph') {
        const t = inlineMd(b.text, b.marks);
        if (t.trim()) lines.push(t);
        lines.push('');
      }
    });
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  /** Parse inline. Returns an object containing text, marks. */
  function parseInline(src) {
    const marks = [];
    let text = '';
    const s = String(src || '');
    let i = 0;
    /** Push chunk and type and extra. */
    function push(chunk, type, extra) {
      if (!chunk) return;
      const from = text.length;
      text += chunk;
      if (type) marks.push(Object.assign({ type: type, from: from, to: text.length }, extra || {}));
    }
    while (i < s.length) {
      if (s.slice(i, i + 2) === '**') {
        const end = s.indexOf('**', i + 2);
        if (end > i) {
          push(s.slice(i + 2, end).replace(/\\([\\`*_[\]~])/g, '$1'), 'bold');
          i = end + 2;
          continue;
        }
      }
      if (s.slice(i, i + 2) === '~~') {
        const end = s.indexOf('~~', i + 2);
        if (end > i) {
          push(s.slice(i + 2, end).replace(/\\([\\`*_[\]~])/g, '$1'), 'strike');
          i = end + 2;
          continue;
        }
      }
      if (s[i] === '*' && s[i + 1] !== '*') {
        const end = s.indexOf('*', i + 1);
        if (end > i) {
          push(s.slice(i + 1, end).replace(/\\([\\`*_[\]~])/g, '$1'), 'italic');
          i = end + 1;
          continue;
        }
      }
      if (s[i] === '`') {
        const end = s.indexOf('`', i + 1);
        if (end > i) {
          push(s.slice(i + 1, end), 'code');
          i = end + 1;
          continue;
        }
      }
      if (s[i] === '[') {
        const close = s.indexOf('](', i);
        const end = close >= 0 ? s.indexOf(')', close) : -1;
        if (close > i && end > close) {
          push(s.slice(i + 1, close), 'link', { href: s.slice(close + 2, end) });
          i = end + 1;
          continue;
        }
      }
      if (s[i] === '\\' && s[i + 1]) {
        text += s[i + 1];
        i += 2;
        continue;
      }
      text += s[i];
      i += 1;
    }
    return { text: text, marks: marks };
  }

  /** Convert from markdown. Returns the result of fillDoc. */
  function fromMarkdown(md, opts) {
    opts = opts || {};
    const doc = {
      product: 'writer',
      content: [],
      meta: { title: (opts && opts.title) || 'Untitled document', locale: 'en' },
    };
    return fillDoc(doc, md, opts);
  }

  /** Compute fill doc. Returns doc. */
  function fillDoc(doc, md, opts) {
    const m = M();
    if (m && m.ensureDoc) m.ensureDoc(doc);
    const raw = String(md || '').replace(/^\uFEFF/, '');
    let body = raw;
    let title = (opts && opts.title) || (doc.meta && doc.meta.title) || 'Untitled document';
    const fm = raw.match(/^---\n([\s\S]*?)\n---\n?/);
    if (fm) {
      const tm = fm[1].match(/^title:\s*(.+)$/m);
      if (tm) title = tm[1].trim();
      body = raw.slice(fm[0].length);
    }
    if (!doc.meta) doc.meta = {};
    doc.meta.title = title;
    const content = [];
    const lines = body.split(/\r?\n/);
    let i = 0;
    /** Push para. */
    function pushPara(line) {
      const inline = parseInline(line);
      const p = m ? m.emptyParagraph() : { id: 'p' + content.length, type: 'paragraph', styleId: 'normal', text: '', marks: [] };
      p.text = inline.text;
      p.marks = inline.marks;
      content.push(p);
    }
    while (i < lines.length) {
      const line = lines[i];
      const trim = line.trim();
      if (!trim) { i += 1; continue; }
      const h = trim.match(/^(#{1,3})\s+(.*)$/);
      if (h) {
        const level = h[1].length;
        const inline = parseInline(h[2]);
        const block = m ? m.headingBlock(level, inline.text) : { id: 'h' + i, type: 'heading', level: level, styleId: 'h' + level, text: inline.text, marks: [] };
        block.marks = inline.marks;
        content.push(block);
        i += 1;
        continue;
      }
      if (trim === '---') {
        content.push(m ? m.pageBreakBlock() : { id: 'br' + i, type: 'pageBreak' });
        i += 1;
        continue;
      }
      if (trim === '<!-- toc -->') {
        content.push(m ? m.tocBlock({ title: 'Contents' }) : { id: 'toc' + i, type: 'toc', title: 'Contents', entries: [] });
        i += 1;
        continue;
      }
      const qr = trim.match(/^<!--\s*qr:\s*(.*?)\s*-->$/);
      if (qr) {
        content.push(m ? m.qrBlock(qr[1], 128) : { id: 'qr' + i, type: 'qr', value: qr[1] });
        i += 1;
        continue;
      }
      const bar = trim.match(/^<!--\s*barcode:\s*(.*?)\s*-->$/);
      if (bar) {
        content.push(m ? m.barcodeBlock(bar[1]) : { id: 'bar' + i, type: 'barcode', value: bar[1] });
        i += 1;
        continue;
      }
      const fld = trim.match(/^<!--\s*field:([^\s]+)(?:\s+kind=(\w+))?\s*-->$/);
      if (fld) {
        content.push(m ? m.fieldBlock({ kind: fld[2] || 'text', name: fld[1], label: fld[1] }) : { id: 'f' + i, type: 'field', kind: fld[2] || 'text', name: fld[1] });
        i += 1;
        continue;
      }
      const stamp = trim.match(/^<!--\s*stamp:\s*(.*?)\s*-->$/);
      if (stamp) {
        content.push(m && m.stampBlock
          ? m.stampBlock(stamp[1] || 'APPROVED')
          : { id: 'st' + i, type: 'stamp', label: stamp[1] || 'APPROVED', design: { center: stamp[1] || 'APPROVED' } });
        i += 1;
        continue;
      }
      const sig = trim.match(/^<!--\s*signature:\s*(.*?)(?:\s+src=(\S+))?\s*-->$/);
      if (sig) {
        content.push(m && m.signatureBlock
          ? m.signatureBlock({ name: sig[1] || '', src: sig[2] || '' })
          : { id: 'sg' + i, type: 'signature', name: sig[1] || '', src: sig[2] || '' });
        i += 1;
        continue;
      }
      const cht = trim.match(/^<!--\s*chart:\s*(.*?)\s*-->$/);
      if (cht) {
        const raw = cht[1] || '';
        const titleM = /title=([^\s]+(?:\s+[^\s=]+)*)/.exec(raw);
        const typeM = /type=(\w+)/.exec(raw);
        const labM = /labels=([^\s]*)/.exec(raw);
        const valM = /values=([^\s]*)/.exec(raw);
        const title = (titleM ? titleM[1] : 'chart').replace(/\s+type=.*$/, '').trim();
        const labels = labM && labM[1] ? labM[1].split(',').filter(Boolean) : ['A', 'B', 'C'];
        const values = valM && valM[1] ? valM[1].split(',').map(Number) : [1, 2, 3];
        content.push(m && m.chartBlock
          ? m.chartBlock({ title: title, chartType: (typeM && typeM[1]) || 'bar', labels: labels, values: values })
          : { id: 'ch' + i, type: 'chart', title: title, chartType: 'bar', labels: labels, values: values });
        i += 1;
        continue;
      }
      if (trim.indexOf('<!-- column-break') === 0) {
        content.push(m ? m.columnBreakBlock() : { id: 'cb' + i, type: 'columnBreak' });
        i += 1;
        continue;
      }
      if (trim.indexOf('<!-- section-break') === 0) {
        const cols = /columns=(\d+)/.exec(trim);
        content.push(m ? m.sectionBreakBlock({ columns: cols ? Number(cols[1]) : 1 }) : { id: 'sb' + i, type: 'sectionBreak', columns: 1 });
        i += 1;
        continue;
      }
      const fig = trim.match(/^!\[([^\]]*)\]\((.*)\)$/);
      if (fig && m && m.figureBlock) {
        content.push(m.figureBlock(fig[2], { alt: fig[1], caption: fig[1] }));
        i += 1;
        continue;
      }
      if (trim.charAt(0) === '|') {
        const rows = [];
        while (i < lines.length && lines[i].trim().charAt(0) === '|') {
          const cells = lines[i].trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(/** Trim the supplied value. */ function (c) { return c.trim(); });
          if (!/^[-: |]+$/.test(cells.join(''))) {
            rows.push(cells.map(/** Build a result with text, marks. */ function (t) { return { text: t.replace(/\\\|/g, '|'), marks: [] }; }));
          }
          i += 1;
        }
        if (rows.length && m) content.push(m.tableBlock(rows.length, rows[0].length, { headerRow: true }));
        if (rows.length && content.length) {
          const tbl = content[content.length - 1];
          if (tbl.type === 'table') {
            tbl.rows = rows;
          }
        }
        continue;
      }
      const li = trim.match(/^([-*]|\d+\.)\s+(.*)$/);
      if (li) {
        const inline = parseInline(li[2]);
        const item = m ? m.listItemBlock(/^\d/.test(li[1]), inline.text) : { id: 'li' + i, type: 'listItem', ordered: /^\d/.test(li[1]), text: inline.text, marks: [] };
        item.marks = inline.marks;
        content.push(item);
        i += 1;
        continue;
      }
      pushPara(trim);
      i += 1;
    }
    if (!content.length) {
      content.push(m ? m.emptyParagraph() : { id: 'p0', type: 'paragraph', styleId: 'normal', text: '', marks: [] });
    }
    doc.content = content;
    if (m && m.ensureDoc) m.ensureDoc(doc);
    return doc;
  }

  return { toMarkdown, fromMarkdown, parseInline, inlineMd };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterMarkdown = WriterMarkdown;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterMarkdown;
