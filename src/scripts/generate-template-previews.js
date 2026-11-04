/**
 * generate-template-previews.js — Capture real homepage screenshots for marketing cards.
 *
 * Usage:
 *   node src/scripts/generate-template-previews.js
 *   node src/scripts/generate-template-previews.js --seed   (also UPDATE preview_url in DB)
 *
 * Requires: npx playwright install chromium
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { getProductionTemplates } = require('../data/production-template-kit');

const PREVIEW_DIR = path.resolve(__dirname, '../../template-previews');
const TMP_DIR = path.join(PREVIEW_DIR, '.tmp');
const WIDTH = 1280;
const HEIGHT = 800;

/** Compute slug from preview url. */
function slugFromPreviewUrl(url) {
  const base = path.basename(String(url || ''), path.extname(String(url || '')));
  return base || 'template';
}

/** Compute home html. Returns the value selected by the condition. */
function homeHtml(tpl) {
  let code = tpl.code;
  if (typeof code === 'string') {
    try { code = JSON.parse(code); } catch (_) { return null; }
  }
  if (!code || !Array.isArray(code.pages) || !code.pages.length) return null;
  const home = code.pages.find(/** Check p.slug against home or test the text against this pattern. */ p => p.slug === 'home' || /^home$/i.test(p.name)) || code.pages[0];
  return home && home.html ? home.html : null;
}

/** Capture the supplied value. Returns results. Accesses database state and accesses filesystem data. */
async function capture() {
  let chromium;
  try {
    ({ chromium } = require('playwright'));
  } catch (err) {
    console.error('[previews] Playwright not installed. Run: npm i && npx playwright install chromium');
    process.exit(1);
  }

  if (!fs.existsSync(PREVIEW_DIR)) fs.mkdirSync(PREVIEW_DIR, { recursive: true });
  if (!fs.existsSync(TMP_DIR)) fs.mkdirSync(TMP_DIR, { recursive: true });

  const templates = getProductionTemplates();
  const browser = await chromium.launch({
    headless: true,
    channel: process.env.PLAYWRIGHT_CHANNEL || 'msedge',
  }).catch(/** Handle a rejected capture operation; run chromium.launch. */ async () => {
    try {
      return await chromium.launch({ headless: true, channel: 'chrome' });
    } catch (_) {
      return chromium.launch({ headless: true });
    }
  });
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1.5,
  });

  const results = [];

  for (const tpl of templates) {
    const html = homeHtml(tpl);
    if (!html) {
      console.warn('[previews] skip (no HTML):', tpl.name);
      continue;
    }

    const slug = slugFromPreviewUrl(tpl.preview_url);
    const tmpHtml = path.join(TMP_DIR, slug + '.html');
    const outPng = path.join(PREVIEW_DIR, slug + '.png');
    fs.writeFileSync(tmpHtml, html, 'utf8');

    const page = await context.newPage();
    try {
      await page.goto('file:///' + tmpHtml.replace(/\\/g, '/'), { waitUntil: 'domcontentloaded', timeout: 60000 });
      // Wait for fonts + remote stock photos (best-effort)
      await page.waitForTimeout(1200);
      await page.evaluate(/** Complete page.evaluate; run Promise.all. */ async () => {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        const imgs = [...document.images];
        await Promise.all(imgs.map(/** Create a new Promise. */ img => {
          if (img.complete) return Promise.resolve();
          return new Promise(/** Connect completion and rejection for the capture promise. */ resolve => {
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
            setTimeout(resolve, 4000);
          });
        }));
      });
      await page.screenshot({
        path: outPng,
        type: 'png',
        clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT },
      });
      console.log('[previews] wrote', path.basename(outPng), '←', tpl.name);
      results.push({ name: tpl.name, file: slug + '.png', preview_url: '/template-previews/' + slug + '.png' });
    } catch (err) {
      console.error('[previews] failed:', tpl.name, err.message);
    } finally {
      await page.close();
    }
  }

  await browser.close();

  // Clean temp HTML
  try {
    for (const f of fs.readdirSync(TMP_DIR)) fs.unlinkSync(path.join(TMP_DIR, f));
    fs.rmdirSync(TMP_DIR);
  } catch (_) { /* ignore */ }

  if (process.argv.includes('--seed')) {
    require('dotenv').config();
    const db = require('../lib/db');
    await db.init();
    for (const r of results) {
      const row = await db.get('SELECT id FROM templates WHERE name = ?', [r.name]);
      if (!row) {
        console.warn('[previews] DB miss (seed templates first):', r.name);
        continue;
      }
      await db.run('UPDATE templates SET preview_url = ?, updated_at = ? WHERE id = ?', [
        r.preview_url,
        new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
        row.id,
      ]);
      console.log('[previews] DB updated:', r.name);
    }
  }

  console.log('[previews] done —', results.length, 'images');
  return results;
}

capture().catch(/** Handle a rejected generate template previews operation; run process.exit. */ err => {
  console.error(err);
  process.exit(1);
});
