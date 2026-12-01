/**
 * planPolicy.js — Single source for plan flags, limits, and user-facing copy.
 */

'use strict';

const {
  PLAN_FEATURES,
  FEATURE_LABELS,
  normalizePlan,
  planHasFeature,
  getUserPlan,
  assertPlanFeature,
  requireFeature,
} = require('./planFeatures');

const {
  PLAN_META,
  TOOL_KINDS,
  isToolKind,
  fileLimitForPlan,
  countOwnedFilesForLimit,
  assertCanCreateFile,
  getBillingSummary,
} = require('./planLimits');

const { getUserDeployQuota, assertDeployAllowed } = require('./deployLimits');
const { fileLimitError, projectLimitLabel } = require('./planCopy');

/** Compute feature upgrade message. */
function featureUpgradeMessage(feature) {
  const label = FEATURE_LABELS[feature] || feature;
  return `${label} requires Pro or Team.`;
}

/** Compute marketing plan bullets. Returns the result of meta.features.slice. */
function marketingPlanBullets(plan) {
  const tier = normalizePlan(plan);
  const meta = PLAN_META[tier] || PLAN_META.free;
  return meta.features.slice();
}

/** Read policy summary. Returns an object containing plan, feature_flags, files_limit, files_unlimited, files, storage. */
async function getPolicySummary(userId, plan) {
  const tier = normalizePlan(plan);
  const billing = await getBillingSummary(userId, tier);
  const deploy = await getUserDeployQuota(userId);
  return {
    plan: tier,
    feature_flags: PLAN_FEATURES[tier] || PLAN_FEATURES.free,
    files_limit: billing.files_limit,
    files_unlimited: billing.files_unlimited,
    files: billing.files,
    storage: billing.storage,
    deploy,
    copy: {
      projects: projectLimitLabel(tier),
      file_limit_error: fileLimitError(tier),
    },
  };
}

module.exports = {
  PLAN_FEATURES,
  PLAN_META,
  FEATURE_LABELS,
  TOOL_KINDS,
  normalizePlan,
  planHasFeature,
  getUserPlan,
  assertPlanFeature,
  requireFeature,
  isToolKind,
  fileLimitForPlan,
  countOwnedFilesForLimit,
  assertCanCreateFile,
  getBillingSummary,
  getUserDeployQuota,
  assertDeployAllowed,
  projectLimitLabel,
  fileLimitError,
  featureUpgradeMessage,
  marketingPlanBullets,
  getPolicySummary,
};
