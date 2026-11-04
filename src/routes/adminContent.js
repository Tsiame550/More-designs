/**
 * routes/adminContent.js — Admin files, assets, shares, comments, export
 */

'use strict';

const express = require('express');
const fs      = require('fs');

const db = require('../lib/db');
const { requireOwnerOnly } = require('../middleware/adminPermissions');
const {
  formatFileRow,
  formatBytes,
  getCanvasSizeBytes,
  canvasExists,
  loadCanvasMetaMap,
  deleteFileCompletely,
  deleteVersionFile,
  deleteAssetFile,
  scanOrphans,
  findDuplicateAssets,
  findUnusedAssets,
  streamUserExportZip,
  versionPath,
  canvasPath,
  readCanvas,
} = require('../lib/contentAdmin');

const router = express.Router();

/** Read the current time for admin content. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Compute share url. */
function shareUrl(token) {
  const base = (process.env.MAGIC_LINK_BASE_URL || 'http://localhost:3001').replace(/\/$/, '');
  return `${base}/shared/${token}`;
}

/** Compute share active. */
function shareActive(share) {
  if (share.expires_at) {
    const expired = new Date(share.expires_at.replace(' ', 'T') + 'Z') < new Date();
    if (expired) return false;
  }
  return true;
}

// ── GET /admin/content/files ──────────────────────────────────────────────────

router.get('/files', /** Handle GET /files requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const q = (req.query.q || '').trim().toLowerCase();
    const owner = (req.query.owner || '').trim();
    const flagged = req.query.flagged;
    const hidden = req.query.hidden;
    const from = (req.query.from || '').trim();
    const to = (req.query.to || '').trim();
    const sort = req.query.sort || 'updated_at';
    const order = (req.query.order || 'desc').toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const allowedSort = { updated_at: 'f.updated_at', created_at: 'f.created_at', name: 'f.name' };
    const sortCol = allowedSort[sort] || allowedSort.updated_at;

    let sql = `
      SELECT f.*, u.email AS owner_email, u.name AS owner_name,
        (SELECT COUNT(*)::int FROM shares WHERE file_id = f.id) AS share_count,
        (SELECT COUNT(*)::int FROM comments WHERE file_id = f.id) AS comment_count,
        (SELECT COUNT(*)::int FROM versions WHERE file_id = f.id) AS version_count
      FROM files f
      LEFT JOIN users u ON u.id = f.owner_id
      WHERE 1=1`;
    const params = [];

    if (q) {
      sql += ` AND (LOWER(f.name) LIKE ? OR f.id LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(COALESCE(u.name, '')) LIKE ?)`;
      const like = `%${q}%`;
      params.push(like, `%${q}%`, like, like);
    }
    if (owner) {
      sql += ` AND (f.owner_id = ? OR LOWER(u.email) LIKE ?)`;
      params.push(owner, `%${owner.toLowerCase()}%`);
    }
    if (flagged === '1' || flagged === 'true') sql += ` AND f.flagged = 1`;
    if (flagged === '0' || flagged === 'false') sql += ` AND COALESCE(f.flagged, 0) = 0`;
    if (hidden === '1' || hidden === 'true') sql += ` AND f.hidden = 1`;
    if (hidden === '0' || hidden === 'false') sql += ` AND COALESCE(f.hidden, 0) = 0`;
    if (from) { sql += ` AND f.created_at >= ?`; params.push(from); }
    if (to) { sql += ` AND f.created_at <= ?`; params.push(to + ' 23:59:59'); }

    sql += ` ORDER BY ${sortCol} ${order} LIMIT 300`;

    const rows = await db.all(sql, params);
    const metaMap = await loadCanvasMetaMap(rows.map(/** Select r.id. */ r => r.id));
    const files = await Promise.all(rows.map(/** Format file row. */ async function (r) {
      return formatFileRow(r, {
        canvas_bytes: await getCanvasSizeBytes(r.id, metaMap),
        canvas_missing: !(await canvasExists(r.id, metaMap)),
      });
    }));

    if (req.query.min_bytes || req.query.max_bytes) {
      const minB = req.query.min_bytes ? parseInt(req.query.min_bytes, 10) : 0;
      const maxB = req.query.max_bytes ? parseInt(req.query.max_bytes, 10) : Infinity;
      return res.json({
        files: files.filter(/** Complete files.filter. */ f => f.canvas_bytes >= minB && f.canvas_bytes <= maxB),
      });
    }

    res.json({ files });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /admin/content/orphans ────────────────────────────────────────────────

