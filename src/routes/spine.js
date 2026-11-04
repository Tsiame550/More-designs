/**
 * routes/spine.js — Brand kits + usage signals (invisible shared store).
 *
 * GET/POST       /spine/brand-kits
 * GET/PATCH/DELETE /spine/brand-kits/:id
 * GET/POST       /spine/signals
 */
'use strict';

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../lib/db');
const { requireAuth } = require('../middleware/auth');
const spine = require('../lib/spine');

const router = express.Router();
router.use(requireAuth);

/** Compute now iso. Returns the result of toISOString. */
function nowIso() {
  return new Date().toISOString();
}

/** Read membership. Returns the result of db.get. Accesses database state. */
async function getMembership(teamId, userId) {
  if (!teamId || !userId) return null;
  return db.get(
    `SELECT * FROM team_members WHERE team_id = ? AND user_id = ?`,
    [teamId, userId]
  );
}

/** Check whether access kit. */
async function canAccessKit(row, userId) {
  if (!row) return false;
  if (row.owner_id === userId) return true;
  if (!row.team_id) return false;
  return !!(await getMembership(row.team_id, userId));
}

/** Check whether edit kit. */
async function canEditKit(row, userId) {
  if (!row) return false;
  if (row.owner_id === userId) return true;
  if (!row.team_id) return false;
  const m = await getMembership(row.team_id, userId);
  return !!(m && (m.role === 'owner' || m.role === 'admin' || m.role === 'member'));
}

// ── Brand kits ───────────────────────────────────────────────────────────────

router.get('/brand-kits', /** Handle GET /brand-kits requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const teamId = req.query.teamId ? String(req.query.teamId) : null;
  const mineOnly = req.query.mine === '1' || req.query.mine === 'true';

  if (teamId) {
    const member = await getMembership(teamId, req.user.id);
    if (!member) return res.status(403).json({ error: 'Not a member of this team' });
    const rows = await db.all(
      `SELECT * FROM brand_kits WHERE team_id = ? ORDER BY updated_at DESC`,
      [teamId]
    );
    return res.json({ kits: (rows || []).map(spine.formatBrandKitRow) });
  }

  if (mineOnly) {
    const rows = await db.all(
      `SELECT * FROM brand_kits WHERE owner_id = ? AND team_id IS NULL ORDER BY updated_at DESC`,
      [req.user.id]
    );
    return res.json({ kits: (rows || []).map(spine.formatBrandKitRow) });
  }

  const rows = await db.all(
    `SELECT DISTINCT bk.*
     FROM brand_kits bk
     LEFT JOIN team_members tm ON tm.team_id = bk.team_id AND tm.user_id = ?
     WHERE bk.owner_id = ? OR tm.user_id = ?
     ORDER BY bk.updated_at DESC`,
    [req.user.id, req.user.id, req.user.id]
  );
  res.json({ kits: (rows || []).map(spine.formatBrandKitRow) });
});

router.get('/brand-kits/:id', /** Handle GET /brand-kits/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const row = await db.get(`SELECT * FROM brand_kits WHERE id = ?`, [req.params.id]);
  if (!(await canAccessKit(row, req.user.id))) {
    return res.status(404).json({ error: 'Brand kit not found' });
  }
  res.json({ kit: spine.formatBrandKitRow(row) });
});

router.post('/brand-kits', /** Handle POST /brand-kits requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const body = req.body || {};
  const label = String(body.label || 'My brand').trim().slice(0, 120) || 'My brand';
  const colors = body.colors && typeof body.colors === 'object' ? body.colors : {};
  const fonts = body.fonts && typeof body.fonts === 'object' ? body.fonts : {};
  const logos = Array.isArray(body.logos) ? body.logos : [];
  const extra = body.extra && typeof body.extra === 'object' ? body.extra : {};
  let teamId = body.teamId || null;
  if (teamId) {
    const member = await getMembership(teamId, req.user.id);
    if (!member) return res.status(403).json({ error: 'Not a member of this team' });
  }
  const id = uuidv4();
  const ts = nowIso();
  await db.run(
    `INSERT INTO brand_kits
      (id, owner_id, team_id, label, colors_json, fonts_json, logos_json, extra_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      req.user.id,
      teamId,
      label,
      JSON.stringify(colors),
      JSON.stringify(fonts),
      JSON.stringify(logos),
      JSON.stringify(extra),
      ts,
      ts,
    ]
  );
  const row = await db.get(`SELECT * FROM brand_kits WHERE id = ?`, [id]);
  res.status(201).json({ kit: spine.formatBrandKitRow(row) });
});

router.patch('/brand-kits/:id', /** Handle PATCH /brand-kits/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const row = await db.get(`SELECT * FROM brand_kits WHERE id = ?`, [req.params.id]);
  if (!(await canEditKit(row, req.user.id))) {
    return res.status(404).json({ error: 'Brand kit not found' });
  }

  const body = req.body || {};
  const label = body.label != null
    ? String(body.label).trim().slice(0, 120) || row.label
    : row.label;
  const colors = body.colors && typeof body.colors === 'object'
    ? body.colors
    : JSON.parse(row.colors_json || '{}');
  const fonts = body.fonts && typeof body.fonts === 'object'
    ? body.fonts
    : JSON.parse(row.fonts_json || '{}');
  const logos = Array.isArray(body.logos) ? body.logos : JSON.parse(row.logos_json || '[]');
  const extra = body.extra && typeof body.extra === 'object'
    ? body.extra
    : JSON.parse(row.extra_json || '{}');

  let teamId = row.team_id;
  if (body.teamId !== undefined) {
    if (body.teamId) {
      const member = await getMembership(body.teamId, req.user.id);
      if (!member) return res.status(403).json({ error: 'Not a member of this team' });
      teamId = body.teamId;
    } else {
      teamId = null;
    }
  }

  const ts = nowIso();
  await db.run(
    `UPDATE brand_kits SET label = ?, colors_json = ?, fonts_json = ?, logos_json = ?,
      extra_json = ?, team_id = ?, updated_at = ? WHERE id = ?`,
    [
      label,
      JSON.stringify(colors),
      JSON.stringify(fonts),
      JSON.stringify(logos),
      JSON.stringify(extra),
      teamId,
      ts,
      row.id,
    ]
  );
  const next = await db.get(`SELECT * FROM brand_kits WHERE id = ?`, [row.id]);
  res.json({ kit: spine.formatBrandKitRow(next) });
});

router.delete('/brand-kits/:id', /** Handle DELETE /brand-kits/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const row = await db.get(`SELECT * FROM brand_kits WHERE id = ?`, [req.params.id]);
  if (!(await canEditKit(row, req.user.id))) {
    return res.status(404).json({ error: 'Brand kit not found' });
  }
  await db.run(
    `UPDATE teams SET default_brand_kit_id = NULL WHERE default_brand_kit_id = ?`,
    [row.id]
  );
  await db.run(`DELETE FROM brand_kits WHERE id = ?`, [row.id]);
  res.json({ ok: true });
});

// ── Usage signals ────────────────────────────────────────────────────────────

router.get('/signals', /** Handle GET /signals requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const type = String(req.query.type || 'color');
  if (!spine.SIGNAL_TYPES.has(type)) {
    return res.status(400).json({ error: 'Invalid signal type' });
  }
  const limit = parseInt(req.query.limit, 10) || 12;
  const rows = await db.all(
    `SELECT signal_type, value, count, last_used, sources_json
     FROM spine_signals WHERE owner_id = ? AND signal_type = ?
     ORDER BY last_used DESC LIMIT 80`,
    [req.user.id, type]
  );
  const mapped = (rows || []).map(/** Build a result with type, value, count, lastUsed, sources. */ function (r) {
    let sources = [];
    try { sources = JSON.parse(r.sources_json || '[]'); } catch (_) {}
    return {
      type: r.signal_type,
      value: r.value,
      count: r.count,
      lastUsed: r.last_used,
      sources: Array.isArray(sources) ? sources : [],
    };
  });
  res.json({ signals: spine.rankSignals(mapped, limit) });
});

