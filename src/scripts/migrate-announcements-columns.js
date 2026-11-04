/**
 * migrate.js — adds missing columns to the announcements table
 * and fixes the announcements schema to match what the routes expect.
 *
 * Run once:  node src/scripts/migrate-announcements-columns.js
 */

require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

/** Compute run. Accesses database state. */
async function run(sql, label) {
  try {
    await pool.query(sql);
    console.log(`✓ ${label}`);
  } catch (err) {
    if (err.code === '42701') {
      console.log(`  (skipped — column already exists): ${label}`);
    } else {
      console.error(`✗ ${label}:`, err.message);
    }
  }
}

/** Migrate the supplied value. Accesses database state. */
async function migrate() {
  console.log('Running announcements schema migration...\n');

  // Add all columns the routes expect but the original schema was missing
  await run(`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS cta_label   TEXT`,           'add cta_label');
  await run(`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS cta_url     TEXT`,           'add cta_url');
  await run(`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS placement   TEXT NOT NULL DEFAULT 'topbar'`, 'add placement');
  await run(`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS audience    TEXT NOT NULL DEFAULT 'all'`,    'add audience');
  await run(`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS priority    INTEGER NOT NULL DEFAULT 0`,      'add priority');
  await run(`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS bg_color    TEXT NOT NULL DEFAULT '#1e1e2e'`, 'add bg_color');
  await run(`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS text_color  TEXT NOT NULL DEFAULT '#ffffff'`, 'add text_color');
  await run(`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS icon        TEXT`,           'add icon');
  await run(`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS starts_at   TEXT`,           'add starts_at');
  await run(`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS ends_at     TEXT`,           'add ends_at');
  await run(`ALTER TABLE announcements ADD COLUMN IF NOT EXISTS created_by  TEXT`,           'add created_by');

  // The original schema had `type` but routes don't use it — leave it, harmless.

  console.log('\nMigration complete.');
  await pool.end();
}

migrate().catch(/** Handle a rejected migrate announcements columns operation; run process.exit. */ err => {
  console.error('Migration failed:', err);
  process.exit(1);
});