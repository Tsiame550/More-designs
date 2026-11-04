/**
 * middleware/adminSecurity.js — more Backend
 *
 * 7-Layer High-Security Admin Access Control
 * ==========================================
 * Chain ALL layers before any /admin route handler.
 *
 * Layer 1 — IP Allowlist              : Only pre-approved IPs may reach /admin
 * Layer 2 — Rate Limiting             : Max 5 attempts / 15 min per IP
 * Layer 3 — Secret Admin Token Header : X-Admin-Token header (env secret)
 * Layer 4 — Time-Window Restriction   : Admin access only during allowed hours (UTC)
 * Layer 5 — JWT + Session Validation  : requireAuth (existing)
 * Layer 6 — Role Enforcement          : requireOwner (existing)
 * Layer 7 — Audit Logging + Honeypot  : Log every attempt; auto-block on anomaly
 *
 * Usage in server.js:
 *   const { adminSecurityChain } = require('./src/middleware/adminSecurity');
 *   app.use('/admin', adminSecurityChain, announcementsAdminRouter);
 */

'use strict';

const crypto = require('crypto');
const { requireAuth } = require('./auth');
const { requireAdmin } = require('./admin');
const {
  validateApiKey,
  touchAdminSession,
  isAdminSessionIdle,
  getClientIp: authGetClientIp,
  recordLoginFailure,
} = require('../lib/adminAuth');
const rateLimitStore = require('../lib/rateLimitStore');

// ─── Config (override via env) ────────────────────────────────────────────────

/**
 * ADMIN_IP_ALLOWLIST — comma-separated list of trusted IPs.
 * Set to '*' to disable IP check in development.
 * Example: "203.0.113.5,198.51.100.2"
 */
const IP_ALLOWLIST_RAW = process.env.ADMIN_IP_ALLOWLIST || '*';
const IP_ALLOWLIST = IP_ALLOWLIST_RAW === '*'
  ? null  // null means "allow all" — only for dev
  : new Set(IP_ALLOWLIST_RAW.split(',').map(/** Trim the supplied value. */ s => s.trim()).filter(Boolean));

// Warn loudly if admin is wide-open in production
if (process.env.NODE_ENV === 'production' && !IP_ALLOWLIST) {
  console.error(
    '[SECURITY WARNING] ADMIN_IP_ALLOWLIST is set to "*" in production! ' +
    'All IPs can reach admin endpoints. Set ADMIN_IP_ALLOWLIST to a comma-separated ' +
    'list of trusted IPs before going live.'
  );
}

/**
 * ADMIN_SECRET_TOKEN — must be sent as X-Admin-Token header.
 * Generate: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
 */
const ADMIN_SECRET_TOKEN = process.env.ADMIN_SECRET_TOKEN || null;

/**
 * ADMIN_HOURS_UTC — JSON array [startHour, endHour] in UTC (24h).
 * Default: 7:00–22:00 UTC. Set to null to disable time restriction.
 * Example: "[8,18]"
 */
const ADMIN_HOURS_RAW = process.env.ADMIN_HOURS_UTC || '[7,22]';
let ADMIN_HOURS = null;
try {
  ADMIN_HOURS = JSON.parse(ADMIN_HOURS_RAW);
} catch (_) { /* ignore bad config, no time restriction */ }

/**
 * Rate limit: max attempts per window.
 */
const IS_DEV = process.env.NODE_ENV !== 'production';
const LOGIN_RATE_LIMIT_MAX = parseInt(
  process.env.ADMIN_LOGIN_RATE_LIMIT_MAX || (IS_DEV ? '0' : '10'),
  10
);
const LOGIN_RATE_LIMIT_WINDOW_MS = parseInt(
  process.env.ADMIN_LOGIN_RATE_LIMIT_WINDOW_MS || String(15 * 60 * 1000),
  10
);
/** Authenticated admin API — generous; SPA fires many parallel requests on load */
const AUTH_RATE_LIMIT_MAX = parseInt(
  process.env.ADMIN_AUTH_RATE_LIMIT_MAX || (IS_DEV ? '0' : '300'),
  10
);
const AUTH_RATE_LIMIT_WINDOW_MS = parseInt(
  process.env.ADMIN_AUTH_RATE_LIMIT_WINDOW_MS || String(60 * 1000),
  10
);

