/**
 * routes/auth.js — more Backend
 *
 * POST  /auth/magic/request   — request magic link email
 * GET   /auth/magic/verify    — consume token, issue JWT
 * POST  /auth/verify          — validate an existing JWT (used by verify.html)
 * GET   /auth/me              — get current user
 * DELETE /auth/me             — permanently delete current account
 * POST  /auth/logout          — revoke session
 * GET   /auth/google          — redirect to Google OAuth
 * GET   /auth/google/callback — handle Google OAuth callback
 */

const express = require('express');
const authFrontendOrigin = require('../lib/authFrontendOrigin');
const crypto  = require('crypto');
const { v4: uuidv4 } = require('uuid');

const db              = require('../lib/db');
const { detectCountry } = require('../lib/analytics');
const { sign }        = require('../lib/jwt');
const { sendMagicLink, sendVerificationEmail, sendPasswordResetCode, sendShareLinkEmail } = require('../lib/mailer');
const { requireAuth, findLiveSession } = require('../middleware/auth');
const { isAuthDisabled, issueDevSession } = require('../lib/authBypass');
const { deleteCanvas } = require('../lib/canvas');
const { adminLoginSecurityChain, getClientIp, resetRateLimits } = require('../middleware/adminSecurity');
const {
  recordLoginFailure,
  clearLoginFailures,
  createAdminSession,
  needs2faStep,
  create2faChallenge,
  verify2faChallenge,
  verify2faCode,
} = require('../lib/adminAuth');
const { validateSignupEmail, validateInviteForSignup, consumeInviteCode } = require('../lib/registrationPolicy');

const router = express.Router();

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Hash token. Returns the result of crypto.createHash.update.digest. */
function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

/** Read the current time for auth. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Compute upsert user. Returns an object containing user, isNew. Accesses database state. */
async function upsertUser({ email, name, avatarUrl, country = null }) {
  let user = await db.get(`SELECT * FROM users WHERE email = ?`, [email]);
  let isNew = false;
  if (!user) {
    isNew = true;
    const id = uuidv4();
    const ts = now();
    await db.run(
      `INSERT INTO users (id, email, name, avatar_url, email_verified, signup_country, created_at, updated_at)
       VALUES (?, ?, ?, ?, 1, ?, ?, ?)`,
      [id, email, name || null, avatarUrl || null, country, ts, ts]
    );
    user = await db.get(`SELECT * FROM users WHERE id = ?`, [id]);
    if (!user) throw new Error(`upsertUser: failed to create user for ${email}`);
  } else if (name || avatarUrl) {
    await db.run(
      `UPDATE users SET name = COALESCE(?, name), avatar_url = COALESCE(?, avatar_url), updated_at = ? WHERE id = ?`,
      [name || null, avatarUrl || null, now(), user.id]
    );
    user = await db.get(`SELECT * FROM users WHERE id = ?`, [user.id]);
  }
  return { user, isNew };
}
async function createSession(userId, store = db) {
  if (!userId) throw new Error('createSession called with empty userId');
  const userExists = await store.get(`SELECT id FROM users WHERE id = ?`, [userId]);
  if (!userExists) throw new Error(`createSession: user ${userId} not found in DB`);
  const { token, jti, expiresAt } = sign(userId);
  const ts = now();
  await store.run(
  `INSERT INTO sessions (id, user_id, jwt_jti, expires_at, created_at) VALUES (?, ?, ?, ?, ?)`,
  [uuidv4(), userId, jti, expiresAt, ts]
  );
  await store.run(`UPDATE users SET last_active_at = ? WHERE id = ?`, [ts, userId]);
  return token;
}

/** Compute safe user. Returns an object containing id, email, name, avatar_url, username, bio. */
function safeUser(user) {
  return {
    id:         user.id,
    email:      user.email,
    name:       user.name,
    avatar_url: user.avatar_url,
    username:   user.username   || '',
    bio:        user.bio        || '',
    website:    user.website    || '',
    location:   user.location   || '',
    created_at: user.created_at,
    role:       user.role || 'member',
    plan:       user.plan || 'free',
    google_connected: Boolean(user.google_sub),
  };
}

// ── Password auth ─────────────────────────────────────────────────────────────

const bcrypt = require('bcryptjs');

const VERIFICATION_MINUTES = 15;
const VERIFICATION_ATTEMPTS = 5;
const CODE_RESEND_SECONDS = 60;

function verificationHash(userId, code, purpose = 'email-verification') {
  return crypto.createHmac('sha256', process.env.JWT_SECRET)
    .update(purpose + ':' + userId + ':' + code).digest('hex');
}

