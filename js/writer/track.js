/**
 * writer/track.js — Track changes lite: suggest delete / replace / insert, accept/reject.
 */
const WriterTrack = (/** Initialize the track module in its private scope. */ () => {
  'use strict';

  /** Compute uid. */
  function uid(prefix) {
    if (typeof WriterModel !== 'undefined' && WriterModel.uid) return WriterModel.uid(prefix);
    return (prefix || 'sug') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  /** Ensure doc. Returns track changes from doc. */
  function ensure(doc) {
    if (!doc || typeof doc !== 'object') return null;
    if (!doc.trackChanges || typeof doc.trackChanges !== 'object') {
      doc.trackChanges = { enabled: false, suggestions: [], activeId: '' };
    }
    if (!Array.isArray(doc.trackChanges.suggestions)) doc.trackChanges.suggestions = [];
    if (doc.trackChanges.enabled == null) doc.trackChanges.enabled = false;
    if (doc.trackChanges.activeId == null) doc.trackChanges.activeId = '';
    return doc.trackChanges;
  }

  /** Compute pending. Returns the result of filter. */
  function pending(doc) {
    const tc = ensure(doc);
    return (tc.suggestions || []).filter(/** Reuse s and check s.status against pending. */ function (s) { return s && s.status === 'pending'; });
  }

  /** Set enabled. Returns enabled from tc. */
  function setEnabled(doc, on) {
    const tc = ensure(doc);
    tc.enabled = !!on;
    return tc.enabled;
  }

  /** Check whether enabled. */
  function isEnabled(doc) {
    const tc = ensure(doc);
    return !!tc.enabled;
  }

  /** Block by id. */
  function blockById(doc, id) {
    return ((doc && doc.content) || []).find(/** Reuse b and match b.id to id. */ function (b) { return b && b.id === id; }) || null;
  }

  /** Add suggestion. Returns sug. */
  function addSuggestion(doc, partial) {
    const tc = ensure(doc);
    const sug = {
      id: uid('sug'),
      kind: partial.kind || 'replace',
      blockId: partial.blockId,
      from: Math.max(0, Number(partial.from) || 0),
      to: Math.max(0, Number(partial.to) || 0),
      oldText: String(partial.oldText || ''),
      newText: String(partial.newText || ''),
      author: String(partial.author || 'Reviewer'),
      createdAt: partial.createdAt || new Date().toISOString(),
      status: 'pending',
    };
    if (sug.kind === 'insert') sug.to = sug.from;
    if (sug.kind === 'delete') sug.newText = '';
    tc.suggestions.push(sug);
    tc.activeId = sug.id;
    return sug;
  }

  /** Compute suggest delete. Returns an object containing ok, suggestion. */
  function suggestDelete(doc, blockId, from, to) {
    const block = blockById(doc, blockId);
    if (!block || typeof block.text !== 'string') return { ok: false, error: 'Select text in a paragraph' };
    from = Math.max(0, Math.min(block.text.length, Number(from) || 0));
    to = Math.max(from, Math.min(block.text.length, Number(to) || 0));
    if (to <= from) return { ok: false, error: 'Select text to delete' };
    const sug = addSuggestion(doc, {
      kind: 'delete',
      blockId: blockId,
      from: from,
      to: to,
      oldText: block.text.slice(from, to),
      newText: '',
    });
    return { ok: true, suggestion: sug };
  }

  /** Compute suggest replace. Returns an object containing ok, suggestion. */
  function suggestReplace(doc, blockId, from, to, newText) {
    const block = blockById(doc, blockId);
    if (!block || typeof block.text !== 'string') return { ok: false, error: 'Select text in a paragraph' };
    from = Math.max(0, Math.min(block.text.length, Number(from) || 0));
    to = Math.max(from, Math.min(block.text.length, Number(to) || 0));
    if (to <= from) return { ok: false, error: 'Select text to replace' };
    const next = String(newText == null ? '' : newText);
    if (next === block.text.slice(from, to)) return { ok: false, error: 'Replacement matches selection' };
    const sug = addSuggestion(doc, {
      kind: 'replace',
      blockId: blockId,
      from: from,
      to: to,
      oldText: block.text.slice(from, to),
      newText: next,
    });
    return { ok: true, suggestion: sug };
  }

  /** Compute suggest insert. Returns an object containing ok, suggestion. */
  function suggestInsert(doc, blockId, at, newText) {
    const block = blockById(doc, blockId);
    if (!block || typeof block.text !== 'string') return { ok: false, error: 'Click in a paragraph first' };
    const text = String(newText || '');
    if (!text) return { ok: false, error: 'Enter text to insert' };
    at = Math.max(0, Math.min(block.text.length, Number(at) || 0));
    const sug = addSuggestion(doc, {
      kind: 'insert',
      blockId: blockId,
      from: at,
      to: at,
      oldText: '',
      newText: text,
    });
    return { ok: true, suggestion: sug };
  }

  /** Compute shift pending. */
  function shiftPending(doc, blockId, index, delta) {
    pending(doc).forEach(/** Update s.from, s.to from pending. */ function (s) {
      if (s.blockId !== blockId) return;
      if (s.from >= index) s.from += delta;
      if (s.to > index) s.to += delta;
      if (s.from < 0) s.from = 0;
      if (s.to < s.from) s.to = s.from;
    });
  }

  /** Accept one. Returns an object containing ok, suggestion. */
  function acceptOne(doc, suggestionId) {
    const tc = ensure(doc);
    const sug = (tc.suggestions || []).find(/** Reuse s and match s.id to suggestion id. */ function (s) { return s && s.id === suggestionId; });
    if (!sug || sug.status !== 'pending') return { ok: false, error: 'Suggestion not found' };
    const block = blockById(doc, sug.blockId);
    if (!block || typeof block.text !== 'string') {
      sug.status = 'rejected';
      return { ok: false, error: 'Block missing' };
    }
    const M = typeof WriterModel !== 'undefined' ? WriterModel : null;
    if (sug.kind === 'delete') {
      const from = Math.min(sug.from, block.text.length);
      const to = Math.min(Math.max(sug.to, from), block.text.length);
      sug.status = 'accepted';
      block.text = block.text.slice(0, from) + block.text.slice(to);
      if (M && M.shiftMarks) block.marks = M.shiftMarks(block.marks || [], to, from - to);
      shiftPending(doc, sug.blockId, to, from - to);
    } else if (sug.kind === 'insert') {
      const at = Math.min(sug.from, block.text.length);
      const chunk = sug.newText || '';
      sug.status = 'accepted';
      block.text = block.text.slice(0, at) + chunk + block.text.slice(at);
      if (M && M.shiftMarks) block.marks = M.shiftMarks(block.marks || [], at, chunk.length);
      shiftPending(doc, sug.blockId, at, chunk.length);
    } else if (sug.kind === 'replace') {
      const from = Math.min(sug.from, block.text.length);
      const to = Math.min(Math.max(sug.to, from), block.text.length);
      const chunk = sug.newText || '';
      sug.status = 'accepted';
      block.text = block.text.slice(0, from) + chunk + block.text.slice(to);
      if (M && M.shiftMarks) {
        block.marks = M.shiftMarks(block.marks || [], to, from - to);
        block.marks = M.shiftMarks(block.marks || [], from, chunk.length);
      }
      const delta = chunk.length - (to - from);
      shiftPending(doc, sug.blockId, to, delta);
    } else {
      sug.status = 'accepted';
    }
    if (tc.activeId === sug.id) tc.activeId = '';
    return { ok: true, suggestion: sug };
  }

  /** Reject one. Returns an object containing ok, suggestion. */
  function rejectOne(doc, suggestionId) {
    const tc = ensure(doc);
    const sug = (tc.suggestions || []).find(/** Reuse s and match s.id to suggestion id. */ function (s) { return s && s.id === suggestionId; });
    if (!sug || sug.status !== 'pending') return { ok: false, error: 'Suggestion not found' };
    sug.status = 'rejected';
    if (tc.activeId === sug.id) tc.activeId = '';
    return { ok: true, suggestion: sug };
  }

  /** Accept all. Returns an object containing ok, count. */
  function acceptAll(doc) {
    const ids = pending(doc).map(/** Select s.id. */ function (s) { return s.id; });
    let n = 0;
    ids.forEach(/** Apply acceptOne to this entry. */ function (id) {
      if (acceptOne(doc, id).ok) n += 1;
    });
    return { ok: true, count: n };
  }

  /** Reject all. Returns an object containing ok, count. */
  function rejectAll(doc) {
    const ids = pending(doc).map(/** Select s.id. */ function (s) { return s.id; });
    let n = 0;
    ids.forEach(/** Apply rejectOne to this entry. */ function (id) {
      if (rejectOne(doc, id).ok) n += 1;
    });
    return { ok: true, count: n };
  }

  /** Compute ordered. Returns the result of pending.slice.sort. */
  function ordered(doc) {
    const content = (doc && doc.content) || [];
    const order = {};
    content.forEach(/** Update order from content. */ function (b, i) { if (b && b.id) order[b.id] = i; });
    return pending(doc).slice().sort(/** Compare a.from with b.from. */ function (a, b) {
      const ia = order[a.blockId] != null ? order[a.blockId] : 1e9;
      const ib = order[b.blockId] != null ? order[b.blockId] : 1e9;
      if (ia !== ib) return ia - ib;
      return a.from - b.from;
    });
  }

  /** Compute next. Returns idx from list. */
  function next(doc, currentId, dir) {
    const list = ordered(doc);
    if (!list.length) return null;
    dir = dir < 0 ? -1 : 1;
    let idx = list.findIndex(/** Match s.id to current id. */ function (s) { return s.id === currentId; });
    if (idx < 0) return dir > 0 ? list[0] : list[list.length - 1];
    idx += dir;
    if (idx >= list.length) idx = 0;
    if (idx < 0) idx = list.length - 1;
    return list[idx];
  }

  /** Set active. Returns active id from tc. */
  function setActive(doc, id) {
    const tc = ensure(doc);
    tc.activeId = id || '';
    return tc.activeId;
  }

  /** Compute active. */
  function active(doc) {
    const tc = ensure(doc);
    return (tc.suggestions || []).find(/** Reuse s and match s.id to tc.active id and check s.status against pending. */ function (s) {
      return s && s.id === tc.activeId && s.status === 'pending';
    }) || null;
  }

  /** Compute label. */
  function label(sug) {
    if (!sug) return '';
    if (sug.kind === 'delete') return 'Delete "' + String(sug.oldText).slice(0, 40) + '"';
    if (sug.kind === 'insert') return 'Insert "' + String(sug.newText).slice(0, 40) + '"';
    return 'Replace "' + String(sug.oldText).slice(0, 24) + '" with "' + String(sug.newText).slice(0, 24) + '"';
  }

  /** Synthetic marks for editor rendering (not stored on blocks). */
  function marksForBlock(doc, blockId) {
    const out = [];
    pending(doc).forEach(/** Collect this entry in out. */ function (s) {
      if (s.blockId !== blockId) return;
      if (s.kind === 'delete' || s.kind === 'replace') {
        if (s.to > s.from) {
          out.push({ type: 'tcDelete', from: s.from, to: s.to, suggestionId: s.id });
        }
      }
      if (s.kind === 'insert') {
        out.push({ type: 'tcInsert', from: s.from, to: s.from, suggestionId: s.id, ghost: s.newText });
      }
      if (s.kind === 'replace' && s.newText) {
        out.push({ type: 'tcInsert', from: s.to, to: s.to, suggestionId: s.id, ghost: s.newText });
      }
    });
    return out;
  }

  /** Compute prune. Returns length from tc.suggestions. */
  function prune(doc) {
    const tc = ensure(doc);
    tc.suggestions = (tc.suggestions || []).filter(/** Reuse s and check s.status against pending. */ function (s) {
      return s && s.status === 'pending';
    });
    return tc.suggestions.length;
  }

  /** Diff old→new text into one suggestion (common prefix/suffix). Coalesces adjacent inserts. */
  function recordEdit(doc, blockId, oldText, newText, author) {
    oldText = String(oldText || '');
    newText = String(newText || '');
    if (oldText === newText) return { ok: false, error: 'No change' };
    const block = blockById(doc, blockId);
    if (!block || typeof block.text !== 'string') return { ok: false, error: 'Block missing' };

    let start = 0;
    const minLen = Math.min(oldText.length, newText.length);
    while (start < minLen && oldText.charAt(start) === newText.charAt(start)) start += 1;
    let endOld = oldText.length;
    let endNew = newText.length;
    while (endOld > start && endNew > start && oldText.charAt(endOld - 1) === newText.charAt(endNew - 1)) {
      endOld -= 1;
      endNew -= 1;
    }
    const removed = oldText.slice(start, endOld);
    const added = newText.slice(start, endNew);

    // Coalesce into open insert at same caret
    const open = pending(doc).filter(/** Match s.block id to block id and check s.kind against insert and check s.status against pending. */ function (s) {
      return s.blockId === blockId && s.kind === 'insert' && s.status === 'pending';
    });
    if (!removed && added && open.length) {
      const last = open[open.length - 1];
      if (last.from === start || last.from + (last.newText || '').length === start) {
        if (last.from === start) last.newText = added + (last.newText || '');
        else last.newText = (last.newText || '') + added;
        ensure(doc).activeId = last.id;
        return { ok: true, suggestion: last, coalesced: true };
      }
    }

    let r;
    if (removed && !added) r = suggestDelete(doc, blockId, start, endOld);
    else if (!removed && added) r = suggestInsert(doc, blockId, start, added);
    else r = suggestReplace(doc, blockId, start, endOld, added);
    if (r.ok && r.suggestion && author) r.suggestion.author = String(author);
    return r;
  }

  return {
    ensure, pending, setEnabled, isEnabled,
    suggestDelete, suggestReplace, suggestInsert, recordEdit,
    acceptOne, rejectOne, acceptAll, rejectAll,
    ordered, next, setActive, active, label, marksForBlock, prune,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterTrack = WriterTrack;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterTrack;
