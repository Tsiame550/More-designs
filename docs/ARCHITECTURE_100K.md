# more — Architecture Report: Scaling Toward 100,000 Concurrent Users

**Status:** Phase F landed (load-smoke harness + cost guardrails; **100k concurrent not claimed**)  
**Date:** 2026-09-11  
**Scope:** Architecture + measurement foundation. Phases B–F code/docs in-repo (see §24–§30).

---

## 0. Objective (confirmed)

Support approximately **100,000 concurrent active users**, each normally working **independently** on their own project/file.

This is a **scalability architecture** requirement — not a mandate to provision 100k capacity on day one.

**Explicitly not required:**

| Myth | Reality |
|------|---------|
| 100k DB connections | Connection pool + PgBouncer |
| 100k saves/second | Debounced, batched, batched batches |
| 100k server-side canvas calculations | Browser does interaction |
| Server-side rendering for every drag | Local-first UI |

**Backend owns:** auth, authz, persistence, metadata, assets, sync, versions, export/AI/OCR/image jobs, billing, security, background work.

**Design principles (approved brief):** browser-first · local project state · async durable sync · modular monolith first · no blind microservices/K8s/CRDTs · every infra piece justified · load-test before capacity claims.

---

## 1. Current Architecture

```
Browser (app.html / writer / megstudio / …)
  ├── CanvasOverlay + DOM hit-targets (local interaction)
  ├── IndexedDB autosave (local-store.js / writer drafts)
  ├── HTTPS → Express (server.js)  [SINGLE PROCESS]
  └── Optional WS → /ws (wsRelay.js)  [IN-MEMORY ROOMS]

Express
  ├── Auth (JWT + sessions + magic link)
  ├── REST: /files /assets /teams /ai /deploy /community …
  ├── Static: /uploads (local disk, unauthenticated)
  └── Hosted sites: /h/:slug (local disk)

Persistence
  ├── PostgreSQL (metadata + file_canvas.data TEXT full JSON)
  ├── ./uploads, ./file-data, ./version-data, uploads/sites  [LOCAL DISK]
  └── In-process trashPurge interval (only “job”)
```

| Layer | Today | File refs |
|-------|--------|-----------|
| Entry | One Node process, one HTTP server | `server.js` |
| API | Express modular routes | `src/routes/*` |
| DB | `pg.Pool`, default max **10** | `src/lib/db.js` |
| Canvas store | Full JSON in `file_canvas` | `src/lib/canvas.js` |
| Collab | PeerJS/BroadcastChannel + optional cloud WS relay | `js/sync.js`, `src/lib/wsRelay.js` |
| Jobs | None (sync export/AI/deploy) | `megstudio-export.js`, `ai.js`, `deploy.js` |
| Rate limits | In-memory Maps | `auth.js`, `communityRateLimit.js` |

**Verdict:** Good product modularity (routes/libs), **not** horizontally scalable as deployed.

---

## 2. Current Project Data Model

### 2.1 Design (`kind: design`)

- **Runtime:** `js/state.js` — `elements`, `layerOrder`, `pages[]`, tokens, breakpoints, `rawPageHtml`, proto links, etc.
- **Persist:** `API.serializeDocument` / `_gatherState` → versioned document object (v3), often multi-page.
- **Validate:** `src/lib/documentSchema.js` → `validateDesignDocument`.
- **Live HTML pages:** `rawPageHtml` passthrough; overlay skips freeform paint.

### 2.2 Writer (`product: writer`)

- Block document: `src/lib/writerDocument.js` — `content[]`, styles, citations, page setup.
- Not a canvas graph.

### 2.3 MegStudio (`product: megstudio`)

- Issue/pages/`blocks[]` absolute layout — `js/megstudio-data.js`.
- Validated separately on save.

### 2.4 Relational metadata

**`files`:** id, owner_id, name, kind, thumbnail, timestamps, trash/moderation fields.  
**`file_canvas`:** file_id, **data TEXT (full document)**, revision, updated_at.  
**Also:** users, sessions, assets, teams/team_files, versions (meta + disk JSON), shares, editions, community, billing-related tables.

