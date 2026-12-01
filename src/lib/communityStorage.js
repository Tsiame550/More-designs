/**
 * communityStorage.js — Snapshot / cover paths for Library creations
 */
'use strict';

const { normalizeStoredDesign } = require('./legacyStudioMigration');

const fs = require('fs');
const path = require('path');

/** Compute root dir. Returns the result of path.resolve. */
function rootDir() {
  return path.resolve(process.env.FILES_DIR || './file-data', 'community');
}

/** Compute snapshots dir. Returns the result of path.join. */
function snapshotsDir() {
  return path.join(rootDir(), 'snapshots');
}

/** Compute covers dir. Returns the result of path.join. */
function coversDir() {
  return path.join(rootDir(), 'covers');
}

/** Ensure dirs. Accesses filesystem data. */
function ensureDirs() {
  fs.mkdirSync(snapshotsDir(), { recursive: true });
  fs.mkdirSync(coversDir(), { recursive: true });
}

/** Capture path. Returns the result of path.join. */
function snapshotPath(creationId) {
  return path.join(snapshotsDir(), `${creationId}.json`);
}

/** Write snapshot. Accesses filesystem data. */
function writeSnapshot(creationId, data) {
  ensureDirs();
  const fp = snapshotPath(creationId);
  fs.writeFileSync(fp, JSON.stringify(data), 'utf8');
  return `community/snapshots/${creationId}.json`;
}

/** Read snapshot. Accesses filesystem data. */
function readSnapshot(relOrId) {
  ensureDirs();
  let fp;
  if (relOrId && (String(relOrId).includes('/') || String(relOrId).endsWith('.json'))) {
    fp = path.resolve(process.env.FILES_DIR || './file-data', String(relOrId).replace(/^\/+/, ''));
  } else {
    fp = snapshotPath(relOrId);
  }
  if (!fs.existsSync(fp)) return null;
  try {
    return normalizeStoredDesign(JSON.parse(fs.readFileSync(fp, 'utf8')));
  } catch {
    return null;
  }
}

/** Delete snapshot. Accesses filesystem data. */
function deleteSnapshot(creationId) {
  try {
    const fp = snapshotPath(creationId);
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
  } catch (_) { /* ignore */ }
}

/** Write cover from data url. Accesses filesystem data. */
function writeCoverFromDataUrl(creationId, dataUrl) {
  const raw = String(dataUrl || '');
  const m = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(raw);
  if (!m) return '';
  let buf;
  try {
    buf = Buffer.from(m[2], 'base64');
  } catch {
    return '';
  }
  if (!buf.length || buf.length > 1_200_000) return '';
  ensureDirs();
  const kind = m[1].toLowerCase();
  const ext = kind === 'jpeg' || kind === 'jpg' ? 'jpg' : kind;
  const fp = path.join(coversDir(), `${creationId}.${ext}`);
  fs.writeFileSync(fp, buf);
  return `/community/covers/${creationId}.${ext}`;
}