async function issueVerificationCode(userId, email, resetPassword = false) {
  const table = resetPassword ? 'password_reset_codes' : 'email_verification_codes';
  const purpose = resetPassword ? 'password-reset' : 'email-verification';
  const sendCode = resetPassword ? sendPasswordResetCode : sendVerificationEmail;
  const code = String(crypto.randomInt(1000000)).padStart(6, '0');
  const hash = verificationHash(userId, code, purpose);
  const issued = await db.get(
    `INSERT INTO ${table} (user_id, code_hash, expires_at)
     SELECT id, ?, NOW() + (? * INTERVAL '1 minute')
     FROM users WHERE id = ? AND (? OR email_verified = 0) AND COALESCE(suspended, 0) = 0
     FOR UPDATE
     ON CONFLICT (user_id) DO UPDATE
       SET code_hash = EXCLUDED.code_hash, issued_at = NOW(), expires_at = EXCLUDED.expires_at, attempts = 0
       WHERE ${table}.issued_at <= NOW() - (? * INTERVAL '1 second')
     RETURNING user_id`,
    [hash, VERIFICATION_MINUTES, userId, resetPassword, CODE_RESEND_SECONDS]
  );
  if (!issued) return false;
  try {
    await sendCode(email, code, VERIFICATION_MINUTES);
    return true;
  } catch (err) {
    await db.run(`DELETE FROM ${table} WHERE user_id = ? AND code_hash = ?`, [userId, hash]);
    console.error('[Auth] %s email could not be sent:', purpose, err.code || 'MAIL_ERROR');
    return false;
  }
}

