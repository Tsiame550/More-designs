/**
 * moreHost.js — Internal static hosting (more Deploy)
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const AdmZip = require('adm-zip');
const db = require('./db');
const { assertDeployAllowed } = require('./deployLimits');

const SITES_DIR = path.resolve(
  process.env.HOSTED_SITES_DIR ||
  path.join(process.env.UPLOADS_DIR || './uploads', 'sites')
);

/** Read the current time for more host. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

/** Compute slugify. */
function slugify(name) {
  const base = String(name || 'site')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'site';
  return `${base}-${Date.now().toString(36).slice(-5)}`;
}

/** Compute safe slug. Returns the value selected by the condition. */
function safeSlug(slug) {
  return slug && /^[a-z0-9-]+$/.test(slug) ? slug : '';
}

/**
 * First publish mints a slug. A later publish of the same file keeps that
 * slug and URL so the live page is replaced in place.
 */
function planHostTarget(existing, opts) {
  opts = opts || {};
  const slug = existing && opts.fileId ? safeSlug(existing.slug) : '';
  if (slug) {
    const stored = existing.url ? String(existing.url) : '';
    const url = stored.indexOf('/h/' + slug) >= 0
      ? stored
      : `${appOrigin()}/h/${slug}/`;
    return { slug, url, republish: true, id: existing.id || null };
  }
  const fresh = slugify(opts.title || opts.fileId);
  return { slug: fresh, url: `${appOrigin()}/h/${fresh}/`, republish: false, id: null };
}

/** Compute site dir for slug. Returns dir. */
function siteDirForSlug(slug) {
  const safe = safeSlug(slug);
  if (!safe) return null;
  const dir = path.resolve(SITES_DIR, safe);
  const root = path.resolve(SITES_DIR);
  if (dir !== root && !dir.startsWith(root + path.sep)) return null;
  return dir;
}

/** Swap a site directory for the zip contents. The slug folder stays the same. */
function replaceHostedSite(siteDir, zipPath) {
  if (!siteDir) throw new Error('site directory required');
  const parent = path.dirname(siteDir);
  const stamp = Date.now().toString(36);
  const incoming = path.join(parent, path.basename(siteDir) + '.incoming-' + stamp);
  fs.mkdirSync(incoming, { recursive: true });
  try {
    new AdmZip(zipPath).extractAllTo(incoming, true);
    flattenNestedSiteRoot(incoming);
    const backup = path.join(parent, path.basename(siteDir) + '.prev-' + stamp);
    if (fs.existsSync(siteDir)) fs.renameSync(siteDir, backup);
    fs.renameSync(incoming, siteDir);
    if (fs.existsSync(backup)) fs.rmSync(backup, { recursive: true, force: true });
  } catch (err) {
    try { if (fs.existsSync(incoming)) fs.rmSync(incoming, { recursive: true, force: true }); } catch (_) {}
    throw err;
  }
  return siteDir;
}

/** Compute app origin. Returns the result of replace. */
function appOrigin() {
  return (process.env.APP_ORIGIN || 'http://localhost:3001').replace(/\/$/, '');
}

/**
 * Export zips wrap files in a project folder (e.g. untitled/index.html).
 * Hosting expects index.html at the site root — unwrap a single top-level folder.
 */
function flattenNestedSiteRoot(siteDir) {
  if (!siteDir || !fs.existsSync(siteDir)) return siteDir;
  if (fs.existsSync(path.join(siteDir, 'index.html'))) return siteDir;

  const entries = fs.readdirSync(siteDir, { withFileTypes: true })
    .filter(/** Exclude e.name against __MACOSX and exclude e.name.starts with. */ (e) => e.name !== '__MACOSX' && !e.name.startsWith('.'));
  const dirs = entries.filter(/** Check whether directory. */ (e) => e.isDirectory());
  const files = entries.filter(/** Check whether file. */ (e) => e.isFile());
  if (dirs.length !== 1 || files.length > 0) return siteDir;

  const nested = path.join(siteDir, dirs[0].name);
  if (!fs.existsSync(path.join(nested, 'index.html'))) return siteDir;

  for (const name of fs.readdirSync(nested)) {
    const from = path.join(nested, name);
    const to = path.join(siteDir, name);
    if (fs.existsSync(to)) continue;
    try {
      fs.renameSync(from, to);
    } catch (_) {
      fs.cpSync(from, to, { recursive: true });
      try { fs.rmSync(from, { recursive: true, force: true }); } catch (__) {}
    }
  }
  try { fs.rmSync(nested, { recursive: true, force: true }); } catch (_) {}
  return siteDir;
}

