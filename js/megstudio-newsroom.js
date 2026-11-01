/* megstudio-newsroom.js — Phase 3: newsroom CMS (issue → sections → articles → roles) */
(function (global) {
  'use strict';

  const ROLES = [
    { id: 'writer', label: 'Writer', canEditCopy: true, canLayout: false, canApprove: false, canLock: false },
    { id: 'editor', label: 'Editor', canEditCopy: true, canLayout: false, canApprove: false, canLock: false },
    { id: 'layout', label: 'Layout', canEditCopy: false, canLayout: true, canApprove: false, canLock: true },
    { id: 'approver', label: 'Approver', canEditCopy: false, canLayout: false, canApprove: true, canLock: true },
  ];

  const ARTICLE_STATUSES = [
    { id: 'draft', label: 'Draft' },
    { id: 'editing', label: 'Editing' },
    { id: 'copyedit', label: 'Copy desk' },
    { id: 'layout', label: 'In layout' },
    { id: 'approved', label: 'Approved' },
  ];

  const DEFAULT_SECTIONS = [
    { name: 'Cover', slug: 'cover' },
    { name: 'News', slug: 'news' },
    { name: 'Features', slug: 'features' },
    { name: 'Culture', slug: 'culture' },
    { name: 'Opinion', slug: 'opinion' },
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function uid(prefix) {
    if (global.MegstudioData && MegstudioData.uid) return MegstudioData.uid(prefix);
    return (prefix || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function roleMeta(id) {
    return ROLES.find(function (r) { return r.id === id; }) || ROLES[0];
  }

  function statusMeta(id) {
    return ARTICLE_STATUSES.find(function (s) { return s.id === id; }) || ARTICLE_STATUSES[0];
  }

  function normalizeNewsroomDoc(doc) {
    if (!doc) return doc;
    if (!doc.issue) doc.issue = {};
    if (doc.issue.deadline == null) doc.issue.deadline = '';
    if (!doc.newsroom) doc.newsroom = {};
    if (!doc.newsroom.currentRole) doc.newsroom.currentRole = 'editor';
    if (!Array.isArray(doc.newsroom.staff)) {
      doc.newsroom.staff = ROLES.map(function (r) {
        return { id: r.id, name: r.label, role: r.id };
      });
    }
    if (!Array.isArray(doc.newsroom.revisions)) doc.newsroom.revisions = [];
    if (!Array.isArray(doc.newsroom.sections)) doc.newsroom.sections = [];
    if (!Array.isArray(doc.newsroom.articles)) doc.newsroom.articles = [];

    doc.newsroom.sections.forEach(function (s, i) {
      if (!s.id) s.id = uid('sec');
      if (!s.name) s.name = 'Section ' + (i + 1);
      if (!s.slug) s.slug = String(s.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || ('sec-' + i);
      if (s.order == null) s.order = i;
    });

    doc.newsroom.articles.forEach(function (a, i) {
      if (!a.id) a.id = uid('art');
      if (!a.title) a.title = 'Untitled story';
      if (!a.status) a.status = 'draft';
      if (a.sectionId == null) a.sectionId = '';
      if (a.pageId == null) a.pageId = '';
      if (a.writerFileId == null) a.writerFileId = '';
      if (a.assignee == null) a.assignee = 'writer';
      if (a.deadline == null) a.deadline = '';
      if (a.deck == null) a.deck = '';
      if (a.body == null) a.body = '';
      if (a.updatedAt == null) a.updatedAt = new Date().toISOString();
    });

    (doc.pages || []).forEach(function (p) {
      if (p.sectionId == null) p.sectionId = '';
      if (p.articleId == null) p.articleId = '';
    });

    return doc;
  }

  function ensureDefaultSections(doc) {
    normalizeNewsroomDoc(doc);
    if (doc.newsroom.sections.length) return doc.newsroom.sections;
    DEFAULT_SECTIONS.forEach(function (def, i) {
      doc.newsroom.sections.push({
        id: uid('sec'),
        name: def.name,
        slug: def.slug,
        order: i,
      });
    });
    logRevision(doc, 'Seeded default sections');
    return doc.newsroom.sections;
  }

  function logRevision(doc, action, detail) {
    normalizeNewsroomDoc(doc);
    doc.newsroom.revisions.unshift({
      id: uid('rev'),
      at: new Date().toISOString(),
      by: doc.newsroom.currentRole || 'editor',
      role: doc.newsroom.currentRole || 'editor',
      action: action || 'Update',
      detail: detail || '',
    });
    if (doc.newsroom.revisions.length > 100) doc.newsroom.revisions.length = 100;
  }

  function setCurrentRole(doc, roleId) {
    normalizeNewsroomDoc(doc);
    const meta = roleMeta(roleId);
    doc.newsroom.currentRole = meta.id;
    logRevision(doc, 'Role switched', meta.label);
    return meta;
  }

  function currentRole(doc) {
    normalizeNewsroomDoc(doc);
    return roleMeta(doc.newsroom.currentRole);
  }

  function canEditPage(doc, page) {
    const role = currentRole(doc);
    if (page && page.editLocked && !role.canLock && !role.canApprove) return false;
    if (role.canLayout || role.canApprove) return true;
    if (role.canEditCopy) return !(page && page.editLocked);
    return false;
  }

  function addSection(doc, name) {
    normalizeNewsroomDoc(doc);
    const section = {
      id: uid('sec'),
      name: (name || 'New section').trim() || 'New section',
      slug: String(name || 'section').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section',
      order: doc.newsroom.sections.length,
    };
    doc.newsroom.sections.push(section);
    logRevision(doc, 'Added section', section.name);
    return section;
  }

  function addArticle(doc, opts) {
    opts = opts || {};
    normalizeNewsroomDoc(doc);
    ensureDefaultSections(doc);
    const sectionId = opts.sectionId || (doc.newsroom.sections[0] && doc.newsroom.sections[0].id) || '';
    const article = {
      id: uid('art'),
      title: (opts.title || 'New story').trim() || 'New story',
      deck: opts.deck || '',
      body: opts.body || '',
      sectionId: sectionId,
      pageId: opts.pageId || '',
      status: opts.status || 'draft',
      writerFileId: opts.writerFileId || '',
      assignee: opts.assignee || 'writer',
      deadline: opts.deadline || doc.issue.deadline || '',
      updatedAt: new Date().toISOString(),
    };
    doc.newsroom.articles.push(article);
    logRevision(doc, 'Added article', article.title);
    return article;
  }

  function findArticle(doc, articleId) {
    return (doc.newsroom.articles || []).find(function (a) { return a.id === articleId; }) || null;
  }

  function setArticleStatus(doc, articleId, status) {
    const a = findArticle(doc, articleId);
    if (!a) return null;
    a.status = statusMeta(status).id;
    a.updatedAt = new Date().toISOString();
    logRevision(doc, 'Article status', a.title + ' -> ' + statusMeta(a.status).label);
    return a;
  }

  function assignArticleToPage(doc, articleId, pageId) {
    const a = findArticle(doc, articleId);
    if (!a) return null;
    a.pageId = pageId || '';
    a.status = a.status === 'draft' || a.status === 'editing' ? 'layout' : a.status;
    a.updatedAt = new Date().toISOString();
    const page = (doc.pages || []).find(function (p) { return p.id === pageId; });
    if (page) {
      page.articleId = a.id;
      page.sectionId = a.sectionId || page.sectionId;
      if (!page.name || /^Page\s/i.test(page.name)) page.name = a.title;
    }
    logRevision(doc, 'Assigned to page', a.title);
    return a;
  }

  function placeArticleOnPage(doc, articleId, pageId) {
    if (!global.MegstudioData) return null;
    const a = findArticle(doc, articleId);
    const page = (doc.pages || []).find(function (p) { return p.id === pageId; });
    if (!a || !page) return null;
    assignArticleToPage(doc, articleId, pageId);
    const m = page.margin || 56;
    const w = (page.width || 816) - m * 2;
    const blocks = [];
    if (a.title) {
      blocks.push(MegstudioData.createBlock('headline', {
        x: m, y: m, width: w, height: 64,
        text: a.title, fontSize: 36, fontWeight: 700,
        zIndex: MegstudioData.nextZIndex(page),
      }));
    }
    if (a.deck) {
      blocks.push(MegstudioData.createBlock('deck', {
        x: m, y: m + 72, width: w, height: 48,
        text: a.deck, fontSize: 16, fontStyle: 'italic',
        zIndex: MegstudioData.nextZIndex(page) + 1,
      }));
    }
    blocks.push(MegstudioData.createBlock('body', {
      x: m, y: m + (a.deck ? 130 : 90), width: w, height: Math.max(200, (page.height || 1056) - m * 2 - 140),
      text: a.body || 'Paste story copy here.',
      fontSize: 12, lineHeight: 1.5,
      zIndex: MegstudioData.nextZIndex(page) + 2,
    }));
    blocks.forEach(function (b) {
      b.articleId = a.id;
      page.blocks.push(b);
    });
    a.status = 'layout';
    logRevision(doc, 'Placed article on page', a.title);
    return blocks;
  }

  function syncArticleFromPage(doc, articleId) {
    const a = findArticle(doc, articleId);
    if (!a || !a.pageId) return null;
    const page = (doc.pages || []).find(function (p) { return p.id === a.pageId; });
    if (!page) return null;
    const headline = (page.blocks || []).find(function (b) { return b.type === 'headline' || b.type === 'masthead'; });
    const deck = (page.blocks || []).find(function (b) { return b.type === 'deck' || b.type === 'subhead'; });
    const body = (page.blocks || []).find(function (b) { return b.type === 'body'; });
    if (headline && headline.text) a.title = headline.text;
    if (deck && deck.text) a.deck = deck.text;
    if (body && body.text) a.body = body.text;
    a.updatedAt = new Date().toISOString();
    logRevision(doc, 'Synced article from layout', a.title);
    return a;
  }

  function openArticleInWriter(ctx, article) {
    if (!article) return;
    const payload = {
      megFileId: ctx.fileId || '',
      articleId: article.id,
      title: article.title,
      deck: article.deck || '',
      body: article.body || '',
      sectionId: article.sectionId || '',
      at: new Date().toISOString(),
    };
    try {
      global.localStorage.setItem('more-newsroom-bridge', JSON.stringify(payload));
    } catch (_) {}
    const q = new URLSearchParams();
    q.set('fromMeg', ctx.fileId || '');
    q.set('article', article.id);
    if (article.writerFileId) q.set('file', article.writerFileId);
    q.set('title', article.title);
    const url = 'writer.html#' + q.toString();
    if (global.open) global.open(url, '_blank');
    else global.location.href = url;
    logRevision(ctx.doc, 'Opened in Writer', article.title);
  }

  function chartSrc(chart) {
    if (!chart) return '';
    if (chart.src) return String(chart.src);
    if (!chart.svg) return '';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(chart.svg);
  }

  /** Refresh bound chart frames on the placed page. Same block is updated in place. */
  function applyWriterCharts(page, article, charts) {
    if (!page || !article || !charts || !charts.length) return;
    page.blocks = page.blocks || [];
    charts.forEach(function (chart, i) {
      if (!chart || !chart.id) return;
      const src = chartSrc(chart);
      let block = page.blocks.find(function (b) {
        return b && b.articleId === article.id &&
          (b.writerChartId === chart.id || (chart.tableId && b.tableId === chart.tableId && b.type === 'image'));
      });
      if (block) {
        if (src) block.src = src;
        if (chart.title) block.text = chart.title;
        block.writerChartId = chart.id;
        block.tableId = chart.tableId || block.tableId || '';
        block.type = block.type || 'image';
        return;
      }
      if (!src || !global.MegstudioData || !global.MegstudioData.createBlock) return;
      const m = page.margin || 56;
      const w = Math.min(360, (page.width || 816) - m * 2);
      block = global.MegstudioData.createBlock('image', {
        x: m,
        y: Math.max(m, (page.height || 1056) - m - 220 - i * 12),
        width: w,
        height: 200,
        src: src,
        text: chart.title || '',
      });
      block.articleId = article.id;
      block.writerChartId = chart.id;
      block.tableId = chart.tableId || '';
      page.blocks.push(block);
    });
  }

  function pullWriterBridge(doc) {
    let raw;
    try { raw = global.localStorage.getItem('more-newsroom-bridge-return'); } catch (_) { return null; }
    if (!raw) return null;
    let data;
    try { data = JSON.parse(raw); } catch (_) { return null; }
    try { global.localStorage.removeItem('more-newsroom-bridge-return'); } catch (_) {}
    if (!data || !data.articleId) return null;
    const a = findArticle(doc, data.articleId);
    if (!a) return null;
    if (data.title) a.title = data.title;
    if (data.deck != null) a.deck = data.deck;
    if (data.body != null) a.body = data.body;
    if (data.writerFileId) a.writerFileId = data.writerFileId;
    a.status = data.status || 'copyedit';
    a.updatedAt = new Date().toISOString();
    if (a.pageId) {
      const page = (doc.pages || []).find(function (p) { return p.id === a.pageId; });
      if (page) {
        (page.blocks || []).forEach(function (b) {
          if (!b || b.articleId !== a.id) return;
          if (b.type === 'headline' || b.type === 'masthead') b.text = a.title;
          if ((b.type === 'deck' || b.type === 'subhead') && data.deck != null) b.text = a.deck;
          if (b.type === 'body' && data.body != null) b.text = a.body;
        });
        applyWriterCharts(page, a, data.charts);
      }
    }
    logRevision(doc, 'Pulled copy from Writer', a.title);
    return a;
  }

  function issueHealth(doc) {
    normalizeNewsroomDoc(doc);
    const articles = doc.newsroom.articles || [];
    const byStatus = {};
    ARTICLE_STATUSES.forEach(function (s) { byStatus[s.id] = 0; });
    articles.forEach(function (a) { byStatus[a.status] = (byStatus[a.status] || 0) + 1; });
    const overdue = articles.filter(function (a) {
      if (!a.deadline || a.status === 'approved') return false;
      const t = Date.parse(a.deadline);
      return !isNaN(t) && t < Date.now();
    });
    const unplaced = articles.filter(function (a) { return !a.pageId; });
    const locked = (doc.pages || []).filter(function (p) { return p.editLocked; }).length;
    return {
      sections: doc.newsroom.sections.length,
      articles: articles.length,
      byStatus: byStatus,
      overdue: overdue.length,
      unplaced: unplaced.length,
      lockedPages: locked,
      deadline: doc.issue.deadline || '',
      role: currentRole(doc).label,
    };
  }

  function openNewsroomDesk(doc, ctx) {
    ctx = ctx || {};
    normalizeNewsroomDoc(doc);
    ensureDefaultSections(doc);
    pullWriterBridge(doc);

    const health = issueHealth(doc);
    const overlay = global.document.createElement('div');
    overlay.className = 'meg-mag-overlay';

    const sectionOpts = doc.newsroom.sections.map(function (s) {
      return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>';
    }).join('');

    const roleOpts = ROLES.map(function (r) {
      return '<option value="' + esc(r.id) + '"' + (doc.newsroom.currentRole === r.id ? ' selected' : '') + '>' + esc(r.label) + '</option>';
    }).join('');

    const articleRows = doc.newsroom.articles.length
      ? doc.newsroom.articles.map(function (a) {
        const sec = doc.newsroom.sections.find(function (s) { return s.id === a.sectionId; });
        const st = statusMeta(a.status);
        return '<div class="meg-nr-row" data-art="' + esc(a.id) + '">' +
          '<div class="meg-nr-main"><strong>' + esc(a.title) + '</strong>' +
          '<span class="meg-nr-meta">' + esc(sec ? sec.name : 'No section') + ' · ' + esc(st.label) +
          (a.pageId ? ' · placed' : ' · unplaced') +
          (a.deadline ? ' · due ' + esc(a.deadline) : '') + '</span></div>' +
          '<div class="meg-nr-actions">' +
          '<button type="button" class="tb-btn" data-act="status" data-id="' + esc(a.id) + '">Status</button>' +
          '<button type="button" class="tb-btn" data-act="place" data-id="' + esc(a.id) + '">Place</button>' +
          '<button type="button" class="tb-btn" data-act="writer" data-id="' + esc(a.id) + '">Writer</button>' +
          '<button type="button" class="tb-btn" data-act="sync" data-id="' + esc(a.id) + '">Sync</button>' +
          '</div></div>';
      }).join('')
      : '<div class="meg-preflight-ok">No articles yet — add a story to start the issue desk.</div>';

    const revRows = (doc.newsroom.revisions || []).slice(0, 8).map(function (r) {
      return '<div class="meg-nr-rev"><span>' + esc((r.at || '').replace('T', ' ').slice(0, 16)) +
        '</span> <strong>' + esc(r.role) + '</strong> ' + esc(r.action) +
        (r.detail ? ' — ' + esc(r.detail) : '') + '</div>';
    }).join('') || '<div class="meg-nr-rev">No revisions yet.</div>';

    overlay.innerHTML =
      '<div class="meg-mag-modal meg-nr-modal">' +
      '<div class="meg-mag-head"><strong>Newsroom desk</strong>' +
      '<button type="button" class="meg-mag-close">Ã—</button></div>' +
      '<p class="meg-onboard-lead">Phase 3 — issue → sections → articles · role: ' + esc(health.role) +
      ' · ' + health.articles + ' stories · ' + health.unplaced + ' unplaced' +
      (health.overdue ? ' · ' + health.overdue + ' overdue' : '') + '</p>' +
      '<div class="meg-nr-toolbar">' +
      '<label>Role <select id="nr-role">' + roleOpts + '</select></label>' +
      '<label>Issue deadline <input id="nr-deadline" type="date" value="' + esc((doc.issue.deadline || '').slice(0, 10)) + '"/></label>' +
      '<button type="button" class="tb-btn" id="nr-add-section">Add section</button>' +
      '<button type="button" class="tb-btn primary" id="nr-add-article">Add article</button>' +
      '</div>' +
      '<div class="meg-nr-grid">' +
      '<div class="meg-nr-col"><h4>Sections</h4><ul class="meg-nr-secs">' +
      doc.newsroom.sections.map(function (s) {
        const n = doc.newsroom.articles.filter(function (a) { return a.sectionId === s.id; }).length;
        return '<li>' + esc(s.name) + ' <small>' + n + '</small></li>';
      }).join('') +
      '</ul></div>' +
      '<div class="meg-nr-col meg-nr-articles"><h4>Articles</h4>' + articleRows + '</div>' +
      '</div>' +
      '<div class="meg-nr-revisions"><h4>Revision history</h4>' + revRows + '</div>' +
      '<div class="meg-mag-actions"><button type="button" class="tb-btn meg-mag-close-btn">Close</button></div></div>';

    // Hidden select for new article section — used in prompts flow
    overlay._sectionOpts = sectionOpts;
    global.document.body.appendChild(overlay);

    function close() { overlay.remove(); }
    function refresh() {
      close();
      if (ctx.commit) ctx.commit();
      openNewsroomDesk(doc, ctx);
    }

    overlay.querySelectorAll('.meg-mag-close, .meg-mag-close-btn').forEach(function (b) {
      b.addEventListener('click', close);
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });

    const roleSel = overlay.querySelector('#nr-role');
    if (roleSel) {
      roleSel.addEventListener('change', function () {
        setCurrentRole(doc, roleSel.value);
        if (ctx.commit) ctx.commit();
        if (ctx.toast) ctx.toast('Role: ' + roleMeta(roleSel.value).label);
      });
    }
    const deadline = overlay.querySelector('#nr-deadline');
    if (deadline) {
      deadline.addEventListener('change', async function () {
        doc.issue.deadline = deadline.value;
        logRevision(doc, 'Issue deadline set', deadline.value);
        if (ctx.commit) ctx.commit();
      });
    }
    overlay.querySelector('#nr-add-section').addEventListener('click', async function () {
      const name = await MoreDialog.prompt('Section name', 'Local');
      if (name == null) return;
      addSection(doc, name);
      refresh();
    });
    overlay.querySelector('#nr-add-article').addEventListener('click', async function () {
      const title = await MoreDialog.prompt('Article headline', 'New story');
      if (title == null) return;
      const sectionId = doc.newsroom.sections[0] && doc.newsroom.sections[0].id;
      addArticle(doc, { title: title, sectionId: sectionId });
      refresh();
    });

    overlay.querySelectorAll('[data-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.getAttribute('data-id');
        const act = btn.getAttribute('data-act');
        const article = findArticle(doc, id);
        if (!article) return;
        if (act === 'status') {
          const order = ARTICLE_STATUSES.map(function (s) { return s.id; });
          const i = order.indexOf(article.status);
          setArticleStatus(doc, id, order[(i + 1) % order.length]);
          refresh();
        } else if (act === 'place') {
          const page = ctx.page ? ctx.page() : (doc.pages && doc.pages[0]);
          if (!page) {
            if (ctx.toast) ctx.toast('No page to place on');
            return;
          }
          placeArticleOnPage(doc, id, page.id);
          if (ctx.commit) ctx.commit();
          if (ctx.render) ctx.render();
          if (ctx.toast) ctx.toast('Placed: ' + article.title);
          refresh();
        } else if (act === 'writer') {
          openArticleInWriter({ doc: doc, fileId: ctx.fileId }, article);
          if (ctx.commit) ctx.commit();
        } else if (act === 'sync') {
          syncArticleFromPage(doc, id);
          refresh();
        }
      });
    });

    return health;
  }

  function newsroomTools() {
    return [
      {
        id: 'nr-desk',
        label: 'Newsroom desk',
        category: 'Editorial',
        desc: 'Phase 3 CMS: sections, articles, roles, deadlines, Writer link.',
        run: function (ctx) {
          openNewsroomDesk(ctx.doc, ctx);
        },
      },
      {
        id: 'nr-seed-sections',
        label: 'Seed issue sections',
        category: 'Editorial',
        desc: 'Add Cover / News / Features / Culture / Opinion if empty.',
        run: function (ctx) {
          ensureDefaultSections(ctx.doc);
          ctx.commit();
          ctx.toast(ctx.doc.newsroom.sections.length + ' section(s)');
        },
      },
      {
        id: 'nr-add-article',
        label: 'Add article',
        category: 'Editorial',
        desc: 'Create a newsroom article and optionally place it on this page.',
        run: async function (ctx) {
          ensureDefaultSections(ctx.doc);
          const title = await ctx.prompt('Headline', 'New story');
          if (title == null) return;
          const page = ctx.page();
          const a = addArticle(ctx.doc, {
            title: title,
            sectionId: docSectionForPage(ctx.doc, page),
            pageId: page ? page.id : '',
          });
          ctx.commit();
          ctx.toast('Article: ' + a.title);
        },
      },
      {
        id: 'nr-place-article',
        label: 'Place article on page',
        category: 'Editorial',
        desc: 'Pick an unplaced article and drop headline/deck/body on the current page.',
        run: async function (ctx) {
          const page = ctx.page();
          if (!page) return;
          const unplaced = (ctx.doc.newsroom.articles || []).filter(function (a) { return !a.pageId; });
          if (!unplaced.length) {
            ctx.toast('No unplaced articles');
            return;
          }
          const labels = unplaced.map(function (a, i) { return (i + 1) + '. ' + a.title; }).join('\n');
          const pick = await ctx.prompt('Place which article?\n' + labels, '1');
          if (pick == null) return;
          const idx = Math.max(0, (parseInt(pick, 10) || 1) - 1);
          const a = unplaced[idx];
          if (!a) return;
          placeArticleOnPage(ctx.doc, a.id, page.id);
          ctx.commit();
          ctx.render();
          ctx.toast('Placed: ' + a.title);
        },
      },
      {
        id: 'nr-role-cycle',
        label: 'Cycle newsroom role',
        category: 'Workflow',
        desc: 'Switch Writer / Editor / Layout / Approver.',
        run: function (ctx) {
          const order = ROLES.map(function (r) { return r.id; });
          const i = order.indexOf(ctx.doc.newsroom && ctx.doc.newsroom.currentRole);
          const next = setCurrentRole(ctx.doc, order[(i + 1) % order.length]);
          ctx.commit();
          ctx.toast('Role: ' + next.label);
        },
      },
      {
        id: 'nr-pull-writer',
        label: 'Pull copy from Writer',
        category: 'Editorial',
        desc: 'Import story text returned from Writer bridge.',
        run: function (ctx) {
          const a = pullWriterBridge(ctx.doc);
          ctx.commit();
          ctx.toast(a ? ('Updated: ' + a.title) : 'No Writer return payload');
        },
      },
    ];
  }

  function docSectionForPage(doc, page) {
    if (page && page.sectionId) return page.sectionId;
    return (doc.newsroom.sections && doc.newsroom.sections[0] && doc.newsroom.sections[0].id) || '';
  }

  if (global.MegstudioData && MegstudioData.normalizeDocument) {
    const orig = MegstudioData.normalizeDocument;
    MegstudioData.normalizeDocument = function (doc) {
      orig(doc);
      normalizeNewsroomDoc(doc);
      return doc;
    };
  }

  global.MegstudioNewsroom = {
    ROLES: ROLES,
    ARTICLE_STATUSES: ARTICLE_STATUSES,
    normalizeNewsroomDoc: normalizeNewsroomDoc,
    ensureDefaultSections: ensureDefaultSections,
    logRevision: logRevision,
    setCurrentRole: setCurrentRole,
    currentRole: currentRole,
    canEditPage: canEditPage,
    addSection: addSection,
    addArticle: addArticle,
    findArticle: findArticle,
    setArticleStatus: setArticleStatus,
    assignArticleToPage: assignArticleToPage,
    placeArticleOnPage: placeArticleOnPage,
    syncArticleFromPage: syncArticleFromPage,
    openArticleInWriter: openArticleInWriter,
    pullWriterBridge: pullWriterBridge,
    issueHealth: issueHealth,
    openNewsroomDesk: openNewsroomDesk,
    newsroomTools: newsroomTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
