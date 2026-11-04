/**
 * writer/outline.js — Heading outline, jump targets, section reorder.
 */
const WriterOutline = (/** Initialize the outline module in its private scope. */ () => {
  'use strict';

  /** Compute list. Returns a derived array. */
  function list(doc) {
    return (doc.content || []).filter(/** Reuse b and check b.type against heading and trim the supplied value. */ function (b) {
      return b && b.type === 'heading' && String(b.text || '').trim();
    }).map(/** Build a result with id, level, text. */ function (b) {
      return {
        id: b.id,
        level: b.level || 1,
        text: String(b.text).trim(),
      };
    });
  }

  /** Compute section bounds. Returns an object containing start, end, level. */
  function sectionBounds(doc, headingId) {
    const content = doc.content || [];
    const i = content.findIndex(/** Reuse b and match b.id to heading id. */ function (b) { return b && b.id === headingId; });
    if (i < 0 || content[i].type !== 'heading') return null;
    const level = content[i].level || 1;
    let end = i + 1;
    while (end < content.length) {
      const b = content[end];
      if (b && b.type === 'heading' && (b.level || 1) <= level) break;
      end += 1;
    }
    return { start: i, end: end, level: level };
  }

  /** Compute prev heading index. */
  function prevHeadingIndex(doc, headingId) {
    const content = doc.content || [];
    const i = content.findIndex(/** Reuse b and match b.id to heading id. */ function (b) { return b && b.id === headingId; });
    if (i <= 0) return -1;
    const level = content[i].level || 1;
    for (let j = i - 1; j >= 0; j--) {
      const b = content[j];
      if (b && b.type === 'heading' && (b.level || 1) <= level) return j;
    }
    return -1;
  }

  /** Compute next heading index. */
  function nextHeadingIndex(doc, headingId) {
    const bounds = sectionBounds(doc, headingId);
    if (!bounds) return -1;
    const content = doc.content || [];
    if (bounds.end >= content.length) return -1;
    const b = content[bounds.end];
    if (b && b.type === 'heading') return bounds.end;
    return -1;
  }

  /** Move section. Returns an object containing ok. */
  function moveSection(doc, headingId, dir) {
    const content = doc.content || [];
    const bounds = sectionBounds(doc, headingId);
    if (!bounds) return { ok: false, error: 'Not a heading' };
    const slice = content.slice(bounds.start, bounds.end);
    if (dir < 0) {
      const prev = prevHeadingIndex(doc, headingId);
      if (prev < 0) return { ok: false, error: 'Already first' };
      const prevBounds = sectionBounds(doc, content[prev].id);
      if (!prevBounds) return { ok: false, error: 'No previous section' };
      const before = content.slice(0, prevBounds.start);
      const prevSlice = content.slice(prevBounds.start, prevBounds.end);
      const after = content.slice(bounds.end);
      doc.content = before.concat(slice, prevSlice, after);
      return { ok: true };
    }
    const next = nextHeadingIndex(doc, headingId);
    if (next < 0) return { ok: false, error: 'Already last' };
    const nextBounds = sectionBounds(doc, content[next].id);
    if (!nextBounds) return { ok: false, error: 'No next section' };
    const before = content.slice(0, bounds.start);
    const nextSlice = content.slice(nextBounds.start, nextBounds.end);
    const after = content.slice(nextBounds.end);
    doc.content = before.concat(nextSlice, slice, after);
    return { ok: true };
  }

  return { list, sectionBounds, moveSection, prevHeadingIndex, nextHeadingIndex };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterOutline = WriterOutline;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterOutline;