/**
 * Auto-block threshold: if an IP hits this many total failures, block for BLOCK_DURATION_MS.
 */
const HONEYPOT_BLOCK_THRESHOLD = parseInt(process.env.ADMIN_HONEYPOT_THRESHOLD || '10', 10);
const BLOCK_DURATION_MS        = parseInt(process.env.ADMIN_BLOCK_DURATION_MS || String(60 * 60 * 1000), 10);

// ─── In-Memory State ──────────────────────────────────────────────────────────
// Rate limits are DB-backed (Phase C). Honeypot + audit remain per-instance
// (duplicate alerts OK; WS stickiness still required separately).

/** Map<ip, { totalFailures: number, blockedUntil: number | null }> */
const honeypotMap  = new Map();

/** Audit log — last 1000 entries in memory (also print to stdout) */
const auditLog = [];
const AUDIT_LOG_MAX = 1000;

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Read client ip. Returns the result of authGetClientIp. */
function getClientIp(req) {
  return authGetClientIp(req);
}

/** Normalize loopback / mapped IPv4 so allowlist checks work for localhost. */
function normalizeIp(ip) {
  if (!ip || ip === 'unknown') return ip;
  if (ip === '::1') return '127.0.0.1';
  if (ip.startsWith('::ffff:')) return ip.slice(7);
  return ip;
}

/** Check whether ip allowlisted. */
function isIpAllowlisted(ip) {
  if (!IP_ALLOWLIST) return true;
  const raw = ip || '';
  const norm = normalizeIp(raw);
  if (IP_ALLOWLIST.has(raw) || IP_ALLOWLIST.has(norm)) return true;
  // Treat 127.0.0.1 and ::1 as equivalent for local dev
  if (IP_ALLOWLIST.has('127.0.0.1') && norm === '127.0.0.1') return true;
  if (IP_ALLOWLIST.has('::1') && (raw === '::1' || norm === '127.0.0.1')) return true;
  return false;
}

/** Compute audit. */
function audit(level, ip, userId, layer, message, req) {
  const entry = {
    ts:      new Date().toISOString(),
    level,   // 'INFO' | 'WARN' | 'BLOCK'
    ip,
    userId:  userId || null,
    layer,
    method:  req?.method,
    path:    req?.path,
    ua:      req?.headers?.['user-agent']?.slice(0, 120) || null,
    message,
  };

  auditLog.push(entry);
  if (auditLog.length > AUDIT_LOG_MAX) auditLog.shift();

  const prefix = level === 'BLOCK' ? '🚫' : level === 'WARN' ? '⚠️ ' : 'ℹ️ ';
  console.log(`[AdminSec][L${layer}] ${prefix} ${entry.ts} ip=${ip} ${message}`);
}

/** Compute increment honeypot. */
function incrementHoneypot(ip) {
  let state = honeypotMap.get(ip) || { totalFailures: 0, blockedUntil: null };
  state.totalFailures += 1;
  if (state.totalFailures >= HONEYPOT_BLOCK_THRESHOLD) {
    state.blockedUntil = Date.now() + BLOCK_DURATION_MS;
  }
  honeypotMap.set(ip, state);
}

/** Check whether honeypot blocked. */
function isHoneypotBlocked(ip) {
  const state = honeypotMap.get(ip);
  if (!state || !state.blockedUntil) return false;
  if (Date.now() > state.blockedUntil) {
    // Block expired
    state.blockedUntil = null;
    honeypotMap.set(ip, state);
    return false;
  }
  return true;
}

/** Check whether localhost. */
function isLocalhost(ip) {
  const norm = normalizeIp(ip);
  return norm === '127.0.0.1' || ip === '::1';
}

