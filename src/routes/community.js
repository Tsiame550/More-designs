/**
 * routes/community.js — more Library creative community API (auth-only, no guest browse)
 *
 * Mount: app.use('/community', communityRoutes)
 * Does NOT reuse /library or library_items (private Components).
 */
'use strict';

const express = require('express');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const db = require('../lib/db');
const { requireAuth } = require('../middleware/auth');
const { readCanvas, writeCanvas } = require('../lib/canvas');
const { assertCanCreateFile } = require('../lib/planLimits');
const {
  validatePublishBody,
  normalizeCategory,
  normalizeTags,
  publicMeta,
  trendingScore,
  trendingScoreFromCounts,
  TRENDING_WINDOW_DAYS,
  VISIBILITIES,
} = require('../lib/communityConstants');
const storage = require('../lib/communityStorage');
const rateLimit = require('../lib/communityRateLimit');

const router = express.Router();
storage.ensureDirs();

/** Read the current time for community. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/** Compute today key. Returns the result of toISOString.slice. */
function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

/** Compute days ago iso. Returns the transformed text. */
function daysAgoIso(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/** Compute day key days ago. Returns the result of toISOString.slice. */
function dayKeyDaysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** Compute engagement counts7d. Returns map. Accesses database state. */
async function engagementCounts7d(creationIds, sinceIso, sinceDay) {
  const empty = /** Compute empty. Returns an object containing likes_count, saves_count, comments_count, uses_count, remixes_count, views_count. */ () => ({
    likes_count: 0,
    saves_count: 0,
    comments_count: 0,
    uses_count: 0,
    remixes_count: 0,
    views_count: 0,
  });
  const map = new Map();
  if (!creationIds.length) return map;
  creationIds.forEach(/** Apply empty to this entry. */ (id) => map.set(id, empty()));

  const placeholders = creationIds.map(/** Build the formatted text. */ () => '?').join(',');
  const [likes, saves, comments, uses, remixes, views] = await Promise.all([
    db.all(
      `SELECT creation_id, COUNT(*)::int AS n FROM creation_likes
       WHERE creation_id IN (${placeholders}) AND created_at >= ?
       GROUP BY creation_id`,
      [...creationIds, sinceIso]
    ),
    db.all(
      `SELECT creation_id, COUNT(*)::int AS n FROM creation_saves
       WHERE creation_id IN (${placeholders}) AND created_at >= ?
       GROUP BY creation_id`,
      [...creationIds, sinceIso]
    ),
    db.all(
      `SELECT creation_id, COUNT(*)::int AS n FROM creation_comments
       WHERE creation_id IN (${placeholders}) AND hidden = 0 AND created_at >= ?
       GROUP BY creation_id`,
      [...creationIds, sinceIso]
    ),
    db.all(
      `SELECT creation_id, COUNT(*)::int AS n FROM creation_uses
       WHERE creation_id IN (${placeholders}) AND action = 'use' AND created_at >= ?
       GROUP BY creation_id`,
      [...creationIds, sinceIso]
    ),
    db.all(
      `SELECT creation_id, COUNT(*)::int AS n FROM creation_uses
       WHERE creation_id IN (${placeholders}) AND action = 'remix' AND created_at >= ?
       GROUP BY creation_id`,
      [...creationIds, sinceIso]
    ),
    db.all(
      `SELECT creation_id, COUNT(*)::int AS n FROM creation_views
       WHERE creation_id IN (${placeholders}) AND viewed_on >= ?
       GROUP BY creation_id`,
      [...creationIds, sinceDay]
    ),
  ]);

  /** Apply rows and key. */
  function apply(rows, key) {
    (rows || []).forEach(/** Update cur.key from the current entry. */ (r) => {
      const cur = map.get(r.creation_id) || empty();
      cur[key] = Number(r.n) || 0;
      map.set(r.creation_id, cur);
    });
  }
  apply(likes, 'likes_count');
  apply(saves, 'saves_count');
  apply(comments, 'comments_count');
  apply(uses, 'uses_count');
  apply(remixes, 'remixes_count');
  apply(views, 'views_count');
  return map;
}

/** Parse tags. Returns an array. */
function parseTags(raw) {
  try {
    const v = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Compute author public. Returns an object containing id, name, username, avatar_url, bio. */
function authorPublic(u) {
  if (!u) return null;
  return {
    id: u.id,
    name: u.name || '',
    username: u.username || '',
    avatar_url: u.avatar_url || '',
    bio: u.bio || '',
  };
}

/**
 * Columns needed by formatCreation. List queries never select snapshot_path —
 * snapshots are only read when materializing a Use/Remix.
 */
const CREATION_FIELDS = [
  'id', 'author_id', 'source_type', 'source_id',
  'title', 'description', 'cover_url', 'category', 'tags',
  'is_showcase', 'is_template', 'is_remixable', 'is_asset', 'is_portfolio',
  'visibility', 'status', 'remixed_from_id',
  'likes_count', 'saves_count', 'comments_count', 'views_count', 'uses_count', 'remixes_count',
  'created_at', 'updated_at', 'published_at',
];

/** Compute creation columns. Returns the result of CREATION_FIELDS.map.join. */
function creationColumns(prefix = '') {
  const p = prefix ? `${prefix}.` : '';
  return CREATION_FIELDS.map(/** Build the formatted text. */ f => `${p}${f}`).join(', ');
}

/** Format creation. Returns an object containing id, author_id, source_type, source_id, title, description. */
function formatCreation(row, extras = {}) {
  if (!row) return null;
  return {
    id: row.id,
    author_id: row.author_id,
    source_type: row.source_type,
    source_id: row.source_id,
    title: row.title,
    description: row.description || '',
    cover_url: row.cover_url || '',
    category: row.category,
    tags: parseTags(row.tags),
    is_showcase: !!row.is_showcase,
    is_template: !!row.is_template,
    is_remixable: !!row.is_remixable,
    is_asset: !!row.is_asset,
    is_portfolio: !!row.is_portfolio,
    visibility: row.visibility,
    status: row.status,
    remixed_from_id: row.remixed_from_id || null,
    likes_count: row.likes_count || 0,
    saves_count: row.saves_count || 0,
    comments_count: row.comments_count || 0,
    views_count: row.views_count || 0,
    uses_count: row.uses_count || 0,
    remixes_count: row.remixes_count || 0,
    created_at: row.created_at,
    updated_at: row.updated_at,
    published_at: row.published_at,
    author: extras.author || null,
    liked: !!extras.liked,
    saved: !!extras.saved,
    following_author: !!extras.following_author,
    trending_score: extras.trending_score != null ? extras.trending_score : trendingScore(row),
    has_html_preview: !!extras.has_html_preview,
  };
}

/** Load author. Returns the result of db.get. Accesses database state. */
async function loadAuthor(authorId) {
  return db.get(
    `SELECT id, name, username, avatar_url, bio FROM users WHERE id = ?`,
    [authorId]
  );
}

/** Check source access. Returns an object containing ok, status, error. Accesses database state. */
async function assertSourceAccess(userId, sourceType, sourceId) {
  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [sourceId]);
  if (!file || file.deleted_at || file.hidden) {
    return { ok: false, status: 404, error: 'Source file not found' };
  }
  const kind = file.kind || 'design';
  if (sourceType === 'design_file' && kind === 'studio') {
    return { ok: false, status: 400, error: 'source_type design_file does not match studio file' };
  }
  if (sourceType === 'studio' && kind !== 'studio') {
    return { ok: false, status: 400, error: 'source_type studio requires a studio file' };
  }
  if (file.owner_id === userId) return { ok: true, file, isOwner: true };

  const teamAccess = await db.get(
    `SELECT tf.id FROM team_files tf
     JOIN team_members tm ON tm.team_id = tf.team_id
     WHERE tf.file_id = ? AND tm.user_id = ?
     LIMIT 1`,
    [sourceId, userId]
  );
  if (teamAccess) return { ok: true, file, isOwner: false };
  return { ok: false, status: 403, error: 'Forbidden' };
}

/** Read published creation. Returns the result of db.get. Accesses database state. */
async function getPublishedCreation(id) {
  return db.get(
    `SELECT * FROM creations WHERE id = ? AND status = 'published'`,
    [id]
  );
}

/** Ensure a creation has a loadable cover path (repairs legacy truncated/blank covers). */
async function ensureCoverUrl(row) {
  if (!row) return row;
  const url = String(row.cover_url || '').trim();
  let needsReplace = !url;

  if (url.startsWith('/community/covers/')) {
    const name = url.split('/').pop();
    const fp = path.join(storage.coversDir(), name);
    if (storage.coverFileLooksBlank(fp)) needsReplace = true;
    else return { ...row, cover_url: url };
  } else if (url.startsWith('data:image/')) {
    const written = storage.writeCoverFromDataUrl(row.id, url);
    if (written) {
      await db.run(`UPDATE creations SET cover_url = ? WHERE id = ?`, [written, row.id]);
      return { ...row, cover_url: written };
    }
    needsReplace = true;
  } else if (url) {
    // Unknown cover form — keep unless empty after trim
    needsReplace = false;
  }

  if (!needsReplace) return row;

  // Prefer the Design file thumbnail when Library cover was never written
  if (row.source_id) {
    try {
      const file = await db.get(`SELECT thumbnail FROM files WHERE id = ?`, [row.source_id]);
      const thumb = file && file.thumbnail ? String(file.thumbnail) : '';
      if (thumb.startsWith('data:image/') && thumb.length > 8000) {
        const written = storage.writeCoverFromDataUrl(row.id, thumb);
        if (written) {
          await db.run(`UPDATE creations SET cover_url = ? WHERE id = ?`, [written, row.id]);
          return { ...row, cover_url: written };
        }
      }
    } catch (_) { /* ignore */ }
  }

  // Build layout SVG from the published snapshot (real structure, not blank gray)
  try {
    const snap = storage.readSnapshot(row.snapshot_path || row.id);
    if (snap) {
      const written = storage.writeSnapshotCover(row.id, snap, row.title);
      if (written) {
        await db.run(`UPDATE creations SET cover_url = ? WHERE id = ?`, [written, row.id]);
        return { ...row, cover_url: written };
      }
    }
  } catch (_) { /* ignore */ }

  const placeholder = storage.writeTitleCover(row.id, row.title);
  if (placeholder) {
    await db.run(`UPDATE creations SET cover_url = ? WHERE id = ?`, [placeholder, row.id]);
    return { ...row, cover_url: placeholder };
  }
  return row;
}

/** Compute creation has html preview. */
function creationHasHtmlPreview(row) {
  try {
    const snap = storage.readSnapshot(row.snapshot_path || row.id);
    return !!storage.extractPreviewHtml(snap);
  } catch {
    return false;
  }
}

/**
 * Batched viewer flags for a feed page — three queries total instead of three
 * per row. Returns a Map of creation id → { liked, saved, following_author }.
 */
async function viewerFlagsBatch(rows, userId) {
  const flags = new Map();
  if (!rows.length) return flags;

  const creationIds = [...new Set(rows.map(/** Select r.id. */ r => r.id))];
  const authorIds = [...new Set(rows.map(/** Select r.author id. */ r => r.author_id).filter(Boolean))];
  const creationPlaceholders = creationIds.map(/** Build the formatted text. */ () => '?').join(',');
  const authorPlaceholders = authorIds.map(/** Build the formatted text. */ () => '?').join(',');

  const [likes, saves, follows] = await Promise.all([
    db.all(
      `SELECT creation_id FROM creation_likes
       WHERE user_id = ? AND creation_id IN (${creationPlaceholders})`,
      [userId, ...creationIds]
    ),
    db.all(
      `SELECT creation_id FROM creation_saves
       WHERE user_id = ? AND creation_id IN (${creationPlaceholders})`,
      [userId, ...creationIds]
    ),
    authorIds.length
      ? db.all(
          `SELECT following_id FROM user_follows
           WHERE follower_id = ? AND following_id IN (${authorPlaceholders})`,
          [userId, ...authorIds]
        )
      : Promise.resolve([]),
  ]);

  const liked = new Set((likes || []).map(/** Select r.creation id. */ r => r.creation_id));
  const saved = new Set((saves || []).map(/** Select r.creation id. */ r => r.creation_id));
  const following = new Set((follows || []).map(/** Select r.following id. */ r => r.following_id));

  for (const row of rows) {
    flags.set(row.id, {
      liked: liked.has(row.id),
      saved: saved.has(row.id),
      following_author: following.has(row.author_id),
    });
  }
  return flags;
}

/** Compute viewer flags. Returns an object containing liked, saved, following_author. Accesses database state. */
async function viewerFlags(creationId, authorId, userId) {
  const [liked, saved, following] = await Promise.all([
    db.get(
      `SELECT 1 FROM creation_likes WHERE creation_id = ? AND user_id = ?`,
      [creationId, userId]
    ),
    db.get(
      `SELECT 1 FROM creation_saves WHERE creation_id = ? AND user_id = ?`,
      [creationId, userId]
    ),
    authorId
      ? db.get(
          `SELECT 1 FROM user_follows WHERE follower_id = ? AND following_id = ?`,
          [userId, authorId]
        )
      : null,
  ]);
  return {
    liked: !!liked,
    saved: !!saved,
    following_author: !!following,
  };
}

// ── Meta (IA constants for future UI) ─────────────────────────────────────────

router.get('/covers/:file', /** Handle GET /covers/:file requests. Accesses filesystem data and writes the HTTP response. */ (req, res) => {
  const name = String(req.params.file || '');
  if (!/^[0-9a-f-]{36}\.(png|jpg|jpeg|webp|svg)$/i.test(name)) {
    return res.status(400).json({ error: 'Invalid cover' });
  }
  const fp = path.join(storage.coversDir(), name);
  if (!fs.existsSync(fp)) return res.status(404).json({ error: 'Not found' });
  if (/\.svg$/i.test(name)) res.type('image/svg+xml');
  res.sendFile(fp);
});

router.use(requireAuth);

router.get('/meta', /** Handle GET /meta requests. Writes the HTTP response. */ (_req, res) => {
  res.json(publicMeta());
});

// ── Creators to follow (discovery) ────────────────────────────────────────────

router.get('/creators', /** Handle GET /creators requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit || '12', 10) || 12, 1), 24);
    const sinceIso = daysAgoIso(TRENDING_WINDOW_DAYS);
    const rows = await db.all(
      `SELECT u.id, u.name, u.username, u.avatar_url, u.bio,
              (SELECT COUNT(*)::int FROM user_follows uf WHERE uf.following_id = u.id) AS followers_count,
              (SELECT COUNT(*)::int FROM creations c
                WHERE c.author_id = u.id AND c.status = 'published' AND c.visibility = 'public'
                  AND COALESCE(c.published_at, c.created_at) >= ?) AS posts_window,
              EXISTS(
                SELECT 1 FROM user_follows uf2
                WHERE uf2.follower_id = ? AND uf2.following_id = u.id
              ) AS is_following
       FROM users u
       WHERE u.username IS NOT NULL AND TRIM(u.username) <> ''
         AND EXISTS (
           SELECT 1 FROM creations c2
           WHERE c2.author_id = u.id AND c2.status = 'published' AND c2.visibility = 'public'
         )
         AND u.id <> ?
       ORDER BY posts_window DESC, followers_count DESC, u.username ASC
       LIMIT ?`,
      [sinceIso, req.user.id, req.user.id, limit]
    );
    res.json({
      creators: (rows || []).map(/** Build a result with id, name, username, avatar_url, bio, followers_count. */ (u) => ({
        id: u.id,
        name: u.name || '',
        username: u.username,
        avatar_url: u.avatar_url || '',
        bio: u.bio || '',
        followers_count: u.followers_count || 0,
        posts_window: u.posts_window || 0,
        is_following: !!u.is_following,
      })),
      meta: { window_days: TRENDING_WINDOW_DAYS, limit },
    });
  } catch (err) {
    console.error('[community] creators', err);
    res.status(500).json({ error: 'Failed to load creators' });
  }
});

