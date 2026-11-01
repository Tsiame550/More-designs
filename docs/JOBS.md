# Background jobs (Phase D)

Postgres-backed queue — **no Redis**. Same codebase; separate worker process.

## Run

```bash
# Terminal 1 — API
npm run server

# Terminal 2 — worker
npm run worker
```

Local single-process (API runs jobs inline, no worker):

```bash
JOBS_INLINE=1 npm run server
```

## Job types

| Type | Trigger | Result |
|------|---------|--------|
| `megstudio.pdf` | `GET /files/:id/export/pdf` (default async) | Artifact via `GET /jobs/:id/download` |
| `deploy.provider` | `POST /deploy/{netlify\|vercel\|ftp\|github\|cloudflare}` | `result.url` |
| `deploy.more` | `POST /deploy/more` | `result.url` |

Sync PDF still available: `GET /files/:id/export/pdf?sync=1` (blocks API — avoid in production).

Share-token PDF (`/shared/:token/pdf`) stays sync for now.

## HTTP

- Enqueue responses: `202 { job_id, status, poll }`
- Status: `GET /jobs/:id`
- PDF download: `GET /jobs/:id/download`
- Queue depth: included in `GET /ready` → `jobs`

## Env

```
JOBS_INLINE=0          # 1 = run on API after enqueue (dev)
JOBS_POLL_MS=1500
JOBS_CONCURRENCY=1     # keep low for Playwright
JOBS_WORKER_ID=        # optional stable id
```

## Not queued yet

AI `/ai/messages`, Writer OCR, EPUB/site-zip, billing webhooks, canvas sync.