/** Reset rate limits. */
function resetRateLimits(ip) {
  if (ip) {
    honeypotMap.delete(ip);
    rateLimitStore.clearKey(`admin:login:${ip}`).catch(/** Ignore this rejected optional operation. */ () => {});
    rateLimitStore.clearKey(`admin:auth:${ip}`).catch(/** Ignore this rejected optional operation. */ () => {});
  } else {
    honeypotMap.clear();
    rateLimitStore.clearPrefix('admin:').catch(/** Ignore this rejected optional operation. */ () => {});
  }
}

/** Block res and ip and layer and message and req. Returns the result of res.status.json. Writes the HTTP response. */
function block(res, ip, layer, message, req) {
  audit('BLOCK', ip, null, layer, message, req);
  incrementHoneypot(ip);
  // Intentionally vague response to not leak security info
  return res.status(403).json({ error: 'Forbidden' });
}

// ─── Layer 7 Audit Middleware (runs first AND last via wrapping) ───────────────

/** Compute layer audit entry. */
function layerAuditEntry(req, res, next) {
  const ip = getClientIp(req);
  audit('INFO', ip, null, 7, `Admin access attempt: ${req.method} ${req.originalUrl}`, req);
  next();
}

// ─── Layer 1: IP Allowlist ────────────────────────────────────────────────────

/** Compute layer ip allowlist. Returns the result of block. */
function layerIpAllowlist(req, res, next) {
  if (!IP_ALLOWLIST) return next();

  const ip = getClientIp(req);
  if (!isIpAllowlisted(ip)) {
    return block(res, ip, 1, `IP not allowlisted: ${ip}`, req);
  }
  audit('INFO', ip, null, 1, `IP allowlisted ✓ ip=${ip}`, req);
  next();
}

// ─── Layer 2: Rate Limiting (shared DB store — Phase C) ───────────────────────

/** Create rate limiter. */
function makeRateLimiter({ bucketPrefix, max, windowMs, errorMessage, honeypotOnLimit = true }) {
  return /** Compute rate limiter. Returns the result of res.status.json. Writes the HTTP response. */ async function rateLimiter(req, res, next) {
    const ip  = getClientIp(req);

    if (isHoneypotBlocked(ip) && !(IS_DEV && isLocalhost(ip))) {
      audit('BLOCK', ip, null, 2, 'IP is honeypot-blocked', req);
      return res.status(429).json({ error: 'Too many requests. Try again later.' });
    }

    // max <= 0 disables this limiter
    if (max <= 0) return next();

    try {
      const result = await rateLimitStore.consume(`${bucketPrefix}:${ip}`, max, windowMs);
      if (!result.ok) {
        const retryAfterSec = result.retryAfterSeconds || 60;
        audit('WARN', ip, null, 2, `Rate limit exceeded: ${result.count} attempts`, req);
        if (honeypotOnLimit) incrementHoneypot(ip);
        res.setHeader('Retry-After', String(retryAfterSec));
        return res.status(429).json({
          error: errorMessage,
          retryAfter: retryAfterSec,
        });
      }
      return next();
    } catch (err) {
      audit('WARN', ip, null, 2, `Rate limit store error: ${err.message}`, req);
      return res.status(503).json({ error: 'Rate limit unavailable' });
    }
  };
}

/** Applied after JWT — only limits authenticated admin API traffic */
const layerAuthenticatedRateLimit = makeRateLimiter({
  bucketPrefix: 'admin:auth',
  max: AUTH_RATE_LIMIT_MAX,
  windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
  errorMessage: 'Rate limit exceeded. Slow down admin API requests.',
  honeypotOnLimit: false,
});

/** Login uses its own bucket; disabled on localhost in development by default. */
function layerLoginRateLimit(req, res, next) {
  if (IS_DEV && isLocalhost(getClientIp(req))) return next();
  return makeRateLimiter({
    bucketPrefix: 'admin:login',
    max: LOGIN_RATE_LIMIT_MAX,
    windowMs: LOGIN_RATE_LIMIT_WINDOW_MS,
    errorMessage: 'Rate limit exceeded. Too many login attempts.',
    honeypotOnLimit: !IS_DEV,
  })(req, res, next);
}

