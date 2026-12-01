/**
 * editions.js — Studio hosted editions (DB snapshots + entitlements)
 */

'use strict';

const { normalizeStoredDesign } = require('./legacyStudioMigration');

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

const db = require('./db');
const { issueArchiveKey } = require('./studioExport');
const { hasEditionGrant } = require('./entitlements');
const { unwrapStudioDoc } = require('./studioCanvas');

/** Read the current time for editions. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Compute slugify. */
function slugify(text) {
  return String(text || 'untitled')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'untitled';
}

/** Hash access code. Returns the result of crypto.createHash.update.digest. */
function hashAccessCode(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

/** Generate access code. Returns the result of crypto.randomBytes.toString.toUpperCase. */
function generateAccessCode() {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

/** Generate token. Returns a string representation. */
function generateToken() {
  return crypto.randomBytes(24).toString('base64url');
}

/** Resolve the API base URL used by this module’s requests. Returns the result of replace. */
function baseUrl(req) {
  return (process.env.MAGIC_LINK_BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
}

/** Compute legacy snapshot path. Returns the result of path.resolve. */
function legacySnapshotPath(editionId) {
  return path.resolve(process.env.FILES_DIR || './file-data', 'editions', `${editionId}.json`);
}

/** Write snapshot. Accesses database state. */
async function writeSnapshot(editionId, canvas) {
  const json = JSON.stringify(canvas);
  await db.run(`UPDATE publication_editions SET snapshot_data = ?, updated_at = ? WHERE id = ?`, [json, now(), editionId]);
}

/** Read snapshot. Accesses database state and accesses filesystem data. */
async function readSnapshot(editionId) {
  const row = await db.get(`SELECT snapshot_data FROM publication_editions WHERE id = ?`, [editionId]);
  if (row && row.snapshot_data) {
    try { return normalizeStoredDesign(JSON.parse(row.snapshot_data)); } catch (_) { /* fall through */ }
  }
  const fp = legacySnapshotPath(editionId);
  if (fs.existsSync(fp)) {
    try {
      const data = normalizeStoredDesign(JSON.parse(fs.readFileSync(fp, 'utf8')));
      await writeSnapshot(editionId, data);
      try { fs.unlinkSync(fp); } catch (_) {}
      return data;
    } catch (_) { return null; }
  }
  return null;
}

/** Compute publication slug from doc. Returns the result of slugify. */
function publicationSlugFromDoc(doc, fallback) {
  const pub = doc.mastheadText || (doc.issue && doc.issue.publication) || fallback || 'publication';
  return slugify(pub);
}

/** Compute edition slug from doc. Returns the result of slugify. */
function editionSlugFromDoc(doc) {
  const issue = doc.issue || {};
  const parts = [];
  if (issue.volume) parts.push('vol-' + slugify(issue.volume));
  if (issue.number) parts.push('no-' + slugify(issue.number));
  if (issue.date) parts.push(slugify(issue.date));
  if (parts.length) return parts.join('-').slice(0, 64);
  return slugify(new Date().toISOString().slice(0, 10));
}

/** Compute unique edition slug. Returns slug. Accesses database state. */
async function uniqueEditionSlug(publicationSlug, baseSlug) {
  let slug = baseSlug;
  let n = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const row = await db.get(
      `SELECT id FROM publication_editions WHERE publication_slug = ? AND edition_slug = ?`,
      [publicationSlug, slug]
    );
    if (!row) return slug;
    slug = `${baseSlug}-${++n}`;
  }
}

/** Build edition urls. Returns an object containing hosted_url, reader_url, feed_url, hub_url. */
function buildEditionUrls(req, edition, token) {
  const base = baseUrl(req);
  const pub = encodeURIComponent(edition.publication_slug);
  const slug = encodeURIComponent(edition.edition_slug);
  const hub = `${base}/readly/p/${pub}`;
  const hosted = `${base}/readly/read/${pub}/${slug}`;
  const reader = token
    ? `${base}/readly/read?token=${encodeURIComponent(token)}`
    : hosted;
  const feed = `${base}/e/${pub}/${slug}/feed`;
  return { hosted_url: hosted, reader_url: reader, feed_url: feed, hub_url: hub };
}

/** Format edition. Returns an object containing id, file_id, share_id, publication_slug, edition_slug, status. */
function formatEdition(row) {
  if (!row) return null;
  return {
    id: row.id,
    file_id: row.file_id,
    share_id: row.share_id || null,
    publication_slug: row.publication_slug,
    edition_slug: row.edition_slug,
    status: row.status,
    title: row.title,
    archive_key: row.archive_key || null,
    access_tier: row.access_tier,
    view_count: row.view_count || 0,
    published_at: row.published_at,
    reader_url: row.reader_url,
    hosted_url: row.hosted_url,
    feed_url: row.feed_url,
    hub_url: row.hub_url || null,
    newsletter_subject: row.newsletter_subject || null,
    stripe_price_cents: row.stripe_price_cents || 0,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/** Read access code. */
function getAccessCode(req) {
  return req.query.code
    || (req.headers && req.headers['x-access-code'])
    || (req.body && req.body.code)
    || '';
}

/** Check edition access. Returns whether the condition matches. */
async function checkEditionAccess(edition, req, opts) {
  opts = opts || {};
  const tier = edition.access_tier || 'public';
  if (tier === 'public') return true;

  if (tier === 'paid' && await hasEditionGrant(edition.id, req)) {
    return true;
  }

  const code = getAccessCode(req);
  if (!code) return false;

  if (edition.access_code_hash && hashAccessCode(code) === edition.access_code_hash) {
    return true;
  }

  const subs = opts.subscriberCodes || [];
  const pubSlug = edition.publication_slug;
  return subs.some(/** Exclude row.revoked and match row.publication slug to pub slug and match row.code hash to hash access code. */ function (row) {
    return !row.revoked && row.publication_slug === pubSlug && row.code_hash === hashAccessCode(code);
  });
}

/** Load subscriber codes. Returns the result of db.all. Accesses database state. */
async function loadSubscriberCodes(publicationSlug) {
  return db.all(
    `SELECT * FROM publication_subscriber_codes
     WHERE publication_slug = ? AND revoked = 0`,
    [publicationSlug]
  );
}

/** Find edition by slugs. Returns the result of db.get. Accesses database state. */
async function findEditionBySlugs(publicationSlug, editionSlug) {
  return db.get(
    `SELECT * FROM publication_editions
     WHERE publication_slug = ? AND edition_slug = ? AND status = 'published'`,
    [publicationSlug, editionSlug]
  );
}

/** Find latest edition for share. Returns the result of db.get. Accesses database state. */
async function findLatestEditionForShare(shareId) {
  return db.get(
    `SELECT * FROM publication_editions
     WHERE share_id = ? AND status = 'published'
     ORDER BY published_at DESC LIMIT 1`,
    [shareId]
  );
}

/** Compute bump edition views. Accesses database state. */
async function bumpEditionViews(editionId) {
  const ts = now();
  await db.run(
    `UPDATE publication_editions SET view_count = view_count + 1, updated_at = ? WHERE id = ?`,
    [ts, editionId]
  );
}

/** Find or create reader share. Returns the result of db.get. Accesses database state. */
async function findOrCreateReaderShare(fileId) {
  let share = await db.get(
    `SELECT * FROM shares WHERE file_id = ? AND label = ? ORDER BY created_at DESC LIMIT 1`,
    [fileId, 'Reader edition']
  );
  if (share) return share;

  const id = uuidv4();
  const token = generateToken();
  const ts = now();
  await db.run(
    `INSERT INTO shares (id, file_id, token, role, label, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, fileId, token, 'viewer', 'Reader edition', ts, null]
  );
  return db.get(`SELECT * FROM shares WHERE id = ?`, [id]);
}

/** Compute publish edition. Returns an object containing edition, share_token, share_url. Accesses database state. */
async function publishEdition({ file, canvas, req, fileName }) {
  canvas = unwrapStudioDoc(canvas);
  if (!canvas) {
    throw new Error('Only Studio documents can be published');
  }

  const dist = canvas.distribution || {};
  const publicationSlug = publicationSlugFromDoc(canvas, fileName);
  const baseEditionSlug = await uniqueEditionSlug(publicationSlug, editionSlugFromDoc(canvas));
  const share = await findOrCreateReaderShare(file.id);

  const editionId = uuidv4();
  const ts = now();
  const pubAt = (canvas.publish && canvas.publish.publishedAt)
    ? canvas.publish.publishedAt.replace('T', ' ').replace('Z', '').slice(0, 19)
    : ts;

  const accessTier = dist.access || 'public';
  let accessCodeHash = null;
  if (dist.accessCode && accessTier !== 'public') {
    accessCodeHash = hashAccessCode(dist.accessCode);
  }

  const title = fileName || file.name || 'Untitled';
  const archiveKey = issueArchiveKey(canvas);
  const newsletterSubject = dist.newsletterSubject
    || (canvas.issue && canvas.issue.coverLine)
    || canvas.mastheadText
    || title;

  const priceCents = accessTier === 'paid' && dist.price
    ? Math.round(Number(dist.price) * 100)
    : 0;

  const snapshotJson = JSON.stringify(JSON.parse(JSON.stringify(canvas)));

  const editionRow = {
    id: editionId,
    file_id: file.id,
    owner_id: file.owner_id,
    share_id: share.id,
    publication_slug: publicationSlug,
    edition_slug: baseEditionSlug,
    status: 'published',
    title,
    archive_key: archiveKey,
    access_tier: accessTier,
    access_code_hash: accessCodeHash,
    stripe_price_cents: priceCents,
    view_count: 0,
    published_at: pubAt,
    newsletter_subject: newsletterSubject,
    created_at: ts,
    updated_at: ts,
  };

  const urls = buildEditionUrls(req, editionRow, share.token);
  editionRow.reader_url = urls.reader_url;
  editionRow.hosted_url = urls.hosted_url;
  editionRow.feed_url = urls.feed_url;
  editionRow.hub_url = urls.hub_url;

  await db.run(
    `INSERT INTO publication_editions (
      id, file_id, owner_id, share_id, publication_slug, edition_slug, status, title,
      archive_key, access_tier, access_code_hash, stripe_price_cents, view_count,
      published_at, reader_url, hosted_url, feed_url, newsletter_subject, snapshot_data, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      editionRow.id, editionRow.file_id, editionRow.owner_id, editionRow.share_id,
      editionRow.publication_slug, editionRow.edition_slug, editionRow.status, editionRow.title,
      editionRow.archive_key, editionRow.access_tier, editionRow.access_code_hash,
      editionRow.stripe_price_cents, editionRow.view_count, editionRow.published_at,
      editionRow.reader_url, editionRow.hosted_url, editionRow.feed_url,
      editionRow.newsletter_subject, snapshotJson, editionRow.created_at, editionRow.updated_at,
    ]
  );

  return {
    edition: formatEdition(editionRow),
    share_token: share.token,
    share_url: `${baseUrl(req)}/shared.html?token=${share.token}`,
  };
}

/** Read edition analytics. Returns an object containing editions, total_views, recent_events. Accesses database state. */
async function getEditionAnalytics(fileId, ownerId) {
  const editions = await db.all(
    `SELECT id, title, publication_slug, edition_slug, view_count, published_at, reader_url, hosted_url
     FROM publication_editions WHERE file_id = ? AND owner_id = ? ORDER BY published_at DESC`,
    [fileId, ownerId]
  );

  const events = await db.all(
    `SELECT payload, created_at FROM analytics_events
     WHERE event_type = 'reader_view'
     ORDER BY created_at DESC LIMIT 200`
  );

  const fileEvents = events.filter(/** Report a negative match. */ function (ev) {
    try {
      const p = typeof ev.payload === 'string' ? JSON.parse(ev.payload) : ev.payload;
      return p && p.file_id === fileId;
    } catch (_) { return false; }
  });

  const totalViews = editions.reduce(/** Accumulate the next get edition analytics result. */ function (sum, e) { return sum + (e.view_count || 0); }, 0);

  return {
    editions: editions.map(formatEdition),
    total_views: totalViews,
    recent_events: fileEvents.slice(0, 20).map(/** Build a result with created_at, payload. */ function (ev) {
      let payload = ev.payload;
      try { payload = typeof payload === 'string' ? JSON.parse(payload) : payload; } catch (_) {}
      return { created_at: ev.created_at, payload };
    }),
  };
}

module.exports = {
  now,
  slugify,
  hashAccessCode,
  generateAccessCode,
  generateToken,
  baseUrl,
  writeSnapshot,
  readSnapshot,
  publicationSlugFromDoc,
  editionSlugFromDoc,
  uniqueEditionSlug,
  buildEditionUrls,
  formatEdition,
  getAccessCode,
  checkEditionAccess,
  loadSubscriberCodes,
  findEditionBySlugs,
  findLatestEditionForShare,
  bumpEditionViews,
  findOrCreateReaderShare,
  publishEdition,
  getEditionAnalytics,
};
