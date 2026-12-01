/**
 * routes/shared.js — more Backend (public share + reader)
 */

const express = require('express');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const db = require('../lib/db');
const { recordEvent } = require('../lib/analytics');
const { requireAuth } = require('../middleware/auth');
const { readCanvas, writeCanvas: writeCanvasLib } = require('../lib/canvas');
const { unwrapStudioDoc } = require('../lib/studioCanvas');
const { assertCanCreateFile } = require('../lib/planLimits');

const router = express.Router();

/** Read the current time for shared. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Resolve share. Returns an object containing share, file. Accesses database state and writes the HTTP response. */
async function resolveShare(token, res) {
  const share = await db.get(`SELECT * FROM shares WHERE token = ?`, [token]);
  if (!share) { res.status(404).json({ error: 'Share link not found' }); return null; }

  if (share.expires_at) {
    const expired = new Date(share.expires_at.replace(' ', 'T') + 'Z') < new Date();
    if (expired) { res.status(410).json({ error: 'Share link has expired' }); return null; }
  }

  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [share.file_id]);
  if (!file) { res.status(404).json({ error: 'File not found' }); return null; }
  if (file.hidden) { res.status(404).json({ error: 'File not found' }); return null; }

  return { share, file };
}

/** Validate canvas. Writes the HTTP response. */
function validateCanvas(data, res) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    res.status(400).json({ error: 'data must be a JSON object' }); return false;
  }
  if (!Array.isArray(data.pages)) {
    res.status(400).json({ error: 'data.pages must be an array' }); return false;
  }
  if (data.pages.length === 0) {
    res.status(400).json({ error: 'data.pages must contain at least one page' }); return false;
  }
  if (data.product === 'studio') {
    for (const page of data.pages) {
      if (!page || typeof page !== 'object') {
        res.status(400).json({ error: 'Each page must be an object' }); return false;
      }
      if (typeof page.id !== 'string' || !page.id) {
        res.status(400).json({ error: 'Each page must have a string id' }); return false;
      }
      if (!Array.isArray(page.blocks)) {
        res.status(400).json({ error: 'Each page must have a blocks array' }); return false;
      }
    }
    return true;
  }
  for (const page of data.pages) {
    if (!page || typeof page !== 'object') {
      res.status(400).json({ error: 'Each page must be an object' }); return false;
    }
    if (typeof page.id !== 'string' || !page.id) {
      res.status(400).json({ error: 'Each page must have a string id' }); return false;
    }
    const hasNodes = Array.isArray(page.nodes);
    const hasElements = page.elements !== null && typeof page.elements === 'object' && !Array.isArray(page.elements);
    if (!hasNodes && !hasElements) {
      res.status(400).json({ error: 'Each page must have a nodes array or elements object' }); return false;
    }
  }
  return true;
}

