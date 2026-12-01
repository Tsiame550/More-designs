/**
 * routes/mediaLibrary.js — More Library (shared by every tool)
 *
 * GET /media/categories
 * GET /media/items?category=&q=&page=&limit=&shuffle=1
 * GET /media/file/:category/:id
 */

const express = require('express');
const catalog = require('../lib/mediaLibrary');

const router = express.Router();

const hits = new Map();

/** Compute limited. */
function limited(ip) {
  const now = Date.now();
  const row = hits.get(ip) || { n: 0, t: now };
  if (now - row.t > 60000) {
    row.n = 0;
    row.t = now;
  }
  row.n += 1;
  hits.set(ip, row);
  if (hits.size > 5000) hits.clear();
  return row.n > 240;
}

router.get('/categories', /** Handle GET /categories requests. Writes the HTTP response. */ function (_req, res) {
  res.json({ categories: catalog.CATEGORIES });
});

router.get('/items', /** Handle GET /items requests. Writes the HTTP response. */ async function (req, res) {
  try {
    const data = await catalog.items({
      category: req.query.category,
      q: req.query.q,
      page: req.query.page,
      limit: req.query.limit,
      shuffle: req.query.shuffle === '1' || req.query.shuffle === 'true',
    });
    res.json(data);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Failed to load library' });
  }
});

router.get('/file/:category/:id', /** Handle GET /file/:category/:id requests. Writes the HTTP response. */ async function (req, res) {
  const ip = req.ip || req.socket.remoteAddress || 'local';
  if (limited(ip)) return res.status(429).json({ error: 'Too many library requests' });
  const controller=new AbortController(),cancel=()=>{if(!res.writableEnded)controller.abort();};
  res.on('close',cancel);
  try {
    const file = await catalog.load(req.params.category, req.params.id, {
      poster: req.query.poster === '1',signal:controller.signal,
    });
    res.set('Cache-Control', 'public, max-age=86400');
    res.set('X-Content-Type-Options', 'nosniff');
    if (file.mime === 'image/svg+xml') {
      res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src data:");
    }
    res.type(file.mime);
    res.send(file.body);
  } catch (err) {
    if(!res.destroyed)res.status(err.status || 500).json({ error: err.message || 'Library file failed' });
  } finally {res.off('close',cancel);}
});

module.exports = router;
