'use strict';

/** Slack OAuth routes for MORE Flow; only callback is unauthenticated. */
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const slack = require('../lib/flowSlack');

const router = express.Router();

/**
 * Slack redirects here without MORE's bearer token.
 * Ownership is recovered from the validated, single-use OAuth state.
 */
router.get('/callback', async (req, res) => {
  if (req.query.error) return res.redirect('/flow.html?slack=denied');
  try {
    await slack.finish({ code: req.query.code, state: req.query.state });
    return res.redirect('/flow.html?slack=connected');
  } catch (err) {
    console.warn('[flow/slack] OAuth callback failed:', err.message);
    return res.redirect('/flow.html?slack=failed');
  }
});

router.use(requireAuth);

router.post('/authorize', async (req, res) => {
  try {
    const url = await slack.begin(req.user.id);
    return res.json({ url });
  } catch (err) {
    return res.status(503).json({ error: err.message });
  }
});

router.post('/channels', async (req,res)=>{
  try { return res.json(await slack.listChannels(req.user.id,req.body?.cursor??null)); }
  catch(error){return res.status(error.status===400?400:502).json({error:error.status===400?error.message:'Unable to list Slack channels. Check access, reconnect or enter a channel ID manually.'});}
});

router.post('/connection/check', async (req, res) => {
  try { return res.json(await slack.checkAccess(req.user.id)); }
  catch (_) { return res.status(500).json({error:'Unable to check Slack connection'}); }
});

router.get('/connection', async (req, res) => {
  try {
    return res.json(await slack.status(req.user.id));
  } catch (err) {
    return res.status(500).json({ error: 'Unable to read Slack connection' });
  }
});

router.delete('/connection', async (req, res) => {
  try {
    await slack.disconnect(req.user.id);
    return res.json({ connected: false });
  } catch (err) {
    return res.status(500).json({ error: 'Unable to disconnect Slack' });
  }
});

module.exports = router;
