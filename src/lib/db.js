/**
 * db.js — more Backend (PostgreSQL edition)
 *
 * Replaces sql.js (in-memory SQLite/WASM) with node-postgres (pg).
 * The public API surface is intentionally identical to the old db.js so every
 * route file continues to call db.run / db.get / db.all / db.transaction
 * without modification.
 *
 * Key differences from the sql.js version:
 *  - All calls are async. The helpers return Promises; callers must await them.
 *  - No flush timer. Postgres writes are durable on commit.
 *  - Connection pooling (pg.Pool) — safe for concurrent requests and rolling
 *    deploys. Pool size is tunable via DATABASE_POOL_MAX (default 10).
 *  - Real WAL / ACID guarantees from the Postgres engine.
 *  - transaction(fn) passes a client to fn so every statement in the block
 *    executes on the same connection.
 *
 * ENV vars consumed:
 *   DATABASE_URL          — postgres connection string (required)
 *   DATABASE_POOL_MAX     — max pool connections (default 10)
 *   DATABASE_POOL_IDLE_MS — idle timeout in ms (default 30000)
 */

const { Pool } = require('pg');

let _pool = null;

// ── Parameter placeholder translation ────────────────────────────────────────
// sql.js uses ?-style placeholders; pg requires $1, $2, …
// This converts on the fly so route files need zero edits.
/** Translate placeholders. Returns the transformed text. Accesses database state. */
function translatePlaceholders(sql) {
  let i = 0;
  return sql.replace(/\?/g, /** Complete sql.replace; build the formatted text. */ () => `$${++i}`);
}

// ── Core helpers ──────────────────────────────────────────────────────────────

/**
 * Execute a write statement (INSERT / UPDATE / DELETE / DDL).
 * Mirrors the synchronous db.run() callers expect.
 */
async function run(sql, params = []) {
  await _pool.query(translatePlaceholders(sql), params);
}

/**
 * Return the first matching row, or null.
 * Mirrors the synchronous db.get().
 */
async function get(sql, params = []) {
  const result = await _pool.query(translatePlaceholders(sql), params);
  return result.rows[0] ?? null;
}

/**
 * Return all matching rows.
 * Mirrors the synchronous db.all().
 */
async function all(sql, params = []) {
  const result = await _pool.query(translatePlaceholders(sql), params);
  return result.rows;
}

/**
 * Execute raw SQL (DDL, multi-statement migrations, etc.).
 * Mirrors db.exec().  Placeholders are NOT translated here — exec() was only
 * ever called with literal SQL strings.
 */
async function exec(sql) {
  await _pool.query(sql);
}

/**
 * Wrap multiple writes in a single Postgres transaction.
 *
 * Usage (identical shape to the old synchronous version, but async):
 *
 *   await db.transaction(async (client) => {
 *     await client.run('INSERT INTO …', […]);
 *     await client.run('UPDATE  … SET …', […]);
 *   });
 *
 * The client object exposes the same .run / .get / .all helpers, all bound to
 * the checked-out connection, so the callback body looks identical to the
 * top-level db calls.
 *
 * If fn() throws, ROLLBACK is issued automatically and the error re-thrown.
 */
async function transaction(fn) {
  const client = await _pool.connect();
  try {
    await client.query('BEGIN');

    // Wrap the raw pg client to expose the same API as the module-level helpers.
    const tx = {
      run: /** Compute run. Returns the result of client.query. Accesses database state. */ async (sql, params = []) => client.query(translatePlaceholders(sql), params),
      get: /** Read sql and input. Accesses database state. */ async (sql, params = []) => {
        const r = await client.query(translatePlaceholders(sql), params);
        return r.rows[0] ?? null;
      },
      all: /** Compute all. Returns rows from r. Accesses database state. */ async (sql, params = []) => {
        const r = await client.query(translatePlaceholders(sql), params);
        return r.rows;
      },
    };

    // Return the committed callback result, including newly created job IDs.
    // Never return a value if COMMIT fails; the surrounding catch rolls back.
    const result = await fn(tx);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    throw err;
  } finally {
    client.release();
  }
}

// ── Schema bootstrap ──────────────────────────────────────────────────────────
// Runs only on first start (IF NOT EXISTS guards).  All datetime columns use
// TIMESTAMPTZ; TEXT PRIMARY KEYs (UUID strings) are preserved as-is.

