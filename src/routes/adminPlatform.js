/**
 * routes/adminPlatform.js — Registration policy, invite codes, recovery queue
 */

'use strict';

const express = require('express');
const crypto  = require('crypto');
const { v4: uuidv4 } = require('uuid');

const db = require('../lib/db');
const { getRegistrationSettings, saveRegistrationSettings } = require('../lib/platformSettings');
const { sendMagicLink } = require('../lib/mailer');

const router = express.Router();

/** Read the current time for admin platform. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Hash token. Returns the result of crypto.createHash.update.digest. */
function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

// GET /admin/platform/registration
router.get('/registration', /** Handle GET /registration requests. Writes the HTTP response. */ async (_req, res) => {
  try {
    const settings = await getRegistrationSettings();
    res.json({ settings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /admin/platform/registration
router.patch('/registration', /** Handle PATCH /registration requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const settings = await saveRegistrationSettings(req.body || {});
    res.json({ settings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /admin/platform/invite-codes
router.get('/invite-codes', /** Handle GET /invite-codes requests. Accesses database state and writes the HTTP response. */ async (_req, res) => {
  try {
    const codes = await db.all(
      `SELECT id, code, label, max_uses, uses, expires_at, revoked_at, created_at
       FROM invite_codes ORDER BY created_at DESC LIMIT 200`
    );
    res.json({ codes });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /admin/platform/invite-codes
router.post('/invite-codes', /** Handle POST /invite-codes requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const { label, max_uses, expires_at, code: customCode } = req.body || {};
    const code = customCode
      ? String(customCode).trim()
      : 'INV-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    if (!code) return res.status(400).json({ error: 'code required' });

    const dup = await db.get(`SELECT id FROM invite_codes WHERE LOWER(code) = LOWER(?)`, [code]);
    if (dup) return res.status(409).json({ error: 'Code already exists' });

    const id = uuidv4();
    await db.run(
      `INSERT INTO invite_codes (id, code, label, created_by, max_uses, uses, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
      [
        id,
        code,
        label || null,
        req.user.id,
        Math.max(0, parseInt(max_uses, 10) || 1),
        expires_at || null,
        now(),
      ]
    );
    res.status(201).json({ id, code, label: label || null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /admin/platform/invite-codes/:id
router.delete('/invite-codes/:id', /** Handle DELETE /invite-codes/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    await db.run(`UPDATE invite_codes SET revoked_at = ? WHERE id = ?`, [now(), req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /admin/platform/recovery-requests?status=pending
router.get('/recovery-requests', /** Handle GET /recovery-requests requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const status = (req.query.status || '').trim().toLowerCase();
    let sql = `SELECT r.*, u.name AS user_name
               FROM account_recovery_requests r
               LEFT JOIN users u ON u.id = r.user_id
               WHERE 1=1`;
    const params = [];
    if (status && status !== 'all') {
      sql += ` AND r.status = ?`;
      params.push(status);
    }
    sql += ` ORDER BY r.created_at DESC LIMIT 200`;
    const rows = await db.all(sql, params);
    res.json({ requests: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /admin/platform/recovery-requests/:id/approve
router.post('/recovery-requests/:id/approve', /** Handle POST /recovery-requests/:id/approve requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await db.get(`SELECT * FROM account_recovery_requests WHERE id = ?`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Request not found' });
    if (row.status !== 'pending') return res.status(400).json({ error: 'Request already reviewed' });

    const user = row.user_id
      ? await db.get(`SELECT * FROM users WHERE id = ?`, [row.user_id])
      : await db.get(`SELECT * FROM users WHERE email = ?`, [row.email.toLowerCase()]);

    if (!user) {
      return res.status(404).json({ error: 'No user account found for this email' });
    }

    const raw     = crypto.randomBytes(32).toString('hex');
    const hash    = hashToken(raw);
    const tokenId = uuidv4();
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().replace('T', ' ').replace('Z', '');

    await db.run(`DELETE FROM magic_tokens WHERE user_id = ? AND used = 0`, [user.id]);
    await db.run(
      `INSERT INTO magic_tokens (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)`,
      [tokenId, user.id, hash, expires, now()]
    );

    const base = (process.env.MAGIC_LINK_BASE_URL || 'http://localhost:3001').replace(/\/$/, '');
    const link = user.password_hash
      ? `${base}/reset-password.html?token=${raw}&id=${tokenId}`
      : `${base}/auth/magic/verify?token=${raw}&id=${tokenId}`;

    try {
      await sendMagicLink(user.email, link);
    } catch (e) {
      console.log('[admin] Recovery link for', user.email, ':', link);
    }

    await db.run(
      `UPDATE account_recovery_requests
       SET status = 'approved', reviewed_by = ?, reviewed_at = ?, admin_note = ?, user_id = ?
       WHERE id = ?`,
      [req.user.id, now(), req.body?.note || null, user.id, row.id]
    );

    res.json({ ok: true, message: 'Recovery approved — sign-in link sent to user' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /admin/platform/recovery-requests/:id/reject
router.post('/recovery-requests/:id/reject', /** Handle POST /recovery-requests/:id/reject requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await db.get(`SELECT id, status FROM account_recovery_requests WHERE id = ?`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Request not found' });
    if (row.status !== 'pending') return res.status(400).json({ error: 'Request already reviewed' });

    await db.run(
      `UPDATE account_recovery_requests
       SET status = 'rejected', reviewed_by = ?, reviewed_at = ?, admin_note = ?
       WHERE id = ?`,
      [req.user.id, now(), req.body?.note || null, req.params.id]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
