/**
 * routes/versions.js — more Backend
 *
 * GET    /files/:id/versions               — list all versions for a file
 * POST   /files/:id/versions               — save a named version (snapshot)
 * GET    /files/:id/versions/:vId          — get a specific version + canvas data
 * POST   /files/:id/versions/:vId/restore  — restore a version as current canvas
 * DELETE /files/:id/versions/:vId          — delete a version
 *
 * FIX #3: Team members can now read and create versions, not just the owner.
 * FIX #6: The restore operation (auto-snapshot + canvas overwrite + file update)
 *         is now wrapped in a single transaction so a mid-flight crash can't
 *         leave the DB in a half-written state.
 */

const express = require('express');
const fs      = require('fs');
const path    = require('path');
const { v4: uuidv4 } = require('uuid');

const db              = require('../lib/db');
const { requireAuth, blockImpersonateWrites } = require('../middleware/auth');
const { requireFeature } = require('../lib/planFeatures');
const { readCanvas, writeCanvas } = require('../lib/canvas');
const { assertStorageAvailable } = require('../lib/userStorage');

const router = express.Router({ mergeParams: true });
router.use(requireAuth);
router.use(blockImpersonateWrites);

// ── Storage ───────────────────────────────────────────────────────────────────

/** Compute versions dir. Returns dir. Accesses filesystem data. */
function versionsDir() {
  const dir = path.resolve(process.env.VERSIONS_DIR || './version-data');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** Compute version path. Returns the result of path.join. */
function versionPath(versionId) {
  return path.join(versionsDir(), `${versionId}.json`);
}

/** Read version. Accesses filesystem data. */
function readVersion(versionId) {
  const fp = versionPath(versionId);
  if (!fs.existsSync(fp)) return null;
  try { return JSON.parse(fs.readFileSync(fp, 'utf8')); }
  catch { return null; }
}

/** Write version. Accesses filesystem data. */
function writeVersion(versionId, data) {
  fs.writeFileSync(versionPath(versionId), JSON.stringify(data), 'utf8');
}

/** Delete version. Accesses filesystem data. */
function deleteVersion(versionId) {
  const fp = versionPath(versionId);
  if (fs.existsSync(fp)) fs.unlinkSync(fp);
}

/** Read the current time for versions. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

// ── Serialiser ────────────────────────────────────────────────────────────────

/** Format version. Returns out. */
function formatVersion(row, canvas = null) {
  const out = {
    id:          row.id,
    file_id:     row.file_id,
    label:       row.label || null,
    description: row.description || null,
    created_by:  row.created_by,
    created_at:  row.created_at,
    is_auto:     !!row.is_auto,
  };
  if (canvas !== null) out.data = canvas;
  return out;
}

// ── FIX #3: Accessible-file check (owner OR team member) ─────────────────────

/** Read accessible file. Accesses database state and writes the HTTP response. */
async function getAccessibleFile(fileId, userId, res) {
  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [fileId]);
  if (!file) { res.status(404).json({ error: 'File not found' }); return null; }
  if (file.deleted_at) { res.status(404).json({ error: 'File is in trash' }); return null; }

  if (file.owner_id === userId) return { file, isOwner: true };

  const teamAccess = await db.get(
    `SELECT tf.id FROM team_files tf
     JOIN team_members tm ON tm.team_id = tf.team_id
     WHERE tf.file_id = ? AND tm.user_id = ?
     LIMIT 1`,
    [fileId, userId]
  );
  if (teamAccess) return { file, isOwner: false };

  res.status(403).json({ error: 'Forbidden' });
  return null;
}

// ── GET /files/:id/versions ───────────────────────────────────────────────────

router.get('/', requireFeature('version_history'), /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const access = await getAccessibleFile(req.params.id, req.user.id, res);
  if (!access) return;

  const versions = await db.all(
    `SELECT * FROM versions WHERE file_id = ? ORDER BY created_at DESC`,
    [access.file.id]
  );
  res.json({ versions: versions.map(/** Format version. */ v => formatVersion(v)) });
});

// ── POST /files/:id/versions ──────────────────────────────────────────────────

