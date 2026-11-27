/**
 * routes/deploy.js — Backend-mediated deploy (tokens stored server-side).
 */

const express = require('express');
const multer  = require('multer');
const { v4: uuidv4 } = require('uuid');
const fs      = require('fs');
const os      = require('os');

const db = require('../lib/db');
const { requireAuth } = require('../middleware/auth');
const {
  maskToken,
  maskMeta,
  encrypt,
} = require('../lib/deployEngine');
const { getUserDeployQuota, assertDeployAllowed } = require('../lib/deployLimits');
const { requireFeature } = require('../lib/planFeatures');
const jobsLib = require('../lib/jobs');
const objectStorage = require('../lib/objectStorage');
const { runJobById } = require('../jobs/runInline');

const router = express.Router();
router.use(requireAuth);

const requireExternalDeploy = requireFeature('external_deploy');

const upload = multer({
  storage: multer.diskStorage({
    destination: /** Compute destination. Returns the result of cb. */ (_req, _file, cb) => cb(null, os.tmpdir()),
    filename: /** Compute filename. Returns the result of cb. */ (_req, file, cb) => cb(null, `more-deploy-${Date.now()}-${file.originalname || 'site.zip'}`),
  }),
  limits: { fileSize: 50 * 1024 * 1024 },
});

/** Read the current time for deploy. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

const DEPLOY_PROVIDERS = ['netlify', 'ftp', 'vercel', 'github', 'cloudflare'];

/** Compute enqueue deploy job. Returns the result of res.status.json. Accesses filesystem data and writes the HTTP response. */
async function enqueueDeployJob(req, res, { type, provider, extraPayload }) {
  if (!req.file) return res.status(400).json({ error: 'zip file required (field name: zip)' });
  const format = req.body?.format || 'html';

  try {
    await require('../lib/designPublishingPolicy').assertHostedToolFile(req.user.id,req.body?.file_id);
    if (type === 'deploy.provider') {
      const limitCheck = await assertDeployAllowed(req.user.id);
      if (!limitCheck.ok) {
        return res.status(429).json({ error: limitCheck.error, quota: limitCheck });
      }
    }

    const zipKey = `jobs/inbox/${req.user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.zip`;
    await objectStorage.putFile(req.file.path, zipKey, 'application/zip');

    const job = await jobsLib.enqueue({
      type,
      userId: req.user.id,
      fileId: req.body?.file_id || null,
      payload: Object.assign({ provider, format, zipKey }, extraPayload || {}),
    });

    // Local website publishing works without a separately started worker.
    const localWebsite=type==='deploy.more'&&process.env.NODE_ENV!=='production'&&process.env.JOBS_INLINE==null;
    if (jobsLib.inlineEnabled()||localWebsite) {
      const done = await runJobById(job.id);
      if (done.status === 'failed') {
        return res.status(500).json({ error: done.error || 'Deploy job failed', job_id: done.id });
      }
      return res.status(202).json({
        ok: true,
        job_id: done.id,
        status: done.status,
        url: done.result && done.result.url,
        deploy_id: done.result && done.result.deploy_id,
        message: done.result && done.result.message,
        slug: done.result && done.result.slug,
        provider: (done.result && done.result.provider) || provider,
        poll: '/jobs/' + done.id,
      });
    }

    return res.status(202).json({
      ok: true,
      job_id: job.id,
      status: job.status,
      poll: '/jobs/' + job.id,
      message: 'Deploy queued',
    });
  } catch (err) {
    const status = err.status || 502;
    return res.status(status).json({
      error: err.message,
      quota: err.quota || undefined,
    });
  } finally {
    try { fs.unlinkSync(req.file.path); } catch (_) {}
  }
}

/** Handle deploy. Returns the result of enqueueDeployJob. */
async function handleDeploy(req, res, provider) {
  return enqueueDeployJob(req, res, { type: 'deploy.provider', provider });
}

// Owned site releases share the deploy router's authentication boundary.
router.get('/more/site',async(req,res)=>{try{if(typeof req.query.file_id!=='string')return res.status(400).json({error:'file_id is required'});res.json({site:await require('../lib/siteReleases').siteForFile(req.user.id,req.query.file_id)});}catch(e){res.status(e.status||500).json({error:e.message});}});
router.get('/more/sites/:id/releases',async(req,res)=>{try{res.json(await require('../lib/siteReleases').releases(req.user.id,req.params.id));}catch(e){res.status(e.status||500).json({error:e.message});}});
router.post('/more/sites/:id/rollback',async(req,res)=>{try{res.json(await require('../lib/siteReleases').rollback(req.user.id,req.params.id,req.body.release_id,req.body.base_release_id));}catch(e){res.status(e.status||500).json({error:e.message});}});

