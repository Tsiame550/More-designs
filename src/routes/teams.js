/**
 * routes/teams.js — more Backend
 *
 * POST   /teams                        — create a team
 * GET    /teams                        — list teams you belong to
 * GET    /teams/:id                    — get team details + members
 * GET    /teams/:id/members              — list members only
 * PATCH  /teams/:id                    — update team name/avatar/slug/settings
 * DELETE /teams/:id                    — delete team (owner only)
 *
 * POST   /teams/:id/invites            — invite a member by email
 * GET    /teams/:id/invites            — list pending invites
 * DELETE /teams/:id/invites/:inviteId  — cancel an invite
 * POST   /invites/:token/accept        — accept an invite
 * POST   /invites/:token/decline       — decline an invite
 *
 * PATCH  /teams/:id/members/:userId    — change member role
 * DELETE /teams/:id/members/:userId    — remove member
 *
 * POST   /teams/:id/files              — add a file to a team
 * GET    /teams/:id/files              — list team files
 * DELETE /teams/:id/files/:fileId      — remove file from team
 */

const express = require('express');
const crypto  = require('crypto');
const { v4: uuidv4 } = require('uuid');

const db              = require('../lib/db');
const { requireAuth } = require('../middleware/auth');
const { getBillingSummary, normalizePlan } = require('../lib/planLimits');
const { sendMagicLink, sendInviteEmail } = require('../lib/mailer');

const router = express.Router();
router.use(requireAuth);

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Read the current time for teams. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Read team member. Returns the result of db.get. Accesses database state. */
async function getTeamMember(teamId, userId) {
  return await db.get(`SELECT * FROM team_members WHERE team_id = ? AND user_id = ?`, [teamId, userId]);
}

/** Check whether owner or admin. */
async function isOwnerOrAdmin(teamId, userId) {
  const m = await getTeamMember(teamId, userId);
  return m && ['owner', 'admin'].includes(m.role);
}

/** Compute team at seat limit. Accesses database state. */
async function teamAtSeatLimit(team) {
  if (team.seat_limit == null) return false;
  const row = await db.get(
    `SELECT COUNT(*)::int AS n FROM team_members WHERE team_id = ?`,
    [team.id]
  );
  return row.n >= Number(team.seat_limit);
}

/** Format team. Returns an object containing id, name, slug, avatar_url, editors_can_invite, public_discovery. */
function formatTeam(team, members = []) {
  return {
    id:                  team.id,
    name:                team.name,
    slug:                team.slug || null,
    avatar_url:          team.avatar_url || null,
    editors_can_invite:  !!team.editors_can_invite,
    public_discovery:    !!team.public_discovery,
    default_brand_kit_id: team.default_brand_kit_id || null,
    created_at:          team.created_at,
    members:             members.map(/** Build a result with user_id, role, joined_at, name, email, avatar_url. */ m => ({
      user_id:    m.user_id,
      role:       m.role,
      joined_at:  m.joined_at,
      name:       m.name,
      email:      m.email,
      avatar_url: m.avatar_url,
    })),
  };
}

/** Read team with members. Returns the result of formatTeam. Accesses database state. */
async function getTeamWithMembers(teamId) {
  const team = await db.get(`SELECT * FROM teams WHERE id = ?`, [teamId]);
  if (!team) return null;
  const members = await db.all(`
    SELECT tm.*, u.name, u.email, u.avatar_url
    FROM team_members tm
    JOIN users u ON u.id = tm.user_id
    WHERE tm.team_id = ?
    ORDER BY tm.joined_at ASC
  `, [teamId]);
  return formatTeam(team, members);
}

/** Compute invite url. */
function inviteUrl(token) {
  const base = (process.env.MAGIC_LINK_BASE_URL || 'http://localhost:3001').replace(/\/$/, '');
  return `${base}/invite.html?token=${encodeURIComponent(token)}`;
}

// sendInviteEmail is now imported from ../lib/mailer

// ── POST /teams ───────────────────────────────────────────────────────────────

