'use strict';
const express = require('express');
const { requireAuth, blockImpersonateWrites } = require('../middleware/auth');
const rateLimits = require('../lib/rateLimitStore');
const service = require('../lib/webworksAssistant');
const router = express.Router();
router.use(requireAuth, blockImpersonateWrites);
router.get('/status', (_req, res) => {
  const cfg = service.config();
  res.json({ connected: !!(cfg.token && cfg.model),vision:cfg.vision });
});
router.post('/messages', async (req, res) => {
  const body = req.body || {};
  if (typeof body.message !== 'string' || !body.message.trim() || body.message.length > 6000 || !body.context || !body.context.scope || !['create', 'edit', 'review', 'ask'].includes(body.context.scope.task) || !Array.isArray(body.context.scope.ids) || body.context.scope.ids.length > 120 || body.context.scope.ids.some(id => typeof id !== 'string') || typeof body.context.scope.replace !== 'boolean' || !Array.isArray(body.history) || body.history.length > 16 || body.history.some(m => !m || !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string' || m.content.length > 8000) || JSON.stringify(body.context).length > 180000) return res.status(400).json({ error: 'The request is too large or incomplete. Try a smaller scope.' });
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 60000);
  const cancel = () => { if (!res.writableEnded) controller.abort(); };
  res.on('close', cancel);
  try {
    const rate = await rateLimits.consume('webworks-assistant:' + req.user.id, 40, 3600000);
    if (!rate.ok) { res.set('Retry-After', String(rate.retryAfterSeconds || 60)); return res.status(429).json({ error: 'You have reached the hourly AI request limit. Please try again later.' }); }
    const reply = await service.complete(body, controller.signal);
    res.json(reply);
  } catch (error) {
    if (!res.destroyed) res.status(controller.signal.aborted ? 504 : error.status || 502).json({ error: controller.signal.aborted ? 'The request took too long. Your design is unchanged.' : error.status ? error.message : 'AI is temporarily unavailable. Your design is unchanged.' });
  } finally { clearTimeout(timer); res.off('close', cancel); }
});
module.exports = router;
