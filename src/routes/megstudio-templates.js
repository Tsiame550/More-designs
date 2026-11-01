/**
 * routes/megstudio-templates.js — Megstudio magazine templates (admin + public)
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
  parsePages,
  parseContent,
  validateTemplatePayload,
  toClientTemplate,
} = require('../lib/megstudioTemplates');
const objectStorage = require('../lib/objectStorage');

const adminRouter = Router();
const publicRouter = Router();

function now() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, objectStorage.uploadsDir()),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
      cb(null, crypto.randomBytes(12).toString('hex') + ext);
    },
  }),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\//.test(file.mimetype)) return cb(null, true);
    cb(new Error('Only image uploads are allowed'));
  },
});

function templateContent(tpl) {
  return parseContent(tpl.content || { images: tpl.images, text: tpl.text, document: tpl.document });
}

function previewFromContent(tpl, content) {
  if (tpl.preview_url) return tpl.preview_url;
  const hero = content.images && (content.images['cover-hero'] || content.images['news-photo']);
  return (hero && hero.src) || '';
}

async function insertTemplate(tpl, { published, ts }) {
  const content = templateContent(tpl);
  await db.run(
    `INSERT INTO megstudio_templates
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
      tpl.publication_mode || 'magazine',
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

async function updateTemplateFromPack(id, tpl, { published, ts }) {
  const content = templateContent(tpl);
  await db.run(
    `UPDATE megstudio_templates SET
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
      tpl.publication_mode || 'magazine',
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

/** Draft copies of the editorial pack — admin must publish / send to the user library. */
async function ensureSeeded() {
  const count = await db.get(`SELECT COUNT(*) AS n FROM megstudio_templates`);
  if (count && Number(count.n) > 0) return;
  const ts = now();
  for (const tpl of BUILTIN_TEMPLATES) {
    await insertTemplate(tpl, { published: false, ts });
  }
}

/**
 * Upsert the real magazine / newspaper / article pack.
 * publish=true sends them to MegStudio (users only see published rows).
 */
async function upsertEditorialPack({ publish }) {
  const ts = now();
  let created = 0;
  let updated = 0;
  for (const tpl of BUILTIN_TEMPLATES) {
    const existing = await db.get(`SELECT * FROM megstudio_templates WHERE slug = ?`, [tpl.slug]);
    if (!existing) {
      await insertTemplate(tpl, { published: !!publish, ts });
      created += 1;
    } else {
      const nextPublished = publish ? 1 : (existing.published ? 1 : 0);
      await updateTemplateFromPack(existing.id, tpl, { published: !!nextPublished, ts });
      updated += 1;
    }
  }
  return { created, updated, published: !!publish };
}

// ── Admin ─────────────────────────────────────────────────────────────────────

adminRouter.get('/', async (_req, res) => {
  try {
    await ensureSeeded();
    const rows = await db.all(
      `SELECT * FROM megstudio_templates ORDER BY sort_order ASC, name ASC`
    );
    res.json({ templates: rows.map(toClientTemplate) });
  } catch (e) {
    console.error('[megstudio-templates] list', e);
    res.status(500).json({ error: 'Failed to load templates' });
  }
});

adminRouter.post('/seed-editorial', async (req, res) => {
  try {
    const result = await upsertEditorialPack({ publish: req.body && req.body.publish !== false });
    const rows = await db.all(
      `SELECT * FROM megstudio_templates ORDER BY sort_order ASC, name ASC`
    );
    res.json({
      ok: true,
      message: 'Editorial pack sent to the MegStudio template library.',
      ...result,
      templates: rows.map(toClientTemplate),
    });
  } catch (e) {
    console.error('[megstudio-templates] seed-editorial', e);
    res.status(500).json({ error: 'Failed to send editorial pack' });
  }
});