// ── Feed ──────────────────────────────────────────────────────────────────────

router.get('/feed', /** Handle GET /feed requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = req.query.category ? normalizeCategory(req.query.category) : '';
    const sort = req.query.sort === 'trending' ? 'trending' : 'recent';
    const followingOnly = req.query.following === '1' || req.query.following === 'true';
    const savedOnly = req.query.saved === '1' || req.query.saved === 'true';
    const limit = Math.min(Math.max(parseInt(req.query.limit || '24', 10) || 24, 1), 60);
    const offset = Math.max(parseInt(req.query.offset || '0', 10) || 0, 0);

    const params = [];
    let sql = `
      SELECT ${creationColumns('c')},
             u.name AS author_name, u.username AS author_username,
             u.avatar_url AS author_avatar, u.bio AS author_bio
      FROM creations c
      JOIN users u ON u.id = c.author_id
      WHERE c.status = 'published' AND c.visibility = 'public'
    `;

    if (followingOnly) {
      sql += ` AND c.author_id IN (
        SELECT following_id FROM user_follows WHERE follower_id = ?
      )`;
      params.push(req.user.id);
    }
    if (savedOnly) {
      sql += ` AND c.id IN (
        SELECT creation_id FROM creation_saves WHERE user_id = ?
      )`;
      params.push(req.user.id);
    }
    if (category) {
      sql += ` AND c.category = ?`;
      params.push(category);
    }
    if (q) {
      sql += ` AND (
        LOWER(c.title) LIKE ? OR LOWER(c.description) LIKE ? OR LOWER(COALESCE(u.username,'')) LIKE ?
        OR LOWER(c.tags) LIKE ?
      )`;
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }

    sql += ` ORDER BY c.published_at DESC NULLS LAST, c.created_at DESC`;
    if (sort === 'trending') {
      // Candidate pool for 7d scoring (then slice)
      params.push(Math.min(limit * 4, 120), 0);
    } else {
      params.push(limit, offset);
    }
    sql += ` LIMIT ? OFFSET ?`;

    let rows = await db.all(sql, params);

    if (sort === 'trending' && rows.length) {
      const sinceIso = daysAgoIso(TRENDING_WINDOW_DAYS);
      const sinceDay = dayKeyDaysAgo(TRENDING_WINDOW_DAYS);
      const ids = rows.map(/** Select r.id. */ (r) => r.id);
      const eng = await engagementCounts7d(ids, sinceIso, sinceDay);
      rows = rows
        .map(/** Build a result with _score, _window. */ (r) => {
          const counts = eng.get(r.id) || {};
          return { ...r, _score: trendingScoreFromCounts(counts), _window: counts };
        })
        .sort(/** Compare b. score with a. score or compute locale compare. */ (a, b) => b._score - a._score || String(b.published_at || '').localeCompare(String(a.published_at || '')))
        .slice(offset, offset + limit);
    }

    const flagsById = await viewerFlagsBatch(rows, req.user.id);
    const creations = [];
    for (const r of rows) {
      const fixed = await ensureCoverUrl(r);
      creations.push(formatCreation(fixed, {
        author: {
          id: fixed.author_id,
          name: r.author_name || '',
          username: r.author_username || '',
          avatar_url: r.author_avatar || '',
          bio: r.author_bio || '',
        },
        ...(flagsById.get(r.id) || {}),
        trending_score: r._score != null ? r._score : trendingScore(fixed),
      }));
    }

    res.json({
      creations,
      meta: {
        sort,
        limit,
        offset,
        count: creations.length,
        trending_window_days: sort === 'trending' ? TRENDING_WINDOW_DAYS : undefined,
      },
    });
  } catch (err) {
    console.error('[community] feed', err);
    res.status(500).json({ error: 'Failed to load feed' });
  }
});

