/**
 * src/scripts/migrate-add-templates.js
 *
 * Adds the `templates` table to the database.
 * Safe to re-run (uses CREATE TABLE IF NOT EXISTS).
 *
 * Usage:
 *   node src/scripts/migrate-add-templates.js
 */

'use strict';

require('dotenv').config();
const db = require('../lib/db');

/** Migrate the supplied value. Accesses database state. */
async function migrate() {
  await db.init();

  console.log('[migrate] Creating templates table if not exists...');

  await db.exec(`
    CREATE TABLE IF NOT EXISTS templates (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      category    TEXT NOT NULL DEFAULT 'Business',
      description TEXT,
      preview_url TEXT,
      code        TEXT NOT NULL DEFAULT '',
      featured    INTEGER NOT NULL DEFAULT 0,
      published   INTEGER NOT NULL DEFAULT 0,
      created_at  TEXT NOT NULL,
      updated_at  TEXT NOT NULL
    )
  `);

  await db.exec(`
    CREATE INDEX IF NOT EXISTS idx_templates_published_category
    ON templates(published, category)
  `);

  await db.exec(`
    CREATE INDEX IF NOT EXISTS idx_templates_featured
    ON templates(featured DESC, created_at DESC)
  `);

  console.log('[migrate] ✓ templates table ready');
  process.exit(0);
}

migrate().catch(/** Handle a rejected migrate add templates operation; run process.exit. */ err => {
  console.error('[migrate] Failed:', err);
  process.exit(1);
});