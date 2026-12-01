/**
 * routes/announcements.js — Announcements with scheduling, targeting, A/B, WS push
 */

const express = require('express');
const crypto  = require('crypto');
const { v4: uuidv4 } = require('uuid');

const db = require('../lib/db');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { requireOwnerOnly } = require('../middleware/adminPermissions');

const router      = express.Router();
const adminRouter = express.Router();

const STYLE_MAP = {
  info:      { bg: '#EDF2FF', text: '#1A3A8F', type: 'info' },
  success:   { bg: '#DCFCE7', text: '#14532D', type: 'success' },
  warning:   { bg: '#FFFBEB', text: '#92400E', type: 'warning' },
  neutral:   { bg: '#F0EEE9', text: '#56544C', type: 'neutral' },
  emergency: { bg: '#7F1D1D', text: '#FFFFFF', type: 'emergency' },
};

const VALID_PLACEMENTS = ['topbar', 'landing', 'dashboard', 'app', 'panel', 'modal'];
const VALID_AUDIENCES    = ['all', 'free', 'pro', 'team'];
const TAG_AUDIENCE_PREFIX = 'tag:';

/** Check whether valid audience. */
function isValidAudience(aud) {
  if (!aud) return true;
  if (VALID_AUDIENCES.includes(aud)) return true;
  if (aud.startsWith(TAG_AUDIENCE_PREFIX) && aud.length > TAG_AUDIENCE_PREFIX.length) return true;
  return false;
}

