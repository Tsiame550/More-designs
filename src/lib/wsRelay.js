/**
 * lib/wsRelay.js — more Backend
 *
 * WebSocket relay for real-time collaboration.
 * Default: in-memory rooms on this process (sticky /ws is enough for N=1).
 *
 * Phase E — optional connection tier:
 *   WS_REDIS_URL     — Redis pub/sub fan-out across API / WS processes
 *   WS_ATTACH=0      — API process does not attach sockets (publisher-only; needs Redis)
 *
 * Message types (from client):
 *   { type: 'join', fileId, token }
 *   { type: 'cursor' | 'delta' | 'studio-doc' | 'presence' | 'ping', ... }
 */

'use strict';

const crypto = require('crypto');
const WebSocket = require('ws');
const { verify } = require('./jwt');
const db = require('./db');

const COLORS = [
  '#4F8EF7', '#F75F4F', '#4FF7A0', '#F7C44F', '#C44FF7',
  '#4FF7E8', '#F74FC4', '#8EF74F', '#F7894F', '#4F4FF7',
];

const BUS_CHANNEL = process.env.WS_REDIS_CHANNEL || 'more:ws';

class WsRelay {
  /** Function Object() { [native code] } the supplied value. */ constructor() {
    /** @type {Map<string, Map<string, { ws: WebSocket, name: string, color: string, userId: string }>>} */
    this.rooms = new Map();
    this.wss = null;
    this._heartbeat = null;
    this._instanceId = crypto.randomBytes(8).toString('hex');
    this._redis = null;
    this._redisSub = null;
    this._busEnabled = false;
  }

  /** Connect optional Redis bus (no-op if WS_REDIS_URL unset). */
  async initBus() {
    const url = process.env.WS_REDIS_URL;
    if (!url) {
      console.log('[WS] Bus: in-memory only (set WS_REDIS_URL for multi-instance fan-out)');
      return;
    }

    let createClient;
    try {
      ({ createClient } = require('redis'));
    } catch {
      throw new Error(
        'WS_REDIS_URL is set but the redis package is missing. Run: npm i redis'
      );
    }

    this._redis = createClient({ url });
    this._redisSub = this._redis.duplicate();
    this._redis.on('error', /** Handle error for this._redis. */ (err) => console.error('[WS] redis:', err.message));
    this._redisSub.on('error', /** Handle error for this._redisSub. */ (err) => console.error('[WS] redis-sub:', err.message));

    await this._redis.connect();
    await this._redisSub.connect();
    await this._redisSub.subscribe(BUS_CHANNEL, /** Complete this._redisSub.subscribe; handle bus message. */ (raw) => this._onBusMessage(raw));
    this._busEnabled = true;
    console.log('[WS] Bus: Redis pub/sub on', BUS_CHANNEL);
  }

  /** Attach server and input. */ attach(server, { path = '/ws' } = {}) {
    this.wss = new WebSocket.Server({ server, path });

    this.wss.on('connection', /** Handle connection for this.wss; run ws.on. */ (ws) => {
      ws._fileId = null;
      ws._userId = null;
      ws._alive = true;

      ws.on('message', /** Handle message for ws; run ws.send and this._handleMessage.catch. */ (raw) => {
        let msg;
        try { msg = JSON.parse(raw); }
        catch {
          return ws.send(JSON.stringify({ type: 'error', message: 'Invalid JSON' }));
        }
        this._handleMessage(ws, msg).catch(/** Handle a rejected ws relay operation; run ws.send. */ (err) => {
          console.error('[WS] message error:', err.message);
          try {
            ws.send(JSON.stringify({ type: 'error', message: 'Internal error' }));
          } catch (_) { /* ignore */ }
        });
      });

      ws.on('close', /** Handle close for ws; run this._handleLeave. */ () => this._handleLeave(ws));
      ws.on('error', /** Handle error for ws; run this._handleLeave. */ () => this._handleLeave(ws));
      ws.on('pong', /** Handle pong for ws; update ws._alive. */ () => { ws._alive = true; });
    });

    this._heartbeat = setInterval(/** Defer ws relay work until this scheduled callback. */ () => {
      if (!this.wss) return;
      this.wss.clients.forEach(/** Update ws._alive from this.wss.clients. */ (ws) => {
        if (!ws._alive) return ws.terminate();
        ws._alive = false;
        ws.ping();
      });
    }, 30000);

    console.log('[WS] Relay attached at', path);
  }

