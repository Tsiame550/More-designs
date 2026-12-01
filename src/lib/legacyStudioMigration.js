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
/** Migrate the publication tables together so dependent rows keep valid references. */
async function migrateTables(exec) {
  const suffixes = ['editions', 'subscriber_codes', 'edition_schedules', 'reader_grants'];
  await exec(`DO $$
    DECLARE
      suffix text;
      legacy_name text;
      current_name text;
      archive_name text;
      legacy_table regclass;
      current_table regclass;
      columns text;
      foreign_key record;
      conflicting_identity boolean;
    BEGIN
      PERFORM pg_advisory_xact_lock(hashtext('more:publication-table-migration'));
      FOREACH suffix IN ARRAY ARRAY[${suffixes.map(name => "'" + name + "'").join(', ')}] LOOP
        legacy_name := '${LEGACY_KIND}_' || suffix;
        current_name := 'publication_' || suffix;
        archive_name := 'archive_' || legacy_name;
        legacy_table := to_regclass(legacy_name);
        current_table := to_regclass(current_name);
        IF legacy_table IS NULL THEN CONTINUE; END IF;
        IF current_table IS NULL THEN
          EXECUTE format('ALTER TABLE %s RENAME TO %I', legacy_table, current_name);
          CONTINUE;
        END IF;

        EXECUTE format('LOCK TABLE %s, %s IN ACCESS EXCLUSIVE MODE', legacy_table, current_table);

        -- Same IDs can have newer metadata in the current table. An ID tied
        -- to a different publication cannot safely inherit the legacy grants.
        IF suffix = 'editions' THEN
          EXECUTE format('ALTER TABLE %s ADD COLUMN IF NOT EXISTS snapshot_data TEXT', current_table);
          EXECUTE format('SELECT EXISTS (
            SELECT 1 FROM %s old JOIN %s current USING (id)
            WHERE (old.owner_id, old.file_id, old.publication_slug, old.edition_slug)
               IS DISTINCT FROM
                  (current.owner_id, current.file_id, current.publication_slug, current.edition_slug)
          )', legacy_table, current_table) INTO conflicting_identity;
          IF conflicting_identity THEN
            RAISE EXCEPTION 'Publication edition identity differs between legacy and current tables';
          END IF;
        ELSIF suffix = 'reader_grants' THEN
          EXECUTE format('SELECT EXISTS (
            SELECT 1 FROM %s old JOIN %s current USING (id)
            WHERE (old.edition_id, old.grant_token_hash)
               IS DISTINCT FROM (current.edition_id, current.grant_token_hash)
          )', legacy_table, current_table) INTO conflicting_identity;
          IF conflicting_identity THEN
            RAISE EXCEPTION 'Reader grant identity differs between legacy and current tables';
          END IF;
        END IF;

        SELECT string_agg(format('%I', dest.attname), ', ' ORDER BY dest.attnum)
          INTO columns
          FROM pg_attribute dest JOIN pg_attribute source ON source.attname = dest.attname
          WHERE dest.attrelid = current_table AND source.attrelid = legacy_table
            AND dest.attnum > 0 AND source.attnum > 0 AND NOT dest.attisdropped
            AND NOT source.attisdropped AND dest.attgenerated = '' AND dest.attidentity = '';

        EXECUTE format('INSERT INTO %s (%s) SELECT %s FROM %s ON CONFLICT (id) DO NOTHING',
          current_table, columns, columns, legacy_table);
        IF suffix = 'editions' AND EXISTS (
          SELECT 1 FROM pg_attribute WHERE attrelid = legacy_table
            AND attname = 'snapshot_data' AND NOT attisdropped
        ) THEN
          EXECUTE format('UPDATE %s current SET snapshot_data = old.snapshot_data
            FROM %s old WHERE current.id = old.id AND current.snapshot_data IS NULL
            AND old.snapshot_data IS NOT NULL', current_table, legacy_table);
        END IF;
        EXECUTE format('ALTER TABLE %s RENAME TO %I', legacy_table, archive_name);

      END LOOP;

      FOREACH suffix IN ARRAY ARRAY[${suffixes.map(name => "'" + name + "'").join(', ')}] LOOP
        legacy_table := to_regclass('archive_${LEGACY_KIND}_' || suffix);
        current_table := to_regclass('publication_' || suffix);
        IF legacy_table IS NULL OR current_table IS NULL THEN CONTINUE; END IF;
        FOR foreign_key IN
          SELECT fk.conrelid::regclass AS child_table, fk.conname AS name,
                 pg_get_constraintdef(fk.oid) AS definition
          FROM pg_constraint fk
          JOIN pg_class child ON child.oid = fk.conrelid
          WHERE fk.contype = 'f' AND fk.confrelid = legacy_table
            AND child.relname !~ '^(archive_)?${LEGACY_KIND}_'
        LOOP
          IF strpos(foreign_key.definition, 'REFERENCES ' || legacy_table::text || '(') = 0 THEN
            RAISE EXCEPTION 'Could not retarget publication foreign key %', foreign_key.name;
          END IF;
          EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', foreign_key.child_table, foreign_key.name);
          EXECUTE format('ALTER TABLE %s ADD CONSTRAINT %I %s', foreign_key.child_table, foreign_key.name,
            replace(foreign_key.definition, 'REFERENCES ' || legacy_table::text || '(',
                    'REFERENCES ' || current_table::text || '('));
        END LOOP;
      END LOOP;
    END $$;`);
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
