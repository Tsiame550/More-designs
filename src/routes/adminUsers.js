/**
 * routes/adminUsers.js — Admin user management (search, plan, suspend, GDPR, etc.)
 */

const express = require('express');
const crypto  = require('crypto');
const { v4: uuidv4 } = require('uuid');

const db               = require('../lib/db');
const { sign }         = require('../lib/jwt');
const { sendMagicLink } = require('../lib/mailer');
const { deleteCanvas } = require('../lib/canvas');
const { requireOwnerOnly } = require('../middleware/adminPermissions');
const { getUserQuota, formatBytes } = require('../lib/userStorage');

const router = express.Router();

/** Parse tags. Returns an array. */
function parseTags(raw) {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

/** Serialize tags. Returns serialized JSON. */
function serializeTags(tags) {
  return JSON.stringify(
    [...new Set((tags || []).map(/** Convert to lower case. */ t => String(t).trim().toLowerCase()).filter(Boolean))]
  );
}

/** Read the current time for admin users. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Hash token. Returns the result of crypto.createHash.update.digest. */
function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

/** Compute login method. */
function loginMethod(user) {
  if (user.password_hash) return 'password';
  if (user.avatar_url) return 'google';
  return 'magic';
}

/** Format user row. Returns an object containing id, email, name, avatar_url, role, plan. */
function formatUserRow(row, storage = null) {
  return {
    id:             row.id,
    email:          row.email,
    name:           row.name || null,
    avatar_url:     row.avatar_url || null,
    role:           row.role || 'member',
    plan:           row.plan || 'free',
    email_verified: !!row.email_verified,
    suspended:      !!row.suspended,
    archived:       !!row.archived,
    signup_country: row.signup_country || null,
    tags:           parseTags(row.tags),
    storage_quota_bytes: row.storage_quota_bytes != null ? Number(row.storage_quota_bytes) : null,
    storage_used_bytes:  storage?.used_bytes ?? null,
    storage_label:       storage ? formatBytes(storage.used_bytes) : null,
    last_active_at: row.last_active_at || null,
    created_at:     row.created_at,
    updated_at:     row.updated_at,
    login_method:   loginMethod(row),
  };
}

/** Create session. Returns token. Accesses database state. */
async function createSession(userId, sessionKind = 'user') {
  const { token, jti, expiresAt } = sign(userId);
  await db.run(
    `INSERT INTO sessions (id, user_id, jwt_jti, expires_at, created_at, session_kind) VALUES (?, ?, ?, ?, ?, ?)`,
    [uuidv4(), userId, jti, expiresAt, now(), sessionKind]
  );
  return token;
}

// GET /admin/users?q=&plan=
router.get('/', /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const q    = (req.query.q || '').trim().toLowerCase();
    const plan = (req.query.plan || '').trim().toLowerCase();

    let sql = `SELECT id, email, name, avatar_url, role, plan, email_verified, suspended, archived,
                      signup_country, password_hash, tags, storage_quota_bytes, last_active_at,
                      created_at, updated_at
               FROM users WHERE COALESCE(archived, 0) = 0`;
    const params = [];

    if (plan && plan !== 'all') {
      sql += ` AND LOWER(COALESCE(plan, 'free')) = ?`;
      params.push(plan);
    }
    if (q) {
      sql += ` AND (LOWER(email) LIKE ? OR LOWER(COALESCE(name, '')) LIKE ? OR id LIKE ? OR tags ILIKE ?)`;
      const like = `%${q}%`;
      params.push(like, like, `%${q}%`, `%${q}%`);
    }
    sql += ` ORDER BY created_at DESC LIMIT 500`;

    const rows = await db.all(sql, params);
    res.json({ users: rows.map(/** Format user row. */ r => formatUserRow(r)) });
  } catch (err) {
    console.error('[admin/users] list', err.message);
    res.status(500).json({ error: 'Failed to load users' });
  }
});

