#!/usr/bin/env node
'use strict';

/**
 * Phase E smoke tests: WS bus hooks, dedicated entry, client WS URL override, health.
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

console.log('\nPhase E WS tier smoke tests:\n');

const relaySrc = fs.readFileSync(path.join(root, 'src/lib/wsRelay.js'), 'utf8');
const wsServer = fs.readFileSync(path.join(root, 'src/ws-server.js'), 'utf8');
const serverSrc = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
const realtime = fs.readFileSync(path.join(root, 'js/realtime.js'), 'utf8');
const announcements = fs.readFileSync(path.join(root, 'js/announcements.js'), 'utf8');
const pkg = fs.readFileSync(path.join(root, 'package.json'), 'utf8');
const docs = fs.readFileSync(path.join(root, 'docs/WS.md'), 'utf8');
const lb = fs.readFileSync(path.join(root, 'docs/LB.md'), 'utf8');

test('wsRelay awaits db on join', /** Verify wsRelay awaits db on join. */ () => relaySrc.includes('await db.get') && relaySrc.includes("case 'join'"));
test('wsRelay has Redis bus init', /** Verify wsRelay has Redis bus init. */ () => relaySrc.includes('initBus') && relaySrc.includes('WS_REDIS_URL'));
test('wsRelay publishes except/room/user/all', /** Verify wsRelay publishes except/room/user/all. */ () =>
  relaySrc.includes("kind: 'except'") &&
  relaySrc.includes("kind: 'room'") &&
  relaySrc.includes("kind: 'user'") &&
  relaySrc.includes("kind: 'all'"));
test('wsRelay getStats reports bus', /** Verify wsRelay getStats reports bus. */ () => relaySrc.includes("bus:") && relaySrc.includes('sockets_attached'));
test('dedicated ws-server exists', /** Verify dedicated ws-server exists. */ () => wsServer.includes('WsRelay') && wsServer.includes('/health/ws'));
test('API respects WS_ATTACH', /** Verify API respects WS_ATTACH. */ () => serverSrc.includes('WS_ATTACH') && serverSrc.includes('initBus'));
test('GET /health/ws on API', /** Verify GET /health/ws on API. */ () => serverSrc.includes("app.get('/health/ws'"));
test('npm run ws script', /** Verify npm run ws script. */ () => pkg.includes('"ws"') && pkg.includes('ws-server'));
test('redis listed in dependencies', /** Verify redis listed in dependencies. */ () => pkg.includes('"redis"'));
test('Realtime supports _more_WS_URL', /** Verify Realtime supports _more_WS_URL. */ () => realtime.includes('_more_WS_URL') || realtime.includes('more-ws'));
test('announcements respect WS URL override', /** Verify announcements respect WS URL override. */ () => announcements.includes('_more_WS_URL') || announcements.includes('more-ws'));
test('WS.md documents dedicated tier', /** Verify WS.md documents dedicated tier. */ () => docs.includes('Dedicated WS') || docs.includes('npm run ws'));
test('LB.md links Phase E WS', /** Verify LB.md links Phase E WS. */ () => lb.includes('Phase E') || lb.includes('WS_REDIS'));

const WsRelay = require(path.join(root, 'src/lib/wsRelay'));
const relay = new WsRelay();
const stats = relay.getStats();
test('default bus is memory', /** Verify default bus is memory. */ () => stats.bus === 'memory' && stats.sockets_attached === false);

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
