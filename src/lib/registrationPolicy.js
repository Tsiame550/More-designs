/**
 * registrationPolicy.js — Invite codes, domain allow/block for signups
 */

'use strict';

const db = require('./db');
const { getRegistrationSettings } = require('./platformSettings');

const DEFAULT_BLOCKED_DOMAINS = [
  'mailinator.com', 'guerrillamail.com', 'tempmail.com', 'throwaway.email',
  'yopmail.com', '10minutemail.com', 'trashmail.com',
];

/** Compute email domain. Returns the value selected by the condition. */
function emailDomain(email) {
  const parts = String(email || '').toLowerCase().trim().split('@');
  return parts.length === 2 ? parts[1] : '';
}

/** Validate signup email. Returns an object containing ok. */
async function validateSignupEmail(email) {
  const domain = emailDomain(email);
  if (!domain) return { ok: false, error: 'Valid email required' };

  const settings = await getRegistrationSettings();
  const blocklist = new Set([...DEFAULT_BLOCKED_DOMAINS, ...settings.email_domain_blocklist]);

  if (blocklist.has(domain)) {
    return { ok: false, error: 'Signups from this email domain are not allowed' };
  }

  if (settings.email_domain_allowlist.length && !settings.email_domain_allowlist.includes(domain)) {
    return { ok: false, error: 'Signups are limited to approved email domains' };
  }

  return { ok: true };
}

/** Validate invite for signup. Returns an object containing ok, invite. Accesses database state. */
async function validateInviteForSignup(inviteCode) {
  const settings = await getRegistrationSettings();
  if (!settings.invite_only) return { ok: true };

  const code = String(inviteCode || '').trim();
  if (!code) {
    return { ok: false, error: 'An invite code is required to register' };
  }

  const row = await db.get(
    `SELECT * FROM invite_codes
     WHERE LOWER(code) = LOWER(?)
       AND (expires_at IS NULL OR (expires_at || 'Z')::timestamptz > NOW())
       AND revoked_at IS NULL`,
    [code]
  );

  if (!row) return { ok: false, error: 'Invalid or expired invite code' };
  if (row.max_uses > 0 && row.uses >= row.max_uses) {
    return { ok: false, error: 'This invite code has reached its use limit' };
  }

  return { ok: true, invite: row };
}

/** Compute consume invite code. Accesses database state. */
async function consumeInviteCode(code) {
  const row = await db.get(`SELECT id, uses, max_uses FROM invite_codes WHERE LOWER(code) = LOWER(?)`, [code]);
  if (!row) return;
  await db.run(`UPDATE invite_codes SET uses = uses + 1 WHERE id = ?`, [row.id]);
}

module.exports = {
  emailDomain,
  validateSignupEmail,
  validateInviteForSignup,
  consumeInviteCode,
};