router.get('/orphans', /** Handle GET /orphans requests. Writes the HTTP response. */ async (_req, res) => {
  try {
    const data = await scanOrphans();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /admin/content/orphans/cleanup ───────────────────────────────────────

router.post('/orphans/cleanup', requireOwnerOnly, /** Handle POST /orphans/cleanup requests. Accesses database state and accesses filesystem data and writes the HTTP response. */ async (req, res) => {
  const { kinds } = req.body || {};
  const allowed = new Set(['missing_canvas', 'disk_only', 'broken_team_links', 'missing_asset_files']);
  const selected = Array.isArray(kinds) && kinds.length
    ? kinds.filter(/** Check membership in allowed. */ k => allowed.has(k))
    : ['missing_canvas', 'disk_only', 'broken_team_links', 'missing_asset_files'];

  try {
    const orphans = await scanOrphans();
    const result = { deleted_files: 0, deleted_disk: 0, deleted_links: 0, deleted_assets: 0 };

    if (selected.includes('missing_canvas')) {
      for (const row of orphans.missing_canvas) {
        await deleteFileCompletely(row.file_id);
        result.deleted_files++;
      }
    }

    if (selected.includes('disk_only')) {
      for (const row of orphans.disk_only) {
        try {
          const fp = canvasPath(row.file_id);
          if (fs.existsSync(fp)) fs.unlinkSync(fp);
          result.deleted_disk++;
        } catch (_) {}
      }
    }

    if (selected.includes('broken_team_links')) {
      for (const row of orphans.broken_team_links) {
        await db.run(`DELETE FROM team_files WHERE id = ?`, [row.link_id]);
        result.deleted_links++;
      }
    }

    if (selected.includes('missing_asset_files')) {
      for (const row of orphans.missing_asset_files) {
        await db.run(`DELETE FROM assets WHERE id = ?`, [row.asset_id]);
        result.deleted_assets++;
      }
    }

    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /admin/content/assets ─────────────────────────────────────────────────

router.get('/assets', /** Handle GET /assets requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const q = (req.query.q || '').trim().toLowerCase();
    let sql = `
      SELECT a.*, u.email AS owner_email, u.name AS owner_name
      FROM assets a
      LEFT JOIN users u ON u.id = a.owner_id
      WHERE 1=1`;
    const params = [];
    if (q) {
      sql += ` AND (LOWER(a.name) LIKE ? OR LOWER(a.filename) LIKE ? OR LOWER(u.email) LIKE ? OR a.id LIKE ?)`;
      const like = `%${q}%`;
      params.push(like, like, like, `%${q}%`);
    }
    sql += ` ORDER BY a.created_at DESC LIMIT 500`;
    const rows = await db.all(sql, params);
    res.json({
      assets: rows.map(/** Build a result with size_label, file_missing. */ a => ({
        ...a,
        size_label: formatBytes(a.size),
        file_missing: !require('../lib/contentAdmin').assetFileExists(a.filename),
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /admin/content/assets/duplicates ──────────────────────────────────────

router.get('/assets/duplicates', /** Handle GET /assets/duplicates requests. Writes the HTTP response. */ async (_req, res) => {
  try {
    const duplicates = await findDuplicateAssets();
    res.json({ duplicates });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── POST /admin/content/assets/purge-unused ───────────────────────────────────

router.post('/assets/purge-unused', requireOwnerOnly, /** Handle POST /assets/purge-unused requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const dryRun = !!(req.body && req.body.dry_run);
  try {
    const unused = await findUnusedAssets();
    if (dryRun) {
      return res.json({ dry_run: true, count: unused.length, assets: unused.slice(0, 100) });
    }

    let purged = 0;
    for (const a of unused) {
      try { deleteAssetFile(a.filename); } catch (_) {}
      await db.run(`DELETE FROM assets WHERE id = ?`, [a.id]);
      purged++;
    }
    res.json({ ok: true, purged });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /admin/content/shares ─────────────────────────────────────────────────

router.get('/shares', /** Handle GET /shares requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const q = (req.query.q || '').trim().toLowerCase();
    const activeOnly = req.query.active !== '0' && req.query.active !== 'false';

    let sql = `
      SELECT s.*, f.name AS file_name, f.owner_id, f.hidden AS file_hidden, f.flagged AS file_flagged,
             u.email AS owner_email
      FROM shares s
      JOIN files f ON f.id = s.file_id
      LEFT JOIN users u ON u.id = f.owner_id
      WHERE 1=1`;
    const params = [];
    if (q) {
      sql += ` AND (LOWER(f.name) LIKE ? OR s.token LIKE ? OR LOWER(u.email) LIKE ? OR s.id LIKE ?)`;
      const like = `%${q}%`;
      params.push(like, `%${q}%`, like, `%${q}%`);
    }
    sql += ` ORDER BY s.created_at DESC LIMIT 500`;

    const rows = await db.all(sql, params);
    let shares = rows.map(/** Build a result with id, file_id, file_name, owner_email, token, role. */ s => ({
      id: s.id,
      file_id: s.file_id,
      file_name: s.file_name,
      owner_email: s.owner_email,
      token: s.token,
      role: s.role,
      label: s.label || null,
      created_at: s.created_at,
      expires_at: s.expires_at || null,
      url: shareUrl(s.token),
      active: shareActive(s),
      file_hidden: !!s.file_hidden,
      file_flagged: !!s.file_flagged,
    }));

    if (activeOnly) shares = shares.filter(/** Select s.active. */ s => s.active);

    res.json({ shares });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── PATCH /admin/content/shares/:id ─────────────────────────────────────────

router.patch('/shares/:id', /** Handle PATCH /shares/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { role, expires_at } = req.body || {};
  if (role !== undefined && !['viewer', 'editor', 'commenter', 'suggester'].includes(role)) {
    return res.status(400).json({ error: 'role must be viewer, commenter, suggester, or editor' });
  }

  try {
    const share = await db.get(`SELECT * FROM shares WHERE id = ?`, [req.params.id]);
    if (!share) return res.status(404).json({ error: 'Share not found' });

    const updates = [];
    const params = [];
    if (role !== undefined) { updates.push('role = ?'); params.push(role); }
    if (expires_at !== undefined) { updates.push('expires_at = ?'); params.push(expires_at || null); }
    if (!updates.length) return res.status(400).json({ error: 'No fields to update' });

    params.push(req.params.id);
    await db.run(`UPDATE shares SET ${updates.join(', ')} WHERE id = ?`, params);

    const updated = await db.get(`
      SELECT s.*, f.name AS file_name FROM shares s JOIN files f ON f.id = s.file_id WHERE s.id = ?`,
      [req.params.id]);
    res.json({
      share: {
        ...updated,
        url: shareUrl(updated.token),
        active: shareActive(updated),
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE /admin/content/shares/:id ──────────────────────────────────────────

router.delete('/shares/:id', /** Handle DELETE /shares/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const share = await db.get(`SELECT id FROM shares WHERE id = ?`, [req.params.id]);
    if (!share) return res.status(404).json({ error: 'Share not found' });
    await db.run(`DELETE FROM shares WHERE id = ?`, [share.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /admin/content/comments ─────────────────────────────────────────────────

router.get('/comments', /** Handle GET /comments requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const q = (req.query.q || '').trim().toLowerCase();
    const resolved = req.query.resolved;
    const fileId = (req.query.file_id || '').trim();

    let sql = `
      SELECT c.*, u.name AS author_name, u.email AS author_email, f.name AS file_name
      FROM comments c
      JOIN users u ON u.id = c.author_id
      JOIN files f ON f.id = c.file_id
      WHERE 1=1`;
    const params = [];

    if (q) {
      sql += ` AND (LOWER(c.content) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(f.name) LIKE ?)`;
      const like = `%${q}%`;
      params.push(like, like, like);
    }
    if (fileId) { sql += ` AND c.file_id = ?`; params.push(fileId); }
    if (resolved === '1' || resolved === 'true') sql += ` AND c.resolved = 1`;
    if (resolved === '0' || resolved === 'false') sql += ` AND COALESCE(c.resolved, 0) = 0`;

    sql += ` ORDER BY c.created_at DESC LIMIT 500`;

    const rows = await db.all(sql, params);
    res.json({
      comments: rows.map(/** Build a result with id, file_id, file_name, author_id, author_name, author_email. */ c => ({
        id: c.id,
        file_id: c.file_id,
        file_name: c.file_name,
        author_id: c.author_id,
        author_name: c.author_name,
        author_email: c.author_email,
        parent_id: c.parent_id || null,
        content: c.content,
        resolved: !!c.resolved,
        resolved_at: c.resolved_at || null,
        created_at: c.created_at,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── PATCH /admin/content/comments/:id ─────────────────────────────────────────

router.patch('/comments/:id', /** Handle PATCH /comments/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { resolved, content } = req.body || {};
  try {
    const comment = await db.get(`SELECT * FROM comments WHERE id = ?`, [req.params.id]);
    if (!comment) return res.status(404).json({ error: 'Comment not found' });

    const updates = [];
    const params = [];
    if (content !== undefined) {
      updates.push('content = ?');
      params.push(String(content).trim());
      updates.push('updated_at = ?');
      params.push(now());
    }
    if (resolved !== undefined) {
      updates.push('resolved = ?');
      params.push(resolved ? 1 : 0);
      updates.push('resolved_at = ?');
      params.push(resolved ? now() : null);
    }
    if (!updates.length) return res.status(400).json({ error: 'No fields to update' });

    params.push(req.params.id);
    await db.run(`UPDATE comments SET ${updates.join(', ')} WHERE id = ?`, params);

    const updated = await db.get(`SELECT * FROM comments WHERE id = ?`, [req.params.id]);
    res.json({ comment: { ...updated, resolved: !!updated.resolved } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE /admin/content/comments/:id ────────────────────────────────────────

router.delete('/comments/:id', /** Handle DELETE /comments/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const comment = await db.get(`SELECT id FROM comments WHERE id = ?`, [req.params.id]);
    if (!comment) return res.status(404).json({ error: 'Comment not found' });
    await db.run(`DELETE FROM comments WHERE id = ?`, [comment.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Library community moderation ──────────────────────────────────────────────

const CREATION_STATUSES = ['pending', 'published', 'rejected', 'removed'];

// GET /admin/content/creations?q=&status=&author=
router.get('/creations', /** Handle GET /creations requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const q = (req.query.q || '').trim().toLowerCase();
    const status = (req.query.status || '').trim();
    const author = (req.query.author || '').trim();

    let sql = `
      SELECT c.id, c.author_id, c.title, c.description, c.category, c.status, c.visibility,
             c.source_type, c.cover_url, c.likes_count, c.saves_count, c.comments_count,
             c.views_count, c.uses_count, c.remixes_count, c.created_at, c.published_at,
             u.email AS author_email, u.name AS author_name, u.username AS author_username
      FROM creations c
      LEFT JOIN users u ON u.id = c.author_id
      WHERE 1=1`;
    const params = [];

    if (q) {
      sql += ` AND (LOWER(c.title) LIKE ? OR LOWER(c.description) LIKE ? OR c.id LIKE ?
                    OR LOWER(COALESCE(u.username, '')) LIKE ? OR LOWER(COALESCE(u.email, '')) LIKE ?)`;
      const like = `%${q}%`;
      params.push(like, like, `%${q}%`, like, like);
    }
    if (status && CREATION_STATUSES.includes(status)) {
      sql += ` AND c.status = ?`;
      params.push(status);
    }
    if (author) {
      sql += ` AND (c.author_id = ? OR LOWER(COALESCE(u.email, '')) LIKE ? OR LOWER(COALESCE(u.username, '')) LIKE ?)`;
      params.push(author, `%${author.toLowerCase()}%`, `%${author.toLowerCase()}%`);
    }

    sql += ` ORDER BY COALESCE(c.published_at, c.created_at) DESC LIMIT 300`;

    const rows = await db.all(sql, params);
    res.json({
      creations: rows.map(/** Build a result with author_username, removed. */ c => ({
        ...c,
        author_username: c.author_username || null,
        removed: c.status === 'removed',
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /admin/content/creations/comments/:id — hide/unhide a community comment
router.patch('/creations/comments/:id', /** Handle PATCH /creations/comments/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { hidden } = req.body || {};
  if (hidden === undefined) return res.status(400).json({ error: 'hidden is required' });

  try {
    const comment = await db.get(
      `SELECT id, creation_id, hidden FROM creation_comments WHERE id = ?`,
      [req.params.id]
    );
    if (!comment) return res.status(404).json({ error: 'Comment not found' });

    const nextHidden = hidden ? 1 : 0;
    if (nextHidden === (comment.hidden ? 1 : 0)) {
      return res.json({ ok: true, hidden: !!nextHidden, unchanged: true });
    }

    await db.run(`UPDATE creation_comments SET hidden = ? WHERE id = ?`, [nextHidden, comment.id]);
    await db.run(
      nextHidden
        ? `UPDATE creations SET comments_count = GREATEST(comments_count - 1, 0) WHERE id = ?`
        : `UPDATE creations SET comments_count = comments_count + 1 WHERE id = ?`,
      [comment.creation_id]
    );
    res.json({ ok: true, hidden: !!nextHidden });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /admin/content/creations/:id — soft-remove / restore / relist
router.patch('/creations/:id', /** Handle PATCH /creations/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { status, visibility } = req.body || {};
  if (status === undefined && visibility === undefined) {
    return res.status(400).json({ error: 'No fields to update' });
  }
  if (status !== undefined && !CREATION_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of ${CREATION_STATUSES.join(', ')}` });
  }
  if (visibility !== undefined && !['public', 'unlisted'].includes(visibility)) {
    return res.status(400).json({ error: 'visibility must be public or unlisted' });
  }

  try {
    const row = await db.get(`SELECT id FROM creations WHERE id = ?`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Creation not found' });

    const updates = [];
    const params = [];
    if (status !== undefined) { updates.push('status = ?'); params.push(status); }
    if (visibility !== undefined) { updates.push('visibility = ?'); params.push(visibility); }
    updates.push('updated_at = ?');
    params.push(now(), row.id);

    await db.run(`UPDATE creations SET ${updates.join(', ')} WHERE id = ?`, params);

    const updated = await db.get(
      `SELECT id, title, status, visibility, updated_at FROM creations WHERE id = ?`,
      [row.id]
    );
    res.json({ creation: { ...updated, removed: updated.status === 'removed' } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /admin/content/export ─────────────────────────────────────────────────

router.get('/export', requireOwnerOnly, /** Handle GET /export requests. Writes the HTTP response. */ async (req, res) => {
  const userId = (req.query.user_id || '').trim();
  if (!userId) return res.status(400).json({ error: 'user_id query parameter required' });

  try {
    await streamUserExportZip(userId, res);
  } catch (err) {
    if (!res.headersSent) {
      res.status(err.status || 500).json({ error: err.message });
    }
  }
});

// ── GET /admin/content/files/:id/versions ─────────────────────────────────────

router.get('/files/:id/versions', /** Handle GET /files/:id/versions requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (['orphans', 'assets', 'shares', 'comments', 'export', 'creations'].includes(req.params.id)) {
    return res.status(404).json({ error: 'Not found' });
  }
  try {
    const file = await db.get(`SELECT id, name FROM files WHERE id = ?`, [req.params.id]);
    if (!file) return res.status(404).json({ error: 'File not found' });

    const versions = await db.all(`
      SELECT v.*, u.name AS author_name, u.email AS author_email
      FROM versions v
      LEFT JOIN users u ON u.id = v.created_by
      WHERE v.file_id = ?
      ORDER BY v.created_at DESC`, [file.id]);

    res.json({
      file: { id: file.id, name: file.name },
      versions: versions.map(/** Build a result with id, label, description, created_by, author_name, author_email. Accesses filesystem data. */ v => ({
        id: v.id,
        label: v.label || null,
        description: v.description || null,
        created_by: v.created_by,
        author_name: v.author_name,
        author_email: v.author_email,
        created_at: v.created_at,
        is_auto: !!v.is_auto,
        snapshot_exists: fs.existsSync(versionPath(v.id)),
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /admin/content/files/:id/versions/:vId ────────────────────────────────

router.get('/files/:id/versions/:vId', /** Handle GET /files/:id/versions/:vId requests. Accesses database state and accesses filesystem data and writes the HTTP response. */ async (req, res) => {
  try {
    const version = await db.get(`
      SELECT v.*, u.name AS author_name, u.email AS author_email
      FROM versions v
      LEFT JOIN users u ON u.id = v.created_by
      WHERE v.id = ? AND v.file_id = ?`, [req.params.vId, req.params.id]);
    if (!version) return res.status(404).json({ error: 'Version not found' });

    const includeData = req.query.data === '1' || req.query.data === 'true';
    let data = null;
    if (includeData && fs.existsSync(versionPath(version.id))) {
      try { data = JSON.parse(fs.readFileSync(versionPath(version.id), 'utf8')); } catch (_) {}
    }

    res.json({
      version: {
        id: version.id,
        file_id: version.file_id,
        label: version.label,
        description: version.description,
        created_by: version.created_by,
        author_name: version.author_name,
        author_email: version.author_email,
        created_at: version.created_at,
        is_auto: !!version.is_auto,
        data,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET /admin/content/files/:id ──────────────────────────────────────────────

router.get('/files/:id', /** Handle GET /files/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (['orphans', 'assets', 'shares', 'comments', 'export', 'creations'].includes(req.params.id)) {
    return res.status(404).json({ error: 'Not found' });
  }
  try {
    const row = await db.get(`
      SELECT f.*, u.email AS owner_email, u.name AS owner_name
      FROM files f
      LEFT JOIN users u ON u.id = f.owner_id
      WHERE f.id = ?`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'File not found' });

    const [shares, comments, versions] = await Promise.all([
      db.all(`SELECT * FROM shares WHERE file_id = ? ORDER BY created_at DESC`, [row.id]),
      db.all(`SELECT COUNT(*)::int AS n FROM comments WHERE file_id = ?`, [row.id]),
      db.all(`SELECT COUNT(*)::int AS n FROM versions WHERE file_id = ?`, [row.id]),
    ]);

    const canvasData = await readCanvas(row.id);
    const metaMap = await loadCanvasMetaMap([row.id]);
    res.json({
      file: formatFileRow(row, {
        canvas_bytes: await getCanvasSizeBytes(row.id, metaMap),
        canvas_missing: !(await canvasExists(row.id, metaMap)),
        share_count: shares.length,
        comment_count: comments[0]?.n || 0,
        version_count: versions[0]?.n || 0,
      }),
      shares: shares.map(/** Build a result with id, role, token, url, created_at, expires_at. */ s => ({
        id: s.id, role: s.role, token: s.token, url: shareUrl(s.token),
        created_at: s.created_at, expires_at: s.expires_at, active: shareActive(s),
      })),
      canvas_preview: canvasData ? { page_count: (canvasData.pages || []).length } : null,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── PATCH /admin/content/files/:id ────────────────────────────────────────────

router.patch('/files/:id', /** Handle PATCH /files/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const file = await db.get(`SELECT id FROM files WHERE id = ?`, [req.params.id]);
    if (!file) return res.status(404).json({ error: 'File not found' });

    const { flagged, hidden, moderation_note, name } = req.body || {};
    const updates = [];
    const params = [];

    if (name !== undefined) { updates.push('name = ?'); params.push(String(name).trim()); }
    if (flagged !== undefined) { updates.push('flagged = ?'); params.push(flagged ? 1 : 0); }
    if (hidden !== undefined) { updates.push('hidden = ?'); params.push(hidden ? 1 : 0); }
    if (moderation_note !== undefined) { updates.push('moderation_note = ?'); params.push(moderation_note || null); }

    if (!updates.length) return res.status(400).json({ error: 'No fields to update' });

    updates.push('updated_at = ?');
    params.push(now(), req.params.id);
    await db.run(`UPDATE files SET ${updates.join(', ')} WHERE id = ?`, params);

    const updated = await db.get(`SELECT * FROM files WHERE id = ?`, [req.params.id]);
    const metaMap = await loadCanvasMetaMap([updated.id]);
    res.json({ file: formatFileRow(updated, { canvas_bytes: await getCanvasSizeBytes(updated.id, metaMap) }) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DELETE /admin/content/files/:id ─────────────────────────────────────────────

router.delete('/files/:id', requireOwnerOnly, /** Handle DELETE /files/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const file = await db.get(`SELECT id FROM files WHERE id = ?`, [req.params.id]);
    if (!file) return res.status(404).json({ error: 'File not found' });
    await deleteFileCompletely(file.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
