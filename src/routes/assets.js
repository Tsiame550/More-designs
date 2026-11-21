/**
 * routes/assets.js — more Backend
 *
 * POST   /assets          — upload an image/font asset
 * GET    /assets          — list all assets for current user
 * DELETE /assets/:id      — delete asset + object from storage
 *
 * Local files are served at /uploads/* (server.js). S3/R2 uses public URL from adapter.
 */

const express = require('express');
const multer  = require('multer');
const path    = require('path');
const crypto  = require('crypto');
const { v4: uuidv4 } = require('uuid');

const db              = require('../lib/db');
const { requireAuth } = require('../middleware/auth');
const { assertStorageAvailable } = require('../lib/userStorage');
const objectStorage   = require('../lib/objectStorage');

const router = express.Router();
router.use(requireAuth);

const ALLOWED_MIME = new Set([
  'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml',
  'image/avif',
  'video/mp4', 'video/webm', 'video/quicktime', 'video/ogg',
  'font/ttf', 'font/otf', 'font/woff', 'font/woff2',
  'application/octet-stream',
]);

const VIDEO_EXT = new Set(['.mp4', '.webm', '.mov', '.m4v', '.ogv']);
const MAX_SIZE = 80 * 1024 * 1024; // photos and short video clips

const storage = multer.diskStorage({
  destination: /** Compute destination. Returns the result of cb. */ (_req, _file, cb) => cb(null, objectStorage.uploadsDir()),
  filename: /** Compute filename. */ (_req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase() || '';
    const hash = crypto.randomBytes(12).toString('hex');
    cb(null, `${hash}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_SIZE },
  fileFilter: /** Compute file filter. Returns the result of cb. */ (_req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype)) return cb(null, true);
    const ext = path.extname(file.originalname).toLowerCase();
    if (['.ttf','.otf','.woff','.woff2'].includes(ext)) return cb(null, true);
    if (VIDEO_EXT.has(ext)) return cb(null, true);
    cb(new Error(`File type not allowed: ${file.mimetype}`));
  },
});

/** Read the current time for assets. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Format asset. Returns an object containing id, name, filename, mime_type, size, url. */
function formatAsset(row) {
  return {
    id:           row.id,
    name:         row.name,
    filename:     row.filename,
    mime_type:    row.mime_type,
    size:         row.size,
    url:          objectStorage.publicUrl(row.filename),
    storage:      objectStorage.getDriver(),
    created_at:   row.created_at,
  };
}

// ── POST /assets ──────────────────────────────────────────────────────────────

router.post('/', upload.single('file'), /** Handle POST / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const quota = await assertStorageAvailable(req.user.id, req.file.size);
  if (!quota.ok) return res.status(413).json({ error: quota.error });

  try {
    await objectStorage.putFile(req.file.path, req.file.filename, req.file.mimetype);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Storage upload failed' });
  }

  const id = uuidv4();
  const ts = now();

  await db.run(
    `INSERT INTO assets (id, owner_id, name, filename, mime_type, size, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      req.user.id,
      req.file.originalname,
      req.file.filename,
      req.file.mimetype,
      req.file.size,
      ts,
    ]
  );

  const asset = await db.get(`SELECT * FROM assets WHERE id = ?`, [id]);
  res.status(201).json({ asset: formatAsset(asset) });
});

// ── GET /assets ───────────────────────────────────────────────────────────────

router.get('/', /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { type } = req.query;

  let rows;
  if (type === 'image') {
    rows = await db.all(
      `SELECT * FROM assets WHERE owner_id = ? AND mime_type LIKE 'image/%' ORDER BY created_at DESC`,
      [req.user.id]
    );
  } else if (type === 'font') {
    rows = await db.all(
      `SELECT * FROM assets WHERE owner_id = ? AND (mime_type LIKE 'font/%' OR name LIKE '%.ttf' OR name LIKE '%.otf' OR name LIKE '%.woff%') ORDER BY created_at DESC`,
      [req.user.id]
    );
  } else {
    rows = await db.all(
      `SELECT * FROM assets WHERE owner_id = ? ORDER BY created_at DESC`,
      [req.user.id]
    );
  }

  res.json({ assets: rows.map(formatAsset) });
});

// ── DELETE /assets/:id ────────────────────────────────────────────────────────

// Same-origin image reads keep private/S3 uploads usable in canvas captures
// without sending storage URLs or credentials to the model or another host.
router.get('/:id/file', async (req,res)=>{
  try {
    const asset=await db.get('SELECT * FROM assets WHERE id = ? AND owner_id = ?',[req.params.id,req.user.id]);
    if(!asset)return res.status(404).json({error:'Image not found.'});
    if(!String(asset.mime_type).startsWith('image/'))return res.status(415).json({error:'This asset is not an image.'});
    if(asset.size>4*1024*1024)return res.status(413).json({error:'Choose an image smaller than 4 MB.'});
    const body=await objectStorage.getBuffer(asset.filename);
    if(res.destroyed)return;
    if(body.length>4*1024*1024)return res.status(413).json({error:'Choose an image smaller than 4 MB.'});
    res.set('Cache-Control','private, no-store');res.set('X-Content-Type-Options','nosniff');
    if(asset.mime_type==='image/svg+xml')res.set('Content-Security-Policy',"sandbox; default-src 'none'");
    res.type(asset.mime_type).send(body);
  } catch (_) {if(!res.destroyed)res.status(502).json({error:'The uploaded image could not be loaded.'});}
});

router.delete('/:id', /** Handle DELETE /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const asset = await db.get(`SELECT * FROM assets WHERE id = ?`, [req.params.id]);
  if (!asset) return res.status(404).json({ error: 'Asset not found' });
  if (asset.owner_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

  try {
    await objectStorage.remove(asset.filename);
  } catch (err) {
    console.warn('[assets] storage delete failed:', err.message);
  }

  await db.run(`DELETE FROM assets WHERE id = ?`, [asset.id]);
  res.json({ ok: true });
});

router.use(/** Complete router.use; decode the response JSON. Writes the HTTP response. */ (err, _req, res, _next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File too large (max 20 MB)' });
  }
  res.status(400).json({ error: err.message || 'Upload failed' });
});

module.exports = router;
