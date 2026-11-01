# Multi-API / Load Balancer Checklist (Phase C)

Stateless HTTP scale-out for more’s modular monolith. **No Kubernetes or Redis required** for the default path.

## What is already multi-instance safe

| Concern | Status |
|---------|--------|
| JWT auth | Shared `JWT_SECRET`; sessions revoked via Postgres `sessions` |
| Magic / OAuth tokens | DB (`magic_tokens`, `oauth_states`) |
| Canvas + save batches | Postgres (`file_canvas`, `file_save_batches`) |
| Deploy quotas | DB (`deploy_history`) |
| Shared rate limits | DB (`rate_limit_buckets`) — magic, community, admin login/API |
| Admin 2FA challenges | DB (`admin_2fa_challenges`) |
| User assets / meg templates / ads | `objectStorage` adapter (`local` or `s3`) |

## Required for N > 1 API processes

1. **Shared Postgres** (+ PgBouncer when pool fan-out hurts).
2. **Same `JWT_SECRET`** (and Stripe/OAuth secrets) on every instance.
3. **`TRUST_PROXY=1`** (or hop count) so `req.ip` / rate limits see the client, not the LB.
4. **Object storage `OBJECT_STORAGE=s3`** (or a shared volume for `UPLOADS_DIR`) — local disk is **not** shared across hosts.
5. **Sticky sessions for `/ws`** (cookie or IP affinity) — WebSocket rooms are still in-process (`wsRelay`). HTTP can round-robin.
6. **Health checks**
   - Liveness: `GET /health` (process up)
   - Readiness: `GET /ready` (DB reachable) — also `GET /status`

## Explicitly still per-instance (document, don’t pretend)

| Piece | Implication |
|-------|-------------|
| `wsRelay` rooms | Clients on different instances don’t see each other’s WS events unless sticky |
| Admin honeypot / audit ring | Soft; may duplicate |
| `saveMetrics` ring | Per-instance; use `/health/saves` per node or ship logs |
| Versions / community snapshots / hosted sites dirs | Still host-local until a later object-store pass — use one writer host, shared volume, or defer |

## WebSocket (Phase E)

Default: sockets on the API (`/ws`), in-memory rooms.

- **Sticky `/ws`** — still the first multi-instance step.
- **`WS_REDIS_URL`** — optional pub/sub so rooms and HTTP→WS pushes cross instances.
- **Dedicated tier** — `WS_ATTACH=0` on API + `npm run ws` (requires Redis). See [`docs/WS.md`](WS.md).

`GET /health/ws` reports connections / bus mode.

## Env knobs

```
TRUST_PROXY=1
RATE_LIMIT_STORE=db          # or memory (single process / tests)
OBJECT_STORAGE=local|s3
DATABASE_POOL_MAX=10         # raise carefully; prefer PgBouncer in front
```

## Rollout order

1. One instance + shared DB (today).
2. Object storage S3 for assets (Phase B adapter).
3. Second API behind LB with sticky `/ws` + `/ready`.
4. Measure before adding Redis / workers (Phase D).
