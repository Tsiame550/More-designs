/**
 * Browser E2E: select 2 shapes → Union → drag pen anchor.
 *
 *   npm run test:e2e:install   # one-time ~180MB Chromium download
 *   npm run test:e2e           # skip (exit 0) if browser missing
 *   more_E2E=required npm run test:e2e   # fail if browser missing
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const root = path.join(__dirname, '..');
const APP_URL = process.env.more_E2E_URL || 'http://localhost:3001/app.html';
const E2E_REQUIRED = process.env.more_E2E === 'required'
  || process.env.CI === 'true'
  || process.argv.includes('--required');

/** Compute sleep. Returns a new Promise value. */
function sleep(ms) {
  return new Promise(/** Connect completion and rejection for the sleep promise. */ r => setTimeout(r, ms));
}

/** Check cond and msg. */
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

/** Read chromium. Returns chromium. Accesses filesystem data. */
function getChromium() {
  let chromium;
  try {
    chromium = require('playwright').chromium;
  } catch {
    const msg = 'playwright package not installed. Run: npm i';
    if (E2E_REQUIRED) {
      console.error('E2E FAIL:', msg);
      process.exit(1);
    }
    console.log('SKIP E2E:', msg);
    process.exit(0);
  }

  const exe = chromium.executablePath();
  if (!fs.existsSync(exe)) {
    const msg = 'Chromium not installed. Run: npm run test:e2e:install';
    if (E2E_REQUIRED) {
      console.error('E2E FAIL:', msg);
      process.exit(1);
    }
    console.log('SKIP E2E:', msg);
    process.exit(0);
  }

  return chromium;
}

/** Run this module’s main workflow. */
async function main() {
  const chromium = getChromium();

  let server = null;
  let spawned = false;

  if (!process.env.more_E2E_URL) {
    server = spawn('node', ['server.js'], {
      cwd: root,
      stdio: 'ignore',
      shell: true,
      env: {
        ...process.env,
        JWT_SECRET: process.env.JWT_SECRET || 'e2e-test-jwt-secret-minimum-32-chars',
        DATABASE_URL: process.env.DATABASE_URL,
        PORT: '3001',
      },
    });
    spawned = true;
    await sleep(3000);
  }

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  let failed = false;

  try {
    await page.goto(APP_URL, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForFunction(
      /** Complete page.waitForFunction; select window.state and select window.geometry and select window.boolean ops and select window.canvas. */ () => window.State && window.Geometry && window.BooleanOps && window.Canvas,
      { timeout: 20000 }
    );

    await page.evaluate(/** Complete page.evaluate; run document.querySelectorAll. */ () => {
      document.querySelectorAll('.modal-overlay, .auth-overlay, #more-auth-modal').forEach(/** Apply n.remove to this entry. */ n => n.remove());
    });

    await page.evaluate(/** Complete page.evaluate; run State.addElement and State.setSelectedIds. */ () => {
      const a = State.addElement({
        type: 'rect', x: 120, y: 120, width: 100, height: 100, fill: '#3366cc', label: 'A',
      });
      const b = State.addElement({
        type: 'ellipse', x: 170, y: 150, width: 100, height: 70, fill: '#cc6633', label: 'B',
      });
      State.setSelectedIds([a.id, b.id]);
      Canvas.renderAll();
    });

    await page.waitForSelector('#bool-ops-bar.bool-bar-visible', { timeout: 5000 });
    await page.evaluate(/** Complete page.evaluate; compute union. */ () => BooleanOps.union());
    await page.waitForFunction(/** Complete page.waitForFunction; check state.get against pen-edit. */ () => State.get('tool') === 'pen-edit', { timeout: 8000 });

    const before = await page.evaluate(/** Complete page.evaluate; build a result with x, y, count. */ () => {
      const id = State.getSelectedIds()[0];
      const el = State.getElement(id);
      if (!el || el.type !== 'pen' || !el.points?.length) return null;
      return { x: el.points[0].x, y: el.points[0].y, count: el.points.length };
    });
    assert(before && before.count >= 4, 'Union produced an editable pen shape');

    const handle = page.locator('circle[data-handle-type="anchor"]').first();
    await handle.waitFor({ state: 'visible', timeout: 8000 });
    const box = await handle.boundingBox();
    assert(box, 'Pen-edit anchor handle is visible');

    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 45, cy + 40, { steps: 8 });
    await page.mouse.up();
    await sleep(300);

    const after = await page.evaluate(/** Complete page.evaluate; choose the value for the matching condition. */ () => {
      const el = State.getElement(State.getSelectedIds()[0]);
      return el ? { x: el.points[0].x, y: el.points[0].y } : null;
    });
    assert(after, 'Pen element still exists after drag');
    const dist = Math.hypot(after.x - before.x, after.y - before.y);
    assert(dist > 3, `Anchor drag moved point (Δ=${dist.toFixed(1)})`);

    console.log('E2E boolean union + pen-edit drag: passed');
  } catch (err) {
    failed = true;
    console.error('E2E FAIL:', err.message);
  } finally {
    await browser.close();
    if (spawned && server) server.kill('SIGTERM');
  }

  process.exit(failed ? 1 : 0);
}

main().catch(/** Handle a rejected test boolean e2e operation; run process.exit. */ err => {
  console.error(err);
  process.exit(1);
});
