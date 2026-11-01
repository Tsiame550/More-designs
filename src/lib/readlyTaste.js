/**
 * readlyTaste.js — learns each reader's favorite topics & publications from behavior
 */

'use strict';

const { v4: uuidv4 } = require('uuid');
const db = require('./db');

const DECAY = 0.94;
const MAX_PUB_KEYS = 48;

const SIGNAL_WEIGHTS = {
  read_start: 1,
  progress_25: 1.5,
  progress_50: 2.5,
  progress_75: 3.5,
  progress_finish: 6,
  save: 4,
  unsave: -1,
  follow: 5,
  unfollow: -2,
  interest_set: 2,
};

const PROGRESS_MILESTONES = [
  { key: 'progress_25', at: 0.25 },
  { key: 'progress_50', at: 0.5 },
  { key: 'progress_75', at: 0.75 },
  { key: 'progress_finish', at: 0.98 },
];

function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

function parseJsonMap(raw) {
  if (!raw) return {};
  try {
    const o = JSON.parse(raw);
    return o && typeof o === 'object' ? o : {};
  } catch (_) {
    return {};
  }
}

function pruneTopScores(map, maxKeys) {
  const entries = Object.entries(map || {})
    .filter(function (e) { return e[1] > 0.01; })
    .sort(function (a, b) { return b[1] - a[1]; })
    .slice(0, maxKeys || MAX_PUB_KEYS);
  const out = {};
  entries.forEach(function (e) { out[e[0]] = Math.round(e[1] * 1000) / 1000; });
  return out;
}

function applyWeight(map, key, weight) {
  const prev = map[key] || 0;
  map[key] = prev * DECAY + weight;
}

function distributeCategoryWeight(categories, weight, categoryScores) {
  const cats = (categories || []).filter(Boolean);
  if (!cats.length) return;
  const each = weight / cats.length;
  cats.forEach(function (cat) { applyWeight(categoryScores, cat, each); });
}

async function loadTasteRow(userId) {
  return db.get(`SELECT * FROM readly_reader_taste WHERE user_id = ?`, [userId]);
}

