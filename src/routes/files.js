/**
 * routes/files.js — more Backend
 *
 * GET    /files              — list all files for current user (own + team)
 * POST   /files              — create a new file
 * GET    /files/:id          — get file metadata + full canvas data
 * PUT    /files/:id          — full replace of canvas data
 * PATCH  /files/:id          — update metadata only (name, thumbnail)
 * DELETE /files/:id          — delete file + canvas data from disk
 */

const express = require('express');
const fs      = require('fs');
const path    = require('path');
const { v4: uuidv4 } = require('uuid');

const db                        = require('../lib/db');
const { requireAuth, blockImpersonateWrites } = require('../middleware/auth');
const { readCanvas, writeCanvas, deleteCanvas, getCanvasMeta } = require('../lib/canvas');
const { assertCanCreateFile } = require('../lib/planLimits');
const { validateDesignDocument, isTemplateBundle, isPendingHtmlImport } = require('../lib/documentSchema');
const { emptyWriterDocument, validateWriterDocument } = require('../lib/writerDocument');
const saveBatches = require('../lib/saveBatches');
const saveMetrics = require('../lib/saveMetrics');

/**
 * Build the permission message explaining which requested operation is restricted to the file owner.
 */
function ownerOnlyMessage(action) {
  return `Only the file owner can ${action}. Collaborators can edit the canvas but not change file settings.`;
}

/**
 * Return the current UTC timestamp in database date/time format.
 */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

const router = express.Router();
router.use(requireAuth);
router.use(blockImpersonateWrites);

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Project a database file row into API metadata and optionally attach canvas data when a second argument
 * was supplied.
 */
function formatFile(row, canvas) {
  const out = {
    id:           row.id,
    name:         row.name,
    kind:         row.kind || 'design',
    owner_id:     row.owner_id,
    thumbnail:    row.thumbnail || null,
    created_at:   row.created_at,
    updated_at:   row.updated_at,
    last_opened:  row.last_opened || null,
  };
  if (arguments.length >= 2) out.data = canvas;
  return out;
}

/**
 * FIX #2 / #3: Check if the requesting user has access to a file — either as
 * owner or as a team member who has the file shared into their team.
 * Returns { file, isOwner } or sends a 403/404 and returns null.
 */
async function getAccessibleFile(fileId, userId, res) {
  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [fileId]);
  if (!file) { res.status(404).json({ error: 'File not found' }); return null; }
  if (file.hidden) { res.status(404).json({ error: 'File not found' }); return null; }
  if (file.deleted_at) { res.status(404).json({ error: 'File is in trash' }); return null; }

  if (file.owner_id === userId) return { file, isOwner: true };

  // Check team membership
  const teamAccess = await db.get(
    `SELECT tf.id FROM team_files tf
     JOIN team_members tm ON tm.team_id = tf.team_id
     WHERE tf.file_id = ? AND tm.user_id = ?
     LIMIT 1`,
    [fileId, userId]
  );
  if (teamAccess) return { file, isOwner: false };

  res.status(403).json({ error: 'Forbidden' });
  return null;
}

// ── Validate canvas payload ────────────────────────────────────────────────────
// FIX #7: Reject obviously malformed canvas payloads before writing to disk.

/**
 * Validate the minimum Studio document/page shape before writing it; send a 400 response and return false
 * for malformed data.
 */
function validateStudio(data, res) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    res.status(400).json({ error: 'data must be a JSON object' });
    return false;
  }
  if (data.product !== 'studio') {
    res.status(400).json({ error: 'data.product must be "studio"' });
    return false;
  }
  if (!Array.isArray(data.pages) || data.pages.length === 0) {
    res.status(400).json({ error: 'data.pages must be a non-empty array' });
    return false;
  }
  for (const page of data.pages) {
    if (!page || typeof page !== 'object') {
      res.status(400).json({ error: 'Each page must be an object' });
      return false;
    }
    if (typeof page.id !== 'string' || !page.id) {
      res.status(400).json({ error: 'Each page must have a string id' });
      return false;
    }
    if (!Array.isArray(page.blocks)) {
      res.status(400).json({ error: 'Each studio page must have a blocks array' });
      return false;
    }
  }
  return true;
}

