#!/usr/bin/env node
'use strict';

/**
 * Smoke test: client API paths match mounted server routes.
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

const clientSrc = fs.readFileSync(path.join(__dirname, '../js/more-api-client.js'), 'utf8');
const sharesSrc = fs.readFileSync(path.join(__dirname, '../src/routes/shares.js'), 'utf8');
const serverSrc = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');

console.log('\nAPI contract smoke tests:\n');

test('client file invites use /shares/invites', /** Verify client file invites use /shares/invites. */ () => {
  return clientSrc.includes("`/files/${id}/shares/invites`")
    || clientSrc.includes('/files/${id}/shares/invites');
});

test('server mounts shares under /files/:id/shares', /** Verify server mounts shares under /files/:id/shares. */ () => {
  return serverSrc.includes("app.use('/files/:id/shares', sharesRoutes)");
});

test('shares router defines POST /invites', /** Verify shares router defines POST /invites. */ () => {
  return sharesSrc.includes("router.post('/invites'");
});

test('client files.save uses PUT /files/:id', /** Verify client files.save uses PUT /files/:id. */ () => {
  return clientSrc.includes('put(`/files/${id}`');
});

test('client loadShared uses GET /shared/:token', /** Verify client loadShared uses GET /shared/:token. */ () => {
  return clientSrc.includes('`/shared/${encodeURIComponent(shareToken)}`');
});

test('client files.load routes share token to /shared', /** Verify client files.load routes share token to /shared. */ () => {
  return clientSrc.includes('if (shareToken) return get(`/shared/');
});

test('client versions.save uses POST versions', /** Verify client versions.save uses POST versions. */ () => {
  return clientSrc.includes("post(`/files/${fileId}/versions`");
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
