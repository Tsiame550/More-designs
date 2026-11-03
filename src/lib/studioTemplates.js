/**
 * studioTemplates.js — Studio design template definitions (server)
 */

'use strict';

const catalog = require('../../js/studio-catalog');
const EDITORIAL_PACK = [];
const BUILTIN_TEMPLATES = catalog.TEMPLATES.map(function (template, index) {
  return { slug: template.id, name: template.label, description: template.desc, category: template.category, format: template.format, theme: 'classic', publication_mode: 'design', pages: [{ name: 'Design 1', preset: null }], featured: index > 0, sort_order: index, content: { images: {}, text: {}, document: catalog.create(template.id) } };
});
const VALID_CATEGORIES = [...new Set(catalog.TEMPLATES.map(template => template.category).concat(['Banners']))];
const VALID_FORMATS = Object.keys(catalog.FORMATS).concat(['letter', 'a3', 'custom']);
const VALID_MODES = ['design'];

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
