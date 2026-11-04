/**
 * trashPurge.js — Permanently delete files in trash older than N days
 */

'use strict';

const db = require('../lib/db');
const { deleteCanvas } = require('../lib/canvas');

const DEFAULT_RETENTION_DAYS = parseInt(process.env.TRASH_RETENTION_DAYS || '30', 10);

/** Compute cutoff sql. Returns the transformed text. */
function cutoffSql(days) {
  const d = new Date(Date.now() - days * 86400000);
  return d.toISOString().replace('T', ' ').replace('Z', '');
}

/** Compute purge expired trash. Returns an object containing purged, cutoff. Accesses database state. */
async function purgeExpiredTrash(days = DEFAULT_RETENTION_DAYS) {
  const cutoff = cutoffSql(days);
  const rows = await db.all(
    `SELECT id FROM files WHERE deleted_at IS NOT NULL AND deleted_at < ?`,
    [cutoff]
  );
  let purged = 0;
  for (const row of rows) {
    try {
      deleteCanvas(row.id);
      await db.run(`DELETE FROM files WHERE id = ?`, [row.id]);
      purged++;
    } catch (err) {
      console.error('[trashPurge]', row.id, err.message);
    }
  }
  if (purged) console.log(`[trashPurge] Permanently removed ${purged} file(s) older than ${days} days`);
  return { purged, cutoff };
}

/** Start trash purge scheduler. Returns the result of setInterval. */
function startTrashPurgeScheduler(intervalMs = 24 * 3600000) {
  const run = /** Compute run. Returns the result of purgeExpiredTrash.catch. */ () => purgeExpiredTrash().catch(/** Handle a rejected start trash purge scheduler operation. */ err => console.error('[trashPurge]', err.message));
  run();
  return setInterval(run, intervalMs);
}

module.exports = { purgeExpiredTrash, startTrashPurgeScheduler, DEFAULT_RETENTION_DAYS };
