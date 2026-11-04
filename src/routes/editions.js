/**
 * routes/editions.js — Studio edition publish API (Phase 11)
 *
 * GET    /files/:id/editions              — list editions
 * POST   /files/:id/editions/publish      — publish hosted edition snapshot
 * GET    /files/:id/editions/analytics    — edition analytics
 * POST   /files/:id/editions/newsletter   — send newsletter email
 * GET    /files/:id/editions/subscriber-codes
 * POST   /files/:id/editions/subscriber-codes
 * DELETE /files/:id/editions/subscriber-codes/:codeId
 * POST   /files/:id/editions/checkout       — Stripe checkout for paid edition
 * GET    /files/:id/editions/schedules
 * POST   /files/:id/editions/schedules
 * POST   /files/:id/editions/schedules/:scheduleId/run
 * DELETE /files/:id/editions/schedules/:scheduleId
 */

const express = require('express');
const { v4: uuidv4 } = require('uuid');

const db = require('../lib/db');
const { requireAuth } = require('../middleware/auth');
const { readCanvas, writeCanvas } = require('../lib/canvas');
const { unwrapStudioDoc } = require('../lib/studioCanvas');
const { sendShareLinkEmail } = require('../lib/mailer');
const {
  now,
  hashAccessCode,
  generateAccessCode,
  publishEdition,
  getEditionAnalytics,
  formatEdition,
  publicationSlugFromDoc,
  findEditionBySlugs,
  readSnapshot,
} = require('../lib/editions');
const { buildNewsletterHtml } = require('../lib/studioNewsletter');
const { safeFetch } = require('../lib/safeFetch');

const router = express.Router({ mergeParams: true });

router.use(requireAuth);

/** Read owned file. Returns file. Accesses database state and writes the HTTP response. */
async function getOwnedFile(fileId, userId, res) {
  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [fileId]);
  if (!file) { res.status(404).json({ error: 'File not found' }); return null; }
  if (file.owner_id !== userId) { res.status(403).json({ error: 'Forbidden' }); return null; }
  return file;
}

// ── GET /files/:id/editions ───────────────────────────────────────────────────

router.get('/', /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await getOwnedFile(req.params.id, req.user.id, res);
  if (!file) return;

  const rows = await db.all(
    `SELECT * FROM publication_editions WHERE file_id = ? ORDER BY published_at DESC`,
    [file.id]
  );
  res.json({ editions: rows.map(formatEdition) });
});

// ── POST /files/:id/editions/publish ─────────────────────────────────────────

router.post('/publish', /** Handle POST /publish requests. Writes the HTTP response. */ async (req, res) => {
  const file = await getOwnedFile(req.params.id, req.user.id, res);
  if (!file) return;

  const stored = await readCanvas(file.id);
  if (!stored) return res.status(400).json({ error: 'File data not found' });
  const mag = unwrapStudioDoc(stored);
  if (!mag) return res.status(400).json({ error: 'Only Studio documents can be published' });

  try {
    const result = await publishEdition({
      file,
      canvas: mag,
      req,
      fileName: file.name,
    });

    if (!mag.publish) mag.publish = {};
    mag.publish.publishedAt = new Date().toISOString();
    mag.publish.readerUrl = result.edition.reader_url;
    mag.publish.hostedUrl = result.edition.hosted_url;
    mag.publish.feedUrl = result.edition.feed_url;
    mag.publish.editionId = result.edition.id;
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Publish failed' });
  }
});

// ── GET /files/:id/editions/analytics ─────────────────────────────────────────

router.get('/analytics', /** Handle GET /analytics requests. Writes the HTTP response. */ async (req, res) => {
  const file = await getOwnedFile(req.params.id, req.user.id, res);
  if (!file) return;

  const data = await getEditionAnalytics(file.id, req.user.id);
  res.json(data);
});

// ── POST /files/:id/editions/newsletter ───────────────────────────────────────

