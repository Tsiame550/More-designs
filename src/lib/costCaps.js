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
    ai_requests_per_user_hour: envInt('AI_RATE_MAX', 60),
    ai_rate_window_ms: envInt('AI_RATE_WINDOW_MS', 60 * 60 * 1000),
    magic_rate_max: envInt('MAGIC_RATE_LIMIT_MAX', 5),
    deploy_limits: 'see deploy_limits platform setting / deployLimits.js',
    storage: 'plan quotas via userStorage / planLimits',
    files: 'free tier file caps via planLimits',
    missing: [
      'AI $/token hard budget',
      'Object storage $ / egress budget',
      'Worker CPU-hour budget',
      'Global org spend ceiling',
    ],
  };
}

module.exports = { snapshot, envInt };
