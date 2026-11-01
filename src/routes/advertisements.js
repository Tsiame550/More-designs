/**
 * routes/advertisements.js — Landing page ads (banner, video, inline, cards)
 *
 * Public:
 *   GET /advertisements — active ads for landing page slots
 *
 * Admin:
 *   GET    /admin/advertisements
 *   POST   /admin/advertisements
 *   PUT    /admin/advertisements/:id
 *   DELETE /admin/advertisements/:id
 *   POST   /admin/advertisements/upload — upload banner image
 */

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const multer  = require('multer');
const path    = require('path');
const crypto  = require('crypto');

const db = require('../lib/db');
const objectStorage = require('../lib/objectStorage');

const router      = express.Router();
const adminRouter = express.Router();

const VALID_TYPES = ['banner', 'video', 'inline', 'cards'];
const VALID_SLOTS = ['top-banner', 'hero-media', 'post-hero', 'mid', 'between', 'pre-pricing', 'readly-hero'];
const VALID_CATEGORIES = ['magazine', 'newspaper', 'article'];

function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

function parsePayload(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try { return JSON.parse(raw); } catch { return {}; }
}

function formatAd(row) {
  const payload = parsePayload(row.payload);
  return {
    id:         row.id,
    name:       row.name,
    type:       row.type,
    slot:       row.slot || 'mid',
    active:     !!row.active,
    created_at: row.created_at,
    updated_at: row.updated_at,
    ...payload,
  };
}

function buildPayload(body) {
  const { type } = body;
  if (type === 'banner') {
    return {
      image_url: body.image_url || '',
      link_url:  body.link_url  || '',
      category:  VALID_CATEGORIES.includes(body.category) ? body.category : (body.category || ''),
      caption:   body.caption || '',
    };
  }
  if (type === 'video') {
    return {
      video_url: body.video_url || '',
      autoplay:  !!body.autoplay,
      loop:      !!body.loop,
      link_url:  body.link_url || '',
    };
  }
  if (type === 'inline') {
    return {
      eyebrow:     body.eyebrow     || '',
      title:       body.title       || '',
      description: body.description || '',
      cta_label:   body.cta_label   || '',
      link_url:    body.link_url    || '',
      image_url:   body.image_url   || '',
      image_side:  body.image_side  || 'right',
    };
  }
  if (type === 'cards') {
    return { cards: Array.isArray(body.cards) ? body.cards : [] };
  }
  return {};
}

function validateBody(body, isCreate = false) {
  const errors = [];
  if (isCreate || body.name !== undefined) {
    if (!body.name || !String(body.name).trim()) errors.push('name is required');
  }
  if (isCreate || body.type !== undefined) {
    if (!VALID_TYPES.includes(body.type)) {
      errors.push(`type must be one of: ${VALID_TYPES.join(', ')}`);
    }
  }
  if (body.slot !== undefined && !VALID_SLOTS.includes(body.slot)) {
    errors.push(`slot must be one of: ${VALID_SLOTS.join(', ')}`);
  }
  if (body.type === 'banner' && !body.image_url) errors.push('image_url is required for banner ads');
  if (body.type === 'video' && !body.video_url) errors.push('video_url is required for video ads');
  if (body.type === 'inline' && !body.title) errors.push('title is required for inline ads');
  if (body.type === 'cards' && (!body.cards || !body.cards.length)) {
    errors.push('at least one card is required for card ads');
  }
  return errors;
}

// ── Admin image upload ────────────────────────────────────────────────────────

const AD_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif']);
const AD_VIDEO_MIME = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const AD_UPLOAD_MIME = new Set([...AD_IMAGE_MIME, ...AD_VIDEO_MIME]);
const AD_IMAGE_MAX  = 50 * 1024 * 1024;

function adsUploadDir() {
  const dir = path.join(objectStorage.uploadsDir(), 'advertisements');
  const fs = require('fs');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function adStorageKey(filename) {
  return `advertisements/${filename}`;
}

const adImageUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, adsUploadDir()),
    filename: (_req, file, cb) => {
      const ext  = path.extname(file.originalname).toLowerCase() || '.jpg';
      const hash = crypto.randomBytes(12).toString('hex');
      cb(null, `${hash}${ext}`);
    },
  }),
  limits: { fileSize: AD_IMAGE_MAX },
  fileFilter: (_req, file, cb) => {
    if (AD_UPLOAD_MIME.has(file.mimetype)) return cb(null, true);
    cb(new Error('Only image or video files are allowed (PNG, JPEG, GIF, WebP, AVIF, MP4, WebM)'));
  },
});