router.post('/newsletter', /** Handle POST /newsletter requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await getOwnedFile(req.params.id, req.user.id, res);
  if (!file) return;

  const { to, edition_id: editionId, subject } = req.body || {};
  if (!to || !String(to).includes('@')) {
    return res.status(400).json({ error: 'Valid recipient email required' });
  }

  let edition = null;
  if (editionId) {
    edition = await db.get(
      `SELECT * FROM publication_editions WHERE id = ? AND file_id = ?`,
      [editionId, file.id]
    );
  } else {
    edition = await db.get(
      `SELECT * FROM publication_editions WHERE file_id = ? ORDER BY published_at DESC LIMIT 1`,
      [file.id]
    );
  }
  if (!edition) return res.status(400).json({ error: 'Publish an edition first' });

  const canvas = await readSnapshot(edition.id) || await readCanvas(file.id);
  if (!canvas) return res.status(400).json({ error: 'Edition data not found' });

  const readerUrl = edition.reader_url || edition.hosted_url;
  const html = buildNewsletterHtml(canvas, readerUrl);
  const subj = subject || edition.newsletter_subject || file.name || 'New issue';

  await sendShareLinkEmail(String(to).trim(), req.user.name || 'Studio', subj, readerUrl, {
    htmlOverride: html,
    subjectOverride: subj,
  });

  res.json({ ok: true, sent_to: to, edition_id: edition.id });
});

// ── Subscriber codes ────────────────────────────────────────────────────────────

router.get('/subscriber-codes', /** Handle GET /subscriber-codes requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await getOwnedFile(req.params.id, req.user.id, res);
  if (!file) return;

  const canvas = await readCanvas(file.id);
  const pubSlug = publicationSlugFromDoc(canvas, file.name);

  const rows = await db.all(
    `SELECT id, publication_slug, code_label, revoked, created_at
     FROM publication_subscriber_codes WHERE owner_id = ? AND publication_slug = ?
     ORDER BY created_at DESC`,
    [req.user.id, pubSlug]
  );
  res.json({ publication_slug: pubSlug, codes: rows });
});

router.post('/subscriber-codes', /** Handle POST /subscriber-codes requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await getOwnedFile(req.params.id, req.user.id, res);
  if (!file) return;

  const canvas = await readCanvas(file.id);
  const pubSlug = publicationSlugFromDoc(canvas, file.name);
  const label = (req.body && req.body.label) || 'Subscriber';
  const plainCode = generateAccessCode();
  const id = uuidv4();
  const ts = now();

  await db.run(
    `INSERT INTO publication_subscriber_codes (id, owner_id, publication_slug, code_hash, code_label, revoked, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)`,
    [id, req.user.id, pubSlug, hashAccessCode(plainCode), label, ts]
  );

  res.status(201).json({
    code: plainCode,
    code_id: id,
    publication_slug: pubSlug,
    label,
  });
});

router.delete('/subscriber-codes/:codeId', /** Handle DELETE /subscriber-codes/:codeId requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await getOwnedFile(req.params.id, req.user.id, res);
  if (!file) return;

  await db.run(
    `UPDATE publication_subscriber_codes SET revoked = 1 WHERE id = ? AND owner_id = ?`,
    [req.params.codeId, req.user.id]
  );
  res.json({ ok: true });
});

// ── POST /files/:id/editions/checkout — paid edition Stripe checkout ──────────

router.post('/checkout', /** Handle POST /checkout requests. Performs a network request and accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await getOwnedFile(req.params.id, req.user.id, res);
  if (!file) return;

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) {
    return res.status(503).json({ error: 'Payments not configured', mode: 'preview' });
  }

  const { edition_id: editionId } = req.body || {};
  let edition = editionId
    ? await db.get(`SELECT * FROM publication_editions WHERE id = ? AND file_id = ?`, [editionId, file.id])
    : await db.get(`SELECT * FROM publication_editions WHERE file_id = ? ORDER BY published_at DESC LIMIT 1`, [file.id]);

  if (!edition) return res.status(400).json({ error: 'Publish an edition first' });
  if (edition.access_tier !== 'paid' || !edition.stripe_price_cents) {
    return res.status(400).json({ error: 'Edition is not configured for paid access' });
  }

  const origin = process.env.APP_ORIGIN || 'http://localhost:3001';
  const successUrl = `${origin}/readly/read/${encodeURIComponent(edition.publication_slug)}/${encodeURIComponent(edition.edition_slug)}?session_id={CHECKOUT_SESSION_ID}`;
  const cancelUrl = `${origin}/dashboard.html#studio`;

  const params = new URLSearchParams({
    mode: 'payment',
    success_url: successUrl,
    cancel_url: cancelUrl,
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(edition.stripe_price_cents),
    'line_items[0][price_data][product_data][name]': edition.title || 'Magazine edition',
    'line_items[0][quantity]': '1',
    'metadata[edition_id]': edition.id,
    'metadata[file_id]': file.id,
    'customer_creation': 'always',
    'payment_intent_data[metadata][edition_id]': edition.id,
  });

  const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  const data = await stripeRes.json().catch(/** Handle a rejected editions operation. */ () => ({}));
  if (!stripeRes.ok) {
    return res.status(502).json({ error: data?.error?.message || 'Stripe checkout failed' });
  }

  res.json({ mode: 'stripe', url: data.url, edition_id: edition.id });
});

// ── Edition schedules (wire ingest + edition runs) ────────────────────────────

router.get('/schedules', /** Handle GET /schedules requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await getOwnedFile(req.params.id, req.user.id, res);
  if (!file) return;

  const rows = await db.all(
    `SELECT * FROM publication_edition_schedules WHERE file_id = ? ORDER BY created_at DESC`,
    [file.id]
  );
  res.json({
    schedules: rows.map(/** Build a result with id, slot, template_action, scheduled_at, last_run_at, enabled. */ function (r) {
      let config = {};
      try { config = JSON.parse(r.config || '{}'); } catch (_) {}
      return {
        id: r.id,
        slot: r.slot,
        template_action: r.template_action,
        scheduled_at: r.scheduled_at,
        last_run_at: r.last_run_at,
        enabled: !!r.enabled,
        config,
        created_at: r.created_at,
        updated_at: r.updated_at,
      };
    }),
  });
});