// ── Me ────────────────────────────────────────────────────────────────────────

router.get('/me', /** Handle GET /me requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const rows = await db.all(
      `SELECT ${creationColumns()} FROM creations
       WHERE author_id = ? AND status != 'removed'
       ORDER BY updated_at DESC LIMIT 200`,
      [req.user.id]
    );
    res.json({
      creations: (rows || []).map(/** Format creation. */ r => formatCreation(r, {
        author: authorPublic(req.user),
      })),
    });
  } catch (err) {
    console.error('[community] me', err);
    res.status(500).json({ error: 'Failed to load your creations' });
  }
});

// ── Publish ───────────────────────────────────────────────────────────────────

router.post('/creations', rateLimit.limit('publish'), /** Handle POST /creations requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const uname = String(req.user.username || '').trim();
    if (!uname) {
      return res.status(400).json({
        error: 'Set a username before publishing to Library',
        code: 'USERNAME_REQUIRED',
      });
    }

    const parsed = validatePublishBody(req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });

    const data = parsed.data;
    const access = await assertSourceAccess(req.user.id, data.source_type, data.source_id);
    if (!access.ok) return res.status(access.status).json({ error: access.error });

    // Prefer body.snapshot; else read live canvas
    let snapshot = req.body?.snapshot;
    if (snapshot == null) {
      snapshot = await readCanvas(data.source_id);
    }
    if (!snapshot || typeof snapshot !== 'object') {
      return res.status(400).json({ error: 'snapshot required (provide snapshot or ensure file has canvas data)' });
    }

    if (data.remixed_from_id) {
      const parent = await getPublishedCreation(data.remixed_from_id);
      if (!parent) return res.status(400).json({ error: 'remixed_from_id not found' });
    }

    const id = uuidv4();
    const ts = now();
    const snapshot_path = storage.writeSnapshot(id, snapshot);

    let cover_url = data.cover_url;
    if (cover_url && cover_url.startsWith('data:image/')) {
      cover_url = storage.writeCoverFromDataUrl(id, cover_url) || '';
    }
    if (cover_url && cover_url.startsWith('/community/covers/')) {
      const fp = path.join(storage.coversDir(), cover_url.split('/').pop());
      if (storage.coverFileLooksBlank(fp)) cover_url = '';
    }
    if (!cover_url) {
      cover_url = storage.writeSnapshotCover(id, snapshot, data.title)
        || storage.writeTitleCover(id, data.title)
        || '';
    }

    await db.run(
      `INSERT INTO creations (
        id, author_id, source_type, source_id, snapshot_path,
        title, description, cover_url, category, tags,
        is_showcase, is_template, is_remixable, is_asset, is_portfolio,
        visibility, status, remixed_from_id,
        likes_count, saves_count, comments_count, views_count, uses_count, remixes_count,
        created_at, updated_at, published_at
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,0,0,0,0,0,?,?,?)`,
      [
        id, req.user.id, data.source_type, data.source_id, snapshot_path,
        data.title, data.description, cover_url, data.category, JSON.stringify(data.tags),
        data.is_showcase ? 1 : 0, data.is_template ? 1 : 0, data.is_remixable ? 1 : 0,
        data.is_asset ? 1 : 0, data.is_portfolio ? 1 : 0,
        data.visibility, 'published', data.remixed_from_id,
        ts, ts, ts,
      ]
    );

    const row = await db.get(`SELECT * FROM creations WHERE id = ?`, [id]);
    res.status(201).json({
      creation: formatCreation(row, { author: authorPublic(req.user) }),
    });
  } catch (err) {
    console.error('[community] publish', err);
    res.status(500).json({ error: 'Failed to publish creation' });
  }
});

// ── Detail ────────────────────────────────────────────────────────────────────

router.get('/creations/:id', /** Handle GET /creations/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await db.get(`SELECT * FROM creations WHERE id = ?`, [req.params.id]);
    if (!row || row.status === 'removed') {
      return res.status(404).json({ error: 'Creation not found' });
    }
    // Unlisted: any signed-in user with link; removed blocked above
    if (row.status !== 'published' && row.author_id !== req.user.id) {
      return res.status(404).json({ error: 'Creation not found' });
    }

    // View once per user per calendar day
    if (row.status === 'published') {
      const seen = await db.get(
        `SELECT 1 FROM creation_views WHERE creation_id = ? AND user_id = ? AND viewed_on = ?`,
        [row.id, req.user.id, todayKey()]
      );
      if (!seen) {
        await db.run(
          `INSERT INTO creation_views (creation_id, user_id, viewed_on) VALUES (?,?,?)`,
          [row.id, req.user.id, todayKey()]
        );
        await db.run(
          `UPDATE creations SET views_count = views_count + 1 WHERE id = ?`,
          [row.id]
        );
        row.views_count = (row.views_count || 0) + 1;
      }
    }

    const author = await loadAuthor(row.author_id);
    const flags = await viewerFlags(row.id, row.author_id, req.user.id);
    const withCover = await ensureCoverUrl(row);
    const has_html_preview = creationHasHtmlPreview(withCover);
    res.json({
      creation: formatCreation(withCover, {
        author: authorPublic(author),
        ...flags,
        has_html_preview,
      }),
    });
  } catch (err) {
    console.error('[community] detail', err);
    res.status(500).json({ error: 'Failed to load creation' });
  }
});

// Live HTML preview for passthrough / exported pages (auth via API client, then srcdoc)
router.get('/creations/:id/preview', /** Handle GET /creations/:id/preview requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await db.get(`SELECT * FROM creations WHERE id = ?`, [req.params.id]);
    if (!row || row.status === 'removed') return res.status(404).json({ error: 'Not found' });
    if (row.status !== 'published' && row.author_id !== req.user.id) {
      return res.status(404).json({ error: 'Not found' });
    }
    const snap = storage.readSnapshot(row.snapshot_path || row.id);
    const html = storage.extractPreviewHtml(snap);
    if (!html) return res.status(404).json({ error: 'No HTML preview for this creation' });
    res.json({ html, title: row.title });
  } catch (err) {
    console.error('[community] preview', err);
    res.status(500).json({ error: 'Failed to load preview' });
  }
});

router.patch('/creations/:id', /** Handle PATCH /creations/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await db.get(`SELECT * FROM creations WHERE id = ?`, [req.params.id]);
    if (!row || row.status === 'removed') return res.status(404).json({ error: 'Not found' });
    if (row.author_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

    const body = req.body || {};
    const title = body.title != null ? String(body.title).trim().slice(0, 120) : row.title;
    if (!title) return res.status(400).json({ error: 'title required' });
    const description = body.description != null
      ? String(body.description).trim().slice(0, 2000)
      : row.description;
    const category = body.category != null ? normalizeCategory(body.category) : row.category;
    const tags = body.tags != null ? normalizeTags(body.tags) : parseTags(row.tags);
    let cover_url = row.cover_url;
    if (body.cover_url != null) {
      const raw = String(body.cover_url).trim();
      if (raw.startsWith('data:image/')) {
        cover_url = storage.writeCoverFromDataUrl(row.id, raw) || row.cover_url;
      } else {
        cover_url = raw.slice(0, 2000) || row.cover_url;
      }
    }
    const visibility = body.visibility && VISIBILITIES.includes(body.visibility)
      ? body.visibility
      : row.visibility;

    let is_showcase = row.is_showcase;
    let is_template = row.is_template;
    let is_remixable = row.is_remixable;
    let is_asset = row.is_asset;
    let is_portfolio = row.is_portfolio;
    if (body.is_showcase != null || body.is_template != null || body.is_remixable != null
        || body.is_asset != null || body.is_portfolio != null) {
      const flags = require('../lib/communityConstants').parsePublishFlags({
        is_showcase: body.is_showcase != null ? body.is_showcase : !!row.is_showcase,
        is_template: body.is_template != null ? body.is_template : !!row.is_template,
        is_remixable: body.is_remixable != null ? body.is_remixable : !!row.is_remixable,
        is_asset: body.is_asset != null ? body.is_asset : !!row.is_asset,
        is_portfolio: body.is_portfolio != null ? body.is_portfolio : !!row.is_portfolio,
      });
      if (!flags.ok) return res.status(400).json({ error: flags.error });
      ({ is_showcase, is_template, is_remixable, is_asset, is_portfolio } = {
        is_showcase: flags.flags.is_showcase ? 1 : 0,
        is_template: flags.flags.is_template ? 1 : 0,
        is_remixable: flags.flags.is_remixable ? 1 : 0,
        is_asset: flags.flags.is_asset ? 1 : 0,
        is_portfolio: flags.flags.is_portfolio ? 1 : 0,
      });
    }

    const ts = now();
    let snapshot_path = row.snapshot_path;

    // Explicit update published snapshot from live source or body.snapshot
    if (body.update_snapshot) {
      let snapshot = body.snapshot;
      if (snapshot == null) snapshot = await readCanvas(row.source_id);
      if (!snapshot) return res.status(400).json({ error: 'Could not load snapshot to update' });
      snapshot_path = storage.writeSnapshot(row.id, snapshot);
    }

    await db.run(
      `UPDATE creations SET
        title = ?, description = ?, category = ?, tags = ?, cover_url = ?,
        visibility = ?, is_showcase = ?, is_template = ?, is_remixable = ?,
        is_asset = ?, is_portfolio = ?, snapshot_path = ?, updated_at = ?
       WHERE id = ?`,
      [
        title, description, category, JSON.stringify(tags), cover_url,
        visibility, is_showcase, is_template, is_remixable, is_asset, is_portfolio,
        snapshot_path, ts, row.id,
      ]
    );

    const updated = await db.get(`SELECT * FROM creations WHERE id = ?`, [row.id]);
    res.json({ creation: formatCreation(updated, { author: authorPublic(req.user) }) });
  } catch (err) {
    console.error('[community] patch', err);
    res.status(500).json({ error: 'Failed to update creation' });
  }
});

router.delete('/creations/:id', /** Handle DELETE /creations/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await db.get(`SELECT * FROM creations WHERE id = ?`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Not found' });
    if (row.author_id !== req.user.id && req.user.role !== 'owner' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    await db.run(
      `UPDATE creations SET status = 'removed', updated_at = ? WHERE id = ?`,
      [now(), row.id]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('[community] delete', err);
    res.status(500).json({ error: 'Failed to unpublish' });
  }
});

// ── Like / Save ───────────────────────────────────────────────────────────────

router.post('/creations/:id/like', rateLimit.limit('reaction'), /** Handle POST /creations/:id/like requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await getPublishedCreation(req.params.id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    const existing = await db.get(
      `SELECT 1 FROM creation_likes WHERE creation_id = ? AND user_id = ?`,
      [row.id, req.user.id]
    );
    if (existing) {
      await db.run(
        `DELETE FROM creation_likes WHERE creation_id = ? AND user_id = ?`,
        [row.id, req.user.id]
      );
      await db.run(
        `UPDATE creations SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = ?`,
        [row.id]
      );
      return res.json({ liked: false });
    }
    await db.run(
      `INSERT INTO creation_likes (creation_id, user_id, created_at) VALUES (?,?,?)`,
      [row.id, req.user.id, now()]
    );
    await db.run(`UPDATE creations SET likes_count = likes_count + 1 WHERE id = ?`, [row.id]);
    res.json({ liked: true });
  } catch (err) {
    console.error('[community] like', err);
    res.status(500).json({ error: 'Failed to toggle like' });
  }
});

router.post('/creations/:id/save', rateLimit.limit('reaction'), /** Handle POST /creations/:id/save requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await getPublishedCreation(req.params.id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    const existing = await db.get(
      `SELECT 1 FROM creation_saves WHERE creation_id = ? AND user_id = ?`,
      [row.id, req.user.id]
    );
    if (existing) {
      await db.run(
        `DELETE FROM creation_saves WHERE creation_id = ? AND user_id = ?`,
        [row.id, req.user.id]
      );
      await db.run(
        `UPDATE creations SET saves_count = GREATEST(saves_count - 1, 0) WHERE id = ?`,
        [row.id]
      );
      return res.json({ saved: false });
    }
    await db.run(
      `INSERT INTO creation_saves (creation_id, user_id, created_at) VALUES (?,?,?)`,
      [row.id, req.user.id, now()]
    );
    await db.run(`UPDATE creations SET saves_count = saves_count + 1 WHERE id = ?`, [row.id]);
    res.json({ saved: true });
  } catch (err) {
    console.error('[community] save', err);
    res.status(500).json({ error: 'Failed to toggle save' });
  }
});

// ── Comments ──────────────────────────────────────────────────────────────────

router.get('/creations/:id/comments', /** Handle GET /creations/:id/comments requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await db.get(`SELECT * FROM creations WHERE id = ?`, [req.params.id]);
    if (!row || row.status === 'removed') return res.status(404).json({ error: 'Not found' });
    const comments = await db.all(
      `SELECT c.id, c.body, c.created_at, c.user_id,
              u.name, u.username, u.avatar_url
       FROM creation_comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.creation_id = ? AND c.hidden = 0
       ORDER BY c.created_at ASC
       LIMIT 200`,
      [row.id]
    );
    res.json({
      comments: (comments || []).map(/** Build a result with id, body, created_at, author. */ c => ({
        id: c.id,
        body: c.body,
        created_at: c.created_at,
        author: {
          id: c.user_id,
          name: c.name || '',
          username: c.username || '',
          avatar_url: c.avatar_url || '',
        },
      })),
    });
  } catch (err) {
    console.error('[community] comments list', err);
    res.status(500).json({ error: 'Failed to load comments' });
  }
});

