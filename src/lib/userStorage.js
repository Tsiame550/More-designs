/**
 * userStorage.js — Per-user storage usage and quota checks
 */

'use strict';

const fs   = require('fs');
const path = require('path');
const db   = require('./db');
const { isBillingDisabled } = require('./billingBypass');

/** Compute files dir. Returns the result of path.resolve. */
function filesDir() {
  return path.resolve(process.env.FILES_DIR || './file-data');
}

/** Compute versions dir. Returns the result of path.resolve. */
function versionsDir() {
  return path.resolve(process.env.VERSIONS_DIR || './version-data');
}

/** Read user storage bytes. Returns bytes. Accesses database state and accesses filesystem data. */
async function getUserStorageBytes(userId) {
  const assetRow = await db.get(
    `SELECT COALESCE(SUM(size), 0)::bigint AS n FROM assets WHERE owner_id = ?`,
    [userId]
  );
  let bytes = Number(assetRow?.n || 0);

  const files = await db.all(
    `SELECT id FROM files WHERE owner_id = ? AND deleted_at IS NULL`,
    [userId]
  );
  const dir = filesDir();
  for (const f of files) {
    try {
      const stat = fs.statSync(path.join(dir, `${f.id}.json`));
      bytes += stat.size;
    } catch (_) { /* missing canvas file */ }
  }

  const versionRows = await db.all(
    `SELECT v.id FROM versions v
     JOIN files f ON f.id = v.file_id
     WHERE f.owner_id = ?`,
    [userId]
  );
  const vdir = versionsDir();
  for (const v of versionRows) {
    try {
      bytes += fs.statSync(path.join(vdir, `${v.id}.json`)).size;
    } catch (_) { /* missing version snapshot */ }
  }

  return bytes;
}

/** Read user quota. Returns an object containing used_bytes, quota_bytes, unlimited, percent. Accesses database state. */
async function getUserQuota(userId) {
  const row = await db.get(`SELECT storage_quota_bytes FROM users WHERE id = ?`, [userId]);
  const quota = row?.storage_quota_bytes != null ? Number(row.storage_quota_bytes) : null;
  const used = await getUserStorageBytes(userId);
  return {
    used_bytes: used,
    quota_bytes: quota,
    unlimited: quota == null || quota <= 0,
    percent: quota > 0 ? Math.min(100, Math.round((used / quota) * 100)) : null,
  };
}

/** Check storage available. Returns an object containing ok. */
async function assertStorageAvailable(userId, additionalBytes = 0) {
  if (isBillingDisabled()) return { ok: true, billing_disabled: true };
  const { used_bytes, quota_bytes, unlimited } = await getUserQuota(userId);
  if (unlimited) return { ok: true };
  if (used_bytes + additionalBytes > quota_bytes) {
    return {
      ok: false,
      error: 'Storage quota exceeded. Delete files or contact support.',
      used_bytes,
      quota_bytes,
    };
  }
  return { ok: true };
}

/** Format bytes. */
function formatBytes(n) {
  const b = Number(n) || 0;
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  return `${(b / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

module.exports = {
  getUserStorageBytes,
  getUserQuota,
  assertStorageAvailable,
  formatBytes,
};
