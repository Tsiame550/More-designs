/**
 * routes/adminTeams.js — Admin team browser, moderation, invites, audit, merge
 */

'use strict';

const express = require('express');
const crypto  = require('crypto');
const { v4: uuidv4 } = require('uuid');

const db = require('../lib/db');
const { requireOwnerOnly } = require('../middleware/adminPermissions');
const { sendInviteEmail } = require('../lib/mailer');
const { getUserStorageBytes, formatBytes } = require('../lib/userStorage');

const router = express.Router();

const DEFAULT_FEATURE_FLAGS = {
  deploy: true,
  comments: true,
  sharing: true,
  templates: true,
};

/** Read the current time for admin teams. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Parse feature flags. Returns an object. */
function parseFeatureFlags(raw) {
  let flags = {};
  try { flags = JSON.parse(raw || '{}'); } catch { flags = {}; }
  return { ...DEFAULT_FEATURE_FLAGS, ...flags };
}

/** Compute invite url. */
function inviteUrl(token) {
  const base = (process.env.MAGIC_LINK_BASE_URL || 'http://localhost:3001').replace(/\/$/, '');
  return `${base}/invites/${token}/accept`;
}

/** Format team row. Returns an object containing id, name, slug, owner_id, owner_email, owner_name. */
function formatTeamRow(row, extras = {}) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug || null,
    owner_id: row.owner_id,
    owner_email: row.owner_email || null,
    owner_name: row.owner_name || null,
    avatar_url: row.avatar_url || null,
    suspended: !!row.suspended,
    seat_limit: row.seat_limit != null ? Number(row.seat_limit) : null,
    storage_quota_bytes: row.storage_quota_bytes != null ? Number(row.storage_quota_bytes) : null,
    feature_flags: parseFeatureFlags(row.feature_flags),
    editors_can_invite: !!row.editors_can_invite,
    public_discovery: !!row.public_discovery,
    member_count: extras.member_count ?? row.member_count ?? null,
    file_count: extras.file_count ?? row.file_count ?? null,
    pending_invites: extras.pending_invites ?? row.pending_invites ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at || null,
  };
}

