/**
 * spine.js — Invisible shared store for all more tools.
 *
 * Not a user-facing product. Tools call these helpers so brand kits,
 * assets refs, and usage signals (frequent colors, fonts) follow the
 * account across Design, Studio, PhotoLab, and future surfaces.
 */
'use strict';

/** Seven ecosystem tools (+ current live extras). live = has an HTML entry today. */
const TOOLS = {
  design:   { id: 'design',   label: 'Canvas',   live: true,  fileKind: 'design' },
  studio:{ id: 'studio',label: 'Studio',live: true,  fileKind: 'studio' },
  photolab: { id: 'photolab', label: 'PhotoLab', live: true,  fileKind: 'photolab' },
  branding: { id: 'branding', label: 'Branding', live: false, fileKind: 'branding' },
  motion:   { id: 'motion',   label: 'Motion',   live: false, fileKind: 'motion' },
  backend:  { id: 'backend',  label: 'Backend',  live: false, fileKind: 'backend' },
  writer:   { id: 'writer',   label: 'Writer',   live: true,  fileKind: 'writer' },
  text:     { id: 'text',     label: 'Text',     live: false, fileKind: 'writer' },
  // Live extras (same spine contracts)
  flowmap:    { id: 'flowmap',    label: 'Flowmap',    live: false, fileKind: 'flowmap' },
  codebridge: { id: 'codebridge', label: 'Codebridge', live: true, fileKind: 'codebridge' },
};

const SIGNAL_TYPES = new Set(['color', 'font', 'asset']);

const HEX_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

/** Check whether tool id. */
function isToolId(id) {
  return !!(id && TOOLS[id]);
}

/** Compute live tool ids. Returns a derived array. */
function liveToolIds() {
  return Object.keys(TOOLS).filter(/** Select tools.k.live. */ function (k) { return TOOLS[k].live; });
}

/** Normalize a color to lowercase #rrggbb when possible. */
function normalizeColor(value) {
  if (value == null || typeof value !== 'string') return null;
  let v = value.trim();
  if (!v || v === 'transparent' || v.startsWith('var(') || v.startsWith('--')) return null;
  if (v.startsWith('rgb')) {
    const m = v.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (!m) return null;
    const hex = [m[1], m[2], m[3]].map(/** Compute pad start. */ function (n) {
      return Math.max(0, Math.min(255, parseInt(n, 10))).toString(16).padStart(2, '0');
    }).join('');
    return '#' + hex;
  }
  if (!v.startsWith('#')) v = '#' + v;
  if (!HEX_RE.test(v)) return null;
  if (v.length === 4) {
    v = '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
  }
  if (v.length === 9) v = v.slice(0, 7);
  return v.toLowerCase();
}

/** Normalize font. Returns t. */
function normalizeFont(value) {
  if (value == null || typeof value !== 'string') return null;
  const t = value.trim().replace(/\s+/g, ' ');
  if (!t || t.length > 200) return null;
  return t;
}

/** Normalize signal value. */
function normalizeSignalValue(type, value) {
  if (type === 'color') return normalizeColor(value);
  if (type === 'font') return normalizeFont(value);
  if (type === 'asset') {
    if (value == null) return null;
    const s = String(value).trim();
    return s && s.length <= 128 ? s : null;
  }
  return null;
}

/**
 * Rank signal rows: recency + frequency.
 * Expects { value, count, last_used|lastUsed, sources? }[]
 */
function rankSignals(rows, limit) {
  const lim = Math.max(1, Math.min(48, limit || 12));
  const now = Date.now();
  const scored = (rows || []).map(/** Compute assign. */ function (r) {
    const count = Math.max(1, Number(r.count) || 1);
    const last = Date.parse(r.last_used || r.lastUsed || 0) || 0;
    const days = Math.max(0, (now - last) / 86400000);
    const recency = 1 / (1 + days);
    const score = count * 2 + recency * 10;
    return Object.assign({}, r, { _score: score });
  });
  scored.sort(/** Compare b. score with a. score. */ function (a, b) { return b._score - a._score; });
  return scored.slice(0, lim).map(/** Reuse out. */ function (r) {
    const out = Object.assign({}, r);
    delete out._score;
    return out;
  });
}

/** Ensure document envelope spine fields exist (non-destructive). */
function normalizeEnvelope(data, productHint) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return {
      schemaVersion: 1,
      product: productHint || 'design',
      brandKitId: null,
      assetIds: [],
      libraryRefs: [],
    };
  }
  if (data.schemaVersion == null) data.schemaVersion = 1;
  if (!data.product && productHint) data.product = productHint;
  if (!('brandKitId' in data)) data.brandKitId = null;
  if (!Array.isArray(data.assetIds)) data.assetIds = [];
  if (!Array.isArray(data.libraryRefs)) data.libraryRefs = [];
  return data;
}

/** Format brand kit row. Returns an object containing id, ownerId, teamId, label, colors, fonts. */
function formatBrandKitRow(row) {
  if (!row) return null;
  let colors = {};
  let fonts = {};
  let logos = [];
  let extra = {};
  try { colors = JSON.parse(row.colors_json || '{}'); } catch (_) {}
  try { fonts = JSON.parse(row.fonts_json || '{}'); } catch (_) {}
  try { logos = JSON.parse(row.logos_json || '[]'); } catch (_) {}
  try { extra = JSON.parse(row.extra_json || '{}'); } catch (_) {}
  return {
    id: row.id,
    ownerId: row.owner_id,
    teamId: row.team_id || null,
    label: row.label,
    colors: colors || {},
    fonts: fonts || {},
    logos: Array.isArray(logos) ? logos : [],
    extra: extra || {},
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

module.exports = {
  TOOLS,
  SIGNAL_TYPES,
  isToolId,
  liveToolIds,
  normalizeColor,
  normalizeFont,
  normalizeSignalValue,
  rankSignals,
  normalizeEnvelope,
  formatBrandKitRow,
};
