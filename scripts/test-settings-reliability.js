'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { chromium } = require('playwright');

/** Exercise the actual route handlers with an isolated database and session. */
async function testAccountRoutes() {
  const source = fs.readFileSync('src/routes/auth.js', 'utf8');
  const handlers = {}, writes = [];
  const box = {
    router: {
      /** Capture authenticated handlers without opening a database connection. */
      post(path, auth, handler) { handlers[path] = handler; },
      /** Capture the account update handler. */
      patch(path, auth, handler) { handlers[path] = handler; },
    },
    requireAuth() {},
    db: {
      /** Record all mutations for authorization assertions. */
      async run(sql, params) { writes.push({ sql, params }); },
      /** Return the updated account profile. */
      async get() { return { id: 'owner', name: 'Owner' }; },
    },
    bcrypt: require('bcryptjs'),
    now: () => '2026-11-05', safeUser: value => value,
  };
  vm.createContext(box);
  vm.runInContext(source.slice(source.indexOf("router.post('/logout-others'"), source.indexOf("router.post('/logout',")), box);
  vm.runInContext(source.slice(source.indexOf("router.patch('/me'"), source.indexOf('// ── GET /auth/export')), box);
  const hash = await box.bcrypt.hash('original-password', 4);
  /** Invoke a captured handler and record its HTTP result. */
  async function request(path, changes = {}) {
    let status = 200, body;
    const req = { user: { id: 'owner', password_hash: hash }, jwtJti: 'keep-current', body: {}, ...changes };
    const res = { status(value) { status = value; return this; }, json(value) { body = value; return this; } };
    await handlers[path](req, res);
    return { status, body };
  }
  assert.equal((await request('/me', { body: { password: 'replacement-password', currentPassword: 'wrong' } })).status, 403);
  assert.equal(writes.length, 0);
  assert.equal((await request('/me', { isImpersonating: true, body: { password: 'replacement-password', currentPassword: 'original-password' } })).status, 403);
  assert.equal(writes.length, 0);
  assert.equal((await request('/me', { body: { password: 'replacement-password', currentPassword: 'original-password' } })).status, 200);
  assert.ok(await box.bcrypt.compare('replacement-password', writes[0].params[0]));
  writes.length = 0;
  assert.equal((await request('/logout-others')).status, 200);
  assert.match(writes[0].sql, /user_id = \? AND jwt_jti <> \?/);
  assert.deepEqual([...writes[0].params], ['owner', 'keep-current']);
  writes.length = 0;
  assert.equal((await request('/logout-others', { authBypass: true })).status, 403);
  assert.equal(writes.length, 0);
  box.db.run = async function failDatabase() { throw new Error('Database unavailable'); };
  assert.equal((await request('/logout-others')).status, 500);
}

/** Check that saved undo limits affect actual history trimming. */
function testUndoPreference() {
  let clock = 0;
  const box = { console, setTimeout, clearTimeout, performance: { now: () => (clock += 1000) }, Settings: { get: () => 10 }, document: { readyState: 'complete', addEventListener() {} } };
  box.window = box;
  vm.createContext(box);
  vm.runInContext(fs.readFileSync('js/state.js', 'utf8') + '\nthis.State = State;', box);
  const layer = box.State.addElement({ type: 'rect', width: 100, height: 100 });
  for (let x = 1; x <= 20; x++) box.State.updateElement(layer.id, { x });
  assert.equal(box.State.get('history').past.length, 10);
}

/** Exercise browser controls with server rejection and successful responses. */
async function testBrowserSettings() {
  const browser = await chromium.launch({ ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : (process.platform === 'linux' && require('node:fs').existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})), headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    const requests = [];
    let reject = false;
    await page.route('http://localhost:3001/**', async route => {
      const req = route.request();
      requests.push({ url: req.url(), method: req.method(), body: req.postDataJSON() });
      await route.fulfill({ status: reject && req.method() !== 'GET' ? 403 : 200, contentType: 'application/json', body: JSON.stringify(reject ? { error: 'Rejected by server' } : { user: { id: 'owner', name: 'Owner', email: 'owner@example.test' } }) });
    });
    await page.goto('http://localhost:3001');
    await page.setContent(fs.readFileSync('settings.html', 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<link\b[^>]*>/gi, ''));
    await page.evaluate(() => {
      localStorage.setItem('more_api_token', 'keep-token');
      localStorage.setItem('more_user_id', 'owner');
      localStorage.setItem('more_settings:owner', JSON.stringify({ zoomStep: 25, maxUndo: 25, autosave: false }));
      localStorage.setItem('more_autosave:owner', 'keep-draft');
      window.messages = [];
      window.UI = { showToast(message) { messages.push(message); } };
      window.MoreDialog = { alert: async () => {}, confirm: async () => true };
    });
    await page.addScriptTag({ path: 'js/settings.js' });
    await page.evaluate(() => Settings.init());
    assert.equal(await page.locator('#s-zoom-step').inputValue(), '25');
    assert.equal(await page.locator('#s-autosave').isChecked(), false);
    assert.equal(await page.locator('#s-max-undo').inputValue(), '25');
    await page.locator('[data-panel="login"]').click();
    await page.locator('#s-cur-password').fill('original-password');
    await page.locator('#s-new-password').fill('replacement-password');
    await page.locator('#s-confirm-password').fill('replacement-password');
    reject = true;
    await page.locator('#btn-change-password').click();
    await page.waitForFunction(() => document.querySelector('#password-msg').textContent === 'Rejected by server');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('more_settings:owner') || '{}').passwordHash), undefined);
    reject = false;
    await page.locator('#btn-change-password').click();
    await page.waitForFunction(() => document.querySelector('#password-msg').textContent === 'Password updated.');
    assert.ok(requests.some(item => item.method === 'PATCH' && item.body?.currentPassword === 'original-password'));
    await page.locator('#btn-signout-all').click();
    await page.waitForFunction(() => messages.includes('Other sessions signed out'));
    reject = true;
    await page.locator('[data-panel="profile"]').click();
    await page.locator('#s-display-name').fill('Changed name');
    await page.locator('#btn-save-profile').click();
    await page.waitForFunction(() => messages.some(message => message.includes('Cloud profile was not updated')));
    reject = false;
    await page.evaluate(async () => { await caches.open('more-static-test'); await caches.open('unrelated-cache'); });
    await page.locator('[data-panel="storage"]').evaluate(item => item.click());
    await page.locator('#btn-clear-cache').click();
    await page.waitForFunction(() => messages.some(message => message.includes('Drafts and login kept')));
    assert.equal(await page.evaluate(async () => (await caches.keys()).includes('more-static-test')), false);
    assert.equal(await page.evaluate(async () => (await caches.keys()).includes('unrelated-cache')), true);
    assert.equal(await page.evaluate(() => localStorage.getItem('more_api_token')), 'keep-token');
    assert.equal(await page.evaluate(() => localStorage.getItem('more_autosave:owner')), 'keep-draft');
    await page.evaluate(() => Settings.set('zoomStep', 25));
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('more_settings:owner')).zoomStep), 25);
    await page.evaluate(() => { localStorage.setItem('more_user_id', 'other'); Settings.init(); });
    assert.equal(await page.evaluate(() => Settings.get('zoomStep')), 10);
  } finally { await browser.close(); }
}

(async function runSettingsChecks() {
  testUndoPreference();
  await testAccountRoutes();
  await testBrowserSettings();
  console.log('Settings reliability: password verification, server failures, session revocation, draft-safe cache clearing and account preference isolation passed');
})().catch(function reportFailure(error) { console.error(error); process.exitCode = 1; });
