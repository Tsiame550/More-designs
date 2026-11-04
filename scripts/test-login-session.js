'use strict';
// Browser regression checks; serves repository pages through Playwright routes.
const assert = require('assert');
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const base = process.env.LOGIN_TEST_URL || 'http://127.0.0.1:3001';
/** Compute serve pages. */
async function servePages(context) {
  await context.route('**/*', /** Complete context.route; compute abort. */ route => route.abort());
  await context.route(base + '/**', /** Complete context.route; compute fulfill. Performs a network request and accesses filesystem data. */ route => {
    const pathname = new URL(route.request().url()).pathname;
    const file = path.join(__dirname, '..', pathname);
    if (fs.existsSync(file) && fs.statSync(file).isFile()) return route.fulfill({ path: file });
    return route.fulfill({ contentType: 'application/json', body: '{}' });
  });
}

(/** Initialize the test login session module in its private scope. */ async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  });
  try {
    // Exercise the actual onboarding page, with controlled session responses.
    for (const status of [200, 401, 403, 500, 503]) {
      const context = await browser.newContext();
      await servePages(context);
      const page = await context.newPage();
      await page.addInitScript(/** Complete page.addInitScript; run localStorage.setItem. Updates browser storage. */ () => {
        if (location.pathname === '/onboarding.html') localStorage.setItem('more_api_token', 'test-session');
      });
      const serverError = status >= 500
        ? page.waitForEvent('console', { predicate: /** Compute predicate. Returns whether the condition matches. */ msg => msg.text().includes('[Onboarding] Session check failed:') })
        : null;
      let requested = false;
      await page.route('**/auth/me', /** Complete page.route; compute fulfill. */ route => {
        requested = true;
        return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ user: { id: 'test-user', name: 'Test User' } }) });
      });
      // Stop at the login destination to avoid its unrelated startup requests.
      await page.route('**/login.html*', /** Complete page.route; compute fulfill. */ route => route.fulfill({ contentType: 'text/html', body: 'Login' }));
      await page.goto(base + '/onboarding.html');
      if (status === 401 || status === 403) {
        await page.waitForURL('**/login.html*');
        assert.strictEqual(await page.evaluate(/** Complete page.evaluate; read item. */ () => localStorage.getItem('more_api_token')), null);
      } else {
        if (serverError) await serverError;
        if (status === 200) await page.waitForFunction(/** Complete page.waitForFunction; check document.get element by id.value against Test User. */ () => document.getElementById('full-name').value === 'Test User');
        assert.match(page.url(), /onboarding\.html/);
        assert.strictEqual(await page.evaluate(/** Complete page.evaluate; read item. */ () => localStorage.getItem('more_api_token')), 'test-session');
      }
      assert.ok(requested, 'session check executed for ' + status);
      await context.close();
      console.log('Session response ' + status + ': passed');
    }
    // Verify LAN pages ignore a stale localhost API override, just like login.
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.route('**/*', /** Complete page.route; compute abort. */ route => route.abort());
    await page.route('http://webworks.test/**', /** Complete page.route; compute fulfill or compute fulfill. Performs a network request and accesses filesystem data. */ route => {
      const url = new URL(route.request().url());
      if (url.pathname === '/auth/me') return route.fulfill({ contentType: 'application/json', body: '{"user":{"name":"LAN User"}}' });
      const file = path.join(__dirname, '..', url.pathname);
      return fs.existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404, body: '' });
    });
    await page.addInitScript(/** Complete page.addInitScript; run localStorage.setItem. Updates browser storage. */ () => {
      localStorage.setItem('more_api_token', 'test-session');
      localStorage.setItem('more_api_base', 'http://localhost:3001');
    });
    await page.goto('http://webworks.test/onboarding.html');
    await page.waitForFunction(/** Complete page.waitForFunction; check document.get element by id.value against LAN User. */ () => document.getElementById('full-name').value === 'LAN User');
    assert.strictEqual(await page.evaluate(/** Complete page.evaluate; compute more api base. */ () => moreApiBase()), 'http://webworks.test');
    console.log('LAN onboarding API origin: passed');
    await context.close();
    for (const entry of ['/verify.html', '/dashboard.html']) {
      const context = await browser.newContext();
      await servePages(context);
      const page = await context.newPage();
      let verified = false;
      await page.route('**/auth/verify', /** Complete page.route; compute fulfill. Performs a network request. */ route => {
        assert.strictEqual(JSON.parse(route.request().postData()).token, 'google-session');
        verified = true;
        return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ token: 'google-session', new_user: false, user: { id: 'google-user', name: 'Google User', email: 'test@example.test' } }) });
      });
      await page.route('**/auth/me', /** Complete page.route; compute fulfill. */ route => route.fulfill({ contentType: 'application/json', body: '{"user":{"id":"google-user","name":"Google User","email":"test@example.test"}}' }));
      let reachedLogin = false;
      page.on('framenavigated', /** Handle framenavigated for page; run page.mainFrame and frame.url. */ frame => { if (frame === page.mainFrame() && frame.url().includes('/login.html')) reachedLogin = true; });
      await page.goto(base + entry + '?auth_token=google-session');
      await page.waitForURL(base + '/dashboard.html');
      await page.waitForFunction(/** Complete page.waitForFunction; check document.get element by id.text content against Google User. */ () => document.getElementById('sidebar-name').textContent === 'Google User');
      assert.ok(verified, 'callback token was verified');
      assert.strictEqual(reachedLogin, false, 'no intervening login redirect');
      assert.strictEqual(await page.evaluate(/** Complete page.evaluate; read item. */ () => localStorage.getItem('more_api_token')), 'google-session');
      console.log('Google callback via ' + entry + ': passed');
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(/** Handle a rejected test login session operation. */ error => { console.error(error); process.exitCode = 1; });
