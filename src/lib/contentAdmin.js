/**
 * contentAdmin.js — Admin helpers for files, assets, orphans, export
 */

'use strict';

const fs      = require('fs');
const path    = require('path');
const crypto  = require('crypto');
const archiver = require('archiver');

const db = require('./db');
const { readCanvas, deleteCanvas } = require('./canvas');
const { formatBytes } = require('./userStorage');

/** Compute files dir. Returns the result of path.resolve. */
function filesDir() {
  return path.resolve(process.env.FILES_DIR || './file-data');
}

/** Compute uploads dir. Returns the result of path.resolve. */
function uploadsDir() {
  return path.resolve(process.env.UPLOADS_DIR || './uploads');
}

/** Compute versions dir. Returns the result of path.resolve. */
function versionsDir() {
  return path.resolve(process.env.VERSIONS_DIR || './version-data');
}

/** Compute canvas path. Returns the result of path.join. */
function canvasPath(fileId) {
  return path.join(filesDir(), `${fileId}.json`);
}

/** Compute version path. Returns the result of path.join. */
function versionPath(versionId) {
  return path.join(versionsDir(), `${versionId}.json`);
}

/** Compute asset path. Returns the result of path.join. */
function assetPath(filename) {
  return path.join(uploadsDir(), filename);
}

/** Read legacy canvas size bytes. Accesses filesystem data. */
function getLegacyCanvasSizeBytes(fileId) {
  try {
    const stat = fs.statSync(canvasPath(fileId));
    return stat.size;
  } catch {
    return 0;
  }
}

/** Compute legacy canvas exists. Returns the result of fs.existsSync. Accesses filesystem data. */
function legacyCanvasExists(fileId) {
  return fs.existsSync(canvasPath(fileId));
}

/** Load canvas meta map. Returns map. Accesses database state. */
async function loadCanvasMetaMap(fileIds) {
  const map = new Map();
  if (!fileIds || !fileIds.length) return map;
  const placeholders = fileIds.map(/** Build the formatted text. */ () => '?').join(',');
  const rows = await db.all(
    `SELECT file_id, length(data) AS nbytes FROM file_canvas WHERE file_id IN (${placeholders})`,
    fileIds
  );
  for (const row of rows) {
    map.set(row.file_id, Number(row.nbytes) || 0);
  }
  return map;
}

/** Read canvas size bytes. Returns the result of getLegacyCanvasSizeBytes. Accesses database state. */
async function getCanvasSizeBytes(fileId, metaMap) {
  if (metaMap && metaMap.has(fileId)) return metaMap.get(fileId);
  const row = await db.get(`SELECT length(data) AS nbytes FROM file_canvas WHERE file_id = ?`, [fileId]);
  if (row && row.nbytes != null) return Number(row.nbytes) || 0;
  return getLegacyCanvasSizeBytes(fileId);
}

/** Compute canvas exists. Returns the result of legacyCanvasExists. Accesses database state. */
async function canvasExists(fileId, metaMap) {
  if (metaMap && metaMap.has(fileId)) return true;
  const row = await db.get(`SELECT 1 AS ok FROM file_canvas WHERE file_id = ?`, [fileId]);
  if (row) return true;
  return legacyCanvasExists(fileId);
}

/** Compute asset file exists. Returns the result of fs.existsSync. Accesses filesystem data. */
function assetFileExists(filename) {
  return fs.existsSync(assetPath(filename));
}

/** Delete version file. Accesses filesystem data. */
function deleteVersionFile(versionId) {
  const fp = versionPath(versionId);
  if (fs.existsSync(fp)) fs.unlinkSync(fp);
}

/** Delete asset file. Accesses filesystem data. */
function deleteAssetFile(filename) {
  const fp = assetPath(filename);
  if (fs.existsSync(fp)) fs.unlinkSync(fp);
}

/** Format file row. Returns an object containing id, name, owner_id, owner_email, owner_name, thumbnail. */
function formatFileRow(row, extras = {}) {
  return {
    id: row.id,
    name: row.name,
    owner_id: row.owner_id,
    owner_email: row.owner_email || null,
    owner_name: row.owner_name || null,
    thumbnail: row.thumbnail || null,
    flagged: !!row.flagged,
    hidden: !!row.hidden,
    moderation_note: row.moderation_note || null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    last_opened: row.last_opened || null,
    canvas_bytes: extras.canvas_bytes ?? row.canvas_bytes ?? null,
    share_count: extras.share_count ?? row.share_count ?? null,
    comment_count: extras.comment_count ?? row.comment_count ?? null,
    version_count: extras.version_count ?? row.version_count ?? null,
    canvas_missing: extras.canvas_missing ?? false,
  };
}

