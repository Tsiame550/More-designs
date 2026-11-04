/**
 * readlyReader.js — Reader library, feed, search, progress (server-side)
 */

'use strict';

const { v4: uuidv4 } = require('uuid');
const db = require('./db');
const { findEditionBySlugs, readSnapshot, formatEdition } = require('./editions');
const taste = require('./readlyTaste');

/** Read the current time for readly reader. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Compute slug to title. Returns the result of String.split.filter.map.join. */
function slugToTitle(slug) {
  return String(slug || '')
    .split('-').filter(Boolean)
    .map(/** Combine w.char at.to upper case and w.slice. */ function (w) { return w.charAt(0).toUpperCase() + w.slice(1); })
    .join(' ');
}

/** Compute readly origin. Returns the result of replace. */
function readlyOrigin() {
  return (process.env.READLY_ORIGIN || 'http://localhost:5174').replace(/\/$/, '');
}

const TOPIC_LABELS = [
  'Tech', 'Business', 'Politics', 'Sports', 'Fashion', 'Science',
  'Culture', 'Health', 'Finance', 'Design', 'Food', 'Travel',
];

const CATEGORY_KEYWORDS = {
  tech: ['tech', 'gadget', 'software', 'digital', 'ai', 'startup', 'code', 'cyber'],
  business: ['business', 'ceo', 'market', 'corporate', 'enterprise', 'commerce'],
  politics: ['politics', 'election', 'government', 'policy', 'senate', 'parliament'],
  sports: ['sport', 'football', 'basketball', 'soccer', 'athlete', 'league', 'nba', 'nfl'],
  fashion: ['fashion', 'style', 'vogue', 'beauty', 'runway', 'luxury'],
  science: ['science', 'research', 'space', 'biology', 'physics', 'climate'],
  culture: ['culture', 'art', 'music', 'film', 'book', 'theatre', 'entertainment'],
  health: ['health', 'wellness', 'medical', 'fitness', 'nutrition', 'mind'],
  finance: ['finance', 'money', 'invest', 'stock', 'economy', 'bank', 'crypto'],
  design: ['design', 'graphic', 'architecture', 'creative', 'ux', 'visual'],
  food: ['food', 'recipe', 'cuisine', 'restaurant', 'chef', 'dining'],
  travel: ['travel', 'destination', 'tourism', 'hotel', 'adventure', 'city'],
};

/** Compute topic to key. Returns the result of String.trim.toLowerCase. */
function topicToKey(topic) {
  return String(topic || '').trim().toLowerCase();
}

/** Compute infer categories. Returns the value selected by the condition. */
function inferCategories(slug, title) {
  const hay = normalizeSearch((slug || '') + ' ' + (title || ''));
  const found = [];
  Object.keys(CATEGORY_KEYWORDS).forEach(/** Apply words.some and key.charAt.toUpperCase to this entry. */ function (key) {
    const words = CATEGORY_KEYWORDS[key];
    if (words.some(/** Check hay.index of against 0. */ function (w) { return hay.indexOf(w) >= 0; })) {
      const label = key.charAt(0).toUpperCase() + key.slice(1);
      if (TOPIC_LABELS.indexOf(label) >= 0 && found.indexOf(label) < 0) found.push(label);
    }
  });
  return found.length ? found : ['Culture'];
}

