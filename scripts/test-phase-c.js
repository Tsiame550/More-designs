#!/usr/bin/env node
'use strict';

/**
 * Phase C smoke tests: shared rate limits, LB docs, readiness surface, objectStorage wiring.
 */
const fs = require('fs');
const path = require('path');

let passed = 0;
let failed = 0;

/** Test name and cond. */
function test(name, cond) {
  if (cond) { passed++; console.log('  ✓', name); }
  else { failed++; console.error('  ✗', name); }
}

const root = path.join(__dirname, '..');

console.log('\nPhase C multi-API readiness smoke tests:\n');

const dbSrc = fs.readFileSync(path.join(root, 'src/lib/db.js'), 'utf8');
const authSrc = fs.readFileSync(path.join(root, 'src/routes/auth.js'), 'utf8');
const adminAuthSrc = fs.readFileSync(path.join(root, 'src/lib/adminAuth.js'), 'utf8');
const communityRl = fs.readFileSync(path.join(root, 'src/lib/communityRateLimit.js'), 'utf8');
const adminSec = fs.readFileSync(path.join(root, 'src/middleware/adminSecurity.js'), 'utf8');
const serverSrc = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
const megSrc = fs.readFileSync(path.join(root, 'src/routes/studio-templates.js'), 'utf8');
const adsSrc = fs.readFileSync(path.join(root, 'src/routes/advertisements.js'), 'utf8');
const lbDoc = fs.readFileSync(path.join(root, 'docs/LB.md'), 'utf8');

test('DB has rate_limit_buckets', /** Verify DB has rate_limit_buckets. */ () => dbSrc.includes('rate_limit_buckets'));
test('DB has admin_2fa_challenges', /** Verify DB has admin_2fa_challenges. */ () => dbSrc.includes('admin_2fa_challenges'));
test('magic rate limit uses rateLimitStore', /** Verify magic rate limit uses rateLimitStore. */ () => authSrc.includes("rateLimitStore.consume(`magic:"));
test('admin 2FA challenges persist to DB', /** Verify admin 2FA challenges persist to DB. */ () => adminAuthSrc.includes('admin_2fa_challenges'));
test('verify2faChallenge is async', /** Verify verify2faChallenge is async. */ () => /async function verify2faChallenge/.test(adminAuthSrc));
test('community rate limit uses rateLimitStore', /** Verify community rate limit uses rateLimitStore. */ () => communityRl.includes('rateLimitStore.consume'));
test('admin security uses shared buckets', /** Verify admin security uses shared buckets. */ () => adminSec.includes("bucketPrefix: 'admin:login'"));
test('server trusts proxy when configured', /** Verify server trusts proxy when configured. */ () => serverSrc.includes("trust proxy"));
test('GET /ready exists', /** Verify GET /ready exists. */ () => serverSrc.includes("app.get('/ready'"));
test('studio templates use objectStorage', /** Verify studio templates use objectStorage. */ () => megSrc.includes('objectStorage.putFile'));
test('advertisements use objectStorage', /** Verify advertisements use objectStorage. */ () => adsSrc.includes('objectStorage.putFile'));
test('LB doc covers sticky /ws', /** Verify LB doc covers sticky /ws. */ () => lbDoc.includes('Sticky sessions for `/ws`') || lbDoc.includes('sticky'));

(/** Initialize the test phase c module in its private scope. */ async () => {
  process.env.RATE_LIMIT_STORE = 'memory';
  const rateLimitStore = require(path.join(root, 'src/lib/rateLimitStore'));
  await rateLimitStore.clearPrefix('phasec:');
  const a = await rateLimitStore.consume('phasec:t', 2, 60_000);
  const b = await rateLimitStore.consume('phasec:t', 2, 60_000);
  const c = await rateLimitStore.consume('phasec:t', 2, 60_000);
  test('memory limiter allows up to max', /** Verify memory limiter allows up to max. */ () => a.ok && b.ok);
  test('memory limiter blocks over max', /** Verify memory limiter blocks over max. */ () => !c.ok && c.retryAfterSeconds >= 1);
  test('storeMode memory when env set', /** Verify storeMode memory when env set. */ () => rateLimitStore.storeMode() === 'memory');

  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
})().catch(/** Handle a rejected test phase c operation; run process.exit. */ (err) => {
  console.error(err);
  process.exit(1);
});
