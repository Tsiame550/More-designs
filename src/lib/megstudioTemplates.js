/**
 * megstudioTemplates.js — Megstudio magazine template definitions (server)
 */

'use strict';

const { EDITORIAL_PACK, packBySlug } = require('./megstudioEditorialPack');

function mergeBuiltinWithPack(tpl) {
  const pack = packBySlug()[tpl.slug];
  if (!pack) {
    return Object.assign({ content: { images: {}, text: {} } }, tpl);
  }
  return Object.assign({}, tpl, {
    name: pack.name,
    description: pack.description,
    category: pack.category,
    format: pack.format,
    theme: pack.theme,
    publication_mode: pack.publication_mode,
    preview_url: pack.preview_url || tpl.preview_url || '',
    pages: pack.pages && pack.pages.length ? pack.pages : tpl.pages,
    featured: pack.featured != null ? pack.featured : tpl.featured,
    sort_order: pack.sort_order != null ? pack.sort_order : tpl.sort_order,
    content: pack.content || { images: {}, text: {} },
  });
}

const BUILTIN_TEMPLATES = [
  {
    slug: 'blank',
    name: 'Blank magazine',
    description: 'Single cover page — start from scratch',
    category: 'Magazine',
    format: 'letter',
    theme: 'classic',
    publication_mode: 'magazine',
    pages: [{ name: 'Cover', preset: null }],
    sort_order: 0,
    content: { images: {}, text: {} },
  },
  {
    slug: 'feature',
    name: 'Feature issue',
    description: 'Cover, contents, feature article, and photo spread',
    category: 'Magazine',
    format: 'letter',
    theme: 'classic',
    publication_mode: 'magazine',
    pages: [
      { name: 'Cover', preset: 'cover' },
      { name: 'Contents', preset: 'toc' },
      { name: 'Feature', preset: 'article' },
      { name: 'Photo spread', preset: 'photo' },
    ],
    featured: true,
    sort_order: 10,
  },
  {
    slug: 'portfolio',
    name: 'Photo portfolio',
    description: 'Visual-first layout with gallery spreads',
    category: 'Portfolio',
    format: 'letter',
    theme: 'classic',
    publication_mode: 'magazine',
    pages: [
      { name: 'Cover', preset: 'cover' },
      { name: 'Gallery', preset: 'gallery' },
      { name: 'Spread 1', preset: 'photo' },
      { name: 'Spread 2', preset: 'photo' },
    ],
    sort_order: 20,
  },
  {
    slug: 'zine',
    name: 'Indie zine',
    description: 'Bold quotes and interview layout',
    category: 'Zine',
    format: 'letter',
    theme: 'neon',
    publication_mode: 'magazine',
    pages: [
      { name: 'Cover', preset: 'cover' },
      { name: 'Quote', preset: 'quote' },
      { name: 'Interview', preset: 'interview' },
      { name: 'Gallery', preset: 'gallery' },
    ],
    sort_order: 30,
  },
  {
    slug: 'lookbook',
    name: 'Lookbook',
    description: 'Fashion-style hero and profile pages',
    category: 'Magazine',
    format: 'letter',
    theme: 'warm',
    publication_mode: 'magazine',
    pages: [
      { name: 'Cover', preset: 'cover' },
      { name: 'Hero', preset: 'photo' },
      { name: 'Profile', preset: 'profile' },
      { name: 'Ad', preset: 'ad' },
    ],
    sort_order: 40,
  },
  {
    slug: 'newsletter',
    name: 'Newsletter',
    description: 'Short multi-page digest',
    category: 'Newsletter',
    format: 'letter',
    theme: 'classic',
    publication_mode: 'newsletter',
    pages: [
      { name: 'Cover', preset: 'cover' },
      { name: 'Contents', preset: 'toc' },
      { name: 'Lead story', preset: 'article' },
      { name: 'Profiles', preset: 'profile' },
    ],
    sort_order: 50,
  },
  {
    slug: 'daily',
    name: 'Daily newspaper',
    description: 'Front page with news sections',
    category: 'Newspaper',
    format: 'news',
    theme: 'classic',
    publication_mode: 'newspaper',
    pages: [
      { name: 'Front page', preset: 'newspaper-front' },
      { name: 'News', preset: 'article' },
      { name: 'Sports', preset: 'sports' },
      { name: 'Opinion', preset: 'opinion' },
      { name: 'Classifieds', preset: 'classifieds' },
    ],
    featured: true,
    sort_order: 60,
  },
  {
    slug: 'sunday',
    name: 'Sunday edition',
    description: 'Magazine cover plus news sections',
    category: 'Newspaper',
    format: 'letter',
    theme: 'classic',
    publication_mode: 'magazine',
    pages: [
      { name: 'Cover', preset: 'cover' },
      { name: 'Front page', preset: 'newspaper-front' },
      { name: 'Feature', preset: 'article' },
      { name: 'Sports', preset: 'sports' },
      { name: 'Classifieds', preset: 'classifieds' },
    ],
    sort_order: 70,
  },
].map(mergeBuiltinWithPack);