  /** Handle message. Returns the result of ws.send. Accesses database state. */ async _handleMessage(ws, msg) {
    switch (msg.type) {
      case 'join': {
        const { fileId, token } = msg;
        if (!fileId || !token) {
          return ws.send(JSON.stringify({ type: 'error', message: 'fileId and token required' }));
        }

        let decoded;
        try { decoded = verify(token); }
        catch {
          return ws.send(JSON.stringify({ type: 'error', message: 'Invalid token' }));
        }

        const session = await db.get(
          `SELECT * FROM sessions WHERE jwt_jti = ? AND (expires_at || 'Z')::timestamptz > NOW()`,
          [decoded.jti]
        );
        if (!session) {
          return ws.send(JSON.stringify({ type: 'error', message: 'Session expired' }));
        }

        const file = await db.get(`SELECT * FROM files WHERE id = ?`, [fileId]);
        if (!file) {
          return ws.send(JSON.stringify({ type: 'error', message: 'File not found' }));
        }

        const isOwner = file.owner_id === decoded.sub;
        const isTeamMember = !isOwner && !!(await db.get(
          `SELECT tf.id FROM team_files tf
           JOIN team_members tm ON tm.team_id = tf.team_id
           WHERE tf.file_id = ? AND tm.user_id = ?
           LIMIT 1`,
          [fileId, decoded.sub]
        ));

        if (!isOwner && !isTeamMember) {
          return ws.send(JSON.stringify({ type: 'error', message: 'No access to this file' }));
        }

        const user = await db.get(`SELECT * FROM users WHERE id = ?`, [decoded.sub]);
        if (!user) {
          return ws.send(JSON.stringify({ type: 'error', message: 'User not found' }));
        }

        this._handleLeave(ws);

        if (!this.rooms.has(fileId)) this.rooms.set(fileId, new Map());
        const room = this.rooms.get(fileId);

        const color = COLORS[room.size % COLORS.length];
        ws._fileId = fileId;
        ws._userId = user.id;
        ws._color = color;

        room.set(user.id, { ws, name: user.name || user.email, color, userId: user.id });

        const peers = [...room.values()]
          .filter(/** Exclude matching p.user id and user.id. */ (p) => p.userId !== user.id)
          .map(/** Build a result with userId, name, color. */ (p) => ({ userId: p.userId, name: p.name, color: p.color }));

        ws.send(JSON.stringify({ type: 'joined', userId: user.id, fileId, peers, color }));

        this._broadcastExcept(fileId, user.id, {
          type: 'peer:join',
          userId: user.id,
          name: user.name || user.email,
          color,
        });
        break;
      }

      case 'cursor':
      case 'delta':
      case 'studio-doc':
      case 'presence': {
        if (!ws._fileId || !ws._userId) return;
        this._broadcastExcept(ws._fileId, ws._userId, {
          ...msg,
          userId: ws._userId,
        });
        break;
      }

      case 'ping': {
        ws.send(JSON.stringify({ type: 'pong' }));
        break;
      }

      default:
        ws.send(JSON.stringify({ type: 'error', message: `Unknown type: ${msg.type}` }));
    }
  }

  /** Handle leave. */ _handleLeave(ws) {
    if (!ws._fileId || !ws._userId) return;
    const room = this.rooms.get(ws._fileId);
    if (!room) return;

    const fileId = ws._fileId;
    const userId = ws._userId;
    room.delete(userId);
    if (room.size === 0) this.rooms.delete(fileId);

    this._broadcastExcept(fileId, userId, {
      type: 'peer:leave',
      userId,
    });

    ws._fileId = null;
    ws._userId = null;
  }

  /** Send raw. */ _sendRaw(ws, raw) {
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(raw);
  }

  /** Compute deliver except. */ _deliverExcept(fileId, excludeUserId, msg) {
    const room = this.rooms.get(fileId);
    if (!room) return;
    const raw = typeof msg === 'string' ? msg : JSON.stringify(msg);
    room.forEach(/** Apply this._sendRaw to this entry. */ (peer, userId) => {
      if (userId !== excludeUserId) this._sendRaw(peer.ws, raw);
    });
  }

