/**
 * studioTemplates.js — Studio design template definitions (server)
 */

'use strict';

const catalog = require('../../js/studio-catalog');
const EDITORIAL_PACK = [];
const BUILTIN_TEMPLATES = require('../data/studio-art-pack');
const VALID_CATEGORIES = [...new Set(catalog.TEMPLATES.map(/** Select template.category. */ template => template.category).concat(['Banners','Campaigns','Events','Retail','Brand']))];
const VALID_FORMATS = Object.keys(catalog.FORMATS).concat(['letter', 'a3', 'custom']);
const VALID_MODES = ['design'];

/** Parse pages. Returns an array. */
function parsePages(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try { return JSON.parse(raw); } catch (_) { return []; }
  }
  return [];
}

/** Parse content. Returns an object containing images, text, document. */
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

/** Parse row. Returns an object containing id, slug, name, description, category, format. */
function parseRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description || '',
    category: row.category || 'Social',
    format: row.format || 'letter',
    theme: row.theme || 'classic',
    publication_mode: row.publication_mode || 'design',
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

/** Validate template payload. Writes the HTTP response. */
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
  const design=parseContent(body.content||{document:body.document}).document;
  if(design?.pages?.some(/** Compute some. */ page=>page.blocks?.some(/** Select b.template slot and exclude test. */ b=>b.templateSlot&&!/^[a-z0-9_.:-]{1,80}$/i.test(b.templateSlot)))){res.status(400).json({error:'Template slot names may contain letters, numbers, dots, colons, underscores and hyphens.'});return false;}
  if (body.published) {
    const error = publicationError(parseContent(body.content || {document:body.document,images:body.images,text:body.text}));
    if(error){res.status(400).json({error});return false;}
  }
  return true;
}
/** Compute publication error. */
function publicationError(content) {
  const doc=content&&content.document;
  if(!doc||doc.product!=='studio'||!Array.isArray(doc.pages)||!doc.pages.length)return 'Attach an editable Studio design before publishing.';
  if(doc.pages.length>50)return 'A template can contain at most 50 pages.';
  const ids=new Set();let layers=0;
  for(const f of doc.customFonts||[]){if(!/^[a-z0-9 _-]{1,100}$/i.test(f.family||f.label||'')||typeof f.dataUrl!=='string'||/[<>"'{}]/.test(f.dataUrl)||!(/^(https?:\/\/|\/(?!\/)|data:(font\/|application\/))/i.test(f.dataUrl)))return 'Use valid font asset URLs and plain font family names.';}
  for(const page of doc.pages.concat(doc.masters||[])){if((doc.pages.includes(page)&&(!Number.isFinite(page.width)||!Number.isFinite(page.height)||page.width<40||page.height<40||page.width>8192||page.height>8192))||!Array.isArray(page.blocks))return 'Every page needs valid dimensions and editable layers.';
    const byId=new Map(page.blocks.map(/** Build a result tuple. */ b=>[b.id,b]));for(const b of page.blocks){let parent=b.parentId;const seen=new Set([b.id]);while(parent){const group=byId.get(parent);if(!group||group.type!=='group')return 'Layer groups must exist on their own page.';if(seen.has(parent))return 'Layer groups cannot contain cycles.';seen.add(parent);parent=group.parentId;}}
    for(const b of page.blocks){layers++;if(!b.id||ids.has(b.id))return 'Template layer IDs must be unique.';ids.add(b.id);if(!Number.isFinite(b.x)||!Number.isFinite(b.y)||!Number.isFinite(b.width)||!Number.isFinite(b.height)||b.width<=0||b.height<=0)return 'Every layer needs valid position and size.';}
  }
  if(layers>5000)return 'A template can contain at most 5000 layers.';
  if(layers<2)return 'Publish a layered composition, not a flattened cover image.';
  return '';
}

/** Convert to client template. Returns an object containing id, slug, name, description, category, format. */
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
  publicationError,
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
