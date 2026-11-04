/**
 * writer/review.js — Find matches, light proofing, comment order for Review tab.
 */
const WriterReview = (/** Initialize the review module in its private scope. */ () => {
  'use strict';

  /** Escape re. Returns the transformed text. */
  function escapeRe(s) {
    return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /** Walk text. */
  function walkText(doc, fn) {
    (doc.content || []).forEach(/** Apply fn and forEach to this entry. */ function (b) {
      if (!b) return;
      if (b.type === 'paragraph' || b.type === 'heading' || b.type === 'listItem') {
        fn(b, b.id, 'text', b.text || '');
      }
      if (b.type === 'table') {
        (b.rows || []).forEach(/** Apply forEach to this entry. */ function (row, ri) {
          (row || []).forEach(/** Apply fn to this entry. */ function (cell, ci) {
            if (!cell) return;
            const id = b.id + ':r' + ri + 'c' + ci;
            fn(cell, id, 'text', cell.text || '', b.id);
          });
        });
      }
    });
  }

  /** Find matches. Returns out. */
  function findMatches(doc, query, opts) {
    opts = opts || {};
    const q = String(query || '');
    if (!q) return [];
    const flags = opts.caseSensitive ? 'g' : 'gi';
    let re;
    try {
      const body = opts.regex ? q : escapeRe(q);
      const wrapped = opts.wholeWord && !opts.regex ? ('\\b' + body + '\\b') : body;
      re = new RegExp(wrapped, flags);
    } catch (_) {
      return [];
    }
    const out = [];
    walkText(doc, /** Complete walkText; run re.exec. */ function (obj, id, key, text, parentId) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text)) !== null) {
        out.push({
          id: id,
          parentId: parentId || id,
          blockId: parentId || id,
          from: m.index,
          to: m.index + m[0].length,
          text: m[0],
        });
        if (!m[0].length) {
          re.lastIndex += 1;
          if (re.lastIndex > text.length) break;
        }
      }
    });
    return out;
  }

  /** Find next index. Returns next. */
  function findNextIndex(matches, current, dir) {
    if (!matches || !matches.length) return -1;
    dir = dir < 0 ? -1 : 1;
    if (current == null || current < 0) return dir > 0 ? 0 : matches.length - 1;
    let next = current + dir;
    if (next >= matches.length) next = 0;
    if (next < 0) next = matches.length - 1;
    return next;
  }

  /** Compute count matches. Returns length from findMatches. */
  function countMatches(doc, query, opts) {
    return findMatches(doc, query, opts).length;
  }

  /** Compute proof scan. Returns issues. */
  function proofScan(doc) {
    const issues = [];
    walkText(doc, /** Complete walkText; run String and dbl.exec. */ function (obj, id, key, text, parentId) {
      const blockId = parentId || id;
      const src = String(text || '');
      let m;
      const dbl = / {2,}/g;
      while ((m = dbl.exec(src)) !== null) {
        issues.push({
          kind: 'spaces',
          blockId: blockId,
          from: m.index,
          to: m.index + m[0].length,
          message: 'Extra spaces',
          fix: ' ',
        });
      }
      const rep = /\b([A-Za-z]{2,})\s+\1\b/gi;
      while ((m = rep.exec(src)) !== null) {
        issues.push({
          kind: 'repeat',
          blockId: blockId,
          from: m.index,
          to: m.index + m[0].length,
          message: 'Repeated word "' + m[1] + '"',
          fix: m[1],
        });
      }
      const punct = /([.!?]){2,}|,{2,}|;{2,}/g;
      while ((m = punct.exec(src)) !== null) {
        issues.push({
          kind: 'punct',
          blockId: blockId,
          from: m.index,
          to: m.index + m[0].length,
          message: 'Repeated punctuation',
          fix: m[1] || m[0].charAt(0),
        });
      }
      const spacePunct = / +([.,;:!?])/g;
      while ((m = spacePunct.exec(src)) !== null) {
        issues.push({
          kind: 'spacePunct',
          blockId: blockId,
          from: m.index,
          to: m.index + m[0].length,
          message: 'Space before punctuation',
          fix: m[1],
        });
      }
      const lowerAfter = /([.!?]\s+)([a-z])/g;
      while ((m = lowerAfter.exec(src)) !== null) {
        issues.push({
          kind: 'caps',
          blockId: blockId,
          from: m.index + m[1].length,
          to: m.index + m[0].length,
          message: 'Capitalize after sentence',
          fix: m[2].toUpperCase(),
        });
      }
      // Common agency typos (small local list — not a full dictionary)
      const typos = {
        teh: 'the', adn: 'and', recieve: 'receive', seperate: 'separate',
        occured: 'occurred', definately: 'definitely', accomodate: 'accommodate',
        wierd: 'weird', untill: 'until', neccessary: 'necessary',
      };
      const wordRe = /\b[A-Za-z']+\b/g;
      while ((m = wordRe.exec(src)) !== null) {
        const low = m[0].toLowerCase();
        if (!typos[low]) continue;
        let fix = typos[low];
        if (m[0].charAt(0) === m[0].charAt(0).toUpperCase()) {
          fix = fix.charAt(0).toUpperCase() + fix.slice(1);
        }
        issues.push({
          kind: 'typo',
          blockId: blockId,
          from: m.index,
          to: m.index + m[0].length,
          message: 'Possible typo "' + m[0] + '" → "' + fix + '"',
          fix: fix,
        });
      }
    });
    (doc.content || []).forEach(/** Apply String to this entry. */ function (b) {
      if (!b || b.type !== 'heading') return;
      if (!String(b.text || '').trim()) {
        issues.push({
          kind: 'emptyHeading',
          blockId: b.id,
          from: 0,
          to: 0,
          message: 'Empty heading',
        });
      }
    });
    return issues;
  }

  /** Apply fix. Returns an object containing ok. */
  function applyFix(doc, issue) {
    if (!doc || !issue || issue.fix == null || !(issue.to > issue.from)) return { ok: false };
    const block = (doc.content || []).find(/** Reuse b and match b.id to issue.block id. */ function (b) { return b && b.id === issue.blockId; });
    if (!block || typeof block.text !== 'string') return { ok: false };
    const from = Math.max(0, Math.min(block.text.length, issue.from));
    const to = Math.max(from, Math.min(block.text.length, issue.to));
    block.text = block.text.slice(0, from) + String(issue.fix) + block.text.slice(to);
    if (typeof WriterModel !== 'undefined' && WriterModel.shiftMarks) {
      const delta = String(issue.fix).length - (to - from);
      block.marks = WriterModel.shiftMarks(block.marks || [], to, delta);
    }
    return { ok: true };
  }

  /** Apply all fixes. Returns an object containing ok, count. */
  function applyAllFixes(doc, issues) {
    const list = (issues || []).filter(/** Complete filter. */ function (i) { return i && i.fix != null && i.to > i.from; })
      .slice()
      .sort(/** Compare b.from with a.from. */ function (a, b) {
        if (a.blockId !== b.blockId) return String(a.blockId).localeCompare(String(b.blockId));
        return b.from - a.from;
      });
    let n = 0;
    list.forEach(/** Apply applyFix to this entry. */ function (issue) {
      if (applyFix(doc, issue).ok) n += 1;
    });
    return { ok: true, count: n };
  }

  /** Compute ordered threads. Returns list. */
  function orderedThreads(doc, threads, opts) {
    opts = opts || {};
    const content = doc.content || [];
    const order = {};
    content.forEach(/** Update order from content. */ function (b, i) {
      if (b && b.id) order[b.id] = i;
    });
    let list = (threads || []).slice();
    if (opts.openOnly) list = list.filter(/** Reuse t and exclude t.resolved. */ function (t) { return t && !t.resolved; });
    list.sort(/** Compute locale compare. */ function (a, b) {
      const ia = order[a.node_id] != null ? order[a.node_id] : 1e9;
      const ib = order[b.node_id] != null ? order[b.node_id] : 1e9;
      if (ia !== ib) return ia - ib;
      return String(a.created_at || '').localeCompare(String(b.created_at || ''));
    });
    return list;
  }

  /** Compute next thread. Returns idx from list. */
  function nextThread(doc, threads, currentId, dir, opts) {
    const list = orderedThreads(doc, threads, opts);
    if (!list.length) return null;
    dir = dir < 0 ? -1 : 1;
    let idx = list.findIndex(/** Reuse t and match t.id to current id. */ function (t) { return t && t.id === currentId; });
    if (idx < 0) return dir > 0 ? list[0] : list[list.length - 1];
    idx += dir;
    if (idx >= list.length) idx = 0;
    if (idx < 0) idx = list.length - 1;
    return list[idx];
  }

  return {
    findMatches, findNextIndex, countMatches, proofScan, applyFix, applyAllFixes,
    orderedThreads, nextThread, escapeRe,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterReview = WriterReview;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterReview;
