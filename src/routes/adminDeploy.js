/**
 * routes/adminDeploy.js — Admin deploy history, credentials, limits, diagnostics
 */

'use strict';

const express = require('express');
const multer  = require('multer');
const fs      = require('fs');
const os      = require('os');

const db = require('../lib/db');
const { requireOwnerOnly } = require('../middleware/adminPermissions');
const { maskToken, maskMeta, executeDeploy } = require('../lib/deployEngine');
const { listProviderStatus, verifyProvider } = require('../lib/deployProviders');
const { getDeployLimits, saveDeployLimits, getUserDeployQuota } = require('../lib/deployLimits');

const router = express.Router();

const upload = multer({
  storage: multer.diskStorage({
    destination: /** Compute destination. Returns the result of cb. */ (_req, _file, cb) => cb(null, os.tmpdir()),
    filename: /** Compute filename. Returns the result of cb. */ (_req, file, cb) => cb(null, `more-admin-retry-${Date.now()}.zip`),
  }),
  limits: { fileSize: 50 * 1024 * 1024 },
});

/** Format history row. Returns an object containing id, user_id, user_email, user_name, user_plan, provider. */
function formatHistoryRow(row) {
  return {
    id: row.id,
    user_id: row.user_id,
    user_email: row.user_email || null,
    user_name: row.user_name || null,
    user_plan: row.user_plan || null,
    provider: row.provider,
    status: row.status,
    url: row.url || null,
    message: row.message || null,
    format: row.format || null,
    error_detail: row.error_detail || null,
    created_at: row.created_at,
  };
}

