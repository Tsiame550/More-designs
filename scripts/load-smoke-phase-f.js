#!/usr/bin/env node
'use strict';

/**
 * Phase F load smoke — local/staging harness.
 *
 * Does NOT prove 100k concurrent. It exercises health + optional authenticated
 * save traffic and reports latency / error rates.
 *
 * Usage:
 *   node scripts/load-smoke-phase-f.js
 *   LOAD_BASE_URL=http://127.0.0.1:3001 LOAD_VUS=8 LOAD_SECONDS=15 node scripts/load-smoke-phase-f.js
 *
 * Authenticated saves (optional):
 *   LOAD_TOKEN=… LOAD_FILE_ID=…
 *   or more_AUTH_DISABLED=1 on the server → script calls POST /auth/dev-session
 *   and creates a disposable file.
 */

const http = require('http');
const https = require('https');
const { URL } = require('url');

const BASE = (process.env.LOAD_BASE_URL || 'http://127.0.0.1:3001').replace(/\/$/, '');
const VUS = Math.max(1, parseInt(process.env.LOAD_VUS || '6', 10));
const SECONDS = Math.max(3, parseInt(process.env.LOAD_SECONDS || '12', 10));
const MIX_SAVE = process.env.LOAD_SKIP_SAVE === '1' ? 0 : 0.55;

const latencies = { health: [], ready: [], save: [] };
const errors = { health: 0, ready: 0, save: 0, other: 0 };
let okCount = 0;
let failCount = 0;

/** Compute percentile. Returns idx from s. */
function percentile(arr, p) {
  if (!arr.length) return 0;
  const s = [...arr].sort(/** Compare a with b. */ (a, b) => a - b);
  const idx = Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1));
  return s[idx];
}

/** Request method and path and input. Returns a new Promise value. */
function request(method, path, { token, body, headers } = {}) {
  const u = new URL(path, BASE + '/');
  const payload = body != null ? JSON.stringify(body) : null;
  const lib = u.protocol === 'https:' ? https : http;
  const t0 = Date.now();
  return new Promise(/** Connect completion and rejection for the request promise. Performs a network request. */ (resolve) => {
    const req = lib.request(
      {
        protocol: u.protocol,
        hostname: u.hostname,
        port: u.port || (u.protocol === 'https:' ? 443 : 80),
        path: u.pathname + u.search,
        method,
        headers: Object.assign(
          {
            Accept: 'application/json',
            ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
            ...(token ? { Authorization: 'Bearer ' + token } : {}),
          },
          headers || {}
        ),
        timeout: 30000,
      },
      /** Complete lib.request; run res.on. */ (res) => {
        const chunks = [];
        res.on('data', /** Handle data for res. */ (c) => chunks.push(c));
        res.on('end', /** Handle end for res; run Date.now and Buffer.concat.toString. */ () => {
          const ms = Date.now() - t0;
          let data = null;
          const raw = Buffer.concat(chunks).toString('utf8');
          try { data = raw ? JSON.parse(raw) : null; } catch { data = { raw }; }
          resolve({ status: res.statusCode, ms, data });
        });
      }
    );
    req.on('error', /** Handle error for req; run resolve and Date.now. */ (err) => resolve({ status: 0, ms: Date.now() - t0, data: { error: err.message } }));
    req.on('timeout', /** Handle timeout for req; run req.destroy and resolve. */ () => { req.destroy(); resolve({ status: 0, ms: Date.now() - t0, data: { error: 'timeout' } }); });
    if (payload) req.write(payload);
    req.end();
  });
}

/** Record bucket and res and ok statuses. Returns ok. */
function record(bucket, res, okStatuses) {
  const ok = okStatuses.includes(res.status);
  if (ok) {
    okCount++;
    latencies[bucket].push(res.ms);
  } else {
    failCount++;
    errors[bucket] = (errors[bucket] || 0) + 1;
  }
  return ok;
}

/** Ensure auth. Returns an object containing token, fileId. */
async function ensureAuth() {
  if (process.env.LOAD_TOKEN) {
    return { token: process.env.LOAD_TOKEN, fileId: process.env.LOAD_FILE_ID || null };
  }
  const cfg = await request('GET', '/auth/config');
  if (!cfg.data || !cfg.data.authDisabled) {
    return { token: null, fileId: null };
  }
  const sess = await request('POST', '/auth/dev-session');
  if (sess.status !== 200 || !sess.data?.token) {
    console.warn('  ! dev-session failed — save scenario skipped');
    return { token: null, fileId: null };
  }
  let fileId = process.env.LOAD_FILE_ID || null;
  if (!fileId) {
    const created = await request('POST', '/files', {
      token: sess.data.token,
      body: { name: 'Load smoke ' + Date.now(), kind: 'design' },
    });
    if (created.status === 201 || created.status === 200) {
      fileId = created.data?.file?.id || null;
    }
  }
  return { token: sess.data.token, fileId };
}

