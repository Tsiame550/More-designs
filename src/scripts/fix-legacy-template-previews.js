'use strict';
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const db = require('../lib/db');

(/** Initialize the fix legacy template previews module in its private scope. Accesses database state and accesses filesystem data. */ async () => {
  await db.init();
  const rows = await db.all(
    `SELECT id, name, preview_url, featured, published, code
     FROM templates
     WHERE preview_url LIKE '%.svg' OR preview_url LIKE '%lattice%' OR name LIKE 'Lattice%'`
  );
  console.log('candidates', rows.map(/** Build a result with id, name, preview_url. */ r => ({ id: r.id, name: r.name, preview_url: r.preview_url })));

  let chromium;
  try {
    ({ chromium } = require('playwright'));
  } catch (e) {
    console.error(e);
    process.exit(1);
  }

  const PREVIEW_DIR = path.resolve(__dirname, '../../template-previews');
  const browser = await chromium.launch({ headless: true, channel: 'msedge' });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1.5,
  });

  for (const row of rows) {
    let html = null;
    try {
      const code = typeof row.code === 'string' ? JSON.parse(row.code) : row.code;
      if (code && Array.isArray(code.pages) && code.pages.length) {
        const home = code.pages.find(/** Check p.slug against home. */ p => p.slug === 'home') || code.pages[0];
        html = home.html;
      } else if (typeof row.code === 'string' && row.code.includes('<!DOCTYPE')) {
        html = row.code;
      }
    } catch (_) {}

    if (!html) {
      // Legacy Lattice with broken preview — unpublish so marketing shows real kits
      await db.run('UPDATE templates SET published = 0, featured = 0 WHERE id = ?', [row.id]);
      console.log('unpublished (no HTML):', row.name);
      continue;
    }

    const slug = path.basename(String(row.preview_url || 'legacy'), path.extname(String(row.preview_url || '.svg'))) || 'legacy';
    const outPng = path.join(PREVIEW_DIR, slug + '.png');
    const tmp = path.join(PREVIEW_DIR, slug + '.tmp.html');
    fs.writeFileSync(tmp, html, 'utf8');
    const page = await context.newPage();
    try {
      await page.goto('file:///' + tmp.replace(/\\/g, '/'), { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(1200);
      await page.evaluate(/** Complete page.evaluate; run Promise.all and map. */ async () => {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        await Promise.all([...document.images].map(/** Create a new Promise. */ img => {
          if (img.complete) return Promise.resolve();
          return new Promise(/** Connect completion and rejection for the fix legacy template previews promise. */ resolve => {
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
            setTimeout(resolve, 4000);
          });
        }));
      });
      await page.screenshot({
        path: outPng,
        type: 'png',
        clip: { x: 0, y: 0, width: 1280, height: 800 },
      });
      const previewUrl = '/template-previews/' + slug + '.png';
      await db.run('UPDATE templates SET preview_url = ?, updated_at = ? WHERE id = ?', [
        previewUrl,
        new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
        row.id,
      ]);
      console.log('fixed', row.name, '→', previewUrl);
    } catch (err) {
      console.error('fail', row.name, err.message);
      await db.run('UPDATE templates SET published = 0, featured = 0 WHERE id = ?', [row.id]);
      console.log('unpublished after fail:', row.name);
    } finally {
      await page.close();
      try { fs.unlinkSync(tmp); } catch (_) {}
    }
  }

  await browser.close();
  process.exit(0);
})().catch(/** Handle a rejected fix legacy template previews operation; run process.exit. */ err => {
  console.error(err);
  process.exit(1);
});
