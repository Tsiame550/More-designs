/**
 * planLimits.js — Plan tiers, file limits, default storage quotas
 */

'use strict';

const db = require('./db');
const { getUserQuota, formatBytes } = require('./userStorage');
const { PLAN_FEATURES, BETA_FEATURES, normalizePlan } = require('./planFeatures');
const { fileLimitError } = require('./planCopy');
const { isBillingDisabled, bypassPlan, isPublicBeta, isPaymentsDisabled } = require('./billingBypass');

const PLAN_META = {
  free: {
    label: 'Free',
    files: 3,
    default_quota_bytes: 100 * 1024 * 1024,
    features: ['Canvas & layers', 'HTML/CSS export', 'Cloud autosave'],
  },  pro: {
    label: 'Pro',
    files: null,
    default_quota_bytes: 5 * 1024 * 1024 * 1024,
    features: ['Unlimited projects', 'React export', 'Version history'],
  },
  team: {
    label: 'Team',
    files: null,
    default_quota_bytes: 20 * 1024 * 1024 * 1024,
    features: ['Everything in Pro', 'Shared libraries', 'Team seats', 'Priority support'],
  },
};

/** Tool workspaces (Studio, Photolab, etc.) have their own file cap on free tier. */
const TOOL_KINDS = ['studio', 'photolab', 'flowmap', 'codebridge', 'writer', 'formbuilder'];

/** Check whether tool kind. Returns whether the condition matches. */
function isToolKind(kind) {
  return TOOL_KINDS.includes(kind);
}

/** Compute file limit for plan. Returns files from meta. */
function fileLimitForPlan(plan) {
  const meta = PLAN_META[normalizePlan(plan)];
  return meta.files;
}

/** Compute count owned files for limit. Accesses database state. */
async function countOwnedFilesForLimit(userId, kind) {
  const fileKind = isToolKind(kind) ? kind : 'design';
  if (isToolKind(fileKind)) {
    const row = await db.get(
      `SELECT COUNT(*)::int AS n FROM files
       WHERE owner_id = ? AND deleted_at IS NULL AND COALESCE(hidden, 0) = 0 AND kind = ?`,
      [userId, fileKind]
    );
    return row?.n || 0;
  }
  const row = await db.get(
    `SELECT COUNT(*)::int AS n FROM files
     WHERE owner_id = ? AND deleted_at IS NULL AND COALESCE(hidden, 0) = 0
       AND COALESCE(kind, 'design') = 'design'`,
    [userId]
  );
  return row?.n || 0;
}

/**
 * Enforce per-kind project limits on free tier.
 * Design canvas files and each tool workspace are counted separately.
 */
async function assertCanCreateFile(userId, plan, kind = 'design') {
  if (isBillingDisabled()) return { ok: true, billing_disabled: true };

  const limit = fileLimitForPlan(plan);
  if (limit == null) return { ok: true };

  const fileKind = isToolKind(kind) ? kind : 'design';
  const count = await countOwnedFilesForLimit(userId, fileKind);
  if (count < limit) return { ok: true };

  const scopeLabel = isToolKind(fileKind)
    ? (fileKind === 'studio' ? 'Studio design' : fileKind === 'writer' ? 'Writer document' : fileKind === 'formbuilder' ? 'form' : fileKind) + (limit === 1 ? '' : 's')
    : 'design project' + (limit === 1 ? '' : 's');

  return {
    ok: false,
    code: 'FILE_LIMIT',
    limit,
    kind: fileKind,
    error: fileLimitError(plan, fileKind) || `Free plan allows ${limit} ${scopeLabel}. Upgrade to create more.`,
  };
}

/** Read billing summary. Returns an object containing plan, plan_label, features, feature_flags, usage, stripe_enabled. Accesses database state. */
async function getBillingSummary(userId, plan) {
  const tier = isBillingDisabled() ? bypassPlan() : normalizePlan(plan);
  const meta = PLAN_META[tier];

  const fileRow = await db.get(
    `SELECT COUNT(*)::int AS n FROM files
     WHERE owner_id = ? AND COALESCE(hidden, 0) = 0 AND deleted_at IS NULL
       AND COALESCE(kind, 'design') = 'design'`,
    [userId]
  );
    const fileCount = fileRow?.n || 0;
    const fileLimit = meta.files;

    const allFilesRow = await db.get(
      `SELECT COUNT(*)::int AS n FROM files
       WHERE owner_id = ? AND COALESCE(hidden, 0) = 0 AND deleted_at IS NULL`,
      [userId]
    );
    const allFileCount = allFilesRow?.n || 0;

  const storage = await getUserQuota(userId);
  let quotaBytes = storage.quota_bytes;
  if (quotaBytes == null || quotaBytes <= 0) {
    quotaBytes = meta.default_quota_bytes;
  }
  if (isBillingDisabled() && (quotaBytes == null || quotaBytes < meta.default_quota_bytes)) {
    quotaBytes = meta.default_quota_bytes;
  }

  return {
    plan: tier,
    plan_label: isPublicBeta() ? 'Public Beta — Free' : isBillingDisabled() ? (meta.label + ' (billing off)') : meta.label,
    features: isPublicBeta() ? ['Canvas & layers', 'HTML/CSS export', 'Cloud autosave', 'React export', 'Version history', 'Shared libraries'] : meta.features,
    feature_flags: isPublicBeta() ? BETA_FEATURES : (PLAN_FEATURES[tier] || PLAN_FEATURES.free),
    usage: {
      files: fileCount,
      files_all: allFileCount,
      files_limit: fileLimit,
      files_unlimited: fileLimit == null,
      storage_bytes: storage.used_bytes,
      storage_quota_bytes: quotaBytes,
      storage_label: formatBytes(storage.used_bytes),
      storage_quota_label: formatBytes(quotaBytes),
      storage_percent: quotaBytes > 0
        ? Math.min(100, Math.round((storage.used_bytes / quotaBytes) * 100))
        : 0,
    },
    stripe_enabled: !!process.env.STRIPE_SECRET_KEY && !isPaymentsDisabled(),
    payments_live: !!process.env.STRIPE_SECRET_KEY && !isPaymentsDisabled(),
    billing_disabled: isPaymentsDisabled(),
    public_beta: isPublicBeta(),
  };
}

module.exports = {
  PLAN_META,
  TOOL_KINDS,
  normalizePlan,
  isToolKind,
  fileLimitForPlan,
  countOwnedFilesForLimit,
  assertCanCreateFile,
  getBillingSummary,
  formatBytes,
};
