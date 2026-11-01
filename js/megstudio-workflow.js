/* megstudio-workflow.js — Comments, approvals, collab conflicts, snapshot compare */
(function (global) {
  'use strict';

  const APPROVAL_STATUSES = ['draft', 'proof', 'approved'];
  const APPROVAL_LABELS = { draft: 'Draft', proof: 'In proof', approved: 'Approved' };
  const APPROVAL_COLORS = { draft: '#9CA3AF', proof: '#D97706', approved: '#059669' };

  let pendingRemoteDoc = null;
  let commentPlaceMode = false;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normalizeWorkflowDoc(doc) {
    if (!doc) return doc;
    if (!Array.isArray(doc.comments)) doc.comments = [];
    doc.comments.forEach(function (c, i) {
      if (!c.id) c.id = 'cmt-' + i;
      if (c.resolved == null) c.resolved = false;
      if (!c.createdAt) c.createdAt = new Date().toISOString();
    });
    (doc.pages || []).forEach(function (p) {
      if (!p.approvalStatus) p.approvalStatus = 'draft';
      if (p.editLocked == null) p.editLocked = false;
    });
    return doc;
  }

  function fingerprint(doc) {
    if (!doc) return '';
    const copy = JSON.parse(JSON.stringify(doc));
    delete copy.snapshots;
    let h = 0;
    const s = JSON.stringify(copy);
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return String(h);
  }

  function shouldDeferRemote(localDoc, remoteDoc, isDirty) {
    if (!isDirty || !localDoc || !remoteDoc) return false;
    return fingerprint(localDoc) !== fingerprint(remoteDoc);
  }

  function queueRemoteDoc(remoteDoc) {
    pendingRemoteDoc = remoteDoc;
    showCollabBanner();
  }

  function peekRemoteDoc() {
    return pendingRemoteDoc;
  }

  function clearRemoteDoc() {
    pendingRemoteDoc = null;
    hideCollabBanner();
  }

  function showCollabBanner() {
    let bar = global.document.getElementById('meg-collab-banner');
    if (!bar) {
      bar = global.document.createElement('div');
      bar.id = 'meg-collab-banner';
      bar.className = 'meg-collab-banner';
      bar.innerHTML =
        '<span class="meg-collab-banner-text">A collaborator updated this issue.</span>' +
        '<button type="button" class="tb-btn" data-collab-review>Review</button>' +
        '<button type="button" class="tb-btn primary" data-collab-accept>Accept changes</button>' +
        '<button type="button" class="tb-btn" data-collab-dismiss>Keep mine</button>';
      global.document.body.appendChild(bar);
      bar.querySelector('[data-collab-review]').addEventListener('click', function () {
        if (bar._handlers && bar._handlers.review) bar._handlers.review();
      });
      bar.querySelector('[data-collab-accept]').addEventListener('click', function () {
        if (bar._handlers && bar._handlers.accept) bar._handlers.accept();
      });
      bar.querySelector('[data-collab-dismiss]').addEventListener('click', function () {
        if (bar._handlers && bar._handlers.dismiss) bar._handlers.dismiss();
      });
    }
    bar.classList.add('visible');
  }

  function hideCollabBanner() {
    const bar = global.document.getElementById('meg-collab-banner');
    if (bar) bar.classList.remove('visible');
  }

  function bindCollabBanner(handlers) {
    const bar = global.document.getElementById('meg-collab-banner');
    if (bar) bar._handlers = handlers;
  }

  function openCollabReviewModal(localDoc, remoteDoc, onAccept, onKeep) {
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    const diff = compareDocuments(localDoc, remoteDoc);
    const rows = diff.length
      ? diff.map(function (d) {
        return '<div class="meg-preflight-row meg-pf-warn"><span class="meg-pf-level">Δ</span>' + esc(d) + '</div>';
      }).join('')
      : '<div class="meg-preflight-ok">Documents look structurally similar — review before accepting.</div>';
    overlay.innerHTML =
      '<div class="meg-mag-modal meg-preflight-modal"><div class="meg-mag-head"><strong>Collaborator changes</strong>' +
      '<button type="button" class="meg-mag-close">×</button></div>' +
      '<div class="meg-preflight-body"><p class="meg-onboard-lead">Your unsaved edits conflict with a live update.</p>' + rows + '</div>' +
      '<div class="meg-mag-actions">' +
      '<button type="button" class="tb-btn" data-keep>Keep my version</button>' +
      '<button type="button" class="tb-btn primary" data-accept>Accept collaborator\'s version</button>' +
      '</div></div>';
    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    overlay.querySelector('.meg-mag-close').addEventListener('click', close);
    overlay.querySelector('[data-keep]').addEventListener('click', function () {
      if (onKeep) onKeep();
      close();
    });
    overlay.querySelector('[data-accept]').addEventListener('click', function () {
      if (onAccept) onAccept();
      close();
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
  }

  function compareDocuments(a, b) {
    const out = [];
    const pagesA = a && a.pages ? a.pages.length : 0;
    const pagesB = b && b.pages ? b.pages.length : 0;
    if (pagesA !== pagesB) out.push('Page count: ' + pagesA + ' → ' + pagesB);
    const blocksA = countBlocks(a);
    const blocksB = countBlocks(b);
    if (blocksA !== blocksB) out.push('Block count: ' + blocksA + ' → ' + blocksB);
    const wordsA = countWords(a);
    const wordsB = countWords(b);
    if (wordsA !== wordsB) out.push('Word count: ' + wordsA + ' → ' + wordsB);
    const max = Math.max(pagesA, pagesB);
    for (let i = 0; i < max; i++) {
      const pa = a.pages[i];
      const pb = b.pages[i];
      if (!pa && pb) out.push('Page ' + (i + 1) + ' added: ' + (pb.name || 'Untitled'));
      else if (pa && !pb) out.push('Page ' + (i + 1) + ' removed: ' + (pa.name || 'Untitled'));
      else if (pa && pb) {
        const ba = (pa.blocks || []).length;
        const bb = (pb.blocks || []).length;
        if (pa.name !== pb.name) out.push('Page ' + (i + 1) + ' renamed: ' + pa.name + ' → ' + pb.name);
        if (ba !== bb) out.push('Page ' + (i + 1) + ' blocks: ' + ba + ' → ' + bb);
        if ((pa.approvalStatus || 'draft') !== (pb.approvalStatus || 'draft')) {
          out.push('Page ' + (i + 1) + ' status: ' + (pa.approvalStatus || 'draft') + ' → ' + (pb.approvalStatus || 'draft'));
        }
      }
    }
    return out.slice(0, 12);
  }

  function countBlocks(doc) {
    let n = 0;
    (doc && doc.pages || []).forEach(function (p) { n += (p.blocks || []).length; });
    return n;
  }

  function countWords(doc) {
    let n = 0;
    (doc && doc.pages || []).forEach(function (p) {
      (p.blocks || []).forEach(function (b) {
        if (b.text) n += String(b.text).trim().split(/\s+/).filter(Boolean).length;
      });
    });
    return n;
  }

  function pageComments(doc, pageId) {
    return (doc.comments || []).filter(function (c) { return c.pageId === pageId && !c.parentId; });
  }

  function commentReplies(doc, parentId) {
    return (doc.comments || []).filter(function (c) { return c.parentId === parentId; });
  }

  function addComment(doc, pageId, x, y, text, opts) {
    opts = opts || {};
    if (!doc.comments) doc.comments = [];
    const c = {
      id: global.MegstudioData ? MegstudioData.uid('cmt') : ('cmt-' + Date.now()),
      pageId: pageId,
      blockId: opts.blockId || null,
      x: Math.round(x),
      y: Math.round(y),
      text: String(text || '').trim(),
      author: opts.author || 'Editor',
      createdAt: new Date().toISOString(),
      parentId: null,
      resolved: false,
    };
    doc.comments.push(c);
    return c;
  }

  function addReply(doc, parentId, text, author) {
    const parent = (doc.comments || []).find(function (c) { return c.id === parentId; });
    if (!parent) return null;
    const reply = {
      id: global.MegstudioData ? MegstudioData.uid('cmt') : ('cmt-' + Date.now()),
      pageId: parent.pageId,
      blockId: parent.blockId || null,
      x: parent.x,
      y: parent.y,
      text: String(text || '').trim(),
      author: author || 'Editor',
      createdAt: new Date().toISOString(),
      parentId: parentId,
      resolved: false,
    };
    doc.comments.push(reply);
    return reply;
  }

  function resolveCommentThread(doc, commentId, resolved) {
    (doc.comments || []).forEach(function (c) {
      if (c.id === commentId || c.parentId === commentId) c.resolved = !!resolved;
    });
  }

  function renderCommentPins(page, doc, opts) {
    if (!opts || !opts.showComments || !doc || !page) return '';
    const roots = pageComments(doc, page.id).filter(function (c) { return !c.resolved || opts.showResolvedComments; });
    return roots.map(function (c, i) {
      const replies = commentReplies(doc, c.id);
      const cls = c.resolved ? ' comment-pin-resolved' : '';
      return '<div class="comment-pin' + cls + '" data-comment-id="' + esc(c.id) + '" style="left:' + c.x + 'px;top:' + c.y + 'px" title="' + esc(c.text) + '">' +
        (i + 1) + (replies.length ? '<span class="comment-reply-count">' + replies.length + '</span>' : '') +
        '</div>';
    }).join('');
  }

  function approvalBadgeHtml(page) {
    const status = page.approvalStatus || 'draft';
    const color = APPROVAL_COLORS[status] || APPROVAL_COLORS.draft;
    return '<div class="page-approval-badge" style="background:' + color + '" title="' + esc(APPROVAL_LABELS[status] || status) + '">' +
      esc(APPROVAL_LABELS[status] || status) + '</div>';
  }

  function pageLockOverlay(page) {
    if (!page || !page.editLocked) return '';
    return '<div class="page-lock-overlay" title="Page locked for editing">' +
      '<span class="page-lock-badge">' +
      '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">' +
      '<rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/>' +
      '<path d="M5.5 7V5a2.5 2.5 0 015 0v2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
      '</svg> Locked</span></div>';
  }

  function cycleApproval(page) {
    const i = APPROVAL_STATUSES.indexOf(page.approvalStatus || 'draft');
    page.approvalStatus = APPROVAL_STATUSES[(i + 1) % APPROVAL_STATUSES.length];
    return page.approvalStatus;
  }

  function setApproval(page, status) {
    if (APPROVAL_STATUSES.indexOf(status) < 0) return false;
    page.approvalStatus = status;
    return true;
  }

  function togglePageLock(page) {
    page.editLocked = !page.editLocked;
    return page.editLocked;
  }

  function openCommentThread(doc, commentId, onUpdate) {
    const root = (doc.comments || []).find(function (c) { return c.id === commentId; });
    if (!root) return;
    const replies = commentReplies(doc, commentId);
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    const replyHtml = replies.map(function (r) {
      return '<div class="meg-comment-reply"><strong>' + esc(r.author || 'Editor') + '</strong><p>' + esc(r.text) + '</p></div>';
    }).join('');
    overlay.innerHTML =
      '<div class="meg-mag-modal meg-comment-modal"><div class="meg-mag-head"><strong>Comment thread</strong>' +
      '<button type="button" class="meg-mag-close">×</button></div>' +
      '<div class="meg-comment-root"><strong>' + esc(root.author || 'Editor') + '</strong><p>' + esc(root.text) + '</p></div>' +
      '<div class="meg-comment-replies">' + (replyHtml || '<div class="meg-preflight-ok">No replies yet.</div>') + '</div>' +
      '<div class="prop"><label>Reply</label><textarea id="meg-comment-reply" rows="3"></textarea></div>' +
      '<div class="meg-mag-actions">' +
      '<button type="button" class="tb-btn" data-resolve>' + (root.resolved ? 'Reopen' : 'Resolve') + '</button>' +
      '<button type="button" class="tb-btn primary" data-send-reply>Post reply</button>' +
      '<button type="button" class="tb-btn meg-mag-close-btn">Close</button></div></div>';
    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    overlay.querySelector('.meg-mag-close').addEventListener('click', close);
    overlay.querySelector('.meg-mag-close-btn').addEventListener('click', close);
    overlay.querySelector('[data-resolve]').addEventListener('click', function () {
      resolveCommentThread(doc, commentId, !root.resolved);
      if (onUpdate) onUpdate();
      close();
    });
    overlay.querySelector('[data-send-reply]').addEventListener('click', function () {
      const ta = overlay.querySelector('#meg-comment-reply');
      const text = ta && ta.value ? ta.value.trim() : '';
      if (!text) return;
      addReply(doc, commentId, text);
      if (onUpdate) onUpdate();
      close();
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
  }

  function snapshotSummary(snap) {
    const d = snap && snap.data ? snap.data : {};
    return {
      label: snap.label || 'Snapshot',
      at: snap.at || '',
      pages: (d.pages || []).length,
      blocks: countBlocks(d),
      words: countWords(d),
    };
  }

  function compareSnapshots(snapA, snapB) {
    const a = snapshotSummary(snapA);
    const b = snapshotSummary(snapB);
    const pageDiffs = [];
    const pagesA = snapA.data.pages || [];
    const pagesB = snapB.data.pages || [];
    const max = Math.max(pagesA.length, pagesB.length);
    for (let i = 0; i < max; i++) {
      const pa = pagesA[i];
      const pb = pagesB[i];
      if (!pa && pb) pageDiffs.push({ idx: i, type: 'added', detail: pb.name || ('Page ' + (i + 1)) });
      else if (pa && !pb) pageDiffs.push({ idx: i, type: 'removed', detail: pa.name || ('Page ' + (i + 1)) });
      else if (pa && pb) {
        const ba = (pa.blocks || []).length;
        const bb = (pb.blocks || []).length;
        if (pa.name !== pb.name || ba !== bb || (pa.approvalStatus || 'draft') !== (pb.approvalStatus || 'draft')) {
          pageDiffs.push({
            idx: i,
            type: 'changed',
            detail: (pa.name || ('Page ' + (i + 1))) + ' — blocks ' + ba + '→' + bb,
          });
        }
      }
    }
    return { a: a, b: b, pageDiffs: pageDiffs, wordDelta: b.words - a.words };
  }

  async function openSnapshotCompareModal(doc, onRestore) {
    normalizeWorkflowDoc(doc);
    const snaps = doc.snapshots || [];
    if (snaps.length < 2) {
      await MoreDialog.alert('Save at least two snapshots to compare versions.');
      return;
    }
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    const opts = snaps.map(function (s, i) {
      return '<option value="' + esc(s.id) + '">' + esc(s.label) + ' (' + esc((s.at || '').slice(0, 16).replace('T', ' ')) + ')</option>';
    }).join('');
    overlay.innerHTML =
      '<div class="meg-mag-modal meg-compare-modal"><div class="meg-mag-head"><strong>Compare snapshots</strong>' +
      '<button type="button" class="meg-mag-close">×</button></div>' +
      '<div class="meg-compare-picks">' +
      '<div class="prop"><label>Version A</label><select id="cmp-a">' + opts + '</select></div>' +
      '<div class="prop"><label>Version B</label><select id="cmp-b">' + opts + '</select></div></div>' +
      '<div class="meg-compare-body" id="cmp-body"></div>' +
      '<div class="meg-mag-actions"><button type="button" class="tb-btn" id="cmp-run">Compare</button>' +
      '<button type="button" class="tb-btn meg-mag-close-btn">Close</button></div></div>';
    global.document.body.appendChild(overlay);
    const selA = overlay.querySelector('#cmp-a');
    const selB = overlay.querySelector('#cmp-b');
    if (selB && snaps.length > 1) selB.selectedIndex = 1;
    function renderCompare() {
      const snapA = snaps.find(function (s) { return s.id === selA.value; });
      const snapB = snaps.find(function (s) { return s.id === selB.value; });
      const body = overlay.querySelector('#cmp-body');
      if (!snapA || !snapB || !body) return;
      const cmp = compareSnapshots(snapA, snapB);
      const diffRows = cmp.pageDiffs.length
        ? cmp.pageDiffs.map(function (d) {
          return '<div class="meg-preflight-row meg-pf-warn"><span class="meg-pf-level">' + d.type + '</span>Page ' + (d.idx + 1) + ': ' + esc(d.detail) + '</div>';
        }).join('')
        : '<div class="meg-preflight-ok">No structural page differences detected.</div>';
      body.innerHTML =
        '<div class="meg-compare-summary">' +
        '<div><strong>A:</strong> ' + esc(cmp.a.label) + ' — ' + cmp.a.pages + ' pages, ' + cmp.a.blocks + ' blocks, ' + cmp.a.words + ' words</div>' +
        '<div><strong>B:</strong> ' + esc(cmp.b.label) + ' — ' + cmp.b.pages + ' pages, ' + cmp.b.blocks + ' blocks, ' + cmp.b.words + ' words</div>' +
        '<div><strong>Δ words:</strong> ' + (cmp.wordDelta >= 0 ? '+' : '') + cmp.wordDelta + '</div></div>' + diffRows;
    }
    function close() { overlay.remove(); }
    overlay.querySelector('.meg-mag-close').addEventListener('click', close);
    overlay.querySelector('.meg-mag-close-btn').addEventListener('click', close);
    overlay.querySelector('#cmp-run').addEventListener('click', renderCompare);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    renderCompare();
  }

  function isCommentPlaceMode() {
    return commentPlaceMode;
  }

  function setCommentPlaceMode(on) {
    commentPlaceMode = !!on;
    return commentPlaceMode;
  }

  function workflowTools() {
    return [
      {
        id: 'workflow-add-comment',
        label: 'Pin comment',
        category: 'Workflow',
        desc: 'Click the canvas to place a threaded comment pin.',
        run: async function (ctx) {
          setCommentPlaceMode(!commentPlaceMode);
          ctx.toast(commentPlaceMode ? 'Click the page to pin a comment.' : 'Comment placement off.');
          if (typeof ctx.render === 'function') ctx.render();
        },
      },
      {
        id: 'workflow-page-approval',
        label: 'Cycle page approval',
        category: 'Workflow',
        desc: 'Draft → In proof → Approved for the current page.',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const next = cycleApproval(page);
          ctx.commit();
          ctx.toast('Page status: ' + (APPROVAL_LABELS[next] || next));
        },
      },
      {
        id: 'workflow-page-lock',
        label: 'Lock / unlock page',
        category: 'Workflow',
        desc: 'Prevent edits on the current page.',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const locked = togglePageLock(page);
          ctx.commit();
          ctx.toast(locked ? 'Page locked.' : 'Page unlocked.');
        },
      },
      {
        id: 'workflow-compare-snapshots',
        label: 'Compare snapshots',
        category: 'Workflow',
        desc: 'Diff two saved issue snapshots side by side.',
        run: async function (ctx) {
          openSnapshotCompareModal(ctx.doc, function () { ctx.commit(); });
        },
      },
      {
        id: 'workflow-resolve-all',
        label: 'Resolve page comments',
        category: 'Workflow',
        desc: 'Mark all open comments on this page as resolved.',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page || !ctx.doc.comments) return;
          let n = 0;
          ctx.doc.comments.forEach(function (c) {
            if (c.pageId === page.id && !c.resolved) { c.resolved = true; n++; }
          });
          ctx.commit();
          ctx.toast(n ? ('Resolved ' + n + ' comment(s).') : 'No open comments.');
        },
      },
    ];
  }

  global.MegstudioWorkflow = {
    APPROVAL_STATUSES: APPROVAL_STATUSES,
    APPROVAL_LABELS: APPROVAL_LABELS,
    APPROVAL_COLORS: APPROVAL_COLORS,
    normalizeWorkflowDoc: normalizeWorkflowDoc,
    fingerprint: fingerprint,
    shouldDeferRemote: shouldDeferRemote,
    queueRemoteDoc: queueRemoteDoc,
    peekRemoteDoc: peekRemoteDoc,
    clearRemoteDoc: clearRemoteDoc,
    bindCollabBanner: bindCollabBanner,
    openCollabReviewModal: openCollabReviewModal,
    compareDocuments: compareDocuments,
    addComment: addComment,
    addReply: addReply,
    resolveCommentThread: resolveCommentThread,
    renderCommentPins: renderCommentPins,
    approvalBadgeHtml: approvalBadgeHtml,
    pageLockOverlay: pageLockOverlay,
    cycleApproval: cycleApproval,
    setApproval: setApproval,
    togglePageLock: togglePageLock,
    openCommentThread: openCommentThread,
    compareSnapshots: compareSnapshots,
    openSnapshotCompareModal: openSnapshotCompareModal,
    isCommentPlaceMode: isCommentPlaceMode,
    setCommentPlaceMode: setCommentPlaceMode,
    workflowTools: workflowTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