// GET /admin/teams?q=
router.get('/', /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const q = (req.query.q || '').trim().toLowerCase();
    let sql = `
      SELECT t.*, u.email AS owner_email, u.name AS owner_name,
        (SELECT COUNT(*)::int FROM team_members WHERE team_id = t.id) AS member_count,
        (SELECT COUNT(*)::int FROM team_files WHERE team_id = t.id) AS file_count,
        (SELECT COUNT(*)::int FROM team_invites
         WHERE team_id = t.id AND accepted_at IS NULL AND declined_at IS NULL
           AND (expires_at || 'Z')::timestamptz > NOW()) AS pending_invites
      FROM teams t
      LEFT JOIN users u ON u.id = t.owner_id
      WHERE 1=1`;
    const params = [];
    if (q) {
      sql += ` AND (LOWER(t.name) LIKE ? OR LOWER(COALESCE(t.slug, '')) LIKE ? OR t.id LIKE ? OR LOWER(u.email) LIKE ?)`;
      const like = `%${q}%`;
      params.push(like, like, `%${q}%`, like);
    }
    sql += ` ORDER BY t.created_at DESC LIMIT 300`;
    const rows = await db.all(sql, params);
    res.json({ teams: rows.map(/** Format team row. */ r => formatTeamRow(r)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /admin/teams/cross-team-files
router.get('/cross-team-files', /** Handle GET /cross-team-files requests. Accesses database state and writes the HTTP response. */ async (_req, res) => {
  try {
    const rows = await db.all(`
      SELECT f.id AS file_id, f.name AS file_name, f.owner_id,
             u.email AS owner_email,
             COUNT(DISTINCT tf.team_id)::int AS team_count,
             STRING_AGG(DISTINCT t.name, ', ' ORDER BY t.name) AS team_names
      FROM team_files tf
      JOIN files f ON f.id = tf.file_id
      JOIN teams t ON t.id = tf.team_id
      LEFT JOIN users u ON u.id = f.owner_id
      GROUP BY f.id, f.name, f.owner_id, u.email
      HAVING COUNT(DISTINCT tf.team_id) > 1
      ORDER BY team_count DESC, f.name ASC
      LIMIT 200
    `);
    res.json({ files: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /admin/teams/merge
router.post('/merge', requireOwnerOnly, /** Handle POST /merge requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { keep_id, merge_id } = req.body || {};
  if (!keep_id || !merge_id || keep_id === merge_id) {
    return res.status(400).json({ error: 'keep_id and merge_id required and must differ' });
  }

  try {
    const keep  = await db.get(`SELECT * FROM teams WHERE id = ?`, [keep_id]);
    const merge = await db.get(`SELECT * FROM teams WHERE id = ?`, [merge_id]);
    if (!keep || !merge) return res.status(404).json({ error: 'Team not found' });

    await db.transaction(/** Complete db.transaction; run tx.all and tx.run. */ async (tx) => {
      const memberships = await tx.all(`SELECT * FROM team_members WHERE team_id = ?`, [merge_id]);
      for (const m of memberships) {
        const dup = await tx.get(
          `SELECT id FROM team_members WHERE team_id = ? AND user_id = ?`,
          [keep_id, m.user_id]
        );
        if (dup) await tx.run(`DELETE FROM team_members WHERE id = ?`, [m.id]);
        else await tx.run(`UPDATE team_members SET team_id = ? WHERE id = ?`, [keep_id, m.id]);
      }

      const links = await tx.all(`SELECT * FROM team_files WHERE team_id = ?`, [merge_id]);
      for (const link of links) {
        const dup = await tx.get(
          `SELECT id FROM team_files WHERE team_id = ? AND file_id = ?`,
          [keep_id, link.file_id]
        );
        if (dup) await tx.run(`DELETE FROM team_files WHERE id = ?`, [link.id]);
        else await tx.run(`UPDATE team_files SET team_id = ? WHERE id = ?`, [keep_id, link.id]);
      }

      await tx.run(`UPDATE team_invites SET team_id = ? WHERE team_id = ?`, [keep_id, merge_id]);
      await tx.run(`DELETE FROM teams WHERE id = ?`, [merge_id]);
    });

    res.json({ ok: true, kept: keep_id, merged: merge_id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /admin/teams/:id
router.get('/:id', /** Handle GET /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (['cross-team-files', 'merge'].includes(req.params.id)) {
    return res.status(404).json({ error: 'Not found' });
  }
  try {
    const team = await db.get(`
      SELECT t.*, u.email AS owner_email, u.name AS owner_name
      FROM teams t
      LEFT JOIN users u ON u.id = t.owner_id
      WHERE t.id = ?`, [req.params.id]);
    if (!team) return res.status(404).json({ error: 'Team not found' });

    const [members, files, invites] = await Promise.all([
      db.all(`
        SELECT tm.user_id, tm.role, tm.joined_at, u.name, u.email, u.avatar_url
        FROM team_members tm JOIN users u ON u.id = tm.user_id
        WHERE tm.team_id = ? ORDER BY tm.joined_at ASC`, [team.id]),
      db.all(`
        SELECT f.id, f.name, f.owner_id, u.email AS owner_email, tf.added_at
        FROM team_files tf
        JOIN files f ON f.id = tf.file_id
        LEFT JOIN users u ON u.id = f.owner_id
        WHERE tf.team_id = ? ORDER BY tf.added_at DESC`, [team.id]),
      db.all(`
        SELECT ti.*, u.name AS inviter_name, u.email AS inviter_email
        FROM team_invites ti
        LEFT JOIN users u ON u.id = ti.invited_by
        WHERE ti.team_id = ?
        ORDER BY ti.created_at DESC LIMIT 100`, [team.id]),
    ]);

    let storageUsed = 0;
    for (const f of files) {
      try {
        const ownerBytes = await getUserStorageBytes(f.owner_id);
        storageUsed += 0; // team storage is sum of linked files only - compute per file
      } catch (_) {}
    }
    // Approximate team storage as sum of file owners' linked file sizes - simplified: count files only
    const storage = {
      file_count: files.length,
      quota_bytes: team.storage_quota_bytes != null ? Number(team.storage_quota_bytes) : null,
      label: team.storage_quota_bytes ? formatBytes(team.storage_quota_bytes) : 'Unlimited',
    };

    res.json({
      team: formatTeamRow(team, {
        member_count: members.length,
        file_count: files.length,
        pending_invites: invites.filter(/** Exclude i.accepted at and exclude i.declined at. */ i => !i.accepted_at && !i.declined_at).length,
      }),
      members,
      files,
      invites: invites.map(/** Build a result with url, status. */ i => ({
        ...i,
        url: inviteUrl(i.token),
        status: i.accepted_at ? 'accepted' : i.declined_at ? 'declined'
          : ((i.expires_at && i.expires_at.replace(' ', 'T') + 'Z') < new Date().toISOString() ? 'expired' : 'pending'),
      })),
      storage,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /admin/teams/:id
router.patch('/:id', /** Handle PATCH /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const team = await db.get(`SELECT id FROM teams WHERE id = ?`, [req.params.id]);
    if (!team) return res.status(404).json({ error: 'Team not found' });

    const { suspended, seat_limit, storage_quota_bytes, feature_flags, name } = req.body || {};
    const updates = [];
    const params = [];

    if (name !== undefined) {
      updates.push('name = ?');
      params.push(String(name).trim());
    }
    if (suspended !== undefined) {
      updates.push('suspended = ?');
      params.push(suspended ? 1 : 0);
    }
    if (seat_limit !== undefined) {
      const v = seat_limit === null || seat_limit === '' ? null : Math.max(1, parseInt(seat_limit, 10));
      updates.push('seat_limit = ?');
      params.push(v);
    }
    if (storage_quota_bytes !== undefined) {
      const v = storage_quota_bytes === null || storage_quota_bytes === ''
        ? null
        : Math.max(0, parseInt(storage_quota_bytes, 10));
      updates.push('storage_quota_bytes = ?');
      params.push(v);
    }
    if (feature_flags !== undefined) {
      updates.push('feature_flags = ?');
      params.push(JSON.stringify({ ...DEFAULT_FEATURE_FLAGS, ...feature_flags }));
    }

    if (!updates.length) return res.status(400).json({ error: 'No fields to update' });

    updates.push('updated_at = ?');
    params.push(now(), req.params.id);
    await db.run(`UPDATE teams SET ${updates.join(', ')} WHERE id = ?`, params);

    const updated = await db.get(`SELECT * FROM teams WHERE id = ?`, [req.params.id]);
    res.json({ team: formatTeamRow(updated) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /admin/teams/:id/members/:userId
router.delete('/:id/members/:userId', /** Handle DELETE /:id/members/:userId requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const team = await db.get(`SELECT * FROM teams WHERE id = ?`, [req.params.id]);
    if (!team) return res.status(404).json({ error: 'Team not found' });
    if (req.params.userId === team.owner_id) {
      return res.status(400).json({ error: 'Cannot remove team owner — transfer ownership first' });
    }

    const member = await db.get(
      `SELECT id FROM team_members WHERE team_id = ? AND user_id = ?`,
      [req.params.id, req.params.userId]
    );
    if (!member) return res.status(404).json({ error: 'Member not found' });

    await db.run(`DELETE FROM team_members WHERE team_id = ? AND user_id = ?`, [req.params.id, req.params.userId]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /admin/teams/:id/transfer-ownership
router.post('/:id/transfer-ownership', /** Handle POST /:id/transfer-ownership requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { new_owner_id } = req.body || {};
  if (!new_owner_id) return res.status(400).json({ error: 'new_owner_id required' });

  try {
    const team = await db.get(`SELECT * FROM teams WHERE id = ?`, [req.params.id]);
    if (!team) return res.status(404).json({ error: 'Team not found' });

    const member = await db.get(
      `SELECT * FROM team_members WHERE team_id = ? AND user_id = ?`,
      [team.id, new_owner_id]
    );
    if (!member) return res.status(400).json({ error: 'New owner must be an existing team member' });

    await db.transaction(/** Complete db.transaction; run tx.run and now. */ async (tx) => {
      await tx.run(`UPDATE teams SET owner_id = ?, updated_at = ? WHERE id = ?`, [new_owner_id, now(), team.id]);
      await tx.run(`UPDATE team_members SET role = 'admin' WHERE team_id = ? AND user_id = ?`, [team.id, team.owner_id]);
      await tx.run(`UPDATE team_members SET role = 'owner' WHERE team_id = ? AND user_id = ?`, [team.id, new_owner_id]);
    });

    res.json({ ok: true, owner_id: new_owner_id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /admin/teams/:id/invites
router.get('/:id/invites', /** Handle GET /:id/invites requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const team = await db.get(`SELECT id FROM teams WHERE id = ?`, [req.params.id]);
    if (!team) return res.status(404).json({ error: 'Team not found' });

    const invites = await db.all(`
      SELECT ti.*, u.name AS inviter_name
      FROM team_invites ti
      LEFT JOIN users u ON u.id = ti.invited_by
      WHERE ti.team_id = ?
      ORDER BY ti.created_at DESC`, [req.params.id]);

    res.json({
      invites: invites.map(/** Build a result with id, email, role, token, created_at, expires_at. */ i => ({
        id: i.id,
        email: i.email,
        role: i.role,
        token: i.token,
        created_at: i.created_at,
        expires_at: i.expires_at,
        accepted_at: i.accepted_at,
        declined_at: i.declined_at,
        inviter_name: i.inviter_name,
        url: inviteUrl(i.token),
        pending: !i.accepted_at && !i.declined_at,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /admin/teams/:id/invites/:inviteId
router.delete('/:id/invites/:inviteId', /** Handle DELETE /:id/invites/:inviteId requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const invite = await db.get(
      `SELECT id FROM team_invites WHERE id = ? AND team_id = ?`,
      [req.params.inviteId, req.params.id]
    );
    if (!invite) return res.status(404).json({ error: 'Invite not found' });
    await db.run(`DELETE FROM team_invites WHERE id = ?`, [invite.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /admin/teams/:id/invites/:inviteId/resend
router.post('/:id/invites/:inviteId/resend', /** Handle POST /:id/invites/:inviteId/resend requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const invite = await db.get(`
      SELECT ti.*, t.name AS team_name
      FROM team_invites ti JOIN teams t ON t.id = ti.team_id
      WHERE ti.id = ? AND ti.team_id = ?`,
      [req.params.inviteId, req.params.id]
    );
    if (!invite) return res.status(404).json({ error: 'Invite not found' });
    if (invite.accepted_at || invite.declined_at) {
      return res.status(400).json({ error: 'Invite is no longer pending' });
    }
    if (!invite.email) {
      return res.json({ ok: true, url: inviteUrl(invite.token), message: 'Link invite — copy URL manually' });
    }

    const inviter = await db.get(`SELECT name, email FROM users WHERE id = ?`, [invite.invited_by]);
    await sendInviteEmail(
      invite.email,
      inviter?.name || inviter?.email || 'more Admin',
      invite.team_name,
      inviteUrl(invite.token)
    );
    res.json({ ok: true, message: 'Invite resent' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
