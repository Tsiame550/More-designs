/**
 * writer/history.js — Coalesced document undo with structural sharing.
 *
 * An entry is not a clone of the document. Each block is kept as a serialized
 * string and strings are shared by reference with the previous entry whenever
 * the block did not change, so an entry costs roughly "the blocks that moved"
 * plus the id order. `entry.changed` lists exactly which block ids differ from
 * the entry before it, which is also what the editor uses to repaint only the
 * pages that those blocks live on.
 */
const WriterHistory = (/** Initialize the history module in its private scope. */ () => {
  'use strict';

  const MAX = 80;
  const COALESCE_MS = 400;

  /** Create the supplied value. Returns an object containing past, future, _t, _key, _last. */
  function create() {
    return { past: [], future: [], _t: 0, _key: '', _last: null };
  }

  /** Compute str. Returns serialized JSON. */
  function str(v, fallback) {
    return JSON.stringify(v == null ? fallback : v);
  }

  /** Serialize the undoable surface of a document, sharing unchanged block strings with `prev`. */
  function snapshot(doc, prev) {
    const prevBlocks = (prev && prev.blocks) || {};
    const blocks = {};
    const order = [];
    const changed = [];
    (doc.content || []).forEach(/** Update blocks from the current entry. */ function (b) {
      if (!b || !b.id) return;
      order.push(b.id);
      const s = JSON.stringify(b);
      const old = prevBlocks[b.id];
      if (old === s) {
        blocks[b.id] = old;
      } else {
        blocks[b.id] = s;
        changed.push(b.id);
      }
    });
    if (prev && prev.order) {
      prev.order.forEach(/** Collect this entry in changed. */ function (id) { if (!(id in blocks)) changed.push(id); });
    }
    const snap = {
      order: order,
      blocks: blocks,
      writerMode: str(doc.meta?.writerMode, null),
      sections: str(doc.sections, []),
      pageSetup: str(doc.pageSetup, {}),
      objects: str(doc.objects, []),
      trackChanges: str(doc.trackChanges, { enabled: false, suggestions: [], activeId: '' }),
      changed: changed,
      metaChanged: false,
    };
    if (prev) {
      snap.metaChanged = snap.writerMode !== prev.writerMode || snap.sections !== prev.sections || snap.pageSetup !== prev.pageSetup
        || snap.objects !== prev.objects || snap.trackChanges !== prev.trackChanges;
      if (!snap.metaChanged) {
        snap.writerMode = prev.writerMode;
        snap.sections = prev.sections;
        snap.pageSetup = prev.pageSetup;
        snap.objects = prev.objects;
        snap.trackChanges = prev.trackChanges;
      }
    } else {
      snap.metaChanged = true;
    }
    return snap;
  }

  /** Restore a snapshot. Only blocks whose serialized form differs are re-parsed. */
  function apply(doc, snap) {
    if (!snap) return doc;
    const current = {};
    (doc.content || []).forEach(/** Update current from the current entry. */ function (b) { if (b && b.id) current[b.id] = b; });
    const touched = [];
    doc.content = (snap.order || []).map(/** Parse the supplied value. */ function (id) {
      const s = snap.blocks[id];
      const cur = current[id];
      if (cur && JSON.stringify(cur) === s) return cur;
      touched.push(id);
      return JSON.parse(s);
    });
    Object.keys(current).forEach(/** Collect this entry in touched. */ function (id) { if (!(id in snap.blocks)) touched.push(id); });
    if(Object.prototype.hasOwnProperty.call(snap,'writerMode')){
      const mode=JSON.parse(snap.writerMode);doc.meta=doc.meta||{};
      if(mode===null)delete doc.meta.writerMode;else doc.meta.writerMode=mode;
    }
    if (snap.sections) doc.sections = JSON.parse(snap.sections);
    if (snap.pageSetup) doc.pageSetup = JSON.parse(snap.pageSetup);
    if (snap.objects) doc.objects = JSON.parse(snap.objects);
    if (snap.trackChanges) doc.trackChanges = JSON.parse(snap.trackChanges);
    apply.lastTouched = touched;
    return doc;
  }

  /** Push hist and doc and coalesce key. */
  function push(hist, doc, coalesceKey) {
    const now = Date.now();
    if (coalesceKey && hist.past.length && hist._key === coalesceKey && (now - hist._t) < COALESCE_MS) {
      hist._t = now;
      hist.future = [];
      return;
    }
    const prev = hist.past.length ? hist.past[hist.past.length - 1] : hist._last;
    const snap = snapshot(doc, prev);
    hist.past.push(snap);
    if (hist.past.length > MAX) hist.past.shift();
    hist.future = [];
    hist._t = now;
    hist._key = coalesceKey || '';
  }

  /** Compute undo. */
  function undo(hist, doc) {
    if (!hist.past.length) return false;
    const target = hist.past.pop();
    hist.future.push(snapshot(doc, target));
    apply(doc, target);
    hist._last = target;
    hist._key = '';
    return true;
  }

  /** Compute redo. */
  function redo(hist, doc) {
    if (!hist.future.length) return false;
    const target = hist.future.pop();
    hist.past.push(snapshot(doc, target));
    apply(doc, target);
    hist._last = target;
    hist._key = '';
    return true;
  }

  /** Block ids touched by the most recent undo/redo (for dirty repaint). */
  function lastTouched() {
    return apply.lastTouched || [];
  }

  /** Approximate bytes owned by an entry beyond what it shares with its predecessor. */
  function entryCost(entry) {
    if (!entry) return 0;
    let n = (entry.order || []).length * 12;
    (entry.changed || []).forEach(/** Visit each entry while preparing entry cost. */ function (id) { n += (entry.blocks[id] || '').length; });
    if (entry.metaChanged) n += (entry.writerMode||'').length + entry.sections.length + entry.pageSetup.length + entry.objects.length + entry.trackChanges.length;
    return n;
  }

  return { create, snapshot, apply, push, undo, redo, lastTouched, entryCost, MAX, COALESCE_MS };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterHistory = WriterHistory;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterHistory;
