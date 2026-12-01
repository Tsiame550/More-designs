/**
 * deployLimits.js — Per-plan deploy rate limits and quotas
 */

'use strict';

const db = require('./db');
const { getSetting, setSetting } = require('./platformSettings');
const { isBillingDisabled, bypassPlan } = require('./billingBypass');

const DEFAULT_LIMITS = {
  free: 5,
  pro: 30,
  team: 100,
  window_hours: 24,
};

/** Compute now sql. Returns the transformed text. */
function nowSql() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Compute window start. Returns the transformed text. */
function windowStart(hours) {
  const d = new Date(Date.now() - hours * 3600000);
  return d.toISOString().replace('T', ' ').replace('Z', '');
}

/** Read deploy limits. Returns an object. */
async function getDeployLimits() {
  const raw = await getSetting('deploy_limits', '');
  if (!raw) return { ...DEFAULT_LIMITS };
  try {
    return { ...DEFAULT_LIMITS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_LIMITS };
  }
}

/** Save deploy limits. Returns merged. */
async function saveDeployLimits(limits) {
  const merged = { ...DEFAULT_LIMITS, ...limits };
  await setSetting('deploy_limits', JSON.stringify(merged));
  return merged;
}

/** Read user deploy usage. Accesses database state. */
async function getUserDeployUsage(userId, windowHours = 24) {
  const since = windowStart(windowHours);
  const row = await db.get(
    `SELECT COUNT(*)::int AS n FROM deploy_history
     WHERE user_id = ? AND created_at >= ?
       AND status IN ('success', 'error', 'pending')`,
    [userId, since]
  );
  return row?.n || 0;
}

/** Read user deploy quota. Returns an object containing plan, limit, used, window_hours, remaining, allowed. Accesses database state. */
async function getUserDeployQuota(userId) {
  if (isBillingDisabled()) {
    return {
      plan: bypassPlan(),
      limit: 9999,
      used: 0,
      window_hours: 24,
      remaining: 9999,
      allowed: true,
      billing_disabled: true,
    };
  }
  const user = await db.get(`SELECT plan FROM users WHERE id = ?`, [userId]);
  const limits = await getDeployLimits();
  const plan = user?.plan || 'free';
  const limit = limits[plan] != null ? Number(limits[plan]) : limits.free;
  const windowHours = Number(limits.window_hours) || 24;
  const used = await getUserDeployUsage(userId, windowHours);
  return {
    plan,
    limit,
    used,
    window_hours: windowHours,
    remaining: Math.max(0, limit - used),
    allowed: used < limit,
  };
}

/** Check deploy allowed. Returns an object containing ok. */
async function assertDeployAllowed(userId) {
  const quota = await getUserDeployQuota(userId);
  if (!quota.allowed) {
    return {
      ok: false,
      error: `Deploy limit reached (${quota.limit} per ${quota.window_hours}h on ${quota.plan} plan)`,
      ...quota,
    };
  }
  return { ok: true, ...quota };
}

module.exports = {
  DEFAULT_LIMITS,
  getDeployLimits,
  saveDeployLimits,
  getUserDeployUsage,
  getUserDeployQuota,
  assertDeployAllowed,
};
