'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const express = require('express');

process.env.NODE_ENV = 'production';
process.env.more_AUTH_DISABLED = '1';
process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex');
process.env.RATE_LIMIT_STORE = 'memory';
process.env.ADMIN_2FA_MODE = 'off';

const db = require('../src/lib/db');
const { sign } = require('../src/lib/jwt');
const { isAuthDisabled } = require('../src/lib/authBypass');
const { needs2faStep } = require('../src/lib/adminAuth');
const { layerJwt } = require('../src/middleware/adminSecurity');
const { requireAdmin } = require('../src/middleware/admin');
const auth = require('../src/routes/auth');

async function main() {
  assert.equal(isAuthDisabled(), false);
  assert.equal(await needs2faStep({ role: 'owner' }), true);
  assert.equal(await needs2faStep({ role: 'admin' }), true);
  const sessions = new Map();
  const owner = { id: 'owner-fixture', role: 'owner', email_verified: 1 };
  function fixture(kind, audience) {
    const signed = sign(owner.id, { audience });
    sessions.set(signed.jti, { user_id: owner.id, session_kind: kind });
    return signed.token;
  }

  db.get = async (sql, [id]) => {
    if (sql.includes('FROM sessions')) return sessions.get(id);
    if (sql.includes('FROM users') && id === owner.id) return owner;
    return null;
  };
  db.run = async () => {};
  const app = express();
  app.use(express.json());
  app.use('/auth', auth);
  app.get('/admin/fixture', layerJwt, requireAdmin, (_req, res) => res.sendStatus(204));
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const adminRequest = token => fetch(origin + '/admin/fixture', {
    headers: token ? { Authorization: 'Bearer ' + token } : {},
  });
  try {
    assert.equal((await adminRequest()).status, 401);
    assert.equal((await adminRequest(fixture('user'))).status, 401);
    assert.equal((await adminRequest(fixture('admin'))).status, 401);
    assert.equal((await adminRequest(fixture('admin', 'more-admin'))).status, 204);
    const login = () => fetch(origin + '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    for (let index = 0; index < 15; index++) assert.equal((await login()).status, 400);
    const limited = await login();
    assert.equal(limited.status, 429);
    assert.ok(Number(limited.headers.get('Retry-After')) > 0);
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
  console.log('Account security: admin session isolation, forced production 2FA, bypass gating, and login rate limits passed');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