// GET /deploy/credentials
router.get('/credentials', /** Handle GET /credentials requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const rows = await db.all(
    `SELECT provider, meta, updated_at FROM deploy_credentials WHERE user_id = ?`,
    [req.user.id]
  );
  const quota = await getUserDeployQuota(req.user.id);
  res.json({
    credentials: rows.map(/** Build a result with provider, meta, updated_at, connected. */ r => ({
      provider: r.provider,
      meta: maskMeta(r.provider, r.meta ? JSON.parse(r.meta) : {}),
      updated_at: r.updated_at,
      connected: true,
    })),
    quota,
  });
});

// POST /deploy/credentials — external providers require Pro/Team
router.post('/credentials', requireExternalDeploy, /** Handle POST /credentials requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { provider, token, meta } = req.body || {};
  if (!provider || !DEPLOY_PROVIDERS.includes(provider)) {
    return res.status(400).json({ error: 'Invalid provider' });
  }
  if (!token || !String(token).trim()) {
    return res.status(400).json({ error: 'token is required' });
  }

  const enc = encrypt(String(token).trim());
  const metaJson = JSON.stringify(meta || {});
  const existing = await db.get(
    `SELECT id FROM deploy_credentials WHERE user_id = ? AND provider = ?`,
    [req.user.id, provider]
  );

  if (existing) {
    await db.run(
      `UPDATE deploy_credentials SET secret = ?, meta = ?, updated_at = ? WHERE id = ?`,
      [enc, metaJson, now(), existing.id]
    );
  } else {
    await db.run(
      `INSERT INTO deploy_credentials (id, user_id, provider, secret, meta, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [uuidv4(), req.user.id, provider, enc, metaJson, now(), now()]
    );
  }

  res.json({ ok: true, provider, token_hint: maskToken(token) });
});

// DELETE /deploy/credentials/:provider — external providers require Pro/Team
router.delete('/credentials/:provider', requireExternalDeploy, /** Handle DELETE /credentials/:provider requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  await db.run(
    `DELETE FROM deploy_credentials WHERE user_id = ? AND provider = ?`,
    [req.user.id, req.params.provider]
  );
  res.json({ ok: true });
});

for (const provider of DEPLOY_PROVIDERS) {
  router.post(`/${provider}`, requireExternalDeploy, upload.single('zip'), /** Complete router.post; handle deploy. */ (req, res) => handleDeploy(req, res, provider));
}

// POST /deploy/more — instant hosting on more (queued — Phase D)
router.post('/more', upload.single('zip'), /** Handle POST /more requests. Accesses database state. */ async (req, res) => {
  let title = req.body?.title || 'design';
  if (req.body?.file_id) {
    const file = await db.get(
      `SELECT name FROM files WHERE id = ? AND owner_id = ?`,
      [req.body.file_id, req.user.id]
    );
    if (file?.name) title = file.name;
  }
  return enqueueDeployJob(req, res, {
    type: 'deploy.more',
    provider: 'more',
    extraPayload: { title, fileId: req.body?.file_id || null,baseReleaseId:req.body?.base_release_id,sourceRevision:req.body?.source_revision,label:req.body?.release_label },
  });
});

// GET /deploy/more/url?file_id= — latest deploy URL for a file
router.get('/more/url', /** Handle GET /more/url requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const fileId = req.query.file_id;
  if (!fileId) return res.status(400).json({ error: 'file_id query required' });
  const row = await db.get(
    `SELECT deploy_url FROM files WHERE id = ? AND owner_id = ?`,
    [fileId, req.user.id]
  );
  if (!row?.deploy_url) {
    const site = await db.get(
      `SELECT url FROM hosted_sites WHERE file_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 1`,
      [fileId, req.user.id]
    );
    return res.json({ url: site?.url || null });
  }
  res.json({ url: row.deploy_url });
});

// GET /deploy/history
router.get('/history', /** Handle GET /history requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const rows = await db.all(
    `SELECT id, provider, status, url, message, format, error_detail, created_at
     FROM deploy_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`,
    [req.user.id]
  );
  res.json({ history: rows });
});

// DELETE /deploy/history/:id
router.delete('/history/:id', /** Handle DELETE /history/:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  await db.run(
    `DELETE FROM deploy_history WHERE id = ? AND user_id = ?`,
    [req.params.id, req.user.id]
  );
  res.json({ ok: true });
});

module.exports = router;
