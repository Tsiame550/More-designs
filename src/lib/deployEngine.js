/**
 * deployEngine.js — Shared deploy history, credentials, and execution
 */

'use strict';

const { v4: uuidv4 } = require('uuid');
const db = require('./db');
const { encrypt, decrypt } = require('./secretBox');
const { runProviderDeploy } = require('./deployProviders');
const { assertDeployAllowed } = require('./deployLimits');

/** Read the current time for deploy engine. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Compute mask token. */
function maskToken(token) {
  if (!token || token.length < 8) return '••••';
  return token.slice(0, 4) + '••••' + token.slice(-4);
}

/** Compute mask meta. Returns m. */
function maskMeta(provider, meta) {
  const m = { ...meta };
  if (provider === 'ftp' && m.password) m.password = '••••••••';
  return m;
}

/** Save history. Accesses database state. */
async function saveHistory(userId, row) {
  await db.run(
    `INSERT INTO deploy_history (id, user_id, provider, status, url, message, format, error_detail, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      row.id, userId, row.provider, row.status, row.url || null,
      row.message || null, row.format || null, row.error_detail || null, now(),
    ]
  );
}

/** Read credential. Returns an object containing token, meta. Accesses database state. */
async function getCredential(userId, provider) {
  const row = await db.get(
    `SELECT secret, meta FROM deploy_credentials WHERE user_id = ? AND provider = ?`,
    [userId, provider]
  );
  if (!row) return null;
  return {
    token: decrypt(row.secret),
    meta: row.meta ? JSON.parse(row.meta) : {},
  };
}

/** Compute execute deploy. Returns an object containing ok, id. */
async function executeDeploy(userId, provider, zipPath, format = 'html', { skipLimit = false, fileId } = {}) {
  await require('./designPublishingPolicy').assertHostedToolFile(userId,fileId);
  if (!skipLimit) {
    const limitCheck = await assertDeployAllowed(userId);
    if (!limitCheck.ok) {
      const err = new Error(limitCheck.error);
      err.status = 429;
      err.quota = limitCheck;
      throw err;
    }
  }

  const cred = await getCredential(userId, provider);
  if (!cred) {
    const err = new Error(`Connect ${provider} first (save credentials in deploy settings)`);
    err.status = 400;
    throw err;
  }

  const histId = uuidv4();
  try {
    const result = await runProviderDeploy(provider, cred, zipPath);
    await saveHistory(userId, {
      id: histId,
      provider,
      status: 'success',
      url: result.url,
      message: result.message,
      format,
      error_detail: result.detail || null,
    });
    return { ok: true, id: histId, ...result };
  } catch (err) {
    await saveHistory(userId, {
      id: histId,
      provider,
      status: 'error',
      url: null,
      message: err.message,
      format,
      error_detail: err.stack || String(err),
    });
    throw err;
  }
}

module.exports = {
  now,
  maskToken,
  maskMeta,
  saveHistory,
  getCredential,
  executeDeploy,
  encrypt,
};
