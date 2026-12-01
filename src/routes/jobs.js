/**
 * routes/jobs.js — job status + artifact download (Phase D)
 */

'use strict';

const express = require('express');
const { requireAuth } = require('../middleware/auth');
const jobs = require('../lib/jobs');
const objectStorage = require('../lib/objectStorage');

const router = express.Router();
router.use(requireAuth);

/** Check whether access. */
function canAccess(job, userId) {
  return job && job.user_id === userId;
}

// GET /jobs/:id
router.get('/:id', /** Handle GET /:id requests. Writes the HTTP response. */ async (req, res) => {
  const job = await jobs.getJob(req.params.id);
  if (!job || !canAccess(job, req.user.id)) {
    return res.status(404).json({ error: 'Job not found' });
  }
  res.json({ job });
});

// GET /jobs/:id/download — stream artifact when succeeded
router.get('/:id/download', /** Handle GET /:id/download requests. Writes the HTTP response. */ async (req, res) => {
  const job = await jobs.getJob(req.params.id);
  if (!job || !canAccess(job, req.user.id)) {
    return res.status(404).json({ error: 'Job not found' });
  }
  if (job.status !== 'succeeded' || !job.result || !job.result.key) {
    return res.status(409).json({ error: 'Artifact not ready', status: job.status });
  }
  try {
    const buf = await objectStorage.getBuffer(job.result.key);
    const filename = job.result.filename || 'download.bin';
    const type = job.result.content_type || 'application/octet-stream';
    res.setHeader('Content-Type', type);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buf);
  } catch (err) {
    res.status(404).json({ error: err.message || 'Artifact missing' });
  }
});

module.exports = router;
