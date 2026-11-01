# WebSocket connection tier (Phase E)

Default: **in-memory rooms on the API process** at `/ws`. Sticky LB sessions are enough for a single writer or small N.

## When to stay on the default

- One API instance, or sticky `/ws` with collaborators rarely split across nodes
- Phase D already moved PDF/deploy off the event loop

## When to enable the bus / tier

Enable **Redis pub/sub** (`WS_REDIS_URL`) when:

1. Multiple API instances and collab/comments/notifications must cross hosts, **or**
2. You run a **dedicated WS process** (`npm run ws`) with `WS_ATTACH=0` on the API

Sticky alone does **not** fix HTTP→WS from a different instance than the socket.

## Modes

### A — Default (dev / single node)

```bash
npm run server
# WS attached on same port; bus=memory
```

### B — Multi-API + Redis (sockets still on each API)

```bash
WS_REDIS_URL=redis://127.0.0.1:6379 npm run server
# Sticky /ws still recommended; Redis fans out room + notify + broadcastAll
```

### C — Dedicated WS tier

```bash
# API (no sockets)
WS_ATTACH=0 WS_REDIS_URL=redis://127.0.0.1:6379 npm run server

# WS process
WS_PORT=3002 WS_REDIS_URL=redis://127.0.0.1:6379 npm run ws
```

Point the browser at the WS host:

```html
<meta name="more-ws" content="ws://localhost:3002/ws">
```

or `window._more_WS_URL = 'ws://localhost:3002/ws'`.

## Health

| Endpoint | Role |
|----------|------|
| `GET /health/ws` | Stats on API (or WS process `/health/ws`) |
| `GET /ready` | Includes `ws` stats when relay is up |

Stats fields: `connections`, `rooms`, `users`, `bus` (`memory`\|`redis`), `sockets_attached`, `instance_id`.

## Env

```
WS_REDIS_URL=              # unset = memory-only
WS_REDIS_CHANNEL=more:ws
WS_ATTACH=1                # 0 = publisher-only API
WS_PORT=3002               # dedicated ws-server
```

## Non-goals

- CRDT / durable collab journal
- Redis for rate limits (already Postgres)
- Kubernetes
