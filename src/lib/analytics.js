/**
 * lib/analytics.js — Event recording + aggregation helpers for admin dashboard.
 */
'use strict';

const { v4: uuidv4 } = require('uuid');
const fs   = require('fs');
const path = require('path');
const db   = require('./db');

/** Read the current time for analytics. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Convert to day. Returns the result of String.slice. */
function toDay(ts) {
  if (!ts) return null;
  return String(ts).slice(0, 10);
}

/** Parse range. Returns an object containing from, to, fromDay, toDay. */
function parseRange(from, to) {
  const end = to ? new Date(to) : new Date();
  const start = from
    ? new Date(from)
    : new Date(end.getTime() - 30 * 86400000);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new Error('Invalid date range');
  }
  const fromIso = start.toISOString().replace('T', ' ').replace('Z', '');
  const toIso   = end.toISOString().replace('T', ' ').replace('Z', '');
  return { from: fromIso, to: toIso, fromDay: toDay(fromIso), toDay: toDay(toIso) };
}

/** Record event. Accesses database state. */
async function recordEvent(eventType, { userId = null, payload = {} } = {}) {
  try {
    await db.run(
      `INSERT INTO analytics_events (id, event_type, user_id, payload, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [uuidv4(), eventType, userId, JSON.stringify(payload || {}), now()]
    );
  } catch (err) {
    console.warn('[analytics] recordEvent failed:', err.message);
  }
}

/** Compute detect country. */
function detectCountry(req) {
  const cf = req.headers['cf-ipcountry'];
  if (cf && cf !== 'XX' && cf.length === 2) return cf.toUpperCase();
  const al = req.headers['accept-language'] || '';
  const m  = al.match(/[-]([A-Z]{2})\b/i);
  if (m) return m[1].toUpperCase();
  return null;
}

/** Compute scan canvas storage bytes. Returns total. Accesses filesystem data. */
function scanCanvasStorageBytes() {
  const dir = path.resolve(process.env.FILES_DIR || './file-data');
  if (!fs.existsSync(dir)) return 0;
  let total = 0;
  try {
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith('.json')) continue;
      try { total += fs.statSync(path.join(dir, name)).size; } catch (_) {}
    }
  } catch (_) {}
  return total;
}

/** Compute distinct active users. Returns the result of Number. Accesses database state. */
async function distinctActiveUsers(since, until) {
  const row = await db.get(
    `SELECT COUNT(DISTINCT uid) AS n FROM (
       SELECT user_id AS uid FROM sessions
         WHERE user_id IS NOT NULL AND created_at >= ? AND created_at <= ?
       UNION
       SELECT owner_id AS uid FROM files
         WHERE owner_id IS NOT NULL AND last_opened IS NOT NULL
           AND last_opened >= ? AND last_opened <= ?
       UNION
       SELECT user_id AS uid FROM analytics_events
         WHERE user_id IS NOT NULL AND created_at >= ? AND created_at <= ?
     ) active`,
    [since, until, since, until, since, until]
  );
  return Number(row?.n || 0);
}

/** Compute daily series. Accesses database state. */
async function dailySeries(table, dateCol, { from, to }, extraWhere = '') {
  const rows = await db.all(
    `SELECT SUBSTRING(${dateCol}, 1, 10) AS day, COUNT(*)::int AS count
     FROM ${table}
     WHERE ${dateCol} >= ? AND ${dateCol} <= ? ${extraWhere}
     GROUP BY day ORDER BY day`,
    [from, to]
  );
  return rows || [];
}

/** Compute fill daily series. Returns out. */
async function fillDailySeries(series, fromDay, toDay) {
  const map = Object.fromEntries((series || []).map(/** Build a result tuple. */ r => [r.day, r.count]));
  const out = [];
  const d   = new Date(fromDay + 'T00:00:00Z');
  const end = new Date(toDay + 'T00:00:00Z');
  while (d <= end) {
    const day = d.toISOString().slice(0, 10);
    out.push({ day, count: map[day] || 0 });
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

/** Read admin analytics. Returns an object containing range, active_users, signups_per_day, files_per_day, storage, teams. Accesses database state. */
async function getAdminAnalytics(query = {}) {
  const range = parseRange(query.from, query.to);
  const { from, to, fromDay, toDay } = range;

  const endDate   = new Date(to.replace(' ', 'T') + 'Z');
  const dauStart  = new Date(endDate.getTime() - 1 * 86400000).toISOString().replace('T', ' ').replace('Z', '');
  const wauStart  = new Date(endDate.getTime() - 7 * 86400000).toISOString().replace('T', ' ').replace('Z', '');
  const mauStart  = new Date(endDate.getTime() - 30 * 86400000).toISOString().replace('T', ' ').replace('Z', '');

  const [
    dau, wau, mau,
    signupsRaw, filesRaw,
    assetBytes,
    teamCount, teamMemberAvg,
    commentWeeks,
    shareViews,
    deployStats,
    waitlist,
    templateUsage,
    pluginInstalls,
    geoRows,
    totals,
  ] = await Promise.all([
    distinctActiveUsers(dauStart, to),
    distinctActiveUsers(wauStart, to),
    distinctActiveUsers(mauStart, to),
    dailySeries('users', 'created_at', { from, to }),
    dailySeries('files', 'created_at', { from, to }),
    db.get(`SELECT COALESCE(SUM(size), 0)::bigint AS bytes FROM assets`),
    db.get(`SELECT COUNT(*)::int AS n FROM teams WHERE created_at >= ? AND created_at <= ?`, [from, to]),
    db.get(`SELECT COALESCE(AVG(cnt), 0)::float AS avg FROM (
              SELECT COUNT(*)::float AS cnt FROM team_members GROUP BY team_id
            ) t`),
    db.all(
      `SELECT SUBSTRING(created_at, 1, 10) AS day,
              COUNT(*)::int AS total,
              SUM(CASE WHEN resolved = 1 THEN 1 ELSE 0 END)::int AS resolved
       FROM comments WHERE created_at >= ? AND created_at <= ?
       GROUP BY day ORDER BY day`,
      [from, to]
    ),
    db.get(
      `SELECT COUNT(*)::int AS views FROM analytics_events
       WHERE event_type = 'share_view' AND created_at >= ? AND created_at <= ?`,
      [from, to]
    ),
    db.all(
      `SELECT status, COUNT(*)::int AS count FROM deploy_history
       WHERE created_at >= ? AND created_at <= ?
       GROUP BY status`,
      [from, to]
    ),
    db.all(
      `SELECT plan, product, COUNT(*)::int AS count FROM upgrade_interest
       WHERE created_at >= ? AND created_at <= ?
       GROUP BY plan, product ORDER BY count DESC`,
      [from, to]
    ),
    db.all(
      `SELECT payload, COUNT(*)::int AS count FROM analytics_events
       WHERE event_type = 'template_open' AND created_at >= ? AND created_at <= ?
       GROUP BY payload ORDER BY count DESC LIMIT 15`,
      [from, to]
    ),
    db.all(
      `SELECT payload, COUNT(*)::int AS count FROM analytics_events
       WHERE event_type = 'plugin_install' AND created_at >= ? AND created_at <= ?
       GROUP BY payload ORDER BY count DESC LIMIT 15`,
      [from, to]
    ),
    db.all(
      `SELECT COALESCE(signup_country, 'ZZ') AS country, COUNT(*)::int AS count
       FROM users GROUP BY signup_country ORDER BY count DESC LIMIT 30`
    ),
    Promise.all([
      db.get(`SELECT COUNT(*)::int AS n FROM users`),
      db.get(`SELECT COUNT(*)::int AS n FROM files`),
      db.get(`SELECT COUNT(*)::int AS n FROM teams`),
      db.get(`SELECT COUNT(*)::int AS n FROM comments`),
    ]),
  ]);

  const canvasBytes = scanCanvasStorageBytes();
  const assetB      = Number(assetBytes?.bytes || 0);

  const signups = await fillDailySeries(signupsRaw, fromDay, toDay);
  const filesPerDay = await fillDailySeries(filesRaw, fromDay, toDay);

  const deployTotal = (deployStats || []).reduce(/** Combine s and r.count. */ (s, r) => s + r.count, 0);
  const deploySuccess = (deployStats || []).find(/** Check r.status against success. */ r => r.status === 'success')?.count || 0;
  const deployRate = deployTotal ? Math.round((deploySuccess / deployTotal) * 100) : null;

  /** Parse payload. Returns an object. */
  function parsePayload(row) {
    try { return JSON.parse(row.payload || '{}'); } catch { return {}; }
  }

  const templates = (templateUsage || []).map(/** Build a result with template_id, name, count. */ r => {
    const p = parsePayload(r);
    return { template_id: p.template_id, name: p.name || p.template_id, count: r.count };
  });

  const plugins = (pluginInstalls || []).map(/** Build a result with plugin_id, name, count. */ r => {
    const p = parsePayload(r);
    return { plugin_id: p.plugin_id || p.registry_id, name: p.name || p.plugin_id, count: r.count };
  });

  const cohorts = await computeCohortRetention();

  let realtime = { connections: 0, rooms: 0, users: 0 };
  if (global.wsRelay && typeof global.wsRelay.getStats === 'function') {
    realtime = global.wsRelay.getStats();
  }

  return {
    range: { from, to },
    active_users: { dau, wau, mau },
    signups_per_day: signups,
    files_per_day: filesPerDay,
    storage: {
      assets_bytes: assetB,
      canvas_bytes: canvasBytes,
      total_bytes: assetB + canvasBytes,
    },
    teams: {
      created_in_range: Number(teamCount?.n || 0),
      total: Number(totals[2]?.n || 0),
      avg_members_per_team: Math.round(Number(teamMemberAvg?.avg || 0) * 10) / 10,
    },
    comments: {
      per_day: commentWeeks || [],
      total: Number(totals[3]?.n || 0),
    },
    shares: {
      views_in_range: Number(shareViews?.views || 0),
    },
    deploy: {
      by_status: deployStats || [],
      success_rate: deployRate,
      total: deployTotal,
    },
    waitlist: waitlist || [],
    template_usage: templates,
    plugin_installs: plugins,
    realtime,
    geography: (geoRows || []).map(/** Build a result with country, code, count. */ r => ({
      country: r.country === 'ZZ' ? 'Unknown' : r.country,
      code: r.country,
      count: r.count,
    })),
    cohort_retention: cohorts,
    totals: {
      users: Number(totals[0]?.n || 0),
      files: Number(totals[1]?.n || 0),
      teams: Number(totals[2]?.n || 0),
      comments: Number(totals[3]?.n || 0),
    },
  };
}

/** Compute cohort retention. Returns out. Accesses database state. */
async function computeCohortRetention() {
  const users = await db.all(
    `SELECT id, SUBSTRING(created_at, 1, 10) AS signup_day FROM users
     WHERE created_at IS NOT NULL ORDER BY created_at DESC LIMIT 500`
  );
  if (!users.length) return [];

  const byWeek = {};
  for (const u of users) {
    const d = new Date(u.signup_day + 'T00:00:00Z');
    const weekStart = new Date(d);
    weekStart.setUTCDate(d.getUTCDate() - d.getUTCDay());
    const key = weekStart.toISOString().slice(0, 10);
    if (!byWeek[key]) byWeek[key] = [];
    byWeek[key].push(u.id);
  }

  const weeks = Object.keys(byWeek).sort().slice(-8);
  const out   = [];

  for (const week of weeks) {
    const ids = byWeek[week];
    if (!ids.length) continue;
    const placeholders = ids.map(/** Build the formatted text. */ () => '?').join(',');

    const week1Start = new Date(week + 'T00:00:00Z');
    week1Start.setUTCDate(week1Start.getUTCDate() + 7);
    const week1End = new Date(week1Start);
    week1End.setUTCDate(week1End.getUTCDate() + 7);
    const week4Start = new Date(week + 'T00:00:00Z');
    week4Start.setUTCDate(week4Start.getUTCDate() + 28);
    const week4End = new Date(week4Start);
    week4End.setUTCDate(week4End.getUTCDate() + 7);

    const fmt = /** Compute fmt. Returns the transformed text. */ dt => dt.toISOString().replace('T', ' ').replace('Z', '');

    const w1 = await db.get(
      `SELECT COUNT(DISTINCT uid)::int AS n FROM (
         SELECT user_id AS uid FROM sessions WHERE user_id IN (${placeholders})
           AND created_at >= ? AND created_at < ?
         UNION
         SELECT owner_id AS uid FROM files WHERE owner_id IN (${placeholders})
           AND last_opened >= ? AND last_opened < ?
       ) t`,
      [...ids, fmt(week1Start), fmt(week1End), ...ids, fmt(week1Start), fmt(week1End)]
    );

    const w4 = await db.get(
      `SELECT COUNT(DISTINCT uid)::int AS n FROM (
         SELECT user_id AS uid FROM sessions WHERE user_id IN (${placeholders})
           AND created_at >= ? AND created_at < ?
         UNION
         SELECT owner_id AS uid FROM files WHERE owner_id IN (${placeholders})
           AND last_opened >= ? AND last_opened < ?
       ) t`,
      [...ids, fmt(week4Start), fmt(week4End), ...ids, fmt(week4Start), fmt(week4End)]
    );

    const size = ids.length;
    out.push({
      cohort_week: week,
      size,
      week1_retained: Number(w1?.n || 0),
      week1_rate: Math.round((Number(w1?.n || 0) / size) * 100),
      week4_retained: Number(w4?.n || 0),
      week4_rate: Math.round((Number(w4?.n || 0) / size) * 100),
    });
  }

  return out;
}

module.exports = { recordEvent, detectCountry, getAdminAnalytics, parseRange };
