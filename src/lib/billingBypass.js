/**
 * Temporary billing / plan-gate bypass for local testing.
 * Set more_BILLING_DISABLED=1 — Stripe routes stay mounted; paywalls unlock.
 */

'use strict';

/** Check whether billing disabled. */
// This isolated release branch defaults to public beta. Explicitly disable only for local paid-mode tests.
function isPublicBeta() {
  return !['0', 'false', 'no', 'off'].includes(String(process.env.MORE_PUBLIC_BETA || '1').trim().toLowerCase());
}

function isPaymentsDisabled() {
  return isPublicBeta() || isBillingDisabled();
}

function isBillingDisabled() {
  if (isPublicBeta()) return false; // Never grant unlimited local-test privileges in public beta.
  const v = String(process.env.more_BILLING_DISABLED || '').trim().toLowerCase();
  return v === '1' || v === 'true' || v === 'yes' || v === 'on';
}

/** Effective plan when bypass is on (unlocks Pro/Team features + unlimited files). */
function bypassPlan() {
  return 'team';
}

module.exports = {
  isBillingDisabled,
  isPublicBeta,
  isPaymentsDisabled,
  bypassPlan,
};