/** Escape xml. Returns the transformed text. */
function escapeXml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Simple title card when thumbnail capture fails — always produces a visible cover. */
function writeTitleCover(creationId, title) {
  ensureDirs();
  const label = escapeXml(String(title || 'Untitled').slice(0, 48));
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F7F6F2"/>
      <stop offset="100%" stop-color="#E4E1D8"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#g)"/>
  <rect x="40" y="40" width="720" height="420" rx="14" fill="#FFFFFF" stroke="rgba(0,0,0,0.08)"/>
  <text x="72" y="250" font-family="Helvetica, Arial, sans-serif" font-size="34" font-weight="600" fill="#18180F">${label}</text>
  <text x="72" y="292" font-family="Helvetica, Arial, sans-serif" font-size="14" fill="#9C9A91">more Library</text>
</svg>`;
  const fp = path.join(coversDir(), `${creationId}.svg`);
  fs.writeFileSync(fp, svg, 'utf8');
  return `/community/covers/${creationId}.svg`;
}

/** Collect preview nodes. */
function collectPreviewNodes(elements, out, ox, oy) {
  if (!elements) return;
  const list = Array.isArray(elements) ? elements : Object.values(elements);
  for (const el of list) {
    if (!el || el.visible === false) continue;
    const x = (Number(el.x) || 0) + (ox || 0);
    const y = (Number(el.y) || 0) + (oy || 0);
    const w = Math.max(0, Number(el.width) || 0);
    const h = Math.max(0, Number(el.height) || 0);
    if (w > 0 && h > 0) {
      let fill = el.fill || '#E8E6DF';
      if (el.fillType === 'gradient' && el.gradient && el.gradient.stops && el.gradient.stops[0]) {
        fill = el.gradient.stops[0].color || fill;
      }
      if (fill === 'transparent' || fill === 'none') fill = 'rgba(0,0,0,0.04)';
      out.push({
        x, y, w, h,
        fill: String(fill),
        r: Number(el.borderRadius) || 0,
        label: el.label || el.text || '',
      });
    }
    if (el.children && el.children.length) collectPreviewNodes(el.children, out, x, y);
  }
}

/**
 * Build a layout SVG cover from the creation snapshot (frames/shapes).
 * Used when the Design thumbnail was blank or missing.
 */
function writeSnapshotCover(creationId, snapshot, title) {
  ensureDirs();
  const snap = snapshot || {};
  const page = (snap.pages && snap.pages[0]) || snap;
  const elements = page.elements || snap.elements || {};
  const nodes = [];
  collectPreviewNodes(elements, nodes, 0, 0);
  const fw = Number(page.frameWidth || snap.frameWidth) || 1440;
  const fh = Number(page.frameHeight || snap.frameHeight) || 900;
  const W = 800;
  const H = 500;
  const scale = Math.min(W / fw, H / Math.max(fh, 1));
  const dw = fw * scale;
  const dh = Math.min(fh, fw * 1.2) * scale;
  const ox = (W - dw) / 2;
  const oy = (H - dh) / 2;

  let body = `<rect width="${W}" height="${H}" fill="#F0EEE9"/>`;
  body += `<rect x="${ox.toFixed(1)}" y="${oy.toFixed(1)}" width="${dw.toFixed(1)}" height="${dh.toFixed(1)}" fill="#FFFFFF" stroke="rgba(0,0,0,0.08)"/>`;

  const maxNodes = 80;
  nodes.slice(0, maxNodes).forEach(/** Update body from nodes.slice. */ (n) => {
    const x = ox + n.x * scale;
    const y = oy + n.y * scale;
    const w = Math.max(1, n.w * scale);
    const h = Math.max(1, n.h * scale);
    if (y > oy + dh || x > ox + dw) return;
    const fill = escapeXml(n.fill);
    const r = Math.min(n.r * scale, 12);
    body += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${r.toFixed(1)}" fill="${fill}" opacity="0.95"/>`;
  });

  if (!nodes.length) {
    const label = escapeXml(String(title || 'Untitled').slice(0, 40));
    body += `<text x="40" y="${(H / 2).toFixed(0)}" font-family="Helvetica, Arial, sans-serif" font-size="28" font-weight="600" fill="#18180F">${label}</text>`;
  }

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
  const fp = path.join(coversDir(), `${creationId}.svg`);
  fs.writeFileSync(fp, svg, 'utf8');
  // Drop blank raster leftovers so we do not prefer them again
  for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
    const old = path.join(coversDir(), `${creationId}.${ext}`);
    try {
      if (fs.existsSync(old) && fs.statSync(old).size < 5000) fs.unlinkSync(old);
    } catch (_) { /* ignore */ }
  }
  return `/community/covers/${creationId}.svg`;
}

/** Compute extract preview html. */
function extractPreviewHtml(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return '';
  const top = String(snapshot.rawPageHtml || '').trim();
  if (top.length > 40) return top;
  const page = Array.isArray(snapshot.pages) ? snapshot.pages[0] : null;
  if (page && String(page.rawPageHtml || '').trim().length > 40) return String(page.rawPageHtml).trim();
  return '';
}

/** Compute cover file looks blank. Accesses filesystem data. */
function coverFileLooksBlank(filePath) {
  try {
    if (!fs.existsSync(filePath)) return true;
    const size = fs.statSync(filePath).size;
    // Tiny PNGs from failed canvas capture are ~1–3KB of near-empty gray
    if (/\.png$/i.test(filePath) && size < 5000) return true;
    if (size < 80) return true;
    return false;
  } catch {
    return true;
  }
}

module.exports = {
  rootDir,
  snapshotsDir,
  coversDir,
  ensureDirs,
  snapshotPath,
  writeSnapshot,
  readSnapshot,
  deleteSnapshot,
  writeCoverFromDataUrl,
  writeTitleCover,
  writeSnapshotCover,
  extractPreviewHtml,
  coverFileLooksBlank,
};
