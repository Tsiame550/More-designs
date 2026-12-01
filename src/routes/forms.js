/**
 * routes/forms.js — Public form submit + authenticated response list/CSV.
 *
 * POST   /forms/:fileId/submit     — public (honeypot + rate limit)
 * GET    /files/:id/form-responses — owner/team
 * GET    /files/:id/form-responses/export.csv
 * DELETE /files/:id/form-responses/:rid
 */
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../lib/db');
const { requireAuth } = require('../middleware/auth');
const rateLimitStore = require('../lib/rateLimitStore');
const { sendFormSubmissionEmail } = require('../lib/mailer');
const { readCanvas } = require('../lib/canvas');

const publicRouter = express.Router();
const fileRouter = express.Router({ mergeParams: true });

/** Read the current time for forms. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Check whether access. Returns an object containing file, allowed. Accesses database state. */
async function canAccess(fileId, userId) {
  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [fileId]);
  if (!file || file.hidden) return { file: null, allowed: false };
  if (file.owner_id === userId) return { file, allowed: true };
  const teamAccess = await db.get(
    `SELECT tf.id FROM team_files tf
     JOIN team_members tm ON tm.team_id = tf.team_id
     WHERE tf.file_id = ? AND tm.user_id = ?
     LIMIT 1`,
    [fileId, userId]
  );
  return { file, allowed: !!teamAccess };
}

/** Format row. Returns an object containing id, file_id, created_at, ip, payload. */
function formatRow(row) {
  let payload = {};
  try { payload = JSON.parse(row.payload || '{}'); } catch (_) { payload = {}; }
  return {
    id: row.id,
    file_id: row.file_id,
    created_at: row.created_at,
    ip: row.ip || null,
    payload,
  };
}

/** Load form envelope. Returns an object containing file, data. Accesses database state. */
async function loadFormEnvelope(fileId) {
  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [fileId]);
  if (!file) return null;
  let data = {};
  try {
    data = (await readCanvas(fileId)) || {};
  } catch (_) {
    data = {};
  }
  return { file, data };
}

// ── Public submit ─────────────────────────────────────────────────────────────

publicRouter.post('/:fileId/submit', /** Handle POST /:fileId/submit requests. Performs a network request and accesses database state and writes the HTTP response. */ async (req, res) => {
  const fileId = req.params.fileId;
  const ip = String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim() || 'unknown';

  // Honeypot — bots fill hidden fields
  if (req.body && (req.body._gotcha || req.body.website || req.body.url_confirm)) {
    return res.json({ ok: true, id: 'ignored' });
  }

  const limited = await rateLimitStore.consume(`form:${fileId}:${ip}`, 12, 60 * 60 * 1000);
  if (!limited.ok) {
    return res.status(429).json({ error: 'Too many submissions. Try again later.' });
  }

  const packed = await loadFormEnvelope(fileId);
  if (!packed || !packed.file) return res.status(404).json({ error: 'Form not found' });
  const { file } = packed;
  let data=packed.data;
  if(req.query.release){
    const release=await db.get('SELECT r.form_schema_json FROM hosted_site_releases r JOIN hosted_sites s ON s.id=r.site_id WHERE r.id=? AND s.file_id=? AND s.active_release_id=r.id',[String(req.query.release),fileId]);
    if(!release?.form_schema_json)return res.status(409).json({error:'This website version is no longer live. Reload the page.'});
    data=Object.assign({},data,JSON.parse(release.form_schema_json));
  }
  if (file.hidden) return res.status(404).json({ error: 'Form not found' });

  const fields = Array.isArray(data.fields) ? data.fields : [];
  const answers = (req.body && req.body.answers && typeof req.body.answers === 'object')
    ? req.body.answers
    : (req.body || {});
  delete answers._gotcha;
  delete answers.website;
  delete answers.url_confirm;

  const nativeError=require('../lib/nativeFormSubmission').validate(data,answers);
  if(nativeError)return res.status(400).json({error:nativeError});

  // Validate required
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    if (!f || !f.required) continue;
    const key = f.name || f.id;
    const val = answers[key];
    if (f.kind === 'checkbox') {
      if (!(val === true || val === 'true' || val === 'on' || val === '1')) {
        return res.status(400).json({ error: (f.label || key) + ' is required' });
      }
    } else if (val == null || String(val).trim() === '') {
      return res.status(400).json({ error: (f.label || key) + ' is required' });
    }
  }

  // Strip unknown keys larger than 200KB total
  const payload = {};
  Object.keys(answers).forEach(/** Update v, payload.k from Object.keys. */ function (k) {
    if (k.charAt(0) === '_') return;
    let v = answers[k];
    if (typeof v === 'string' && v.length > 200000) v = v.slice(0, 200000);
    if (Array.isArray(v)) v = v.map(String).slice(0, 50);
    payload[k] = v;
  });
  const raw = JSON.stringify(payload);
  if (raw.length > 400000) return res.status(413).json({ error: 'Submission too large' });

  const id = uuidv4();
  const ts = now();
  await db.run(
    `INSERT INTO form_submissions (id, file_id, payload, ip, created_at) VALUES (?, ?, ?, ?, ?)`,
    [id, fileId, raw, ip.slice(0, 64), ts]
  );

  const settings = (data.settings && typeof data.settings === 'object') ? data.settings : {};
  const notify = String(settings.notifyEmail || '').trim();
  if (notify && notify.includes('@')) {
    try {
      await sendFormSubmissionEmail(notify, {
        formTitle: data.title || file.name || 'Form',
        submissionId: id,
        answers: payload,
        createdAt: ts,
      });
    } catch (err) {
      console.error('[forms] notify email failed:', err.message);
    }
  }

  const webhook = String(settings.webhookUrl || '').trim();
  if (webhook && /^https?:\/\//i.test(webhook)) {
    try {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(/** Defer ctrl.abort until this scheduled callback. */ function () { ctrl.abort(); }, 4000) : null;
      await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          form_id: fileId,
          submission_id: id,
          title: data.title || file.name,
          created_at: ts,
          answers: payload,
        }),
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (timer) clearTimeout(timer);
    } catch (err) {
      console.error('[forms] webhook failed:', err.message);
    }
  }

  const thankYou = String(settings.thankYouMessage || 'Thanks — your response was saved.');
  const redirect = String(settings.redirectUrl || '').trim();
  res.status(201).json({
    ok: true,
    id,
    message: thankYou,
    redirect: redirect || null,
  });
});