// POST /admin/users/bulk — suspend, verify, set plan
router.post('/bulk', /** Handle POST /bulk requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { user_ids, action, plan, email_verified, suspended } = req.body || {};
  if (!Array.isArray(user_ids) || !user_ids.length) {
    return res.status(400).json({ error: 'user_ids array required' });
  }
  if (user_ids.length > 200) {
    return res.status(400).json({ error: 'Maximum 200 users per bulk action' });
  }

  const ids = [...new Set(user_ids.map(String))];
  let updates = [];
  const params = [];

  try {
    if (action === 'suspend') {
      updates = ['suspended = 1', 'updated_at = ?'];
      params.push(now());
      for (const id of ids) {
        await db.run(`DELETE FROM sessions WHERE user_id = ?`, [id]);
      }
    } else if (action === 'unsuspend') {
      updates = ['suspended = 0', 'updated_at = ?'];
      params.push(now());
    } else if (action === 'verify') {
      updates = ['email_verified = 1', 'updated_at = ?'];
      params.push(now());
    } else if (action === 'set_plan') {
      const p = String(plan || '').toLowerCase();
      if (!['free', 'pro', 'team'].includes(p)) {
        return res.status(400).json({ error: 'plan must be free, pro, or team' });
      }
      updates = ['plan = ?', 'updated_at = ?'];
      params.push(p, now());
    } else if (suspended !== undefined || email_verified !== undefined || plan !== undefined) {
      if (plan !== undefined) {
        const p = String(plan).toLowerCase();
        if (!['free', 'pro', 'team'].includes(p)) {
          return res.status(400).json({ error: 'invalid plan' });
        }
        updates.push('plan = ?');
        params.push(p);
      }
      if (email_verified !== undefined) {
        updates.push('email_verified = ?');
        params.push(email_verified ? 1 : 0);
      }
      if (suspended !== undefined) {
        updates.push('suspended = ?');
        params.push(suspended ? 1 : 0);
        if (suspended) {
          for (const id of ids) await db.run(`DELETE FROM sessions WHERE user_id = ?`, [id]);
        }
      }
      updates.push('updated_at = ?');
      params.push(now());
    } else {
      return res.status(400).json({ error: 'action required: suspend, unsuspend, verify, set_plan' });
    }

    const placeholders = ids.map(/** Build the formatted text. */ () => '?').join(',');
    await db.run(
      `UPDATE users SET ${updates.join(', ')} WHERE id IN (${placeholders})`,
      [...params, ...ids]
    );
    res.json({ ok: true, updated: ids.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /admin/users/inactive?days=90
router.get('/inactive', /** Handle GET /inactive requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const days = Math.max(1, parseInt(req.query.days || '90', 10));
  const cutoff = new Date(Date.now() - days * 86400000)
    .toISOString().replace('T', ' ').replace('Z', '');

  try {
    const rows = await db.all(`
      SELECT u.id, u.email, u.name, u.plan, u.suspended, u.archived, u.created_at,
        (SELECT MAX(ts) FROM (
          SELECT created_at AS ts FROM sessions WHERE user_id = u.id
          UNION ALL SELECT updated_at FROM files WHERE owner_id = u.id
          UNION ALL SELECT created_at FROM deploy_history WHERE user_id = u.id
          UNION ALL SELECT created_at FROM comments WHERE author_id = u.id
        ) activity) AS last_active_at
      FROM users u
      WHERE COALESCE(u.archived, 0) = 0
      ORDER BY last_active_at ASC NULLS FIRST, u.created_at ASC
      LIMIT 500
    `);

    const inactive = rows.filter(/** Complete rows.filter. */ r => {
      const last = r.last_active_at || r.created_at;
      return last && last < cutoff;
    });

    res.json({ days, cutoff, users: inactive, count: inactive.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /admin/users/inactive/cleanup — archive or delete
router.post('/inactive/cleanup', requireOwnerOnly, /** Handle POST /inactive/cleanup requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { user_ids, action } = req.body || {};
  if (!Array.isArray(user_ids) || !user_ids.length) {
    return res.status(400).json({ error: 'user_ids required' });
  }
  if (!['archive', 'delete'].includes(action)) {
    return res.status(400).json({ error: 'action must be archive or delete' });
  }

  try {
    if (action === 'archive') {
      for (const id of user_ids) {
        await db.run(
          `UPDATE users SET archived = 1, suspended = 1, updated_at = ? WHERE id = ?`,
          [now(), id]
        );
        await db.run(`DELETE FROM sessions WHERE user_id = ?`, [id]);
      }
      return res.json({ ok: true, archived: user_ids.length });
    }

    for (const id of user_ids) {
      const files = await db.all(`SELECT id FROM files WHERE owner_id = ?`, [id]);
      for (const f of files) {
        try { deleteCanvas(f.id); } catch (_) {}
      }
      await db.run(`DELETE FROM users WHERE id = ?`, [id]);
    }
    res.json({ ok: true, deleted: user_ids.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /admin/users/export
router.get('/export', /** Handle GET /export requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const rows = await db.all(
      `SELECT id, email, name, role, plan, email_verified, suspended, signup_country,
              password_hash, avatar_url, created_at
       FROM users ORDER BY created_at DESC`
    );
    const header = 'id,email,name,role,plan,email_verified,suspended,login_method,signup_country,created_at';
    const esc = /** Compute esc. */ v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = rows.map(/** Compute join. */ u => {
      const f = formatUserRow(u);
      return [f.id, f.email, f.name, f.role, f.plan, f.email_verified ? 1 : 0,
        f.suspended ? 1 : 0, f.login_method, f.signup_country, f.created_at].map(esc).join(',');
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="more-users.csv"');
    res.send([header, ...lines].join('\n'));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /admin/users/merge  { keep_id, merge_id }
router.post('/merge', requireOwnerOnly, /** Handle POST /merge requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { keep_id, merge_id } = req.body || {};
  if (!keep_id || !merge_id || keep_id === merge_id) {
    return res.status(400).json({ error: 'keep_id and merge_id required and must differ' });
  }

  try {
    const keep  = await db.get(`SELECT * FROM users WHERE id = ?`, [keep_id]);
    const merge = await db.get(`SELECT * FROM users WHERE id = ?`, [merge_id]);
    if (!keep || !merge) return res.status(404).json({ error: 'User not found' });

    await db.transaction(/** Complete db.transaction; run tx.run and tx.all. */ async (tx) => {
      await tx.run(`UPDATE files SET owner_id = ? WHERE owner_id = ?`, [keep_id, merge_id]);

      const memberships = await tx.all(`SELECT * FROM team_members WHERE user_id = ?`, [merge_id]);
      for (const m of memberships) {
        const dup = await tx.get(
          `SELECT id FROM team_members WHERE team_id = ? AND user_id = ?`,
          [m.team_id, keep_id]
        );
        if (dup) await tx.run(`DELETE FROM team_members WHERE id = ?`, [m.id]);
        else await tx.run(`UPDATE team_members SET user_id = ? WHERE id = ?`, [keep_id, m.id]);
      }

      await tx.run(`UPDATE upgrade_interest SET user_id = ? WHERE user_id = ?`, [keep_id, merge_id]);
      await tx.run(`UPDATE analytics_events SET user_id = ? WHERE user_id = ?`, [keep_id, merge_id]);
      await tx.run(`DELETE FROM sessions WHERE user_id = ?`, [merge_id]);
      await tx.run(`DELETE FROM users WHERE id = ?`, [merge_id]);
    });

    res.json({ ok: true, kept: keep_id, merged: merge_id });
  } catch (err) {
    console.error('[admin/users] merge', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /admin/users/:id/activity
router.get('/:id/activity', /** Handle GET /:id/activity requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const user = await db.get(`SELECT id FROM users WHERE id = ?`, [req.params.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const [logins, fileEvents, deploys, comments] = await Promise.all([
      db.all(
        `SELECT 'login' AS type, created_at AS at, 'Signed in' AS label, NULL AS meta
         FROM sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`,
        [user.id]
      ),
      db.all(
        `SELECT 'file' AS type, created_at AS at, name AS label, id AS meta
         FROM files WHERE owner_id = ? ORDER BY created_at DESC LIMIT 30`,
        [user.id]
      ),
      db.all(
        `SELECT 'deploy' AS type, created_at AS at,
                COALESCE(provider, 'deploy') || ' — ' || COALESCE(status, '') AS label,
                id AS meta
         FROM deploy_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`,
        [user.id]
      ),
      db.all(
        `SELECT 'comment' AS type, created_at AS at,
                LEFT(COALESCE(content, ''), 80) AS label, file_id AS meta
         FROM comments WHERE author_id = ? ORDER BY created_at DESC LIMIT 30`,
        [user.id]
      ),
    ]);

    const events = [...logins, ...fileEvents, ...deploys, ...comments]
      .filter(/** Select e.at. */ e => e.at)
      .sort(/** Choose the value for the matching condition. */ (a, b) => (a.at < b.at ? 1 : -1))
      .slice(0, 50);

    res.json({ events });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /admin/users/:id
router.get('/:id', /** Handle GET /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (['export', 'inactive', 'bulk'].includes(req.params.id)) {
    return res.status(404).json({ error: 'Not found' });
  }
  try {
    const user = await db.get(`SELECT * FROM users WHERE id = ?`, [req.params.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const storage = await getUserQuota(user.id);

    const [files, teams, lastSession, deployCount, fileCount, teamCount] = await Promise.all([
      db.all(`SELECT id, name, created_at, updated_at, last_opened FROM files WHERE owner_id = ? ORDER BY updated_at DESC LIMIT 10`, [user.id]),
      db.all(
        `SELECT t.id, t.name, tm.role, tm.joined_at
         FROM team_members tm JOIN teams t ON t.id = tm.team_id
         WHERE tm.user_id = ? ORDER BY tm.joined_at DESC`,
        [user.id]
      ),
      db.get(`SELECT MAX(created_at) AS last_login FROM sessions WHERE user_id = ?`, [user.id]),
      db.get(`SELECT COUNT(*)::int AS n FROM deploy_history WHERE user_id = ?`, [user.id]),
      db.get(`SELECT COUNT(*)::int AS n FROM files WHERE owner_id = ?`, [user.id]),
      db.get(`SELECT COUNT(*)::int AS n FROM team_members WHERE user_id = ?`, [user.id]),
    ]);

    res.json({
      user: formatUserRow(user, storage),
      storage,
      stats: {
        files: Number(fileCount?.n || 0),
        teams: Number(teamCount?.n || 0),
        deploys: Number(deployCount?.n || 0),
        last_login: lastSession?.last_login || null,
        storage_used_bytes: storage.used_bytes,
        storage_quota_bytes: storage.quota_bytes,
        storage_percent: storage.percent,
      },
      files: files || [],
      teams: teams || [],
    });
  } catch (err) {
    console.error('[admin/users] detail', err.message);
    res.status(500).json({ error: 'Failed to load user' });
  }
});

// PATCH /admin/users/:id
router.patch('/:id', /** Handle PATCH /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const user = await db.get(`SELECT id FROM users WHERE id = ?`, [req.params.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { plan, role, email_verified, suspended, tags, storage_quota_bytes } = req.body || {};
    const updates = [];
    const params  = [];

    if (tags !== undefined) {
      const tagList = Array.isArray(tags) ? tags : String(tags).split(',');
      updates.push('tags = ?');
      params.push(serializeTags(tagList));
    }
    if (storage_quota_bytes !== undefined) {
      const q = storage_quota_bytes === null || storage_quota_bytes === ''
        ? null
        : Math.max(0, parseInt(storage_quota_bytes, 10));
      updates.push('storage_quota_bytes = ?');
      params.push(q);
    }

    if (plan !== undefined) {
      const p = String(plan).toLowerCase();
      if (!['free', 'pro', 'team'].includes(p)) {
        return res.status(400).json({ error: 'plan must be free, pro, or team' });
      }
      updates.push('plan = ?');
      params.push(p);
    }
    if (role !== undefined) {
      const r = String(role).toLowerCase();
      if (!['member', 'owner', 'admin'].includes(r)) {
        return res.status(400).json({ error: 'role must be member, owner, or admin' });
      }
      if (r === 'owner' && req.user.role !== 'owner') {
        return res.status(403).json({ error: 'Only owners can assign the owner role' });
      }
      updates.push('role = ?');
      params.push(r);
    }
    if (email_verified !== undefined) {
      updates.push('email_verified = ?');
      params.push(email_verified ? 1 : 0);
    }
    if (suspended !== undefined) {
      updates.push('suspended = ?');
      params.push(suspended ? 1 : 0);
      if (suspended) {
        await db.run(`DELETE FROM sessions WHERE user_id = ?`, [req.params.id]);
      }
    }

    if (!updates.length) return res.status(400).json({ error: 'No fields to update' });

    updates.push('updated_at = ?');
    params.push(now(), req.params.id);
    await db.run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);

    const updated = await db.get(`SELECT * FROM users WHERE id = ?`, [req.params.id]);
    const storage = await getUserQuota(req.params.id);
    res.json({ user: formatUserRow(updated, storage) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/revoke-sessions', /** Handle POST /:id/revoke-sessions requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    await db.run(`DELETE FROM sessions WHERE user_id = ?`, [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/send-reset-link', /** Handle POST /:id/send-reset-link requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const user = await db.get(`SELECT * FROM users WHERE id = ?`, [req.params.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const raw     = crypto.randomBytes(32).toString('hex');
    const hash    = hashToken(raw);
    const tokenId = uuidv4();
    const expires = new Date(Date.now() + 15 * 60 * 1000).toISOString().replace('T', ' ').replace('Z', '');

    await db.run(`DELETE FROM magic_tokens WHERE user_id = ? AND used = 0`, [user.id]);
    await db.run(
      `INSERT INTO magic_tokens (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)`,
      [tokenId, user.id, hash, expires, now()]
    );

    const base = (process.env.MAGIC_LINK_BASE_URL || 'http://localhost:3001').replace(/\/$/, '');
    const link = user.password_hash
      ? `${base}/reset-password.html?token=${raw}&id=${tokenId}`
      : `${base}/auth/magic/verify?token=${raw}&id=${tokenId}`;

    try {
      await sendMagicLink(user.email, link);
    } catch (e) {
      console.log('[admin] Reset link for', user.email, ':', link);
    }

    res.json({ ok: true, message: 'Link sent (or printed to server log in dev)' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/impersonate', requireOwnerOnly, /** Handle POST /:id/impersonate requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const user = await db.get(`SELECT * FROM users WHERE id = ?`, [req.params.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.suspended) return res.status(403).json({ error: 'Cannot impersonate suspended user' });

    const token = await createSession(user.id, 'impersonate');
    const base  = (process.env.MAGIC_LINK_BASE_URL || 'http://localhost:3001').replace(/\/$/, '');
    res.json({
      ok: true,
      token,
      user: formatUserRow(user),
      app_url: `${base}/app.html?impersonate=1`,
      note: 'Support impersonation session — use responsibly.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/gdpr-export', /** Handle GET /:id/gdpr-export requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const user = await db.get(`SELECT * FROM users WHERE id = ?`, [req.params.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const [files, teams, sessions, comments, deploys, assets] = await Promise.all([
      db.all(`SELECT id, name, created_at, updated_at, last_opened FROM files WHERE owner_id = ?`, [user.id]),
      db.all(
        `SELECT t.name, tm.role, tm.joined_at FROM team_members tm JOIN teams t ON t.id = tm.team_id WHERE tm.user_id = ?`,
        [user.id]
      ),
      db.all(`SELECT id, created_at, expires_at FROM sessions WHERE user_id = ?`, [user.id]),
      db.all(`SELECT id, file_id, content, created_at FROM comments WHERE author_id = ?`, [user.id]),
      db.all(`SELECT id, provider, status, created_at FROM deploy_history WHERE user_id = ?`, [user.id]),
      db.all(`SELECT id, name, filename, mime_type, size, created_at FROM assets WHERE owner_id = ?`, [user.id]),
    ]);

    const pkg = {
      exported_at: now(),
      user: {
        id: user.id, email: user.email, name: user.name,
        plan: user.plan, role: user.role, created_at: user.created_at,
      },
      files: files || [],
      teams: teams || [],
      sessions: sessions || [],
      comments: comments || [],
      deploys: deploys || [],
      assets: assets || [],
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="more-gdpr-${user.id}.json"`);
    res.send(JSON.stringify(pkg, null, 2));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id/gdpr', requireOwnerOnly, /** Handle DELETE /:id/gdpr requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const user = await db.get(`SELECT id, email FROM users WHERE id = ?`, [req.params.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const files = await db.all(`SELECT id FROM files WHERE owner_id = ?`, [user.id]);
    for (const f of files) {
      try { deleteCanvas(f.id); } catch (_) {}
    }

    await db.run(`DELETE FROM users WHERE id = ?`, [user.id]);
    res.json({ ok: true, deleted: user.id });
  } catch (err) {
    console.error('[admin/users] gdpr delete', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
