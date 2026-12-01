/**
 * routes/analytics.js — Client event tracking + admin analytics API.
 *
 * POST /analytics/track     — record event (optional auth)
 * GET  /admin/analytics     — full dashboard payload (?from=&to= ISO dates)
 */

const express = require('express');
const { optionalAuth } = require('../middleware/auth');
const { recordEvent, getAdminAnalytics } = require('../lib/analytics');

const trackRouter = express.Router();

const readerViewBuckets = new Map();
const READER_VIEW_LIMIT = 40;
const READER_VIEW_WINDOW_MS = 60 * 1000;

/** Compute reader view allowed. */
function readerViewAllowed(req) {
  const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
  const key = String(ip).split(',')[0].trim();
  const now = Date.now();
  let bucket = readerViewBuckets.get(key);
  if (!bucket || now - bucket.start > READER_VIEW_WINDOW_MS) {
    bucket = { start: now, count: 0 };
    readerViewBuckets.set(key, bucket);
  }
  bucket.count += 1;
  return bucket.count <= READER_VIEW_LIMIT;
}

trackRouter.post('/track', optionalAuth, /** Handle POST /track requests. Writes the HTTP response. */ async (req, res) => {
  const { event, payload } = req.body || {};
  const allowed = [
    'template_open', 'plugin_install', 'file_open', 'dashboard_view', 'reader_view', 'share_view',
    'page_view', 'marketing_cta_click', 'waitlist_submit',
  ];
  if (!event || !allowed.includes(event)) {
    return res.status(400).json({ error: 'Invalid event type' });
  }
  if (event === 'reader_view' && !readerViewAllowed(req)) {
    return res.status(429).json({ error: 'Rate limit exceeded' });
  }
  await recordEvent(event, {
    userId: req.user?.id || null,
    payload: payload || {},
  });
  res.json({ ok: true });
});

const adminRouter = express.Router();

adminRouter.get('/analytics', /** Handle GET /analytics requests. Writes the HTTP response. */ async (req, res) => {
  try {
    const data = await getAdminAnalytics({
      from: req.query.from,
      to: req.query.to,
    });
    res.json(data);
  } catch (err) {
    console.error('[admin/analytics]', err.message);
    res.status(400).json({ error: err.message || 'Analytics failed' });
  }
});

module.exports = { trackRouter, adminRouter };
