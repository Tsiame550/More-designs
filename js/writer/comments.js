/**
 * writer/comments.js — Threaded comments on Writer blocks via /files/:id/comments.
 * Uses node_id = block.id. Not live cursors or track changes.
 */
const WriterComments = (/** Initialize the comments module in its private scope. */ () => {
  'use strict';

  /** Resolve the API base URL used by this module’s requests. */
  function apiBase() {
    if (typeof location !== 'undefined' && (location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      return location.origin;
    }
    return (typeof location !== 'undefined' ? location.origin : '') || '';
  }

  /** Compute token. */
  function token() {
    try { return localStorage.getItem('more_api_token') || ''; } catch (_) { return ''; }
  }

  /** Compute req. Returns data. Performs a network request. */
  async function req(method, path, body) {
    const headers = { Authorization: 'Bearer ' + token() };
    const opts = { method: method, headers: headers };
    if (body != null) {
      headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    const r = await fetch(apiBase() + path, opts);
    const data = await r.json().catch(/** Handle a rejected req operation. */ function () { return {}; });
    if (!r.ok) {
      const err = new Error(data.error || data.message || ('HTTP ' + r.status));
      err.status = r.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  /** Compute list. Returns the result of req.then. */
  function list(fileId, opts) {
    opts = opts || {};
    let q = '';
    if (opts.resolved === true) q = '?resolved=true';
    else if (opts.resolved === false) q = '?resolved=false';
    return req('GET', '/files/' + encodeURIComponent(fileId) + '/comments' + q).then(/** Select d.comments or build a result tuple. */ function (d) {
      return d.comments || [];
    });
  }

  /** Create file id and payload. Returns the result of req.then. */
  function create(fileId, payload) {
    return req('POST', '/files/' + encodeURIComponent(fileId) + '/comments', payload || {}).then(/** Select d.comment. */ function (d) {
      return d.comment;
    });
  }

  /** Compute reply. Returns the result of create. */
  function reply(fileId, parentId, content) {
    return create(fileId, { content: content, parent_id: parentId });
  }

  /** Resolve file id and comment id. Returns the result of req. */
  function resolve(fileId, commentId) {
    return req('POST', '/files/' + encodeURIComponent(fileId) + '/comments/' + encodeURIComponent(commentId) + '/resolve');
  }

  /** Compute unresolve. Returns the result of req. */
  function unresolve(fileId, commentId) {
    return req('POST', '/files/' + encodeURIComponent(fileId) + '/comments/' + encodeURIComponent(commentId) + '/unresolve');
  }

  /** Remove file id and comment id. Returns the result of req. */
  function remove(fileId, commentId) {
    return req('DELETE', '/files/' + encodeURIComponent(fileId) + '/comments/' + encodeURIComponent(commentId));
  }

  /** Compute author name. */
  function authorName(comment) {
    const a = comment && comment.author;
    if (!a) return 'Someone';
    return a.name || a.email || 'Someone';
  }

  /** Format when. Returns the result of String. */
  function formatWhen(iso) {
    if (!iso) return '';
    try {
      const d = new Date(String(iso).replace(' ', 'T') + (String(iso).indexOf('Z') >= 0 ? '' : 'Z'));
      if (isNaN(d.getTime())) return String(iso);
      return d.toLocaleString();
    } catch (_) {
      return String(iso);
    }
  }

  /** Block label. */
  function blockLabel(doc, blockId) {
    if (!doc || !blockId) return 'Block';
    const b = (doc.content || []).find(/** Reuse x and match x.id to block id. */ function (x) { return x && x.id === blockId; });
    if (!b) return 'Missing block';
    if (b.type === 'heading') return (b.text || 'Heading').slice(0, 48);
    if (b.type === 'paragraph' || b.type === 'listItem') return (b.text || 'Paragraph').slice(0, 48);
    if (b.type === 'table') return b.caption || 'Table';
    if (b.type === 'figure') return b.alt || 'Image';
    if (b.type === 'chart') return b.title || 'Chart';
    if (b.type === 'barcode') return 'Barcode ' + (b.value || '');
    if (b.type === 'qr') return 'QR ' + (b.value || '');
    if (b.type === 'stamp') return 'Stamp';
    if (b.type === 'signature') return 'Signature';
    if (b.type === 'field') return b.label || 'Field';
    return b.type || 'Block';
  }

  /** Map node_id → array of top-level threads (with replies). */
  function groupByBlock(comments) {
    const map = {};
    (comments || []).forEach(/** Update map from the current entry. */ function (c) {
      if (!c || !c.node_id) return;
      if (!map[c.node_id]) map[c.node_id] = [];
      map[c.node_id].push(c);
    });
    return map;
  }

  /** Open count. Returns length from filter. */
  function openCount(comments) {
    return (comments || []).filter(/** Reuse c and exclude c.resolved. */ function (c) { return c && !c.resolved; }).length;
  }

  /** Compute thread preview. Returns the result of stripRangeMeta.slice. */
  function threadPreview(thread) {
    if (!thread) return '';
    return stripRangeMeta(String(thread.content || '')).slice(0, 100);
  }

  /** Store text range in pin_x/pin_y (existing REAL columns). */
  function rangeOf(comment) {
    if (!comment) return null;
    const from = comment.pin_x != null ? Number(comment.pin_x) : NaN;
    const to = comment.pin_y != null ? Number(comment.pin_y) : NaN;
    if (!isFinite(from) || !isFinite(to) || to <= from) return null;
    return { from: from, to: to };
  }

  /** Run with range. Returns payload. */
  function withRange(payload, from, to) {
    payload = payload || {};
    if (from != null && to != null && Number(to) > Number(from)) {
      payload.pin_x = Number(from);
      payload.pin_y = Number(to);
    }
    return payload;
  }

  /** Compute strip range meta. Returns the transformed text. */
  function stripRangeMeta(text) {
    return String(text || '').replace(/^<!--range:\d+:\d+-->\s*/i, '');
  }

  /** Format body html. Returns the transformed text. */
  function formatBodyHtml(text) {
    const raw = stripRangeMeta(text);
    const esc = raw
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return esc.replace(/@([A-Za-z0-9_.-]{2,32})/g, '<span class="cmt-mention">@$1</span>');
  }

  /** Compute mention names. Returns out. */
  function mentionNames(text) {
    const out = [];
    const re = /@([A-Za-z0-9_.-]{2,32})/g;
    let m;
    const src = stripRangeMeta(text);
    while ((m = re.exec(src)) !== null) out.push(m[1]);
    return out;
  }

  /**
   * Paint comment badges on rendered blocks. Safe to call after each render.
   */
  function decorate(root, byBlock, opts) {
    opts = opts || {};
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('.w-cmt-mark'), /** Complete Array.prototype.forEach.call; run n.remove. */ function (n) { n.remove(); });
    Object.keys(byBlock || {}).forEach(/** Update btn.type, btn.className, btn.title from Object.keys. */ function (blockId) {
      const threads = byBlock[blockId] || [];
      const open = threads.filter(/** Exclude t.resolved. */ function (t) { return !t.resolved; }).length;
      const total = threads.length;
      if (!total) return;
      const el = root.querySelector('[data-block="' + blockId + '"]');
      if (!el) return;
      if (!el.classList.contains('w-cmt-host')) el.classList.add('w-cmt-host');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'w-cmt-mark' + (open ? '' : ' is-resolved');
      btn.setAttribute('data-cmt-block', blockId);
      btn.title = open ? (open + ' open comment' + (open === 1 ? '' : 's')) : (total + ' resolved');
      btn.textContent = String(open || total);
      btn.addEventListener('click', /** Handle click for btn; run e.preventDefault and e.stopPropagation. */ function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (opts.onOpen) opts.onOpen(blockId, threads);
      });
      el.appendChild(btn);
    });
  }

  /** Synthetic marks for ranged comments (editor injects like proof hits). */
  function marksForBlock(threads, blockId) {
    const out = [];
    (threads || []).forEach(/** Apply rangeOf to this entry. */ function (t) {
      if (!t || t.node_id !== blockId || t.resolved) return;
      const r = rangeOf(t);
      if (!r) return;
      out.push({ type: 'cmtRange', from: r.from, to: r.to, commentId: t.id });
    });
    return out;
  }

  /** Flatten threads into the shape HTML / DOCX exporters consume. */
  function forExport(comments) {
    return (comments || []).filter(/** Reuse c and select c.node id. */ function (c) { return c && c.node_id; }).map(/** Build a result with id, node_id, parent_id, content, resolved, created_at. */ function (c) {
      return {
        id: String(c.id || ''),
        node_id: String(c.node_id),
        parent_id: c.parent_id || '',
        content: stripRangeMeta(c.content),
        resolved: !!c.resolved,
        created_at: c.created_at || '',
        author: c.author || null,
        pin_x: c.pin_x,
        pin_y: c.pin_y,
      };
    });
  }

  return {
    list: list,
    create: create,
    reply: reply,
    resolve: resolve,
    unresolve: unresolve,
    remove: remove,
    authorName: authorName,
    formatWhen: formatWhen,
    blockLabel: blockLabel,
    groupByBlock: groupByBlock,
    openCount: openCount,
    threadPreview: threadPreview,
    decorate: decorate,
    rangeOf: rangeOf,
    withRange: withRange,
    formatBodyHtml: formatBodyHtml,
    mentionNames: mentionNames,
    stripRangeMeta: stripRangeMeta,
    marksForBlock: marksForBlock,
    forExport: forExport,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterComments = WriterComments;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterComments;
