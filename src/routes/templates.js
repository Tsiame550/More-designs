/**
 * src/routes/templates.js — more Template Management
 */

'use strict';

const { Router } = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../lib/db');
const { requireAuth } = require('../middleware/auth');
const { writeCanvas } = require('../lib/canvas');
const { assertCanCreateFile } = require('../lib/planLimits');
const { htmlToCanvasData, canvasFromTemplateCode } = require('../lib/htmlToCanvas');
const { isTemplateBundle } = require('../lib/documentSchema');

const adminRouter = Router();
const publicRouter = Router();

function templateFormat(code){
  try{return JSON.parse(code).moreNativeTemplate===1?'native':'html';}catch{return 'html';}
}

// Explicit admin mutation: replace only Webworks templates, never user projects.
adminRouter.post('/publish-native-collection', async (req,res)=>{
  if(req.body?.replaceExisting!==true)return res.status(400).json({error:'replaceExisting must be true'});
  try {res.json(await require('../lib/nativeTemplateCatalog').publish(db));}
  catch(error){console.error('[templates] collection publish failed:',error.message);res.status(500).json({error:'Could not publish the collection. The previous catalog was retained.'});}
});

/** Read the current time for templates. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/** Parse template. Returns an object containing id, name, category, description, preview_url, code. */
function parseTemplate(row) {
  if (!row) return null;
  return {
    id:          row.id,
    name:        row.name,
    category:    row.category,
    description: row.description || '',
    preview_url: row.preview_url || '',
    code:        row.code || '',
    featured:    !!row.featured,
    published:   !!row.published,
    created_at:  row.created_at,
    updated_at:  row.updated_at,
    format: templateFormat(row.code),
  };
}

const VALID_CATEGORIES = [
  'Business','Portfolio','Agency','Ecommerce',
  'Restaurant','Blog','Landing Page','SaaS','Education',
];

// ─── Admin Routes ─────────────────────────────────────────────────────────────

// GET /admin/templates
adminRouter.get('/', /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const rows = await db.all(`SELECT * FROM templates ORDER BY created_at DESC`);
    res.json({ templates: rows.map(parseTemplate) });
  } catch (e) {
    console.error('[templates] list error:', e);
    res.status(500).json({ error: 'Failed to load templates' });
  }
});

