/**
 * adminAuth.js — TOTP, API keys, login-failure tracking, 2FA challenges
 */

'use strict';

const crypto = require('crypto');
const { generateSecret, generateURI, verify } = require('otplib');
const { v4: uuidv4 } = require('uuid');
const db = require('./db');
const { sendAdminAlertEmail, sendAdminOtpEmail } = require('./mailer');

const LOGIN_FAIL_ALERT_THRESHOLD = parseInt(process.env.ADMIN_LOGIN_FAIL_ALERT_THRESHOLD || '5', 10);
const LOGIN_FAIL_ALERT_WINDOW_MS = parseInt(process.env.ADMIN_LOGIN_FAIL_ALERT_WINDOW_MS || String(15 * 60 * 1000), 10);
const OTP_TTL_MS = parseInt(process.env.ADMIN_OTP_TTL_MS || String(10 * 60 * 1000), 10);
const CHALLENGE_TTL_MS = parseInt(process.env.ADMIN_2FA_CHALLENGE_TTL_MS || String(10 * 60 * 1000), 10);

/** @type {Map<string, { count: number, windowStart: number, alerted: boolean }>} */
const loginFailuresByIp = new Map();

function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

function hashValue(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function getClientIp(req) {
  return (
    req.ip ||
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    'unknown'
  );
}

function recordLoginFailure(ip, email, req) {
  const ts = Date.now();
  let state = loginFailuresByIp.get(ip) || { count: 0, windowStart: ts, alerted: false };
  if (ts - state.windowStart > LOGIN_FAIL_ALERT_WINDOW_MS) {
    state = { count: 0, windowStart: ts, alerted: false };
  }
  state.count += 1;
  loginFailuresByIp.set(ip, state);

  if (state.count >= LOGIN_FAIL_ALERT_THRESHOLD && !state.alerted) {
    state.alerted = true;
    loginFailuresByIp.set(ip, state);
    notifyFailedLoginAlert(ip, email, state.count, req).catch(err => {
      console.error('[adminAuth] failed login alert:', err.message);
    });
  }
}

function clearLoginFailures(ip) {
  loginFailuresByIp.delete(ip);
}

async function notifyFailedLoginAlert(ip, email, count, req) {
  const ownerEmail = process.env.ADMIN_EMAIL || process.env.ADMIN_ALERT_EMAIL;
  if (!ownerEmail) {
    console.warn(`[adminAuth] ${count} failed admin logins from ${ip} (email=${email || 'unknown'}) — set ADMIN_EMAIL to receive alerts`);
    return;
  }
  const ua = req?.headers?.['user-agent'] || 'unknown';
  await sendAdminAlertEmail(ownerEmail, {
    subject: `[more Admin] ${count} failed login attempts`,
    body: `${count} failed admin login attempts from IP ${ip} in the last ${Math.round(LOGIN_FAIL_ALERT_WINDOW_MS / 60000)} minutes.\n\nEmail attempted: ${email || 'unknown'}\nUser-Agent: ${ua}\nTime: ${new Date().toISOString()}`,
  });
}

async function createAdminSession(userId, req) {
  const { sign } = require('./jwt');
  const { token, jti, expiresAt } = sign(userId);
  const ip = getClientIp(req);
  const ua = (req.headers['user-agent'] || '').slice(0, 500);
  await db.run(
    `INSERT INTO sessions (id, user_id, jwt_jti, expires_at, created_at, session_kind, ip_address, user_agent, last_active_at)
     VALUES (?, ?, ?, ?, ?, 'admin', ?, ?, ?)`,
    [uuidv4(), userId, jti, expiresAt, now(), ip, ua, now()]
  );
  return token;
}

async function touchAdminSession(jti) {
  if (!jti) return;
  await db.run(
    `UPDATE sessions SET last_active_at = ? WHERE jwt_jti = ? AND session_kind = 'admin'`,
    [now(), jti]
  );
}

async function isAdminSessionIdle(jti) {
  const idleMs = parseInt(process.env.ADMIN_IDLE_TIMEOUT_MS || String(30 * 60 * 1000), 10);
  if (!idleMs) return false;
  const row = await db.get(
    `SELECT last_active_at FROM sessions WHERE jwt_jti = ? AND session_kind = 'admin'`,
    [jti]
  );
  if (!row?.last_active_at) return false;
  const last = new Date(row.last_active_at.replace(' ', 'T') + 'Z').getTime();
  return Date.now() - last > idleMs;
}

async function getTotpRecord(userId) {
  return db.get(`SELECT * FROM admin_totp WHERE user_id = ? AND enabled = 1`, [userId]);
}

async function getTotpSetup(userId) {
  return db.get(`SELECT * FROM admin_totp WHERE user_id = ?`, [userId]);
}

function generateTotpSecret() {
  return generateSecret();
}

function totpUri(email, secret) {
  const issuer = process.env.ADMIN_TOTP_ISSUER || 'more Admin';
  return generateURI({ issuer, label: email, secret });
}

async function verifyTotpCode(secret, code) {
  if (!secret || !code) return false;
  try {
    const result = await verify({
      secret,
      token: String(code).replace(/\s/g, ''),
      epochTolerance: 1,
    });
    return !!result.valid;
  } catch {
    return false;
  }
}

async function saveTotpSetup(userId, secret) {
  const existing = await db.get(`SELECT user_id FROM admin_totp WHERE user_id = ?`, [userId]);
  if (existing) {
    await db.run(
      `UPDATE admin_totp SET secret = ?, enabled = 0, updated_at = ? WHERE user_id = ?`,
      [secret, now(), userId]
    );
  } else {
    await db.run(
      `INSERT INTO admin_totp (user_id, secret, enabled, created_at, updated_at) VALUES (?, ?, 0, ?, ?)`,
      [userId, secret, now(), now()]
    );
  }
}

async function enableTotp(userId) {
  await db.run(`UPDATE admin_totp SET enabled = 1, updated_at = ? WHERE user_id = ?`, [now(), userId]);
}

async function disableTotp(userId) {
  await db.run(`DELETE FROM admin_totp WHERE user_id = ?`, [userId]);
}

function ownerRequires2fa(user) {
  if (user.role !== 'owner') return false;
  const mode = (process.env.ADMIN_2FA_MODE || 'totp').toLowerCase();
  if (mode === 'off') return false;
  return true;
}

async function needs2faStep(user) {
  if (!ownerRequires2fa(user)) return false;
  const mode = (process.env.ADMIN_2FA_MODE || 'totp').toLowerCase();
  if (mode === 'email') return true;
  const totp = await getTotpRecord(user.id);
  if (totp) return true;
  // Owner without TOTP configured — require email OTP until they set up TOTP
  return mode === 'totp' || mode === 'auto';
}

async function create2faChallenge(user, req) {
  const challengeId = uuidv4();
  const totp = await getTotpRecord(user.id);
  const mode = totp ? 'totp' : 'email';

  let code = null;
  if (mode === 'email') {
    code = String(crypto.randomInt(100000, 999999));
    try {
      await sendAdminOtpEmail(user.email, code);
    } catch (err) {
      console.error('[adminAuth] OTP email failed:', err.message);
      if (process.env.NODE_ENV !== 'production') {
        console.log(`[adminAuth] Dev OTP for ${user.email}: ${code}`);
      } else {
        throw err;
      }
    }
  }

  const expiresAtMs = Date.now() + CHALLENGE_TTL_MS;
  await db.run(
    `INSERT INTO admin_2fa_challenges (id, user_id, code_hash, method, ip, expires_at_ms, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      challengeId,
      user.id,
      code ? hashValue(code) : null,
      mode,
      getClientIp(req),
      expiresAtMs,
      now(),
    ]
  );

  // Best-effort cleanup of expired challenges
  db.run(`DELETE FROM admin_2fa_challenges WHERE expires_at_ms < ?`, [Date.now() - 60000]).catch(() => {});

  return { challengeId, method: mode };
}

async function verify2faChallenge(challengeId, code, req) {
  const ch = await db.get(`SELECT * FROM admin_2fa_challenges WHERE id = ?`, [challengeId]);
  if (!ch) return { ok: false, error: 'Challenge expired or invalid' };
  if (Date.now() > Number(ch.expires_at_ms)) {
    await db.run(`DELETE FROM admin_2fa_challenges WHERE id = ?`, [challengeId]);
    return { ok: false, error: 'Challenge expired' };
  }
  if (ch.ip && ch.ip !== getClientIp(req)) {
    return { ok: false, error: 'Challenge IP mismatch' };
  }

  await db.run(`DELETE FROM admin_2fa_challenges WHERE id = ?`, [challengeId]);
  return {
    ok: true,
    userId: ch.user_id,
    method: ch.method,
    codeHash: ch.code_hash,
  };
}

async function verify2faCode(user, challenge, code) {
  if (challenge.method === 'email') {
    if (!challenge.codeHash || hashValue(String(code).trim()) !== challenge.codeHash) {
      return false;
    }
    return true;
  }
  const totp = await getTotpRecord(user.id);
  if (!totp) return false;
  return verifyTotpCode(totp.secret, code);
}

async function validateApiKey(rawKey) {
  if (!rawKey || !rawKey.startsWith('sav_')) return null;
  const keyHash = hashValue(rawKey);
  const row = await db.get(
    `SELECT k.*, u.id AS uid, u.email, u.name, u.role, u.suspended, u.plan, u.email_verified,
            u.avatar_url, u.username, u.bio, u.website, u.location, u.created_at, u.updated_at
     FROM admin_api_keys k
     JOIN users u ON u.id = k.user_id
     WHERE k.key_hash = ? AND k.revoked_at IS NULL
       AND (k.expires_at IS NULL OR (k.expires_at || 'Z')::timestamptz > NOW())`,
    [keyHash]
  );
  if (!row || row.suspended) return null;
  if (row.role !== 'owner' && row.role !== 'admin') return null;
  await db.run(`UPDATE admin_api_keys SET last_used_at = ? WHERE id = ?`, [now(), row.id]);
  return row;
}

async function listApiKeys(userId) {
  return db.all(
    `SELECT id, label, key_prefix, created_at, last_used_at, expires_at, revoked_at
     FROM admin_api_keys WHERE user_id = ? ORDER BY created_at DESC`,
    [userId]
  );
}

async function createApiKey(userId, label, expiresAt = null) {
  const raw = 'sav_' + crypto.randomBytes(32).toString('hex');
  const id = uuidv4();
  await db.run(
    `INSERT INTO admin_api_keys (id, user_id, label, key_hash, key_prefix, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, userId, label || 'API key', hashValue(raw), raw.slice(0, 12) + '…', now(), expiresAt]
  );
  return { id, key: raw, label: label || 'API key' };
}

async function revokeApiKey(userId, keyId) {
  const row = await db.get(`SELECT id FROM admin_api_keys WHERE id = ? AND user_id = ?`, [keyId, userId]);
  if (!row) return false;
  await db.run(`UPDATE admin_api_keys SET revoked_at = ? WHERE id = ?`, [now(), keyId]);
  return true;
}

async function listAdminSessions() {
  return db.all(
    `SELECT s.id, s.user_id, s.jwt_jti, s.created_at, s.expires_at, s.ip_address, s.user_agent, s.last_active_at,
            u.email, u.name, u.role
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.session_kind = 'admin'
       AND (s.expires_at || 'Z')::timestamptz > NOW()
     ORDER BY s.last_active_at DESC NULLS LAST, s.created_at DESC
     LIMIT 200`
  );
}

async function revokeAdminSession(sessionId, requesterId) {
  const row = await db.get(`SELECT id, user_id FROM sessions WHERE id = ? AND session_kind = 'admin'`, [sessionId]);
  if (!row) return false;
  await db.run(`DELETE FROM sessions WHERE id = ?`, [sessionId]);
  return true;
}

async function revokeOtherAdminSessions(userId, currentJti) {
  if (currentJti) {
    await db.run(
      `DELETE FROM sessions WHERE user_id = ? AND session_kind = 'admin' AND jwt_jti != ?`,
      [userId, currentJti]
    );
  } else {
    await db.run(`DELETE FROM sessions WHERE user_id = ? AND session_kind = 'admin'`, [userId]);
  }
}

module.exports = {
  getClientIp,
  recordLoginFailure,
  clearLoginFailures,
  createAdminSession,
  touchAdminSession,
  isAdminSessionIdle,
  getTotpRecord,
  getTotpSetup,
  generateTotpSecret,
  totpUri,
  verifyTotpCode,
  saveTotpSetup,
  enableTotp,
  disableTotp,
  ownerRequires2fa,
  needs2faStep,
  create2faChallenge,
  verify2faChallenge,
  verify2faCode,
  validateApiKey,
  listApiKeys,
  createApiKey,
  revokeApiKey,
  listAdminSessions,
  revokeAdminSession,
  revokeOtherAdminSessions,
};
