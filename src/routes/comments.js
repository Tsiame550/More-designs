/**
 * routes/comments.js — more Backend
 *
 * GET    /files/:id/comments           — list all comments for a file
 * POST   /files/:id/comments           — create a new comment (with pin position)
 * PATCH  /files/:id/comments/:cId      — edit a comment
 * DELETE /files/:id/comments/:cId      — delete a comment
 * POST   /files/:id/comments/:cId/resolve   — resolve a comment thread
 * POST   /files/:id/comments/:cId/unresolve — unresolve a comment thread
 */

const express = require('express');
const { v4: uuidv4 } = require('uuid');

const db                            = require('../lib/db');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Read the current time for comments. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Format comment. Returns an object containing id, file_id, parent_id, content, pin_x, pin_y. */
function formatComment(row, author) {
  return {
    id:          row.id,
    file_id:     row.file_id,
    parent_id:   row.parent_id || null,
    content:     row.content,
    pin_x:       row.pin_x !== null ? row.pin_x : null,
    pin_y:       row.pin_y !== null ? row.pin_y : null,
    node_id:     row.node_id || null,
    resolved:    !!row.resolved,
    resolved_at: row.resolved_at || null,
    created_at:  row.created_at,
    updated_at:  row.updated_at || null,
    author: author ? {
      id:         author.id,
      name:       author.name,
      email:      author.email,
      avatar_url: author.avatar_url,
    } : null,
  };
}

/** Compute enrich comments. Returns a derived array. */
async function enrichComments(rows) {
  // Batch load all authors
  const userIds = [...new Set(rows.map(/** Select r.author id. */ r => r.author_id))];
  const users = {};
  await Promise.all(userIds.map(/** Complete userIds.map. Accesses database state. */ async id => {
    const u = await db.get(`SELECT id, name, email, avatar_url FROM users WHERE id = ?`, [id]);
    if (u) users[id] = u;
  }));
  return rows.map(/** Format comment. */ r => formatComment(r, users[r.author_id]));
}

/** Check whether access. Returns an object containing file, allowed. Accesses database state. */
async function canAccess(fileId, userId) {
  // Owner always has access
  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [fileId]);
  if (!file) return { file: null, allowed: false };
  if (file.hidden) return { file, allowed: false };
  if (file.owner_id === userId) return { file, allowed: true };

  // Check team membership: user must be a member of a team that has this file
  const teamAccess = await db.get(
    `SELECT tf.id FROM team_files tf
     JOIN team_members tm ON tm.team_id = tf.team_id
     WHERE tf.file_id = ? AND tm.user_id = ?
     LIMIT 1`,
    [fileId, userId]
  );
  if (teamAccess) return { file, allowed: true };

  return { file, allowed: false };
}

// ── GET /files/:id/comments ───────────────────────────────────────────────────

router.get('/', requireAuth, /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { file, allowed } = await canAccess(req.params.id, req.user.id);
  if (!file) return res.status(404).json({ error: 'File not found' });
  if (!allowed) return res.status(403).json({ error: 'Forbidden' });

  const { resolved } = req.query;
  let rows;

  if (resolved === 'true') {
    rows = await db.all(`SELECT * FROM comments WHERE file_id = ? AND resolved = 1 ORDER BY created_at ASC`, [file.id]);
  } else if (resolved === 'false') {
    rows = await db.all(`SELECT * FROM comments WHERE file_id = ? AND resolved = 0 ORDER BY created_at ASC`, [file.id]);
  } else {
    rows = await db.all(`SELECT * FROM comments WHERE file_id = ? ORDER BY created_at ASC`, [file.id]);
  }

  // Build threaded structure: top-level comments with replies nested
  const enriched = await enrichComments(rows);
  const topLevel = enriched.filter(/** Exclude c.parent id. */ c => !c.parent_id);
  const replies  = enriched.filter(/** Select c.parent id. */ c => c.parent_id);

  topLevel.forEach(/** Update c.replies from topLevel. */ c => {
    c.replies = replies.filter(/** Match r.parent id to c.id. */ r => r.parent_id === c.id);
  });

  res.json({ comments: topLevel });
});

// ── POST /files/:id/comments ──────────────────────────────────────────────────