/** Delete file completely. Accesses database state. */
async function deleteFileCompletely(fileId) {
  const versions = await db.all(`SELECT id FROM versions WHERE file_id = ?`, [fileId]);
  for (const v of versions) {
    try { deleteVersionFile(v.id); } catch (_) {}
  }
  try { deleteCanvas(fileId); } catch (_) {}
  await db.run(`DELETE FROM files WHERE id = ?`, [fileId]);
}

/** Compute scan orphans. Returns an object containing missing_canvas, disk_only, broken_team_links, missing_asset_files, counts. Accesses database state and accesses filesystem data. */
async function scanOrphans() {
  const missingCanvas = [];
  const diskOnly = [];
  const brokenTeamLinks = [];
  const missingAssetFiles = [];

  const dbFiles = await db.all(`
    SELECT f.id, f.name, f.owner_id, u.email AS owner_email
    FROM files f
    LEFT JOIN users u ON u.id = f.owner_id
    ORDER BY f.updated_at DESC
    LIMIT 5000
  `);

  for (const f of dbFiles) {
    const hasCanvas = await canvasExists(f.id);
    if (!hasCanvas) {
      missingCanvas.push({
        kind: 'missing_canvas',
        file_id: f.id,
        name: f.name,
        owner_id: f.owner_id,
        owner_email: f.owner_email,
      });
    }
  }

  const dir = filesDir();
  if (fs.existsSync(dir)) {
    const dbIds = new Set(dbFiles.map(/** Select f.id. */ f => f.id));
    for (const entry of fs.readdirSync(dir)) {
      if (!entry.endsWith('.json')) continue;
      const fileId = entry.replace(/\.json$/, '');
      if (!dbIds.has(fileId)) {
        let bytes = 0;
        try { bytes = fs.statSync(path.join(dir, entry)).size; } catch (_) {}
        diskOnly.push({ kind: 'disk_only', file_id: fileId, canvas_bytes: bytes });
      }
    }
  }

  const brokenLinks = await db.all(`
    SELECT tf.id AS link_id, tf.team_id, tf.file_id, t.name AS team_name
    FROM team_files tf
    LEFT JOIN files f ON f.id = tf.file_id
    LEFT JOIN teams t ON t.id = tf.team_id
    WHERE f.id IS NULL
    LIMIT 500
  `);
  for (const row of brokenLinks) {
    brokenTeamLinks.push({
      kind: 'broken_team_link',
      link_id: row.link_id,
      team_id: row.team_id,
      team_name: row.team_name,
      file_id: row.file_id,
    });
  }

  const assets = await db.all(`
    SELECT a.id, a.owner_id, a.name, a.filename, a.size, u.email AS owner_email
    FROM assets a
    LEFT JOIN users u ON u.id = a.owner_id
    ORDER BY a.created_at DESC
    LIMIT 5000
  `);
  for (const a of assets) {
    if (!assetFileExists(a.filename)) {
      missingAssetFiles.push({
        kind: 'missing_asset_file',
        asset_id: a.id,
        filename: a.filename,
        name: a.name,
        owner_id: a.owner_id,
        owner_email: a.owner_email,
      });
    }
  }

  return {
    missing_canvas: missingCanvas,
    disk_only: diskOnly,
    broken_team_links: brokenTeamLinks,
    missing_asset_files: missingAssetFiles,
    counts: {
      missing_canvas: missingCanvas.length,
      disk_only: diskOnly.length,
      broken_team_links: brokenTeamLinks.length,
      missing_asset_files: missingAssetFiles.length,
      total: missingCanvas.length + diskOnly.length + brokenTeamLinks.length + missingAssetFiles.length,
    },
  };
}

/** Find duplicate assets. Returns rows. Accesses database state. */
async function findDuplicateAssets() {
  const rows = await db.all(`
    SELECT a.size, a.mime_type, a.name,
           COUNT(*)::int AS duplicate_count,
           STRING_AGG(a.id, ', ' ORDER BY a.created_at) AS asset_ids,
           STRING_AGG(DISTINCT u.email, ', ') AS owner_emails
    FROM assets a
    LEFT JOIN users u ON u.id = a.owner_id
    GROUP BY a.size, a.mime_type, a.name
    HAVING COUNT(*) > 1
    ORDER BY duplicate_count DESC, a.size DESC
    LIMIT 200
  `);
  return rows;
}