/** Read publication categories. Returns inferred. Accesses database state. */
async function getPublicationCategories(slug, title) {
  const row = await db.get(
    `SELECT categories FROM readly_publication_meta WHERE publication_slug = ?`,
    [slug]
  );
  if (row && row.categories) {
    try {
      const parsed = JSON.parse(row.categories);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch (_) {}
  }
  const inferred = inferCategories(slug, title);
  await db.run(
    `INSERT INTO readly_publication_meta (publication_slug, categories, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT (publication_slug) DO UPDATE SET categories = EXCLUDED.categories, updated_at = EXCLUDED.updated_at`,
    [slug, JSON.stringify(inferred), now()]
  );
  return inferred;
}

/** Set publication categories. Returns list. Accesses database state. */
async function setPublicationCategories(slug, categories) {
  const list = Array.isArray(categories) ? categories.slice(0, 6) : [];
  await db.run(
    `INSERT INTO readly_publication_meta (publication_slug, categories, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT (publication_slug) DO UPDATE SET categories = EXCLUDED.categories, updated_at = EXCLUDED.updated_at`,
    [slug, JSON.stringify(list), now()]
  );
  return list;
}

/** Compute edition urls. Returns an object containing hub_url, read_url. */
function editionUrls(pub, editionSlug) {
  const base = readlyOrigin();
  return {
    hub_url: `${base}/p/${encodeURIComponent(pub)}`,
    read_url: `${base}/read/${encodeURIComponent(pub)}/${encodeURIComponent(editionSlug)}`,
  };
}

/** Format progress row. Returns an object containing edition_id, publication_slug, edition_slug, title, pub_title, progress. */
function formatProgressRow(row, edition) {
  const urls = editionUrls(row.publication_slug, row.edition_slug);
  const title = edition?.title || row.edition_title || slugToTitle(row.edition_slug);
  return {
    edition_id: row.edition_id,
    publication_slug: row.publication_slug,
    edition_slug: row.edition_slug,
    title,
    pub_title: slugToTitle(row.publication_slug),
    progress: row.progress_pct || 0,
    page_index: row.page_index || 0,
    updated_at: row.updated_at,
    url: urls.read_url,
    hub_url: urls.hub_url,
  };
}

/** Resolve edition. Returns the result of findEditionBySlugs. */
async function resolveEdition(pub, editionSlug) {
  return findEditionBySlugs(pub, editionSlug);
}

/** Compute upsert progress. Returns the result of getProgressItem. Accesses database state. */
async function upsertProgress(userId, pub, editionSlug, data) {
  const edition = await resolveEdition(pub, editionSlug);
  if (!edition) throw new Error('Edition not found');

  const existing = await db.get(
    `SELECT id, progress_pct FROM readly_reading_progress WHERE user_id = ? AND edition_id = ?`,
    [userId, edition.id]
  );
  const prevProgress = existing ? existing.progress_pct : 0;
  const ts = now();
  const progress = Math.min(1, Math.max(0, Number(data.progress_pct ?? data.progress) || 0));
  const pageIndex = parseInt(data.page_index, 10) || 0;
  const completed = progress >= 0.98 ? ts : null;

  if (existing) {
    await db.run(
      `UPDATE readly_reading_progress SET progress_pct = ?, page_index = ?, updated_at = ?, completed_at = COALESCE(?, completed_at)
       WHERE id = ?`,
      [progress, pageIndex, ts, completed, existing.id]
    );
  } else {
    await db.run(
      `INSERT INTO readly_reading_progress
       (id, user_id, edition_id, publication_slug, edition_slug, progress_pct, page_index, started_at, updated_at, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [uuidv4(), userId, edition.id, pub, editionSlug, progress, pageIndex, ts, ts, completed]
    );
    await recordHistory(userId, edition, { duration_sec: data.duration_sec });
  }

  if (progress >= 0.98 && existing) {
    await recordHistory(userId, edition, { duration_sec: data.duration_sec });
  }

  const categories = await getPublicationCategories(pub, edition.title || slugToTitle(pub));
  await taste.recordProgressSignals(userId, pub, editionSlug, categories, prevProgress, progress);

  return getProgressItem(userId, edition.id);
}

/** Read progress item. Returns the value selected by the condition. Accesses database state. */
async function getProgressItem(userId, editionId) {
  const row = await db.get(
    `SELECT p.*, e.title AS edition_title FROM readly_reading_progress p
     LEFT JOIN publication_editions e ON e.id = p.edition_id
     WHERE p.user_id = ? AND p.edition_id = ?`,
    [userId, editionId]
  );
  return row ? formatProgressRow(row, { title: row.edition_title }) : null;
}

/** Read continue reading. Returns a derived array. Accesses database state. */
async function getContinueReading(userId, limit) {
  const rows = await db.all(
    `SELECT p.*, e.title AS edition_title FROM readly_reading_progress p
     LEFT JOIN publication_editions e ON e.id = p.edition_id
     WHERE p.user_id = ? AND (p.completed_at IS NULL OR p.progress_pct < 0.98)
     ORDER BY p.updated_at DESC LIMIT ?`,
    [userId, limit || 12]
  );
  return rows.map(/** Format progress row. */ function (r) { return formatProgressRow(r, { title: r.edition_title }); });
}

/** Record history. Accesses database state. */
async function recordHistory(userId, edition, opts) {
  opts = opts || {};
  await db.run(
    `INSERT INTO readly_read_history (id, user_id, edition_id, publication_slug, edition_slug, edition_title, read_at, duration_sec)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      uuidv4(), userId, edition.id, edition.publication_slug, edition.edition_slug,
      edition.title || '', now(), opts.duration_sec || null,
    ]
  );
}

/** Read history. Returns a derived array. Accesses database state. */
async function getHistory(userId, limit) {
  const rows = await db.all(
    `SELECT h.*, e.title AS edition_title FROM readly_read_history h
     LEFT JOIN publication_editions e ON e.id = h.edition_id
     WHERE h.user_id = ? ORDER BY h.read_at DESC LIMIT ?`,
    [userId, limit || 50]
  );
  return rows.map(/** Build a result with edition_id, publication_slug, edition_slug, title, read_at, url. */ function (r) {
    const urls = editionUrls(r.publication_slug, r.edition_slug);
    return {
      edition_id: r.edition_id,
      publication_slug: r.publication_slug,
      edition_slug: r.edition_slug,
      title: r.edition_title || slugToTitle(r.edition_slug),
      read_at: r.read_at,
      url: urls.read_url,
    };
  });
}

/** Read saves. Returns a derived array. Accesses database state. */
async function getSaves(userId) {
  const rows = await db.all(
    `SELECT s.*, e.title AS edition_title FROM readly_saves s
     LEFT JOIN publication_editions e ON e.id = s.edition_id
     WHERE s.user_id = ? ORDER BY s.created_at DESC`,
    [userId]
  );
  return rows.map(/** Build a result with edition_id, publication_slug, edition_slug, title, saved_at, url. */ function (r) {
    const urls = editionUrls(r.publication_slug, r.edition_slug);
    return {
      edition_id: r.edition_id,
      publication_slug: r.publication_slug,
      edition_slug: r.edition_slug,
      title: r.edition_title || slugToTitle(r.edition_slug),
      saved_at: r.created_at,
      url: urls.read_url,
    };
  });
}

/** Toggle save. Returns an object containing saved. Accesses database state. */
async function toggleSave(userId, pub, editionSlug) {
  const edition = await resolveEdition(pub, editionSlug);
  if (!edition) throw new Error('Edition not found');
  const existing = await db.get(
    `SELECT id FROM readly_saves WHERE user_id = ? AND edition_id = ?`,
    [userId, edition.id]
  );
  if (existing) {
    await db.run(`DELETE FROM readly_saves WHERE id = ?`, [existing.id]);
    const categories = await getPublicationCategories(pub, edition.title || '');
    await taste.recordSaveSignal(userId, pub, editionSlug, categories, false);
    return { saved: false };
  }
  await db.run(
    `INSERT INTO readly_saves (id, user_id, edition_id, publication_slug, edition_slug, edition_title, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [uuidv4(), userId, edition.id, pub, editionSlug, edition.title || '', now()]
  );
  const categories = await getPublicationCategories(pub, edition.title || '');
  await taste.recordSaveSignal(userId, pub, editionSlug, categories, true);
  return { saved: true };
}

/** Check whether saved. Accesses database state. */
async function isSaved(userId, editionId) {
  const row = await db.get(
    `SELECT id FROM readly_saves WHERE user_id = ? AND edition_id = ?`,
    [userId, editionId]
  );
  return !!row;
}

/** Read follows. Returns a derived array. Accesses database state. */
async function getFollows(userId) {
  const rows = await db.all(
    `SELECT publication_slug, created_at FROM readly_follows WHERE user_id = ? ORDER BY created_at DESC`,
    [userId]
  );
  return rows.map(/** Select r.publication slug. */ function (r) { return r.publication_slug; });
}

/** Toggle follow. Returns an object containing following. Accesses database state. */
async function toggleFollow(userId, publicationSlug) {
  const slug = String(publicationSlug || '').trim();
  if (!slug) throw new Error('publication_slug required');
  const existing = await db.get(
    `SELECT id FROM readly_follows WHERE user_id = ? AND publication_slug = ?`,
    [userId, slug]
  );
  if (existing) {
    await db.run(`DELETE FROM readly_follows WHERE id = ?`, [existing.id]);
    const categories = await getPublicationCategories(slug, slugToTitle(slug));
    await taste.recordFollowSignal(userId, slug, categories, false);
    return { following: false };
  }
  await db.run(
    `INSERT INTO readly_follows (id, user_id, publication_slug, created_at) VALUES (?, ?, ?, ?)`,
    [uuidv4(), userId, slug, now()]
  );
  const categories = await getPublicationCategories(slug, slugToTitle(slug));
  await taste.recordFollowSignal(userId, slug, categories, true);
  return { following: true };
}

/** Read interests. Returns a derived array. Accesses database state. */
async function getInterests(userId) {
  const rows = await db.all(
    `SELECT topic FROM readly_interests WHERE user_id = ? ORDER BY created_at ASC`,
    [userId]
  );
  return rows.map(/** Select r.topic. */ function (r) { return r.topic; });
}

/** Set interests. Returns the result of getInterests. Accesses database state. */
async function setInterests(userId, topics) {
  await db.run(`DELETE FROM readly_interests WHERE user_id = ?`, [userId]);
  const list = Array.isArray(topics) ? topics.slice(0, 12) : [];
  for (const topic of list) {
    const t = String(topic || '').trim();
    if (!t) continue;
    await db.run(
      `INSERT INTO readly_interests (id, user_id, topic, created_at) VALUES (?, ?, ?, ?)`,
      [uuidv4(), userId, t, now()]
    );
  }
  await taste.recordInterestSignals(userId, list);
  return getInterests(userId);
}

/** Add recent search. Returns the result of getRecentSearches. Accesses database state. */
async function addRecentSearch(userId, query) {
  const q = String(query || '').trim();
  if (!q) return [];
  const existing = await db.get(
    `SELECT id FROM readly_recent_searches WHERE user_id = ? AND query = ?`,
    [userId, q]
  );
  if (existing) {
    await db.run(`UPDATE readly_recent_searches SET created_at = ? WHERE id = ?`, [now(), existing.id]);
  } else {
    await db.run(
      `INSERT INTO readly_recent_searches (id, user_id, query, created_at) VALUES (?, ?, ?, ?)`,
      [uuidv4(), userId, q, now()]
    );
  }
  await db.run(
    `DELETE FROM readly_recent_searches WHERE id IN (
       SELECT id FROM readly_recent_searches WHERE user_id = ? ORDER BY created_at DESC OFFSET 8
     )`,
    [userId]
  );
  return getRecentSearches(userId);
}

/** Read recent searches. Returns a derived array. Accesses database state. */
async function getRecentSearches(userId) {
  const rows = await db.all(
    `SELECT query FROM readly_recent_searches WHERE user_id = ? ORDER BY created_at DESC LIMIT 8`,
    [userId]
  );
  return rows.map(/** Select r.query. */ function (r) { return r.query; });
}

/** Read reader prefs. Returns an object containing font_scale, dark_mode, spacing, email_digest. Accesses database state. */
async function getReaderPrefs(userId) {
  const row = await db.get(`SELECT * FROM readly_reader_prefs WHERE user_id = ?`, [userId]);
  if (!row) return { font_scale: 1, dark_mode: false, spacing: 'normal', email_digest: false };
  return {
    font_scale: row.font_scale || 1,
    dark_mode: !!row.dark_mode,
    spacing: row.spacing || 'normal',
    email_digest: !!row.email_digest,
  };
}

/** Set reader prefs. Returns the result of getReaderPrefs. Accesses database state. */
async function setReaderPrefs(userId, prefs) {
  const ts = now();
  const existing = await db.get(`SELECT user_id FROM readly_reader_prefs WHERE user_id = ?`, [userId]);
  const fontScale = Math.min(1.4, Math.max(0.85, Number(prefs.font_scale) || 1));
  const dark = prefs.dark_mode ? 1 : 0;
  const digest = prefs.email_digest ? 1 : 0;
  const spacing = prefs.spacing || 'normal';
  if (existing) {
    await db.run(
      `UPDATE readly_reader_prefs SET font_scale = ?, dark_mode = ?, spacing = ?, email_digest = ?, updated_at = ? WHERE user_id = ?`,
      [fontScale, dark, spacing, digest, ts, userId]
    );
  } else {
    await db.run(
      `INSERT INTO readly_reader_prefs (user_id, font_scale, dark_mode, spacing, email_digest, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, fontScale, dark, spacing, digest, ts]
    );
  }
  return getReaderPrefs(userId);
}

