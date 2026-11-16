/**
 * Cost / blast-radius guardrails (Phase F).
 * Soft product caps that limit spend amplification — not a full FinOps stack.
 */

'use strict';

/** Compute env int. Returns the value selected by the condition. */
function envInt(name, fallback) {
  const raw = process.env[name];
  if (raw == null || String(raw).trim() === '') return fallback;
  const n = parseInt(raw, 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

/** Snapshot of configured guardrails (for /ready and docs). */
function snapshot() {
  return {
    magic_rate_max: envInt('MAGIC_RATE_LIMIT_MAX', 5),
    deploy_limits: 'see deploy_limits platform setting / deployLimits.js',
    storage: 'plan quotas via userStorage / planLimits',
    files: 'free tier file caps via planLimits',
    missing: [
      'Object storage $ / egress budget',
      'Worker CPU-hour budget',
      'Global org spend ceiling',
    ],
  };
}

module.exports = { snapshot, envInt };
