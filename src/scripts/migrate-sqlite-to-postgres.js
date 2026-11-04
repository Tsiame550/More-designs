/**
 * migrate-sqlite-to-postgres.js
 *
 * One-shot migration: reads every table from more.db (SQLite/sql.js format)
 * and inserts all rows into the Postgres database defined by DATABASE_URL.
 *
 * Run ONCE on the machine that holds the existing more.db file:
 *
 *   DATABASE_URL=postgres://... node src/scripts/migrate-sqlite-to-postgres.js ./more.db
 *
 * The script is idempotent for tables that use TEXT primary keys (UUIDs):
 * duplicate rows are skipped with ON CONFLICT DO NOTHING.
 *
 * Requirements:
 *   npm install sql.js pg   (both are already in package.json)
 */

'use strict';

require('dotenv').config();

const path      = require('path');
const fs        = require('fs');
const initSqlJs = require('sql.js');
const { Pool }  = require('pg');

// ── Config ────────────────────────────────────────────────────────────────────

const SQLITE_PATH = process.argv[2];
if (!SQLITE_PATH) {
  console.error('Usage: node migrate-sqlite-to-postgres.js <path-to-more.db>');
  process.exit(1);
}

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('ERROR: DATABASE_URL environment variable is not set.');
  process.exit(1);
}

// Tables to migrate, in FK-safe insertion order.
const TABLES = [
  'users',
  'magic_tokens',
  'sessions',
  'files',
  'assets',
  'shares',
  'versions',
  'comments',
  'teams',
  'team_members',
  'team_invites',
  'team_files',
  'notifications',
  'announcements',
  'announcement_dismissals',
];

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Compute pg placeholders. Returns the result of keys.map.join. */
function pgPlaceholders(keys) {
  return keys.map(/** Build the formatted text. */ (_, i) => `$${i + 1}`).join(', ');
}

/** Migrate table. Returns inserted. Accesses database state. */
async function migrateTable(sqliteDb, pgPool, table) {
  // Fetch all rows from SQLite
  let rows;
  try {
    const stmt = sqliteDb.prepare(`SELECT * FROM ${table}`);
    rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
  } catch (err) {
    // Table might not exist in older DB versions — skip gracefully
    if (err.message && err.message.includes('no such table')) {
      console.log(`  ⚠  ${table}: table not found in SQLite — skipping`);
      return 0;
    }
    throw err;
  }

  if (rows.length === 0) {
    console.log(`  –  ${table}: empty`);
    return 0;
  }

  const keys   = Object.keys(rows[0]);
  const colList = keys.map(/** Build the formatted text. */ k => `"${k}"`).join(', ');
  const valList = pgPlaceholders(keys);
  const sql     = `INSERT INTO ${table} (${colList}) VALUES (${valList}) ON CONFLICT DO NOTHING`;

  const client = await pgPool.connect();
  let inserted = 0;
  try {
    await client.query('BEGIN');
    for (const row of rows) {
      const values = keys.map(/** Reuse v. */ k => {
        const v = row[k];
        // sql.js returns Uint8Array for BLOB columns — convert to Buffer
        if (v instanceof Uint8Array) return Buffer.from(v);
        return v;
      });
      const result = await client.query(sql, values);
      inserted += result.rowCount ?? 0;
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  console.log(`  ✓  ${table}: ${inserted} / ${rows.length} rows inserted`);
  return inserted;
}

// ── Main ──────────────────────────────────────────────────────────────────────

/** Run this module’s main workflow. Accesses database state and accesses filesystem data. */
async function main() {
  const dbPath = path.resolve(SQLITE_PATH);
  if (!fs.existsSync(dbPath)) {
    console.error(`ERROR: SQLite file not found: ${dbPath}`);
    process.exit(1);
  }

  console.log(`\nmore → Postgres migration`);
  console.log(`  Source : ${dbPath} (${(fs.statSync(dbPath).size / 1024).toFixed(1)} KB)`);
  console.log(`  Target : ${DATABASE_URL.replace(/:\/\/.*@/, '://***@')}\n`);

  // Load SQLite
  const SQL    = await initSqlJs();
  const buf    = fs.readFileSync(dbPath);
  const sqlite = new SQL.Database(buf);

  // Connect to Postgres (schema must already exist — run server.js init first)
  const pool = new Pool({
    connectionString: DATABASE_URL,
    ssl: process.env.DATABASE_SSL === 'false'
      ? false
      : process.env.NODE_ENV === 'production'
        ? { rejectUnauthorized: false }
        : false,
  });

  // Verify Postgres connectivity
  const client = await pool.connect();
  const { rows: [vrow] } = await client.query('SELECT version()');
  console.log(`Connected: ${vrow.version.split(' ').slice(0, 2).join(' ')}\n`);
  client.release();

  let totalInserted = 0;
  for (const table of TABLES) {
    try {
      totalInserted += await migrateTable(sqlite, pool, table);
    } catch (err) {
      console.error(`  ✗  ${table}: ${err.message}`);
      // Continue with remaining tables rather than aborting the whole migration.
    }
  }

  sqlite.close();
  await pool.end();

  console.log(`\nDone. ${totalInserted} rows migrated total.\n`);
}

main().catch(/** Handle a rejected migrate sqlite to postgres operation; run process.exit. */ err => {
  console.error('\nMigration failed:', err.message);
  process.exit(1);
});