router.post('/creations/:id/comments', rateLimit.limit('comment'), /** Handle POST /creations/:id/comments requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await getPublishedCreation(req.params.id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    const body = String(req.body?.body || '').trim();
    if (!body || body.length > 2000) {
      return res.status(400).json({ error: 'Comment body required (max 2000 chars)' });
    }
    const id = uuidv4();
    const ts = now();
    await db.run(
      `INSERT INTO creation_comments (id, creation_id, user_id, body, hidden, created_at)
       VALUES (?,?,?,?,0,?)`,
      [id, row.id, req.user.id, body, ts]
    );
    await db.run(
      `UPDATE creations SET comments_count = comments_count + 1 WHERE id = ?`,
      [row.id]
    );
    res.status(201).json({
      comment: {
        id,
        body,
        created_at: ts,
        author: authorPublic(req.user),
      },
    });
  } catch (err) {
    console.error('[community] comment', err);
    res.status(500).json({ error: 'Failed to post comment' });
  }
});

router.delete('/comments/:id', /** Handle DELETE /comments/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const c = await db.get(`SELECT * FROM creation_comments WHERE id = ?`, [req.params.id]);
    if (!c) return res.status(404).json({ error: 'Not found' });
    const isMod = req.user.role === 'owner' || req.user.role === 'admin';
    if (c.user_id !== req.user.id && !isMod) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    await db.run(`UPDATE creation_comments SET hidden = 1 WHERE id = ?`, [c.id]);
    await db.run(
      `UPDATE creations SET comments_count = GREATEST(comments_count - 1, 0) WHERE id = ?`,
      [c.creation_id]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('[community] comment delete', err);
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

// ── Use / Remix ───────────────────────────────────────────────────────────────

/** Compute materialize from creation. Returns the result of res.status.json. Accesses database state and writes the HTTP response. */
async function materializeFromCreation(req, res, action) {
  const row = await getPublishedCreation(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });

  if (action === 'use' && !row.is_template) {
    return res.status(400).json({ error: 'Creation is not a template' });
  }
  if (action === 'remix' && !row.is_remixable) {
    return res.status(400).json({ error: 'Creation is not remixable' });
  }

  const kind = row.source_type === 'studio' ? 'studio' : 'design';
  const user = await db.get(`SELECT plan FROM users WHERE id = ?`, [req.user.id]);
  const limitCheck = await assertCanCreateFile(req.user.id, user?.plan, kind);
  if (!limitCheck.ok) {
    return res.status(403).json({
      error: limitCheck.error,
      code: limitCheck.code,
      limit: limitCheck.limit,
      kind: limitCheck.kind,
    });
  }

  const snapshot = storage.readSnapshot(row.snapshot_path || row.id);
  if (!snapshot) {
    return res.status(410).json({ error: 'Snapshot missing' });
  }

  const id = uuidv4();
  const ts = now().replace('T', ' ').replace('Z', '');
  const fileName = String(req.body?.name || row.title || 'Untitled').trim().slice(0, 120);

  await db.run(
    `INSERT INTO files (id, owner_id, name, kind, created_at, updated_at) VALUES (?,?,?,?,?,?)`,
    [id, req.user.id, fileName, kind, ts, ts]
  );

  const doc = typeof snapshot === 'object' ? { ...snapshot } : snapshot;
  if (action === 'remix' && doc && typeof doc === 'object') {
    doc.community = Object.assign({}, doc.community || {}, {
      remixed_from_id: row.id,
      remixed_from_title: row.title,
      remixed_from_author_id: row.author_id,
    });
  }
  await writeCanvas(id, doc);

  const useId = uuidv4();
  await db.run(
    `INSERT INTO creation_uses (id, creation_id, user_id, action, created_at) VALUES (?,?,?,?,?)`,
    [useId, row.id, req.user.id, action, now()]
  );
  if (action === 'use') {
    await db.run(`UPDATE creations SET uses_count = uses_count + 1 WHERE id = ?`, [row.id]);
  } else {
    await db.run(`UPDATE creations SET remixes_count = remixes_count + 1 WHERE id = ?`, [row.id]);
  }

  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [id]);
  const open = kind === 'studio' ? `studio.html#file=${id}` : `app.html#file=${id}`;
  res.status(201).json({
    file: {
      id: file.id,
      name: file.name,
      kind: file.kind || kind,
      created_at: file.created_at,
      updated_at: file.updated_at,
    },
    creation_id: row.id,
    action,
    open,
  });
}