// ── Auth responses ────────────────────────────────────────────────────────────

fileRouter.get('/', requireAuth, /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { file, allowed } = await canAccess(req.params.id, req.user.id);
  if (!file) return res.status(404).json({ error: 'File not found' });
  if (!allowed) return res.status(403).json({ error: 'Forbidden' });

  const rows = await db.all(
    `SELECT * FROM form_submissions WHERE file_id = ? ORDER BY created_at DESC LIMIT 500`,
    [file.id]
  );
  res.json({ responses: rows.map(formatRow), count: rows.length });
});

fileRouter.get('/export.csv', requireAuth, /** Handle GET /export.csv requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { file, allowed } = await canAccess(req.params.id, req.user.id);
  if (!file) return res.status(404).json({ error: 'File not found' });
  if (!allowed) return res.status(403).json({ error: 'Forbidden' });

  const rows = await db.all(
    `SELECT * FROM form_submissions WHERE file_id = ? ORDER BY created_at ASC LIMIT 2000`,
    [file.id]
  );
  const keys = {};
  const parsed = rows.map(formatRow);
  parsed.forEach(/** Visit each entry while preparing forms. */ function (r) {
    Object.keys(r.payload || {}).forEach(/** Update keys.k from Object.keys. */ function (k) { keys[k] = true; });
  });
  const cols = ['id', 'created_at'].concat(Object.keys(keys).sort());
  /** Compute csv cell. Returns s. */
  function csvCell(v) {
    const s = v == null ? '' : String(v);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  const lines = [cols.join(',')];
  parsed.forEach(/** Collect this entry in lines. */ function (r) {
    lines.push(cols.map(/** Compute csv cell. */ function (c) {
      if (c === 'id') return csvCell(r.id);
      if (c === 'created_at') return csvCell(r.created_at);
      const v = r.payload[c];
      return csvCell(Array.isArray(v) ? v.join('; ') : v);
    }).join(','));
  });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="form-responses.csv"');
  res.send(lines.join('\n'));
});

fileRouter.delete('/:rid', requireAuth, /** Handle DELETE /:rid requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { file, allowed } = await canAccess(req.params.id, req.user.id);
  if (!file) return res.status(404).json({ error: 'File not found' });
  if (!allowed) return res.status(403).json({ error: 'Forbidden' });
  const row = await db.get(
    `SELECT id FROM form_submissions WHERE id = ? AND file_id = ?`,
    [req.params.rid, file.id]
  );
  if (!row) return res.status(404).json({ error: 'Response not found' });
  await db.run(`DELETE FROM form_submissions WHERE id = ?`, [row.id]);
  res.json({ ok: true });
});

module.exports = { publicRouter, fileRouter };