// POST /auth/register
// Body: { email, password, invite_code? }
router.post('/register', /** Handle POST /register requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { email, password, invite_code } = req.body || {};
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Valid email required' });
  }
  if (!password || password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  const normalised = email.toLowerCase().trim();

  const domainCheck = await validateSignupEmail(normalised);
  if (!domainCheck.ok) return res.status(403).json({ error: domainCheck.error });

  const inviteCheck = await validateInviteForSignup(invite_code);
  if (!inviteCheck.ok) return res.status(403).json({ error: inviteCheck.error });

  const existing = await db.get(`SELECT id, email_verified FROM users WHERE email = ?`, [normalised]);
  if (existing) {
    if (!existing.email_verified) {
      // Resend verification rather than silently failing
      return res.status(409).json({
        error: 'An account with this email already exists but is not verified. Check your inbox or request a new verification email.',
        code: 'UNVERIFIED',
      });
    }
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const hash = await bcrypt.hash(password, 12);
  const id = uuidv4();
  const ts = now();
  const country = detectCountry(req);
  await db.run(
    `INSERT INTO users (id, email, password_hash, email_verified, signup_country, created_at, updated_at)
     VALUES (?, ?, ?, 0, ?, ?, ?)`,
    [id, normalised, hash, country, ts, ts]
  );

  if (invite_code) await consumeInviteCode(invite_code);

  const codeSent = await issueVerificationCode(id, normalised);
  res.status(201).json({ pending_verification: true, code_sent: codeSent });
});

// GET /auth/verify-email?token=<raw>&id=<tokenId>
// Verifies the user's email, marks email_verified=1, issues a session, redirects to verify.html
router.get('/verify-email', /** Handle GET /verify-email requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { token: raw, id: tokenId } = req.query;
  if (typeof raw !== 'string' || typeof tokenId !== 'string') {
    return res.status(400).json({ error: 'Missing token or id' });
  }

  const base = authFrontendOrigin(req);
  let token;
  await db.transaction(async (tx) => {
    const record = await tx.get(
      `SELECT mt.user_id FROM magic_tokens mt JOIN users u ON u.id = mt.user_id
       WHERE mt.id = ? AND mt.token_hash = ? AND mt.used = 0
       AND (mt.expires_at || 'Z')::timestamptz > NOW()
       AND u.email_verified = 0 AND COALESCE(u.suspended, 0) = 0
       FOR UPDATE OF u`,
      [tokenId, hashToken(raw)]
    );
    if (!record) return;
    const used = await tx.get('UPDATE magic_tokens SET used = 1 WHERE id = ? AND used = 0 RETURNING id', [tokenId]);
    if (!used) return;
    await tx.run('UPDATE users SET email_verified = 1, updated_at = ? WHERE id = ?', [now(), record.user_id]);
    await tx.run('DELETE FROM email_verification_codes WHERE user_id = ?', [record.user_id]);
    token = await createSession(record.user_id, tx);
  });

  if (!token) return res.redirect(`${base}/error.html?code=401`);
  return res.redirect(`${base}/verify.html?auth_token=${token}&new_user=1`);
});

router.post('/verify-email', async (req, res) => {
  const { email, code } = req.body || {};
  if (typeof email !== 'string' || typeof code !== 'string' || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: 'Enter your email address and six-digit code.' });
  }

  let verified;
  await db.transaction(async (tx) => {
    const user = await tx.get(
      `SELECT * FROM users WHERE email = ? AND email_verified = 0 AND COALESCE(suspended, 0) = 0 FOR UPDATE`,
      [email.toLowerCase().trim()]
    );
    if (!user) return;
    const challenge = await tx.get(
      `SELECT code_hash FROM email_verification_codes
       WHERE user_id = ? AND expires_at > NOW() AND attempts < ? FOR UPDATE`,
      [user.id, VERIFICATION_ATTEMPTS]
    );
    if (!challenge) return;
    const hash = verificationHash(user.id, code);
    if (!crypto.timingSafeEqual(Buffer.from(challenge.code_hash, 'hex'), Buffer.from(hash, 'hex'))) {
      await tx.run('UPDATE email_verification_codes SET attempts = attempts + 1 WHERE user_id = ?', [user.id]);
      return;
    }
    await tx.run('UPDATE users SET email_verified = 1, updated_at = ? WHERE id = ?', [now(), user.id]);
    await tx.run('DELETE FROM email_verification_codes WHERE user_id = ?', [user.id]);
    const token = await createSession(user.id, tx);
    verified = { token, user: safeUser(user), new_user: true };
  });

  if (!verified) return res.status(400).json({ error: 'This code could not be verified. Check it or request a new code.' });
  res.json(verified);
});

router.post('/resend-verification', magicRateLimit, async (req, res) => {
  const { email } = req.body || {};
  if (typeof email !== 'string' || !email.trim()) return res.status(400).json({ error: 'Email required' });

  const normalised = email.toLowerCase().trim();
  const user = await db.get('SELECT id FROM users WHERE email = ? AND email_verified = 0', [normalised]);
  if (user) await issueVerificationCode(user.id, normalised);

  res.json({ ok: true, message: 'If a new code is available for this account, it will arrive by email.' });
});

// POST /auth/login
// Body: { email, password }
async function passwordRateLimit(req, res, next) {
  try {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const result = await rateLimitStore.consume('password:login:' + ip, 15, 15 * 60 * 1000);
    if (result.unavailable) return res.status(503).json({ error: 'Sign-in is temporarily unavailable' });
    if (!result.ok) {
      res.set('Retry-After', String(result.retryAfterSeconds));
      return res.status(429).json({ error: 'Too many sign-in attempts. Try again later.' });
    }
    next();
  } catch (error) {
    next(error);
  }
}

router.post('/login', passwordRateLimit, /** Handle POST /login requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password || email.length > 254 || password.length > 1024) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  const normalised = email.toLowerCase().trim();
  const user = await db.get(`SELECT * FROM users WHERE email = ?`, [normalised]);
  if (!user || !user.password_hash) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  if (!user.email_verified) {
    return res.status(403).json({
      error: 'Please verify your email address before signing in. Enter the verification code from your email.',
      code: 'EMAIL_UNVERIFIED',
    });
  }

  if (user.suspended) {
    return res.status(403).json({ error: 'This account has been suspended.', code: 'SUSPENDED' });
  }

  const token = await createSession(user.id);
  res.json({ token, user: safeUser(user) });
});

// POST /auth/password/reset-request
router.post('/password/reset-request', magicRateLimit, async (req, res) => {
  const { email } = req.body || {};
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ error: 'Valid email required' });
  }

  if (!process.env.SMTP_HOST) {
    return res.status(503).json({ error: 'Email delivery is unavailable. Try again later.' });
  }
  const normalised = email.toLowerCase().trim();
  const user = await db.get('SELECT id FROM users WHERE email = ?', [normalised]);
  if (user) await issueVerificationCode(user.id, normalised, true);

  res.json({ ok: true, retry_after_seconds: CODE_RESEND_SECONDS });
});

router.post('/password/reset', async (req, res) => {
  const { email, code, password } = req.body || {};
  if (typeof email !== 'string' || typeof code !== 'string' || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: 'Enter your email and six-digit reset code.' });
  }
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ error: 'Use a password of at least 8 characters and at most 72 bytes.' });
  }

  let reset = false;
  await db.transaction(async (tx) => {
    const user = await tx.get(
      'SELECT id FROM users WHERE email = ? AND COALESCE(suspended, 0) = 0 FOR UPDATE',
      [email.toLowerCase().trim()]
    );
    if (!user) return;
    const challenge = await tx.get(
      `SELECT code_hash FROM password_reset_codes
       WHERE user_id = ? AND expires_at > NOW() AND attempts < ? FOR UPDATE`,
      [user.id, VERIFICATION_ATTEMPTS]
    );
    if (!challenge) return;
    const hash = verificationHash(user.id, code, 'password-reset');
    if (!crypto.timingSafeEqual(Buffer.from(challenge.code_hash, 'hex'), Buffer.from(hash, 'hex'))) {
      await tx.run('UPDATE password_reset_codes SET attempts = attempts + 1 WHERE user_id = ?', [user.id]);
      return;
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await tx.run('UPDATE users SET password_hash = ?, email_verified = 1, updated_at = ? WHERE id = ?', [passwordHash, now(), user.id]);
    await tx.run('DELETE FROM email_verification_codes WHERE user_id = ?', [user.id]);
    await tx.run('DELETE FROM password_reset_codes WHERE user_id = ?', [user.id]);
    await tx.run('DELETE FROM magic_tokens WHERE user_id = ? AND used = 0', [user.id]);
    await tx.run('DELETE FROM sessions WHERE user_id = ?', [user.id]);
    reset = true;
  });

  if (!reset) return res.status(400).json({ error: 'This code could not be verified. Check it or request a new code.' });
  res.json({ ok: true });
});

// PATCH /auth/me — also accept `password` field for password updates
// (overrides the existing handler below to add password support)

// ── Magic link ────────────────────────────────────────────────────────────────


// ── Rate limiting for magic link (Phase C: shared DB store) ───────────────────
const rateLimitStore = require('../lib/rateLimitStore');
const MAGIC_RATE_MAX = parseInt(process.env.MAGIC_RATE_LIMIT_MAX || '5', 10);
const MAGIC_RATE_WINDOW_MS = parseInt(process.env.MAGIC_RATE_LIMIT_WINDOW_MS || String(15 * 60 * 1000), 10);

/** Compute magic rate limit. Returns the result of res.status.json. Writes the HTTP response. */
async function magicRateLimit(req, res, next) {
  try {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const result = await rateLimitStore.consume(`magic:${ip}`, MAGIC_RATE_MAX, MAGIC_RATE_WINDOW_MS);
    if (!result.ok) {
      if (result.retryAfterSeconds) res.set('Retry-After', String(result.retryAfterSeconds));
      return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    }
    return next();
  } catch (err) {
    console.error('[auth] magicRateLimit:', err.message);
    return res.status(503).json({ error: 'Rate limit unavailable' });
  }
}

// POST /auth/magic/request
router.post('/magic/request', magicRateLimit, /** Handle POST /magic/request requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { email } = req.body;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Valid email required' });
  }

  const normalised = email.toLowerCase().trim();

  const existingUser = await db.get(`SELECT id FROM users WHERE email = ?`, [normalised]);
  if (!existingUser) {
    const domainCheck = await validateSignupEmail(normalised);
    if (!domainCheck.ok) return res.status(400).json({ error: domainCheck.error });
    const inviteCheck = await validateInviteForSignup(req.body?.invite_code);
    if (!inviteCheck.ok) return res.status(400).json({ error: inviteCheck.error });
  }

  // Upsert user
  const { user } = await upsertUser({ email: normalised, country: detectCountry(req) });

  // Create raw token + store hash (15 min TTL)
  const raw     = crypto.randomBytes(32).toString('hex');
  const hash    = hashToken(raw);
  const tokenId = uuidv4();
  const expires = new Date(Date.now() + 15 * 60 * 1000).toISOString().replace('T', ' ').replace('Z', '');

  // Purge any old unused tokens for this user
  await db.run(`DELETE FROM magic_tokens WHERE user_id = ? AND used = 0`, [user.id]);

  await db.run(
  `INSERT INTO magic_tokens (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)`,
  [tokenId, user.id, hash, expires, now()]
  );

  const base = authFrontendOrigin(req);
  const link = `${base}/auth/magic/verify?token=${raw}&id=${tokenId}`;

  await sendMagicLink(normalised, link);

  res.json({ ok: true, message: 'Magic link sent' });
});

// GET /auth/magic/verify?token=<raw>&id=<tokenId>
router.get('/magic/verify', /** Handle GET /magic/verify requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { token: raw, id: tokenId } = req.query;
  if (!raw || !tokenId) return res.status(400).json({ error: 'Missing token or id' });

  const hash   = hashToken(raw);
  const record = await db.get(
    `SELECT * FROM magic_tokens WHERE id = ? AND token_hash = ? AND used = 0 AND (expires_at || 'Z')::timestamptz > NOW()`,
    [tokenId, hash]
  );

  if (!record) return res.status(401).json({ error: 'Invalid or expired magic link' });

  // Mark used
  await db.run(`UPDATE magic_tokens SET used = 1 WHERE id = ?`, [tokenId]);

  const user     = await db.get(`SELECT * FROM users WHERE id = ?`, [record.user_id]);
  if (user.suspended) return res.status(403).json({ error: 'Account suspended' });
  // New user = account created within the last 2 minutes
  const accountAgeMs = Date.now() - new Date(user.created_at.replace(' ', 'T') + 'Z').getTime();
  const isNewUser = accountAgeMs < 2 * 60 * 1000;
  const token    = await createSession(user.id);

  // Redirect to frontend with token, or return JSON
  const accept = req.headers['accept'] || '';
  if (accept.includes('text/html')) {
    const base = authFrontendOrigin(req);
    return res.redirect(`${base}/?auth_token=${token}${isNewUser ? '&new_user=1' : ''}`);
  }

  res.json({ token, user: safeUser(user) });
});

// ── Token verify (used by verify.html frontend) ───────────────────────────────

// POST /auth/verify
// Body: { token: "<jwt>" }
// Validates the JWT and returns { token, user } so the frontend can confirm
// the session is live after a magic-link or OAuth redirect.
const { verify: jwtVerify } = require('../lib/jwt');

router.post('/verify', /** Handle POST /verify requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { token } = req.body || {};
  if (!token) {
    return res.status(400).json({ error: 'Missing token', code: 'TOKEN_INVALID' });
  }

  let decoded;
  try {
    decoded = jwtVerify(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ error: 'Invalid token', code: 'TOKEN_INVALID' });
  }

  // Check session is still active (not revoked via logout)
  const session = await findLiveSession(decoded);
  if (!session) {
    return res.status(401).json({ error: 'Session not found or revoked', code: 'TOKEN_EXPIRED' });
  }

  const user = await db.get(`SELECT * FROM users WHERE id = ?`, [decoded.sub]);
  if (!user) return res.status(401).json({ error: 'User not found', code: 'TOKEN_INVALID' });
  if (user.suspended) {
    return res.status(403).json({ error: 'Account suspended', code: 'SUSPENDED' });
  }
  if (!user.email_verified) {
    return res.status(403).json({
      error: 'Email not verified. Enter the verification code from your email.',
      code: 'EMAIL_UNVERIFIED',
    });
  }

  // new_user: true if the user's account was created in the last 2 minutes.
  // Recency is the only signal that works for both magic-link (no name yet)
  // and Google OAuth (name set immediately from profile).
  const accountAgeMs = Date.now() - new Date(user.created_at.replace(' ', 'T') + 'Z').getTime();
  const new_user = accountAgeMs < 2 * 60 * 1000;
  res.json({ token, user: safeUser(user), new_user });
});

// ── Current user ──────────────────────────────────────────────────────────────

// POST /auth/recovery-request — public account recovery queue
router.post('/recovery-request', /** Handle POST /recovery-request requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { email, reason } = req.body || {};
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Valid email required' });
  }
  const normalised = email.toLowerCase().trim();
  const user = await db.get(`SELECT id FROM users WHERE email = ?`, [normalised]);

  const pending = await db.get(
    `SELECT id FROM account_recovery_requests WHERE LOWER(email) = ? AND status = 'pending'`,
    [normalised]
  );
  if (pending) {
    return res.json({ ok: true, message: 'A recovery request is already pending for this email.' });
  }

  await db.run(
    `INSERT INTO account_recovery_requests (id, user_id, email, reason, status, created_at)
     VALUES (?, ?, ?, ?, 'pending', ?)`,
    [uuidv4(), user?.id || null, normalised, String(reason || '').slice(0, 2000), now()]
  );

  res.json({ ok: true, message: 'Recovery request submitted. Our team will review it shortly.' });
});

// GET /auth/config — public; used by the client to detect temporary auth bypass
router.get('/config', /** Handle GET /config requests. Writes the HTTP response. */ (_req, res) => {
  res.json({ authDisabled: isAuthDisabled() });
});

// POST /auth/dev-session — only when more_AUTH_DISABLED=1; issues a real JWT for local work
router.post('/dev-session', /** Handle POST /dev-session requests. Writes the HTTP response. */ async (req, res) => {
  if (!isAuthDisabled()) {
    return res.status(404).json({ error: 'Not found' });
  }
  try {
    const { token, user } = await issueDevSession();
    res.json({ token, user: safeUser(user), authDisabled: true });
  } catch (err) {
    console.error('[auth] dev-session failed:', err.message);
    res.status(500).json({ error: 'Could not create local session' });
  }
});

// GET /auth/me
router.get('/me', requireAuth, /** Handle GET /me requests. Writes the HTTP response. */ async (req, res) => {
  res.json({ user: safeUser(req.user), authDisabled: !!req.authBypass || isAuthDisabled() });
});

// DELETE /auth/me — self-serve permanent account deletion
router.delete('/me', requireAuth, /** Handle DELETE /me requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    if (req.authBypass || isAuthDisabled()) {
      return res.status(400).json({ error: 'Cannot delete account while local auth bypass is on' });
    }

    const userId = req.user.id;
    const user = await db.get(`SELECT id, email, role FROM users WHERE id = ?`, [userId]);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.role === 'owner') {
      return res.status(403).json({ error: 'Owner accounts cannot be self-deleted. Contact support.' });
    }

    const files = await db.all(`SELECT id FROM files WHERE owner_id = ?`, [userId]);
    for (const f of files) {
      try { deleteCanvas(f.id); } catch (_) {}
    }

    // Remove owned teams first (owner_id has no ON DELETE CASCADE)
    const ownedTeams = await db.all(`SELECT id FROM teams WHERE owner_id = ?`, [userId]);
    for (const t of ownedTeams) {
      await db.run(`DELETE FROM teams WHERE id = ?`, [t.id]);
    }

    // Clear non-cascading FKs that would block user delete
    await db.run(`DELETE FROM team_invites WHERE invited_by = ?`, [userId]);
    await db.run(`DELETE FROM comments WHERE author_id = ?`, [userId]);
    await db.run(`DELETE FROM versions WHERE created_by = ?`, [userId]);
    await db.run(`DELETE FROM team_files WHERE added_by = ?`, [userId]);
    await db.run(`DELETE FROM sessions WHERE user_id = ?`, [userId]);
    await db.run(`DELETE FROM magic_tokens WHERE user_id = ?`, [userId]);

    await db.run(`DELETE FROM users WHERE id = ?`, [userId]);
    res.json({ ok: true, deleted: userId });
  } catch (err) {
    console.error('[auth] DELETE /me failed:', err.message);
    res.status(500).json({ error: err.message || 'Could not delete account' });
  }
});

// ── Logout ────────────────────────────────────────────────────────────────────

// POST /auth/logout
// Revoke other sessions while retaining the authenticated browser session.
router.post('/logout-others', requireAuth, async function revokeOtherSessions(req, res) {
  try {
    if (req.authBypass || req.isImpersonating) return res.status(403).json({ error: 'A normal signed-in session is required' });
    await db.run('DELETE FROM sessions WHERE user_id = ? AND jwt_jti <> ?', [req.user.id, req.jwtJti]);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Could not sign out other sessions' });
  }
});

router.post('/logout', requireAuth, /** Handle POST /logout requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (req.jwtJti && req.jwtJti !== 'auth-bypass') {
    await db.run(`DELETE FROM sessions WHERE jwt_jti = ?`, [req.jwtJti]);
  }
  res.json({ ok: true });
});

// ── Google OAuth ──────────────────────────────────────────────────────────────

/** Check whether dev o auth host. */
function isDevOAuthHost(hostname) {
  const h = String(hostname || '').toLowerCase();
  if (h === 'localhost' || h === '127.0.0.1') return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
  return false;
}

/** Compute oauth allowed origins. Returns out. */
function oauthAllowedOrigins() {
  const raw = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:5174,http://localhost:3000,http://localhost:3001')
    .split(',').map(/** Trim the supplied value. */ s => s.trim()).filter(Boolean);
  if (process.env.READLY_ORIGIN) raw.push(process.env.READLY_ORIGIN.trim());
  const out = new Set();
  for (const item of raw) {
    const o = String(item).replace(/\/$/, '');
    if (!o) continue;
    out.add(o);
    try {
      const u = new URL(o);
      if (u.hostname === 'localhost') {
        out.add(`${u.protocol}//127.0.0.1${u.port ? ':' + u.port : ''}`);
      }
      if (u.hostname === '127.0.0.1') {
        out.add(`${u.protocol}//localhost${u.port ? ':' + u.port : ''}`);
      }
    } catch (_) {}
  }
  return out;
}

/** Compute allowed o auth return to. */
function allowedOAuthReturnTo(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const u = new URL(url);
    if (oauthAllowedOrigins().has(u.origin)) return true;
    // Local phone / LAN testing: allow private-network return URLs
    return isDevOAuthHost(u.hostname) && (u.protocol === 'http:' || u.protocol === 'https:');
  } catch (_) {
    return false;
  }
}

/** Prefer the Host the browser used (LAN IP on phone) so Google returns to the PC, not phone-localhost. */
function resolveGoogleRedirectUri(req) {
  const fallback = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3001/auth/google/callback';
  const host = String(req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  if (!host) return fallback;
  const hostname = host.split(':')[0];
  if (!isDevOAuthHost(hostname)) return fallback;
  const proto = String(req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim() || 'http';
  return `${proto}://${host}/auth/google/callback`;
}

/** Build readly o auth return. */
function buildReadlyOAuthReturn(redirectPath) {
  const base = (process.env.READLY_ORIGIN || 'http://localhost:5174').replace(/\/$/, '');
  const path = redirectPath && String(redirectPath).startsWith('/') ? String(redirectPath) : '/browse';
  return `${base}/verify?redirect=${encodeURIComponent(path)}`;
}

/** Resolve o auth return to. */
function resolveOAuthReturnTo(req) {
  if (req.query.app === 'readly' || req.query.from === 'readly') {
    const built = buildReadlyOAuthReturn(req.query.redirect || '/browse');
    if (allowedOAuthReturnTo(built)) return built;
  }
  if (allowedOAuthReturnTo(req.query.return_to)) return String(req.query.return_to);
  return null;
}

// Google authentication is opt-in on production until branding verification is complete.
const googleAvailable = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && (process.env.NODE_ENV === 'production' ? process.env.MORE_GOOGLE_SIGNIN_ENABLED === '1' : process.env.MORE_GOOGLE_SIGNIN_ENABLED !== '0'));
router.get('/google/status', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ enabled: googleAvailable() });
});