// ─── Layer 3: Secret Admin Token or API Key ───────────────────────────────────

/** Compute layer secret token. Returns the result of block. */
async function layerSecretToken(req, res, next) {
  const ip = getClientIp(req);

  const apiKeyRaw = req.headers['x-admin-api-key'] || '';
  if (apiKeyRaw) {
    try {
      const keyRow = await validateApiKey(apiKeyRaw);
      if (keyRow) {
        req.apiKeyAuth = true;
        req.user = {
          id: keyRow.uid,
          email: keyRow.email,
          name: keyRow.name,
          role: keyRow.role,
          suspended: keyRow.suspended,
          plan: keyRow.plan,
          email_verified: keyRow.email_verified,
          avatar_url: keyRow.avatar_url,
          username: keyRow.username,
          bio: keyRow.bio,
          website: keyRow.website,
          location: keyRow.location,
          created_at: keyRow.created_at,
          updated_at: keyRow.updated_at,
        };
        req.adminApiKeyId = keyRow.id;
        audit('INFO', ip, req.user.id, 3, `API key valid (${keyRow.key_prefix}) ✓`, req);
        return next();
      }
    } catch (err) {
      audit('WARN', ip, null, 3, `API key validation error: ${err.message}`, req);
    }
    return block(res, ip, 3, 'Invalid X-Admin-Api-Key', req);
  }

  if (!ADMIN_SECRET_TOKEN) {
    audit('WARN', ip, null, 3, 'ADMIN_SECRET_TOKEN not set — skipping (set it in .env!)', req);
    return next();
  }

  const provided = req.headers['x-admin-token'] || '';

  let valid = false;
  try {
    const a = Buffer.from(provided.padEnd(64));
    const b = Buffer.from(ADMIN_SECRET_TOKEN.padEnd(64));
    if (a.length === b.length) {
      valid = crypto.timingSafeEqual(a, b) && provided === ADMIN_SECRET_TOKEN;
    }
  } catch (_) { valid = false; }

  if (!valid) {
    return block(res, ip, 3, 'Invalid or missing X-Admin-Token header', req);
  }

  audit('INFO', ip, null, 3, 'Admin token valid ✓', req);
  next();
}

// ─── Layer 4: Time-Window Restriction ────────────────────────────────────────

/** Compute layer time window. Returns the result of block. */
function layerTimeWindow(req, res, next) {
  const ip = getClientIp(req);

  if (IS_DEV) return next();

  if (!ADMIN_HOURS || !Array.isArray(ADMIN_HOURS) || ADMIN_HOURS.length !== 2) {
    return next();
  }

  const [startH, endH] = ADMIN_HOURS;
  const nowH = new Date().getUTCHours();

  if (nowH < startH || nowH >= endH) {
    const msg = `Access outside allowed hours (UTC ${startH}:00–${endH}:00). Current UTC hour: ${nowH}`;
    return block(res, ip, 4, msg, req);
  }

  audit('INFO', ip, null, 4, `Time window check passed (UTC ${nowH}h) ✓`, req);
  next();
}

// ─── Layer 5: JWT + Session (delegates to existing requireAuth) ───────────────

/** Compute layer jwt. Returns the result of next. */
async function layerJwt(req, res, next) {
  const ip = getClientIp(req);

  if (req.apiKeyAuth && req.user) {
    audit('INFO', ip, req.user.id, 5, `API key session, user=${req.user.email} ✓`, req);
    return next();
  }

  const originalJson = res.json.bind(res);
  let called = false;

  res.json = /** Compute res.json. Returns the result of originalJson. */ function (body) {
    if (!called && res.statusCode === 401) {
      called = true;
      audit('WARN', ip, null, 5, `JWT/session invalid: ${body?.error || 'unknown'}`, req);
      incrementHoneypot(ip);
    }
    return originalJson(body);
  };

  requireAuth(req, res, /** Complete requireAuth; decode the response JSON. Writes the HTTP response. */ async () => {
    res.json = originalJson;
    if (await isAdminSessionIdle(req.jwtJti)) {
      audit('WARN', ip, req.user?.id, 5, 'Admin session idle timeout', req);
      return res.status(401).json({ error: 'Admin session expired due to inactivity' });
    }
    await touchAdminSession(req.jwtJti);
    audit('INFO', ip, req.user?.id, 5, `JWT valid, user=${req.user?.email} ✓`, req);
    next();
  });
}

