/**
 * writer/ship.js — Production readiness: score, blockers, one-click autofix.
 *
 * Every blocker names the page and the block it lives on (`page`, `blockId`,
 * `where`), and lists every hit in `targets` so the desk can jump to each.
 * `gate(doc)` is what Publish asks before it will mint a live URL.
 *
 * Does not invent citations.
 */
const WriterShip = (/** Initialize the ship module in its private scope. */ () => {
  'use strict';

  const MERGE_RE = /\{\{[A-Za-z0-9_]+\}\}/;
  const MERGE_RE_G = /\{\{[A-Za-z0-9_]+\}\}/g;

  /** Compute textish. */
  function textish(b) {
    return b && ((b.text && String(b.text).trim()) ||
      b.type === 'figure' || b.type === 'table' || b.type === 'field' ||
      b.type === 'chart' || b.type === 'qr' || b.type === 'barcode' ||
      b.type === 'stamp' || b.type === 'signature');
  }

  /** Compute leftover merge. Returns a derived array. */
  function leftoverMerge(doc) {
    const hits = [];
    (doc.content || []).forEach(/** Apply String and some to this entry. */ function (b) {
      const t = String(b && b.text || '');
      if (MERGE_RE.test(t)) hits.push(b.id);
      if (b && b.type === 'table') {
        (b.rows || []).some(/** Compute some. */ function (row) {
          return (row || []).some(/** Report a negative match. */ function (cell) {
            if (MERGE_RE.test(String(cell && cell.text || ''))) { hits.push(b.id); return true; }
            return false;
          });
        });
      }
    });
    return hits.filter(/** Match arr.index of to i. */ function (id, i, arr) { return arr.indexOf(id) === i; });
  }

  /** Compute empty fields. Returns the result of filter. */
  function emptyFields(doc) {
    return (doc.content || []).filter(/** Exclude string.trim. */ function (b) {
      if (!b || b.type !== 'field') return false;
      if (b.kind === 'checkbox') return false;
      if (b.required === false) return false;
      return !String(b.value || '').trim();
    });
  }

  /** Compute unsigned signs. Returns the result of filter. */
  function unsignedSigns(doc) {
    return (doc.content || []).filter(/** Exclude b.src and exclude string.trim. */ function (b) {
      if (!b || b.type !== 'signature') return false;
      if (b.required === false) return false;
      return !b.src && !String(b.name || '').trim();
    });
  }

  /** Compute broken xrefs. Returns bad. */
  function brokenXrefs(doc) {
    const ids = {};
    (doc.content || []).forEach(/** Update ids from the current entry. */ function (b) { if (b && b.id) ids[b.id] = true; });
    const bad = [];
    (doc.content || []).forEach(/** Apply forEach to this entry. */ function (b) {
      (b.marks || []).forEach(/** Apply bad.indexOf to this entry. */ function (m) {
        if (m.type === 'xref' && (!m.targetId || !ids[m.targetId]) && bad.indexOf(b.id) < 0) bad.push(b.id);
      });
    });
    return bad;
  }

  /** Citation marks whose source was never verified, grouped by block. */
  function unverifiedCitations(doc) {
    const sources = (doc && doc.citations && doc.citations.sources) || [];
    const byId = {};
    sources.forEach(/** Update byId from sources. */ function (s) { if (s && s.id) byId[s.id] = s; });
    const blocks = [];
    const sourceIds = [];
    (doc.content || []).forEach(/** Apply forEach to this entry. */ function (b) {
      (b && b.marks || []).forEach(/** Apply blocks.indexOf and sourceIds.indexOf to this entry. */ function (m) {
        if (!m || m.type !== 'citation') return;
        const s = byId[m.sourceId];
        if (!s || !s.verified) {
          if (blocks.indexOf(b.id) < 0) blocks.push(b.id);
          if (m.sourceId && sourceIds.indexOf(m.sourceId) < 0) sourceIds.push(m.sourceId);
        }
      });
    });
    // Sources listed in the bibliography but never verified also count.
    sources.forEach(/** Apply sourceIds.indexOf to this entry. */ function (s) {
      if (s && !s.verified && sourceIds.indexOf(s.id) < 0) sourceIds.push(s.id);
    });
    return { blocks: blocks, sourceIds: sourceIds };
  }

  /** Compute preview. Returns the value selected by the condition. */
  function preview(block) {
    if (!block) return '';
    if (typeof block.text === 'string') {
      const t = block.text.replace(/\s+/g, ' ').trim();
      return t.length > 48 ? t.slice(0, 45) + '…' : t;
    }
    if (block.type === 'signature') return 'Signature' + (block.name ? ' — ' + block.name : '');
    if (block.type === 'field') return 'Field — ' + (block.label || block.name || block.kind || '');
    if (block.type === 'table') return 'Table' + (block.caption ? ' — ' + block.caption : '');
    return block.type ? block.type.charAt(0).toUpperCase() + block.type.slice(1) : '';
  }

  /** Compute page map. Returns an object. */
  function pageMap(doc) {
    if (typeof WriterLayout === 'undefined' || !WriterLayout.paginate) return {};
    try {
      const layout = WriterLayout.paginate(doc);
      return WriterLayout.pageIndexMap ? WriterLayout.pageIndexMap(layout) : {};
    } catch (_) {
      return {};
    }
  }

  /** Compute locate. Returns an object containing blockId, page, label. */
  function locate(doc, map, blockId) {
    const idx = map[blockId];
    const page = idx == null ? 0 : idx + 1;
    const block = (doc.content || []).find(/** Reuse b and match b.id to block id. */ function (b) { return b && b.id === blockId; });
    return { blockId: blockId, page: page, label: preview(block) };
  }

  /** Attach page/block/targets to an issue from a list of block ids. */
  function place(doc, map, issue, blockIds) {
    const ids = (blockIds || []).filter(Boolean);
    if (!ids.length) return issue;
    issue.targets = ids.map(/** Compute locate. */ function (id) { return locate(doc, map, id); });
    const first = issue.targets[0];
    issue.blockId = first.blockId;
    issue.page = first.page || 1;
    issue.where = (first.page ? 'Page ' + first.page : 'Document') + (first.label ? ' · ' + first.label : '');
    if (String(issue.message || '').indexOf('Page ') !== 0 && first.page) {
      issue.message = 'Page ' + first.page + ' — ' + issue.message;
    }
    return issue;
  }

  /** Compute inspect. Returns an object containing score, ready, issues, blocks, warns, infos. */
  function inspect(doc, ctx) {
    ctx = ctx || {};
    doc = doc || {};
    const issues = [];
    const content = doc.content || [];
    const map = pageMap(doc);

    if (!content.some(textish) && !(doc.fields || []).length) {
      issues.push({ id: 'empty', level: 'block', message: 'Add content before you ship', action: 'write' });
    }

    const tokens = leftoverMerge(doc);
    if (tokens.length) {
      issues.push(place(doc, map, {
        id: 'merge', level: 'block', action: 'merge', count: tokens.length,
        message: 'Finish mail merge — leftover {{tokens}}' + (tokens.length > 1 ? ' in ' + tokens.length + ' blocks' : ''),
      }, tokens));
    }

    const openSug = (typeof WriterTrack !== 'undefined' && WriterTrack.pending)
      ? WriterTrack.pending(doc)
      : ((doc.trackChanges && doc.trackChanges.suggestions) || []).filter(/** Reuse s and check s.status against pending. */ function (s) { return s && s.status === 'pending'; });
    if (openSug.length) {
      issues.push(place(doc, map, {
        id: 'track', level: 'block', action: 'review', count: openSug.length,
        message: openSug.length + ' open suggestion' + (openSug.length === 1 ? '' : 's'),
      }, openSug.map(/** Select s.block id. */ function (s) { return s.blockId; })));
    }

    const comments = ctx.comments || [];
    const openC = comments.filter(/** Reuse c and exclude c.resolved. */ function (c) { return c && !c.resolved; });
    if (openC.length) {
      issues.push(place(doc, map, {
        id: 'comments', level: 'warn', action: 'comments', count: openC.length,
        message: openC.length + ' open comment' + (openC.length === 1 ? '' : 's'),
      }, openC.map(/** Select c.node id or select c.block id. */ function (c) { return c.node_id || c.blockId; })));
    }

    const empty = emptyFields(doc);
    if (empty.length) {
      issues.push(place(doc, map, {
        id: 'fields', level: 'warn', action: 'forms', count: empty.length,
        message: empty.length + ' empty form field' + (empty.length === 1 ? '' : 's'),
      }, empty.map(/** Select b.id. */ function (b) { return b.id; })));
    }

    const signs = unsignedSigns(doc);
    if (signs.length) {
      issues.push(place(doc, map, {
        id: 'sign', level: 'block', action: 'sign', count: signs.length,
        message: signs.length === 1 ? 'Required signature is blank' : signs.length + ' required signatures are blank',
      }, signs.map(/** Select b.id. */ function (b) { return b.id; })));
    }

    const xrefs = brokenXrefs(doc);
    if (xrefs.length) {
      issues.push(place(doc, map, {
        id: 'xref', level: 'block', action: 'xref', count: xrefs.length,
        message: 'Cross-reference points at a missing target',
      }, xrefs));
    }

    if (typeof WriterResearch !== 'undefined' && WriterResearch.detectClaims) {
      const openClaims = WriterResearch.detectClaims(doc).filter(/** Reuse c and exclude c.has citation. */ function (c) { return c && !c.hasCitation; });
      if (openClaims.length) {
        issues.push(place(doc, map, {
          id: 'claims', level: 'block', action: 'research', count: openClaims.length,
          message: openClaims.length + ' claim' + (openClaims.length === 1 ? '' : 's') + ' without a verified citation',
        }, openClaims.map(/** Select c.block id. */ function (c) { return c.blockId; })));
      }
    }

    const unv = unverifiedCitations(doc);
    if (unv.sourceIds.length) {
      issues.push(place(doc, map, {
        id: 'unverified', level: 'block', action: 'research', count: unv.sourceIds.length,
        sourceIds: unv.sourceIds,
        message: unv.sourceIds.length + ' citation' + (unv.sourceIds.length === 1 ? '' : 's') + ' never verified',
      }, unv.blocks));
    }

    const hasKit = !!(doc.brandKitId || (doc.brandKit && doc.brandKit.id) || doc.brandPalette);
    if (!hasKit) {
      issues.push({ id: 'brand', level: 'info', message: 'No brand kit linked', action: 'brand' });
    } else if (typeof WriterBrand !== 'undefined' && WriterBrand.drift) {
      const drift = WriterBrand.drift(doc);
      if (drift.length) {
        const kitLabel = (doc.brandPalette && doc.brandPalette.label) || (doc.brandKit && doc.brandKit.label) || 'kit';
        const colors = drift.filter(/** Check d.kind against color. */ function (d) { return d.kind === 'color'; }).length;
        const fonts = drift.length - colors;
        const parts = [];
        if (colors) parts.push(colors + ' color' + (colors === 1 ? '' : 's'));
        if (fonts) parts.push(fonts + ' font' + (fonts === 1 ? '' : 's'));
        issues.push(place(doc, map, {
          id: 'brand-drift', level: 'block', action: 'brand-apply', count: drift.length, drift: drift,
          message: parts.join(' and ') + ' outside the ' + kitLabel + ' kit — apply kit to fix',
        }, drift.map(/** Select d.block id. */ function (d) { return d.blockId; }).filter(Boolean)));
      }
    }

    const live = (typeof WriterPublish !== 'undefined' && WriterPublish.lastUrl)
      ? WriterPublish.lastUrl(doc)
      : (doc.publish && doc.publish.url) || '';
    if (!live) {
      issues.push({ id: 'live', level: 'info', message: 'Not published — no live URL yet', action: 'publish' });
    } else if (typeof WriterPublish !== 'undefined' && WriterPublish.outputStatus) {
      const st = WriterPublish.outputStatus(doc);
      if (st.live && st.live.state === 'stale') {
        issues.push({ id: 'live-stale', level: 'info', message: 'Live URL is behind the sheet — republish', action: 'publish' });
      }
    }

    const blocks = issues.filter(/** Check i.level against block. */ function (i) { return i.level === 'block'; });
    const warns = issues.filter(/** Check i.level against warn. */ function (i) { return i.level === 'warn'; });
    const infos = issues.filter(/** Check i.level against info. */ function (i) { return i.level === 'info'; });
    let score = 100;
    score -= blocks.length * 22;
    score -= warns.length * 8;
    score -= infos.length * 4;
    if (score < 0) score = 0;
    return {
      score: score,
      ready: blocks.length === 0,
      issues: issues,
      blocks: blocks,
      warns: warns,
      infos: infos,
      liveUrl: live || '',
      label: readyLabel(score, blocks.length),
    };
  }

  /** Publish gate. `{ok, message, blockers}` — Publish refuses when ok is false. */
  function gate(doc, ctx) {
    const report = inspect(doc, ctx);
    if (report.ready) return { ok: true, message: 'Ready to ship', blockers: [], report: report };
    const first = report.blocks[0];
    return {
      ok: false,
      message: 'Ship gate: ' + first.message + (report.blocks.length > 1 ? ' (+' + (report.blocks.length - 1) + ' more)' : ''),
      blockers: report.blocks,
      report: report,
    };
  }

  /** Legacy single-issue helper (kept for callers that stamp their own issues). */
  function stampPage(doc, issue) {
    if (!issue || !issue.blockId) return issue;
    return place(doc, pageMap(doc), issue, [issue.blockId]);
  }

  /** Compute ready label. */
  function readyLabel(score, blocks) {
    if (blocks) return 'Not ready';
    if (score >= 90) return 'Ship it';
    if (score >= 75) return 'Almost';
    return 'Review first';
  }

  /** Compute strip merge tokens. Returns the transformed text. */
  function stripMergeTokens(text) {
    return String(text || '')
      .replace(MERGE_RE_G, '')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/ +([,.;:!?])/g, '$1')
      .replace(/^ +| +$/g, '');
  }

  /** Compute auto fix. Returns next. */
  function autoFix(doc, ctx) {
    ctx = ctx || {};
    const m = typeof WriterModel !== 'undefined' ? WriterModel : null;
    const next = m ? m.clone(doc) : JSON.parse(JSON.stringify(doc));
    if (m) m.ensureDoc(next);

    (next.content || []).forEach(/** Update b.text from the current entry. */ function (b) {
      if (!b) return;
      if (b.text != null && MERGE_RE.test(b.text)) b.text = stripMergeTokens(b.text);
      if (b.type === 'table') {
        (b.rows || []).forEach(/** Apply forEach to this entry. */ function (row) {
          (row || []).forEach(/** Update cell.text from the current entry. */ function (cell) {
            if (cell && cell.text != null && MERGE_RE.test(cell.text)) cell.text = stripMergeTokens(cell.text);
          });
        });
      }
    });

    if (typeof WriterTrack !== 'undefined' && WriterTrack.acceptAll) {
      WriterTrack.acceptAll(next);
    } else if (next.trackChanges && Array.isArray(next.trackChanges.suggestions)) {
      next.trackChanges.suggestions.forEach(/** Update s.status from next.trackChanges.suggestions. */ function (s) {
        if (s && s.status === 'pending') s.status = 'accepted';
      });
    }

    if (typeof WriterIntel !== 'undefined' && WriterIntel.consistencyPlan) {
      const plan = WriterIntel.consistencyPlan(next);
      const cleaned = WriterIntel.applyPlan(next, plan);
      next.content = cleaned.content;
    }
    if (typeof WriterToc !== 'undefined' && WriterToc.refresh) {
      next.content.forEach(/** Apply WriterToc.refresh to this entry. */ function (b) {
        if (b && b.type === 'toc') WriterToc.refresh(b, next);
      });
    }
    if (typeof WriterNotes !== 'undefined' && WriterNotes.renumber) {
      WriterNotes.renumber(next);
    }
    if (typeof WriterBrand !== 'undefined' && WriterBrand.conform) {
      WriterBrand.conform(next);
    }

    ctx.resolvedCommentIds = [];
    if (Array.isArray(ctx.comments)) {
      ctx.comments.forEach(/** Update c.resolved from ctx.comments. */ function (c) {
        if (c && !c.resolved) {
          c.resolved = true;
          if (c.id) ctx.resolvedCommentIds.push(c.id);
        }
      });
    }

    return next;
  }

  /** Compute checklist lines. Returns the result of map. */
  function checklistLines(report) {
    return (report.issues || []).map(/** Complete map. */ function (i) {
      return (i.level === 'block' ? '✗ ' : i.level === 'warn' ? '! ' : '· ') + i.message;
    });
  }

  return {
    inspect, gate, autoFix, leftoverMerge, emptyFields, unsignedSigns, brokenXrefs, unverifiedCitations,
    checklistLines, readyLabel, stampPage, place, preview,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterShip = WriterShip;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterShip;