/** Normalize search. Returns the result of String.toLowerCase.replace.replace.trim. */
function normalizeSearch(q) {
  return String(q || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Compute search editions. Returns a derived array. Accesses database state. */
async function searchEditions(opts) {
  opts = opts || {};
  const q = normalizeSearch(opts.query);
  let sql = `SELECT e.* FROM publication_editions e WHERE e.status = 'published'`;
  const params = [];

  if (opts.period === 'today') {
    sql += ` AND e.published_at >= ?`;
    const day = new Date(); day.setUTCHours(0, 0, 0, 0);
    params.push(day.toISOString().replace('T', ' ').replace('Z', '').slice(0, 19));
  } else if (opts.period === 'week') {
    sql += ` AND e.published_at >= ?`;
    const week = new Date(Date.now() - 7 * 86400000);
    params.push(week.toISOString().replace('T', ' ').replace('Z', '').slice(0, 19));
  }

  if (q) {
    const like = '%' + q.split(' ').join('%') + '%';
    sql += ` AND (LOWER(e.title) LIKE ? OR LOWER(e.publication_slug) LIKE ? OR LOWER(e.edition_slug) LIKE ?)`;
    params.push(like, like, like);
  }

  if (opts.sort === 'views') sql += ` ORDER BY e.view_count DESC, e.published_at DESC`;
  else sql += ` ORDER BY e.published_at DESC`;

  sql += ` LIMIT ?`;
  params.push(Math.min(parseInt(opts.limit, 10) || 60, 100));

  const rows = await db.all(sql, params);
  return rows.map(/** Compute assign. */ function (r) {
    const urls = editionUrls(r.publication_slug, r.edition_slug);
    return Object.assign(formatEdition(r), urls);
  });
}

/** Compute search publications. Returns the result of Object.values. */
async function searchPublications(opts) {
  const editions = await searchEditions(opts);
  const byPub = {};
  editions.forEach(/** Update byPub, byPub.edition_count, byPub.total_views from editions. */ function (e) {
    if (!byPub[e.publication_slug]) {
      byPub[e.publication_slug] = {
        publication_slug: e.publication_slug,
        title: slugToTitle(e.publication_slug),
        edition_count: 0,
        latest_published_at: e.published_at,
        total_views: 0,
        hub_url: editionUrls(e.publication_slug, e.edition_slug).hub_url,
      };
    }
    byPub[e.publication_slug].edition_count += 1;
    byPub[e.publication_slug].total_views += e.view_count || 0;
  });
  return Object.values(byPub);
}

/** Read catalog publications. Returns pubs. Accesses database state. */
async function getCatalogPublications() {
  const rows = await db.all(
    `SELECT publication_slug, COUNT(*)::int AS edition_count, MAX(published_at) AS latest_published_at,
            COALESCE(SUM(view_count), 0)::int AS total_views
     FROM publication_editions WHERE status = 'published'
     GROUP BY publication_slug ORDER BY MAX(published_at) DESC LIMIT 200`
  );
  const pubs = [];
  for (const r of rows) {
    const title = slugToTitle(r.publication_slug);
    const categories = await getPublicationCategories(r.publication_slug, title);
    pubs.push({
      publication_slug: r.publication_slug,
      title,
      edition_count: r.edition_count || 0,
      latest_published_at: r.latest_published_at,
      total_views: r.total_views || 0,
      categories,
      hub_url: `${readlyOrigin()}/p/${encodeURIComponent(r.publication_slug)}`,
    });
  }
  return pubs;
}

/** Compute interest match score. Returns score. */
function interestMatchScore(pub, interests) {
  if (!interests || !interests.length) return 0;
  const cats = (pub.categories || []).map(topicToKey);
  const hay = normalizeSearch(pub.title + ' ' + pub.publication_slug);
  let score = 0;
  interests.forEach(/** Update score from interests. */ function (topic) {
    const t = topicToKey(topic);
    if (!t) return;
    if (cats.indexOf(t) >= 0) score += 6;
    if (hay.indexOf(t) >= 0) score += 2;
  });
  return score;
}

/** Compute category overlap. Returns n. */
function categoryOverlap(catsA, catsB) {
  const a = (catsA || []).map(topicToKey);
  const b = (catsB || []).map(topicToKey);
  let n = 0;
  a.forEach(/** Apply b.indexOf to this entry. */ function (c) { if (b.indexOf(c) >= 0) n += 1; });
  return n;
}

/** Read reading profile. Returns an object containing topPubs, pubCounts. */
async function getReadingProfile(userId) {
  const history = await getHistory(userId, 40);
  const pubCounts = {};
  const catCounts = {};
  history.forEach(/** Update pubCounts from history. */ function (h) {
    pubCounts[h.publication_slug] = (pubCounts[h.publication_slug] || 0) + 1;
  });
  const topPubs = Object.keys(pubCounts).sort(/** Compare pub counts.b with pub counts.a. */ function (a, b) { return pubCounts[b] - pubCounts[a]; }).slice(0, 5);
  return { topPubs, pubCounts };
}

/** Read editor picks. Returns a derived array. Accesses database state. */
async function getEditorPicks(pubs) {
  const rows = await db.all(
    `SELECT publication_slug, sort_order FROM readly_editor_picks ORDER BY sort_order ASC, created_at DESC LIMIT 12`
  );
  if (!rows.length) {
    const seed = pubs.slice().sort(/** Compute locale compare. */ function (a, b) {
      return String(b.latest_published_at || '').localeCompare(String(a.latest_published_at || ''));
    }).slice(0, 6);
    for (let i = 0; i < seed.length; i++) {
      await db.run(
        `INSERT INTO readly_editor_picks (publication_slug, sort_order, created_at) VALUES (?, ?, ?)
         ON CONFLICT (publication_slug) DO NOTHING`,
        [seed[i].publication_slug, i, now()]
      );
    }
    return seed;
  }
  const bySlug = {};
  pubs.forEach(/** Update bySlug from pubs. */ function (p) { bySlug[p.publication_slug] = p; });
  return rows.map(/** Select by slug. */ function (r) { return bySlug[r.publication_slug]; }).filter(Boolean);
}

/** Read because you read. Returns rails. */
async function getBecauseYouRead(userId, pubs) {
  if (!userId) return [];
  const tasteProfile = await taste.getTasteProfile(userId);
  const sourceSlugs = tasteProfile.top_publications.map(/** Select x.publication slug. */ function (x) { return x.publication_slug; });
  const profile = sourceSlugs.length
    ? { topPubs: sourceSlugs }
    : await getReadingProfile(userId);
  if (!profile.topPubs.length) return [];

  const bySlug = {};
  pubs.forEach(/** Update bySlug from pubs. */ function (p) { bySlug[p.publication_slug] = p; });

  const rails = [];
  for (const sourceSlug of profile.topPubs.slice(0, 3)) {
    const source = bySlug[sourceSlug];
    if (!source) continue;
    const similar = taste.rankPublicationsByTaste(
      pubs.filter(/** Exclude matching p.publication slug and source slug and check profile.top pubs.index of against 0. */ function (p) {
        return p.publication_slug !== sourceSlug && profile.topPubs.indexOf(p.publication_slug) < 0;
      }),
      tasteProfile,
      { penalizeSlugs: profile.topPubs }
    ).filter(/** Check category overlap against 0 or check p.taste score against 3. */ function (p) {
      return categoryOverlap(source.categories, p.categories) > 0 || p.taste_score >= 3;
    }).slice(0, 6);
    if (!similar.length) continue;
    rails.push({
      source_slug: sourceSlug,
      source_title: source.title,
      publications: similar,
    });
  }
  return rails;
}

/** Read recommendations. Returns the result of scored.filter.slice. Accesses database state. */
async function getRecommendations(userId) {
  if (!userId) return [];
  const interests = await getInterests(userId);
  const follows = await getFollows(userId);
  const tasteProfile = await taste.getTasteProfile(userId);
  const editorSlugs = (await db.all(`SELECT publication_slug FROM readly_editor_picks`)).map(/** Select r.publication slug. */ function (r) {
    return r.publication_slug;
  });
  const pubs = await getCatalogPublications();
  const knownSlugs = tasteProfile.top_publications.map(/** Select x.publication slug. */ function (x) { return x.publication_slug; });

  const scored = taste.rankPublicationsByTaste(pubs, tasteProfile, {
    interests: interests,
    follows: follows,
    penalizeSlugs: knownSlugs,
  }).map(/** Compute assign. */ function (p) {
    let score = p.taste_score;
    if (editorSlugs.indexOf(p.publication_slug) >= 0) score += 4;
    score += interestMatchScore(p, interests) * 0.5;
    return Object.assign({ score: score }, p);
  });
  return scored.filter(/** Check p.score against 1. */ function (p) { return p.score > 1; }).slice(0, 12);
}

/** Read feed. Returns an object containing continue_reading, trending, new_this_week, following, editor_picks, recommendations. */
async function getFeed(userId) {
  const pubs = await getCatalogPublications();
  const trending = pubs.slice().sort(/** Complete pubs.slice.sort. */ function (a, b) { return (b.total_views || 0) - (a.total_views || 0); }).slice(0, 8);
  const newest = pubs.slice().sort(/** Compute locale compare. */ function (a, b) {
    return String(b.latest_published_at || '').localeCompare(String(a.latest_published_at || ''));
  }).slice(0, 8);

  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().replace('T', ' ').slice(0, 19);
  const newThisWeek = pubs.filter(/** Complete pubs.filter. */ function (p) {
    return p.latest_published_at && p.latest_published_at >= weekAgo;
  }).slice(0, 8);

  let continueReading = [];
  let following = [];
  let recommendations = [];
  let becauseYouRead = [];
  let favoriteReads = [];
  let tasteSummary = null;
  let brief = trending.slice(0, 5);
  const editorPicks = await getEditorPicks(pubs);

  if (userId) {
    continueReading = await getContinueReading(userId, 8);
    const follows = await getFollows(userId);
    following = pubs.filter(/** Check follows.index of against 0. */ function (p) { return follows.indexOf(p.publication_slug) >= 0; }).slice(0, 8);
    recommendations = await getRecommendations(userId);
    becauseYouRead = await getBecauseYouRead(userId, pubs);
    const fav = await taste.getFavoriteReads(userId, pubs, 8);
    favoriteReads = fav.items || [];
    tasteSummary = fav.taste;
    const interests = await getInterests(userId);
    if (interests.length) {
      const interestPubs = pubs.filter(/** Check interest match score against 6. */ function (p) { return interestMatchScore(p, interests) >= 6; }).slice(0, 5);
      brief = interestPubs.length ? interestPubs : (following.length ? following : trending).slice(0, 5);
    } else {
      brief = (following.length ? following : trending).slice(0, 5);
    }
  }

  return {
    continue_reading: continueReading,
    trending,
    new_this_week: newThisWeek.length ? newThisWeek : newest.slice(0, 6),
    following,
    editor_picks: editorPicks.length ? editorPicks : newest.slice(0, 6),
    recommendations,
    because_you_read: becauseYouRead,
    favorite_reads: favoriteReads,
    taste: tasteSummary,
    brief,
  };
}

/** Import local data. Returns an object containing ok, imported. Accesses database state. */
async function importLocalData(userId, data) {
  data = data || {};
  const imported = { interests: 0, follows: 0, saves: 0, progress: 0, searches: 0, prefs: false };

  if (Array.isArray(data.interests) && data.interests.length) {
    const existing = await getInterests(userId);
    if (!existing.length) {
      await setInterests(userId, data.interests);
      imported.interests = data.interests.length;
    }
  }

  if (Array.isArray(data.follows)) {
    for (const slug of data.follows) {
      const s = String(slug || '').trim();
      if (!s) continue;
      const row = await db.get(
        `SELECT id FROM readly_follows WHERE user_id = ? AND publication_slug = ?`,
        [userId, s]
      );
      if (!row) {
        await db.run(
          `INSERT INTO readly_follows (id, user_id, publication_slug, created_at) VALUES (?, ?, ?, ?)`,
          [uuidv4(), userId, s, now()]
        );
        imported.follows += 1;
      }
    }
  }

  if (Array.isArray(data.saves)) {
    for (const item of data.saves) {
      const pub = item.pub || item.publication_slug;
      const edition = item.edition || item.edition_slug;
      if (!pub || !edition) continue;
      try {
        const editionRow = await resolveEdition(pub, edition);
        if (!editionRow) continue;
        const row = await db.get(
          `SELECT id FROM readly_saves WHERE user_id = ? AND edition_id = ?`,
          [userId, editionRow.id]
        );
        if (!row) {
          await db.run(
            `INSERT INTO readly_saves (id, user_id, edition_id, publication_slug, edition_slug, edition_title, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [uuidv4(), userId, editionRow.id, pub, edition, editionRow.title || '', now()]
          );
          imported.saves += 1;
        }
      } catch (_) {}
    }
  }

  if (Array.isArray(data.progress)) {
    for (const item of data.progress) {
      const pub = item.pub || item.publication_slug;
      const edition = item.edition || item.edition_slug;
      if (!pub || !edition) continue;
      try {
        const existing = await resolveEdition(pub, edition);
        if (!existing) continue;
        const row = await db.get(
          `SELECT id FROM readly_reading_progress WHERE user_id = ? AND edition_id = ?`,
          [userId, existing.id]
        );
        if (!row) {
          await upsertProgress(userId, pub, edition, {
            progress_pct: item.progress || item.progress_pct || 0.12,
          });
          imported.progress += 1;
        }
      } catch (_) {}
    }
  }

  if (Array.isArray(data.searches)) {
    for (const q of data.searches) {
      if (String(q || '').trim()) {
        await addRecentSearch(userId, q);
        imported.searches += 1;
      }
    }
  }

  if (data.prefs && typeof data.prefs === 'object') {
    const existing = await db.get(`SELECT user_id FROM readly_reader_prefs WHERE user_id = ?`, [userId]);
    if (!existing) {
      await setReaderPrefs(userId, {
        font_scale: data.prefs.fontScale || data.prefs.font_scale || 1,
        dark_mode: !!(data.prefs.dark || data.prefs.dark_mode),
        email_digest: false,
      });
      imported.prefs = true;
    }
  }

  return { ok: true, imported };
}

/** Compute extract plain text. Returns the result of text.slice. */
function extractPlainText(canvas, maxChars) {
  if (!canvas) return '';
  const parts = [];
  /** Walk blocks. */
  function walk(blocks) {
    (blocks || []).forEach(/** Apply String and walk to this entry. */ function (b) {
      if (b.text) parts.push(String(b.text));
      if (b.blocks) walk(b.blocks);
      if (b.children) walk(b.children);
    });
  }
  (canvas.pages || []).forEach(/** Apply walk to this entry. */ function (p) { walk(p.blocks); });
  const text = parts.join('\n').replace(/\s+/g, ' ').trim();
  return text.slice(0, maxChars || 12000);
}

/** Read edition plain text. Returns an object containing edition, text. */
async function getEditionPlainText(pub, editionSlug) {
  const edition = await resolveEdition(pub, editionSlug);
  if (!edition) return null;
  const canvas = await readSnapshot(edition.id);
  return { edition: formatEdition(edition), text: extractPlainText(canvas) };
}

module.exports = {
  upsertProgress,
  getContinueReading,
  getHistory,
  recordHistory,
  getSaves,
  toggleSave,
  isSaved,
  getFollows,
  toggleFollow,
  getInterests,
  setInterests,
  addRecentSearch,
  getRecentSearches,
  getReaderPrefs,
  setReaderPrefs,
  searchEditions,
  searchPublications,
  getCatalogPublications,
  getFeed,
  getRecommendations,
  getEditionPlainText,
  importLocalData,
  setPublicationCategories,
  getPublicationCategories,
  inferCategories,
  TOPIC_LABELS,
  editionUrls,
  slugToTitle,
  getTasteProfile: taste.getTasteProfile,
  getFavoriteReads: taste.getFavoriteReads,
};

taste.setRebuildHelpers({
  getHistory: getHistory,
  getSaves: getSaves,
  getFollows: getFollows,
  getContinueReading: getContinueReading,
  getInterests: getInterests,
  getPublicationCategories: getPublicationCategories,
});