/** Parse user tags. Returns an array. */
function parseUserTags(user) {
  if (!user?.tags) return [];
  try {
    const v = JSON.parse(user.tags);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
const VALID_DELIVERY     = ['banner', 'toast', 'both'];
const VALID_VARIANTS     = ['A', 'B', 'a', 'b'];

/** Read the current time for announcements. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Hash seed. Returns the result of parseInt. */
function hashSeed(str) {
  return parseInt(crypto.createHash('sha256').update(String(str)).digest('hex').slice(0, 8), 16);
}

/** Compute style from row. */
function styleFromRow(row) {
  const t = (row.type || 'info').toLowerCase();
  if (STYLE_MAP[t]) return t;
  return 'info';
}

/** Format announcement. Returns an object containing id, title, body, message, body_html, cta_label. */
function formatAnnouncement(row, extra = {}) {
  const style = styleFromRow(row);
  const colors = STYLE_MAP[style] || STYLE_MAP.info;
  const emergency = style === 'emergency';
  return {
    id:           row.id,
    title:        row.title,
    body:         row.body || '',
    message:      row.body || '',
    body_html:    row.body_html || null,
    cta_label:    row.cta_label || null,
    cta_url:      row.cta_url || null,
    placement:    row.placement || 'topbar',
    audience:     row.audience || 'all',
    priority:     row.priority || 0,
    style,
    type:         style,
    bg_color:     row.bg_color || colors.bg,
    text_color:   row.text_color || colors.text,
    icon:         row.icon || null,
    dismissible:  emergency ? false : !!row.dismissible,
    emergency,
    starts_at:    row.starts_at || null,
    ends_at:      row.ends_at || null,
    active:       !!row.active,
    ab_test_id:   row.ab_test_id || null,
    ab_variant:   row.ab_variant || null,
    delivery:     row.delivery || 'banner',
    created_by:   row.created_by || null,
    created_at:   row.created_at,
    updated_at:   row.updated_at,
    dismiss_count: extra.dismiss_count != null ? Number(extra.dismiss_count) : undefined,
  };
}

/** Normalize input. Returns an object containing title, body, body_html, cta_label, cta_url, placement. */
function normalizeInput(body) {
  const style = (body.style || body.type || 'info').toLowerCase();
  const colors = STYLE_MAP[style] || STYLE_MAP.info;
  const emergency = style === 'emergency';
  const title = String(body.title || '').trim();
  const bodyText = body.body != null ? String(body.body) : String(body.message || '').trim();

  return {
    title,
    body: bodyText || title,
    body_html: body.body_html ? String(body.body_html) : null,
    cta_label: body.cta_label || null,
    cta_url:   body.cta_url || null,
    placement: body.placement || 'topbar',
    audience:  body.audience || 'all',
    priority:  parseInt(body.priority, 10) || 0,
    style,
    bg_color:   body.bg_color || colors.bg,
    text_color: body.text_color || colors.text,
    icon:       body.icon || null,
    dismissible: emergency ? false : (body.dismissible !== false),
    starts_at:  body.starts_at || null,
    ends_at:    body.ends_at || null,
    active:     body.active !== false,
    ab_test_id: body.ab_test_id ? String(body.ab_test_id).trim() : null,
    ab_variant: body.ab_variant ? String(body.ab_variant).toUpperCase() : null,
    delivery:   body.delivery || 'banner',
  };
}

/** Validate body. Returns errors. */
function validateBody(body, requireAll = true) {
  const errors = [];
  if (requireAll || body.title !== undefined) {
    if (!body.title || !String(body.title).trim()) errors.push('title is required');
  }
  if (body.placement !== undefined && !VALID_PLACEMENTS.includes(body.placement)) {
    errors.push(`placement must be one of: ${VALID_PLACEMENTS.join(', ')}`);
  }
  if (body.audience !== undefined && !isValidAudience(body.audience)) {
    errors.push(`audience must be all, free, pro, team, or tag:<name>`);
  }
  if (body.delivery !== undefined && !VALID_DELIVERY.includes(body.delivery)) {
    errors.push(`delivery must be one of: ${VALID_DELIVERY.join(', ')}`);
  }
  if (body.ab_variant && !VALID_VARIANTS.includes(body.ab_variant)) {
    errors.push('ab_variant must be A or B');
  }
  if (body.starts_at && isNaN(Date.parse(body.starts_at))) {
    errors.push('starts_at must be a valid ISO date');
  }
  if (body.ends_at && isNaN(Date.parse(body.ends_at))) {
    errors.push('ends_at must be a valid ISO date');
  }
  return errors;
}

/** Check whether placement. */
function matchesPlacement(row, page) {
  if (!page) return true;
  const p = row.placement || 'topbar';
  if (page === 'landing') return ['topbar', 'landing'].includes(p);
  if (page === 'dashboard') return p === 'dashboard';
  if (page === 'app') return ['app', 'topbar', 'panel'].includes(p);
  return p === page;
}

/** Check whether audience. */
function matchesAudience(row, userPlan, userTags = []) {
  const aud = row.audience || 'all';
  if (aud === 'all') return true;
  if (aud.startsWith(TAG_AUDIENCE_PREFIX)) {
    const tag = aud.slice(TAG_AUDIENCE_PREFIX.length).toLowerCase();
    return userTags.map(/** Convert to lower case. */ t => String(t).toLowerCase()).includes(tag);
  }
  return aud === (userPlan || 'free');
}

/** Compute pick ab winners. Returns winners. */
function pickAbWinners(rows, seed) {
  const byTest = {};
  const singles = [];
  for (const row of rows) {
    if (row.ab_test_id) {
      if (!byTest[row.ab_test_id]) byTest[row.ab_test_id] = [];
      byTest[row.ab_test_id].push(row);
    } else {
      singles.push(row);
    }
  }
  const winners = [...singles];
  for (const group of Object.values(byTest)) {
    if (group.length === 1) {
      winners.push(group[0]);
    } else {
      const idx = hashSeed(seed + group[0].ab_test_id) % group.length;
      winners.push(group.sort(/** Compute locale compare. */ (a, b) => (a.ab_variant || '').localeCompare(b.ab_variant || ''))[idx]);
    }
  }
  return winners;
}

/** Push toast to clients. Returns the result of global.wsRelay.broadcastAll. */
function pushToastToClients(announcement) {
  if (!global.wsRelay || typeof global.wsRelay.broadcastAll !== 'function') return 0;
  return global.wsRelay.broadcastAll({
    type: 'announcement:toast',
    announcement: formatAnnouncement(announcement),
  });
}

/** Insert announcement. Returns the result of db.get. Accesses database state. */
async function insertAnnouncement(fields, createdBy) {
  const id = uuidv4();
  const ts = now();
  await db.run(`
    INSERT INTO announcements
      (id, title, body, type, active, dismissible, created_at, updated_at,
       cta_label, cta_url, placement, audience, priority, bg_color, text_color, icon,
       starts_at, ends_at, created_by, body_html, ab_test_id, ab_variant, delivery)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    id, fields.title, fields.body, fields.style,
    fields.active ? 1 : 0,
    fields.dismissible ? 1 : 0,
    ts, ts,
    fields.cta_label, fields.cta_url, fields.placement, fields.audience, fields.priority,
    fields.bg_color, fields.text_color, fields.icon,
    fields.starts_at, fields.ends_at, createdBy || null,
    fields.body_html, fields.ab_test_id, fields.ab_variant, fields.delivery,
  ]);
  return db.get(`SELECT * FROM announcements WHERE id = ?`, [id]);
}

// ── Public GET /announcements?page=landing|dashboard|app ────────────────────

router.get('/', optionalAuth, /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const page = (req.query.page || '').toLowerCase();

    let rows = await db.all(`
      SELECT * FROM announcements
      WHERE active = 1
        AND (starts_at IS NULL OR (starts_at || 'Z')::timestamptz <= NOW())
        AND (ends_at   IS NULL OR (ends_at   || 'Z')::timestamptz >= NOW())
      ORDER BY priority DESC, created_at DESC
    `);

    const userPlan = req.user?.plan || 'free';
    const userTags = parseUserTags(req.user);
    rows = rows.filter(/** Check whether audience. */ r => matchesAudience(r, userPlan, userTags));
    rows = rows.filter(/** Check whether placement. */ r => matchesPlacement(r, page));

    const seed = req.user?.id
      || req.cookies?.more_ab
      || req.ip
      || 'anon';
    rows = pickAbWinners(rows, seed);

    if (req.user) {
      const dismissedRows = await db.all(
        `SELECT announcement_id FROM announcement_dismissals WHERE user_id = ?`,
        [req.user.id]
      );
      const dismissed = new Set(dismissedRows.map(/** Select r.announcement id. */ r => r.announcement_id));
      rows = rows.filter(/** Exclude dismissed.has. */ r => !dismissed.has(r.id));
    }

    // Banner delivery only for HTTP fetch (toasts come via WS)
    rows = rows.filter(/** Check d against banner or check d against both. */ r => {
      const d = r.delivery || 'banner';
      return d === 'banner' || d === 'both';
    });

    res.json({ announcements: rows.map(/** Format announcement. */ r => formatAnnouncement(r)) });
  } catch (err) {
    console.error('[announcements] list', err.message);
    res.status(500).json({ error: 'Failed to load announcements' });
  }
});

router.post('/:id/dismiss', requireAuth, /** Handle POST /:id/dismiss requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const ann = await db.get(`SELECT id, dismissible, type FROM announcements WHERE id = ?`, [req.params.id]);
    if (!ann) return res.status(404).json({ error: 'Announcement not found' });
    if (!ann.dismissible || (ann.type || '').toLowerCase() === 'emergency') {
      return res.status(400).json({ error: 'This announcement cannot be dismissed' });
    }

    const dismissId = uuidv4();
    await db.run(`
      INSERT INTO announcement_dismissals (id, user_id, announcement_id, dismissed_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT (announcement_id, user_id) DO NOTHING
    `, [dismissId, req.user.id, ann.id, now()]);

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Admin ─────────────────────────────────────────────────────────────────────

adminRouter.get('/', /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (_req, res) => {
  try {
    const rows = await db.all(`
      SELECT a.*, COALESCE(dc.n, 0)::int AS dismiss_count
      FROM announcements a
      LEFT JOIN (
        SELECT announcement_id, COUNT(*)::int AS n
        FROM announcement_dismissals
        GROUP BY announcement_id
      ) dc ON dc.announcement_id = a.id
      ORDER BY a.created_at DESC
    `);
    res.json({
      announcements: rows.map(/** Format announcement. */ r => formatAnnouncement(r, { dismiss_count: r.dismiss_count })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

adminRouter.post('/emergency', requireOwnerOnly, /** Handle POST /emergency requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const message = String(req.body?.message || req.body?.body || '').trim();
    if (!message) return res.status(400).json({ error: 'message is required' });

    const fields = normalizeInput({
      title:       req.body?.title || 'Important notice',
      message,
      style:       'emergency',
      placement:   req.body?.placement || 'topbar',
      audience:    req.body?.audience || 'all',
      active:      true,
      dismissible: false,
      delivery:    req.body?.push_toast ? 'both' : 'banner',
      starts_at:   null,
      ends_at:     req.body?.ends_at || null,
    });

    const row = await insertAnnouncement(fields, req.user?.id);

    let pushed = 0;
    if (req.body?.push_toast !== false) {
      pushed = pushToastToClients(row);
    }

    res.status(201).json({
      announcement: formatAnnouncement(row),
      pushed_to: pushed,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

adminRouter.post('/', /** Handle POST / requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const fields = normalizeInput(req.body || {});
    const errors = validateBody({ ...fields, title: fields.title }, true);
    if (errors.length) return res.status(400).json({ error: errors.join('; ') });

    const row = await insertAnnouncement(fields, req.user?.id);

    if (fields.delivery === 'toast' || fields.delivery === 'both') {
      pushToastToClients(row);
    }

    res.status(201).json({ announcement: formatAnnouncement(row) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

adminRouter.get('/:id', /** Handle GET /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await db.get(`
      SELECT a.*, COALESCE(dc.n, 0)::int AS dismiss_count
      FROM announcements a
      LEFT JOIN (
        SELECT announcement_id, COUNT(*)::int AS n
        FROM announcement_dismissals WHERE announcement_id = ?
        GROUP BY announcement_id
      ) dc ON dc.announcement_id = a.id
      WHERE a.id = ?
    `, [req.params.id, req.params.id]);
    if (!row) return res.status(404).json({ error: 'Not found' });
    res.json({ announcement: formatAnnouncement(row, { dismiss_count: row.dismiss_count }) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

adminRouter.put('/:id', /** Handle PUT /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const existing = await db.get(`SELECT * FROM announcements WHERE id = ?`, [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Not found' });

    const merged = { ...formatAnnouncement(existing), ...req.body };
    const fields = normalizeInput(merged);
    const errors = validateBody(fields, false);
    if (errors.length) return res.status(400).json({ error: errors.join('; ') });

    await db.run(`
      UPDATE announcements SET
        title = ?, body = ?, type = ?, active = ?, dismissible = ?, updated_at = ?,
        cta_label = ?, cta_url = ?, placement = ?, audience = ?, priority = ?,
        bg_color = ?, text_color = ?, icon = ?,
        starts_at = ?, ends_at = ?, body_html = ?, ab_test_id = ?, ab_variant = ?, delivery = ?
      WHERE id = ?
    `, [
      fields.title, fields.body, fields.style,
      fields.active ? 1 : 0, fields.dismissible ? 1 : 0, now(),
      fields.cta_label, fields.cta_url, fields.placement, fields.audience, fields.priority,
      fields.bg_color, fields.text_color, fields.icon,
      fields.starts_at, fields.ends_at, fields.body_html,
      fields.ab_test_id, fields.ab_variant, fields.delivery,
      existing.id,
    ]);

    const updated = await db.get(`SELECT * FROM announcements WHERE id = ?`, [existing.id]);
    res.json({ announcement: formatAnnouncement(updated) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

adminRouter.post('/:id/push', /** Handle POST /:id/push requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await db.get(`SELECT * FROM announcements WHERE id = ?`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Not found' });
    const pushed = pushToastToClients(row);
    res.json({ ok: true, pushed_to: pushed });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

adminRouter.post('/:id/toggle', /** Handle POST /:id/toggle requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await db.get(`SELECT * FROM announcements WHERE id = ?`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Not found' });
    const newActive = row.active ? 0 : 1;
    await db.run(`UPDATE announcements SET active = ?, updated_at = ? WHERE id = ?`, [newActive, now(), row.id]);
    const updated = await db.get(`SELECT * FROM announcements WHERE id = ?`, [row.id]);
    res.json({ announcement: formatAnnouncement(updated) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

adminRouter.delete('/:id', /** Handle DELETE /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await db.get(`SELECT id FROM announcements WHERE id = ?`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Not found' });
    await db.run(`DELETE FROM announcements WHERE id = ?`, [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = { publicRouter: router, adminRouter };
