/**
 * ai.js — more Backend
 * Writer, Studio, and app.html call /ai/messages. Tokens stay on the server.
 * Providers: Gemini (preferred) → Groq → Cloudflare Workers AI.
 */

const express = require('express');
const { optionalAuth } = require('../middleware/auth');
const { assertPlanFeature } = require('../lib/planFeatures');
const rateLimitStore = require('../lib/rateLimitStore');
const { envInt } = require('../lib/costCaps');

const router = express.Router();

const aiRouter = require('../lib/aiRouter');
const cloudflareAi = require('../lib/cloudflareAi');

/** Compute ai configured. */
function aiConfigured() {
  return !!aiRouter.activeProvider();
}

/** Require ai access. Returns the result of res.status.json. Writes the HTTP response. */
function requireAiAccess(req, res, next) {
  if (!aiConfigured()) {
    return res.status(503).json({ error: aiRouter.missingConfigError() });
  }
  if (!req.user && process.env.AI_ALLOW_ANONYMOUS === '1' && process.env.NODE_ENV !== 'production') {
    return next();
  }
  if (!req.user) {
    return res.status(401).json({ error: 'Login required for AI features' });
  }
  assertPlanFeature(req.user.id, 'ai').then(/** Decode the response JSON. Writes the HTTP response. */ async (check) => {
    // Free provider tiers are available for signed-in testing, including the free plan.
    const freeOk = ['cloudflare', 'gemini', 'groq'].indexOf(aiRouter.activeProvider()) >= 0;
    if (!check.ok && !freeOk) {
      return res.status(403).json({
        error: check.error,
        code: check.code,
        upgrade_url: check.upgrade_url,
      });
    }
    const max = envInt('AI_RATE_MAX', 60);
    const windowMs = envInt('AI_RATE_WINDOW_MS', 60 * 60 * 1000);
    if (max > 0) {
      const limited = await rateLimitStore.consume(`ai:${req.user.id}`, max, windowMs);
      if (!limited.ok) {
        res.set('Retry-After', String(limited.retryAfterSeconds || 60));
        return res.status(429).json({
          error: 'AI rate limit reached. Try again later.',
          code: 'AI_RATE_LIMITED',
          retry_after_seconds: limited.retryAfterSeconds,
        });
      }
    }
    next();
  }).catch(/** Handle a rejected require ai access operation; run res.status.json and res.status. Writes the HTTP response. */ () => res.status(500).json({ error: 'Plan check failed' }));
}

router.get('/status', optionalAuth, /** Handle GET /status requests. Writes the HTTP response. */ (_req, res) => {
  const provider = aiRouter.activeProvider();
  const freeAccess = ['gemini', 'groq', 'cloudflare'].indexOf(provider) >= 0;
  res.json({
    configured: !!provider,
    provider: provider || null,
    model: aiRouter.textModel(),
    chain: aiRouter.providerChain(false),
    visionChain: aiRouter.providerChain(true),
    image: cloudflareAi.configured(),
    libraryFirst: process.env.AI_IMAGE_PREFER_LIBRARY !== '0',
    freeAccess: freeAccess,
    requiresAuth: process.env.AI_ALLOW_ANONYMOUS !== '1' || process.env.NODE_ENV === 'production',
  });
});

router.post('/messages', optionalAuth, requireAiAccess, /** Handle POST /messages requests. Writes the HTTP response. */ async (req, res) => {
  const { max_tokens, system, messages, response_format } = req.body || {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages array is required' });
  }

  try {
    const out = await aiRouter.complete({ system: system, messages: messages, max_tokens: max_tokens, response_format: response_format?.type === 'json_object' ? {type:'json_object'} : undefined });
    res.json({ text: out.text, model: out.model, provider: out.provider, finish_reason: out.finish_reason });
  } catch (err) {
    console.error('[ai] Proxy failed:', err.message);
    res.status(err.status || 502).json({ error: err.message || 'AI proxy request failed', code: err.code });
  }
});

router.post('/image', optionalAuth, requireAiAccess, /** Handle POST /image requests. Writes the HTTP response. */ async (req, res) => {
  if (!cloudflareAi.configured()) {
    return res.status(503).json({
      error: 'Image generation needs Cloudflare FLUX keys. More prefers Library / Openverse photos by default.',
    });
  }
  try {
    const out = await aiRouter.generateImage(req.body || {});
    res.json(out);
  } catch (err) {
    console.error('[ai/image]', err.message);
    res.status(err.status || 502).json({ error: err.message || 'Image generation failed', code: err.code });
  }
});

module.exports = router;