/** Compute worker. */
async function worker(id, stopAt, auth) {
  let revision = null;
  let i = 0;
  while (Date.now() < stopAt) {
    i++;
    const roll = Math.random();
    if (roll < 0.25) {
      const r = await request('GET', '/health');
      record('health', r, [200]);
    } else if (roll < 0.45) {
      const r = await request('GET', '/ready');
      record('ready', r, [200]);
    } else if (MIX_SAVE > 0 && auth.token && auth.fileId && roll < 0.45 + MIX_SAVE) {
      const batch = `load-${id}-${i}-${Date.now()}`;
      const body = {
        data: {
          version: 3,
          elements: {},
          layerOrder: [],
          fileName: 'Load smoke',
          savedAt: new Date().toISOString(),
          _load: { vu: id, i },
        },
        save_batch_id: batch,
        client_id: `load-vu-${id}`,
      };
      if (revision != null) {
        body.base_version = revision;
        body.revision = revision;
      }
      const headers = {};
      if (revision != null) headers['X-Canvas-Revision'] = String(revision);
      headers['X-Save-Batch-Id'] = batch;
      headers['X-Client-Id'] = `load-vu-${id}`;
      const r = await request('PUT', `/files/${auth.fileId}`, {
        token: auth.token,
        body,
        headers,
      });
      const ok = record('save', r, [200]);
      if (ok && r.data?.revision != null) revision = Number(r.data.revision);
      // 409 is expected under concurrent writers — count separately but don't fail hard
      if (r.status === 409) {
        errors.save = Math.max(0, (errors.save || 1) - 1);
        failCount = Math.max(0, failCount - 1);
        okCount++;
        latencies.save.push(r.ms);
        if (r.data?.revision != null) revision = Number(r.data.revision);
      }
    } else {
      const r = await request('GET', '/health/saves');
      if (r.status === 200) okCount++;
      else { failCount++; errors.other++; }
    }
  }
}

/** Compute summarize bucket. Returns an object containing n, errors, p50, p95, p99. */
function summarizeBucket(name) {
  const arr = latencies[name] || [];
  return {
    n: arr.length,
    errors: errors[name] || 0,
    p50: percentile(arr, 50),
    p95: percentile(arr, 95),
    p99: percentile(arr, 99),
  };
}

/** Run this module’s main workflow. */
async function main() {
  console.log('\nPhase F load smoke');
  console.log(`  base=${BASE} vus=${VUS} seconds=${SECONDS}`);

  const h = await request('GET', '/health');
  if (h.status !== 200) {
    console.error('  ✗ /health not reachable — is the server running?');
    process.exit(1);
  }
  console.log('  ✓ /health ok');

  const auth = await ensureAuth();
  if (auth.token && auth.fileId) {
    console.log(`  ✓ authenticated saves enabled (file=${auth.fileId})`);
  } else {
    console.log('  · save scenario skipped (set LOAD_TOKEN+LOAD_FILE_ID or more_AUTH_DISABLED=1)');
  }

  const before = await request('GET', '/ready');
  const stopAt = Date.now() + SECONDS * 1000;
  await Promise.all(Array.from({ length: VUS }, /** Complete Array.from; compute worker. */ (_, i) => worker(i + 1, stopAt, auth)));
  const after = await request('GET', '/ready');

  const healthS = summarizeBucket('health');
  const readyS = summarizeBucket('ready');
  const saveS = summarizeBucket('save');
  const total = okCount + failCount;
  const errRate = total ? failCount / total : 0;

  console.log('\nResults');
  console.log(`  requests ok=${okCount} fail=${failCount} error_rate=${(errRate * 100).toFixed(2)}%`);
  console.log(`  health  n=${healthS.n} err=${healthS.errors} p50=${healthS.p50}ms p95=${healthS.p95}ms`);
  console.log(`  ready   n=${readyS.n} err=${readyS.errors} p50=${readyS.p50}ms p95=${readyS.p95}ms`);
  console.log(`  save    n=${saveS.n} err=${saveS.errors} p50=${saveS.p50}ms p95=${saveS.p95}ms`);
  if (after.data?.saves) {
    console.log(`  server /ready.saves p50=${after.data.saves.p50Ms} p95=${after.data.saves.p95Ms} count=${after.data.saves.count}`);
  }
  if (after.data?.cost_caps) {
    console.log(`  cost_caps.ai_requests_per_user_hour=${after.data.cost_caps.ai_requests_per_user_hour}`);
  }

  // Smoke pass criteria (local gate — not a 100k claim)
  const saveOk = saveS.n === 0 || (saveS.p95 < 5000 && saveS.errors / Math.max(1, saveS.n) < 0.05);
  const healthOk = healthS.errors === 0 && readyS.errors === 0;
  const pass = healthOk && saveOk && errRate < 0.05;

  console.log(pass ? '\nPASS — load smoke gate\n' : '\nFAIL — load smoke gate\n');
  console.log('Note: This does not prove 100k concurrent capacity.\n');
  process.exit(pass ? 0 : 1);
}

main().catch(/** Handle a rejected load smoke phase f operation; run process.exit. */ (err) => {
  console.error(err);
  process.exit(1);
});
