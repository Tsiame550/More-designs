/**
 * writer/translate.js — Provider-agnostic structured translation.
 */
const WriterTranslate = (() => {
  'use strict';

  const LOCALES = [
    { id: 'en', label: 'English' },
    { id: 'af', label: 'Afrikaans' },
    { id: 'ar', label: 'Arabic' },
    { id: 'zh', label: 'Chinese' },
    { id: 'nl', label: 'Dutch' },
    { id: 'fr', label: 'French' },
    { id: 'de', label: 'German' },
    { id: 'el', label: 'Greek' },
    { id: 'he', label: 'Hebrew' },
    { id: 'hi', label: 'Hindi' },
    { id: 'it', label: 'Italian' },
    { id: 'ja', label: 'Japanese' },
    { id: 'ko', label: 'Korean' },
    { id: 'pl', label: 'Polish' },
    { id: 'pt', label: 'Portuguese' },
    { id: 'ru', label: 'Russian' },
    { id: 'st', label: 'Sesotho' },
    { id: 'es', label: 'Spanish' },
    { id: 'sw', label: 'Swahili' },
    { id: 'sv', label: 'Swedish' },
    { id: 'tr', label: 'Turkish' },
    { id: 'uk', label: 'Ukrainian' },
    { id: 'xh', label: 'Xhosa' },
    { id: 'zu', label: 'Zulu' },
  ];

  function isText(b) {
    return b && (b.type === 'paragraph' || b.type === 'heading' || b.type === 'listItem');
  }

  function collect(doc, opts) {
    opts = opts || {};
    const items = [];
    const only = opts.blockId ? { [opts.blockId]: true } : null;
    (doc.content || []).forEach(function (b) {
      if (only && !only[b.id]) {
        if (b.type === 'table' && !only) { /* fall through */ } else if (only) return;
      }
      if (isText(b)) {
        if (opts.blockId && opts.from != null && opts.to != null && opts.to > opts.from && b.id === opts.blockId) {
          items.push({ id: b.id, part: 'range', from: opts.from, to: opts.to, text: String(b.text || '').slice(opts.from, opts.to) });
        } else {
          items.push({ id: b.id, part: 'text', text: b.text || '' });
        }
        return;
      }
      if (b.type === 'table' && (!only || only[b.id])) {
        (b.rows || []).forEach(function (row, ri) {
          row.forEach(function (cell, ci) {
            items.push({ id: b.id + ':' + ri + ':' + ci, part: 'cell', tableId: b.id, r: ri, c: ci, text: cell.text || '' });
          });
        });
        if (b.caption) items.push({ id: b.id + ':cap', part: 'caption', tableId: b.id, text: b.caption });
      }
      if (b.type === 'field' && (!only || only[b.id])) {
        items.push({ id: b.id + ':label', part: 'label', fieldId: b.id, text: b.label || '' });
      }
      if (b.type === 'chart' && b.title && (!only || only[b.id])) {
        items.push({ id: b.id + ':title', part: 'title', chartId: b.id, text: b.title });
      }
    });
    return items.filter(function (it) { return String(it.text || '').trim(); });
  }

  function applyItems(doc, items) {
    const m = typeof WriterModel !== 'undefined' ? WriterModel : null;
    const next = m ? m.clone(doc) : JSON.parse(JSON.stringify(doc));
    if (m) m.ensureDoc(next);
    const byId = {};
    (next.content || []).forEach(function (b) { byId[b.id] = b; });
    (items || []).forEach(function (it) {
      if (!it || it.text == null) return;
      if (it.part === 'range') {
        const b = byId[it.id];
        if (!b) return;
        const from = it.from == null ? 0 : it.from;
        const to = it.to == null ? (b.text || '').length : it.to;
        b.text = (b.text || '').slice(0, from) + it.text + (b.text || '').slice(to);
        b.marks = [];
        return;
      }
      if (it.part === 'cell') {
        const t = byId[it.tableId];
        if (!t || !t.rows || !t.rows[it.r] || !t.rows[it.r][it.c]) return;
        t.rows[it.r][it.c].text = it.text;
        t.rows[it.r][it.c].marks = [];
        return;
      }
      if (it.part === 'caption') {
        const t = byId[it.tableId];
        if (t) t.caption = it.text;
        return;
      }
      if (it.part === 'label') {
        const f = byId[it.fieldId];
        if (f) f.label = it.text;
        return;
      }
      if (it.part === 'title') {
        const c = byId[it.chartId];
        if (c) c.title = it.text;
        return;
      }
      const b = byId[it.id];
      if (b && isText(b)) {
        b.text = it.text;
        b.marks = [];
      }
    });
    return next;
  }

  function preview(items, translated) {
    const map = {};
    (translated || []).forEach(function (t) { if (t && t.id) map[t.id] = t.text; });
    return {
      before: (items || []).map(function (i) { return i.text; }).join('\n'),
      after: (items || []).map(function (i) { return map[i.id] != null ? map[i.id] : i.text; }).join('\n'),
    };
  }

  function merge(items, translated) {
    const map = {};
    (translated || []).forEach(function (t) { if (t && t.id) map[t.id] = t.text; });
    return (items || []).map(function (it) {
      return Object.assign({}, it, { text: map[it.id] != null ? map[it.id] : it.text });
    });
  }

  return { LOCALES, collect, applyItems, preview, merge };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterTranslate = WriterTranslate;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterTranslate;
