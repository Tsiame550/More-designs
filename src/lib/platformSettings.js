/**
 * platformSettings.js — Key/value platform configuration stored in DB
 */

'use strict';

const db = require('./db');

function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

async function getSetting(key, defaultValue = null) {
  const row = await db.get(`SELECT value FROM platform_settings WHERE key = ?`, [key]);
  return row ? row.value : defaultValue;
}

async function setSetting(key, value) {
  await db.run(
    `INSERT INTO platform_settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at`,
    [key, String(value), now()]
  );
}

async function getRegistrationSettings() {
  const [inviteOnly, allowlist, blocklist] = await Promise.all([
    getSetting('registration_invite_only', '0'),
    getSetting('email_domain_allowlist', ''),
    getSetting('email_domain_blocklist', ''),
  ]);
  return {
    invite_only: inviteOnly === '1',
    email_domain_allowlist: allowlist ? allowlist.split(',').map(s => s.trim().toLowerCase()).filter(Boolean) : [],
    email_domain_blocklist: blocklist ? blocklist.split(',').map(s => s.trim().toLowerCase()).filter(Boolean) : [],
  };
}

async function saveRegistrationSettings({ invite_only, email_domain_allowlist, email_domain_blocklist }) {
  if (invite_only !== undefined) {
    await setSetting('registration_invite_only', invite_only ? '1' : '0');
  }
  if (email_domain_allowlist !== undefined) {
    const list = Array.isArray(email_domain_allowlist)
      ? email_domain_allowlist
      : String(email_domain_allowlist || '').split(',');
    await setSetting('email_domain_allowlist', list.map(s => s.trim().toLowerCase()).filter(Boolean).join(','));
  }
  if (email_domain_blocklist !== undefined) {
    const list = Array.isArray(email_domain_blocklist)
      ? email_domain_blocklist
      : String(email_domain_blocklist || '').split(',');
    await setSetting('email_domain_blocklist', list.map(s => s.trim().toLowerCase()).filter(Boolean).join(','));
  }
  return getRegistrationSettings();
}

module.exports = {
  getSetting,
  setSetting,
  getRegistrationSettings,
  saveRegistrationSettings,
};