/** Compute bootstrap. */
async function bootstrap() {
  await require('./legacyStudioMigration').migrateTables(exec);
  await exec(`
    CREATE TABLE IF NOT EXISTS users (
      id             TEXT PRIMARY KEY,
      email          TEXT UNIQUE NOT NULL,
      name           TEXT,
      avatar_url     TEXT,
      password_hash  TEXT,
      role           TEXT NOT NULL DEFAULT 'member',
      email_verified INTEGER NOT NULL DEFAULT 0,
      username       TEXT,
      bio            TEXT,
      website        TEXT,
      location       TEXT,
      created_at     TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      updated_at     TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"')
    );

    CREATE TABLE IF NOT EXISTS java21_lab_grade_reviews (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      percent NUMERIC NOT NULL CHECK (percent BETWEEN 0 AND 100),
      evidence TEXT NOT NULL,
      reviewer_id TEXT NOT NULL,
      reviewed_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS java21_certificates (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      id TEXT NOT NULL UNIQUE,
      issued_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS course_quiz_attempts (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL,
      content_version TEXT NOT NULL,
      activity_id TEXT NOT NULL,
      submission_id TEXT NOT NULL,
      answers JSONB NOT NULL,
      result JSONB NOT NULL,
      submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, course_id, content_version, activity_id, submission_id)
    );

    CREATE INDEX IF NOT EXISTS course_quiz_attempts_history_idx
      ON course_quiz_attempts (user_id, course_id, content_version, activity_id, submitted_at DESC, submission_id DESC);

    CREATE TABLE IF NOT EXISTS course_midterm_attempts (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      started_at TIMESTAMPTZ NOT NULL DEFAULT statement_timestamp(),
      expires_at TIMESTAMPTZ NOT NULL,
      answers JSONB NOT NULL DEFAULT '{}'::jsonb,
      revision INTEGER NOT NULL DEFAULT 0,
      submitted_at TIMESTAMPTZ,
      result JSONB
    );

    CREATE TABLE IF NOT EXISTS course_practice_submissions (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL,
      content_version TEXT NOT NULL,
      activity_id TEXT NOT NULL,
      submission_id TEXT NOT NULL,
      response TEXT NOT NULL,
      source TEXT,
      submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, course_id, content_version, activity_id, submission_id)
    );

    ALTER TABLE course_practice_submissions ADD COLUMN IF NOT EXISTS feedback JSONB;

    ALTER TABLE course_practice_submissions ADD COLUMN IF NOT EXISTS instructor_review JSONB;

    CREATE INDEX IF NOT EXISTS course_practice_submissions_history_idx
      ON course_practice_submissions (user_id, course_id, content_version, activity_id, submitted_at DESC, submission_id DESC);

    CREATE TABLE IF NOT EXISTS course_experiment_events (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL,
      content_version TEXT NOT NULL,
      activity_id TEXT NOT NULL,
      revision INTEGER NOT NULL,
      event_id TEXT NOT NULL,
      action TEXT NOT NULL,
      value TEXT NOT NULL,
      snapshot JSONB NOT NULL,
      mastered_at TIMESTAMPTZ,
      PRIMARY KEY (user_id, course_id, content_version, activity_id, revision),
      UNIQUE (user_id, course_id, content_version, activity_id, event_id)
    );

    CREATE TABLE IF NOT EXISTS java21_learner_progress (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      last_lesson_id TEXT,
      formative JSONB NOT NULL DEFAULT '{}'::jsonb
    );

    CREATE TABLE IF NOT EXISTS course_students (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      student_number BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE NOT NULL
    );

    INSERT INTO course_students (user_id)
    SELECT learners.user_id
    FROM (
      SELECT user_id FROM course_quiz_attempts
      UNION
      SELECT user_id FROM course_practice_submissions
    ) AS learners
    WHERE NOT EXISTS (SELECT 1 FROM course_students WHERE user_id = learners.user_id)
    ON CONFLICT (user_id) DO NOTHING;

    CREATE TABLE IF NOT EXISTS magic_tokens (
      id         TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT UNIQUE NOT NULL,
      expires_at TEXT NOT NULL,
      used       INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"')
    );

    CREATE TABLE IF NOT EXISTS email_verification_codes (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      code_hash TEXT NOT NULL,
      issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS password_reset_codes (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      code_hash TEXT NOT NULL,
      issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id         TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      jwt_jti    TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS files (
      id          TEXT PRIMARY KEY,
      owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name        TEXT NOT NULL,
      thumbnail   TEXT,
      last_opened TEXT,
      created_at  TEXT NOT NULL,
      updated_at  TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assets (
      id         TEXT PRIMARY KEY,
      owner_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name       TEXT NOT NULL,
      filename   TEXT NOT NULL,
      mime_type  TEXT NOT NULL,
      size       INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shares (
      id         TEXT PRIMARY KEY,
      file_id    TEXT NOT NULL REFERENCES files(id) ON DELETE CASCADE,
      token      TEXT UNIQUE NOT NULL,
      role       TEXT NOT NULL DEFAULT 'viewer',
      label      TEXT,
      created_at TEXT NOT NULL,
      expires_at TEXT
    );

    CREATE TABLE IF NOT EXISTS versions (
      id          TEXT PRIMARY KEY,
      file_id     TEXT NOT NULL REFERENCES files(id) ON DELETE CASCADE,
      label       TEXT,
      description TEXT,
      created_by  TEXT NOT NULL REFERENCES users(id),
      created_at  TEXT NOT NULL,
      is_auto     INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS comments (
      id          TEXT PRIMARY KEY,
      file_id     TEXT NOT NULL REFERENCES files(id) ON DELETE CASCADE,
      author_id   TEXT NOT NULL REFERENCES users(id),
      parent_id   TEXT REFERENCES comments(id) ON DELETE CASCADE,
      content     TEXT NOT NULL,
      pin_x       REAL,
      pin_y       REAL,
      node_id     TEXT,
      resolved    INTEGER NOT NULL DEFAULT 0,
      resolved_at TEXT,
      created_at  TEXT NOT NULL,
      updated_at  TEXT
    );

    CREATE TABLE IF NOT EXISTS teams (
      id                  TEXT PRIMARY KEY,
      name                TEXT NOT NULL,
      owner_id            TEXT NOT NULL REFERENCES users(id),
      avatar_url          TEXT,
      slug                TEXT,
      editors_can_invite  INTEGER NOT NULL DEFAULT 0,
      public_discovery    INTEGER NOT NULL DEFAULT 0,
      created_at          TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS team_members (
      id        TEXT PRIMARY KEY,
      team_id   TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role      TEXT NOT NULL DEFAULT 'member',
      joined_at TEXT NOT NULL,
      UNIQUE(team_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS team_invites (
      id          TEXT PRIMARY KEY,
      team_id     TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      email       TEXT,
      role        TEXT NOT NULL DEFAULT 'member',
      token       TEXT UNIQUE NOT NULL,
      invited_by  TEXT NOT NULL REFERENCES users(id),
      created_at  TEXT NOT NULL,
      expires_at  TEXT NOT NULL,
      accepted_at TEXT,
      declined_at TEXT
    );

    CREATE TABLE IF NOT EXISTS team_files (
      id       TEXT PRIMARY KEY,
      team_id  TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      file_id  TEXT NOT NULL REFERENCES files(id) ON DELETE CASCADE,
      added_by TEXT NOT NULL REFERENCES users(id),
      added_at TEXT NOT NULL,
      UNIQUE(team_id, file_id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id         TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type       TEXT NOT NULL,
      payload    TEXT NOT NULL DEFAULT '{}',
      read       INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      read_at    TEXT
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id          TEXT PRIMARY KEY,
      title       TEXT NOT NULL,
      body        TEXT NOT NULL,
      type        TEXT NOT NULL DEFAULT 'info',
      active      INTEGER NOT NULL DEFAULT 1,
      dismissible INTEGER NOT NULL DEFAULT 1,
      created_at  TEXT NOT NULL,
      updated_at  TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS announcement_dismissals (
      id              TEXT PRIMARY KEY,
      announcement_id TEXT NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
      user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      dismissed_at    TEXT NOT NULL,
      UNIQUE(announcement_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS oauth_states (
      id         TEXT PRIMARY KEY,
      state      TEXT UNIQUE NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS templates (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      category    TEXT NOT NULL,
      description TEXT DEFAULT '',
      preview_url TEXT DEFAULT '',
      code        TEXT DEFAULT '',
      featured    INTEGER DEFAULT 0,
      published   INTEGER DEFAULT 0,
      created_at  TEXT NOT NULL,
      updated_at  TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS studio_templates (
      id               TEXT PRIMARY KEY,
      slug             TEXT NOT NULL UNIQUE,
      name             TEXT NOT NULL,
      description      TEXT DEFAULT '',
      category         TEXT NOT NULL DEFAULT 'Social',
      format           TEXT NOT NULL DEFAULT 'square',
      theme            TEXT NOT NULL DEFAULT 'classic',
      publication_mode TEXT NOT NULL DEFAULT 'design',
      preview_url      TEXT DEFAULT '',
      pages_json       TEXT NOT NULL DEFAULT '[]',
      content_json     TEXT NOT NULL DEFAULT '{}',
      featured         INTEGER NOT NULL DEFAULT 0,
      published        INTEGER NOT NULL DEFAULT 0,
      sort_order       INTEGER NOT NULL DEFAULT 0,
      created_at       TEXT NOT NULL,
      updated_at       TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_studio_templates_published
      ON studio_templates(published, sort_order);

    -- Indexes
    CREATE UNIQUE INDEX IF NOT EXISTS idx_teams_slug    ON teams(slug) WHERE slug IS NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_sessions_jti         ON sessions(jwt_jti);
    CREATE INDEX IF NOT EXISTS idx_sessions_user        ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_files_owner          ON files(owner_id);
    CREATE INDEX IF NOT EXISTS idx_shares_token         ON shares(token);
    CREATE INDEX IF NOT EXISTS idx_magic_tokens_hash    ON magic_tokens(token_hash);
    CREATE INDEX IF NOT EXISTS idx_notifications_user   ON notifications(user_id);
    CREATE INDEX IF NOT EXISTS idx_comments_file        ON comments(file_id);
    CREATE INDEX IF NOT EXISTS idx_team_files_file      ON team_files(file_id);
    CREATE INDEX IF NOT EXISTS idx_team_members_user    ON team_members(user_id);

    CREATE TABLE IF NOT EXISTS deploy_credentials (
      id         TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider   TEXT NOT NULL,
      secret     TEXT NOT NULL,
      meta       TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, provider)
    );

    CREATE TABLE IF NOT EXISTS deploy_history (
      id         TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider   TEXT NOT NULL,
      status     TEXT NOT NULL,
      url        TEXT,
      message    TEXT,
      format     TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS upgrade_interest (
      id         TEXT PRIMARY KEY,
      email      TEXT NOT NULL,
      plan       TEXT NOT NULL,
      billing    TEXT NOT NULL DEFAULT 'annual',
      product    TEXT,
      user_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_deploy_history_user ON deploy_history(user_id);
    CREATE INDEX IF NOT EXISTS idx_upgrade_interest_email ON upgrade_interest(email);

    CREATE TABLE IF NOT EXISTS analytics_events (
      id         TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      user_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
      payload    TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_analytics_type_created ON analytics_events(event_type, created_at);
    CREATE INDEX IF NOT EXISTS idx_analytics_user_created ON analytics_events(user_id, created_at);

    CREATE TABLE IF NOT EXISTS advertisements (
      id         TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      type       TEXT NOT NULL,
      slot       TEXT NOT NULL DEFAULT 'mid',
      active     INTEGER NOT NULL DEFAULT 1,
      payload    TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_advertisements_slot ON advertisements(slot, active);
  `);

  // Incremental column additions (safe on re-run)
  await exec(`
    DO $$ BEGIN
      ALTER TABLE users ADD COLUMN plan TEXT NOT NULL DEFAULT 'free';
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE users ADD COLUMN signup_country TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE users ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE announcements ADD COLUMN cta_label TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE announcements ADD COLUMN cta_url TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE announcements ADD COLUMN placement TEXT NOT NULL DEFAULT 'topbar';
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE announcements ADD COLUMN audience TEXT NOT NULL DEFAULT 'all';
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE announcements ADD COLUMN priority INTEGER NOT NULL DEFAULT 0;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE announcements ADD COLUMN bg_color TEXT NOT NULL DEFAULT '#1e1e2e';
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE announcements ADD COLUMN text_color TEXT NOT NULL DEFAULT '#ffffff';
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE announcements ADD COLUMN icon TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE announcements ADD COLUMN starts_at TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE announcements ADD COLUMN ends_at TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE announcements ADD COLUMN created_by TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE announcements ADD COLUMN body_html TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE announcements ADD COLUMN ab_test_id TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE announcements ADD COLUMN ab_variant TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE announcements ADD COLUMN delivery TEXT NOT NULL DEFAULT 'banner';
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE sessions ADD COLUMN session_kind TEXT NOT NULL DEFAULT 'user';
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE sessions ADD COLUMN ip_address TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE sessions ADD COLUMN user_agent TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE sessions ADD COLUMN last_active_at TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
  `);

  await exec(`
    CREATE TABLE IF NOT EXISTS admin_totp (
      user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      secret     TEXT NOT NULL,
      enabled    INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      updated_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"')
    );

    CREATE TABLE IF NOT EXISTS admin_api_keys (
      id           TEXT PRIMARY KEY,
      user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label        TEXT NOT NULL DEFAULT 'API key',
      key_hash     TEXT UNIQUE NOT NULL,
      key_prefix   TEXT NOT NULL,
      created_at   TEXT NOT NULL,
      last_used_at TEXT,
      expires_at   TEXT,
      revoked_at   TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_admin_api_keys_user ON admin_api_keys(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_kind ON sessions(session_kind);

    -- Phase C: shared rate limits across API instances (no Redis required)
    CREATE TABLE IF NOT EXISTS rate_limit_buckets (
      bucket_key   TEXT PRIMARY KEY,
      count        INTEGER NOT NULL DEFAULT 0,
      reset_at_ms  BIGINT NOT NULL,
      updated_at   TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_rate_limit_reset ON rate_limit_buckets(reset_at_ms);

    -- Phase C: admin 2FA challenges (survive multi-instance / no sticky admin)
    CREATE TABLE IF NOT EXISTS admin_2fa_challenges (
      id            TEXT PRIMARY KEY,
      user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      code_hash     TEXT,
      method        TEXT NOT NULL,
      ip            TEXT,
      expires_at_ms BIGINT NOT NULL,
      created_at    TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_admin_2fa_expires ON admin_2fa_challenges(expires_at_ms);

    CREATE TABLE IF NOT EXISTS platform_settings (
      key        TEXT PRIMARY KEY,
      value      TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"')
    );

    CREATE TABLE IF NOT EXISTS invite_codes (
      id         TEXT PRIMARY KEY,
      code       TEXT UNIQUE NOT NULL,
      label      TEXT,
      created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      max_uses   INTEGER NOT NULL DEFAULT 1,
      uses       INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT,
      revoked_at TEXT,
      created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"')
    );

    CREATE TABLE IF NOT EXISTS account_recovery_requests (
      id          TEXT PRIMARY KEY,
      user_id     TEXT REFERENCES users(id) ON DELETE SET NULL,
      email       TEXT NOT NULL,
      reason      TEXT,
      status      TEXT NOT NULL DEFAULT 'pending',
      admin_note  TEXT,
      reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      reviewed_at TEXT,
      created_at  TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"')
    );

    CREATE INDEX IF NOT EXISTS idx_recovery_status ON account_recovery_requests(status, created_at);
    CREATE INDEX IF NOT EXISTS idx_invite_codes_code ON invite_codes(code);
  `);

  await exec(`
    DO $$ BEGIN
      ALTER TABLE users ADD COLUMN storage_quota_bytes BIGINT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE users ADD COLUMN tags TEXT NOT NULL DEFAULT '[]';
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE users ADD COLUMN archived INTEGER NOT NULL DEFAULT 0;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE users ADD COLUMN last_active_at TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE teams ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE teams ADD COLUMN seat_limit INTEGER;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE teams ADD COLUMN storage_quota_bytes BIGINT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE teams ADD COLUMN feature_flags TEXT NOT NULL DEFAULT '{}';
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE teams ADD COLUMN updated_at TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE teams ADD COLUMN default_brand_kit_id TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE files ADD COLUMN flagged INTEGER NOT NULL DEFAULT 0;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE files ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE files ADD COLUMN moderation_note TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE deploy_history ADD COLUMN error_detail TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE files ADD COLUMN deleted_at TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE users ADD COLUMN stripe_customer_id TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE users ADD COLUMN billing_cycle TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE users ADD COLUMN stripe_subscription_id TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    CREATE TABLE IF NOT EXISTS support_requests (
      id         TEXT PRIMARY KEY,
      user_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
      email      TEXT NOT NULL,
      subject    TEXT NOT NULL DEFAULT '',
      body       TEXT NOT NULL,
      status     TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS library_items (
      id         TEXT PRIMARY KEY,
      owner_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      team_id    TEXT REFERENCES teams(id) ON DELETE CASCADE,
      name       TEXT NOT NULL,
      kind       TEXT NOT NULL DEFAULT 'component',
      payload    TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_library_items_owner ON library_items(owner_id);

    /* Invisible spine: brand kits + usage signals shared across tools */
    CREATE TABLE IF NOT EXISTS brand_kits (
      id          TEXT PRIMARY KEY,
      owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      team_id     TEXT REFERENCES teams(id) ON DELETE SET NULL,
      label       TEXT NOT NULL,
      colors_json TEXT NOT NULL DEFAULT '{}',
      fonts_json  TEXT NOT NULL DEFAULT '{}',
      logos_json  TEXT NOT NULL DEFAULT '[]',
      extra_json  TEXT NOT NULL DEFAULT '{}',
      created_at  TEXT NOT NULL,
      updated_at  TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_brand_kits_owner ON brand_kits(owner_id);
    CREATE INDEX IF NOT EXISTS idx_brand_kits_team ON brand_kits(team_id);

    CREATE TABLE IF NOT EXISTS spine_signals (
      id           TEXT PRIMARY KEY,
      owner_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      signal_type  TEXT NOT NULL,
      value        TEXT NOT NULL,
      count        INTEGER NOT NULL DEFAULT 1,
      last_used    TEXT NOT NULL,
      sources_json TEXT NOT NULL DEFAULT '[]',
      created_at   TEXT NOT NULL,
      UNIQUE(owner_id, signal_type, value)
    );
    CREATE INDEX IF NOT EXISTS idx_spine_signals_owner_type ON spine_signals(owner_id, signal_type);
    CREATE TABLE IF NOT EXISTS simulation_reports (
      id         TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      file_id    TEXT REFERENCES files(id) ON DELETE SET NULL,
      title      TEXT NOT NULL,
      payload    TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_simulation_reports_user ON simulation_reports(user_id);
    CREATE TABLE IF NOT EXISTS hosted_sites (
      id         TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      file_id    TEXT REFERENCES files(id) ON DELETE SET NULL,
      slug       TEXT UNIQUE NOT NULL,
      disk_path  TEXT NOT NULL,
      url        TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_hosted_sites_user ON hosted_sites(user_id);
    DO $$ BEGIN
      ALTER TABLE files ADD COLUMN deploy_url TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE files ADD COLUMN kind TEXT NOT NULL DEFAULT 'design';
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;

    CREATE TABLE IF NOT EXISTS publication_editions (
      id                 TEXT PRIMARY KEY,
      file_id            TEXT NOT NULL REFERENCES files(id) ON DELETE CASCADE,
      owner_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      share_id           TEXT REFERENCES shares(id) ON DELETE SET NULL,
      publication_slug   TEXT NOT NULL,
      edition_slug       TEXT NOT NULL,
      status             TEXT NOT NULL DEFAULT 'published',
      title              TEXT NOT NULL,
      archive_key        TEXT,
      access_tier        TEXT NOT NULL DEFAULT 'public',
      access_code_hash   TEXT,
      stripe_price_cents INTEGER NOT NULL DEFAULT 0,
      view_count         INTEGER NOT NULL DEFAULT 0,
      published_at       TEXT NOT NULL,
      reader_url         TEXT,
      hosted_url         TEXT,
      feed_url           TEXT,
      newsletter_subject TEXT,
      created_at         TEXT NOT NULL,
      updated_at         TEXT NOT NULL,
      UNIQUE(publication_slug, edition_slug)
    );
    CREATE INDEX IF NOT EXISTS idx_meg_editions_file ON publication_editions(file_id);
    CREATE INDEX IF NOT EXISTS idx_meg_editions_owner ON publication_editions(owner_id);
    CREATE INDEX IF NOT EXISTS idx_meg_editions_pub ON publication_editions(publication_slug);

    CREATE TABLE IF NOT EXISTS publication_subscriber_codes (
      id               TEXT PRIMARY KEY,
      owner_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      publication_slug TEXT NOT NULL,
      code_hash        TEXT NOT NULL,
      code_label       TEXT,
      revoked          INTEGER NOT NULL DEFAULT 0,
      created_at       TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_meg_sub_codes_pub ON publication_subscriber_codes(publication_slug, owner_id);

    CREATE TABLE IF NOT EXISTS publication_edition_schedules (
      id              TEXT PRIMARY KEY,
      file_id         TEXT NOT NULL REFERENCES files(id) ON DELETE CASCADE,
      owner_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      slot            TEXT NOT NULL,
      template_action TEXT NOT NULL DEFAULT 'wire-rss',
      scheduled_at    TEXT,
      last_run_at     TEXT,
      enabled         INTEGER NOT NULL DEFAULT 1,
      config          TEXT NOT NULL DEFAULT '{}',
      created_at      TEXT NOT NULL,
      updated_at      TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_meg_schedules_file ON publication_edition_schedules(file_id);

    CREATE TABLE IF NOT EXISTS file_canvas (
      file_id    TEXT PRIMARY KEY REFERENCES files(id) ON DELETE CASCADE,
      data       TEXT NOT NULL,
      revision   INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    -- Phase B: idempotent cloud-save batches (retries must not double-apply)
    CREATE TABLE IF NOT EXISTS file_save_batches (
      file_id          TEXT NOT NULL REFERENCES files(id) ON DELETE CASCADE,
      save_batch_id    TEXT NOT NULL,
      client_id        TEXT,
      base_version     INTEGER,
      result_revision  INTEGER,
      created_at       TEXT NOT NULL,
      PRIMARY KEY (file_id, save_batch_id)
    );
    CREATE INDEX IF NOT EXISTS idx_file_save_batches_created
      ON file_save_batches(created_at DESC);

    -- Phase D: background jobs (export / deploy / heavy work)
    CREATE TABLE IF NOT EXISTS jobs (
      id              TEXT PRIMARY KEY,
      type            TEXT NOT NULL,
      status          TEXT NOT NULL,
      user_id         TEXT REFERENCES users(id) ON DELETE SET NULL,
      file_id         TEXT,
      payload         TEXT NOT NULL DEFAULT '{}',
      result          TEXT,
      error           TEXT,
      attempts        INTEGER NOT NULL DEFAULT 0,
      max_attempts    INTEGER NOT NULL DEFAULT 3,
      available_at_ms BIGINT NOT NULL,
      locked_at_ms    BIGINT,
      locked_by       TEXT,
      created_at      TEXT NOT NULL,
      updated_at      TEXT NOT NULL,
      finished_at     TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_jobs_claim ON jobs(status, available_at_ms);
    CREATE INDEX IF NOT EXISTS idx_jobs_user ON jobs(user_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS publication_reader_grants (
      id                 TEXT PRIMARY KEY,
      edition_id         TEXT NOT NULL REFERENCES publication_editions(id) ON DELETE CASCADE,
      grant_token        TEXT NOT NULL,
      grant_token_hash   TEXT NOT NULL UNIQUE,
      stripe_session_id  TEXT UNIQUE,
      purchaser_email    TEXT,
      created_at         TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_meg_reader_grants_edition ON publication_reader_grants(edition_id);

    DO $$ BEGIN
      ALTER TABLE publication_editions ADD COLUMN snapshot_data TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE oauth_states ADD COLUMN return_to TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE oauth_states ADD COLUMN redirect_uri TEXT;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;

    CREATE TABLE IF NOT EXISTS readly_reading_progress (
      id               TEXT PRIMARY KEY,
      user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      edition_id       TEXT NOT NULL REFERENCES publication_editions(id) ON DELETE CASCADE,
      publication_slug TEXT NOT NULL,
      edition_slug     TEXT NOT NULL,
      progress_pct     REAL NOT NULL DEFAULT 0,
      page_index       INTEGER NOT NULL DEFAULT 0,
      payload          TEXT NOT NULL DEFAULT '{}',
      started_at       TEXT NOT NULL,
      updated_at       TEXT NOT NULL,
      completed_at     TEXT,
      UNIQUE(user_id, edition_id)
    );
    CREATE INDEX IF NOT EXISTS idx_readly_progress_user ON readly_reading_progress(user_id, updated_at DESC);

    CREATE TABLE IF NOT EXISTS readly_saves (
      id               TEXT PRIMARY KEY,
      user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      edition_id       TEXT NOT NULL REFERENCES publication_editions(id) ON DELETE CASCADE,
      publication_slug TEXT NOT NULL,
      edition_slug     TEXT NOT NULL,
      edition_title    TEXT NOT NULL DEFAULT '',
      created_at       TEXT NOT NULL,
      UNIQUE(user_id, edition_id)
    );
    CREATE INDEX IF NOT EXISTS idx_readly_saves_user ON readly_saves(user_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS readly_follows (
      id               TEXT PRIMARY KEY,
      user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      publication_slug TEXT NOT NULL,
      created_at       TEXT NOT NULL,
      UNIQUE(user_id, publication_slug)
    );
    CREATE INDEX IF NOT EXISTS idx_readly_follows_user ON readly_follows(user_id);

    CREATE TABLE IF NOT EXISTS readly_interests (
      id         TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      topic      TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, topic)
    );
    CREATE INDEX IF NOT EXISTS idx_readly_interests_user ON readly_interests(user_id);

    CREATE TABLE IF NOT EXISTS readly_read_history (
      id               TEXT PRIMARY KEY,
      user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      edition_id       TEXT NOT NULL REFERENCES publication_editions(id) ON DELETE CASCADE,
      publication_slug TEXT NOT NULL,
      edition_slug     TEXT NOT NULL,
      edition_title    TEXT NOT NULL DEFAULT '',
      read_at          TEXT NOT NULL,
      duration_sec     INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_readly_history_user ON readly_read_history(user_id, read_at DESC);

    CREATE TABLE IF NOT EXISTS readly_recent_searches (
      id         TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      query      TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, query)
    );
    CREATE INDEX IF NOT EXISTS idx_readly_searches_user ON readly_recent_searches(user_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS readly_reader_prefs (
      user_id         TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      font_scale      REAL NOT NULL DEFAULT 1,
      dark_mode       INTEGER NOT NULL DEFAULT 0,
      spacing         TEXT NOT NULL DEFAULT 'normal',
      email_digest    INTEGER NOT NULL DEFAULT 0,
      updated_at      TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS readly_publication_meta (
      publication_slug TEXT PRIMARY KEY,
      categories       TEXT NOT NULL DEFAULT '[]',
      updated_at       TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS readly_editor_picks (
      publication_slug TEXT PRIMARY KEY,
      sort_order       INTEGER NOT NULL DEFAULT 0,
      created_at       TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS readly_reader_taste (
      user_id            TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      category_scores    TEXT NOT NULL DEFAULT '{}',
      publication_scores TEXT NOT NULL DEFAULT '{}',
      signal_count       INTEGER NOT NULL DEFAULT 0,
      updated_at         TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS readly_taste_signals (
      id               TEXT PRIMARY KEY,
      user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      signal_type      TEXT NOT NULL,
      publication_slug TEXT NOT NULL DEFAULT '',
      edition_slug     TEXT NOT NULL DEFAULT '',
      weight           REAL NOT NULL DEFAULT 0,
      meta             TEXT NOT NULL DEFAULT '{}',
      created_at       TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_readly_taste_signals_user ON readly_taste_signals(user_id, created_at DESC);

    DO $$ BEGIN
      ALTER TABLE readly_reader_prefs ADD COLUMN email_digest INTEGER NOT NULL DEFAULT 0;
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;

    -- ── Library creative community (IA) ─────────────────────────────────────
    CREATE TABLE IF NOT EXISTS creations (
      id               TEXT PRIMARY KEY,
      author_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      source_type      TEXT NOT NULL,
      source_id        TEXT NOT NULL,
      snapshot_path    TEXT NOT NULL DEFAULT '',
      title            TEXT NOT NULL,
      description      TEXT NOT NULL DEFAULT '',
      cover_url        TEXT NOT NULL DEFAULT '',
      category         TEXT NOT NULL DEFAULT 'Other',
      tags             TEXT NOT NULL DEFAULT '[]',
      is_showcase      INTEGER NOT NULL DEFAULT 1,
      is_template      INTEGER NOT NULL DEFAULT 0,
      is_remixable     INTEGER NOT NULL DEFAULT 0,
      is_asset         INTEGER NOT NULL DEFAULT 0,
      is_portfolio     INTEGER NOT NULL DEFAULT 0,
      visibility       TEXT NOT NULL DEFAULT 'public',
      status           TEXT NOT NULL DEFAULT 'published',
      remixed_from_id  TEXT,
      likes_count      INTEGER NOT NULL DEFAULT 0,
      saves_count      INTEGER NOT NULL DEFAULT 0,
      comments_count   INTEGER NOT NULL DEFAULT 0,
      views_count      INTEGER NOT NULL DEFAULT 0,
      uses_count       INTEGER NOT NULL DEFAULT 0,
      remixes_count    INTEGER NOT NULL DEFAULT 0,
      created_at       TEXT NOT NULL,
      updated_at       TEXT NOT NULL,
      published_at     TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_creations_feed
      ON creations(status, visibility, published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_creations_author ON creations(author_id, published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_creations_category ON creations(category);

    CREATE TABLE IF NOT EXISTS creation_likes (
      creation_id TEXT NOT NULL REFERENCES creations(id) ON DELETE CASCADE,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at  TEXT NOT NULL,
      PRIMARY KEY (creation_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS creation_saves (
      creation_id TEXT NOT NULL REFERENCES creations(id) ON DELETE CASCADE,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at  TEXT NOT NULL,
      PRIMARY KEY (creation_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS creation_comments (
      id          TEXT PRIMARY KEY,
      creation_id TEXT NOT NULL REFERENCES creations(id) ON DELETE CASCADE,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body        TEXT NOT NULL,
      hidden      INTEGER NOT NULL DEFAULT 0,
      created_at  TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_creation_comments_creation
      ON creation_comments(creation_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS user_follows (
      follower_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      following_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at   TEXT NOT NULL,
      PRIMARY KEY (follower_id, following_id)
    );
    CREATE INDEX IF NOT EXISTS idx_user_follows_following ON user_follows(following_id);

    CREATE TABLE IF NOT EXISTS creation_uses (
      id          TEXT PRIMARY KEY,
      creation_id TEXT NOT NULL REFERENCES creations(id) ON DELETE CASCADE,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      action      TEXT NOT NULL,
      created_at  TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_creation_uses_creation ON creation_uses(creation_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS creation_views (
      creation_id TEXT NOT NULL REFERENCES creations(id) ON DELETE CASCADE,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      viewed_on   TEXT NOT NULL,
      PRIMARY KEY (creation_id, user_id, viewed_on)
    );

    CREATE TABLE IF NOT EXISTS form_submissions (
      id         TEXT PRIMARY KEY,
      file_id    TEXT NOT NULL REFERENCES files(id) ON DELETE CASCADE,
      payload    TEXT NOT NULL,
      ip         TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_form_submissions_file
      ON form_submissions(file_id, created_at DESC);
  `);

  await require('./legacyStudioMigration').migrateFileKinds(run);

  // Back-fill: users created before email_verified existed are implicitly verified.
  await run(`UPDATE users SET email_verified = 1 WHERE email_verified = 0 AND password_hash IS NULL`);
}