// GET /auth/google
router.get('/google', /** Handle GET /google requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!googleAvailable()) return res.status(501).json({ error: 'Google OAuth unavailable' });

  const redirectUri = resolveGoogleRedirectUri(req);
  const redirect = encodeURIComponent(redirectUri);
  const scope    = encodeURIComponent('openid email profile');
  const state    = crypto.randomBytes(16).toString('hex');
  let returnTo = resolveOAuthReturnTo(req);
  // login.html historically sent redirect_uri=…/verify.html — treat as return_to when safe
  if (!returnTo && allowedOAuthReturnTo(req.query.redirect_uri)) {
    returnTo = String(req.query.redirect_uri);
  }

  // Store state in DB so it survives restarts and works across multiple instances
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString().replace('T', ' ').replace('Z', '');
  await db.run(
    `INSERT INTO oauth_states (id, state, expires_at, created_at, return_to, redirect_uri)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (state) DO UPDATE SET expires_at = EXCLUDED.expires_at, return_to = EXCLUDED.return_to, redirect_uri = EXCLUDED.redirect_uri`,
    [uuidv4(), state, expiresAt, now(), returnTo, redirectUri]
  );

  res.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirect}&response_type=code&scope=${scope}&state=${state}&access_type=offline&prompt=select_account`
  );
});

// GET /auth/google/callback
router.get('/google/callback', /** Handle GET /google/callback requests. Performs a network request and accesses database state and writes the HTTP response. */ async (req, res) => {
  if (!googleAvailable()) return res.status(501).json({ error: 'Google OAuth unavailable' });
  const { code, state, error } = req.query;

  if (error) return res.status(400).json({ error });
  if (!code)  return res.status(400).json({ error: 'No code' });

  // Validate state from DB (survives restarts, works multi-instance)
  const stateRow = await db.get(
    `SELECT * FROM oauth_states WHERE state = ? AND (expires_at || 'Z')::timestamptz > NOW()`,
    [state]
  );
  if (!stateRow) {
    return res.status(400).json({ error: 'Invalid or expired state' });
  }
  await db.run(`DELETE FROM oauth_states WHERE state = ?`, [state]);

  try {
    // Exchange code for tokens
    const redirectUri = stateRow.redirect_uri
      || process.env.GOOGLE_REDIRECT_URI
      || 'http://localhost:3001/auth/google/callback';
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id:     process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri:  redirectUri,
        grant_type:    'authorization_code',
      }),
    });

    const tokenData = await tokenRes.json();
    if (tokenData.error) return res.status(400).json({ error: tokenData.error_description });

    // Get user info
    const userRes  = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await userRes.json();
    const email = (profile.email || '').toLowerCase().trim();

    // Only accept verified Google identities; email alone must not link accounts.
    if (!profile.sub || profile.email_verified !== true || !email) {
      return res.status(403).json({ error: 'A verified Google account is required' });
    }

    const existingUser = await db.get(`SELECT id FROM users WHERE email = ?`, [email]);
    if (!existingUser) {
      const domainCheck = await validateSignupEmail(email);
      if (!domainCheck.ok) {
        const base = authFrontendOrigin(req);
        return res.redirect(`${base}/error.html?code=403&message=${encodeURIComponent(domainCheck.error)}`);
      }
      const inviteCheck = await validateInviteForSignup(null);
      if (!inviteCheck.ok) {
        const base = authFrontendOrigin(req);
        return res.redirect(`${base}/error.html?code=403&message=${encodeURIComponent(inviteCheck.error)}`);
      }
    }

    const { user, isNew } = await upsertUser({
      email: profile.email,
      name: profile.name,
      avatarUrl: profile.picture,
      country: detectCountry(req),
    });
    if (user.suspended) {
      const base = authFrontendOrigin(req);
      return res.redirect(`${base}/error.html?code=403&message=Account+suspended`);
    }
    // Keep the provider's immutable subject, not access tokens or a browser flag.
    // Reject a conflicting identity rather than silently moving it to another account.
    const linkedAccount = await db.get('SELECT id FROM users WHERE google_sub = ?', [profile.sub]);
    if (linkedAccount && linkedAccount.id !== user.id) {
      return res.status(409).json({ error: 'Google account already linked to another user' });
    }
    await db.run('UPDATE users SET google_sub = ? WHERE id = ?', [profile.sub, user.id]);
    const token = await createSession(user.id);

    const base = authFrontendOrigin(req);
    let dest = `${base}/?auth_token=${token}${isNew ? '&new_user=1' : ''}`;
    if (stateRow.return_to && allowedOAuthReturnTo(stateRow.return_to)) {
      const ret = new URL(stateRow.return_to);
      ret.searchParams.set('auth_token', token);
      if (isNew) ret.searchParams.set('new_user', '1');
      dest = ret.toString();
    }
    res.redirect(dest);
  } catch (err) {
    console.error('[Auth] Google callback error:', err);
    res.status(500).json({ error: 'OAuth failed' });
  }
});

