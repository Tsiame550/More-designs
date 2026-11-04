/**
 * Dedicated WebSocket process (Phase E connection tier).
 *
 *   npm run ws
 *   WS_PORT=3002 WS_REDIS_URL=redis://127.0.0.1:6379 npm run ws
 *
 * Pair with API:
 *   WS_ATTACH=0 WS_REDIS_URL=redis://… npm run server
 *   Client: window._more_WS_URL = 'ws://localhost:3002/ws'
 *
 * Requires WS_REDIS_URL so HTTP→WS events from the API reach this process.
 */

'use strict';

require('dotenv').config();

const http = require('http');
const db = require('./lib/db');
const WsRelay = require('./lib/wsRelay');

const PORT = parseInt(process.env.WS_PORT || '3002', 10);

/** Run this module’s main workflow. Accesses database state. */
async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('[ws-server] DATABASE_URL is required (join auth)');
    process.exit(1);
  }
  if (!process.env.WS_REDIS_URL) {
    console.warn(
      '[ws-server] WS_REDIS_URL is not set — HTTP broadcasts from the API will not reach this process'
    );
  }

  await db.init();
  const relay = new WsRelay();
  await relay.initBus();

  const server = http.createServer(/** Complete http.createServer; run res.writeHead and res.end. Writes the HTTP response. */ (req, res) => {
    if (req.url === '/health/ws' || req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, role: 'ws', ...relay.getStats(), ts: new Date().toISOString() }));
      return;
    }
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found — this is the WS tier. Use /ws' }));
  });

  relay.attach(server);
  global.wsRelay = relay;

  server.listen(PORT, /** Complete server.listen. */ () => {
    console.log(`[ws-server] listening on :${PORT} (path /ws)`);
  });

  const shutdown = /** Compute shutdown. */ async () => {
    console.log('[ws-server] shutting down…');
    await relay.stop();
    server.close(/** Complete server.close; exit the supplied value. */ () => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch(/** Handle a rejected ws server operation; run process.exit. */ (err) => {
  console.error('[ws-server] fatal:', err);
  process.exit(1);
});