// POST /admin/templates
adminRouter.post('/', /** Handle POST / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { name, category, description, preview_url, code, featured, published } = req.body;
  if (!name || !name.trim())  return res.status(400).json({ error: 'name is required' });
  if (!code || !code.trim())  return res.status(400).json({ error: 'code is required' });
  if (!VALID_CATEGORIES.includes(category)) return res.status(400).json({ error: 'Invalid category' });

  const id = uuidv4();
  const ts = now();
  try {
    await db.run(
      `INSERT INTO templates
         (id, name, category, description, preview_url, code, featured, published, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)`,
      [id, name.trim(), category, (description||'').trim(), (preview_url||'').trim(),
       code.trim(), featured ? 1 : 0, published ? 1 : 0, ts]
    );
    const row = await db.get(`SELECT * FROM templates WHERE id=$1`, [id]);
    res.status(201).json({ template: parseTemplate(row) });
  } catch (e) {
    console.error('[templates] create error:', e);
    res.status(500).json({ error: 'Failed to create template' });
  }
});

// PUT /admin/templates/:id
adminRouter.put('/:id', /** Handle PUT /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { id } = req.params;
  const { name, category, description, preview_url, code, featured, published } = req.body;
  if (!name || !name.trim())  return res.status(400).json({ error: 'name is required' });
  if (!code || !code.trim())  return res.status(400).json({ error: 'code is required' });
  if (!VALID_CATEGORIES.includes(category)) return res.status(400).json({ error: 'Invalid category' });

  try {
    const existing = await db.get(`SELECT id FROM templates WHERE id=$1`, [id]);
    if (!existing) return res.status(404).json({ error: 'Template not found' });

    await db.run(
      `UPDATE templates SET
         name=$2, category=$3, description=$4, preview_url=$5, code=$6,
         featured=$7, published=$8, updated_at=$9
       WHERE id=$1`,
      [id, name.trim(), category, (description||'').trim(), (preview_url||'').trim(),
       code.trim(), featured ? 1 : 0, published ? 1 : 0, now()]
    );
    const row = await db.get(`SELECT * FROM templates WHERE id=$1`, [id]);
    res.json({ template: parseTemplate(row) });
  } catch (e) {
    console.error('[templates] update error:', e);
    res.status(500).json({ error: 'Failed to update template' });
  }
});

// DELETE /admin/templates/:id
adminRouter.delete('/:id', /** Handle DELETE /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await db.get(`SELECT id FROM templates WHERE id=$1`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Template not found' });
    await db.run(`DELETE FROM templates WHERE id=$1`, [req.params.id]);
    res.json({ ok: true });
  } catch (e) {
    console.error('[templates] delete error:', e);
    res.status(500).json({ error: 'Failed to delete template' });
  }
});

// POST /admin/templates/:id/toggle-publish
adminRouter.post('/:id/toggle-publish', /** Handle POST /:id/toggle-publish requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { id } = req.params;
  try {
    const row = await db.get(`SELECT published FROM templates WHERE id=$1`, [id]);
    if (!row) return res.status(404).json({ error: 'Template not found' });
    const next = row.published ? 0 : 1;
    await db.run(`UPDATE templates SET published=$2, updated_at=$3 WHERE id=$1`, [id, next, now()]);
    res.json({ published: !!next });
  } catch (e) {
    console.error('[templates] toggle error:', e);
    res.status(500).json({ error: 'Failed to toggle publish status' });
  }
});

// POST /admin/templates/:id/clone
adminRouter.post('/:id/clone', /** Handle POST /:id/clone requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { id } = req.params;
  try {
    const src = await db.get(`SELECT * FROM templates WHERE id=$1`, [id]);
    if (!src) return res.status(404).json({ error: 'Template not found' });

    const newId = uuidv4();
    const ts = now();
    await db.run(
      `INSERT INTO templates
         (id, name, category, description, preview_url, code, featured, published, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)`,
      [newId, `${src.name} (copy)`, src.category, src.description||'',
       src.preview_url||'', src.code||'', 0, 0, ts]
    );
    const row = await db.get(`SELECT * FROM templates WHERE id=$1`, [newId]);
    res.status(201).json({ template: parseTemplate(row) });
  } catch (e) {
    console.error('[templates] clone error:', e);
    res.status(500).json({ error: 'Failed to clone template' });
  }
});

// ─── Public Routes ────────────────────────────────────────────────────────────

// GET /templates
publicRouter.get('/', /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const aliases={saas:'SaaS',portfolio:'Portfolio',business:'Business',agency:'Agency',landing:'Landing Page'};
  const category=aliases[req.query.category] || req.query.category;
  const search=String(req.query.q||'').trim().slice(0,200);
  try {
    let sql = `SELECT id, name, category, description, preview_url, featured, created_at, code
               FROM templates WHERE published=1`;
    const params = [];
    if (category && VALID_CATEGORIES.includes(category)) {
      sql += ` AND category=$1`;
      params.push(category);
    }
    if(search){params.push('%'+search.toLowerCase()+'%');sql+=` AND (LOWER(name) LIKE $${params.length} OR LOWER(description) LIKE $${params.length})`;}
    sql += ` ORDER BY featured DESC, created_at DESC`;
    const rows = await db.all(sql, params);
    res.json({ templates: rows.map(/** Build a result with id, name, category, description, preview_url, featured. */ r => ({
      id: r.id, name: r.name, category: r.category,
      description: r.description||'', preview_url: r.preview_url||'',
      featured: !!r.featured, created_at: r.created_at, format: templateFormat(r.code),
    }))});
  } catch (e) {
    res.status(500).json({ error: 'Failed to load templates' });
  }
});

// GET /templates/:id
publicRouter.get('/:id', /** Handle GET /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await db.get(
      `SELECT * FROM templates WHERE id=$1 AND published=1`, [req.params.id]
    );
    if (!row) return res.status(404).json({ error: 'Template not found' });
    res.json({ template: parseTemplate(row) });
  } catch (e) {
    res.status(500).json({ error: 'Failed to load template' });
  }
});

// POST /templates/:id/use — create a new file from template (auth)
publicRouter.post('/:id/use', requireAuth, /** Handle POST /:id/use requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const row = await db.get(
      `SELECT * FROM templates WHERE id=$1 AND published=1`, [req.params.id]
    );
    if (!row) return res.status(404).json({ error: 'Template not found' });

    const user = await db.get(`SELECT plan FROM users WHERE id = ?`, [req.user.id]);
    const limitCheck = await assertCanCreateFile(req.user.id, user?.plan, 'design');
    if (!limitCheck.ok) {
      return res.status(403).json({
        error: limitCheck.error,
        code: limitCheck.code,
        limit: limitCheck.limit,
        kind: limitCheck.kind,
      });
    }

    const id = uuidv4();
    const ts = new Date().toISOString().replace('T', ' ').replace('Z', '');
    const fileName = (req.body?.name || row.name || 'Untitled').trim();

    await db.run(
      `INSERT INTO files (id, owner_id, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`,
      [id, req.user.id, fileName, ts, ts]
    );

    let canvas = canvasFromTemplateCode(row.code || '');
    if (isTemplateBundle(canvas)) {
      // Store bundle as-is — client imports via moreHtmlImport.importBundle
    } else if (canvas.morePendingTemplateHtml) {
      // Pending rich import — no server-side HTML parsing
    }
    await writeCanvas(id, canvas);

    const file = await db.get(`SELECT * FROM files WHERE id = ?`, [id]);
    res.status(201).json({
      file: {
        id: file.id,
        name: file.name,
        created_at: file.created_at,
        updated_at: file.updated_at,
      },
      template_id: row.id,
    });
  } catch (e) {
    console.error('[templates] use error:', e);
    res.status(500).json({ error: 'Failed to create file from template' });
  }
});

module.exports = { adminRouter, publicRouter };