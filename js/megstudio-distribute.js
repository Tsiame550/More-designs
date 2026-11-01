/* megstudio-distribute.js — Phase 10: distribution, access, RSS, newsletter, analytics */
(function (global) {
  'use strict';

  const ACCESS_MODES = [
    { id: 'public', label: 'Public' },
    { id: 'subscribers', label: 'Subscriber code' },
    { id: 'paid', label: 'Paid / access code' },
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normalizeDistributionDoc(doc) {
    if (!doc) return doc;
    if (!doc.distribution) doc.distribution = {};
    const d = doc.distribution;
    if (d.access == null) d.access = 'public';
    if (d.accessCode == null) d.accessCode = '';
    if (d.price == null) d.price = 0;
    if (d.currency == null) d.currency = 'USD';
    if (!d.stats) d.stats = { views: 0, lastViewedAt: '' };
    if (d.newsletterSubject == null) {
      d.newsletterSubject = (doc.issue && doc.issue.coverLine) || doc.mastheadText || 'New issue';
    }
    return doc;
  }

  function publicationTitle(doc, fallback) {
    return doc.mastheadText || (doc.issue && doc.issue.publication) || fallback || 'Publication';
  }

  function buildRssFeed(doc, opts) {
    opts = opts || {};
    normalizeDistributionDoc(doc);
    const base = (opts.baseUrl || '').replace(/\/$/, '');
    const readerUrl = opts.readerUrl || (opts.token && base ? base + '/reader.html?token=' + encodeURIComponent(opts.token) : '');
    const title = publicationTitle(doc, opts.fileName || 'Issue');
    const desc = (doc.publish && doc.publish.seoDescription) || (doc.issue && doc.issue.coverLine) || title;
    const pubDate = (doc.publish && doc.publish.publishedAt) || new Date().toISOString();
    const items = (doc.pages || []).map(function (p, i) {
      const headline = (p.blocks || []).find(function (b) {
        return b.type === 'headline' || b.type === 'masthead';
      });
      const itemTitle = (headline && headline.text) || p.name || ('Page ' + (i + 1));
      const link = readerUrl ? readerUrl + '#page-' + i : '';
      return (
        '<item><title>' + esc(itemTitle) + '</title>' +
        (link ? '<link>' + esc(link) + '</link><guid isPermaLink="true">' + esc(link) + '</guid>' : '') +
        '<description>' + esc(itemTitle) + '</description>' +
        '<pubDate>' + esc(pubDate) + '</pubDate></item>'
      );
    }).join('');
    return (
      '<?xml version="1.0" encoding="UTF-8"?>' +
      '<rss version="2.0"><channel>' +
      '<title>' + esc(title) + '</title>' +
      '<description>' + esc(desc) + '</description>' +
      (readerUrl ? '<link>' + esc(readerUrl) + '</link>' : '') +
      '<lastBuildDate>' + esc(pubDate) + '</lastBuildDate>' +
      items +
      '</channel></rss>'
    );
  }

  function buildNewsletterHtml(doc, readerUrl) {
    normalizeDistributionDoc(doc);
    const title = doc.distribution.newsletterSubject || publicationTitle(doc, 'New issue');
    const deck = (doc.publish && doc.publish.seoDescription) || (doc.issue && doc.issue.coverLine) || '';
    const pub = publicationTitle(doc, '');
    const date = (doc.issue && doc.issue.date) || '';
    const cta = readerUrl
      ? '<p style="margin:24px 0"><a href="' + esc(readerUrl) + '" style="display:inline-block;padding:12px 20px;background:#000000;color:#fff;text-decoration:none;border-radius:8px;font-weight:600">Read the full edition</a></p>'
      : '';
    return (
      '<!DOCTYPE html><html><body style="font-family:system-ui,sans-serif;color:#111;max-width:560px;margin:0 auto;padding:24px">' +
      '<p style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#9c9a91">' + esc(pub) + (date ? ' · ' + esc(date) : '') + '</p>' +
      '<h1 style="font-size:28px;font-weight:600;line-height:1.2;margin:8px 0 12px">' + esc(title) + '</h1>' +
      (deck ? '<p style="font-size:16px;color:#4b5563;line-height:1.5">' + esc(deck) + '</p>' : '') +
      cta +
      '<p style="font-size:12px;color:#9ca3af;margin-top:32px">Sent from Megstudio</p></body></html>'
    );
  }

  function readerUrlWithAccess(readerUrl, accessCode) {
    if (!readerUrl || !accessCode) return readerUrl;
    try {
      const u = new URL(readerUrl, global.location && global.location.origin ? global.location.origin : 'http://localhost');
      u.searchParams.set('code', accessCode);
      return u.pathname + u.search + u.hash;
    } catch (_) {
      return readerUrl + (readerUrl.indexOf('?') >= 0 ? '&' : '?') + 'code=' + encodeURIComponent(accessCode);
    }
  }

  function bumpLocalView(doc) {
    normalizeDistributionDoc(doc);
    doc.distribution.stats.views = (doc.distribution.stats.views || 0) + 1;
    doc.distribution.stats.lastViewedAt = new Date().toISOString();
    return doc.distribution.stats;
  }

  function downloadText(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain' });
    const a = global.document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  function distributeTools() {
    return [
      {
        id: 'dist-access',
        label: 'Reader access tier',
        category: 'Distribute',
        desc: 'Cycle public → subscriber code → paid access for reader links.',
        run: async function (ctx) {
          normalizeDistributionDoc(ctx.doc);
          const order = ACCESS_MODES.map(function (m) { return m.id; });
          const i = order.indexOf(ctx.doc.distribution.access);
          ctx.doc.distribution.access = order[(i + 1) % order.length];
          if (ctx.doc.distribution.access !== 'public' && !ctx.doc.distribution.accessCode) {
            ctx.doc.distribution.accessCode = Math.random().toString(36).slice(2, 8).toUpperCase();
          }
          ctx.commit();
          const mode = ACCESS_MODES.find(function (m) { return m.id === ctx.doc.distribution.access; });
          ctx.toast('Access: ' + (mode ? mode.label : ctx.doc.distribution.access));
        },
      },
      {
        id: 'dist-access-code',
        label: 'Set access code',
        category: 'Distribute',
        desc: 'Password or subscriber code required to open the reader edition.',
        run: async function (ctx) {
          normalizeDistributionDoc(ctx.doc);
          const val = await ctx.prompt('Reader access code (leave blank for none)', ctx.doc.distribution.accessCode || '');
          if (val == null) return;
          ctx.doc.distribution.accessCode = val.trim();
          if (ctx.doc.distribution.accessCode && ctx.doc.distribution.access === 'public') {
            ctx.doc.distribution.access = 'subscribers';
          }
          ctx.commit();
          ctx.toast(ctx.doc.distribution.accessCode ? 'Access code set' : 'Access code cleared');
        },
      },
      {
        id: 'dist-rss',
        label: 'Export RSS feed',
        category: 'Distribute',
        desc: 'Download RSS XML for this issue (also served at /shared/:token/feed when published).',
        run: async function (ctx) {
          const readerUrl = (ctx.doc.publish && ctx.doc.publish.readerUrl) || '';
          const xml = buildRssFeed(ctx.doc, { readerUrl: readerUrl, fileName: ctx.fileName });
          const slug = (ctx.fileName || 'issue').replace(/[^\w\-]+/g, '-').toLowerCase();
          downloadText(slug + '-feed.xml', xml, 'application/rss+xml');
          ctx.toast('RSS feed downloaded');
        },
      },
      {
        id: 'dist-newsletter',
        label: 'Newsletter HTML',
        category: 'Distribute',
        desc: 'Download email-ready HTML with a read-now button.',
        run: async function (ctx) {
          normalizeDistributionDoc(ctx.doc);
          const subj = await ctx.prompt('Email subject line', ctx.doc.distribution.newsletterSubject || '');
          if (subj == null) return;
          ctx.doc.distribution.newsletterSubject = subj.trim();
          const readerUrl = (ctx.doc.publish && ctx.doc.publish.readerUrl) || '';
          const html = buildNewsletterHtml(ctx.doc, readerUrl);
          const slug = (ctx.fileName || 'newsletter').replace(/[^\w\-]+/g, '-').toLowerCase();
          downloadText(slug + '-newsletter.html', html, 'text/html');
          ctx.commit();
          ctx.toast('Newsletter HTML downloaded');
        },
      },
      {
        id: 'dist-analytics',
        label: 'Edition analytics',
        category: 'Distribute',
        desc: 'View hosted edition view counts from the server.',
        run: async function (ctx) {
          if (global.MegstudioPlatform && ctx.fileId) {
            MegstudioPlatform.fetchAnalytics(ctx).then(function (data) {
              if (MegstudioPlatform.showAnalyticsModal) {
                MegstudioPlatform.showAnalyticsModal(ctx, data);
              } else {
                ctx.toast((data.total_views || 0) + ' total hosted views');
              }
            }).catch(function () {
              normalizeDistributionDoc(ctx.doc);
              const s = ctx.doc.distribution.stats;
              const msg = (s.views || 0) + ' reader views' +
                (s.lastViewedAt ? ' · last ' + new Date(s.lastViewedAt).toLocaleString() : '');
              ctx.toast(msg);
            });
            return;
          }
          normalizeDistributionDoc(ctx.doc);
          const s = ctx.doc.distribution.stats;
          const msg = (s.views || 0) + ' reader views' +
            (s.lastViewedAt ? ' · last ' + new Date(s.lastViewedAt).toLocaleString() : '');
          ctx.toast(msg);
        },
      },
      {
        id: 'dist-copy-protected',
        label: 'Copy protected reader link',
        category: 'Distribute',
        desc: 'Copy reader URL including access code query param.',
        run: async function (ctx) {
          normalizeDistributionDoc(ctx.doc);
          const readerUrl = (ctx.doc.publish && ctx.doc.publish.readerUrl) || '';
          if (!readerUrl) { ctx.toast('Publish web edition first.'); return; }
          const url = readerUrlWithAccess(readerUrl, ctx.doc.distribution.accessCode);
          if (global.navigator && global.navigator.clipboard) {
            global.navigator.clipboard.writeText(url);
            ctx.toast('Protected reader link copied');
          } else if (ctx.copyPrompt) {
            await ctx.copyPrompt('Protected reader link', url);
          } else {
            await ctx.prompt('Protected reader link', url, { kind: 'copy' });
          }
        },
      },
    ];
  }

  if (global.MegstudioData) {
    const orig = MegstudioData.normalizeDocument;
    MegstudioData.normalizeDocument = function (doc) {
      orig(doc);
      normalizeDistributionDoc(doc);
      return doc;
    };
  }

  global.MegstudioDistribute = {
    ACCESS_MODES: ACCESS_MODES,
    normalizeDistributionDoc: normalizeDistributionDoc,
    buildRssFeed: buildRssFeed,
    buildNewsletterHtml: buildNewsletterHtml,
    readerUrlWithAccess: readerUrlWithAccess,
    bumpLocalView: bumpLocalView,
    distributeTools: distributeTools,
  };
})(typeof window !== 'undefined' ? window : globalThis);