/** Resolve content root (handles already-deployed nested folders without rewriting disk). */
function getContentRoot(siteDir) {
  if (!siteDir) return null;
  if (fs.existsSync(path.join(siteDir, 'index.html'))) return siteDir;
  try {
    const entries = fs.readdirSync(siteDir, { withFileTypes: true })
      .filter(/** Exclude e.name against __MACOSX and exclude e.name.starts with. */ (e) => e.name !== '__MACOSX' && !e.name.startsWith('.'));
    const dirs = entries.filter(/** Check whether directory. */ (e) => e.isDirectory());
    const files = entries.filter(/** Check whether file. */ (e) => e.isFile());
    if (dirs.length === 1 && files.length === 0) {
      const nested = path.join(siteDir, dirs[0].name);
      if (fs.existsSync(path.join(nested, 'index.html'))) return nested;
    }
  } catch (_) {}
  return siteDir;
}

/** Resolve site file. Accesses filesystem data. */
function resolveSiteFile(siteDir, relPath) {
  const root = getContentRoot(siteDir);
  if (!root) return null;
  const safe = String(relPath || '').replace(/\.\./g, '').replace(/^\/+/, '');
  let filePath = path.join(root, safe);
  if (!filePath.startsWith(root + path.sep) && filePath !== root) {
    return null;
  }
  if (!safe || safe.endsWith('/')) {
    const index = path.join(root, 'index.html');
    if (fs.existsSync(index)) return index;
  }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) return filePath;
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    const index = path.join(filePath, 'index.html');
    if (fs.existsSync(index)) return index;
  }
  // Try .html for clean URLs (e.g. /pricing → pricing.html)
  if (safe && !path.extname(safe)) {
    const htmlPath = path.join(root, `${safe}.html`);
    if (fs.existsSync(htmlPath) && fs.statSync(htmlPath).isFile()) return htmlPath;
  }
  const index = path.join(root, 'index.html');
  if (fs.existsSync(index)) return index;
  return null;
}

/** Find hosted. Returns the result of db.get. Accesses database state. */
async function findHosted(userId, fileId) {
  if (!fileId) return null;
  return db.get(
    `SELECT id, slug, url, disk_path FROM hosted_sites
     WHERE file_id = ? AND user_id = ? AND slug IS NOT NULL
     ORDER BY created_at DESC LIMIT 1`,
    [fileId, userId]
  );
}

/** Compute publish zip. Returns an object containing id, slug, url, siteDir, republished. Accesses database state. */
async function publishZip(userId, zipPath, { fileId, title } = {}) {
  const limitCheck = await assertDeployAllowed(userId);
  if (!limitCheck.ok) {
    const err = new Error(limitCheck.error);
    err.status = 429;
    err.quota = limitCheck;
    throw err;
  }

  const prev = await findHosted(userId, fileId);
  const plan = planHostTarget(prev, { fileId, title });
  const siteDir = siteDirForSlug(plan.slug);
  if (!siteDir) throw new Error('Could not place the live site');
  replaceHostedSite(siteDir, zipPath);

  const url = plan.url;
  const id = plan.id || uuidv4();
  const ts = now();

  if (plan.republish) {
    await db.run(
      `UPDATE hosted_sites SET disk_path = ?, url = ? WHERE id = ? AND user_id = ?`,
      [siteDir, url, plan.id, userId]
    );
  } else {
    await db.run(
      `INSERT INTO hosted_sites (id, user_id, file_id, slug, disk_path, url, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, fileId || null, plan.slug, siteDir, url, ts]
    );
  }

  await db.run(
    `INSERT INTO deploy_history (id, user_id, provider, status, url, message, format, error_detail, created_at)
     VALUES (?, ?, 'more', 'success', ?, ?, 'html', NULL, ?)`,
    [uuidv4(), userId, url, plan.republish ? 'Republished in place' : 'Published to more hosting', ts]
  );

  if (fileId) {
    await db.run(
      `UPDATE files SET deploy_url = ?, updated_at = ? WHERE id = ? AND owner_id = ?`,
      [url, ts, fileId, userId]
    );
  }

  return { id, slug: plan.slug, url, siteDir, republished: plan.republish };
}

/** Read site dir. Returns dir. Accesses filesystem data. */
function getSiteDir(slug) {
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) return null;
  const dir = path.join(SITES_DIR, slug);
  if (!fs.existsSync(dir)) return null;
  return dir;
}

module.exports = {
  SITES_DIR,
  publishZip,
  planHostTarget,
  replaceHostedSite,
  siteDirForSlug,
  resolveSiteFile,
  getSiteDir,
  getContentRoot,
  flattenNestedSiteRoot,
  appOrigin,
};