router.post('/schedules', /** Handle POST /schedules requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await getOwnedFile(req.params.id, req.user.id, res);
  if (!file) return;

  const { slot, template_action: action, scheduled_at: scheduledAt, enabled, config } = req.body || {};
  if (!slot) return res.status(400).json({ error: 'slot is required' });

  const id = uuidv4();
  const ts = now();
  await db.run(
    `INSERT INTO publication_edition_schedules (
      id, file_id, owner_id, slot, template_action, scheduled_at, last_run_at, enabled, config, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id, file.id, req.user.id, slot,
      action || 'wire-rss',
      scheduledAt || null,
      null,
      enabled === false ? 0 : 1,
      JSON.stringify(config || {}),
      ts, ts,
    ]
  );

  const row = await db.get(`SELECT * FROM publication_edition_schedules WHERE id = ?`, [id]);
  res.status(201).json({ schedule: row });
});

router.post('/schedules/:scheduleId/run', /** Handle POST /schedules/:scheduleId/run requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await getOwnedFile(req.params.id, req.user.id, res);
  if (!file) return;

  const schedule = await db.get(
    `SELECT * FROM publication_edition_schedules WHERE id = ? AND file_id = ?`,
    [req.params.scheduleId, file.id]
  );
  if (!schedule) return res.status(404).json({ error: 'Schedule not found' });

  let canvas = unwrapStudioDoc(await readCanvas(file.id));
  if (!canvas) {
    return res.status(400).json({ error: 'Not a Studio file' });
  }

  let config = {};
  try { config = JSON.parse(schedule.config || '{}'); } catch (_) {}

  const result = { wire_items: 0, published: false };

  if (schedule.template_action === 'wire-rss' && config.feedUrl) {
    try {
      const feedRes = await safeFetch(config.feedUrl);
      const xml = await feedRes.text();
      const items = parseWireRss(xml);
      const page = canvas.pages && canvas.pages[0];
      if (page && items.length) {
        let y = 48;
        const m = page.margin || 56;
        const w = (page.width || 816) - m * 2;
        items.slice(0, 8).forEach(/** Update y, result.wire_items from items.slice. */ function (item) {
          page.blocks.push({
            id: 'blk_' + Math.random().toString(36).slice(2, 10),
            type: 'kicker',
            x: m, y, width: w, height: 22,
            text: 'WIRE — ' + item.title,
            fontSize: 10,
            letterSpacing: 0.5,
            color: '#7B1FA2',
            wireLine: true,
            zIndex: (page.blocks.length || 0) + 1,
          });
          y += 30;
          result.wire_items++;
        });
      }
      if (!canvas.ops) canvas.ops = {};
      if (!canvas.ops.wireLog) canvas.ops.wireLog = [];
      canvas.ops.wireLog.unshift({
        at: new Date().toISOString(),
        source: config.feedUrl,
        count: result.wire_items,
      });
      canvas.ops.wireLog = canvas.ops.wireLog.slice(0, 20);
    } catch (err) {
      return res.status(502).json({ error: 'Wire ingest failed: ' + err.message });
    }
  }

  if (!canvas.ops) canvas.ops = {};
  canvas.ops.edition = canvas.ops.edition || {};
  canvas.ops.edition.slot = schedule.slot;
  canvas.ops.edition.scheduledAt = schedule.scheduled_at || '';
  canvas.ops.edition.label = schedule.slot;

  await writeCanvas(file.id, canvas);

  if (req.body && req.body.publish) {
    const pub = await publishEdition({ file, canvas, req, fileName: file.name });
    result.published = true;
    result.edition = pub.edition;
  }

  const ts = now();
  await db.run(
    `UPDATE publication_edition_schedules SET last_run_at = ?, updated_at = ? WHERE id = ?`,
    [ts, ts, schedule.id]
  );

  res.json({ ok: true, result });
});

router.delete('/schedules/:scheduleId', /** Handle DELETE /schedules/:scheduleId requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await getOwnedFile(req.params.id, req.user.id, res);
  if (!file) return;

  await db.run(
    `DELETE FROM publication_edition_schedules WHERE id = ? AND file_id = ?`,
    [req.params.scheduleId, file.id]
  );
  res.json({ ok: true });
});

/** Parse wire rss. Returns items. */
function parseWireRss(xml) {
  const items = [];
  if (!xml || typeof xml !== 'string') return items;
  const re = /<item[^>]*>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = re.exec(xml))) {
    const block = m[1];
    const titleM = block.match(/<title[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i);
    const title = titleM ? titleM[1].replace(/<[^>]+>/g, '').trim() : '';
    if (title) items.push({ title });
  }
  return items;
}

module.exports = router;
