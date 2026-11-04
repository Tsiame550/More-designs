/**
 * Idempotent cloud-save batches (Phase B).
 *
 * Clients send save_batch_id + base_version. Retries with the same batch id
 * must not apply the document twice.
 */

'use strict';

const db = require('./db');

/**
 * Return a UTC database timestamp for save batch bookkeeping.
 */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/**
 * Look up a file/client save batch so retries can distinguish a completed operation from an unclaimed
 * request.
 */
async function getBatch(fileId, saveBatchId) {
  if (!fileId || !saveBatchId) return null;
  return db.get(
    `SELECT file_id, save_batch_id, client_id, base_version, result_revision, created_at
     FROM file_save_batches WHERE file_id = ? AND save_batch_id = ?`,
    [fileId, saveBatchId]
  );
}

/**
 * Claim a batch id before writing, or return a prior completed result.
 * @returns {{ kind: 'replay', revision: number } | { kind: 'claim' } | { kind: 'busy' }}
 */
async function claimOrReplay(fileId, saveBatchId, clientId, baseVersion) {
  const existing = await getBatch(fileId, saveBatchId);
  if (existing) {
    if (existing.result_revision != null) {
      return { kind: 'replay', revision: Number(existing.result_revision) };
    }
    return { kind: 'busy' };
  }

  try {
    await db.run(
      `INSERT INTO file_save_batches
         (file_id, save_batch_id, client_id, base_version, result_revision, created_at)
       VALUES (?, ?, ?, ?, NULL, ?)`,
      [fileId, saveBatchId, clientId || null, baseVersion != null ? Number(baseVersion) : null, now()]
    );
    return { kind: 'claim' };
  } catch (err) {
    // Concurrent claim — re-read
    const again = await getBatch(fileId, saveBatchId);
    if (again && again.result_revision != null) {
      return { kind: 'replay', revision: Number(again.result_revision) };
    }
    if (again) return { kind: 'busy' };
    throw err;
  }
}

/**
 * Store the acknowledged result revision for a previously claimed batch; later retries can replay that
 * result.
 */
async function completeBatch(fileId, saveBatchId, resultRevision) {
  await db.run(
    `UPDATE file_save_batches SET result_revision = ? WHERE file_id = ? AND save_batch_id = ?`,
    [Number(resultRevision), fileId, saveBatchId]
  );
}

/**
 * Remove an unfinished batch claim without deleting a completed save result.
 */
async function abandonBatch(fileId, saveBatchId) {
  await db.run(
    `DELETE FROM file_save_batches WHERE file_id = ? AND save_batch_id = ? AND result_revision IS NULL`,
    [fileId, saveBatchId]
  );
}

module.exports = {
  getBatch,
  claimOrReplay,
  completeBatch,
  abandonBatch,
};