/**
 * Validate Flowmap product data before persistence, reporting malformed input through the supplied
 * response.
 */
function validateFlowmap(data, res) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    res.status(400).json({ error: 'data must be a JSON object' });
    return false;
  }
  if (data.product !== 'flowmap') {
    res.status(400).json({ error: 'data.product must be "flowmap"' });
    return false;
  }
  if (!Array.isArray(data.nodes)) {
    res.status(400).json({ error: 'data.nodes must be an array' });
    return false;
  }
  if (!Array.isArray(data.edges)) {
    res.status(400).json({ error: 'data.edges must be an array' });
    return false;
  }
  for (const node of data.nodes) {
    if (!node || typeof node !== 'object' || typeof node.id !== 'string' || !node.id) {
      res.status(400).json({ error: 'Each node must have a string id' });
      return false;
    }
    if (typeof node.type !== 'string' || !node.type) {
      res.status(400).json({ error: 'Each node must have a string type' });
      return false;
    }
  }
  for (const edge of data.edges) {
    if (!edge || typeof edge !== 'object' || typeof edge.from !== 'string' || typeof edge.to !== 'string') {
      res.status(400).json({ error: 'Each edge must have from and to node ids' });
      return false;
    }
  }
  if (data.canvas != null) {
    if (data.canvas.product !== 'studio') {
      res.status(400).json({ error: 'data.canvas.product must be "studio" when present' });
      return false;
    }
    return validateStudio(data.canvas, res);
  }
  return true;
}

/**
 * Check that tool data is an object with the expected product identifier and delegate specialized product
 * validation when required.
 */
function validateToolProduct(data, product, res) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    res.status(400).json({ error: 'data must be a JSON object' });
    return false;
  }
  if (data.product !== product) {
    res.status(400).json({ error: 'data.product must be "' + product + '"' });
    return false;
  }
  if (product === 'flowmap') {
    return validateFlowmap(data, res);
  }
  if (product === 'writer') {
    return validateWriterDocument(data, res);
  }
  return true;
}

/**
 * Choose the validation rules for the incoming product instead of treating every tool payload as a Webworks
 * design document.
 */
function validateCanvas(data, res) {
  if (data?.product === 'studio') {
    return validateStudio(data, res);
  }
  if (data?.product === 'photolab' || data?.product === 'flowmap' || data?.product === 'codebridge' || data?.product === 'writer' || data?.product === 'formbuilder') {
    return validateToolProduct(data, data.product, res);
  }
  return validateDesignDocument(data, res);
}

// ── GET /files ────────────────────────────────────────────────────────────────
// FIX #4: Return owned files PLUS files shared into any team the user belongs to.

router.get('/', /** Handle GET / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const ownFiles = await db.all(
    `SELECT * FROM files
     WHERE owner_id = ? AND COALESCE(hidden, 0) = 0 AND deleted_at IS NULL
     ORDER BY updated_at DESC`,
    [req.user.id]
  );

  const teamFiles = await db.all(
    `SELECT DISTINCT f.* FROM files f
     JOIN team_files tf ON tf.file_id = f.id
     JOIN team_members tm ON tm.team_id = tf.team_id
     WHERE tm.user_id = ? AND f.owner_id != ?
       AND COALESCE(f.hidden, 0) = 0 AND f.deleted_at IS NULL
     ORDER BY f.updated_at DESC`,
    [req.user.id, req.user.id]
  );

  // Deduplicate (a user could own a file that's also in a team)
  const seen = new Set();
  const files = [];
  for (const f of [...ownFiles, ...teamFiles]) {
    if (!seen.has(f.id)) { seen.add(f.id); files.push(f); }
  }

  res.json({ files: files.map(/** Format file. */ f => formatFile(f)) });
});

