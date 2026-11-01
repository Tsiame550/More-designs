/* megstudio-publish.js — Phase 9: publishing, reader edition, issue archive */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normalizePublishDoc(doc) {
    if (!doc) return doc;
    if (!doc.publish) doc.publish = {};
    if (doc.publish.publishedAt == null) doc.publish.publishedAt = '';
    if (doc.publish.readerUrl == null) doc.publish.readerUrl = '';
    if (doc.publish.heroImage == null) doc.publish.heroImage = '';
    if (doc.publish.seoDescription == null) {
      doc.publish.seoDescription = (doc.issue && doc.issue.coverLine) || '';
    }
    return doc;
  }

  function findCoverHero(doc) {
    const cover = (doc.pages || [])[0];
    if (!cover) return '';
    const img = (cover.blocks || []).find(function (b) { return b.type === 'image' && b.src; });
    return img ? img.src : '';
  }

  function prepareForPublish(doc) {
    normalizePublishDoc(doc);
    if (!doc.publish.heroImage) doc.publish.heroImage = findCoverHero(doc);
    if (!doc.publish.seoDescription && doc.issue) {
      doc.publish.seoDescription = doc.issue.coverLine || '';
    }
    doc.publish.publishedAt = new Date().toISOString();
    return doc;
  }

  function issueArchiveKey(doc) {
    if (!doc) return 'Uncategorized';
    const pub = doc.mastheadText || (doc.issue && doc.issue.publication) || '';
    const vol = doc.issue && doc.issue.volume ? 'Vol ' + doc.issue.volume : '';
    const num = doc.issue && doc.issue.number ? 'No ' + doc.issue.number : '';
    const parts = [pub, vol, num].filter(Boolean);
    return parts.length ? parts.join(' · ') : 'Uncategorized';
  }

  function issueArchiveLabel(doc, fileName) {
    const key = issueArchiveKey(doc);
    if (key !== 'Uncategorized') return key;
    return fileName || 'Untitled';
  }

  function groupFilesForArchive(items) {
    const groups = {};
    (items || []).forEach(function (item) {
      const key = item.archiveKey || 'Uncategorized';
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });
    Object.keys(groups).forEach(function (k) {
      groups[k].sort(function (a, b) {
        const ta = a.updated_at || a.created_at || '';
        const tb = b.updated_at || b.created_at || '';
        return tb.localeCompare(ta);
      });
    });
    return groups;
  }

  function publishChecklist(doc) {
    const issues = [];
    normalizePublishDoc(doc);
    if (!doc.pages || !doc.pages.length) {
      issues.push({ level: 'error', msg: 'No pages to publish.' });
    }
    if (!(doc.issue && doc.issue.date)) {
      issues.push({ level: 'warn', msg: 'Issue date not set — add it in Issue properties.' });
    }
    if (!(doc.mastheadText || (doc.issue && doc.issue.publication))) {
      issues.push({ level: 'warn', msg: 'Publication name missing for reader header.' });
    }
    const unapproved = (doc.pages || []).filter(function (p) {
      return p.approvalStatus && p.approvalStatus !== 'approved';
    }).length;
    if (unapproved) {
      issues.push({ level: 'info', msg: unapproved + ' page(s) not marked approved.' });
    }
    if (global.MegstudioPrintshop) {
      const dpi = MegstudioPrintshop.checkImageResolution(doc);
      const bad = dpi.filter(function (i) { return i.level === 'error' || i.level === 'warn'; });
      if (bad.length) issues.push({ level: 'warn', msg: bad.length + ' image resolution warning(s).' });
    }
    return issues;
  }

  function openPublishModal(doc, ctx) {
    // MegStudio publish is directed to Readly via the publish desk — never Design Library.
    if (global.MegstudioPublishDesk && typeof MegstudioPublishDesk.openPublishDesk === 'function') {
      MegstudioPublishDesk.openPublishDesk(ctx || { doc: doc });
      return publishChecklist(doc);
    }
    const checklist = publishChecklist(doc);
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';
    const rows = checklist.length
      ? checklist.map(function (it) {
        return '<div class="meg-preflight-row meg-pf-' + it.level + '"><span class="meg-pf-level">' + it.level + '</span>' + esc(it.msg) + '</div>';
      }).join('')
      : '<div class="meg-preflight-ok">Ready to publish to Readly.</div>';
    overlay.innerHTML =
      '<div class="meg-mag-modal meg-preflight-modal"><div class="meg-mag-head"><strong>Publish to Readly</strong>' +
      '<button type="button" class="meg-mag-close">×</button></div>' +
      '<p class="meg-onboard-lead">Ships a hosted edition to Readly with SEO metadata, TOC, and stable reader URLs.</p>' +
      '<div class="meg-preflight-body">' + rows + '</div>' +
      '<div class="meg-mag-actions">' +
      '<button type="button" class="tb-btn meg-mag-close-btn">Cancel</button>' +
      '<button type="button" class="tb-btn primary meg-publish-go">Publish to Readly</button></div></div>';
    global.document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    overlay.querySelectorAll('.meg-mag-close, .meg-mag-close-btn').forEach(function (b) { b.addEventListener('click', close); });
    overlay.querySelector('.meg-publish-go').addEventListener('click', function () {
      prepareForPublish(doc);
      if (ctx && ctx.commit) ctx.commit();
      if (ctx && ctx.publishReader) ctx.publishReader();
      close();
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    return checklist;
  }

  function readerUrlFromShare(shareUrl) {
    if (!shareUrl) return '';
    try {
      const u = new URL(shareUrl);
      const token = u.searchParams.get('token') || u.pathname.split('/').pop();
      if (!token) return shareUrl;
      const base = u.origin;
      return base + '/readly/read?token=' + encodeURIComponent(token);
    } catch (_) {
      return shareUrl.replace(/shared\.html/, 'readly/read');
    }
  }

  function publishTools() {
    return [
      {
        id: 'publish-checklist',
        label: 'Publish checklist',
        category: 'Publish',
        desc: 'Review issue metadata before going live.',
        run: async function (ctx) {
          const issues = openPublishModal(ctx.doc, ctx);
          const bad = issues.filter(function (i) { return i.level === 'error'; });
          ctx.toast(bad.length ? 'Fix errors before publishing' : 'Review publish checklist');
        },
      },
      {
        id: 'publish-reader',
        label: 'Publish to Readly',
        category: 'Publish',
        desc: 'Ship this edition to Readly (hosted reader + hub).',
        run: async function (ctx) {
          if (global.MegstudioPublishDesk) {
            MegstudioPublishDesk.openPublishDesk(ctx);
            return;
          }
          openPublishModal(ctx.doc, Object.assign({}, ctx, {
            publishReader: function () {
              if (ctx.createReaderShare) ctx.createReaderShare();
              else ctx.toast('Save the magazine first, then publish.');
            },
          }));
        },
      },
      {
        id: 'publish-package',
        label: 'Publish package',
        category: 'Publish',
        desc: 'Export web + EPUB + social crops in one flow.',
        run: async function (ctx) {
          prepareForPublish(ctx.doc);
          ctx.commit();
          if (ctx.runPublishPackage) ctx.runPublishPackage();
          else ctx.toast('Open Export menu for PDF / EPUB / social crops.');
        },
      },
      {
        id: 'publish-seo',
        label: 'SEO description',
        category: 'Publish',
        desc: 'Set cover line / SEO description for social sharing.',
        run: async function (ctx) {
          normalizePublishDoc(ctx.doc);
          const val = await ctx.prompt('SEO / social description', ctx.doc.publish.seoDescription || (ctx.doc.issue && ctx.doc.issue.coverLine) || '');
          if (val == null) return;
          ctx.doc.publish.seoDescription = val.trim();
          if (ctx.doc.issue) ctx.doc.issue.coverLine = val.trim();
          ctx.commit();
          ctx.toast('SEO description updated');
        },
      },
    ];
  }

  if (global.MegstudioData) {
    const orig = MegstudioData.normalizeDocument;
    MegstudioData.normalizeDocument = function (doc) {
      orig(doc);
      normalizePublishDoc(doc);
      return doc;
    };
  }

  global.MegstudioPublish = {
    normalizePublishDoc: normalizePublishDoc,
    prepareForPublish: prepareForPublish,
    issueArchiveKey: issueArchiveKey,
    issueArchiveLabel: issueArchiveLabel,
    groupFilesForArchive: groupFilesForArchive,
    publishChecklist: publishChecklist,
    openPublishModal: openPublishModal,
    readerUrlFromShare: readerUrlFromShare,
    findCoverHero: findCoverHero,
    publishTools: publishTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
