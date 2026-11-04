/**
 * seed-production-templates.js — Replace the template library with production website kits.
 *
 * Usage:
 *   node src/scripts/seed-production-templates.js          (purge + insert)
 *   node src/scripts/seed-production-templates.js --no-purge (insert only, skip delete)
 *   node src/scripts/seed-production-templates.js --force  (update existing by name)
 */

'use strict';

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const db = require('../lib/db');
const { getProductionTemplates } = require('../data/production-template-kit');

const PREVIEW_DIR = path.resolve(__dirname, '../../template-previews');

/** Read the current time for seed production templates. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/** Compute preview svg. */
function previewSvg(title, accent, accent2) {
  const a2 = accent2 || accent;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
  <rect width="640" height="400" fill="#F7F6F2"/>
  <rect x="24" y="24" width="592" height="352" rx="12" fill="#FFFFFF" stroke="#E8E5DE"/>
  <rect x="48" y="48" width="80" height="12" rx="4" fill="#141410"/>
  <rect x="420" y="44" width="72" height="20" rx="6" fill="${accent}"/>
  <rect x="120" y="100" width="400" height="28" rx="4" fill="#141410" opacity="0.9"/>
  <rect x="160" y="140" width="320" height="14" rx="3" fill="#9A9890"/>
  <rect x="220" y="168" width="96" height="32" rx="8" fill="${accent}"/>
  <rect x="48" y="220" width="544" height="132" rx="10" fill="#F0EEE9" stroke="#E8E5DE"/>
  <rect x="64" y="236" width="120" height="100" rx="6" fill="#FFFFFF"/>
  <rect x="200" y="252" width="100" height="36" rx="6" fill="#FFFFFF"/>
  <rect x="316" y="252" width="100" height="36" rx="6" fill="#FFFFFF"/>
  <rect x="432" y="252" width="100" height="36" rx="6" fill="#FFFFFF"/>
  <rect x="200" y="304" width="332" height="48" rx="6" fill="url(#g)"/>
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${a2}"/>
      <stop offset="100%" stop-color="${accent}"/>
    </linearGradient>
  </defs>
  <text x="48" y="388" font-family="system-ui,sans-serif" font-size="11" fill="#9A9890">${title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>
</svg>`;
}

const PREVIEW_SPECS = [
  { file: 'northline-saas.svg', title: 'Northline — SaaS Analytics', accent: '#1B4FD8', accent2: '#0EA5E9' },
  { file: 'relay-api.svg', title: 'Relay — Developer API', accent: '#0F766E', accent2: '#14B8A6' },
  { file: 'meridian-agency.svg', title: 'Meridian — Creative Agency', accent: '#7C3AED', accent2: '#A78BFA' },
  { file: 'vantage-portfolio.svg', title: 'Vantage — Designer Portfolio', accent: '#18181B', accent2: '#52525B' },
  { file: 'clay-ecommerce.svg', title: 'Clay Supply Co. — Ecommerce', accent: '#B45309', accent2: '#D97706' },
  { file: 'harbor-restaurant.svg', title: 'Harbor Kitchen — Restaurant', accent: '#991B1B', accent2: '#DC2626' },
  { file: 'field-notes.svg', title: 'Field Notes — Publication', accent: '#1D4ED8', accent2: '#3B82F6' },
  { file: 'arclearn.svg', title: 'ArcLearn — Online Courses', accent: '#059669', accent2: '#10B981' },
  { file: 'summit-business.svg', title: 'Summit Advisory — Consulting', accent: '#1E3A5F', accent2: '#2563EB' },
  { file: 'launchpad.svg', title: 'Launchpad — Product Waitlist', accent: '#4F46E5', accent2: '#6366F1' },
];

/** Write preview assets. Accesses filesystem data. */
function writePreviewAssets() {
  if (!fs.existsSync(PREVIEW_DIR)) fs.mkdirSync(PREVIEW_DIR, { recursive: true });
  for (const spec of PREVIEW_SPECS) {
    const pngName = spec.file.replace(/\.svg$/i, '.png');
    const pngPath = path.join(PREVIEW_DIR, pngName);
    // Prefer real screenshots from generate-template-previews.js — do not clobber them.
    if (fs.existsSync(pngPath)) {
      console.log('[seed] preview keep:', pngName);
      continue;
    }
    const out = path.join(PREVIEW_DIR, spec.file);
    fs.writeFileSync(out, previewSvg(spec.title, spec.accent, spec.accent2), 'utf8');
    console.log('[seed] preview stub:', spec.file);
  }
}

/** Seed the supplied value. Accesses database state. */
async function seed() {
  const force = process.argv.includes('--force');
  const noPurge = process.argv.includes('--no-purge');
  await db.init();

  writePreviewAssets();

  if (!noPurge) {
    const before = await db.get('SELECT COUNT(*)::int AS n FROM templates');
    await db.run('DELETE FROM templates');
    console.log('[seed] purged', before?.n || 0, 'existing templates');
  }

  const templates = getProductionTemplates();
  let inserted = 0;
  let updated = 0;
  let skipped = 0;

  for (const tpl of templates) {
    const existing = await db.get('SELECT id, name FROM templates WHERE name = ?', [tpl.name]);

    if (existing && !force && noPurge) {
      console.log('[seed] skip (exists):', tpl.name);
      skipped++;
      continue;
    }

    const ts = now();

    if (existing && force) {
      await db.run(
        `UPDATE templates SET category = ?, description = ?, preview_url = ?, code = ?, featured = ?, published = ?, updated_at = ?
         WHERE id = ?`,
        [tpl.category, tpl.description, tpl.preview_url || '', tpl.code,
          tpl.featured ? 1 : 0, tpl.published ? 1 : 0, ts, existing.id]
      );
      console.log('[seed] updated:', tpl.name);
      updated++;
      continue;
    }

    const id = uuidv4();
    await db.run(
      `INSERT INTO templates (id, name, category, description, preview_url, code, featured, published, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, tpl.name, tpl.category, tpl.description, tpl.preview_url || '', tpl.code,
        tpl.featured ? 1 : 0, tpl.published ? 1 : 0, ts, ts]
    );
    console.log('[seed] inserted:', tpl.name, '(' + tpl.category + ')');
    inserted++;
  }

  const total = await db.get('SELECT COUNT(*)::int AS n FROM templates WHERE published = 1');
  console.log('\n[seed] Done — inserted:', inserted, 'updated:', updated, 'skipped:', skipped);
  console.log('[seed] Published templates in library:', total?.n || 0);
  process.exit(0);
}

seed().catch(/** Handle a rejected seed production templates operation; run process.exit. */ function (err) {
  console.error('[seed] Failed:', err.message);
  process.exit(1);
});