// GET /admin/deploy/providers
router.get('/providers', /** Handle GET /providers requests. Accesses database state and writes the HTTP response. */ async (_req, res) => {
  try {
    const counts = await db.all(`
      SELECT provider, status, COUNT(*)::int AS count
      FROM deploy_history
      GROUP BY provider, status
      ORDER BY provider, status
    `);
    const providers = listProviderStatus().map(/** Build a result with stats. */ p => ({
      ...p,
      stats: counts.filter(/** Match c.provider to p.id. */ c => c.provider === p.id),
    }));
    res.json({ providers });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /admin/deploy/providers/:provider/verify — smoke-test provider integration
router.post('/providers/:provider/verify', requireOwnerOnly, /** Handle POST /providers/:provider/verify requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const provider = (req.params.provider || '').toLowerCase();
    const meta = listProviderStatus().find(/** Match p.id to provider. */ p => p.id === provider);
    if (!meta) return res.status(404).json({ ok: false, message: 'Unknown provider' });
    const result = await verifyProvider(provider);
    res.json({ ok: result.ok, message: result.message, provider: meta.name });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

// GET /admin/deploy/limits
router.get('/limits', /** Handle GET /limits requests. Writes the HTTP response. */ async (_req, res) => {
  try {
    res.json({ limits: await getDeployLimits() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /admin/deploy/limits
router.patch('/limits', requireOwnerOnly, /** Handle PATCH /limits requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const { free, pro, team, window_hours } = req.body || {};
    const limits = await saveDeployLimits({
      ...(free != null ? { free: Math.max(0, parseInt(free, 10)) } : {}),
      ...(pro != null ? { pro: Math.max(0, parseInt(pro, 10)) } : {}),
      ...(team != null ? { team: Math.max(0, parseInt(team, 10)) } : {}),
      ...(window_hours != null ? { window_hours: Math.max(1, parseInt(window_hours, 10)) } : {}),
    });
    res.json({ limits });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /admin/deploy/history
router.get('/history', /** Handle GET /history requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const q = (req.query.q || '').trim().toLowerCase();
    const user = (req.query.user || '').trim();
    const provider = (req.query.provider || '').trim();
    const status = (req.query.status || '').trim();
    const from = (req.query.from || '').trim();
    const to = (req.query.to || '').trim();

    let sql = `
      SELECT h.*, u.email AS user_email, u.name AS user_name, u.plan AS user_plan
      FROM deploy_history h
      LEFT JOIN users u ON u.id = h.user_id
      WHERE 1=1`;
    const params = [];

    if (q) {
      sql += ` AND (LOWER(u.email) LIKE ? OR LOWER(h.message) LIKE ? OR h.id LIKE ? OR LOWER(h.provider) LIKE ?)`;
      const like = `%${q}%`;
      params.push(like, like, `%${q}%`, like);
    }
    if (user) {
      sql += ` AND (h.user_id = ? OR LOWER(u.email) LIKE ?)`;
      params.push(user, `%${user.toLowerCase()}%`);
    }
    if (provider) { sql += ` AND h.provider = ?`; params.push(provider); }
    if (status) { sql += ` AND h.status = ?`; params.push(status); }
    if (from) { sql += ` AND h.created_at >= ?`; params.push(from); }
    if (to) { sql += ` AND h.created_at <= ?`; params.push(to + ' 23:59:59'); }

    sql += ` ORDER BY h.created_at DESC LIMIT 500`;

    const rows = await db.all(sql, params);
    const summary = {
      total: rows.length,
      success: rows.filter(/** Check r.status against success. */ r => r.status === 'success').length,
      error: rows.filter(/** Check r.status against error. */ r => r.status === 'error').length,
      pending: rows.filter(/** Check r.status against pending. */ r => r.status === 'pending').length,
    };
    res.json({ history: rows.map(formatHistoryRow), summary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /admin/deploy/credentials
router.get('/credentials', /** Handle GET /credentials requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const q = (req.query.q || '').trim().toLowerCase();
    let sql = `
      SELECT dc.*, u.email AS user_email, u.name AS user_name, u.plan AS user_plan
      FROM deploy_credentials dc
      JOIN users u ON u.id = dc.user_id
      WHERE 1=1`;
    const params = [];
    if (q) {
      sql += ` AND (LOWER(u.email) LIKE ? OR dc.provider LIKE ? OR dc.user_id LIKE ?)`;
      const like = `%${q}%`;
      params.push(like, like, `%${q}%`);
    }
    sql += ` ORDER BY dc.updated_at DESC LIMIT 500`;

    const rows = await db.all(sql, params);
    res.json({
      credentials: rows.map(/** Build a result with id, user_id, user_email, user_name, user_plan, provider. */ r => {
        let tokenHint = '••••';
        try {
          const { decrypt } = require('../lib/secretBox');
          tokenHint = maskToken(decrypt(r.secret));
        } catch (_) {}
        return {
          id: r.id,
          user_id: r.user_id,
          user_email: r.user_email,
          user_name: r.user_name,
          user_plan: r.user_plan,
          provider: r.provider,
          token_hint: tokenHint,
          meta: maskMeta(r.provider, r.meta ? JSON.parse(r.meta) : {}),
          created_at: r.created_at,
          updated_at: r.updated_at,
        };
      }),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /admin/deploy/credentials/:userId/:provider
router.delete('/credentials/:userId/:provider', /** Handle DELETE /credentials/:userId/:provider requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const cred = await db.get(
      `SELECT id FROM deploy_credentials WHERE user_id = ? AND provider = ?`,
      [req.params.userId, req.params.provider]
    );
    if (!cred) return res.status(404).json({ error: 'Credential not found' });
    await db.run(
      `DELETE FROM deploy_credentials WHERE id = ?`,
      [cred.id]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /admin/deploy/history/:id
router.get('/history/:id', /** Handle GET /history/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (req.params.id === 'history') return res.status(404).json({ error: 'Not found' });
  try {
    const row = await db.get(`
      SELECT h.*, u.email AS user_email, u.name AS user_name, u.plan AS user_plan
      FROM deploy_history h
      LEFT JOIN users u ON u.id = h.user_id
      WHERE h.id = ?`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Deploy record not found' });

    const quota = await getUserDeployQuota(row.user_id);
    const hasCredential = await db.get(
      `SELECT id FROM deploy_credentials WHERE user_id = ? AND provider = ?`,
      [row.user_id, row.provider]
    );

    res.json({
      deploy: formatHistoryRow(row),
      quota,
      can_retry: !!hasCredential && ['error', 'pending'].includes(row.status),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /admin/deploy/history/:id/retry
router.post('/history/:id/retry', upload.single('zip'), /** Handle POST /history/:id/retry requests. Accesses database state and accesses filesystem data and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await db.get(`SELECT * FROM deploy_history WHERE id = ?`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Deploy record not found' });
    if (!req.file) {
      return res.status(400).json({
        error: 'ZIP file required for retry (multipart field: zip)',
        hint: 'Upload the site ZIP to re-run the deploy on behalf of the user.',
      });
    }

    const format = row.format || 'html';
    const result = await executeDeploy(row.user_id, row.provider, req.file.path, format, { skipLimit: true });
    res.json({ ok: true, deploy_id: result.id, url: result.url, message: result.message });
  } catch (err) {
    res.status(err.status || 502).json({ error: err.message });
  } finally {
    if (req.file?.path) {
      try { fs.unlinkSync(req.file.path); } catch (_) {}
    }
  }
});

module.exports = router;