// ── GET /files/trash ──────────────────────────────────────────────────────────

router.get('/trash', /** Handle GET /trash requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const rows = await db.all(
    `SELECT * FROM files
     WHERE owner_id = ? AND deleted_at IS NOT NULL
     ORDER BY deleted_at DESC`,
    [req.user.id]
  );
  res.json({ files: rows.map(/** Build a result with deleted_at. */ f => ({ ...formatFile(f), deleted_at: f.deleted_at })) });
});

// ── POST /files ───────────────────────────────────────────────────────────────

router.post('/', /** Handle POST / requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const { name, data, kind } = req.body;
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'name is required' });
  }
  const TOOL_KINDS = ['studio', 'photolab', 'flowmap', 'codebridge', 'writer', 'formbuilder'];
  const fileKind = TOOL_KINDS.includes(kind) ? kind : 'design';

  const user = await db.get(`SELECT plan FROM users WHERE id = ?`, [req.user.id]);
  const limitCheck = await assertCanCreateFile(req.user.id, user?.plan, fileKind);
  if (!limitCheck.ok) {
    return res.status(403).json({
      error: limitCheck.error,
      code: limitCheck.code,
      limit: limitCheck.limit,
      kind: limitCheck.kind,
    });
  }

  const id = uuidv4();
  const ts = now();

  await db.run(
    `INSERT INTO files (id, owner_id, name, kind, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [id, req.user.id, name.trim(), fileKind, ts, ts]
  );

  let canvas = data;
  if (!canvas) {
    if (fileKind === 'studio') {
      canvas = require('../../js/studio-catalog').create('blank');
    } else if (fileKind === 'photolab') {
      canvas = { product: 'photolab', version: 1, src: '', filters: { brightness: 100, contrast: 100, saturation: 100, blur: 0, grayscale: 0, rotate: 0, flipH: false, flipV: false } };
    } else if (fileKind === 'flowmap') {
      canvas = {
        product: 'flowmap',
        version: 2,
        pipeline: 'studio',
        viewport: { panX: 0, panY: 0, zoom: 1 },
        nodes: [],
        edges: [],
        canvas: null,
      };
    } else if (fileKind === 'codebridge') {
      canvas = { product: 'codebridge', version: 1, html: '<h1>Hello</h1>\n<p>Edit HTML, CSS, and JS — preview updates live.</p>', css: 'body { font-family: system-ui; padding: 24px; }', js: '' };
    } else if (fileKind === 'writer') {
      canvas = emptyWriterDocument({ title: name.trim() });
    } else if (fileKind === 'formbuilder') {
      canvas = {
        product: 'formbuilder',
        version: 1,
        title: name.trim(),
        source: { product: 'writer', title: '' },
        fields: [],
        index: [],
        settings: {
          notifyEmail: '',
          webhookUrl: '',
          thankYouMessage: 'Thanks — your response was saved.',
          redirectUrl: '',
          submitLabel: 'Submit',
        },
        brand: null,
      };
    } else {
      canvas = { pages: [{ id: uuidv4(), name: 'Page 1', nodes: [] }], version: 1 };
    }
  }
  if (fileKind === 'studio') {
    if (!validateStudio(canvas, res)) return;
  } else if (TOOL_KINDS.includes(fileKind) && fileKind !== 'studio') {
    if (!validateToolProduct(canvas, fileKind, res)) return;
  } else if (!validateCanvas(canvas, res)) {
    return;
  }
  await writeCanvas(id, canvas);

  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [id]);
  res.status(201).json({ file: formatFile(file, canvas), revision: 1 });
});

// ── GET /files/:id ────────────────────────────────────────────────────────────
// FIX #2: Team members can now fetch file data (not just the owner).

router.get('/:id', /** Handle GET /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const access = await getAccessibleFile(req.params.id, req.user.id, res);
  if (!access) return;
  const { file } = access;

  await db.run(`UPDATE files SET last_opened = ? WHERE id = ?`, [now(), file.id]);

  const canvas = await readCanvas(file.id);
  const meta = await getCanvasMeta(file.id);
  const out = formatFile(file, canvas);
  if (meta) out.revision = meta.revision;
  res.json({ file: out });
});

// ── PUT /files/:id ────────────────────────────────────────────────────────────
// Full document replace with optional revision lock + idempotent save_batch_id (Phase B).

router.put('/:id', /** Handle PUT /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const t0 = Date.now();
  const access = await getAccessibleFile(req.params.id, req.user.id, res);
  if (!access) return;
  const { file } = access;

  const {
    data,
    name,
    thumbnail,
    revision: bodyRevision,
    save_batch_id: bodyBatchId,
    client_id: bodyClientId,
    base_version: bodyBaseVersion,
  } = req.body || {};
  if (!data) return res.status(400).json({ error: 'data is required' });
  if (!validateCanvas(data, res)) return;

  const saveBatchId = (req.headers['x-save-batch-id'] || bodyBatchId || '').toString().trim() || null;
  const clientId = (req.headers['x-client-id'] || bodyClientId || '').toString().trim() || null;

  const headerRev = req.headers['x-canvas-revision'] != null
    ? parseInt(req.headers['x-canvas-revision'], 10)
    : NaN;
  const baseFromBody = bodyBaseVersion != null ? parseInt(bodyBaseVersion, 10) : NaN;
  const revFromBody = bodyRevision != null ? parseInt(bodyRevision, 10) : NaN;
  const expectedRevision = Number.isFinite(headerRev)
    ? headerRev
    : (Number.isFinite(baseFromBody) ? baseFromBody
      : (Number.isFinite(revFromBody) ? revFromBody : null));

  const payloadBytes = Buffer.byteLength(JSON.stringify(data), 'utf8');

  // Idempotent replay: same batch already applied → return prior revision (no double-write)
  if (saveBatchId) {
    const gate = await saveBatches.claimOrReplay(file.id, saveBatchId, clientId, expectedRevision);
    if (gate.kind === 'replay') {
      const meta = await getCanvasMeta(file.id);
      const updated = await db.get(`SELECT * FROM files WHERE id = ?`, [file.id]);
      saveMetrics.recordSave({
        fileId: file.id, bytes: payloadBytes, ms: Date.now() - t0,
        revision: gate.revision, idempotent: true, clientId,
      });
      return res.json({
        file: formatFile(updated, meta ? meta.data : data),
        revision: gate.revision,
        idempotent: true,
        save_batch_id: saveBatchId,
      });
    }
    if (gate.kind === 'busy') {
      return res.status(409).json({
        error: 'Save batch is still applying. Retry shortly.',
        code: 'save_batch_busy',
        save_batch_id: saveBatchId,
      });
    }
  }

  const writeResult = await writeCanvas(file.id, data, {
    expectedRevision: Number.isFinite(expectedRevision) ? expectedRevision : null,
  });

  if (writeResult.conflict) {
    if (saveBatchId) await saveBatches.abandonBatch(file.id, saveBatchId);
    const meta = await getCanvasMeta(file.id);
    saveMetrics.recordSave({
      fileId: file.id, bytes: payloadBytes, ms: Date.now() - t0,
      revision: writeResult.revision, conflict: true, clientId,
    });
    return res.status(409).json({
      error: 'Document was updated elsewhere. Reload to get the latest version.',
      code: 'revision_conflict',
      revision: writeResult.revision,
      server_data: meta ? meta.data : null,
    });
  }

  if (saveBatchId) {
    await saveBatches.completeBatch(file.id, saveBatchId, writeResult.revision);
  }

  const ts = now();

  await db.run(
    `UPDATE files SET name = COALESCE(?, name), thumbnail = COALESCE(?, thumbnail), updated_at = ? WHERE id = ?`,
    [name || null, thumbnail || null, ts, file.id]
  );

  const updated = await db.get(`SELECT * FROM files WHERE id = ?`, [file.id]);
  saveMetrics.recordSave({
    fileId: file.id, bytes: payloadBytes, ms: Date.now() - t0,
    revision: writeResult.revision, clientId,
  });
  res.json({
    file: formatFile(updated, data),
    revision: writeResult.revision,
    save_batch_id: saveBatchId || undefined,
  });
});

// ── PATCH /files/:id ─────────────────────────────────────────────────────────
// Metadata-only update — owner only (renaming/thumbnail is an ownership action)

router.patch('/:id', /** Handle PATCH /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [req.params.id]);
  if (!file) return res.status(404).json({ error: 'File not found' });
  if (file.owner_id !== req.user.id) {
    return res.status(403).json({ error: ownerOnlyMessage('rename or update metadata'), code: 'OWNER_ONLY' });
  }

  const { name, thumbnail } = req.body;
  if (!name && !thumbnail) return res.status(400).json({ error: 'Nothing to update' });

  await db.run(
    `UPDATE files SET name = COALESCE(?, name), thumbnail = COALESCE(?, thumbnail), updated_at = ? WHERE id = ?`,
    [name || null, thumbnail || null, now(), file.id]
  );

  const updated = await db.get(`SELECT * FROM files WHERE id = ?`, [file.id]);
  res.json({ file: formatFile(updated) });
});

// ── DELETE /files/:id ─────────────────────────────────────────────────────────
// Soft-delete — moves to trash (owner only)

router.delete('/:id', /** Handle DELETE /:id requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [req.params.id]);
  if (!file) return res.status(404).json({ error: 'File not found' });
  if (file.owner_id !== req.user.id) {
    return res.status(403).json({ error: ownerOnlyMessage('move this file to trash'), code: 'OWNER_ONLY' });
  }
  if (file.deleted_at) return res.json({ ok: true, already_trashed: true });

  const ts = now();
  await db.run(`UPDATE files SET deleted_at = ?, updated_at = ? WHERE id = ?`, [ts, ts, file.id]);
  res.json({ ok: true, deleted_at: ts });
});

// ── POST /files/:id/restore ─────────────────────────────────────────────────────

router.post('/:id/restore', /** Handle POST /:id/restore requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [req.params.id]);
  if (!file) return res.status(404).json({ error: 'File not found' });
  if (file.owner_id !== req.user.id) {
    return res.status(403).json({ error: ownerOnlyMessage('restore this file from trash'), code: 'OWNER_ONLY' });
  }
  if (!file.deleted_at) return res.json({ ok: true, file: formatFile(file) });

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

  const ts = now();
  await db.run(
    `UPDATE files SET deleted_at = NULL, updated_at = ? WHERE id = ?`,
    [ts, file.id]
  );
  const updated = await db.get(`SELECT * FROM files WHERE id = ?`, [file.id]);
  res.json({ ok: true, file: formatFile(updated) });
});

// ── DELETE /files/:id/permanent ─────────────────────────────────────────────────

router.delete('/:id/permanent', /** Handle DELETE /:id/permanent requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const file = await db.get(`SELECT * FROM files WHERE id = ?`, [req.params.id]);
  if (!file) return res.status(404).json({ error: 'File not found' });
  if (file.owner_id !== req.user.id) {
    return res.status(403).json({ error: ownerOnlyMessage('permanently delete this file'), code: 'OWNER_ONLY' });
  }

  await db.run(`DELETE FROM files WHERE id = ?`, [file.id]);
  deleteCanvas(file.id);
  res.json({ ok: true });
});

module.exports = router;