### 2.5 Recommendation (do not change lightly)

| Keep | Change later | Do not do |
|------|--------------|-----------|
| Document-as-JSON for visual tools (~500 els) | Move large snapshots to object storage | Normalize every rect into SQL rows |
| Postgres for users/files/perms/jobs | Add ops/patch table for sync | One giant unstructured blob forever without revision/idempotency |
| Separate Writer / Design / Meg schemas | Shared sync *protocol* across products | Force one UI to load all tools |

---

## 3. Current Save System

```
Edit → immediate UI
  → mark dirty
  → local debounce (design ~800ms IDB; cloud ~2–2.5s)
  → PUT /files/:id { data: FULL_DOCUMENT, thumbnail?, revision? }
  → writeCanvas: JSON.stringify → UPDATE file_canvas (optimistic revision)
  → 409 on conflict (design client often omits revision header)
```

| Path | Behavior | Gap vs brief |
|------|----------|--------------|
| Local IDB | Full-ish snapshot; design omits `rawPageHtml` | Good foundation for local-first |
| Cloud | **Full document every push** | Violates “no large docs for tiny changes” |
| Idempotency | Revision lock only if client sends it | No `save_batch_id` |
| Offline | Writer shows “Saved locally”; design cloud fails quietly | Incomplete UX |
| Versions | Manual/server + localStorage auto ticks | Full JSON on disk |
| Collab deltas | WS/P2P only — **not durable** | Cannot rely on for persistence |

---

## 4. Current Database

- **PostgreSQL** via `node-postgres` — correct choice; keep it.
- Pool default **10** — fine for a single small instance; insufficient for multi-API scale without PgBouncer / larger pool.
- Indexes exist on common FKs (files.owner_id, sessions, etc.).
- **Bottleneck risk:** large TEXT `file_canvas.data` updates under concurrent writers (TOAST/WAL amplification).

**100k users ≠ 100k connections.** Target: small pool per instance + shared pooler.

---

## 5. Current Asset Storage

| Content | Location |
|---------|----------|
| Uploads | `UPLOADS_DIR` / `./uploads`, public `/uploads` |
| Legacy canvas files | `FILES_DIR` / `./file-data` |
| Versions | `VERSIONS_DIR` / `./version-data` |
| Hosted sites | `HOSTED_SITES_DIR` / `uploads/sites` |
| Community / editions | under `FILES_DIR` |

**No S3/R2.** API instances are **not replaceable** without shared disk or object storage.  
**Security:** `/uploads` is unauthenticated — security by obscurity of filenames.

---

## 6. Current Authentication & Authorization

| Mechanism | Status |
|-----------|--------|
| Magic link + JWT + `sessions.jwt_jti` | Solid |
| Google OAuth | Present |
| `requireAuth` on protected routes | Solid |
| File access: owner \|\| team_files | Solid for basic multi-tenant |
| Share tokens | Capability URLs; editor can overwrite |
| Server-side AI keys | Correct (`CLOUDFLARE_API_TOKEN`) |
| Secrets in env | Correct pattern |

**Gaps to fix in Phase B+ (security, not only scale):**

1. Public `/uploads` without authz  
2. Public simulation reports by UUID  
3. Team roles coarse (no viewer vs editor on teams)  
4. Editions owner-only vs team canvas access inconsistency  
5. Design cloud save often without revision → weaker conflict handling  

**Never trust client `owner_id` / plan claims** — already generally enforced; keep that discipline.

---

## 7. Current API Structure

Modular Express routers under one process — **excellent modular-monolith starting point.**

Major prefixes: `/auth`, `/files`, `/assets`, `/teams`, `/billing`, `/deploy`, `/ai`, `/writer`, `/community`, `/library`, `/templates`, `/admin/*`, `/shared`, `/reader`, `/h/:slug`, …

Body limit: **10mb** JSON — matches full-doc saves; becomes a liability at scale.

