/**
 * routes/editions-public.js — Public hosted edition routes (Phase 11)
 *
 * GET /editions/mine                    — auth: owner's published editions
 * GET /editions/:publicationSlug        — list editions in publication
 * GET /e/:publicationSlug/:editionSlug/read
 * GET /e/:publicationSlug/:editionSlug/feed
 */

const express = require('express');

const db = require('../lib/db');
const { requireAuth } = require('../middleware/auth');
const { recordEvent } = require('../lib/analytics');
const {
  formatEdition,
  findEditionBySlugs,
  readSnapshot,
  checkEditionAccess,
  loadSubscriberCodes,
  bumpEditionViews,
  baseUrl,
} = require('../lib/editions');
const {
  buildReaderDocumentHtml,
  buildRssFeed,
  readerAccessDeniedHtml,
} = require('../lib/studioExport');

const router = express.Router();

// ── GET /editions/catalog — public publication index ─────────────────────────

router.get('/catalog', /** Handle GET /catalog requests. Accesses database state and writes the HTTP response. */ async (_req, res) => {
  const rows = await db.all(
    `SELECT publication_slug,
            COUNT(*)::int AS edition_count,
            MAX(published_at) AS latest_published_at,
            COALESCE(SUM(view_count), 0)::int AS total_views
     FROM publication_editions
     WHERE status = 'published'
     GROUP BY publication_slug
     ORDER BY MAX(published_at) DESC
     LIMIT 200`
  );
  res.json({
    publications: rows.map(/** Build a result with publication_slug, title, edition_count, latest_published_at, total_views, hub_url. */ function (r) {
      const slug = r.publication_slug;
      const title = String(slug || '')
        .split('-').filter(Boolean)
        .map(/** Combine w.char at.to upper case and w.slice. */ function (w) { return w.charAt(0).toUpperCase() + w.slice(1); })
        .join(' ');
      return {
        publication_slug: slug,
        title: title,
        edition_count: r.edition_count || 0,
        latest_published_at: r.latest_published_at,
        total_views: r.total_views || 0,
        hub_url: '/readly/p/' + encodeURIComponent(slug),
      };
    }),
  });
});

// ── GET /editions/mine ────────────────────────────────────────────────────────

router.get('/mine', requireAuth, /** Handle GET /mine requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const rows = await db.all(
    `SELECT e.* FROM publication_editions e
     WHERE e.owner_id = ? AND e.status = 'published'
     ORDER BY e.published_at DESC LIMIT 100`,
    [req.user.id]
  );
  res.json({ editions: rows.map(formatEdition) });
});

// ── GET /editions/:publicationSlug ────────────────────────────────────────────

router.get('/:publicationSlug', /** Handle GET /:publicationSlug requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const pub = req.params.publicationSlug;
  if (pub === 'mine') return res.status(404).json({ error: 'Not found' });

  const rows = await db.all(
    `SELECT id, publication_slug, edition_slug, title, archive_key, published_at, hosted_url, reader_url, view_count
     FROM publication_editions
     WHERE publication_slug = ? AND status = 'published'
     ORDER BY published_at DESC`,
    [pub]
  );
  res.json({
    publication_slug: pub,
    editions: rows.map(formatEdition),
  });
});

const {
  verifyStripeSessionAndGrant,
  GRANT_COOKIE,
} = require('../lib/entitlements');

router.post('/access/confirm', /** Handle POST /access/confirm requests. Writes the HTTP response. */ async (req, res) => {
  const sessionId = (req.body && req.body.session_id) || req.query.session_id;
  if (!sessionId) return res.status(400).json({ error: 'session_id required' });
  try {
    const grant = await verifyStripeSessionAndGrant(String(sessionId));
    res.cookie(GRANT_COOKIE, grant.grant_token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 365 * 24 * 60 * 60 * 1000,
      secure: process.env.NODE_ENV === 'production',
    });
    res.json({
      ok: true,
      edition_id: grant.edition_id,
      grant_token: grant.grant_token,
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not confirm payment' });
  }
});

module.exports = router;

// Separate router for /e/* paths (mounted at app root)
const hostedRouter = express.Router();

hostedRouter.get('/:publicationSlug/:editionSlug/read', /** Handle GET /:publicationSlug/:editionSlug/read requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const edition = await findEditionBySlugs(req.params.publicationSlug, req.params.editionSlug);
  if (!edition) return res.status(404).type('html').send('<h1>Edition not found</h1>');

  const subs = await loadSubscriberCodes(edition.publication_slug);
  if (!(await checkEditionAccess(edition, req, { subscriberCodes: subs }))) {
    const file = await db.get(`SELECT name FROM files WHERE id = ?`, [edition.file_id]);
    const pub = edition.title || file?.name || 'Publication';
    return res.status(402).type('html').send(readerAccessDeniedHtml(pub));
  }

  const canvas = await readSnapshot(edition.id);
  if (!canvas) return res.status(404).type('html').send('<h1>Edition snapshot missing</h1>');

  const file = await db.get(`SELECT name FROM files WHERE id = ?`, [edition.file_id]);
  const base = baseUrl(req);

  recordEvent('reader_view', {
    userId: null,
    payload: {
      edition_id: edition.id,
      file_id: edition.file_id,
      publication_slug: edition.publication_slug,
      edition_slug: edition.edition_slug,
      hosted: true,
    },
  });
  await bumpEditionViews(edition.id);

  const pub = canvas.mastheadText || (canvas.issue && canvas.issue.publication) || file?.name || 'Publication';
  res.setHeader('X-Studio-Publication', pub);
  res.setHeader('X-Studio-Edition', edition.id);
  res.type('html').send(buildReaderDocumentHtml(canvas, file?.name || edition.title, base));
});

hostedRouter.get('/:publicationSlug/:editionSlug/feed', /** Handle GET /:publicationSlug/:editionSlug/feed requests. Writes the HTTP response. */ async (req, res) => {
  const edition = await findEditionBySlugs(req.params.publicationSlug, req.params.editionSlug);
  if (!edition) return res.status(404).json({ error: 'Edition not found' });

  const canvas = await readSnapshot(edition.id);
  if (!canvas) return res.status(404).json({ error: 'Edition snapshot missing' });

  const base = baseUrl(req);
  const readerUrl = edition.hosted_url || edition.reader_url;
  res.type('application/rss+xml').send(buildRssFeed(canvas, {
    baseUrl: base,
    readerUrl,
    fileName: edition.title,
    token: null,
  }));
});

module.exports.hostedRouter = hostedRouter;
