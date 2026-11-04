/**
 * routes/studio-templates.js — Studio design templates (admin + public)
 */

'use strict';

const { Router } = require('express');
const { v4: uuidv4 } = require('uuid');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const db = require('../lib/db');
const { requireAuth } = require('../middleware/auth');
const {
  BUILTIN_TEMPLATES,
  publicationError,
  parsePages,
  parseContent,
  validateTemplatePayload,
  toClientTemplate,
} = require('../lib/studioTemplates');
const {renderCover,coverFailureResponse}=require('../lib/studioTemplatePreview');
/** Send cover failure. Writes the HTTP response. */
function sendCoverFailure(res,error){const response=coverFailureResponse(error);if(!response)return false;const detail=String(error.cause?.message||error.message).replace(/https?:\/\/[^\s]+/g,/** Complete String.replace; build the formatted text. */ value=>{try{const u=new URL(value);return u.origin+u.pathname;}catch(_){return '[URL]';}}).slice(0,1500);console.error('[studio-templates] '+error.code+': '+detail);res.status(response.status).json(response.body);return true;}
const objectStorage = require('../lib/objectStorage');

const adminRouter = Router();
const publicRouter = Router();

/** Read the current time for studio templates. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

const upload = multer({
  storage: multer.diskStorage({
    destination: /** Compute destination. Returns the result of cb. */ (_req, _file, cb) => cb(null, objectStorage.uploadsDir()),
    filename: /** Compute filename. */ (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
      cb(null, crypto.randomBytes(12).toString('hex') + ext);
    },
  }),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: /** Compute file filter. Returns the result of cb. */ (_req, file, cb) => {
    if (/^image\//.test(file.mimetype)) return cb(null, true);
    cb(new Error('Only image uploads are allowed'));
  },
});

/** Compute template content. Returns the result of parseContent. */
function templateContent(tpl) {
  return parseContent(tpl.content || { images: tpl.images, text: tpl.text, document: tpl.document });
}

/** Compute preview from content. */
function previewFromContent(tpl, content) {
  if (tpl.preview_url) return tpl.preview_url;
  const hero = content.images && (content.images['cover-hero'] || content.images['news-photo']);
  return (hero && hero.src) || '';
}