---

## 8. Current Rendering Architecture (browser-first — KEEP)

| Concern | Owner | Status vs brief |
|---------|--------|-----------------|
| Paint | `CanvasOverlay` Canvas2D | Browser-first ✓ |
| Hit targets / drag / resize / rotate | DOM + `canvas.js` | Local ✓ |
| Dirty rAF | Per-element + full | Good ✓ |
| Cull | DOM cull ≥120 els; overlay viewport cull | Good ✓ |
| Product stance | ~500 elements | Keep ✓ |

**Do not** move drag/layout to the server. **Do not** rewrite to WebGL for 100k users.

Writer / MegStudio similarly edit locally and sync asynchronously — preserve that.

---

## 9. Current Local Persistence

- Design: IndexedDB `more_local_v1` + optional localStorage mirror  
- Writer: `more_writer:{fileId}`  
- MegStudio: draft cache  

**Reusable.** Needs: clearer sync queue, batch IDs, conflict UX, offline banner, crash recovery merge rules.

---

## 10. Weaknesses (prioritized)

| Priority | Weakness | Impact at 100k concurrent |
|----------|----------|---------------------------|
| P0 | Full-document cloud save | Write amplification; DB/API saturation |
| P0 | Local disk for assets/versions/sites | Blocks multi-instance |
| P0 | Single process + in-memory WS/rate limits | Cannot scale out |
| P1 | Sync heavy work (export/AI/deploy) | Latency + blast radius |
| P1 | Weak/missing save idempotency & revision on design | Duplicate/lost updates under retry |
| P1 | Unauthenticated `/uploads` | Data leak risk |
| P2 | Quota via filesystem walks | Slow under large libraries |
| P2 | No observability SLOs for save/sync | Cannot prove capacity |
| P2 | Tool bundle size (loading unused tools) | Client perf, not concurrency |

---

## 11. Reuse / Change / Do Not Touch

### Reuse (keep)

- Express route modularity (evolve into modules, not 20 services)  
- Postgres + `pg` helpers  
- JWT session revocation model  
- Browser-first canvas / writer editing  
- IndexedDB local store  
- Server-side AI proxy  
- Plan limits / entitlements concepts  
- `documentSchema` / writer / megstudio validators  
- Collab *protocol ideas* in `sync.js` (for later multiplayer; not required now)

### Change (Phase B+)

- Save protocol → batched, idempotent, versioned (ops and/or compact snapshots)  
- Blob storage → object store + signed URLs + CDN  
- Deploy shape → N API replicas behind LB  
- Rate limits → shared store when multi-instance  
- Heavy work → job queue + workers  
- Design client → send revision / handle 409  
- Uploads → authorized access  

### Do not touch (for this program)

- Canvas interaction loop (drag/paint must stay local)  
- ~500-element product wedge (don’t chase Figma-scale files for scale)  
- Premature CRDT/multiplayer  
- Premature Kubernetes / service mesh / multi-cloud  
- Blindly splitting every route into a microservice  

---

## 12. Proposed Production Architecture

```
Browser (local-first editor)
  │ HTTPS
  ▼
CDN / Edge (static, public assets, templates)
  │
  ▼
Load balancer (health checks)
  │
  ├── API instance 1 … N   (stateless modular monolith)
  │         │
  │         ├── PostgreSQL (+ pooler)     metadata, versions meta, jobs meta
  │         ├── Object storage            snapshots, assets, exports, sites
  │         └── Job queue                 export / OCR / AI / image / deploy
  │                   │
  │                   └── Worker pools (scale independently)
  │
  └── (Optional later) Connection tier for WS presence/jobs
            └── Redis pub/sub only if WS multi-instance is required
```

**Starting shape: modular monolith**

```
more BACKEND
├── Auth
├── Projects / Save-sync
├── Assets
├── Export (enqueue)
├── AI (enqueue or short sync with strict timeouts)
├── Library / Community
├── Billing
└── Jobs (workers may be same codebase, separate process)
```

