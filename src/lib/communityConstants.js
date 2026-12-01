/**
 * communityConstants.js — Library creative community IA constants + validation
 * Server-side source of truth (UI may mirror later via GET /community/meta).
 */
'use strict';

const CATEGORIES = [
  'Magazine',
  'Poster',
  'Presentation',
  'Logo',
  'Social',
  'Photo',
  'Illustration',
  'UI',
  'Website',
  'Template',
  'Brand',
  'Other',
];

const SOURCE_TYPES = ['design_file', 'studio'];

const VISIBILITIES = ['public', 'unlisted'];

const STATUSES = ['pending', 'published', 'rejected', 'removed'];

const STYLE_TAG_SUGGESTIONS = [
  'Minimal', 'Luxury', 'Editorial', 'Dark', 'Typography', 'Corporate',
  'Streetwear', 'Retro', 'Futuristic', 'African', 'Bold', 'Soft',
];

/** Normalize tags. Returns an array. */
function normalizeTags(raw) {
  if (raw == null) return [];
  let arr = raw;
  if (typeof raw === 'string') {
    try { arr = JSON.parse(raw); } catch { arr = String(raw).split(','); }
  }
  if (!Array.isArray(arr)) return [];
  return [...new Set(
    arr.map(/** Trim the supplied value. */ t => String(t || '').trim()).filter(Boolean).slice(0, 24)
  )];
}

/** Normalize category. Returns the value selected by the condition. */
function normalizeCategory(cat) {
  const c = String(cat || 'Other').trim();
  return CATEGORIES.includes(c) ? c : 'Other';
}

/** Parse publish flags. Returns an object containing ok, flags. */
function parsePublishFlags(body) {
  body = body || {};
  const is_showcase = body.is_showcase !== false && body.is_showcase !== 0;
  const is_template = !!(body.is_template);
  const is_remixable = !!(body.is_remixable);
  const is_asset = !!(body.is_asset);
  const is_portfolio = !!(body.is_portfolio);
  // At least one meaningful type
  if (!is_showcase && !is_template && !is_remixable && !is_asset && !is_portfolio) {
    return { ok: false, error: 'Select at least one publication type' };
  }
  return {
    ok: true,
    flags: { is_showcase, is_template, is_remixable, is_asset, is_portfolio },
  };
}

/** Validate publish body. Returns an object containing ok, data. */
function validatePublishBody(body) {
  body = body || {};
  const title = String(body.title || '').trim();
  if (!title || title.length > 120) {
    return { ok: false, error: 'title is required (max 120 chars)' };
  }
  const source_type = String(body.source_type || '').trim();
  if (!SOURCE_TYPES.includes(source_type)) {
    return { ok: false, error: 'source_type must be design_file or studio' };
  }
  const source_id = String(body.source_id || '').trim();
  if (!source_id) {
    return { ok: false, error: 'source_id is required' };
  }
  const visibility = VISIBILITIES.includes(body.visibility) ? body.visibility : 'public';
  const flags = parsePublishFlags(body);
  if (!flags.ok) return flags;
  const description = String(body.description || '').trim().slice(0, 2000);
  const category = normalizeCategory(body.category);
  const tags = normalizeTags(body.tags);
  // Data-URL covers must stay intact until written to disk (PNG thumbs are >> 2KB).
  // Path/URL covers stay short.
  let cover_url = '';
  if (body.cover_url != null) {
    const raw = String(body.cover_url).trim();
    if (raw.startsWith('data:image/')) {
      cover_url = raw.length > 1_400_000 ? '' : raw;
    } else {
      cover_url = raw.slice(0, 2000);
    }
  }
  const remixed_from_id = body.remixed_from_id ? String(body.remixed_from_id).trim() : null;

  return {
    ok: true,
    data: {
      title,
      description,
      category,
      tags,
      cover_url,
      source_type,
      source_id,
      visibility,
      remixed_from_id,
      ...flags.flags,
    },
  };
}

/** Trending score weights (IA-locked). */
const TRENDING_WEIGHTS = {
  uses: 5,
  remixes: 5,
  saves: 3,
  likes: 2,
  comments: 2,
  views: 0.01,
};

/** Engagement window for sort=trending (IA-locked). */
const TRENDING_WINDOW_DAYS = 7;

/** Compute trending score. Returns the result of trendingScoreFromCounts. */
function trendingScore(row) {
  return trendingScoreFromCounts({
    uses_count: row.uses_count,
    remixes_count: row.remixes_count,
    saves_count: row.saves_count,
    likes_count: row.likes_count,
    comments_count: row.comments_count,
    views_count: row.views_count,
  });
}

/** Compute trending score from counts. */
function trendingScoreFromCounts(counts) {
  const w = TRENDING_WEIGHTS;
  const c = counts || {};
  return (
    (Number(c.uses_count) || 0) * w.uses +
    (Number(c.remixes_count) || 0) * w.remixes +
    (Number(c.saves_count) || 0) * w.saves +
    (Number(c.likes_count) || 0) * w.likes +
    (Number(c.comments_count) || 0) * w.comments +
    (Number(c.views_count) || 0) * w.views
  );
}

/** Compute public meta. Returns an object containing categories, source_types, visibilities, style_tag_suggestions, publication_types, trending_window_days. */
function publicMeta() {
  return {
    categories: CATEGORIES,
    source_types: SOURCE_TYPES,
    visibilities: VISIBILITIES,
    style_tag_suggestions: STYLE_TAG_SUGGESTIONS,
    publication_types: [
      { id: 'showcase', field: 'is_showcase', label: 'Showcase' },
      { id: 'template', field: 'is_template', label: 'Template' },
      { id: 'remix', field: 'is_remixable', label: 'Remix' },
      { id: 'asset', field: 'is_asset', label: 'Asset' },
      { id: 'portfolio', field: 'is_portfolio', label: 'Portfolio' },
    ],
    trending_window_days: TRENDING_WINDOW_DAYS,
    trending_weights: TRENDING_WEIGHTS,
    auth: 'required',
    guest_browse: false,
  };
}

module.exports = {
  CATEGORIES,
  SOURCE_TYPES,
  VISIBILITIES,
  STATUSES,
  STYLE_TAG_SUGGESTIONS,
  TRENDING_WEIGHTS,
  TRENDING_WINDOW_DAYS,
  normalizeTags,
  normalizeCategory,
  parsePublishFlags,
  validatePublishBody,
  publicMeta,
  trendingScore,
  trendingScoreFromCounts,
};