EDITORIAL_PACK.forEach((pack) => {
  if (!BUILTIN_TEMPLATES.some((t) => t.slug === pack.slug)) {
    BUILTIN_TEMPLATES.push(Object.assign({
      content: pack.content || { images: {}, text: {} },
    }, pack));
  }
});

const VALID_CATEGORIES = ['Magazine', 'Newspaper', 'Newsletter', 'Portfolio', 'Zine', 'Article'];
const VALID_FORMATS = ['letter', 'a4', 'a3', 'tabloid', 'news', 'custom'];
const VALID_MODES = ['magazine', 'newspaper', 'newsletter'];

function parsePages(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try { return JSON.parse(raw); } catch (_) { return []; }
  }
  return [];
}

function parseContent(raw) {
  if (!raw) return { images: {}, text: {}, document: null };
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    return {
      images: raw.images && typeof raw.images === 'object' ? raw.images : {},
      text: raw.text && typeof raw.text === 'object' ? raw.text : {},
      document: raw.document && typeof raw.document === 'object' ? raw.document : null,
    };
  }
  if (typeof raw === 'string') {
    try { return parseContent(JSON.parse(raw)); } catch (_) { return { images: {}, text: {}, document: null }; }
  }
  return { images: {}, text: {}, document: null };
}

function parseRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description || '',
    category: row.category || 'Magazine',
    format: row.format || 'letter',
    theme: row.theme || 'classic',
    publication_mode: row.publication_mode || 'magazine',
    preview_url: row.preview_url || '',
    pages: parsePages(row.pages_json),
    content: parseContent(row.content_json),
    featured: !!row.featured,
    published: !!row.published,
    sort_order: row.sort_order || 0,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function validateTemplatePayload(body, res) {
  if (!body || typeof body !== 'object') {
    res.status(400).json({ error: 'Invalid payload' });
    return false;
  }
  if (!body.name || !String(body.name).trim()) {
    res.status(400).json({ error: 'name is required' });
    return false;
  }
  if (!body.slug || !String(body.slug).trim()) {
    res.status(400).json({ error: 'slug is required' });
    return false;
  }
  if (!/^[a-z0-9][a-z0-9-]{0,47}$/.test(String(body.slug).trim())) {
    res.status(400).json({ error: 'slug must be lowercase letters, numbers, and hyphens' });
    return false;
  }
  if (body.category && !VALID_CATEGORIES.includes(body.category)) {
    res.status(400).json({ error: 'Invalid category' });
    return false;
  }
  if (body.format && !VALID_FORMATS.includes(body.format)) {
    res.status(400).json({ error: 'Invalid format' });
    return false;
  }
  if (body.publication_mode && !VALID_MODES.includes(body.publication_mode)) {
    res.status(400).json({ error: 'Invalid publication_mode' });
    return false;
  }
  const pages = parsePages(body.pages);
  if (!Array.isArray(pages)) {
    res.status(400).json({ error: 'pages must be an array' });
    return false;
  }
  for (const pg of pages) {
    if (!pg || typeof pg !== 'object' || !pg.name) {
      res.status(400).json({ error: 'Each page must have a name' });
      return false;
    }
  }
  return true;
}

function toClientTemplate(row) {
  const t = parseRow(row);
  if (!t) return null;
  return {
    id: t.id,
    slug: t.slug,
    name: t.name,
    description: t.description,
    category: t.category,
    format: t.format,
    theme: t.theme,
    publication_mode: t.publication_mode,
    preview_url: t.preview_url,
    pages: t.pages,
    images: (t.content && t.content.images) || {},
    text: (t.content && t.content.text) || {},
    document: (t.content && t.content.document) || null,
    featured: t.featured,
    published: t.published,
    sort_order: t.sort_order,
    created_at: t.created_at,
    updated_at: t.updated_at,
  };
}

module.exports = {
  BUILTIN_TEMPLATES,
  EDITORIAL_PACK,
  VALID_CATEGORIES,
  VALID_FORMATS,
  VALID_MODES,
  parseRow,
  parsePages,
  parseContent,
  validateTemplatePayload,
  toClientTemplate,
};