router.post('/', /** Handle POST / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { name } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'name is required' });

  const id = uuidv4();
  const ts = now();

  // FIX #6: Wrap both inserts atomically — if the second fails the team is not
  // left in the DB without an owner member.
  await db.transaction(/** Complete db.transaction; run client.run and uuidv4. Accesses database state. */ async (client) => {
    await client.run(`INSERT INTO teams (id, name, owner_id, created_at) VALUES (?, ?, ?, ?)`,
      [id, name.trim(), req.user.id, ts]);
    await client.run(`INSERT INTO team_members (id, team_id, user_id, role, joined_at) VALUES (?, ?, ?, 'owner', ?)`,
      [uuidv4(), id, req.user.id, ts]);
  });

  res.status(201).json({ team: await getTeamWithMembers(id) });
});

// ── GET /teams ────────────────────────────────────────────────────────────────

router.get('/', /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const teams = await db.all(`
    SELECT t.* FROM teams t
    JOIN team_members tm ON tm.team_id = t.id
    WHERE tm.user_id = ?
    ORDER BY t.created_at DESC
  `, [req.user.id]);

  res.json({ teams: teams.map(/** Format team. */ t => formatTeam(t)) });
});

// ── GET /teams/:id ────────────────────────────────────────────────────────────

router.get('/:id', /** Handle GET /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const member = await getTeamMember(req.params.id, req.user.id);
  if (!member) return res.status(403).json({ error: 'Not a member of this team' });

  const teamRow = await db.get(`SELECT * FROM teams WHERE id = ?`, [req.params.id]);
  if (!teamRow) return res.status(404).json({ error: 'Team not found' });
  if (teamRow.suspended) return res.status(403).json({ error: 'This team has been suspended' });

  const team = await getTeamWithMembers(req.params.id);
  if (!team) return res.status(404).json({ error: 'Team not found' });

  res.json({ team });
});

// ── PATCH /teams/:id ──────────────────────────────────────────────────────────

router.patch('/:id', /** Handle PATCH /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (!(await isOwnerOrAdmin(req.params.id, req.user.id)))
    return res.status(403).json({ error: 'Admin or owner required' });

  const { name, avatar_url, slug, editors_can_invite, public_discovery, default_brand_kit_id } = req.body;
  if (name === undefined && avatar_url === undefined && slug === undefined &&
      editors_can_invite === undefined && public_discovery === undefined &&
      default_brand_kit_id === undefined)
    return res.status(400).json({ error: 'Nothing to update' });

  // Validate slug format if provided
  if (slug !== undefined && slug !== null && slug !== '') {
    if (!/^[a-z0-9-]{2,40}$/.test(slug))
      return res.status(400).json({ error: 'Slug must be 2-40 lowercase letters, numbers, or hyphens' });
    const conflict = await db.get(`SELECT id FROM teams WHERE slug = ? AND id != ?`, [slug, req.params.id]);
    if (conflict) return res.status(409).json({ error: 'Slug already taken' });
  }

  if (default_brand_kit_id !== undefined && default_brand_kit_id !== null && default_brand_kit_id !== '') {
    const kit = await db.get(`SELECT * FROM brand_kits WHERE id = ?`, [default_brand_kit_id]);
    if (!kit) return res.status(400).json({ error: 'Brand kit not found' });
    const ok = kit.team_id === req.params.id
      || kit.owner_id === req.user.id
      || !!(await getTeamMember(req.params.id, req.user.id));
    if (!ok) return res.status(403).json({ error: 'Brand kit is not available to this team' });
    // Prefer sharing the kit with the team when setting as default
    if (!kit.team_id) {
      await db.run(`UPDATE brand_kits SET team_id = ? WHERE id = ?`, [req.params.id, kit.id]);
    }
  }

  await db.run(
    `UPDATE teams SET
      name               = COALESCE(?, name),
      avatar_url         = COALESCE(?, avatar_url),
      slug               = CASE WHEN ? IS NOT NULL THEN ? ELSE slug END,
      editors_can_invite = CASE WHEN ? IS NOT NULL THEN ? ELSE editors_can_invite END,
      public_discovery   = CASE WHEN ? IS NOT NULL THEN ? ELSE public_discovery END,
      default_brand_kit_id = CASE
        WHEN ? = 1 THEN ?
        ELSE default_brand_kit_id
      END
    WHERE id = ?`,
    [
      name       || null,
      avatar_url || null,
      slug               !== undefined ? (slug || null)                          : null,
      slug               !== undefined ? (slug || null)                          : null,
      editors_can_invite !== undefined ? 1                                       : null,
      editors_can_invite !== undefined ? (editors_can_invite ? 1 : 0)            : null,
      public_discovery   !== undefined ? 1                                       : null,
      public_discovery   !== undefined ? (public_discovery   ? 1 : 0)            : null,
      default_brand_kit_id !== undefined ? 1 : 0,
      default_brand_kit_id !== undefined ? (default_brand_kit_id || null) : null,
      req.params.id,
    ]
  );

  res.json({ team: await getTeamWithMembers(req.params.id) });
});

// ── DELETE /teams/:id ─────────────────────────────────────────────────────────

router.delete('/:id', /** Handle DELETE /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const team = await db.get(`SELECT * FROM teams WHERE id = ?`, [req.params.id]);
  if (!team) return res.status(404).json({ error: 'Team not found' });
  if (team.owner_id !== req.user.id) return res.status(403).json({ error: 'Only owner can delete team' });

  await db.run(`DELETE FROM teams WHERE id = ?`, [team.id]);
  res.json({ ok: true });
});

// ── POST /teams/:id/invites ───────────────────────────────────────────────────

router.post('/:id/invites', /** Handle POST /:id/invites requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (!(await isOwnerOrAdmin(req.params.id, req.user.id)))
    return res.status(403).json({ error: 'Admin or owner required' });

  const team = await db.get(`SELECT * FROM teams WHERE id = ?`, [req.params.id]);
  if (!team) return res.status(404).json({ error: 'Team not found' });
  if (team.suspended) return res.status(403).json({ error: 'This team has been suspended' });

  const { email, role = 'member' } = req.body;
  // Accept UI role labels (editor/viewer) and map them to the team role model (member)
  const ROLE_MAP = { editor: 'member', viewer: 'member', member: 'member', admin: 'admin' };
  if (!ROLE_MAP[role]) return res.status(400).json({ error: 'role must be viewer, editor, member, or admin' });
  const resolvedRole = ROLE_MAP[role];

  const id      = uuidv4();
  const token   = crypto.randomBytes(24).toString('base64url');
  const ts      = now();
  const expires = new Date(Date.now() + 7 * 86400000).toISOString().replace('T', ' ').replace('Z', '');

  // ── Generic link (no email) — anyone with the link can join ──────────────────
  if (!email) {
    if (await teamAtSeatLimit(team)) {
      return res.status(403).json({ error: 'Team has reached its seat limit' });
    }
    await db.run(`INSERT INTO team_invites (id, team_id, email, role, token, invited_by, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, team.id, null, resolvedRole, token, req.user.id, ts, expires]);
    return res.status(201).json({
      invite: { id, email: null, role: resolvedRole, token, expires_at: expires, url: inviteUrl(token) }
    });
  }

  // ── Email-targeted invite ─────────────────────────────────────────────────────
  const normalised = email.toLowerCase().trim();

  // Check if already a member — return 200 so the frontend treats it as success
  const existingUser = await db.get(`SELECT * FROM users WHERE email = ?`, [normalised]);
  if (existingUser) {
    const alreadyMember = await getTeamMember(team.id, existingUser.id);
    if (alreadyMember) return res.status(200).json({ ok: true, already_member: true, message: 'User is already a member of this team' });
  }

  // If a valid pending invite exists, re-send the email and return the existing invite
  const existing = await db.get(`SELECT * FROM team_invites WHERE team_id = ? AND email = ? AND accepted_at IS NULL AND declined_at IS NULL AND (expires_at || 'Z')::timestamptz > NOW()`,
    [team.id, normalised]);
  if (existing) {
    await sendInviteEmail(normalised, req.user.name || req.user.email, team.name, inviteUrl(existing.token));
    return res.status(200).json({
      invite: { id: existing.id, email: normalised, role: existing.role, token: existing.token, expires_at: existing.expires_at, url: inviteUrl(existing.token) },
      resent: true
    });
  }

  if (await teamAtSeatLimit(team)) {
    return res.status(403).json({ error: 'Team has reached its seat limit' });
  }

  await db.run(`INSERT INTO team_invites (id, team_id, email, role, token, invited_by, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, team.id, normalised, role, token, req.user.id, ts, expires]);

  await sendInviteEmail(normalised, req.user.name || req.user.email, team.name, inviteUrl(token));

  res.status(201).json({
    invite: { id, email: normalised, role, token, expires_at: expires, url: inviteUrl(token) }
  });
});

// ── GET /teams/:id/invites ────────────────────────────────────────────────────

router.get('/:id/invites', /** Handle GET /:id/invites requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (!(await isOwnerOrAdmin(req.params.id, req.user.id)))
    return res.status(403).json({ error: 'Admin or owner required' });

  const invites = await db.all(`SELECT * FROM team_invites WHERE team_id = ? AND accepted_at IS NULL AND declined_at IS NULL ORDER BY created_at DESC`,
    [req.params.id]);

  res.json({ invites });
});

// ── DELETE /teams/:id/invites/:inviteId ───────────────────────────────────────

router.delete('/:id/invites/:inviteId', /** Handle DELETE /:id/invites/:inviteId requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (!(await isOwnerOrAdmin(req.params.id, req.user.id)))
    return res.status(403).json({ error: 'Admin or owner required' });

  const invite = await db.get(`SELECT * FROM team_invites WHERE id = ? AND team_id = ?`,
    [req.params.inviteId, req.params.id]);
  if (!invite) return res.status(404).json({ error: 'Invite not found' });

  await db.run(`DELETE FROM team_invites WHERE id = ?`, [invite.id]);
  res.json({ ok: true });
});

// ── POST /invites/:token/accept ───────────────────────────────────────────────

/** Accept invite token. Returns the result of res.status.json. Accesses database state and writes the HTTP response. */
async function acceptInviteToken(req, res) {
  const invite = await db.get(`SELECT * FROM team_invites WHERE token = ? AND accepted_at IS NULL AND declined_at IS NULL AND (expires_at || 'Z')::timestamptz > NOW()`,
    [req.params.token]);
  if (!invite) return res.status(404).json({ error: 'Invite not found or expired' });

  const teamRow = await db.get(`SELECT * FROM teams WHERE id = ?`, [invite.team_id]);
  if (!teamRow) return res.status(404).json({ error: 'Team not found' });
  if (teamRow.suspended) return res.status(403).json({ error: 'This team has been suspended' });

  let finalTeam;
  try {
    await db.transaction(/** Complete db.transaction; run uuidv4 and now. Accesses database state. */ async (client) => {
    let user = invite.email
      ? await client.get(`SELECT * FROM users WHERE email = ?`, [invite.email])
      : await client.get(`SELECT * FROM users WHERE id = ?`, [req.user.id]);
    if (!user && invite.email) {
      const newId = uuidv4();
      const ts = now();
      await client.run(`INSERT INTO users (id, email, created_at, updated_at) VALUES (?, ?, ?, ?)`, [newId, invite.email, ts, ts]);
      user = await client.get(`SELECT * FROM users WHERE id = ?`, [newId]);
    }
    if (!user) return;
    const already = await getTeamMember(invite.team_id, user.id);
    if (!already) {
      if (await teamAtSeatLimit(teamRow)) {
        throw Object.assign(new Error('Team has reached its seat limit'), { status: 403 });
      }
      await client.run(`INSERT INTO team_members (id, team_id, user_id, role, joined_at) VALUES (?, ?, ?, ?, ?)`,
        [uuidv4(), invite.team_id, user.id, invite.role, now()]);
    }
    await client.run(`UPDATE team_invites SET accepted_at = ? WHERE id = ?`, [now(), invite.id]);
    const team = await client.get(`SELECT * FROM teams WHERE id = ?`, [invite.team_id]);
    if (team) {
      await client.run(`INSERT INTO notifications (id, user_id, type, payload, created_at) VALUES (?, ?, ?, ?, ?)`,
        [uuidv4(), team.owner_id, 'invite:accepted',
         JSON.stringify({ team_id: team.id, team_name: team.name, email: invite.email }),
         now()]);
    }
    finalTeam = await getTeamWithMembers(invite.team_id);
    });
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }

  res.json({ ok: true, team: finalTeam });
}

router.post('/invites/:token/accept', acceptInviteToken);

// ── POST /invites/:token/decline ──────────────────────────────────────────────

router.post('/invites/:token/decline', /** Handle POST /invites/:token/decline requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const invite = await db.get(`SELECT * FROM team_invites WHERE token = ? AND accepted_at IS NULL AND declined_at IS NULL`,
    [req.params.token]);
  if (!invite) return res.status(404).json({ error: 'Invite not found' });

  await db.run(`UPDATE team_invites SET declined_at = ? WHERE id = ?`, [now(), invite.id]);
  res.json({ ok: true });
});

// ── GET /teams/:id/members ───────────────────────────────────────────────────

router.get('/:id/members', /** Handle GET /:id/members requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const member = await getTeamMember(req.params.id, req.user.id);
  if (!member) return res.status(403).json({ error: 'Not a member of this team' });

  const members = await db.all(`
    SELECT tm.*, u.name, u.email, u.avatar_url
    FROM team_members tm
    JOIN users u ON u.id = tm.user_id
    WHERE tm.team_id = ?
    ORDER BY tm.joined_at ASC
  `, [req.params.id]);

  res.json({
    members: members.map(/** Build a result with user_id, role, joined_at, name, email, avatar_url. */ m => ({
      user_id:    m.user_id,
      role:       m.role,
      joined_at:  m.joined_at,
      name:       m.name,
      email:      m.email,
      avatar_url: m.avatar_url,
    }))
  });
});