router.post('/creations/:id/use', rateLimit.limit('materialize'), /** Handle POST /creations/:id/use requests. Writes the HTTP response. */ async (req, res) => {
  try {
    await materializeFromCreation(req, res, 'use');
  } catch (err) {
    console.error('[community] use', err);
    res.status(500).json({ error: 'Failed to use template' });
  }
});

router.post('/creations/:id/remix', rateLimit.limit('materialize'), /** Handle POST /creations/:id/remix requests. Writes the HTTP response. */ async (req, res) => {
  try {
    await materializeFromCreation(req, res, 'remix');
  } catch (err) {
    console.error('[community] remix', err);
    res.status(500).json({ error: 'Failed to remix' });
  }
});

// Asset add — MVP stub: only allowed when is_asset; copies cover metadata response
router.post('/creations/:id/asset', rateLimit.limit('materialize'), /** Handle POST /creations/:id/asset requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await getPublishedCreation(req.params.id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    if (!row.is_asset) return res.status(400).json({ error: 'Creation is not an asset' });
    if (!row.cover_url) {
      return res.status(400).json({ error: 'No cover_url to add as asset yet' });
    }
    const useId = uuidv4();
    await db.run(
      `INSERT INTO creation_uses (id, creation_id, user_id, action, created_at) VALUES (?,?,?,?,?)`,
      [useId, row.id, req.user.id, 'asset_add', now()]
    );
    res.json({
      ok: true,
      cover_url: row.cover_url,
      message: 'Asset reference recorded — wire to assets library in UI phase',
    });
  } catch (err) {
    console.error('[community] asset', err);
    res.status(500).json({ error: 'Failed to add asset' });
  }
});

// ── Profiles / follow ─────────────────────────────────────────────────────────

router.get('/users/:username', /** Handle GET /users/:username requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const username = String(req.params.username || '').trim();
    if (!username) return res.status(400).json({ error: 'username required' });
    const user = await db.get(
      `SELECT id, name, username, avatar_url, bio, website, location, created_at
       FROM users WHERE LOWER(username) = LOWER(?)`,
      [username]
    );
    if (!user || !user.username) return res.status(404).json({ error: 'User not found' });

    const portfolioOnly = req.query.portfolio === '1';
    let sql = `
      SELECT ${creationColumns()} FROM creations
      WHERE author_id = ? AND status = 'published' AND visibility = 'public'
    `;
    const params = [user.id];
    if (portfolioOnly) sql += ` AND is_portfolio = 1`;
    sql += ` ORDER BY published_at DESC NULLS LAST LIMIT 60`;
    const rows = await db.all(sql, params);

    const [followers, following, isFollowing] = await Promise.all([
      db.get(`SELECT COUNT(*)::int AS n FROM user_follows WHERE following_id = ?`, [user.id]),
      db.get(`SELECT COUNT(*)::int AS n FROM user_follows WHERE follower_id = ?`, [user.id]),
      db.get(
        `SELECT 1 FROM user_follows WHERE follower_id = ? AND following_id = ?`,
        [req.user.id, user.id]
      ),
    ]);

    res.json({
      user: {
        id: user.id,
        name: user.name || '',
        username: user.username,
        avatar_url: user.avatar_url || '',
        bio: user.bio || '',
        website: user.website || '',
        location: user.location || '',
        created_at: user.created_at,
        followers_count: followers?.n || 0,
        following_count: following?.n || 0,
        is_following: !!isFollowing,
      },
      creations: (rows || []).map(/** Format creation. */ r => formatCreation(r, { author: authorPublic(user) })),
    });
  } catch (err) {
    console.error('[community] profile', err);
    res.status(500).json({ error: 'Failed to load profile' });
  }
});

router.post('/users/:username/follow', rateLimit.limit('follow'), /** Handle POST /users/:username/follow requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const username = String(req.params.username || '').trim();
    const user = await db.get(
      `SELECT id, username FROM users WHERE LOWER(username) = LOWER(?)`,
      [username]
    );
    if (!user || !user.username) return res.status(404).json({ error: 'User not found' });
    if (user.id === req.user.id) {
      return res.status(400).json({ error: 'Cannot follow yourself' });
    }
    const existing = await db.get(
      `SELECT 1 FROM user_follows WHERE follower_id = ? AND following_id = ?`,
      [req.user.id, user.id]
    );
    if (existing) {
      await db.run(
        `DELETE FROM user_follows WHERE follower_id = ? AND following_id = ?`,
        [req.user.id, user.id]
      );
      return res.json({ following: false });
    }
    await db.run(
      `INSERT INTO user_follows (follower_id, following_id, created_at) VALUES (?,?,?)`,
      [req.user.id, user.id, now()]
    );
    res.json({ following: true });
  } catch (err) {
    console.error('[community] follow', err);
    res.status(500).json({ error: 'Failed to toggle follow' });
  }
});

module.exports = router;
