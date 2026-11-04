/**
 * writer/merge.js — Mail merge: CSV recipients, {{tokens}}, field fill, finish.
 */
const WriterMerge = (/** Initialize the merge module in its private scope. */ () => {
  'use strict';

  const TOKEN_RE = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;

  /** Ensure doc. Returns mail merge from doc. */
  function ensure(doc) {
    if (!doc || typeof doc !== 'object') return null;
    if (!doc.mailMerge || typeof doc.mailMerge !== 'object') {
      doc.mailMerge = { headers: [], rows: [], activeIndex: 0, source: '' };
    }
    if (!Array.isArray(doc.mailMerge.headers)) doc.mailMerge.headers = [];
    if (!Array.isArray(doc.mailMerge.rows)) doc.mailMerge.rows = [];
    if (doc.mailMerge.activeIndex == null) doc.mailMerge.activeIndex = 0;
    if (doc.mailMerge.source == null) doc.mailMerge.source = '';
    return doc.mailMerge;
  }

  /** Compute slug header. */
  function slugHeader(h) {
    return String(h || 'field')
      .trim()
      .replace(/^\uFEFF/, '')
      .replace(/[^A-Za-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'field';
  }

  /** Parse csv line. Returns out. */
  function parseCsvLine(line) {
    const out = [];
    let cur = '';
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) {
        if (ch === '"') {
          if (line[i + 1] === '"') { cur += '"'; i += 1; }
          else q = false;
        } else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    return out;
  }

  /** Parse csv. Returns an object containing headers, rows. */
  function parseCsv(text) {
    const raw = String(text || '').replace(/^\uFEFF/, '');
    const lines = raw.split(/\r?\n/).filter(/** Select string.trim.length. */ function (ln) { return String(ln).trim().length; });
    if (!lines.length) return { headers: [], rows: [], error: 'Empty file' };
    const headerCells = parseCsvLine(lines[0]).map(/** Trim the supplied value. */ function (h) { return String(h).trim(); });
    const headers = [];
    const seen = {};
    headerCells.forEach(/** Update key, seen.key from headerCells. */ function (h, i) {
      let key = slugHeader(h || ('col_' + (i + 1)));
      if (seen[key]) key = key + '_' + (i + 1);
      seen[key] = 1;
      headers.push(key);
    });
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const cells = parseCsvLine(lines[i]);
      const row = {};
      let any = false;
      headers.forEach(/** Update row.h, any from headers. */ function (h, j) {
        const v = cells[j] == null ? '' : String(cells[j]).trim();
        row[h] = v;
        if (v) any = true;
      });
      if (any) rows.push(row);
    }
    if (!rows.length) return { headers: headers, rows: [], error: 'No data rows' };
    return { headers: headers, rows: rows };
  }

  /** Compute sample csv. Returns the result of join. */
  function sampleCsv() {
    return [
      'FirstName,LastName,Company,Email,Amount',
      'Ada,Lovelace,Analytical Engines,ada@example.com,2400',
      'Grace,Hopper,Navy Compiler,grace@example.com,1850',
      'Katherine,Johnson,Spaceflight Lab,katherine@example.com,2100',
    ].join('\n');
  }

  /** Load csv. Returns an object containing ok, count, headers. */
  function loadCsv(doc, text, sourceName) {
    const mm = ensure(doc);
    const parsed = parseCsv(text);
    if (parsed.error && !parsed.rows.length) return { ok: false, error: parsed.error };
    mm.headers = parsed.headers;
    mm.rows = parsed.rows;
    mm.activeIndex = 0;
    mm.source = sourceName || 'recipients.csv';
    return { ok: true, count: parsed.rows.length, headers: parsed.headers };
  }

  /** Compute tokens in text. Returns found. */
  function tokensInText(text) {
    const found = [];
    const seen = {};
    String(text || '').replace(TOKEN_RE, /** Complete String.replace; reuse. */ function (_, name) {
      if (!seen[name]) { seen[name] = 1; found.push(name); }
      return _;
    });
    return found;
  }

  /** Compute list fields. Returns names. */
  function listFields(doc) {
    const names = [];
    const seen = {};
    /** Add n. */
    function add(n) {
      const key = slugHeader(n);
      if (!key || seen[key]) return;
      seen[key] = 1;
      names.push(key);
    }
    (doc.content || []).forEach(/** Apply add and tokensInText to this entry. */ function (b) {
      if (!b) return;
      if (b.type === 'field') add(b.name || b.label);
      if (b.text) tokensInText(b.text).forEach(add);
      if (b.type === 'table' && Array.isArray(b.rows)) {
        b.rows.forEach(/** Apply forEach to this entry. */ function (row) {
          (row || []).forEach(/** Apply tokensInText to this entry. */ function (cell) {
            if (cell && cell.text) tokensInText(cell.text).forEach(add);
          });
        });
      }
    });
    const mm = doc.mailMerge;
    if (mm && Array.isArray(mm.headers)) mm.headers.forEach(add);
    return names;
  }

  /** Compute lookup. */
  function lookup(row, name) {
    if (!row || !name) return '';
    if (Object.prototype.hasOwnProperty.call(row, name)) return String(row[name] == null ? '' : row[name]);
    const want = String(name).toLowerCase();
    const keys = Object.keys(row);
    for (let i = 0; i < keys.length; i++) {
      if (keys[i].toLowerCase() === want) return String(row[keys[i]] == null ? '' : row[keys[i]]);
    }
    return '';
  }

  /** Replace tokens. Returns the transformed text. */
  function replaceTokens(text, row) {
    return String(text || '').replace(TOKEN_RE, /** Complete String.replace; compute lookup. */ function (_, name) {
      return lookup(row, name);
    });
  }

  /** Compute shift marks for replace. Returns a derived array. */
  function shiftMarksForReplace(marks, text, row) {
    // Rebuild marks loosely: drop marks that overlapped tokens; keep simple full-span styles.
    marks = marks || [];
    if (!marks.length) return [];
    const nextText = replaceTokens(text, row);
    if (nextText === text) return marks.slice();
    return marks.filter(/** Check slice.index of against 0. */ function (m) {
      const slice = String(text).slice(m.from, m.to);
      return slice.indexOf('{{') < 0;
    }).map(/** Reuse copy. */ function (m) {
      const copy = Object.assign({}, m);
      if (copy.to > nextText.length) copy.to = nextText.length;
      if (copy.from > nextText.length) copy.from = nextText.length;
      return copy;
    }).filter(/** Complete marks.filter.map.filter. */ function (m) { return m.to > m.from; });
  }

  /** Apply to block. */
  function applyToBlock(block, row) {
    if (!block) return;
    if (block.type === 'field') {
      const key = block.name || slugHeader(block.label);
      const val = lookup(row, key);
      if (val !== '') {
        if (block.kind === 'checkbox') block.value = /^(1|true|yes|y|x)$/i.test(val);
        else block.value = val;
      }
      return;
    }
    if (block.text != null && /\{\{/.test(block.text)) {
      const before = block.text;
      block.marks = shiftMarksForReplace(block.marks, before, row);
      block.text = replaceTokens(before, row);
    }
    if (block.type === 'table' && Array.isArray(block.rows)) {
      block.rows.forEach(/** Apply forEach to this entry. */ function (rowCells) {
        (rowCells || []).forEach(/** Update cell.marks, cell.text from the current entry. */ function (cell) {
          if (!cell || cell.text == null) return;
          if (!/\{\{/.test(cell.text)) return;
          const before = cell.text;
          cell.marks = shiftMarksForReplace(cell.marks, before, row);
          cell.text = replaceTokens(before, row);
        });
      });
    }
    if (block.type === 'qr' && block.value && /\{\{/.test(block.value)) {
      block.value = replaceTokens(block.value, row);
    }
    if (block.type === 'barcode' && block.value && /\{\{/.test(block.value)) {
      block.value = replaceTokens(block.value, row);
    }
  }

  /** Capture template. Returns mm. */
  function snapshotTemplate(doc) {
    const mm = ensure(doc);
    if (!mm.templateContent) {
      mm.templateContent = JSON.parse(JSON.stringify(doc.content || []));
    }
    return mm;
  }

  /** Compute template doc. Returns base. */
  function templateDoc(doc) {
    const mm = ensure(doc);
    const M = typeof WriterModel !== 'undefined' ? WriterModel : null;
    const base = M && M.clone ? M.clone(doc) : JSON.parse(JSON.stringify(doc));
    if (mm.templateContent) {
      base.content = JSON.parse(JSON.stringify(mm.templateContent));
    }
    return base;
  }

  /** Restore template. Returns an object containing ok. */
  function restoreTemplate(doc) {
    const mm = ensure(doc);
    if (!mm.templateContent) return { ok: false };
    doc.content = JSON.parse(JSON.stringify(mm.templateContent));
    return { ok: true };
  }

  /** Apply record. Returns out. */
  function applyRecord(doc, row) {
    const M = typeof WriterModel !== 'undefined' ? WriterModel : null;
    const out = M && M.clone ? M.clone(doc) : JSON.parse(JSON.stringify(doc));
    (out.content || []).forEach(/** Apply applyToBlock to this entry. */ function (b) { applyToBlock(b, row || {}); });
    if (out.mailMerge) {
      out.mailMerge = Object.assign({}, out.mailMerge, { preview: true });
    }
    return out;
  }

  /** Compute active row. Returns i from mm.rows. */
  function activeRow(doc) {
    const mm = ensure(doc);
    if (!mm.rows.length) return null;
    const i = Math.max(0, Math.min(mm.rows.length - 1, Number(mm.activeIndex) || 0));
    mm.activeIndex = i;
    return mm.rows[i];
  }

  /** Compute preview. Returns an object containing ok, doc, index, total, row. */
  function preview(doc, index) {
    const mm = ensure(doc);
    if (!mm.rows.length) return { ok: false, error: 'Load recipients first' };
    snapshotTemplate(doc);
    if (index != null) mm.activeIndex = Math.max(0, Math.min(mm.rows.length - 1, Number(index) || 0));
    const row = activeRow(doc);
    const applied = applyRecord(templateDoc(doc), row);
    // Keep recipient data on the preview doc
    applied.mailMerge = JSON.parse(JSON.stringify(mm));
    return { ok: true, doc: applied, index: mm.activeIndex, total: mm.rows.length, row: row };
  }

  /** Compute rekey content. Returns the result of map. */
  function rekeyContent(content) {
    const M = typeof WriterModel !== 'undefined' ? WriterModel : null;
    return (content || []).map(/** Reuse c. */ function (b) {
      const c = JSON.parse(JSON.stringify(b));
      if (M && M.uid) c.id = M.uid(String(c.type || 'blk').slice(0, 4));
      else c.id = (c.id || 'blk') + '-m' + Math.random().toString(36).slice(2, 7);
      return c;
    });
  }

  /** Merge all. Returns an object containing ok, doc, count. */
  function mergeAll(doc, opts) {
    opts = opts || {};
    const mm = ensure(doc);
    if (!mm.rows.length) return { ok: false, error: 'Load recipients first' };
    snapshotTemplate(doc);
    const M = typeof WriterModel !== 'undefined' ? WriterModel : null;
    const base = templateDoc(doc);
    const content = [];
    mm.rows.forEach(/** Apply M.pageBreakBlock and applyRecord to this entry. */ function (row, i) {
      if (i > 0) {
        content.push(M && M.pageBreakBlock ? M.pageBreakBlock() : { id: 'brk-' + i, type: 'pageBreak' });
      }
      const one = applyRecord(base, row);
      rekeyContent(one.content).forEach(/** Collect this entry in content. */ function (b) { content.push(b); });
    });
    const out = M && M.clone ? M.clone(doc) : JSON.parse(JSON.stringify(doc));
    out.content = content;
    delete out.mailMerge;
    if (!out.meta) out.meta = {};
    if (opts.title) out.meta.title = opts.title;
    else if (out.meta.title && out.meta.title.indexOf('(merged)') < 0) {
      out.meta.title = out.meta.title + ' (merged)';
    }
    if (M && M.ensureDoc) M.ensureDoc(out);
    return { ok: true, doc: out, count: mm.rows.length };
  }

  /** Compute token for. */
  function tokenFor(name) {
    return '{{' + slugHeader(name) + '}}';
  }

  return {
    ensure, parseCsv, sampleCsv, loadCsv, listFields, tokensInText, applyRecord,
    preview, mergeAll, activeRow, tokenFor, slugHeader, TOKEN_RE,
    snapshotTemplate, templateDoc, restoreTemplate,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterMerge = WriterMerge;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterMerge;