// ─── Layer 6: Role Enforcement (owner or admin) ──────────────────────────────

/** Compute layer role check. */
function layerRoleCheck(req, res, next) {
  const ip = getClientIp(req);
  const originalJson = res.json.bind(res);
  let called = false;

  res.json = /** Compute res.json. Returns the result of originalJson. */ function (body) {
    if (!called && res.statusCode === 403) {
      called = true;
      audit('WARN', ip, req.user?.id, 6,
        `Role check failed: user=${req.user?.email} role=${req.user?.role}`, req);
      incrementHoneypot(ip);
    }
    return originalJson(body);
  };

  requireAdmin(req, res, /** Complete requireAdmin; run audit and next. */ () => {
    res.json = originalJson;
    audit('INFO', ip, req.user?.id, 6,
      `Role verified: ${req.user?.role}=${req.user?.email} ✓`, req);
    next();
  });
}

// ─── Layer 7: Anomaly Detection (post-auth, final gate) ──────────────────────

/** Compute layer anomaly detection. Returns the result of block. */
function layerAnomalyDetection(req, res, next) {
  const ip     = getClientIp(req);
  const user   = req.user;

  // Detect: user-agent looks like automated tool / scanner
  const ua = (req.headers['user-agent'] || '').toLowerCase();
  const suspiciousUaPatterns = ['sqlmap', 'nikto', 'masscan', 'nmap', 'curl/7.', 'python-requests'];
  const isSuspiciousUa = suspiciousUaPatterns.some(/** Check membership in ua. */ p => ua.includes(p));

  if (isSuspiciousUa) {
    return block(res, ip, 7,
      `Suspicious user-agent detected: "${ua.slice(0, 80)}"`, req);
  }

  // Detect: missing expected headers (real browsers always send these)
  const hasAccept  = !!req.headers['accept'];
  if (!hasAccept) {
    return block(res, ip, 7, 'Missing Accept header — likely automated request', req);
  }

  // Detect: honeypot accumulated too many failures across all layers
  if (isHoneypotBlocked(ip)) {
    return block(res, ip, 7, 'IP blocked due to repeated anomalies (honeypot)', req);
  }

  audit('INFO', ip, user?.id, 7,
    `Anomaly check passed — admin access GRANTED to ${user?.email} ✓`, req);

  next();
}

// ─── Exported Audit Log (for admin diagnostics endpoint) ─────────────────────

/** Read audit log. Returns an array. */
function getAuditLog() {
  return [...auditLog];
}

// ─── Composed Security Chain ──────────────────────────────────────────────────

const adminSecurityChain = [
  layerAuditEntry,
  layerIpAllowlist,
  layerSecretToken,
  layerTimeWindow,
  layerJwt,
  layerAuthenticatedRateLimit,
  layerRoleCheck,
  layerAnomalyDetection,
];

/** Pre-auth chain for POST /auth/admin/login (no JWT required) */
const adminLoginSecurityChain = [
  layerAuditEntry,
  layerIpAllowlist,
  layerLoginRateLimit,
];

module.exports = {
  adminSecurityChain,
  adminLoginSecurityChain,
  getAuditLog,
  recordLoginFailure,
  getClientIp,
  resetRateLimits,
  audit,
  layerAuditEntry,
  layerIpAllowlist,
  layerLoginRateLimit,
  layerAuthenticatedRateLimit,
  layerSecretToken,
  layerTimeWindow,
  layerJwt,
  layerRoleCheck,
  layerAnomalyDetection,
};