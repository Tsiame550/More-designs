/**
 * Temporary local auth bypass (more_AUTH_DISABLED=1).
 * Leaves Google/password/magic auth intact — turn the flag off to restore.
 */

const { v4: uuidv4 } = require('uuid');
const db = require('./db');
const { sign } = require('./jwt');

const DEV_EMAIL = 'local-dev@more.local';
const DEV_USERNAME = 'localdev';
const DEV_NAME = 'Local Dev';

function isAuthDisabled() {
  const v = String(process.env.more_AUTH_DISABLED || '').trim().toLowerCase();
  return v === '1' || v === 'true' || v === 'yes' || v === 'on';
}

function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

async function ensureLocalDevUser() {
  let user = await db.get(`SELECT * FROM users WHERE email = ?`, [DEV_EMAIL]);
  if (user) return user;

  const id = uuidv4();
  const ts = now();
  await db.run(
    `INSERT INTO users (id, email, name, avatar_url, email_verified, username, created_at, updated_at)
     VALUES (?, ?, ?, NULL, 1, ?, ?, ?)`,
    [id, DEV_EMAIL, DEV_NAME, DEV_USERNAME, ts, ts]
  );
  user = await db.get(`SELECT * FROM users WHERE id = ?`, [id]);
  if (!user) throw new Error('Failed to create local bypass user');
  return user;
}

async function issueDevSession() {
  if (!isAuthDisabled()) {
    const err = new Error('Auth bypass is disabled');
    err.status = 404;
    throw err;
  }
  const user = await ensureLocalDevUser();
  const { token, jti, expiresAt } = sign(user.id);
  const ts = now();
  await db.run(
    `INSERT INTO sessions (id, user_id, jwt_jti, expires_at, created_at) VALUES (?, ?, ?, ?, ?)`,
    [uuidv4(), user.id, jti, expiresAt, ts]
  );
  await db.run(`UPDATE users SET last_active_at = ? WHERE id = ?`, [ts, user.id]);
  return { token, user };
}

module.exports = {
  isAuthDisabled,
  ensureLocalDevUser,
  issueDevSession,
  DEV_EMAIL,
};