// ── Admin login ───────────────────────────────────────────────────────────────

// POST /auth/admin/login
// Uses ADMIN_SECRET_TOKEN from .env as the password.
router.post('/admin/login', ...adminLoginSecurityChain, /** Handle POST /admin/login requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { email, password } = req.body || {};
  const ip = getClientIp(req);

  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password || email.length > 254 || password.length > 1024) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  const adminToken = process.env.ADMIN_SECRET_TOKEN;
  if (!adminToken || !crypto.timingSafeEqual(Buffer.from(hashToken(password), 'hex'), Buffer.from(hashToken(adminToken), 'hex'))) {
    recordLoginFailure(ip, email, req);
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const user = await db.get(
    `SELECT * FROM users WHERE email = ? AND role IN ('owner', 'admin')`,
    [email.toLowerCase().trim()]
  );
  if (!user || user.suspended) {
    recordLoginFailure(ip, email, req);
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  if (await needs2faStep(user)) {
    const challenge = await create2faChallenge(user, req);
    return res.json({
      requires2fa: true,
      challengeId: challenge.challengeId,
      method: challenge.method,
      user: safeUser(user),
    });
  }

  clearLoginFailures(ip);
  resetRateLimits(ip);
  const token = await createAdminSession(user.id, req);
  res.json({ token, user: safeUser(user) });
});

// POST /auth/admin/login/verify-2fa
router.post('/admin/login/verify-2fa', ...adminLoginSecurityChain, /** Handle POST /admin/login/verify-2fa requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { challengeId, code } = req.body || {};
  const ip = getClientIp(req);

  if (typeof challengeId !== 'string' || typeof code !== 'string' || !/^[0-9]{6}$/.test(code)) {
    return res.status(400).json({ error: 'challengeId and code required' });
  }

  const challenge = await verify2faChallenge(challengeId, code, req);
  if (!challenge.ok) {
    recordLoginFailure(ip, null, req);
    return res.status(401).json({ error: challenge.error || 'Invalid code' });
  }

  const user = await db.get(`SELECT * FROM users WHERE id = ?`, [challenge.userId]);
  if (!user || user.suspended || !['owner', 'admin'].includes(user.role)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const valid = await verify2faCode(user, challenge, code);
  if (!valid) {
    recordLoginFailure(ip, user.email, req);
    return res.status(401).json({ error: 'Invalid verification code' });
  }

  clearLoginFailures(ip);
  resetRateLimits(ip);
  const token = await createAdminSession(user.id, req);
  res.json({ token, user: safeUser(user) });
});


// ── Update profile ─────────────────────────────────────────────────────────────

// PATCH /auth/me
// Body: { name?, avatar_url?, username?, bio?, website?, location?, password? }
router.patch('/me', requireAuth, /** Handle PATCH /me requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { name, avatar_url, password, username, bio, website, location } = req.body || {};
  if (!name && !avatar_url && !password && username === undefined && bio === undefined && website === undefined && location === undefined) {
    return res.status(400).json({ error: 'Nothing to update' });
  }
  // Reject oversized avatars (base64 of a 1 MB image is ~1.37 MB; cap at 2 MB)
  if (avatar_url && avatar_url.length > 2 * 1024 * 1024) {
    return res.status(413).json({ error: 'Avatar image too large. Please use an image under 1 MB.' });
  }

  if (password) {
    if (req.isImpersonating || req.authBypass) return res.status(403).json({ error: 'A normal signed-in session is required' });
    if (typeof password !== 'string' || password.length < 8 || password.length > 128 || password.trim() !== password) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }
    const currentPassword = req.body.currentPassword;
    if (!req.user.password_hash || typeof currentPassword !== 'string' || currentPassword.length > 128 ||
        !await bcrypt.compare(currentPassword, req.user.password_hash)) {
      return res.status(403).json({ error: 'Current password is incorrect. If you sign in with Google or email links, use password reset to set a password.' });
    }
    const hash = await bcrypt.hash(password, 12);
    await db.run(
      `UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`,
      [hash, now(), req.user.id]
    );
    await db.run('DELETE FROM sessions WHERE user_id = ? AND jwt_jti <> ?', [req.user.id, req.jwtJti]);
  }

  let nextUsername = username !== undefined ? (username || null) : null;
  if (username !== undefined && username) {
    const slug = String(username).trim();
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(slug)) {
      return res.status(400).json({
        error: 'Username must be 3–24 letters, numbers, or underscores',
        code: 'USERNAME_INVALID',
      });
    }
    const taken = await db.get(
      `SELECT id FROM users WHERE LOWER(username) = LOWER(?) AND id != ?`,
      [slug, req.user.id]
    );
    if (taken) {
      return res.status(409).json({ error: 'Username is taken', code: 'USERNAME_TAKEN' });
    }
    nextUsername = slug;
  }

  // Persist explicitly cleared optional fields rather than ignoring NULL values.
  const updates = [];
  const values = [];
  if (name !== undefined) { updates.push('name = ?'); values.push(name); }
  if (avatar_url !== undefined) { updates.push('avatar_url = ?'); values.push(avatar_url || null); }
  if (username !== undefined) { updates.push('username = ?'); values.push(nextUsername); }
  for (const [field, value] of Object.entries({ bio, website, location })) {
    if (value !== undefined) {
      updates.push(field + ' = ?');
      values.push(value || null);
    }
  }
  if (updates.length) {
    updates.push('updated_at = ?');
    values.push(now(), req.user.id);
    await db.run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);
  }

  const updated = await db.get(`SELECT * FROM users WHERE id = ?`, [req.user.id]);
  res.json({ user: safeUser(updated) });
});

// ── GET /auth/export — GDPR data export (self-serve) ─────────────────────────

router.get('/export', requireAuth, /** Handle GET /export requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const user = await db.get(`SELECT * FROM users WHERE id = ?`, [req.user.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const [files, teams, comments, deploys, assets] = await Promise.all([
      db.all(`SELECT id, name, created_at, updated_at, deleted_at FROM files WHERE owner_id = ?`, [user.id]),
      db.all(
        `SELECT t.name, tm.role, tm.joined_at FROM team_members tm JOIN teams t ON t.id = tm.team_id WHERE tm.user_id = ?`,
        [user.id]
      ),
      db.all(`SELECT id, file_id, content, created_at FROM comments WHERE author_id = ?`, [user.id]),
      db.all(`SELECT id, provider, status, created_at FROM deploy_history WHERE user_id = ?`, [user.id]),
      db.all(`SELECT id, name, filename, mime_type, size, created_at FROM assets WHERE owner_id = ?`, [user.id]),
    ]);

    const pkg = {
      exported_at: new Date().toISOString(),
      user: {
        id: user.id, email: user.email, name: user.name,
        plan: user.plan, created_at: user.created_at,
      },
      files: files || [],
      teams: teams || [],
      comments: comments || [],
      deploys: deploys || [],
      assets: assets || [],
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="more-export-${user.id}.json"`);
    res.send(JSON.stringify(pkg, null, 2));
  } catch (err) {
    console.error('[auth] export', err.message);
    res.status(500).json({ error: 'Export failed' });
  }
});

// ── GET /auth/test-email?to=you@example.com ──────────────────────────────────
// Dev helper — sends a test email to verify SMTP is working.
router.get('/test-email', /** Handle GET /test-email requests. Writes the HTTP response. */ async (req, res) => {
  const { to } = req.query;
  if (!to || !to.includes('@')) return res.status(400).json({ error: 'Provide ?to=email@example.com' });
  try {
    const { sendShareLinkEmail } = require('../lib/mailer');
    await sendShareLinkEmail(to, 'more Test', 'Test File', 'http://localhost:3001');
    res.json({ ok: true, message: `Test email dispatched to ${to} — check inbox and spam` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
