'use strict';
// Compatibility boundary only: retire the former product without deleting saved files.
const LEGACY_KIND = 'megstudio';
/** Normalize stored design. Returns data. */
function normalizeStoredDesign(data) {
  if (!data || typeof data !== 'object') return data;
  if (data.product === LEGACY_KIND) data.product = 'studio';
  if (data.pipeline === LEGACY_KIND) data.pipeline = 'studio';
  if (data.canvas) normalizeStoredDesign(data.canvas);
  return data;
}
/** Migrate tables. */
async function migrateTables(exec) {
  for (const suffix of ['editions', 'subscriber_codes', 'edition_schedules', 'reader_grants']) {
    const oldTable = LEGACY_KIND + '_' + suffix;
    const newTable = 'publication_' + suffix;
    await exec(`DO $$ BEGIN
      IF to_regclass('${oldTable}') IS NOT NULL THEN
        IF to_regclass('${newTable}') IS NOT NULL THEN
          RAISE EXCEPTION 'Both legacy and current publication tables exist; review migration before startup';
        END IF;
        ALTER TABLE ${oldTable} RENAME TO ${newTable};
      END IF;
    END $$;`);
  }
}
/** Migrate file kinds. */
async function migrateFileKinds(run) {
  await run('UPDATE files SET kind = ? WHERE kind = ?', ['studio', LEGACY_KIND]);
  await run('UPDATE creations SET source_type = ? WHERE source_type = ?', ['studio', LEGACY_KIND]);
}
/** Check whether retired path. */
function isRetiredPath(path) {
  return path === '/' + LEGACY_KIND + '.html' || path === '/' + LEGACY_KIND || path.startsWith('/' + LEGACY_KIND + '/') || path.startsWith('/admin/' + LEGACY_KIND + '-');
}
module.exports = { LEGACY_KIND, normalizeStoredDesign, migrateTables, migrateFileKinds, isRetiredPath };