Split processes only when metrics justify (e.g. PDF workers vs API).

---

## 13. Component Justification Matrix

| Component | Problem it solves | Need now? | If it fails | Scales how | Simpler alternative |
|-----------|-------------------|-----------|-------------|------------|---------------------|
| Browser-local editor | Interaction latency | **Now (exists)** | N/A | Per-user CPU | — |
| IndexedDB + sync queue | Offline / crash | **Now (extend)** | User sees local-only | Client-side | localStorage only (too small) |
| Idempotent save batches | Retries / duplicates | **Phase B** | Duplicate or lost edits | Per-project versioning | Revision-only (weaker) |
| Change batching / ops or compact snapshots | Avoid full-doc spam | **Phase B** | Bandwidth/DB death | Fewer bytes/save | Longer debounce only (insufficient alone) |
| Postgres | Metadata truth | **Now** | Platform down | Vertical + read replicas + pooler | — |
| PgBouncer / pool | Connection fan-out | When >1–2 API nodes | Pool exhaustion | Shared pool | Bigger `DATABASE_POOL_MAX` alone (limited) |
| Object storage | Large files off API disk | **Phase B** | Uploads/exports fail; editing continues locally | Infinite objects + CDN | Shared NFS (ops pain) |
| CDN | Static/public bandwidth | Early prod | Origin hotter | Edge | Express static (OK for tiny traffic) |
| Load balancer + N APIs | Horizontal HTTPS | After blobs+save fixed | Instance death OK | Add instances | Single VM (caps out) |
| Job queue + workers | Heavy sync work | When export/AI/OCR hurts | Feature degraded | Scale workers | In-request with timeout (OK until measured pain) |
| Redis | Shared rate limit / WS fan-out | **Only multi-instance** | Limits bypassed / WS sticky | Redis cluster | Sticky single instance (caps out) |
| WebSockets | Presence / live job / collab | **Later optional** | Fall back to poll | Dedicated connection tier | HTTPS polling |
| CRDT | Multiplayer | **Not for 100k solo** | — | — | Independent files (current) |
| Kubernetes | Orchestration | **Later if needed** | — | — | VM/container autoscale / PaaS |

---

## 14. Scaling Bottlenecks

1. **Full-document PUT** → DB write + 10mb JSON parse  
2. **Local disk affinity** → cannot add API nodes safely  
3. **Single Node event loop** sharing WS + export + AI  
4. **Pool size 10** under parallel saves  
5. **Unauthenticated asset bandwidth** through origin  
6. **Sync megstudio-export / deploy / AI** blocking workers  

Client FPS at ~500 els is **not** the concurrency bottleneck.

---

## 15. Security Risks (architecture-relevant)

| Risk | Mitigation in target arch |
|------|---------------------------|
| IDOR on file/asset IDs | Server authz on every project/asset/export |
| Public `/uploads` | Signed URLs or auth-gated proxy; private buckets |
| Malicious client JSON | Validate schema, size, ownership; never trust plan flags |
| Prompt injection in docs | Separate system / user / document channels for AI |
| Upload malware | Type/size/dimension checks; isolate processing; no exec |
| Share-link editors | Explicit roles; audit; optional expiry (partially exists) |
| Secret leakage | Env/secret manager only; never in git |

---

## 16. Failure Modes & Isolation

| Failure | User impact (target) |
|---------|----------------------|
| One API instance dies | LB routes away; no project state lost |
| Postgres primary down | Editing local; sync pauses; alert |
| Object storage blip | Local continue; upload/export retry |
| AI provider down | Editor works; AI features error |
| OCR/PDF worker down | Design/Writer edit works; job retries |
| Analytics down | No effect on editing |
| WS down | HTTPS sync still works |

---

## 17. Load-Testing Strategy

**Define concurrent user:** authenticated session with project open **or** successful sync/WS activity in last 60s.

**Ramp:** 1k → 10k → 25k → 50k → 75k → 100k.

**Mix (illustrative — tune after measurement):**