// ── PATCH /teams/:id/members/:userId ─────────────────────────────────────────

router.patch('/:id/members/:userId', /** Handle PATCH /:id/members/:userId requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const team = await db.get(`SELECT * FROM teams WHERE id = ?`, [req.params.id]);
  if (!team) return res.status(404).json({ error: 'Team not found' });
  if (team.owner_id !== req.user.id) return res.status(403).json({ error: 'Only owner can change roles' });
  if (req.params.userId === req.user.id) return res.status(400).json({ error: 'Cannot change your own role' });

  const { role } = req.body;
  if (!['member', 'admin'].includes(role)) return res.status(400).json({ error: 'role must be member or admin' });

  const member = await getTeamMember(req.params.id, req.params.userId);
  if (!member) return res.status(404).json({ error: 'Member not found' });

  await db.run(`UPDATE team_members SET role = ? WHERE team_id = ? AND user_id = ?`,
    [role, req.params.id, req.params.userId]);

  res.json({ ok: true });
});

// ── DELETE /teams/:id/members/:userId ────────────────────────────────────────

router.delete('/:id/members/:userId', /** Handle DELETE /:id/members/:userId requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const team = await db.get(`SELECT * FROM teams WHERE id = ?`, [req.params.id]);
  if (!team) return res.status(404).json({ error: 'Team not found' });

  const isSelf  = req.params.userId === req.user.id;
  const isOwner = team.owner_id === req.user.id;
  const isAdmin = await isOwnerOrAdmin(req.params.id, req.user.id);

  if (!isSelf && !isAdmin && !isOwner) return res.status(403).json({ error: 'Forbidden' });
  if (req.params.userId === team.owner_id) return res.status(400).json({ error: 'Cannot remove team owner' });

  await db.run(`DELETE FROM team_members WHERE team_id = ? AND user_id = ?`, [req.params.id, req.params.userId]);
  res.json({ ok: true });
});

// ── POST /teams/:id/files ─────────────────────────────────────────────────────

router.post('/:id/files', /** Handle POST /:id/files requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (!(await isOwnerOrAdmin(req.params.id, req.user.id)))
    return res.status(403).json({ error: 'Admin or owner required' });

  const { file_id } = req.body;
  if (!file_id) return res.status(400).json({ error: 'file_id is required' });

  const file = await db.get(`SELECT * FROM files WHERE id = ? AND owner_id = ?`, [file_id, req.user.id]);
  if (!file) return res.status(404).json({ error: 'File not found or not owned by you' });

  const existing = await db.get(`SELECT * FROM team_files WHERE team_id = ? AND file_id = ?`, [req.params.id, file_id]);
  if (existing) return res.status(200).json({ ok: true, already_in_team: true });

  await db.run(`INSERT INTO team_files (id, team_id, file_id, added_by, added_at) VALUES (?, ?, ?, ?, ?)`,
    [uuidv4(), req.params.id, file_id, req.user.id, now()]);

  res.status(201).json({ ok: true });
});

// ── GET /teams/:id/files ──────────────────────────────────────────────────────

router.get('/:id/files', /** Handle GET /:id/files requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const member = await getTeamMember(req.params.id, req.user.id);
  if (!member) return res.status(403).json({ error: 'Not a member of this team' });

  const files = await db.all(`
    SELECT f.* FROM files f
    JOIN team_files tf ON tf.file_id = f.id
    WHERE tf.team_id = ?
    ORDER BY tf.added_at DESC
  `, [req.params.id]);

  res.json({ files });
});

// ── DELETE /teams/:id/files/:fileId ──────────────────────────────────────────

router.delete('/:id/files/:fileId', /** Handle DELETE /:id/files/:fileId requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (!(await isOwnerOrAdmin(req.params.id, req.user.id)))
    return res.status(403).json({ error: 'Admin or owner required' });

  await db.run(`DELETE FROM team_files WHERE team_id = ? AND file_id = ?`, [req.params.id, req.params.fileId]);
  res.json({ ok: true });
});

// ── GET /teams/:id/billing — team plan & seat usage ───────────────────────────

router.get('/:id/billing', /** Handle GET /:id/billing requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const member = await getTeamMember(req.params.id, req.user.id);
  if (!member) return res.status(403).json({ error: 'Not a member of this team' });

  const team = await db.get(`SELECT * FROM teams WHERE id = ?`, [req.params.id]);
  if (!team) return res.status(404).json({ error: 'Team not found' });

  const owner = await db.get(`SELECT id, email, plan, stripe_customer_id FROM users WHERE id = ?`, [team.owner_id]);
  const seatRow = await db.get(`SELECT COUNT(*)::int AS n FROM team_members WHERE team_id = ?`, [team.id]);
  const summary = owner ? await getBillingSummary(owner.id, owner.plan) : null;

  res.json({
    team_id: team.id,
    team_name: team.name,
    billing_owner: owner ? { id: owner.id, email: owner.email } : null,
    plan: normalizePlan(owner?.plan),
    seat_limit: team.seat_limit != null ? Number(team.seat_limit) : null,
    seats_used: seatRow?.n || 0,
    usage: summary?.usage || null,
    upgrade_url: '/billing.html',
    can_manage_billing: member.role === 'owner' || member.user_id === team.owner_id,
  });
});

module.exports = router;

// ── Public invite routes (mounted at /invites) ────────────────────────────────
const invitePublicRouter = express.Router();

invitePublicRouter.get('/:token', /** Handle GET /:token requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const invite = await db.get(
      `SELECT ti.*, t.name AS team_name, t.suspended
       FROM team_invites ti
       JOIN teams t ON t.id = ti.team_id
       WHERE ti.token = ? AND ti.accepted_at IS NULL AND ti.declined_at IS NULL`,
      [req.params.token]
    );
    if (!invite) return res.status(404).json({ error: 'Invite not found' });
    if (invite.expires_at && new Date(invite.expires_at + 'Z') <= new Date()) {
      return res.status(410).json({ error: 'Invite expired' });
    }
    if (invite.suspended) return res.status(403).json({ error: 'Team suspended' });

    const inviter = invite.invited_by
      ? await db.get(`SELECT name, email FROM users WHERE id = ?`, [invite.invited_by])
      : null;
    const memberCount = await db.get(
      `SELECT COUNT(*)::int AS n FROM team_members WHERE team_id = ?`, [invite.team_id]
    );
    let fileCount = { n: 0 };
    try {
      fileCount = await db.get(
        `SELECT COUNT(*)::int AS n FROM team_files WHERE team_id = ?`, [invite.team_id]
      ) || { n: 0 };
    } catch (_) { /* team_files optional */ }

    res.json({
      team: {
        name: invite.team_name,
        memberCount: memberCount?.n || 0,
        fileCount: fileCount?.n || 0,
      },
      inviter: inviter ? { name: inviter.name, email: inviter.email } : {},
      role: invite.role,
      invitedEmail: invite.email,
      createdAt: invite.created_at,
      expiresAt: invite.expires_at,
    });
  } catch (err) {
    console.error('[invites] preview', err.message);
    res.status(500).json({ error: 'Failed to load invite' });
  }
});

invitePublicRouter.post('/:token/accept', requireAuth, acceptInviteToken);

invitePublicRouter.post('/:token/decline', /** Handle POST /:token/decline requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const invite = await db.get(
    `SELECT * FROM team_invites WHERE token = ? AND accepted_at IS NULL AND declined_at IS NULL`,
    [req.params.token]
  );
  if (!invite) return res.status(404).json({ error: 'Invite not found' });
  await db.run(`UPDATE team_invites SET declined_at = ? WHERE id = ?`, [now(), invite.id]);
  res.json({ ok: true });
});

module.exports.invitePublicRouter = invitePublicRouter;