  /** Compute deliver room. */ _deliverRoom(fileId, msg) {
    const room = this.rooms.get(fileId);
    if (!room) return;
    const raw = typeof msg === 'string' ? msg : JSON.stringify(msg);
    room.forEach(/** Apply this._sendRaw to this entry. */ (peer) => this._sendRaw(peer.ws, raw));
  }

  /** Compute deliver user. */ _deliverUser(userId, msg) {
    if (!this.wss) return;
    const raw = typeof msg === 'string' ? msg : JSON.stringify(msg);
    this.wss.clients.forEach(/** Apply this._sendRaw to this entry. */ (ws) => {
      if (ws._userId === userId) this._sendRaw(ws, raw);
    });
  }

  /** Compute deliver all. Returns n. */ _deliverAll(msg) {
    if (!this.wss) return 0;
    const raw = typeof msg === 'string' ? msg : JSON.stringify(msg);
    let n = 0;
    this.wss.clients.forEach(/** Apply ws.send to this entry. */ (ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(raw);
        n++;
      }
    });
    return n;
  }

  /** Compute publish. */ _publish(envelope) {
    if (!this._busEnabled || !this._redis) return;
    const body = JSON.stringify({
      origin: this._instanceId,
      ...envelope,
    });
    this._redis.publish(BUS_CHANNEL, body).catch(/** Handle a rejected ws relay operation. */ (err) => {
      console.error('[WS] publish failed:', err.message);
    });
  }

  /** Handle bus message. */ _onBusMessage(raw) {
    let env;
    try { env = JSON.parse(raw); }
    catch { return; }
    if (!env || env.origin === this._instanceId) return;

    switch (env.kind) {
      case 'except':
        this._deliverExcept(env.fileId, env.excludeUserId, env.msg);
        break;
      case 'room':
        this._deliverRoom(env.fileId, env.msg);
        break;
      case 'user':
        this._deliverUser(env.userId, env.msg);
        break;
      case 'all':
        this._deliverAll(env.msg);
        break;
      default:
        break;
    }
  }

  /** Compute broadcast except. */ _broadcastExcept(fileId, excludeUserId, msg) {
    this._deliverExcept(fileId, excludeUserId, msg);
    this._publish({ kind: 'except', fileId, excludeUserId, msg });
  }

  /** Notify user. */ notifyUser(userId, msg) {
    this._deliverUser(userId, msg);
    this._publish({ kind: 'user', userId, msg });
  }

  /** Compute broadcast. */ broadcast(fileId, msg) {
    this._deliverRoom(fileId, msg);
    this._publish({ kind: 'room', fileId, msg });
  }

  /** Compute broadcast all. Returns n. */ broadcastAll(msg) {
    const n = this._deliverAll(msg);
    this._publish({ kind: 'all', msg });
    return n;
  }

  /** Stop the supplied value. */ async stop() {
    clearInterval(this._heartbeat);
    this._heartbeat = null;
    try { this.wss?.close(); } catch (_) { /* ignore */ }
    this.wss = null;
    if (this._redisSub) {
      try { await this._redisSub.quit(); } catch (_) { /* ignore */ }
      this._redisSub = null;
    }
    if (this._redis) {
      try { await this._redis.quit(); } catch (_) { /* ignore */ }
      this._redis = null;
    }
    this._busEnabled = false;
  }

  /** Read stats. Returns an object containing connections, rooms, users, bus, instance_id, sockets_attached. */ getStats() {
    let connections = 0;
    const users = new Set();
    const rooms = this.rooms.size;
    if (this.wss) {
      this.wss.clients.forEach(/** Update connections from this.wss.clients. */ (ws) => {
        if (ws.readyState === WebSocket.OPEN) {
          connections++;
          if (ws._userId) users.add(ws._userId);
        }
      });
    }
    return {
      connections,
      rooms,
      users: users.size,
      bus: this._busEnabled ? 'redis' : 'memory',
      instance_id: this._instanceId,
      sockets_attached: !!this.wss,
    };
  }
}

module.exports = WsRelay;