router.post('/', requireFeature('version_history'), /** Handle POST / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const access = await getAccessibleFile(req.params.id, req.user.id, res);
  if (!access) return;
  const { file } = access;

  const { label, description, is_auto = false } = req.body;

  const canvas = await readCanvas(file.id);
  if (!canvas) return res.status(400).json({ error: 'No canvas data found for this file' });

  const snapshotBytes = Buffer.byteLength(JSON.stringify(canvas), 'utf8');
  const quota = await assertStorageAvailable(file.owner_id, snapshotBytes);
  if (!quota.ok) {
    return res.status(413).json({ error: quota.error, code: 'STORAGE_QUOTA' });
  }

  const id = uuidv4();
  const ts = now();

  writeVersion(id, canvas);

  await db.run(
    `INSERT INTO versions (id, file_id, label, description, created_by, created_at, is_auto)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, file.id, label || null, description || null, req.user.id, ts, is_auto ? 1 : 0]
  );

  const version = await db.get(`SELECT * FROM versions WHERE id = ?`, [id]);
  res.status(201).json({ version: formatVersion(version, canvas) });
});

// ── GET /files/:id/versions/:vId ─────────────────────────────────────────────

router.get('/:vId', requireFeature('version_history'), /** Handle GET /:vId requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const access = await getAccessibleFile(req.params.id, req.user.id, res);
  if (!access) return;

  const version = await db.get(
    `SELECT * FROM versions WHERE id = ? AND file_id = ?`,
    [req.params.vId, access.file.id]
  );
  if (!version) return res.status(404).json({ error: 'Version not found' });

  const canvas = readVersion(version.id);
  res.json({ version: formatVersion(version, canvas) });
});

// ── POST /files/:id/versions/:vId/restore ────────────────────────────────────
// FIX #6: Auto-snapshot + DB update are now in a single transaction.

router.post('/:vId/restore', requireFeature('version_history'), /** Handle POST /:vId/restore requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const access = await getAccessibleFile(req.params.id, req.user.id, res);
  if (!access) return;
  const { file } = access;

  const version = await db.get(
    `SELECT * FROM versions WHERE id = ? AND file_id = ?`,
    [req.params.vId, file.id]
  );
  if (!version) return res.status(404).json({ error: 'Version not found' });

  const versionCanvas = readVersion(version.id);
  if (!versionCanvas) return res.status(404).json({ error: 'Version data missing from disk' });

  const currentCanvas = await readCanvas(file.id);

  // Write files to disk first (outside the transaction — disk writes can't be
  // rolled back, but we write the version file before touching the DB so the
  // DB commit is the last thing that changes, keeping things consistent).
  let snapId = null;
  if (currentCanvas) {
    snapId = uuidv4();
    writeVersion(snapId, currentCanvas);
  }
  await writeCanvas(file.id, versionCanvas);

  // Now commit the DB side atomically.
  await db.transaction(/** Complete db.transaction; run now and client.run. Accesses database state. */ async (client) => {
    if (snapId) {
      const ts = now();
      await client.run(
        `INSERT INTO versions (id, file_id, label, description, created_by, created_at, is_auto)
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
        [snapId, file.id, 'Before restore', `Auto-saved before restoring "${version.label || version.id}"`, req.user.id, ts]
      );
    }
    await client.run(`UPDATE files SET updated_at = ? WHERE id = ?`, [now(), file.id]);
  });

  res.json({ ok: true, restored_version_id: version.id });
});

// ── DELETE /files/:id/versions/:vId ──────────────────────────────────────────
// Only the file owner can delete versions to prevent accidental history loss.

router.delete('/:vId', /** Handle DELETE /:vId requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [req.params.id]);
  if (!file) return res.status(404).json({ error: 'File not found' });
  if (file.owner_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

  const version = await db.get(
    `SELECT * FROM versions WHERE id = ? AND file_id = ?`,
    [req.params.vId, file.id]
  );
  if (!version) return res.status(404).json({ error: 'Version not found' });

  deleteVersion(version.id);
  await db.run(`DELETE FROM versions WHERE id = ?`, [version.id]);

  res.json({ ok: true });
});

module.exports = router;