router.post('/', requireAuth, /** Handle POST / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { file, allowed } = await canAccess(req.params.id, req.user.id);
  if (!file) return res.status(404).json({ error: 'File not found' });
  if (!allowed) return res.status(403).json({ error: 'Forbidden' });

  const { content, parent_id, pin_x, pin_y, node_id } = req.body;
  if (!content || !content.trim()) return res.status(400).json({ error: 'content is required' });

  // Validate parent exists and belongs to this file
  if (parent_id) {
    const parent = await db.get(`SELECT * FROM comments WHERE id = ? AND file_id = ?`, [parent_id, file.id]);
    if (!parent) return res.status(400).json({ error: 'Parent comment not found' });
  }

  const id = uuidv4();
  const ts = now();

  await db.run(
    `INSERT INTO comments (id, file_id, author_id, parent_id, content, pin_x, pin_y, node_id, resolved, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    [id, file.id, req.user.id, parent_id || null, content.trim(),
     pin_x ?? null, pin_y ?? null, node_id || null, ts]
  );

  const comment = await db.get(`SELECT * FROM comments WHERE id = ?`, [id]);
  const author  = await db.get(`SELECT id, name, email, avatar_url FROM users WHERE id = ?`, [req.user.id]);
  const formatted = formatComment(comment, author);
  formatted.replies = [];

  // Broadcast to WebSocket room if relay is running
  if (global.wsRelay) {
    global.wsRelay.broadcast(file.id, { type: 'comment:new', comment: formatted });
  }

  res.status(201).json({ comment: formatted });
});

// ── PATCH /files/:id/comments/:cId ───────────────────────────────────────────

router.patch('/:cId', requireAuth, /** Handle PATCH /:cId requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const comment = await db.get(`SELECT * FROM comments WHERE id = ? AND file_id = ?`, [req.params.cId, req.params.id]);
  if (!comment) return res.status(404).json({ error: 'Comment not found' });
  if (comment.author_id !== req.user.id) return res.status(403).json({ error: 'Only the author can edit a comment' });

  const { content } = req.body;
  if (!content || !content.trim()) return res.status(400).json({ error: 'content is required' });

  await db.run(`UPDATE comments SET content = ?, updated_at = ? WHERE id = ?`, [content.trim(), now(), comment.id]);

  const updated = await db.get(`SELECT * FROM comments WHERE id = ?`, [comment.id]);
  const author  = await db.get(`SELECT id, name, email, avatar_url FROM users WHERE id = ?`, [req.user.id]);
  res.json({ comment: formatComment(updated, author) });
});

// ── DELETE /files/:id/comments/:cId ──────────────────────────────────────────

router.delete('/:cId', requireAuth, /** Handle DELETE /:cId requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { file, allowed } = await canAccess(req.params.id, req.user.id);
  if (!file) return res.status(404).json({ error: 'File not found' });

  const comment = await db.get(`SELECT * FROM comments WHERE id = ? AND file_id = ?`, [req.params.cId, file.id]);
  if (!comment) return res.status(404).json({ error: 'Comment not found' });

  // Owner can delete any comment; author can delete their own
  if (file.owner_id !== req.user.id && comment.author_id !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  // Delete comment and all its replies
  await db.run(`DELETE FROM comments WHERE id = ? OR parent_id = ?`, [comment.id, comment.id]);

  if (global.wsRelay) {
    global.wsRelay.broadcast(file.id, { type: 'comment:deleted', comment_id: comment.id });
  }

  res.json({ ok: true });
});

// ── POST /files/:id/comments/:cId/resolve ────────────────────────────────────

router.post('/:cId/resolve', requireAuth, /** Handle POST /:cId/resolve requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { file, allowed } = await canAccess(req.params.id, req.user.id);
  if (!file) return res.status(404).json({ error: 'File not found' });
  if (!allowed) return res.status(403).json({ error: 'Forbidden' });

  const comment = await db.get(`SELECT * FROM comments WHERE id = ? AND file_id = ?`, [req.params.cId, file.id]);
  if (!comment) return res.status(404).json({ error: 'Comment not found' });

  await db.run(`UPDATE comments SET resolved = 1, resolved_at = ? WHERE id = ?`, [now(), comment.id]);

  if (global.wsRelay) {
    global.wsRelay.broadcast(file.id, { type: 'comment:resolved', comment_id: comment.id });
  }

  res.json({ ok: true });
});

// ── POST /files/:id/comments/:cId/unresolve ──────────────────────────────────

router.post('/:cId/unresolve', requireAuth, /** Handle POST /:cId/unresolve requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { file, allowed } = await canAccess(req.params.id, req.user.id);
  if (!file) return res.status(404).json({ error: 'File not found' });
  if (!allowed) return res.status(403).json({ error: 'Forbidden' });

  const comment = await db.get(`SELECT * FROM comments WHERE id = ? AND file_id = ?`, [req.params.cId, file.id]);
  if (!comment) return res.status(404).json({ error: 'Comment not found' });

  await db.run(`UPDATE comments SET resolved = 0, resolved_at = NULL WHERE id = ?`, [comment.id]);
  res.json({ ok: true });
});

module.exports = router;