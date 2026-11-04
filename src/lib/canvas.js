/**
 * lib/canvas.js — Postgres-backed canvas storage with disk migration + revision locking
 */

'use strict';

const path = require('path');
const fs = require('fs');
const db = require('./db');
const { normalizeStoredDesign } = require('./legacyStudioMigration');

/**
 * Return the current UTC timestamp in the database date/time string format.
 */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/**
 * Resolve the configured legacy JSON storage location for a file identifier.
 */
function legacyPath(fileId) {
  return path.resolve(process.env.FILES_DIR || './file-data', `${fileId}.json`);
}

/**
 * Read and normalize an older canvas JSON file when present; return null for missing, malformed or
 * unreadable legacy data.
 */
function readLegacyDisk(fileId) {
  const fp = legacyPath(fileId);
  if (!fs.existsSync(fp)) return null;
  try { return normalizeStoredDesign(JSON.parse(fs.readFileSync(fp, 'utf8'))); }
  catch { return null; }
}

/**
 * Read saved canvas data and revision metadata from the database, normalizing legacy designs and rejecting
 * undecodable records.
 */
async function getCanvasMeta(fileId) {
  const row = await db.get(
    `SELECT data, revision, updated_at FROM file_canvas WHERE file_id = ?`,
    [fileId]
  );
  if (!row) return null;
  let data = null;
  try { data = normalizeStoredDesign(JSON.parse(row.data)); } catch (_) { data = null; }
  if (!data) return null;
  return { data, revision: row.revision || 1, updated_at: row.updated_at };
}

/**
 * Return current database canvas data, or migrate a readable legacy disk document into database storage
 * before returning it.
 */
async function readCanvas(fileId) {
  const meta = await getCanvasMeta(fileId);
  if (meta) return meta.data;

  const legacy = readLegacyDisk(fileId);
  if (!legacy) return null;

  await writeCanvas(fileId, legacy, { expectedRevision: null, migrate: true });
  return legacy;
}

/**
 * Persist serialized canvas data using the expected revision policy and report its resulting revision or
 * conflict. Migration mode controls legacy storage handling.
 */
async function writeCanvas(fileId, data, opts = {}) {
  opts = opts || {};
  const json = JSON.stringify(data);
  const ts = now();
  const existing = await db.get(
    `SELECT revision FROM file_canvas WHERE file_id = ?`,
    [fileId]
  );

  if (!existing) {
    await db.run(
      `INSERT INTO file_canvas (file_id, data, revision, updated_at) VALUES (?, ?, 1, ?)`,
      [fileId, json, ts]
    );
    if (!opts.migrate) {
      try {
        const fp = legacyPath(fileId);
        if (fs.existsSync(fp)) fs.unlinkSync(fp);
      } catch (_) { /* best effort */ }
    }
    return { revision: 1, ok: true };
  }

  const expected = opts.expectedRevision;
  if (expected != null && Number(existing.revision) !== Number(expected)) {
    return { ok: false, conflict: true, revision: existing.revision };
  }

  const nextRev = Number(existing.revision) + 1;
  const updated = await db.get(
    `UPDATE file_canvas SET data = ?, revision = ?, updated_at = ?
     WHERE file_id = ? AND revision = ?
     RETURNING revision`,
    [json, nextRev, ts, fileId, existing.revision]
  );

  if (!updated) {
    const cur = await db.get(`SELECT revision FROM file_canvas WHERE file_id = ?`, [fileId]);
    return { ok: false, conflict: true, revision: cur ? cur.revision : existing.revision };
  }

  try {
    const fp = legacyPath(fileId);
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
  } catch (_) { /* best effort */ }

  return { ok: true, revision: updated.revision };
}

/**
 * Remove persisted canvas content and its legacy representation for the requested file.
 */
async function deleteCanvas(fileId) {
  await db.run(`DELETE FROM file_canvas WHERE file_id = ?`, [fileId]);
  try {
    const fp = legacyPath(fileId);
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
  } catch (_) { /* best effort */ }
}

module.exports = {
  readCanvas,
  writeCanvas,
  deleteCanvas,
  getCanvasMeta,
  readLegacyDisk,
};