| Behavior | Share |
|----------|-------|
| Idle with project open | 40% |
| Active edit + debounced save | 35% |
| Open/switch project | 10% |
| Asset upload | 5% |
| Export / AI | 5% |
| Reconnect after drop | 5% |

**Measure:** API p50/p95/p99, error rate, pool wait, save ack latency, IDB→cloud sync failures, queue depth, storage throughput, CPU/mem per tier.

**Pass criteria (proposal):** p95 save ack &lt; 2s under load; error rate &lt; 0.1% on save; zero silent data loss; recovery from killed API instance without corrupting versions.

---

## 18. Migration Plan (zero drama)

1. **Instrument** current save size, frequency, 409 rate, pool wait.  
2. **Introduce object storage** beside disk; dual-write new uploads; backfill.  
3. **Add sync protocol** (batch_id, base_version) behind flag; keep full PUT fallback.  
4. **Move snapshots** to object storage; `file_canvas` holds pointer + small tip or op log.  
5. **Run 2nd API instance** behind LB (after blobs not on local disk).  
6. **Shared rate limits** when N&gt;1.  
7. **Extract workers** for first painful sync job (likely PDF or AI).  
8. **Deprecate** local `file-data` / public raw `/uploads`.  
9. **Load-test** each major milestone before calling capacity.

Rollback: feature flags; keep old PUT path until sync path proven.

---

## 19. Capacity Estimates (order-of-magnitude — NOT claims)

Assumptions for illustration (must be replaced by load-test data):

- Concurrent = open editors, not RPS  
- ~0.5–2 save batches/user/minute while active  
- Avg project tip 200KB–2MB; assets on object storage  
- 40% idle  

| Concurrent | API instances (est.) | DB | Object storage | Workers | Notes |
|------------|----------------------|-----|----------------|---------|-------|
| 1,000 | 2 | 1 primary + pooler | Yes | 0–1 | Current product + Phase B |
| 10,000 | 5–15 | Primary + replica | Yes + CDN | Export/AI as needed | After delta sync |
| 50,000 | 20–60 | HA Postgres | Yes | Separate pools | Autoscale |
| 100,000 | 40–120+ | HA + replicas | Yes | Sharded by job type | Only after soak test |

**Do not** buy 100k capacity at 500 users — autoscale + architectural headroom.

---

## 20. Observability (required before “we support 100k”)

- App: RPS, errors, p50/p95/p99, CPU, mem  
- DB: query latency, pool saturation, slow queries, locks  
- Storage: upload/download errors, bytes  
- Queue: depth, job latency, retries  
- Client: project open time, save ack, sync failures  
- Structured logs: `request_id`, `user_id`, `project_id`, `job_id` — no secrets/tokens/passwords  

---

## 21. Writer / Tool Isolation Notes

- Same infrastructure philosophy for Writer, Design, MegStudio, PhotoLab.  
- Code-split so opening Writer does not download entire Design app.  
- Library: paginate / search / lazy thumbnails / CDN — never load full library into RAM.  

---

## 22. Future Multiplayer

**Out of scope** for 100k independent users.  
Persistence should remain versioned and batch-oriented so a collaboration layer can sit later without rewriting ownership/metadata.  
**Do not implement CRDTs now.**

---

## 23. Implementation Phases (post-approval)

| Phase | Focus | Gate |
|-------|--------|------|
| **A** | This report | **Complete** |
| **B** | Sync contract + idempotency + object storage split | **Complete** |
| **C** | Stateless multi-API + LB + shared limits | **Complete** |
| **D** | Job queue + workers for heavy ops | **Complete** (`docs/JOBS.md`) |
| **E** | Optional WS connection tier | **Complete** (`docs/WS.md`) |
| **F** | Load-test ramp to 100k + cost caps | **Harness + docs landed** — capacity **not** proven |

---

## 24. Recommendation

**Architecture approved.** Phases B–F foundations are implemented.

**Phase F delivered:**