/** Insert template. Accesses database state. */
async function insertTemplate(tpl, { published, ts }) {
  const content = templateContent(tpl);
  await db.run(
    `INSERT INTO studio_templates
       (id, slug, name, description, category, format, theme, publication_mode,
        preview_url, pages_json, content_json, featured, published, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      uuidv4(),
      tpl.slug,
      tpl.name,
      tpl.description || '',
      tpl.category,
      tpl.format || 'letter',
      tpl.theme || 'classic',
      tpl.publication_mode || 'design',
      previewFromContent(tpl, content),
      JSON.stringify(tpl.pages || []),
      JSON.stringify(content),
      tpl.featured ? 1 : 0,
      published ? 1 : 0,
      tpl.sort_order || 0,
      ts,
      ts,
    ]
  );
}

/** Update template from pack. Accesses database state. */
async function updateTemplateFromPack(id, tpl, { published, ts }) {
  const content = templateContent(tpl);
  await db.run(
    `UPDATE studio_templates SET
       name = ?, description = ?, category = ?, format = ?, theme = ?,
       publication_mode = ?, preview_url = ?, pages_json = ?, content_json = ?,
       featured = ?, published = ?, sort_order = ?, updated_at = ?
     WHERE id = ?`,
    [
      tpl.name,
      tpl.description || '',
      tpl.category,
      tpl.format || 'letter',
      tpl.theme || 'classic',
      tpl.publication_mode || 'design',
      previewFromContent(tpl, content),
      JSON.stringify(tpl.pages || []),
      JSON.stringify(content),
      tpl.featured ? 1 : 0,
      published ? 1 : 0,
      tpl.sort_order || 0,
      ts,
      id,
    ]
  );
}

/** Import only missing art-pack drafts. Never overwrite admin edits or publish implicitly. */
async function importArtPack() {
  const ts=now();let created=0,skipped=0;
  for(const tpl of BUILTIN_TEMPLATES){
    const existing=await db.get('SELECT id FROM studio_templates WHERE slug = ?',[tpl.slug]);
    if(existing){skipped++;continue;}
    await insertTemplate(tpl,{published:false,ts});created++;
  }
  return {created,skipped};
}

// ── Admin ─────────────────────────────────────────────────────────────────────

adminRouter.get('/', /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (_req, res) => {
  try {
    const rows = await db.all(
      `SELECT * FROM studio_templates ORDER BY sort_order ASC, name ASC`
    );
    res.json({ templates: rows.map(toClientTemplate) });
  } catch (e) {
    console.error('[studio-templates] list', e);
    res.status(500).json({ error: 'Failed to load templates' });
  }
});

adminRouter.post('/seed-designs', /** Handle POST /seed-designs requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const result = await importArtPack();
    const rows = await db.all(
      `SELECT * FROM studio_templates ORDER BY sort_order ASC, name ASC`
    );
    res.json({
      ok: true,
      message: 'Photo-art drafts imported. Review each design, then publish it from Admin.',
      ...result,
      templates: rows.map(toClientTemplate),
    });
  } catch (e) {
    console.error('[studio-templates] seed-designs', e);
    res.status(500).json({ error: 'Failed to send design templates' });
  }
});

adminRouter.post('/retire-starters',/** Handle POST /retire-starters requests. Accesses database state and writes the HTTP response. */ async(_req,res)=>{
  const slugs=require('../../js/studio-catalog').TEMPLATES.map(/** Select t.id. */ t=>t.id),placeholders=slugs.map(/** Build the formatted text. */ ()=>'?').join(',');
  try{const rows=await db.all(`SELECT id FROM studio_templates WHERE published = 1 AND slug IN (${placeholders})`,slugs);await db.run(`UPDATE studio_templates SET published = 0, updated_at = ? WHERE slug IN (${placeholders})`,[now(),...slugs]);res.json({unpublished:rows.length});}catch(error){res.status(500).json({error:'Could not move old starters to drafts.'});}
});

adminRouter.post('/', /** Handle POST / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (!validateTemplatePayload(req.body, res)) return;
  const body = req.body;
  const ts = now();
  const id = uuidv4();
  const content = parseContent(body.content || { images: body.images, text: body.text, document: body.document });
  try {
    const preview=body.published?await renderCover(content,req.protocol+'://'+req.get('host')):(body.preview_url||'').trim();
    await db.run(
      `INSERT INTO studio_templates
         (id, slug, name, description, category, format, theme, publication_mode,
          preview_url, pages_json, content_json, featured, published, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        String(body.slug).trim(),
        String(body.name).trim(),
        (body.description || '').trim(),
        body.category || 'Social',
        body.format || 'letter',
        body.theme || 'classic',
        body.publication_mode || 'design',
        preview,
        JSON.stringify(parsePages(body.pages)),
        JSON.stringify(content),
        body.featured ? 1 : 0,
        body.published ? 1 : 0,
        body.sort_order || 0,
        ts,
        ts,
      ]
    );
    const row = await db.get(`SELECT * FROM studio_templates WHERE id = ?`, [id]);
    res.status(201).json({ template: toClientTemplate(row) });
  } catch (e) {
    if(sendCoverFailure(res,e))return;
    if (String(e.message || '').includes('UNIQUE')) {
      return res.status(409).json({ error: 'Slug already exists' });
    }
    console.error('[studio-templates] create', e);
    res.status(500).json({ error: 'Failed to create template' });
  }
});

