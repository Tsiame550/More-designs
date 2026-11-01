/**
 * writer/ocr.js — Image to structured blocks. User confirms before apply.
 */
const WriterOcr = (() => {
  'use strict';

  function M() { return typeof WriterModel !== 'undefined' ? WriterModel : null; }

  function extractJSON(text) {
    const m = String(text || '').match(/```(?:json)?\s*([\s\S]*?)```/);
    return JSON.parse(m ? m[1].trim() : String(text).trim());
  }

  function tableFromCells(cells) {
    const m = M();
    const rows = Array.isArray(cells) ? cells : [];
    const cols = Math.max.apply(null, rows.map(function (r) { return (r || []).length; }).concat([1]));
    const block = m.tableBlock(Math.max(1, rows.length), cols, { headerRow: true });
    rows.forEach(function (row, ri) {
      for (let ci = 0; ci < cols; ci++) {
        const cell = block.rows[ri][ci];
        const raw = row && row[ci];
        cell.text = raw == null ? '' : String(raw);
      }
    });
    return block;
  }

  function reconstruct(raw) {
    const m = M();
    let data = raw;
    if (typeof raw === 'string') {
      try { data = extractJSON(raw); } catch (_) { data = { blocks: [{ type: 'paragraph', text: raw }] }; }
    }
    data = data || {};
    const out = [];
    (data.blocks || []).forEach(function (b) {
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
      preview: out.map(function (b) {
        if (b.type === 'table') return '[table ' + (b.rows || []).length + ' rows]';
        if (b.type === 'field') return '[field] ' + (b.label || '');
        if (b.type === 'pageBreak') return '[page break]';
        return (b.type === 'heading' ? '# ' : '') + (b.text || '');
      }).join('\n'),
    };
  }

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
    (plan.blocks || []).forEach(function (b) { blocks.push(b); });
    if (!blocks.length) return next;
    const after = plan.afterId || (next.content[next.content.length - 1] || {}).id;
    let last = after;
    blocks.forEach(function (b) {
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