adminRouter.post('/', async (req, res) => {
  if (!validateTemplatePayload(req.body, res)) return;
  const body = req.body;
  const ts = now();
  const id = uuidv4();
  const content = parseContent(body.content || { images: body.images, text: body.text, document: body.document });
  try {
    await db.run(
      `INSERT INTO megstudio_templates
         (id, slug, name, description, category, format, theme, publication_mode,
          preview_url, pages_json, content_json, featured, published, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        String(body.slug).trim(),
        String(body.name).trim(),
        (body.description || '').trim(),
        body.category || 'Magazine',
        body.format || 'letter',
        body.theme || 'classic',
        body.publication_mode || 'magazine',
        (body.preview_url || '').trim(),
        JSON.stringify(parsePages(body.pages)),
        JSON.stringify(content),
        body.featured ? 1 : 0,
        body.published ? 1 : 0,
        body.sort_order || 0,
        ts,
        ts,
      ]
    );
    const row = await db.get(`SELECT * FROM megstudio_templates WHERE id = ?`, [id]);
    res.status(201).json({ template: toClientTemplate(row) });
  } catch (e) {
    if (String(e.message || '').includes('UNIQUE')) {
      return res.status(409).json({ error: 'Slug already exists' });
    }
    console.error('[megstudio-templates] create', e);
    res.status(500).json({ error: 'Failed to create template' });
  }
});

adminRouter.put('/:id', async (req, res) => {
  if (!validateTemplatePayload(req.body, res)) return;
  const { id } = req.params;
  const body = req.body;
  const existing = await db.get(`SELECT id FROM megstudio_templates WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Template not found' });

  const content = parseContent(body.content || { images: body.images, text: body.text, document: body.document });
  try {
    await db.run(
      `UPDATE megstudio_templates SET
         slug = ?, name = ?, description = ?, category = ?, format = ?, theme = ?,
         publication_mode = ?, preview_url = ?, pages_json = ?, content_json = ?,
         featured = ?, published = ?, sort_order = ?, updated_at = ?
       WHERE id = ?`,
      [
        String(body.slug).trim(),
        String(body.name).trim(),
        (body.description || '').trim(),
        body.category || 'Magazine',
        body.format || 'letter',
        body.theme || 'classic',
        body.publication_mode || 'magazine',
        (body.preview_url || '').trim(),
        JSON.stringify(parsePages(body.pages)),
        JSON.stringify(content),
        body.featured ? 1 : 0,
        body.published ? 1 : 0,
        body.sort_order || 0,
        now(),
        id,
      ]
    );
    const row = await db.get(`SELECT * FROM megstudio_templates WHERE id = ?`, [id]);
    res.json({ template: toClientTemplate(row) });
  } catch (e) {
    if (String(e.message || '').includes('UNIQUE')) {
      return res.status(409).json({ error: 'Slug already exists' });
    }
    console.error('[megstudio-templates] update', e);
    res.status(500).json({ error: 'Failed to update template' });
  }
});

adminRouter.post('/:id/toggle-publish', async (req, res) => {
  const row = await db.get(`SELECT published FROM megstudio_templates WHERE id = ?`, [req.params.id]);
  if (!row) return res.status(404).json({ error: 'Template not found' });
  const next = row.published ? 0 : 1;
  await db.run(`UPDATE megstudio_templates SET published = ?, updated_at = ? WHERE id = ?`, [next, now(), req.params.id]);
  res.json({ published: !!next });
});

adminRouter.delete('/:id', async (req, res) => {
  await db.run(`DELETE FROM megstudio_templates WHERE id = ?`, [req.params.id]);
  res.json({ ok: true });
});

adminRouter.post('/:id/slot-image', upload.single('file'), async (req, res) => {
  const { id } = req.params;
  const slot = (req.body && req.body.slot) || '';
  if (!slot) return res.status(400).json({ error: 'slot is required' });
  if (!req.file) return res.status(400).json({ error: 'file is required' });

  const row = await db.get(`SELECT * FROM megstudio_templates WHERE id = ?`, [id]);
  if (!row) return res.status(404).json({ error: 'Template not found' });

  try {
    await objectStorage.putFile(req.file.path, req.file.filename, req.file.mimetype);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Storage upload failed' });
  }

  const url = objectStorage.publicUrl(req.file.filename);
  const credit = (req.body.credit || '').trim();
  const content = parseContent(row.content_json);
  if (!content.images) content.images = {};
  content.images[slot] = Object.assign({}, content.images[slot] || {}, { src: url });
  if (credit) content.images[slot].credit = credit;

  if (slot === 'cover-hero' && !row.preview_url) {
    await db.run(
      `UPDATE megstudio_templates SET content_json = ?, preview_url = ?, updated_at = ? WHERE id = ?`,
      [JSON.stringify(content), url, now(), id]
    );
  } else {
    await db.run(
      `UPDATE megstudio_templates SET content_json = ?, updated_at = ? WHERE id = ?`,
      [JSON.stringify(content), now(), id]
    );
  }

  const updated = await db.get(`SELECT * FROM megstudio_templates WHERE id = ?`, [id]);
  res.json({ template: toClientTemplate(updated), url: url });
});

// ── Public ────────────────────────────────────────────────────────────────────

publicRouter.get('/', async (_req, res) => {
  try {
    await ensureSeeded();
    const rows = await db.all(
      `SELECT * FROM megstudio_templates WHERE published = 1 ORDER BY sort_order ASC, name ASC`
    );
    res.json({
      templates: rows.map((r) => {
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
          preview_url: t.preview_url,
          featured: t.featured,
          sort_order: t.sort_order,
        };
      }),
    });
  } catch (e) {
    console.error('[megstudio-templates] public list', e);
    res.status(500).json({ error: 'Failed to load templates' });
  }
});

publicRouter.get('/:slugOrId', async (req, res) => {
  try {
    await ensureSeeded();
    const key = req.params.slugOrId;
    const row = await db.get(
      `SELECT * FROM megstudio_templates WHERE published = 1 AND (slug = ? OR id = ?)`,
      [key, key]
    );
    if (!row) return res.status(404).json({ error: 'Template not found' });
    res.json({ template: toClientTemplate(row) });
  } catch (e) {
    res.status(500).json({ error: 'Failed to load template' });
  }
});

module.exports = { adminRouter, publicRouter };