// ── Public ────────────────────────────────────────────────────────────────────

router.get('/', async (req, res) => {
  try {
    const slot = (req.query.slot || '').trim();
    let sql = `SELECT * FROM advertisements WHERE active = 1`;
    const params = [];
    if (slot) {
      sql += ` AND slot = ?`;
      params.push(slot);
    }
    sql += ` ORDER BY created_at DESC`;
    const rows = await db.all(sql, params);
    res.json({ advertisements: rows.map(formatAd) });
  } catch (err) {
    console.error('[advertisements] list public', err.message);
    res.status(500).json({ error: 'Failed to load advertisements' });
  }
});

// ── Admin ───────────────────────────────────────────────────────────────────

adminRouter.get('/', async (_req, res) => {
  try {
    const rows = await db.all(`SELECT * FROM advertisements ORDER BY created_at DESC`);
    res.json({ advertisements: rows.map(formatAd) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

adminRouter.post('/', async (req, res) => {
  const body = req.body || {};
  const errors = validateBody(body, true);
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });

  const id = uuidv4();
  const ts = now();
  const payload = buildPayload(body);

  try {
    await db.run(
      `INSERT INTO advertisements (id, name, type, slot, active, payload, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        String(body.name).trim(),
        body.type,
        body.slot || 'mid',
        body.active === false ? 0 : 1,
        JSON.stringify(payload),
        ts,
        ts,
      ]
    );
    const row = await db.get(`SELECT * FROM advertisements WHERE id = ?`, [id]);
    res.status(201).json({ advertisement: formatAd(row) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

adminRouter.put('/:id', async (req, res) => {
  const existing = await db.get(`SELECT * FROM advertisements WHERE id = ?`, [req.params.id]);
  if (!existing) return res.status(404).json({ error: 'Advertisement not found' });

  const body = { ...parsePayload(existing.payload), ...existing, ...req.body };
  body.type = req.body.type ?? existing.type;
  const errors = validateBody(body, false);
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });

  const payload = buildPayload(body);
  const ts = now();

  try {
    await db.run(
      `UPDATE advertisements SET name = ?, type = ?, slot = ?, active = ?, payload = ?, updated_at = ?
       WHERE id = ?`,
      [
        String(body.name).trim(),
        body.type,
        body.slot || existing.slot || 'mid',
        body.active === false ? 0 : 1,
        JSON.stringify(payload),
        ts,
        req.params.id,
      ]
    );
    const row = await db.get(`SELECT * FROM advertisements WHERE id = ?`, [req.params.id]);
    res.json({ advertisement: formatAd(row) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

adminRouter.delete('/:id', async (req, res) => {
  try {
    const row = await db.get(`SELECT id FROM advertisements WHERE id = ?`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Advertisement not found' });
    await db.run(`DELETE FROM advertisements WHERE id = ?`, [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

adminRouter.post('/upload', adImageUpload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const key = adStorageKey(req.file.filename);
  try {
    await objectStorage.putFile(req.file.path, key, req.file.mimetype);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Storage upload failed' });
  }
  res.status(201).json({ url: objectStorage.publicUrl(key) });
});

adminRouter.post('/:id/toggle', async (req, res) => {
  try {
    const row = await db.get(`SELECT * FROM advertisements WHERE id = ?`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Advertisement not found' });
    const next = row.active ? 0 : 1;
    await db.run(
      `UPDATE advertisements SET active = ?, updated_at = ? WHERE id = ?`,
      [next, now(), req.params.id]
    );
    res.json({ active: !!next });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

adminRouter.use((err, _req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File too large (max 50 MB)' });
  }
  if (err) return res.status(400).json({ error: err.message || 'Upload failed' });
  next();
});

module.exports = { publicRouter: router, adminRouter };
