/**
 * writer/ocr.js — Image to structured blocks. User confirms before apply.
 */
const WriterOcr = (/** Initialize the ocr module in its private scope. */ () => {
  'use strict';

  /** Compute m. Returns the value selected by the condition. */
  function M() { return typeof WriterModel !== 'undefined' ? WriterModel : null; }

  /** Compute extract json. Returns the parsed JSON value. */
  function extractJSON(text) {
    const m = String(text || '').match(/```(?:json)?\s*([\s\S]*?)```/);
    return JSON.parse(m ? m[1].trim() : String(text).trim());
  }

  /** Compute table from cells. Returns block. */
  function tableFromCells(cells) {
    const m = M();
    const rows = Array.isArray(cells) ? cells : [];
    const cols = Math.max.apply(null, rows.map(/** Select length. */ function (r) { return (r || []).length; }).concat([1]));
    const block = m.tableBlock(Math.max(1, rows.length), cols, { headerRow: true });
    rows.forEach(/** Update ci, cell.text from rows. */ function (row, ri) {
      for (let ci = 0; ci < cols; ci++) {
        const cell = block.rows[ri][ci];
        const raw = row && row[ci];
        cell.text = raw == null ? '' : String(raw);
      }
    });
    return block;
  }

  /** Compute reconstruct. Returns an object containing blocks, notes, preview. */
  function reconstruct(raw) {
    const m = M();
    let data = raw;
    if (typeof raw === 'string') {
      try { data = extractJSON(raw); } catch (_) { data = { blocks: [{ type: 'paragraph', text: raw }] }; }
    }
    data = data || {};
    const out = [];
    (data.blocks || []).forEach(/** Update p.text from the current entry. */ function (b) {
      if (!b || !b.type) return;
      if (b.type === 'heading') {
        out.push(m.headingBlock(Math.min(3, Number(b.level) || 1), String(b.text || '').slice(0, 400)));
        return;
      }
      if (b.type === 'listItem') {
        out.push(m.listItemBlock(!!b.ordered, String(b.text || '').slice(0, 800)));
        return;
      }
      if (b.type === 'table' && Array.isArray(b.rows)) {
        out.push(tableFromCells(b.rows));
        return;
      }
      if (b.type === 'field' && typeof WriterForms !== 'undefined') {
        const field = WriterForms.normalize(b);
        const blk = m.fieldBlock(field);
        out.push(blk);
        return;
      }
      if (b.type === 'pageBreak') {
        out.push(m.pageBreakBlock());
        return;
      }
      const p = m.emptyParagraph();
      p.text = String(b.text || '').slice(0, 4000);
      out.push(p);
    });
    return {
      blocks: out,
      notes: String(data.notes || ''),
      preview: out.map(/** Complete out.map. */ function (b) {
        if (b.type === 'table') return '[table ' + (b.rows || []).length + ' rows]';
        if (b.type === 'field') return '[field] ' + (b.label || '');
        if (b.type === 'pageBreak') return '[page break]';
        return (b.type === 'heading' ? '# ' : '') + (b.text || '');
      }).join('\n'),
    };
  }

  /** Apply doc and plan. Returns next. */
  function apply(doc, plan) {
    const m = M();
    const next = m.clone(doc);
    m.ensureDoc(next);
    const blocks = [];
    if (plan.src) {
      const fig = m.figureBlock(plan.src, { alt: plan.alt || 'Scanned source', width: 480, height: 280 });
      fig.ocr = true;
      blocks.push(fig);
    }
    (plan.blocks || []).forEach(/** Collect this entry in blocks. */ function (b) { blocks.push(b); });
    if (!blocks.length) return next;
    const after = plan.afterId || (next.content[next.content.length - 1] || {}).id;
    let last = after;
    blocks.forEach(/** Update last from blocks. */ function (b) {
      m.insertAfter(next, last, b);
      last = b.id;
      if (b.type === 'field' && typeof WriterForms !== 'undefined') WriterForms.upsertField(next, b);
    });
    return next;
  }

  return { extractJSON, reconstruct, apply, tableFromCells };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterOcr = WriterOcr;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterOcr;
