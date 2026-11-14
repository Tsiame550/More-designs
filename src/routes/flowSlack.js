'use strict';

/** Slack OAuth routes for MORE Flow; only callback is unauthenticated. */
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const slack = require('../lib/flowSlack');
const crypto=require('node:crypto');
const COOKIE='__Secure-more-flow-slack-oauth';
const cookieOptions={httpOnly:true,secure:true,sameSite:'lax',path:'/flow/slack/callback'};

const router = express.Router();

/**
 * Slack redirects here without MORE's bearer token.
 * Ownership is recovered from the validated, single-use OAuth state.
 */
router.get('/callback', async (req, res) => {
  res.set('Cache-Control','no-store');
  const state=req.query.state,binding=req.cookies?.[COOKIE];
  if(typeof state!=='string'||!/^[a-f0-9]{64}$/.test(state)||
     typeof binding!=='string'||!/^[a-f0-9]{64}$/.test(binding)||
     !crypto.timingSafeEqual(Buffer.from(state),Buffer.from(binding)))
    return res.redirect('/flow.html?slack=failed');
  res.clearCookie(COOKIE,cookieOptions);
  try {
    if(req.query.error){await slack.cancel(state);return res.redirect('/flow.html?slack=denied');}
    await slack.finish({ code: req.query.code, state: req.query.state });
    return res.redirect('/flow.html?slack=connected');
  } catch (err) {
    console.warn('[flow/slack] OAuth callback failed');
    return res.redirect('/flow.html?slack=failed');
  }
});

router.use(requireAuth);
router.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});

router.post('/authorize', async (req, res) => {
  try {
    const url = await slack.begin(req.user.id);
    res.cookie(COOKIE,new URL(url).searchParams.get('state'),{...cookieOptions,maxAge:10*60*1000});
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
