'use strict';

/**
 * Regression checks for Google login state in MORE Settings.
 *
 * These checks do not require a Google account or database. They verify that
 * authenticated server state is the source of truth and that Settings cannot
 * falsely unlink an identity by editing a browser preference.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function read(relative) {
  return fs.readFileSync(path.resolve(__dirname, '..', relative), 'utf8');
}

const db = read('src/lib/db.js');
const auth = read('src/routes/auth.js');
const settings = read('js/settings.js');
const page = read('settings.html');

assert.match(db, /ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub TEXT/);
assert.match(db, /CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_sub/);
assert.match(auth, /google_connected:\s*Boolean\(user\.google_sub\)/);
assert.match(auth, /profile\.email_verified !== true/);
assert.match(auth, /google_sub = \?/);
assert.match(settings, /_prefs\.googleLinked = u\.google_connected === true/);
assert.match(settings, /_googleStatusKnown = true/);
assert.match(settings, /_googleStatusKnown = false/);
assert.match(settings, /Checking Google connection/);
assert.doesNotMatch(settings, /_prefs\.googleLinked = false;\s*_save\(\);\s*_populateProfile/);
assert.doesNotMatch(settings, /function _fetchGoogleProfile\(/);
assert.doesNotMatch(page, /id="btn-google-disconnect"/);

console.log('Google account status regression checks passed.');
