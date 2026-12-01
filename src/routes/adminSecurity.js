/**
 * routes/adminSecurity.js — Audit log, sessions, API keys, 2FA
 */

'use strict';

const express = require('express');
const db = require('../lib/db');
const { getAuditLog } = require('../middleware/adminSecurity');
const { requireOwnerOnly, getAdminPermissions, attachPermissions } = require('../middleware/adminPermissions');
const {
  getTotpSetup,
  generateTotpSecret,
  totpUri,
  verifyTotpCode,
  saveTotpSetup,
  enableTotp,
  disableTotp,
  listApiKeys,
  createApiKey,
  revokeApiKey,
  listAdminSessions,
  revokeAdminSession,
  revokeOtherAdminSessions,
} = require('../lib/adminAuth');

const router = express.Router();

router.use(attachPermissions);

// GET /admin/security/permissions
router.get('/permissions', /** Handle GET /permissions requests. Writes the HTTP response. */ (req, res) => {
  res.json({ permissions: getAdminPermissions(req.user.role) });
});

// GET /admin/security/audit-log
router.get('/audit-log', /** Handle GET /audit-log requests. Writes the HTTP response. */ (req, res) => {
  const level = (req.query.level || '').toUpperCase();
  const ip = (req.query.ip || '').trim();
  const limit = Math.min(parseInt(req.query.limit || '200', 10), 1000);
  let entries = getAuditLog();
  if (level) entries = entries.filter(/** Match e.level to level. */ e => e.level === level);
  if (ip) entries = entries.filter(/** Check membership in. */ e => (e.ip || '').includes(ip));
  entries = entries.slice(-limit).reverse();
  res.json({ entries, total: entries.length });
});

// GET /admin/security/sessions
router.get('/sessions', /** Handle GET /sessions requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const sessions = await listAdminSessions();
    res.json({
      sessions: sessions.map(/** Build a result with is_current. */ s => ({
        ...s,
        is_current: s.jwt_jti === req.jwtJti,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /admin/security/sessions/:id
router.delete('/sessions/:id', /** Handle DELETE /sessions/:id requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const ok = await revokeAdminSession(req.params.id, req.user.id);
    if (!ok) return res.status(404).json({ error: 'Session not found' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /admin/security/sessions/revoke-others — owner only
router.post('/sessions/revoke-others', requireOwnerOnly, /** Handle POST /sessions/revoke-others requests. Writes the HTTP response. */ async (req, res) => {
  try {
    await revokeOtherAdminSessions(req.user.id, req.jwtJti);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /admin/security/api-keys — owner only
router.get('/api-keys', requireOwnerOnly, /** Handle GET /api-keys requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const keys = await listApiKeys(req.user.id);
    res.json({ keys });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /admin/security/api-keys — owner only
router.post('/api-keys', requireOwnerOnly, /** Handle POST /api-keys requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const { label, expires_at } = req.body || {};
    const created = await createApiKey(req.user.id, label, expires_at || null);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /admin/security/api-keys/:id — owner only
router.delete('/api-keys/:id', requireOwnerOnly, /** Handle DELETE /api-keys/:id requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const ok = await revokeApiKey(req.user.id, req.params.id);
    if (!ok) return res.status(404).json({ error: 'API key not found' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /admin/security/2fa/status
router.get('/2fa/status', /** Handle GET /2fa/status requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const row = await getTotpSetup(req.user.id);
    res.json({
      enabled: !!(row && row.enabled),
      configured: !!row,
      required_for_owners: req.user.role === 'owner',
      mode: process.env.ADMIN_2FA_MODE || 'totp',
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /admin/security/2fa/setup — owner only
router.post('/2fa/setup', requireOwnerOnly, /** Handle POST /2fa/setup requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const secret = generateTotpSecret();
    await saveTotpSetup(req.user.id, secret);
    res.json({
      secret,
      uri: totpUri(req.user.email, secret),
      issuer: process.env.ADMIN_TOTP_ISSUER || 'more Admin',
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /admin/security/2fa/enable — owner only
router.post('/2fa/enable', requireOwnerOnly, /** Handle POST /2fa/enable requests. Writes the HTTP response. */ async (req, res) => {
  const { code } = req.body || {};
  if (!code) return res.status(400).json({ error: 'Verification code required' });

  try {
    const row = await getTotpSetup(req.user.id);
    if (!row) return res.status(400).json({ error: 'Run 2FA setup first' });
    if (!(await verifyTotpCode(row.secret, code))) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }
    await enableTotp(req.user.id);
    res.json({ ok: true, enabled: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /admin/security/2fa/disable — owner only
router.post('/2fa/disable', requireOwnerOnly, /** Handle POST /2fa/disable requests. Writes the HTTP response. */ async (req, res) => {
  const { code } = req.body || {};
  if (!code) return res.status(400).json({ error: 'Verification code required' });

  try {
    const row = await getTotpSetup(req.user.id);
    if (!row || !(await verifyTotpCode(row.secret, code))) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }
    await disableTotp(req.user.id);
    res.json({ ok: true, enabled: false });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
