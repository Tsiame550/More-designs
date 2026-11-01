/**
 * writer/notes.js — Footnotes + cross-refs + figure/table numbering.
 */
const WriterNotes = (() => {
  'use strict';

  function uid(prefix) {
    return (prefix || 'fn') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function ensure(doc) {
    if (!doc) return doc;
    if (!Array.isArray(doc.footnotes)) doc.footnotes = [];
    return doc;
  }

  function catalog(doc) {
    ensure(doc);
    const figures = [];
    const tables = [];
    const headings = [];
    (doc.content || []).forEach(function (b) {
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

  function targetOf(doc, targetId) {
    const cat = catalog(doc);
    return cat.figures.concat(cat.tables, cat.headings).find(function (t) {
      return t.id === targetId;
    }) || null;
  }

  function labelFor(doc, targetId) {
    const t = targetOf(doc, targetId);
    return t ? t.label : 'Reference';
  }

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

  function walkMarks(doc, visit) {
    (doc.content || []).forEach(function (b) {
      if (!b) return;
      if (Array.isArray(b.marks)) visit(b, b.marks);
      if (b.type === 'table') {
        (b.rows || []).forEach(function (row) {
          (row || []).forEach(function (cell) {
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
    (doc.footnotes || []).forEach(function (n) {
      if (n && n.id) byId[n.id] = n;
    });
    let n = 0;
    const order = [];
    walkMarks(doc, function (block, marks) {
      marks.forEach(function (m) {
        if (m.type !== 'footnote' || !m.noteId || !byId[m.noteId]) return;
        if (order.indexOf(m.noteId) >= 0) return;
        order.push(m.noteId);
      });
    });
    order.forEach(function (id, i) {
      byId[id].number = i + 1;
    });
    (doc.footnotes || []).forEach(function (note) {
      if (order.indexOf(note.id) < 0) note.number = null;
    });
    walkMarks(doc, function (block, marks) {
      marks.forEach(function (m) {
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
              marks.forEach(function (other) {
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
              marks.forEach(function (other) {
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

  function addFootnote(doc, text) {
    ensure(doc);
    const note = { id: uid('fn'), text: String(text || '').trim() || 'Note', number: null };
    doc.footnotes.push(note);
    return note;
  }

  function noteById(doc, id) {
    ensure(doc);
    return (doc.footnotes || []).find(function (n) { return n && n.id === id; }) || null;
  }

  function listForExport(doc) {
    renumber(doc);
    return (doc.footnotes || [])
      .filter(function (n) { return n && n.number != null; })
      .sort(function (a, b) { return a.number - b.number; });
  }

  function footnotesHtml(doc) {
    const notes = listForExport(doc);
    if (!notes.length) return '';
    const items = notes.map(function (n) {
      return '<li id="fn-' + String(n.id).replace(/"/g, '') + '"><sup>' + n.number + '</sup> ' +
        String(n.text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</li>';
    }).join('');
    return '<section class="footnotes"><h2>Notes</h2><ol>' + items + '</ol></section>';
  }

  function footnotesPlain(doc) {
    return listForExport(doc).map(function (n) {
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