1. Load smoke harness: `npm run test:load-smoke` / `scripts/load-smoke-phase-f.js`  
2. Ramp plan + checklist: [`docs/LOAD_TEST.md`](LOAD_TEST.md)  
3. Cost/blast-radius map: [`docs/COST_CAPS.md`](COST_CAPS.md)  
4. Save p50/p95/p99 on `/ready` + `/health/saves`  
5. Soft AI request cap (`AI_RATE_MAX`)  

**Explicit:** do **not** claim 100k concurrent until G6 soak in `LOAD_TEST.md` passes.

**Next:** run staged ramps in staging when product needs capacity evidence; optional k6 later.

---

## 25. Approval

| Decision | Options |
|----------|---------|
| Architecture direction | **Approved** |
| Phase B–F foundations | **Landed** |
| 100k concurrent claim | **Not yet** — requires load gates |

---

## 26. Phase B implementation map

| Piece | Location |
|-------|----------|
| Batch table | `src/lib/db.js` → `file_save_batches` |
| Idempotency | `src/lib/saveBatches.js` |
| PUT sync contract | `src/routes/files.js` |
| Object storage | `src/lib/objectStorage.js`, wired in `src/routes/assets.js` |
| Metrics | `src/lib/saveMetrics.js`, `GET /health/saves` |
| Client revision + 409 | `js/more-api-client.js`, `js/api-bridge.js`, `js/ui.js` |
| Smoke test | `scripts/test-phase-b-sync.js` |

---

## 27. Phase C implementation map

| Piece | Location |
|-------|----------|
| Shared rate limits | `src/lib/rateLimitStore.js` |
| Community / magic / admin | `communityRateLimit.js`, `auth.js`, `adminSecurity.js` |
| Admin 2FA DB | `src/lib/adminAuth.js` + `admin_2fa_challenges` |
| LB checklist | `docs/LB.md` |
| Readiness | `GET /ready` in `server.js` |
| More objectStorage | `megstudio-templates.js`, `advertisements.js` |
| Smoke test | `scripts/test-phase-c.js` |

---

## 28. Phase D implementation map

| Piece | Location |
|-------|----------|
| Jobs table / claim | `src/lib/db.js`, `src/lib/jobs.js` |
| Handlers | `src/jobs/handlers.js` |
| Worker | `src/worker.js` (`npm run worker`) |
| HTTP | `src/routes/jobs.js`, PDF/deploy enqueue |
| Docs | `docs/JOBS.md` |
| Smoke test | `scripts/test-phase-d-jobs.js` |

---

## 29. Phase E implementation map

| Piece | Location |
|-------|----------|
| Redis bus + async join | `src/lib/wsRelay.js` |
| Dedicated WS process | `src/ws-server.js` (`npm run ws`) |
| API attach flag | `WS_ATTACH` in `server.js` |
| Health | `GET /health/ws` |
| Client URL override | `js/realtime.js`, `js/announcements.js` |
| Docs | `docs/WS.md` |
| Smoke test | `scripts/test-phase-e-ws.js` |

---

## 30. Phase F implementation map

| Piece | Location |
|-------|----------|
| Load smoke | `scripts/load-smoke-phase-f.js` (`npm run test:load-smoke`) |
| Ramp docs | `docs/LOAD_TEST.md` |
| Cost caps docs | `docs/COST_CAPS.md` |
| Percentiles | `src/lib/saveMetrics.js` |
| AI soft cap | `AI_RATE_MAX` in `src/routes/ai.js` |
| Snapshot | `src/lib/costCaps.js` on `/ready` |
| Static smoke | `scripts/test-phase-f.js` |

**Prepared from:** `server.js`, `src/lib/db.js`, `src/lib/canvas.js`, `src/lib/wsRelay.js`, `src/lib/documentSchema.js`, `src/lib/writerDocument.js`, `src/routes/files.js`, `src/routes/auth.js`, `src/routes/assets.js`, `js/state.js`, `js/ui.js`, `js/local-store.js`, `js/more-api-client.js`, `js/canvas.js`, `js/canvas-overlay.js`, `js/sync.js`.
