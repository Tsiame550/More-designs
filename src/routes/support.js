/**
 * routes/support.js — User support requests
 */

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../lib/db');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

/** Read the current time for support. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

router.post('/', optionalAuth, /** Handle POST / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { email, subject, body } = req.body || {};
  const fromEmail = (email || req.user?.email || '').trim();
  if (!fromEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail)) {
    return res.status(400).json({ error: 'Valid email required' });
  }
  if (!body || !String(body).trim()) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const id = uuidv4();
  const ts = now();
  try {
    await db.run(
      `INSERT INTO support_requests (id, user_id, email, subject, body, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'open', ?)`,
      [id, req.user?.id || null, fromEmail, (subject || 'Support request').trim(), String(body).trim(), ts]
    );

    try {
      const { sendSupportEmail } = require('../lib/mailer');
      if (typeof sendSupportEmail === 'function') {
        await sendSupportEmail(fromEmail, subject || 'Support request', body);
      }
    } catch (_) {
      console.log('[support] New request', id, fromEmail, subject || '');
    }

    res.status(201).json({ ok: true, id });
  } catch (err) {
    console.error('[support]', err.message);
    res.status(500).json({ error: 'Could not submit request' });
  }
});

module.exports = router;
