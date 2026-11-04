/**
 * routes/shares.js — more Backend
 *
 * POST   /files/:id/shares          — create a share link
 * GET    /files/:id/shares          — list all share links for a file
 * DELETE /files/:id/shares/:shareId — revoke a share link
 * GET    /shared/:token             — view a shared file (no auth required)
 */

const express = require('express');
const crypto  = require('crypto');
const { v4: uuidv4 } = require('uuid');

const db                          = require('../lib/db');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { readCanvas }              = require('../lib/canvas');
const { sendShareLinkEmail }      = require('../lib/mailer');

const router = express.Router({ mergeParams: true });

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Read the current time for shares. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Generate token. Returns a string representation. */
function generateToken() {
  return crypto.randomBytes(24).toString('base64url'); // URL-safe, 32 chars
}

/** Format share. Returns an object containing id, file_id, token, role, label, created_at. */
function formatShare(row) {
  return {
    id:         row.id,
    file_id:    row.file_id,
    token:      row.token,
    role:       row.role,        // 'viewer' | 'editor'
    label:      row.label || null,
    created_at: row.created_at,
    expires_at: row.expires_at || null,
    url:        shareUrl(row.token),
  };
}

/** Compute share url. */
function shareUrl(token) {
  const base = (process.env.MAGIC_LINK_BASE_URL || 'http://localhost:3001').replace(/\/$/, '');
  return `${base}/shared.html?token=${token}`;
}

// ── POST /files/:id/shares ────────────────────────────────────────────────────

router.post('/', requireAuth, /** Handle POST / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [req.params.id]);
  if (!file) return res.status(404).json({ error: 'File not found' });
  if (file.owner_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

  const { role = 'viewer', label, expires_in_days } = req.body;

  if (!['viewer', 'editor', 'commenter', 'suggester'].includes(role)) {
    return res.status(400).json({ error: 'role must be viewer, commenter, suggester, or editor' });
  }

  const id    = uuidv4();
  const token = generateToken();
  const ts    = now();
  const expiresAt = expires_in_days
    ? new Date(Date.now() + expires_in_days * 86400000).toISOString().replace('T', ' ').replace('Z', '')
    : null;

  await db.run(
    `INSERT INTO shares (id, file_id, token, role, label, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, file.id, token, role, label || null, ts, expiresAt]
  );

  const share = await db.get(`SELECT * FROM shares WHERE id = ?`, [id]);
  res.status(201).json({ share: formatShare(share) });
});

// ── GET /files/:id/shares ─────────────────────────────────────────────────────

router.get('/', requireAuth, /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [req.params.id]);
  if (!file) return res.status(404).json({ error: 'File not found' });
  if (file.owner_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

  const shares = await db.all(`SELECT * FROM shares WHERE file_id = ? ORDER BY created_at DESC`, [file.id]);
  res.json({ shares: shares.map(formatShare) });
});

// ── DELETE /files/:id/shares/:shareId ────────────────────────────────────────

router.delete('/:shareId', requireAuth, /** Handle DELETE /:shareId requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [req.params.id]);
  if (!file) return res.status(404).json({ error: 'File not found' });
  if (file.owner_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

  const share = await db.get(`SELECT * FROM shares WHERE id = ? AND file_id = ?`, [req.params.shareId, file.id]);
  if (!share) return res.status(404).json({ error: 'Share not found' });

  await db.run(`DELETE FROM shares WHERE id = ?`, [share.id]);
  res.json({ ok: true });
});

// ── POST /files/:id/invites ───────────────────────────────────────────────────
// Creates a share link and emails it directly to the recipient.

router.post('/invites', requireAuth, /** Handle POST /invites requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [req.params.id]);
  if (!file) return res.status(404).json({ error: 'File not found' });
  if (file.owner_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

  const { email, role = 'viewer' } = req.body;
  if (!email || !email.includes('@')) return res.status(400).json({ error: 'email is required' });
  if (!['viewer', 'editor', 'commenter', 'suggester'].includes(role)) return res.status(400).json({ error: 'role must be viewer, commenter, suggester, or editor' });

  const normalised = email.toLowerCase().trim();
  const id         = uuidv4();
  const token      = generateToken();
  const ts         = now();
  const label      = `Invite for ${normalised}`;

  await db.run(
    `INSERT INTO shares (id, file_id, token, role, label, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, file.id, token, role, label, ts, null]
  );

  const share = await db.get(`SELECT * FROM shares WHERE id = ?`, [id]);
  const url   = shareUrl(token);

  const senderName = req.user.name || req.user.email || 'Someone';
  const fileName   = file.name || 'Untitled';

  await sendShareLinkEmail(normalised, senderName, fileName, url);

  res.status(201).json({ share: formatShare(share), emailed: true });
});

module.exports = router;