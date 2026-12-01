/**
 * Shared rate-limit buckets (Phase C).
 *
 * Default: Postgres — correct across multiple API instances.
 * Optional: RATE_LIMIT_STORE=memory for single-process / offline tests.
 *
 * No Redis required.
 */

'use strict';

const db = require('./db');

const memoryBuckets = new Map();

/** Compute store mode. Returns the value selected by the condition. */
function storeMode() {
  return String(process.env.RATE_LIMIT_STORE || 'db').toLowerCase() === 'memory'
    ? 'memory'
    : 'db';
}

/** Compute now iso. Returns the transformed text. */
function nowIso() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Compute consume memory. Returns an object containing ok, remaining, count, resetAtMs. */
function consumeMemory(bucketKey, max, windowMs) {
  const now = Date.now();
  const entry = memoryBuckets.get(bucketKey);
  if (!entry || now > entry.resetAtMs) {
    memoryBuckets.set(bucketKey, { count: 1, resetAtMs: now + windowMs });
    return { ok: true, remaining: Math.max(0, max - 1), count: 1, resetAtMs: now + windowMs };
  }
  if (entry.count >= max) {
    return {
      ok: false,
      remaining: 0,
      count: entry.count,
      resetAtMs: entry.resetAtMs,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAtMs - now) / 1000)),
    };
  }
  entry.count += 1;
  return {
    ok: true,
    remaining: Math.max(0, max - entry.count),
    count: entry.count,
    resetAtMs: entry.resetAtMs,
  };
}

/**
 * Atomically increment a bucket and enforce max within the window.
 * @returns {Promise<{ok:boolean, remaining:number, count:number, resetAtMs:number, retryAfterSeconds?:number}>}
 */
async function consume(bucketKey, max, windowMs) {
  if (!bucketKey) throw new Error('rateLimitStore.consume: bucketKey required');
  const limit = Math.max(1, Number(max) || 1);
  const window = Math.max(1000, Number(windowMs) || 60000);

  if (storeMode() === 'memory') {
    return consumeMemory(bucketKey, limit, window);
  }

  const now = Date.now();
  const resetAt = now + window;
  const ts = nowIso();

  try {
    const row = await db.get(
      `INSERT INTO rate_limit_buckets (bucket_key, count, reset_at_ms, updated_at)
       VALUES (?, 1, ?, ?)
       ON CONFLICT (bucket_key) DO UPDATE SET
         count = CASE
           WHEN rate_limit_buckets.reset_at_ms <= ? THEN 1
           ELSE rate_limit_buckets.count + 1
         END,
         reset_at_ms = CASE
           WHEN rate_limit_buckets.reset_at_ms <= ? THEN ?
           ELSE rate_limit_buckets.reset_at_ms
         END,
         updated_at = ?
       RETURNING count, reset_at_ms`,
      [bucketKey, resetAt, ts, now, now, resetAt, ts]
    );

    const count = Number(row.count);
    const resetAtMs = Number(row.reset_at_ms);
    if (count > limit) {
      return {
        ok: false,
        remaining: 0,
        count,
        resetAtMs,
        retryAfterSeconds: Math.max(1, Math.ceil((resetAtMs - now) / 1000)),
      };
    }
    return {
      ok: true,
      remaining: Math.max(0, limit - count),
      count,
      resetAtMs,
    };
  } catch (err) {
    console.error('[rateLimitStore] consume failed:', err.message);
    return {
      ok: false,
      remaining: 0,
      count: limit + 1,
      resetAtMs: now + window,
      retryAfterSeconds: 30,
      unavailable: true,
    };
  }
}

/** Clear prefix. Accesses database state. */
async function clearPrefix(prefix) {
  if (storeMode() === 'memory') {
    for (const key of [...memoryBuckets.keys()]) {
      if (!prefix || key.startsWith(prefix)) memoryBuckets.delete(key);
    }
    return;
  }
  if (!prefix) {
    await db.run(`DELETE FROM rate_limit_buckets`);
    return;
  }
  await db.run(`DELETE FROM rate_limit_buckets WHERE bucket_key LIKE ?`, [`${prefix}%`]);
}

/** Clear key. Accesses database state. */
async function clearKey(bucketKey) {
  if (storeMode() === 'memory') {
    memoryBuckets.delete(bucketKey);
    return;
  }
  await db.run(`DELETE FROM rate_limit_buckets WHERE bucket_key = ?`, [bucketKey]);
}

module.exports = {
  consume,
  clearPrefix,
  clearKey,
  storeMode,
};
