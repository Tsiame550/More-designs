/**
 * auth.js — more Backend
 * Express middleware: validates Bearer JWT and attaches req.user.
 * Also checks session table for revocation.
 *
 * When more_AUTH_DISABLED=1, attaches a stable local-dev user so the app
 * keeps working without Google/login (auth routes remain intact).
 */

const { verify } = require('../lib/jwt');
const db         = require('../lib/db');
const { isAuthDisabled, ensureLocalDevUser } = require('../lib/authBypass');

const PENDING_TOKEN = 'dev-bypass-pending';

async function findLiveSession(decoded) {
  if (!decoded?.jti || !decoded.sub) return null;
  const session = await db.get(
    `SELECT * FROM sessions WHERE jwt_jti = ? AND (expires_at || 'Z')::timestamptz > NOW()`,
    [decoded.jti]
  );
  if (!session || session.user_id !== decoded.sub ||
      (session.session_kind === 'admin') !== (decoded.aud === 'more-admin')) return null;
  return session;
}

/**
 * Verify a bearer token and require a live session plus an unsuspended user. Return the attached
 * user/session metadata or null for an unusable token.
 */
async function attachFromToken(token) {
  if (!token || token === PENDING_TOKEN) return null;

  let decoded;
  try {
    decoded = verify(token);
  } catch {
    return null;
  }

  const session = await findLiveSession(decoded);
  if (!session) return null;

  const user = await db.get(`SELECT * FROM users WHERE id = ?`, [decoded.sub]);
  if (!user || user.suspended) return null;

  return {
    user,
    jwtJti: decoded.jti,
    sessionKind: session.session_kind || 'user',
    isImpersonating: (session.session_kind || 'user') === 'impersonate',
  };
}

/**
 * Attach the configured local development user and bypass session metadata to the request; this is used
 * only after the bypass flag is checked.
 */
async function attachBypass(req) {
  const user = await ensureLocalDevUser();
  req.user = user;
  req.jwtJti = 'auth-bypass';
  req.sessionKind = 'user';
  req.isImpersonating = false;
  req.authBypass = true;
}

/**
 * Express authentication middleware: attach a verified live user session or an explicitly enabled
 * development bypass, otherwise send an authentication error instead of calling next.
 */
async function requireAuth(req, res, next) {
  try {
    const header = req.headers['authorization'] || '';
    const token  = header.startsWith('Bearer ') ? header.slice(7) : null;

    const attached = await attachFromToken(token);
    if (attached) {
      req.user = attached.user;
      req.jwtJti = attached.jwtJti;
      req.sessionKind = attached.sessionKind;
      req.isImpersonating = attached.isImpersonating;
      return next();
    }

    if (isAuthDisabled()) {
      await attachBypass(req);
      return next();
    }

    if (!token) return res.status(401).json({ error: 'No token provided' });
    return res.status(401).json({ error: 'Invalid or expired token' });
  } catch (err) {
    console.error('[auth] requireAuth failed:', err.message);
    return res.status(500).json({ error: 'Auth error' });
  }
}

/**
 * Reject write requests made through an impersonation session with the read only error code; continue
 * ordinary sessions.
 */
function blockImpersonateWrites(req, res, next) {
  if (req.isImpersonating) {
    return res.status(403).json({
      error: 'Read-only impersonation session — saving is disabled',
      code: 'IMPERSONATE_READONLY',
    });
  }
  next();
}

/**
 * Attach valid authentication when available but continue anonymous requests. Invalid tokens and optional
 * lookup errors do not block the route.
 */
async function optionalAuth(req, res, next) {
  try {
    const header = req.headers['authorization'] || '';
    const token  = header.startsWith('Bearer ') ? header.slice(7) : null;

    const attached = await attachFromToken(token);
    if (attached) {
      req.user = attached.user;
      req.jwtJti = attached.jwtJti;
      return next();
    }

    if (isAuthDisabled()) {
      await attachBypass(req);
    }
  } catch (_) { /* ignore */ }

  next();
}

module.exports = { requireAuth, optionalAuth, blockImpersonateWrites, findLiveSession };