async function saveTasteRow(userId, categoryScores, publicationScores, signalCount) {
  const ts = now();
  const cats = JSON.stringify(pruneTopScores(categoryScores, 20));
  const pubs = JSON.stringify(pruneTopScores(publicationScores, MAX_PUB_KEYS));
  const existing = await loadTasteRow(userId);
  if (existing) {
    await db.run(
      `UPDATE readly_reader_taste SET category_scores = ?, publication_scores = ?, signal_count = ?, updated_at = ? WHERE user_id = ?`,
      [cats, pubs, signalCount, ts, userId]
    );
  } else {
    await db.run(
      `INSERT INTO readly_reader_taste (user_id, category_scores, publication_scores, signal_count, updated_at)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, cats, pubs, signalCount, ts]
    );
  }
}

async function logSignal(userId, signalType, publicationSlug, editionSlug, weight, meta) {
  await db.run(
    `INSERT INTO readly_taste_signals (id, user_id, signal_type, publication_slug, edition_slug, weight, meta, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      uuidv4(), userId, signalType, publicationSlug || '', editionSlug || '',
      weight, JSON.stringify(meta || {}), now(),
    ]
  );
}

async function applySignal(userId, signalType, publicationSlug, categories, editionSlug, meta) {
  const weight = SIGNAL_WEIGHTS[signalType];
  if (!weight || !userId || !publicationSlug) return null;

  const row = await loadTasteRow(userId);
  const categoryScores = parseJsonMap(row && row.category_scores);
  const publicationScores = parseJsonMap(row && row.publication_scores);
  let signalCount = (row && row.signal_count) || 0;

  applyWeight(publicationScores, publicationSlug, weight);
  distributeCategoryWeight(categories, weight, categoryScores);

  signalCount += 1;
  await saveTasteRow(userId, categoryScores, publicationScores, signalCount);
  await logSignal(userId, signalType, publicationSlug, editionSlug, weight, meta);

  return { category_scores: categoryScores, publication_scores: publicationScores, signal_count: signalCount };
}

function progressMilestonesCrossed(prevProgress, nextProgress) {
  const crossed = [];
  const prev = Number(prevProgress) || 0;
  const next = Number(nextProgress) || 0;
  if (prev < 0.98 && next >= 0.98) {
    crossed.push('progress_finish');
    return crossed;
  }
  PROGRESS_MILESTONES.forEach(function (m) {
    if (m.key === 'progress_finish') return;
    if (prev < m.at && next >= m.at) crossed.push(m.key);
  });
  return crossed;
}

async function recordProgressSignals(userId, pub, editionSlug, categories, prevProgress, nextProgress) {
  const signals = [];
  const prev = Number(prevProgress) || 0;
  const next = Number(nextProgress) || 0;
  if (prev === 0 && next > 0) {
    await applySignal(userId, 'read_start', pub, categories, editionSlug, { progress: next });
    signals.push('read_start');
  }
  const milestones = progressMilestonesCrossed(prev, next);
  for (const type of milestones) {
    await applySignal(userId, type, pub, categories, editionSlug, { progress: next });
    signals.push(type);
  }
  return signals;
}

async function recordSaveSignal(userId, pub, editionSlug, categories, saved) {
  return applySignal(userId, saved ? 'save' : 'unsave', pub, categories, editionSlug, {});
}

async function recordFollowSignal(userId, pub, categories, following) {
  return applySignal(userId, following ? 'follow' : 'unfollow', pub, categories, '', {});
}

async function recordInterestSignals(userId, topics) {
  const row = await loadTasteRow(userId);
  const categoryScores = parseJsonMap(row && row.category_scores);
  const publicationScores = parseJsonMap(row && row.publication_scores);
  let signalCount = (row && row.signal_count) || 0;
  const weight = SIGNAL_WEIGHTS.interest_set;
  (topics || []).forEach(function (topic) {
    if (topic) applyWeight(categoryScores, topic, weight);
  });
  signalCount += 1;
  await saveTasteRow(userId, categoryScores, publicationScores, signalCount);
  return categoryScores;
}

function formatTasteProfile(row) {
  if (!row) {
    return {
      category_scores: {},
      publication_scores: {},
      top_categories: [],
      top_publications: [],
      signal_count: 0,
      confidence: 'new',
    };
  }
  const categoryScores = parseJsonMap(row.category_scores);
  const publicationScores = parseJsonMap(row.publication_scores);
  const topCategories = Object.entries(categoryScores)
    .sort(function (a, b) { return b[1] - a[1]; })
    .slice(0, 6)
    .map(function (e) { return { topic: e[0], score: Math.round(e[1] * 10) / 10 }; });
  const topPublications = Object.entries(publicationScores)
    .sort(function (a, b) { return b[1] - a[1]; })
    .slice(0, 10)
    .map(function (e) { return { publication_slug: e[0], score: Math.round(e[1] * 10) / 10 }; });

  let confidence = 'new';
  const n = row.signal_count || 0;
  if (n >= 25) confidence = 'strong';
  else if (n >= 8) confidence = 'learning';
  else if (n >= 1) confidence = 'early';

  return {
    category_scores: categoryScores,
    publication_scores: publicationScores,
    top_categories: topCategories,
    top_publications: topPublications,
    signal_count: n,
    confidence,
    updated_at: row.updated_at,
  };
}

async function getTasteProfile(userId) {
  let row = await loadTasteRow(userId);
  if (!row || !(row.signal_count > 0)) {
    await rebuildTasteFromBehavior(userId);
    row = await loadTasteRow(userId);
  }
  return formatTasteProfile(row);
}

function scorePublicationForTaste(taste, pub, opts) {
  opts = opts || {};
  const pubScores = taste.publication_scores || {};
  const catScores = taste.category_scores || {};
  let score = pubScores[pub.publication_slug] || 0;

  (pub.categories || []).forEach(function (cat) {
    score += (catScores[cat] || 0) * 1.2;
  });

  if (opts.interests && opts.interests.length) {
    (pub.categories || []).forEach(function (cat) {
      if (opts.interests.indexOf(cat) >= 0) score += 3;
    });
  }

  if (opts.follows && opts.follows.indexOf(pub.publication_slug) >= 0) score += 4;

  if (opts.penalizeSlugs && opts.penalizeSlugs.indexOf(pub.publication_slug) >= 0) score *= 0.35;

  score += Math.min(2, (pub.total_views || 0) / 200);
  return score;
}

function rankPublicationsByTaste(pubs, taste, opts) {
  return pubs.map(function (p) {
    return Object.assign({ taste_score: scorePublicationForTaste(taste, p, opts) }, p);
  }).sort(function (a, b) { return b.taste_score - a.taste_score; });
}

async function getFavoriteReads(userId, pubs, limit) {
  const taste = await getTasteProfile(userId);
  if (!taste.top_publications.length && !taste.top_categories.length) return { items: [], taste: taste };

  const topSlugs = taste.top_publications.map(function (x) { return x.publication_slug; });
  const ranked = rankPublicationsByTaste(pubs, taste, { penalizeSlugs: topSlugs });

  let favorites = ranked.filter(function (p) {
    return p.taste_score >= 2 && topSlugs.indexOf(p.publication_slug) < 0;
  }).slice(0, limit || 8);

  if (favorites.length < 3) {
    favorites = pubs.filter(function (p) { return topSlugs.indexOf(p.publication_slug) >= 0; })
      .slice(0, limit || 8)
      .map(function (p) {
        return Object.assign({
          taste_score: taste.publication_scores[p.publication_slug] || 0,
          is_known_favorite: true,
        }, p);
      });
  }

  return { items: favorites, taste: taste };
}

let _rebuildHelpers = null;

function setRebuildHelpers(helpers) {
  _rebuildHelpers = helpers;
}

async function rebuildTasteFromBehavior(userId) {
  const helpers = _rebuildHelpers || {};
  const getHistory = helpers.getHistory;
  const getSaves = helpers.getSaves;
  const getFollows = helpers.getFollows;
  const getContinueReading = helpers.getContinueReading;
  const getInterests = helpers.getInterests;
  const getPublicationCategories = helpers.getPublicationCategories;
  if (!getHistory) return null;

  const categoryScores = {};
  const publicationScores = {};
  let signalCount = 0;

  function bump(type, pub, categories) {
    const w = SIGNAL_WEIGHTS[type] || 0;
    if (!w || !pub) return;
    applyWeight(publicationScores, pub, w);
    distributeCategoryWeight(categories, w, categoryScores);
    signalCount += 1;
  }

  const interests = getInterests ? await getInterests(userId) : [];
  interests.forEach(function (topic) {
    applyWeight(categoryScores, topic, SIGNAL_WEIGHTS.interest_set);
  });

  const follows = getFollows ? await getFollows(userId) : [];
  for (const slug of follows) {
    const cats = getPublicationCategories ? await getPublicationCategories(slug, '') : [];
    bump('follow', slug, cats);
  }

  const saves = getSaves ? await getSaves(userId) : [];
  for (const s of saves) {
    const cats = getPublicationCategories ? await getPublicationCategories(s.publication_slug, '') : [];
    bump('save', s.publication_slug, cats);
  }

  const progress = getContinueReading ? await getContinueReading(userId, 50) : [];
  for (const item of progress) {
    const cats = getPublicationCategories ? await getPublicationCategories(item.publication_slug, '') : [];
    const p = item.progress || 0;
    bump('read_start', item.publication_slug, cats);
    if (p >= 0.25) bump('progress_25', item.publication_slug, cats);
    if (p >= 0.5) bump('progress_50', item.publication_slug, cats);
    if (p >= 0.75) bump('progress_75', item.publication_slug, cats);
    if (p >= 0.98) bump('progress_finish', item.publication_slug, cats);
  }

  const history = await getHistory(userId, 60);
  const seen = {};
  for (const h of history) {
    if (seen[h.publication_slug]) continue;
    seen[h.publication_slug] = true;
    const cats = getPublicationCategories ? await getPublicationCategories(h.publication_slug, '') : [];
    bump('read_start', h.publication_slug, cats);
  }

  if (signalCount > 0) {
    await saveTasteRow(userId, categoryScores, publicationScores, signalCount);
  }
  return formatTasteProfile(await loadTasteRow(userId));
}

module.exports = {
  applySignal,
  recordProgressSignals,
  recordSaveSignal,
  recordFollowSignal,
  recordInterestSignals,
  getTasteProfile,
  getFavoriteReads,
  scorePublicationForTaste,
  rankPublicationsByTaste,
  rebuildTasteFromBehavior,
  setRebuildHelpers,
  SIGNAL_WEIGHTS,
};