router.post('/signals', /** Handle POST /signals requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const body = req.body || {};
  const type = String(body.type || '');
  if (!spine.SIGNAL_TYPES.has(type)) {
    return res.status(400).json({ error: 'Invalid signal type' });
  }
  const value = spine.normalizeSignalValue(type, body.value);
  if (!value) return res.status(400).json({ error: 'Invalid signal value' });

  const tool = spine.isToolId(body.tool) ? body.tool : 'design';
  const ts = nowIso();
  const existing = await db.get(
    `SELECT * FROM spine_signals WHERE owner_id = ? AND signal_type = ? AND value = ?`,
    [req.user.id, type, value]
  );

  if (existing) {
    let sources = [];
    try { sources = JSON.parse(existing.sources_json || '[]'); } catch (_) {}
    if (!Array.isArray(sources)) sources = [];
    if (sources.indexOf(tool) === -1) sources.push(tool);
    if (sources.length > 12) sources = sources.slice(-12);
    await db.run(
      `UPDATE spine_signals SET count = count + 1, last_used = ?, sources_json = ? WHERE id = ?`,
      [ts, JSON.stringify(sources), existing.id]
    );
    return res.json({
      signal: {
        type,
        value,
        count: existing.count + 1,
        lastUsed: ts,
        sources,
      },
    });
  }

  const id = uuidv4();
  await db.run(
    `INSERT INTO spine_signals
      (id, owner_id, signal_type, value, count, last_used, sources_json, created_at)
     VALUES (?, ?, ?, ?, 1, ?, ?, ?)`,
    [id, req.user.id, type, value, ts, JSON.stringify([tool]), ts]
  );
  res.status(201).json({
    signal: { type, value, count: 1, lastUsed: ts, sources: [tool] },
  });
});

module.exports = router;