/** Collect referenced asset filenames. Returns referenced. Accesses filesystem data. */
async function collectReferencedAssetFilenames() {
  const referenced = new Set();
  const dir = filesDir();
  if (!fs.existsSync(dir)) return referenced;

  for (const entry of fs.readdirSync(dir)) {
    if (!entry.endsWith('.json')) continue;
    try {
      const raw = fs.readFileSync(path.join(dir, entry), 'utf8');
      const matches = raw.match(/\/uploads\/([a-zA-Z0-9._-]+)/g) || [];
      for (const m of matches) {
        referenced.add(m.replace('/uploads/', ''));
      }
    } catch (_) {}
  }
  return referenced;
}

/** Find unused assets. Returns a derived array. Accesses database state. */
async function findUnusedAssets() {
  const referenced = await collectReferencedAssetFilenames();
  const assets = await db.all(`
    SELECT a.*, u.email AS owner_email
    FROM assets a
    LEFT JOIN users u ON u.id = a.owner_id
    ORDER BY a.created_at DESC
    LIMIT 5000
  `);
  return assets.filter(/** Exclude referenced.has. */ a => !referenced.has(a.filename)).map(/** Build a result with id, name, filename, mime_type, size, owner_id. */ a => ({
    id: a.id,
    name: a.name,
    filename: a.filename,
    mime_type: a.mime_type,
    size: a.size,
    owner_id: a.owner_id,
    owner_email: a.owner_email,
    created_at: a.created_at,
    file_missing: !assetFileExists(a.filename),
  }));
}

/** Compute stream user export zip. Returns a new Promise value. */
function streamUserExportZip(userId, res) {
  return new Promise(/** Connect completion and rejection for the stream user export zip promise. Accesses database state and accesses filesystem data. */ async (resolve, reject) => {
    try {
      const user = await db.get(`SELECT id, email, name FROM users WHERE id = ?`, [userId]);
      if (!user) {
        reject(Object.assign(new Error('User not found'), { status: 404 }));
        return;
      }

      const files = await db.all(`SELECT id, name, created_at, updated_at FROM files WHERE owner_id = ?`, [userId]);
      const assets = await db.all(`SELECT id, name, filename, mime_type, size FROM assets WHERE owner_id = ?`, [userId]);

      const stamp = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="more-export-${userId.slice(0, 8)}-${stamp}.zip"`);

      const archive = archiver('zip', { zlib: { level: 6 } });
      archive.on('error', reject);
      res.on('close', resolve);
      archive.pipe(res);

      archive.append(JSON.stringify({
        exported_at: new Date().toISOString(),
        user: { id: user.id, email: user.email, name: user.name },
        file_count: files.length,
        asset_count: assets.length,
      }, null, 2), { name: 'manifest.json' });

      for (const f of files) {
        const fp = canvasPath(f.id);
        if (fs.existsSync(fp)) {
          archive.file(fp, { name: `canvases/${f.id}-${(f.name || 'file').replace(/[^\w.-]+/g, '_')}.json` });
        }
        archive.append(JSON.stringify({
          id: f.id, name: f.name, created_at: f.created_at, updated_at: f.updated_at,
        }, null, 2), { name: `metadata/${f.id}.json` });
      }

      for (const a of assets) {
        const fp = assetPath(a.filename);
        if (fs.existsSync(fp)) {
          archive.file(fp, { name: `assets/${a.filename}` });
        }
      }

      await archive.finalize();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = {
  filesDir,
  uploadsDir,
  versionsDir,
  canvasPath,
  versionPath,
  assetPath,
  getLegacyCanvasSizeBytes,
  loadCanvasMetaMap,
  getCanvasSizeBytes,
  canvasExists,
  assetFileExists,
  deleteVersionFile,
  deleteAssetFile,
  formatFileRow,
  formatBytes,
  deleteFileCompletely,
  scanOrphans,
  findDuplicateAssets,
  findUnusedAssets,
  collectReferencedAssetFilenames,
  streamUserExportZip,
  readCanvas,
};