router.get('/:token', /** Handle GET /:token requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const result = await resolveShare(req.params.token, res);
  if (!result) return;
  const { share, file } = result;

  const owner = await db.get(`SELECT id, name, email, avatar_url FROM users WHERE id = ?`, [file.owner_id]);
  const canvas = await readCanvas(file.id);

  recordEvent('share_view', {
    userId: null,
    payload: { share_id: share.id, file_id: file.id, role: share.role },
  });

  res.json({
    share: {
      id: share.id,
      role: share.role,
      label: share.label,
      expires_at: share.expires_at,
    },
    file: {
      id: file.id,
      name: file.name,
      thumbnail: file.thumbnail,
      updated_at: file.updated_at,
      owner: {
        id: owner?.id,
        name: owner?.name,
        email: owner?.email,
        avatar_url: owner?.avatar_url,
      },
      data: canvas,
    },
    can_edit: share.role === 'editor',
    can_comment: share.role === 'editor' || share.role === 'commenter' || share.role === 'suggester',
    can_suggest: share.role === 'editor' || share.role === 'suggester',
  });
});

router.put('/:token', /** Handle PUT /:token requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const result = await resolveShare(req.params.token, res);
  if (!result) return;
  const { share, file } = result;

  if (share.role !== 'editor') {
    return res.status(403).json({ error: 'This share link is view-only' });
  }

  const { data, thumbnail } = req.body;
  if (!data) return res.status(400).json({ error: 'data is required' });
  if (!validateCanvas(data, res)) return;

  const ts = now();

  await db.run(
    `UPDATE files SET thumbnail = COALESCE(?, thumbnail), updated_at = ? WHERE id = ?`,
    [thumbnail || null, ts, file.id]
  );

  await writeCanvasLib(file.id, data);

  if (global.wsRelay) {
    global.wsRelay.broadcast(file.id, {
      type: 'delta',
      userId: `shared:${share.id}`,
      patch: data,
    });
  }

  const updated = await db.get(`SELECT * FROM files WHERE id = ?`, [file.id]);
  res.json({ ok: true, updated_at: updated.updated_at });
});

const {
  buildDocumentHtml,
  buildReaderDocumentHtml,
  buildRssFeed,
  readerAccessDeniedHtml,
  checkReaderAccess,
} = require('../lib/studioExport');
const megExport = require('./studio-export');

router.get('/:token/preview', /** Handle GET /:token/preview requests. Writes the HTTP response. */ async (req, res) => {
  const result = await resolveShare(req.params.token, res);
  if (!result) return;
  const { file } = result;
  const canvas = unwrapStudioDoc(await readCanvas(file.id));
  if (!canvas) {
    return res.status(400).json({ error: 'Preview only available for Studio files' });
  }
  const base = (process.env.MAGIC_LINK_BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  res.type('html').send(buildDocumentHtml(canvas, file.name, base));
});

router.get('/:token/read', /** Handle GET /:token/read requests. Writes the HTTP response. */ async (req, res) => {
  const result = await resolveShare(req.params.token, res);
  if (!result) return;
  const { share, file } = result;

  const editionsLib = require('../lib/editions');
  const edition = await editionsLib.findLatestEditionForShare(share.id);
  const canvas = edition
    ? await editionsLib.readSnapshot(edition.id)
    : unwrapStudioDoc(await readCanvas(file.id));

  if (!canvas) {
    return res.status(400).json({ error: 'Reader edition only available for Studio files' });
  }

  const subs = edition
    ? await editionsLib.loadSubscriberCodes(edition.publication_slug)
    : [];

  let accessOk = false;
  if (edition) {
    accessOk = await editionsLib.checkEditionAccess(edition, req, { subscriberCodes: subs });
  } else {
    accessOk = checkReaderAccess(canvas, req);
  }

  if (!accessOk) {
    const pub = canvas.mastheadText || (canvas.issue && canvas.issue.publication) || file.name;
    return res.status(402).type('html').send(readerAccessDeniedHtml(pub));
  }

  const base = (process.env.MAGIC_LINK_BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const pub = canvas.mastheadText || (canvas.issue && canvas.issue.publication) || file.name || 'Publication';

  recordEvent('reader_view', {
    userId: null,
    payload: {
      share_id: share.id,
      file_id: file.id,
      token: req.params.token,
      edition_id: edition ? edition.id : null,
    },
  });

  if (edition) {
    await editionsLib.bumpEditionViews(edition.id);
  }

  res.setHeader('X-Studio-Publication', pub);
  if (edition) res.setHeader('X-Studio-Edition', edition.id);
  res.type('html').send(buildReaderDocumentHtml(canvas, file.name, base));
});

router.get('/:token/feed', /** Handle GET /:token/feed requests. Writes the HTTP response. */ async (req, res) => {
  const result = await resolveShare(req.params.token, res);
  if (!result) return;
  const { file } = result;
  const editionsLib = require('../lib/editions');
  const share = result.share;
  const edition = await editionsLib.findLatestEditionForShare(share.id);
  const canvas = edition
    ? await editionsLib.readSnapshot(edition.id)
    : unwrapStudioDoc(await readCanvas(file.id));
  if (!canvas) {
    return res.status(400).json({ error: 'RSS feed only available for Studio files' });
  }
  const base = (process.env.MAGIC_LINK_BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const readerUrl = edition && edition.hosted_url
    ? edition.hosted_url
    : base + '/readly/read?token=' + encodeURIComponent(req.params.token);
  res.type('application/rss+xml').send(buildRssFeed(canvas, {
    baseUrl: base,
    readerUrl,
    fileName: file.name,
    token: req.params.token,
  }));
});

router.get('/:token/pdf', /** Handle GET /:token/pdf requests. Writes the HTTP response. */ async (req, res) => {
  const result = await resolveShare(req.params.token, res);
  if (!result) return;
  const { file } = result;
  const canvas = unwrapStudioDoc(await readCanvas(file.id));
  if (!canvas) {
    return res.status(400).json({ error: 'PDF only available for Studio files' });
  }
  const base = (process.env.MAGIC_LINK_BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const html = buildDocumentHtml(canvas, file.name, base);
  const pdf = await megExport.renderPdf(html, canvas);
  if (!pdf) return res.status(503).json({ error: 'PDF engine unavailable' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="' + (file.name || 'magazine').replace(/[^\w\-]+/g, '-') + '.pdf"');
  res.send(pdf);
});

router.get('/:token/epub', /** Handle GET /:token/epub requests. Writes the HTTP response. */ async (req, res) => {
  const result = await resolveShare(req.params.token, res);
  if (!result) return;
  const { file } = result;
  const canvas = unwrapStudioDoc(await readCanvas(file.id));
  if (!canvas) {
    return res.status(400).json({ error: 'EPUB only available for Studio files' });
  }
  const base = (process.env.MAGIC_LINK_BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const { buffer, filename } = megExport.buildEpubZip(canvas, file.name, base);
  res.setHeader('Content-Type', 'application/epub+zip');
  res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"');
  res.send(buffer);
});

router.post('/:token/duplicate', requireAuth, /** Handle POST /:token/duplicate requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const result = await resolveShare(req.params.token, res);
  if (!result) return;
  const { file } = result;
  const canvas = await readCanvas(file.id);
  if (!canvas) return res.status(404).json({ error: 'File data not found' });

  const user = await db.get(`SELECT plan FROM users WHERE id = ?`, [req.user.id]);
  const limitCheck = await assertCanCreateFile(req.user.id, user?.plan, file.kind || 'design');
  if (!limitCheck.ok) {
    return res.status(403).json({
      error: limitCheck.error,
      code: limitCheck.code,
      limit: limitCheck.limit,
      kind: limitCheck.kind,
    });
  }

  const newId = uuidv4();
  const ts = now();
  const copyName = (file.name || 'Untitled') + ' (copy)';

  await db.run(
    `INSERT INTO files (id, owner_id, name, kind, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [newId, req.user.id, copyName, file.kind || 'design', ts, ts]
  );
  await writeCanvasLib(newId, canvas);

  const created = await db.get(`SELECT * FROM files WHERE id = ?`, [newId]);
  res.status(201).json({
    file: { id: created.id, name: created.name, kind: created.kind },
  });
});

module.exports = router;
