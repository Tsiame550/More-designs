/**
 * migrate-announcements.js — more Backend
 *
 * Run once to add the announcements system to an existing DB.
 * Safe to re-run — all statements use IF NOT EXISTS / IF NOT EXISTS column checks.
 *
 * Usage:
 *   node src/migrate-announcements.js
 */

require('dotenv').config();
const db = require('./lib/db');

const DB_PATH = process.env.DB_PATH || './more.db';

/** Migrate the supplied value. Accesses database state. */
async function migrate() {
  await db.init(DB_PATH);

  console.log('[Migrate] Adding role column to users (if missing)...');
  try {
    db.exec(`ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'`);
    console.log('[Migrate] role column added.');
  } catch (e) {
    if (e.message.includes('duplicate column')) {
      console.log('[Migrate] role column already exists — skipping.');
    } else {
      throw e;
    }
  }

  console.log('[Migrate] Creating announcements table (if missing)...');
  db.exec(`
    CREATE TABLE IF NOT EXISTS announcements (
      id          TEXT PRIMARY KEY,
      title       TEXT NOT NULL,
      body        TEXT,
      cta_label   TEXT,
      cta_url     TEXT,
      placement   TEXT NOT NULL DEFAULT 'topbar',
      audience    TEXT NOT NULL DEFAULT 'all',
      priority    INTEGER NOT NULL DEFAULT 0,
      bg_color    TEXT NOT NULL DEFAULT '#1e1e2e',
      text_color  TEXT NOT NULL DEFAULT '#ffffff',
      icon        TEXT,
      dismissible INTEGER NOT NULL DEFAULT 1,
      starts_at   TEXT,
      ends_at     TEXT,
      active      INTEGER NOT NULL DEFAULT 1,
      created_by  TEXT NOT NULL REFERENCES users(id),
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
  console.log('[Migrate] announcements table ready.');

  console.log('[Migrate] Creating announcement_dismissals table (if missing)...');
  db.exec(`
    CREATE TABLE IF NOT EXISTS announcement_dismissals (
      user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      announcement_id TEXT NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
      dismissed_at    TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, announcement_id)
    )
  `);
  console.log('[Migrate] announcement_dismissals table ready.');

  console.log('\n✅ Migration complete.\n');
  console.log('Next: promote your account to owner:');
  console.log('  node src/promote-owner.js your@email.com\n');
}

migrate().catch(/** Handle a rejected migrate announcements sqlite operation; run process.exit. */ err => {
  console.error('[Migrate] FAILED:', err.message);
  process.exit(1);
});