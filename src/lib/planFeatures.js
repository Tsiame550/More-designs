/**
 * planFeatures.js — Per-plan feature flags and enforcement helpers
 */

'use strict';

const db = require('./db');
const { isBillingDisabled, bypassPlan } = require('./billingBypass');

/** Features available per plan tier */
const PLAN_FEATURES = {
  free: {
    ai: false,
    version_history: false,
    react_export: false,
    deploy: true,
    external_deploy: false,
    collab: true,
    shared_library: false,
    unlimited_files: false,
  },
  pro: {
    ai: true,
    version_history: true,
    react_export: true,
    deploy: true,
    external_deploy: true,
    collab: true,
    shared_library: false,
    unlimited_files: true,
  },
  team: {
    ai: true,
    version_history: true,
    react_export: true,
    deploy: true,
    external_deploy: true,
    collab: true,
    shared_library: true,
    unlimited_files: true,
  },
};

const FEATURE_LABELS = {
  ai: 'AI assistant',
  version_history: 'Version history',
  react_export: 'React export',
  external_deploy: 'External deploy (Vercel, Netlify, etc.)',
  shared_library: 'Shared component library',
};

/** Normalize plan. Returns the value selected by the condition. */
function normalizePlan(plan) {
  const p = String(plan || 'free').toLowerCase();
  return PLAN_FEATURES[p] ? p : 'free';
}

/** Compute plan has feature. */
function planHasFeature(plan, feature) {
  if (isBillingDisabled()) {
    const flags = PLAN_FEATURES[bypassPlan()] || PLAN_FEATURES.team;
    return !!flags[feature];
  }
  const tier = normalizePlan(plan);
  const flags = PLAN_FEATURES[tier] || PLAN_FEATURES.free;
  return !!flags[feature];
}

/** Read user plan. Returns the result of normalizePlan. Accesses database state. */
async function getUserPlan(userId) {
  if (isBillingDisabled()) return bypassPlan();
  const row = await db.get(`SELECT plan FROM users WHERE id = ?`, [userId]);
  return normalizePlan(row?.plan);
}

/** Check plan feature. Returns an object containing ok, plan, feature. */
async function assertPlanFeature(userId, feature) {
  if (isBillingDisabled()) {
    return { ok: true, plan: bypassPlan(), feature, billing_disabled: true };
  }
  const plan = await getUserPlan(userId);
  if (!planHasFeature(plan, feature)) {
    const label = FEATURE_LABELS[feature] || feature;
    return {
      ok: false,
      plan,
      feature,
      error: `${label} requires a Pro or Team plan.`,
      code: 'PLAN_REQUIRED',
      upgrade_url: '/billing.html',
    };
  }
  return { ok: true, plan, feature };
}

/** Require feature. */
function requireFeature(feature) {
  return /** Decode the response JSON. Writes the HTTP response. */ async (req, res, next) => {
    if (!req.user?.id) return res.status(401).json({ error: 'Login required' });
    const check = await assertPlanFeature(req.user.id, feature);
    if (!check.ok) {
      return res.status(403).json({
        error: check.error,
        code: check.code,
        feature: check.feature,
        plan: check.plan,
        upgrade_url: check.upgrade_url,
      });
    }
    next();
  };
}

module.exports = {
  PLAN_FEATURES,
  FEATURE_LABELS,
  normalizePlan,
  planHasFeature,
  getUserPlan,
  assertPlanFeature,
  requireFeature,
};
