/**
 * routes/notifications.js — more Backend
 *
 * GET    /notifications             — list notifications for current user
 * POST   /notifications/read        — mark all as read
 * PATCH  /notifications/:id/read    — mark one as read
 * DELETE /notifications/:id         — delete a notification
 *
 * FIX #8: Replaced the hardcoded LIMIT 50 with cursor-based pagination so
 * active users never silently lose older notifications.
 *
 * Pagination: pass ?limit=N&before=<created_at> to page backwards.
 *   - limit: 1–100, default 50
 *   - before: ISO/SQLite datetime string; returns only notifications older than this
 * Response includes `has_more` so the client knows when to stop.
 */

const express = require('express');
const { v4: uuidv4 } = require('uuid');

const db              = require('../lib/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const MAX_LIMIT     = 100;
const DEFAULT_LIMIT = 50;

/** Read the current time for notifications. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Format notification. Returns an object containing id, type, payload, read, created_at, read_at. */
function formatNotification(row) {
  return {
    id:         row.id,
    type:       row.type,
    payload:    typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload,
    read:       !!row.read,
    created_at: row.created_at,
    read_at:    row.read_at || null,
  };
}

// ── GET /notifications ────────────────────────────────────────────────────────

router.get('/', /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { unread_only, before } = req.query;

  // Parse and clamp limit
  let limit = parseInt(req.query.limit, 10);
  if (!limit || limit < 1) limit = DEFAULT_LIMIT;
  if (limit > MAX_LIMIT)   limit = MAX_LIMIT;

  // Fetch limit+1 rows so we can set has_more without a second COUNT query
  const fetchLimit = limit + 1;

  let rows;
  const baseParams = [req.user.id];

  if (unread_only === 'true') {
    if (before) {
      rows = await db.all(
        `SELECT * FROM notifications
         WHERE user_id = ? AND read = 0 AND created_at < ?
         ORDER BY created_at DESC LIMIT ?`,
        [req.user.id, before, fetchLimit]
      );
    } else {
      rows = await db.all(
        `SELECT * FROM notifications
         WHERE user_id = ? AND read = 0
         ORDER BY created_at DESC LIMIT ?`,
        [req.user.id, fetchLimit]
      );
    }
  } else {
    if (before) {
      rows = await db.all(
        `SELECT * FROM notifications
         WHERE user_id = ? AND created_at < ?
         ORDER BY created_at DESC LIMIT ?`,
        [req.user.id, before, fetchLimit]
      );
    } else {
      rows = await db.all(
        `SELECT * FROM notifications
         WHERE user_id = ?
         ORDER BY created_at DESC LIMIT ?`,
        [req.user.id, fetchLimit]
      );
    }
  }

  const has_more = rows.length > limit;
  if (has_more) rows = rows.slice(0, limit);

  const unreadCount = await db.get(
    `SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND read = 0`,
    [req.user.id]
  );

  res.json({
    notifications: rows.map(formatNotification),
    unread_count:  unreadCount.count,
    has_more,
    // Cursor for the next page: the created_at of the last returned row
    next_before: has_more && rows.length > 0 ? rows[rows.length - 1].created_at : null,
  });
});

// ── POST /notifications/read (mark all read) ──────────────────────────────────

router.post('/read', /** Handle POST /read requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  await db.run(
    `UPDATE notifications SET read = 1, read_at = ? WHERE user_id = ? AND read = 0`,
    [now(), req.user.id]
  );
  res.json({ ok: true });
});

// ── PATCH /notifications/:id/read ────────────────────────────────────────────

router.patch('/:id/read', /** Handle PATCH /:id/read requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const n = await db.get(
    `SELECT * FROM notifications WHERE id = ? AND user_id = ?`,
    [req.params.id, req.user.id]
  );
  if (!n) return res.status(404).json({ error: 'Notification not found' });

  await db.run(`UPDATE notifications SET read = 1, read_at = ? WHERE id = ?`, [now(), n.id]);
  res.json({ ok: true });
});

// ── DELETE /notifications/:id ─────────────────────────────────────────────────

router.delete('/:id', /** Handle DELETE /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const n = await db.get(
    `SELECT * FROM notifications WHERE id = ? AND user_id = ?`,
    [req.params.id, req.user.id]
  );
  if (!n) return res.status(404).json({ error: 'Notification not found' });

  await db.run(`DELETE FROM notifications WHERE id = ?`, [n.id]);
  res.json({ ok: true });
});

// ── Internal helper — create a notification and push via WS ──────────────────

/** Create notification. Returns id. Accesses database state. */
async function createNotification(userId, type, payload) {
  const id = uuidv4();
  const ts = now();

  await db.run(
    `INSERT INTO notifications (id, user_id, type, payload, read, created_at) VALUES (?, ?, ?, ?, 0, ?)`,
    [id, userId, type, JSON.stringify(payload), ts]
  );

  if (global.wsRelay) {
    global.wsRelay.notifyUser(userId, {
      type: 'notification:new',
      notification: formatNotification({ id, type, payload: JSON.stringify(payload), read: 0, created_at: ts }),
    });
  }

  return id;
}

module.exports = router;
module.exports.createNotification = createNotification;