// ── Init ──────────────────────────────────────────────────────────────────────

/** Initialize the pool and schema. Workers disable default signal handling to own their drain lifecycle. */
async function init({ handleSignals = true } = {}) {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('[DB] DATABASE_URL is not set. Add it to your .env file.');
  }

  _pool = new Pool({
    connectionString,
    max:              parseInt(process.env.DATABASE_POOL_MAX     || '10',    10),
    idleTimeoutMillis: parseInt(process.env.DATABASE_POOL_IDLE_MS || '30000', 10),
    ssl: process.env.DATABASE_SSL === 'false'
      ? false
      : process.env.NODE_ENV === 'production'
        ? { rejectUnauthorized: false }   // Render / Railway / Supabase managed certs
        : false,
  });

  // Smoke-test the connection immediately so a misconfigured URL fails at boot.
  const client = await _pool.connect();
  client.release();

  await bootstrap();
  await exec(require('./siteReleases').SCHEMA_SQL);

  // Identity provider state is database-owned, never inferred from an avatar or browser setting.
  // Existing databases receive this column without dropping accounts or sessions.
  await exec(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub TEXT;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_sub
      ON users (google_sub) WHERE google_sub IS NOT NULL;
  `);

  // Graceful shutdown — release all pool connections cleanly.
  // Workers own their drain/heartbeat lifecycle and opt out of these defaults.
  if (handleSignals) {
    const shutdown = async () => { await close(); process.exit(0); };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  }

  console.log('[DB] Ready (PostgreSQL pool) →', connectionString.replace(/:\/\/.*@/, '://***@'));
}

/** Release the pool after the caller has drained work and persisted shutdown metadata. */
async function close() {
  if (!_pool) return;
  await _pool.end();
  _pool = null;
}

// flushNow is a no-op kept for API compatibility (nothing to flush with Postgres).
/** Flush now. */
function flushNow() {}

module.exports = { init, run, get, all, exec, transaction, flushNow, close };
