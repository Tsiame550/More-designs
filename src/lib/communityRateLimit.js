/**
 * communityRateLimit.js — per-user write throttles for the Library community API.
 *
 * Phase C: backed by shared rateLimitStore (Postgres by default) so limits
 * hold across multiple API instances. Set RATE_LIMIT_STORE=memory for single-process tests.
 */
'use strict';

const rateLimitStore = require('./rateLimitStore');

const DEFAULTS = {
  publish: { max: 12, windowMs: 60 * 60 * 1000, message: 'Too many publishes. Try again later.' },
  comment: { max: 30, windowMs: 10 * 60 * 1000, message: 'Too many comments. Slow down a moment.' },
  reaction: { max: 240, windowMs: 60 * 60 * 1000, message: 'Too many reactions. Try again later.' },
  follow: { max: 120, windowMs: 60 * 60 * 1000, message: 'Too many follow changes. Try again later.' },
  materialize: { max: 40, windowMs: 60 * 60 * 1000, message: 'Too many template uses. Try again later.' },
};

/** Compute env int. Returns the value selected by the condition. */
function envInt(name, fallback) {
  const raw = process.env[name];
  if (raw == null || String(raw).trim() === '') return fallback;
  const n = parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Compute rule for. Returns an object containing max, windowMs, message. */
function ruleFor(action) {
  const base = DEFAULTS[action];
  if (!base) throw new Error(`communityRateLimit: unknown action "${action}"`);
  const key = action.toUpperCase();
  return {
    max: envInt(`COMMUNITY_RATE_${key}_MAX`, base.max),
    windowMs: envInt(`COMMUNITY_RATE_${key}_WINDOW_MS`, base.windowMs),
    message: base.message,
  };
}

/** Compute bucket key. */
function bucketKey(action, identity) {
  return `community:${action}:${identity}`;
}

/** Compute consume. Returns an object containing ok, message, retryAfterSeconds. */
async function consume(action, identity) {
  const rule = ruleFor(action);
  const result = await rateLimitStore.consume(bucketKey(action, identity), rule.max, rule.windowMs);
  if (result.ok) return { ok: true, remaining: result.remaining };
  return {
    ok: false,
    message: rule.message,
    retryAfterSeconds: result.retryAfterSeconds || 1,
  };
}

/** Express middleware factory. Applies after requireAuth so req.user exists. */
function limit(action) {
  return /** Compute community rate limit. Returns the result of res.status.json. Writes the HTTP response. */ async function communityRateLimit(req, res, next) {
    try {
      const identity = (req.user && req.user.id) || req.ip || 'unknown';
      const result = await consume(action, identity);
      if (result.ok) return next();
      res.set('Retry-After', String(result.retryAfterSeconds));
      return res.status(429).json({
        error: result.message,
        code: 'RATE_LIMITED',
        retry_after_seconds: result.retryAfterSeconds,
      });
    } catch (err) {
      console.error('[communityRateLimit]', err.message);
      return res.status(503).json({ error: 'Rate limit unavailable', code: 'RATE_LIMIT_UNAVAILABLE' });
    }
  };
}

/** Test helper — clears buckets (or one action). */
async function reset(action) {
  if (!action) {
    await rateLimitStore.clearPrefix('community:');
    return;
  }
  await rateLimitStore.clearPrefix(`community:${action}:`);
}

module.exports = { limit, consume, reset, ruleFor, ACTIONS: Object.keys(DEFAULTS) };
