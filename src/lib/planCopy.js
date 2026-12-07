/**
 * planCopy.js — User-facing plan limit messages (no dependencies).
 */

'use strict';

const TOOL_KINDS = ['studio', 'photolab', 'flowmap', 'codebridge', 'writer', 'formbuilder'];

/** Check whether tool kind. Returns whether the condition matches. */
function isToolKind(kind) {
  return TOOL_KINDS.includes(kind);
}

/** Normalize plan. Returns the value selected by the condition. */
function normalizePlan(plan) {
  const p = String(plan || 'free').toLowerCase();
  return ['free', 'pro', 'team'].includes(p) ? p : 'free';
}

/** Compute file limit for plan. Returns the value selected by the condition. */
function fileLimitForPlan(plan) {
  return normalizePlan(plan) === 'free' ? 3 : null;
}

/** Compute file limit error. */
function fileLimitError(plan, kind = 'design') {
  const limit = fileLimitForPlan(plan);
  if (limit == null) return null;
  const scope = isToolKind(kind) && kind !== 'design'
    ? (kind === 'studio' ? 'Studio design' : kind === 'writer' ? 'Writer document' : kind)
    : 'design project';
  return `Free plan includes ${limit} ${scope}${limit === 1 ? '' : 's'}. Delete an unused project before creating another.`;
}

/** Compute project limit label. */
function projectLimitLabel(plan, kind = 'design') {
  const limit = fileLimitForPlan(plan);
  if (limit == null) return 'Unlimited projects';
  if (isToolKind(kind) && kind !== 'design') {
    const toolName = kind === 'studio' ? 'Studio design' : kind === 'writer' ? 'Writer document' : kind;
    return `${limit} ${toolName} project${limit === 1 ? '' : 's'} on Free`;
  }
  return `${limit} design projects on Free`;
}

module.exports = {
  fileLimitError,
  projectLimitLabel,
};
