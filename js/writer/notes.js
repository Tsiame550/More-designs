/**
 * writer/notes.js — Footnotes + cross-refs + figure/table numbering.
 */
const WriterNotes = (/** Initialize the notes module in its private scope. */ () => {
  'use strict';

  /** Compute uid. */
  function uid(prefix) {
    return (prefix || 'fn') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  /** Ensure doc. Returns doc. */
  function ensure(doc) {
    if (!doc) return doc;
    if (!Array.isArray(doc.footnotes)) doc.footnotes = [];
    return doc;
  }

  /** Compute catalog. Returns an object containing figures, tables, headings. */
  function catalog(doc) {
    ensure(doc);
    const figures = [];
    const tables = [];
    const headings = [];
    (doc.content || []).forEach(/** Apply String to this entry. */ function (b) {
      if (!b) return;
      if (b.type === 'figure') {
        figures.push({
          id: b.id,
          kind: 'figure',
          n: figures.length + 1,
          caption: b.caption || b.alt || '',
          label: 'Figure ' + (figures.length + 1),
        });
      } else if (b.type === 'table') {
        tables.push({
          id: b.id,
          kind: 'table',
          n: tables.length + 1,
          caption: b.caption || '',
          label: 'Table ' + (tables.length + 1),
        });
      } else if (b.type === 'heading' && String(b.text || '').trim()) {
        headings.push({
          id: b.id,
          kind: 'heading',
          n: headings.length + 1,
          caption: String(b.text).trim(),
          label: String(b.text).trim(),
          level: b.level || 1,
        });
      }
    });
    return { figures: figures, tables: tables, headings: headings };
  }

  /** Compute target of. */
  function targetOf(doc, targetId) {
    const cat = catalog(doc);
    return cat.figures.concat(cat.tables, cat.headings).find(/** Match t.id to target id. */ function (t) {
      return t.id === targetId;
    }) || null;
  }

  /** Compute label for. Returns the value selected by the condition. */
  function labelFor(doc, targetId) {
    const t = targetOf(doc, targetId);
    return t ? t.label : 'Reference';
  }

  /** Compute caption line. */
  function captionLine(doc, block) {
    if (!block) return '';
    if (block.type === 'figure') {
      const t = targetOf(doc, block.id);
      const cap = block.caption || block.alt || '';
      return (t ? t.label : 'Figure') + (cap ? ('. ' + cap) : '');
    }
    if (block.type === 'table') {
      const t = targetOf(doc, block.id);
      const cap = block.caption || '';
      return (t ? t.label : 'Table') + (cap ? ('. ' + cap) : '');
    }
    return '';
  }

  /** Walk marks. */
  function walkMarks(doc, visit) {
    (doc.content || []).forEach(/** Apply visit and forEach to this entry. */ function (b) {
      if (!b) return;
      if (Array.isArray(b.marks)) visit(b, b.marks);
      if (b.type === 'table') {
        (b.rows || []).forEach(/** Apply forEach to this entry. */ function (row) {
          (row || []).forEach(/** Apply visit to this entry. */ function (cell) {
            if (cell && Array.isArray(cell.marks)) visit(cell, cell.marks);
          });
        });
      }
    });
  }

  /** Assign numbers by document order; sync visible mark text. */
  function renumber(doc) {
    ensure(doc);
    const byId = {};
    (doc.footnotes || []).forEach(/** Update byId from the current entry. */ function (n) {
      if (n && n.id) byId[n.id] = n;
    });
    let n = 0;
    const order = [];
    walkMarks(doc, /** Complete walkMarks. */ function (block, marks) {
      marks.forEach(/** Apply order.indexOf to this entry. */ function (m) {
        if (m.type !== 'footnote' || !m.noteId || !byId[m.noteId]) return;
        if (order.indexOf(m.noteId) >= 0) return;
        order.push(m.noteId);
      });
    });
    order.forEach(/** Update byId.id.number from order. */ function (id, i) {
      byId[id].number = i + 1;
    });
    (doc.footnotes || []).forEach(/** Update note.number from the current entry. */ function (note) {
      if (order.indexOf(note.id) < 0) note.number = null;
    });
    walkMarks(doc, /** Complete walkMarks. */ function (block, marks) {
      marks.forEach(/** Update block.text, m.from, m.to from marks. */ function (m) {
        if (m.type === 'footnote' && m.noteId && byId[m.noteId] && byId[m.noteId].number) {
          const num = String(byId[m.noteId].number);
          if (block.text && m.to > m.from) {
            const before = block.text.slice(0, m.from);
            const after = block.text.slice(m.to);
            const delta = num.length - (m.to - m.from);
            block.text = before + num + after;
            if (delta) {
              const from = m.from;
              const to = m.from + num.length;
              marks.forEach(/** Update other.from, other.to from marks. */ function (other) {
                if (other === m) return;
                if (other.from >= m.to) {
                  other.from += delta;
                  other.to += delta;
                } else if (other.to > m.from) {
                  other.to += delta;
                }
              });
              m.from = from;
              m.to = to;
            }
          }
        }
        if (m.type === 'xref' && m.targetId) {
          const lab = labelFor(doc, m.targetId);
          if (block.text && m.to > m.from && lab) {
            const before = block.text.slice(0, m.from);
            const after = block.text.slice(m.to);
            const delta = lab.length - (m.to - m.from);
            block.text = before + lab + after;
            if (delta) {
              const from = m.from;
              const to = m.from + lab.length;
              marks.forEach(/** Update other.from, other.to from marks. */ function (other) {
                if (other === m) return;
                if (other.from >= m.to) {
                  other.from += delta;
                  other.to += delta;
                } else if (other.to > m.from) {
                  other.to += delta;
                }
              });
              m.from = from;
              m.to = to;
            }
          }
        }
      });
    });
    return doc;
  }

  /** Add footnote. Returns note. */
  function addFootnote(doc, text) {
    ensure(doc);
    const note = { id: uid('fn'), text: String(text || '').trim() || 'Note', number: null };
    doc.footnotes.push(note);
    return note;
  }

  /** Compute note by id. */
  function noteById(doc, id) {
    ensure(doc);
    return (doc.footnotes || []).find(/** Reuse n and match n.id to id. */ function (n) { return n && n.id === id; }) || null;
  }

  /** Compute list for export. Returns the result of filter.sort. */
  function listForExport(doc) {
    renumber(doc);
    return (doc.footnotes || [])
      .filter(/** Complete filter. */ function (n) { return n && n.number != null; })
      .sort(/** Compare a.number with b.number. */ function (a, b) { return a.number - b.number; });
  }

  /** Compute footnotes html. */
  function footnotesHtml(doc) {
    const notes = listForExport(doc);
    if (!notes.length) return '';
    const items = notes.map(/** Complete notes.map; run String. */ function (n) {
      return '<li id="fn-' + String(n.id).replace(/"/g, '') + '"><sup>' + n.number + '</sup> ' +
        String(n.text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</li>';
    }).join('');
    return '<section class="footnotes"><h2>Notes</h2><ol>' + items + '</ol></section>';
  }

  /** Compute footnotes plain. Returns a derived array. */
  function footnotesPlain(doc) {
    return listForExport(doc).map(/** Complete listForExport.map. */ function (n) {
      return n.number + '. ' + (n.text || '');
    });
  }

  return {
    ensure, catalog, targetOf, labelFor, captionLine, renumber, addFootnote, noteById,
    listForExport, footnotesHtml, footnotesPlain,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterNotes = WriterNotes;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterNotes;