adminRouter.put('/:id', /** Handle PUT /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (!validateTemplatePayload(req.body, res)) return;
  const { id } = req.params;
  const body = req.body;
  const existing = await db.get(`SELECT id FROM studio_templates WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Template not found' });

  const content = parseContent(body.content || { images: body.images, text: body.text, document: body.document });
  try {
    const preview=body.published?await renderCover(content,req.protocol+'://'+req.get('host')):(body.preview_url||'').trim();
    await db.run(
      `UPDATE studio_templates SET
         slug = ?, name = ?, description = ?, category = ?, format = ?, theme = ?,
         publication_mode = ?, preview_url = ?, pages_json = ?, content_json = ?,
         featured = ?, published = ?, sort_order = ?, updated_at = ?
       WHERE id = ?`,
      [
        String(body.slug).trim(),
        String(body.name).trim(),
        (body.description || '').trim(),
        body.category || 'Social',
        body.format || 'letter',
        body.theme || 'classic',
        body.publication_mode || 'design',
        preview,
        JSON.stringify(parsePages(body.pages)),
        JSON.stringify(content),
        body.featured ? 1 : 0,
        body.published ? 1 : 0,
        body.sort_order || 0,
        now(),
        id,
      ]
    );
    const row = await db.get(`SELECT * FROM studio_templates WHERE id = ?`, [id]);
    res.json({ template: toClientTemplate(row) });
  } catch (e) {
    if(sendCoverFailure(res,e))return;
    if (String(e.message || '').includes('UNIQUE')) {
      return res.status(409).json({ error: 'Slug already exists' });
    }
    console.error('[studio-templates] update', e);
    res.status(500).json({ error: 'Failed to update template' });
  }
});

adminRouter.post('/:id/toggle-publish', /** Handle POST /:id/toggle-publish requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const row = await db.get(`SELECT * FROM studio_templates WHERE id = ?`, [req.params.id]);
  if (!row) return res.status(404).json({ error: 'Template not found' });
  const next = row.published ? 0 : 1;
  if(next){const error=publicationError(parseContent(row.content_json));if(error)return res.status(400).json({error});}
  try{const preview=next?await renderCover(parseContent(row.content_json),req.protocol+'://'+req.get('host')):row.preview_url;await db.run(`UPDATE studio_templates SET published = ?, preview_url = ?, updated_at = ? WHERE id = ?`, [next,preview,now(),req.params.id]);res.json({published:!!next,preview_url:preview});}catch(error){if(sendCoverFailure(res,error))return;console.error('[studio-templates] publish failed:',error.code||error.name);res.status(500).json({error:'Could not save the template publication. Check the server logs and retry.'});}
});

adminRouter.delete('/:id', /** Handle DELETE /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  await db.run(`DELETE FROM studio_templates WHERE id = ?`, [req.params.id]);
  res.json({ ok: true });
});

adminRouter.post('/:id/slot-image', upload.single('file'), /** Handle POST /:id/slot-image requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { id } = req.params;
  const slot = (req.body && req.body.slot) || '';
  if (!slot) return res.status(400).json({ error: 'slot is required' });
  if (!req.file) return res.status(400).json({ error: 'file is required' });

  const row = await db.get(`SELECT * FROM studio_templates WHERE id = ?`, [id]);
  if (!row) return res.status(404).json({ error: 'Template not found' });

  try {
    await objectStorage.putFile(req.file.path, req.file.filename, req.file.mimetype);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Storage upload failed' });
  }

  const url = objectStorage.publicUrl(req.file.filename);
  const credit = (req.body.credit || '').trim();
  let sourceMeta={generation:'Unspecified'};try{if(req.body.source_meta){if(req.body.source_meta.length>8192)throw new Error('large');sourceMeta=JSON.parse(req.body.source_meta);}}catch(_){return res.status(400).json({error:'Invalid photo source metadata.'});}
  const content = parseContent(row.content_json);
  if (!content.images) content.images = {};
  content.images[slot] = Object.assign({}, content.images[slot] || {}, { src: url, credit: credit||'Admin-supplied image; source credit not provided', meta:sourceMeta });
  if (credit) content.images[slot].credit = credit;

  await db.run(`UPDATE studio_templates SET content_json = ?, published = 0, updated_at = ? WHERE id = ?`,[JSON.stringify(content),now(),id]);

  const updated = await db.get(`SELECT * FROM studio_templates WHERE id = ?`, [id]);
  res.json({ template: toClientTemplate(updated), url: url });
});

// ── Public ────────────────────────────────────────────────────────────────────

publicRouter.get('/', /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (_req, res) => {
  try {
    const rows = await db.all(
      `SELECT * FROM studio_templates WHERE published = 1 ORDER BY sort_order ASC, name ASC`
    );
    res.json({
      templates: rows.map(/** Build a result with id, slug, name, description, category, format. */ (r) => {
        const t = toClientTemplate(r);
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
          marketing_purpose: t.document && t.document.marketingPurpose || '',
          featured: t.featured,
          sort_order: t.sort_order,
        };
      }),
    });
  } catch (e) {
    console.error('[studio-templates] public list', e);
    res.status(500).json({ error: 'Failed to load templates' });
  }
});

publicRouter.get('/:slugOrId', /** Handle GET /:slugOrId requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const key = req.params.slugOrId;
    const row = await db.get(
      `SELECT * FROM studio_templates WHERE published = 1 AND (slug = ? OR id = ?)`,
      [key, key]
    );
    if (!row) return res.status(404).json({ error: 'Template not found' });
    res.json({ template: toClientTemplate(row) });
  } catch (e) {
    res.status(500).json({ error: 'Failed to load template' });
  }
});

module.exports = { adminRouter, publicRouter };
