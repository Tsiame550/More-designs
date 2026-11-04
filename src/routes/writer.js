/**
 * writer.js — Narrow OCR and translate proxies. Keys stay on the server.
 * Uses Cloudflare Workers AI when CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN are set.
 */

const express = require('express');
const { optionalAuth, requireAuth, blockImpersonateWrites } = require('../middleware/auth');
const { assertPlanFeature } = require('../lib/planFeatures');

const cloudflareAi = require('../lib/cloudflareAi');

const router = express.Router();

/** Compute configured. */
function configured() {
  return !!cloudflareAi.activeProvider();
}

/** Require writer ai. Returns the result of res.status.json. Writes the HTTP response. */
function requireWriterAi(req, res, next) {
  if (!configured()) {
    return res.status(503).json({ error: cloudflareAi.missingConfigError() });
  }
  if (!req.user && process.env.AI_ALLOW_ANONYMOUS === '1' && process.env.NODE_ENV !== 'production') {
    return next();
  }
  if (!req.user) {
    return res.status(401).json({ error: 'Login required for Writer AI features' });
  }
  assertPlanFeature(req.user.id, 'ai').then(/** Decode the response JSON. Writes the HTTP response. */ (check) => {
    // Free Gemini / Groq / Cloudflare tiers can be tested without Pro.
    let freeOk = cloudflareAi.activeProvider() === 'cloudflare';
    try {
      const aiRouter = require('../lib/aiRouter');
      freeOk = ['gemini', 'groq', 'cloudflare'].indexOf(aiRouter.activeProvider()) >= 0;
    } catch (_) {}
    if (!check.ok && !freeOk) {
      return res.status(403).json({
        error: check.error,
        code: check.code,
        upgrade_url: check.upgrade_url,
      });
    }
    next();
  }).catch(/** Handle a rejected require writer ai operation; run res.status.json and res.status. Writes the HTTP response. */ () => res.status(500).json({ error: 'Plan check failed' }));
}

/** Complete system and messages and max tokens. Returns text from out. */
async function complete(system, messages, maxTokens) {
  const out = await cloudflareAi.complete({ system: system, messages: messages, max_tokens: maxTokens });
  return out.text;
}

/** Compute extract json. Returns the parsed JSON value. */
function extractJSON(text) {
  const m = String(text || '').match(/```(?:json)?\s*([\s\S]*?)```/);
  return JSON.parse(m ? m[1].trim() : String(text).trim());
}

router.get('/status', optionalAuth, /** Handle GET /status requests. Writes the HTTP response. */ (_req, res) => {
  const provider = cloudflareAi.activeProvider();
  res.json({
    configured: !!provider,
    provider: provider || null,
    ocr: !!provider,
    translate: !!provider,
  });
});

router.use(requireAuth);
router.use(blockImpersonateWrites);

router.post('/ocr', requireWriterAi, /** Handle POST /ocr requests. Writes the HTTP response. */ async (req, res) => {
  const image = String((req.body && req.body.image) || '').replace(/^data:[^;]+;base64,/, '');
  const mime = String((req.body && req.body.mime) || 'image/jpeg');
  if (!image || image.length < 32) return res.status(400).json({ error: 'image is required' });
  if (image.length > 5 * 1024 * 1024) return res.status(400).json({ error: 'Image is too large' });
  const allowed = { 'image/jpeg': 1, 'image/png': 1, 'image/webp': 1, 'image/gif': 1 };
  if (!allowed[mime]) return res.status(400).json({ error: 'Use a JPEG, PNG, WebP, or GIF image.' });

  try {
    const raw = await complete(
      'You reconstruct scanned documents into structured Writer blocks. Return JSON only. Never invent citations, names, or numbers that are not visible. If a table is unclear, flatten it and say so in notes. Allowed block types: heading (level 1-3), paragraph, listItem (ordered bool), table (rows as arrays of strings), field (kind text|date|select|checkbox, label), pageBreak.',
      [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mime, data: image } },
          { type: 'text', text: 'Extract this image as {"blocks":[{"type":"paragraph","text":"..."}],"notes":""}. Preserve headings, lists, tables, and checkboxes when you can see them.' },
        ],
      }],
      4096
    );
    let parsed;
    try { parsed = extractJSON(raw); } catch (_) {
      parsed = { blocks: [{ type: 'paragraph', text: raw }], notes: 'Could not parse structured output. Plain text was kept.' };
    }
    if (!parsed || !Array.isArray(parsed.blocks)) {
      parsed = { blocks: [{ type: 'paragraph', text: raw }], notes: 'Structured output was empty.' };
    }
    res.json({ ok: true, blocks: parsed.blocks, notes: String(parsed.notes || '') });
  } catch (err) {
    console.error('[writer/ocr]', err.message);
    res.status(err.status || 502).json({ error: err.message || 'OCR failed' });
  }
});

router.post('/translate', requireWriterAi, /** Handle POST /translate requests. Writes the HTTP response. */ async (req, res) => {
  const locale = String((req.body && req.body.locale) || '').trim();
  const items = (req.body && req.body.items) || [];
  if (!locale) return res.status(400).json({ error: 'locale is required' });
  if (!Array.isArray(items) || !items.length) return res.status(400).json({ error: 'items are required' });
  if (items.length > 200) return res.status(400).json({ error: 'Too many items' });

  const slim = items.slice(0, 200).map(/** Build a result with id, text. */ (it) => ({
    id: String(it.id || ''),
    text: String(it.text || '').slice(0, 2000),
  })).filter(/** Select it.id and select it.text. */ (it) => it.id && it.text);
  if (!slim.length) return res.status(400).json({ error: 'No translatable text' });

  try {
    const raw = await complete(
      'You translate document fragments. Keep meaning, names, numbers, and URLs. Do not add commentary. Return JSON only: {"items":[{"id":"...","text":"..."}]}. Translate every item into the requested language. Keep the same ids.',
      [{
        role: 'user',
        content: 'Target language: ' + locale + '\n\n' + JSON.stringify({ items: slim }).slice(0, 14000),
      }],
      4096
    );
    let parsed = null;
    try { parsed = extractJSON(raw); } catch (_) { parsed = null; }
    if (Array.isArray(parsed)) parsed = { items: parsed };
    let out = parsed && Array.isArray(parsed.items) ? parsed.items : [];
    if (!out.length && slim.length === 1 && String(raw || '').trim()) {
      out = [{ id: slim[0].id, text: String(raw).replace(/```[\s\S]*$/, '').trim() }];
    }
    if (!out.length) return res.status(502).json({ error: 'The translator did not return usable text.' });
    res.json({ ok: true, locale: locale, items: out, provider: 'cloudflare' });
  } catch (err) {
    console.error('[writer/translate]', err.message);
    res.status(err.status || 502).json({ error: err.message || 'Translate failed' });
  }
});

module.exports = router;
