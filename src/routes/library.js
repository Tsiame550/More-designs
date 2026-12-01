/**
 * routes/library.js — Shared component library (team / user)
 */

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../lib/db');
const { requireAuth } = require('../middleware/auth');
const { assertPlanFeature } = require('../lib/planFeatures');

const router = express.Router();
router.use(requireAuth);

/** Read the current time for library. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

router.get('/', /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { team_id } = req.query;
  try {
    let rows;
    if (team_id) {
      const member = await db.get(
        `SELECT 1 FROM team_members WHERE team_id = ? AND user_id = ?`,
        [team_id, req.user.id]
      );
      if (!member) return res.status(403).json({ error: 'Not a team member' });
      rows = await db.all(
        `SELECT id, name, kind, payload, created_at, updated_at FROM library_items
         WHERE team_id = ? ORDER BY updated_at DESC`,
        [team_id]
      );
    } else {
      rows = await db.all(
        `SELECT id, name, kind, payload, created_at, updated_at FROM library_items
         WHERE owner_id = ? AND team_id IS NULL ORDER BY updated_at DESC`,
        [req.user.id]
      );
    }
    res.json({
      items: (rows || []).map(/** Build a result with payload. */ r => ({
        ...r,
        payload: (/** Initialize the library module in its private scope. */ () => { try { return JSON.parse(r.payload); } catch { return {}; } })(),
      })),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load library' });
  }
});

router.post('/', /** Handle POST / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { name, kind, payload, team_id } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'name is required' });
  }
  if (team_id) {
    const check = await assertPlanFeature(req.user.id, 'shared_library');
    if (!check.ok) return res.status(403).json({ error: check.error, code: check.code });
    const member = await db.get(
      `SELECT 1 FROM team_members WHERE team_id = ? AND user_id = ?`,
      [team_id, req.user.id]
    );
    if (!member) return res.status(403).json({ error: 'Not a team member' });
  }

  const payloadStr = JSON.stringify(payload || {});
  if (payloadStr.length > 512 * 1024) {
    return res.status(413).json({ error: 'Payload too large (max 512 KB)' });
  }

  const id = uuidv4();
  const ts = now();
  await db.run(
    `INSERT INTO library_items (id, owner_id, team_id, name, kind, payload, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id, req.user.id, team_id || null, String(name).trim(),
      kind || 'component', payloadStr, ts, ts,
    ]
  );
  res.status(201).json({ item: { id, name: String(name).trim(), kind: kind || 'component' } });
});

router.delete('/:id', /** Handle DELETE /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const row = await db.get(`SELECT * FROM library_items WHERE id = ?`, [req.params.id]);
  if (!row) return res.status(404).json({ error: 'Not found' });
  if (row.owner_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
  await db.run(`DELETE FROM library_items WHERE id = ?`, [row.id]);
  res.json({ ok: true });
});

module.exports = router;
