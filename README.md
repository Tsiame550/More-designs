# More

Design-to-code editor with cloud sync, teams, comments, and backend-mediated deploy.

**Repo map:** see [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md) for where everything lives.

## Stack

- **Frontend** — static HTML/JS (`app.html`, `dashboard.html`, `settings.html`)
- **Backend** — Node.js + Express (`server.js`)
- **Database** — PostgreSQL (`DATABASE_URL`)
- **Realtime** — WebSocket relay at `/ws`

## Quick start

### 1. Install

```bash
npm ci
cp .env.example .env
```

Edit `.env`:

- `DATABASE_URL` — Postgres connection string (required)
- `JWT_SECRET` — at least 32 random characters (required)

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 2. Run

```bash
npm run server
```

Open:

- Landing: http://localhost:3001/
- Editor: http://localhost:3001/app.html
- Dashboard: http://localhost:3001/dashboard.html
- Settings / Deploy: http://localhost:3001/settings.html

For Vite dev (optional):

```bash
npm run dev
```

## Tests

Writer is a book workspace with chapter navigation, reordering and deletion,
front/back matter, cover artwork, six book starters, author metadata and word
targets. Existing Writer files remain editable. Book content and settings use
the existing document save and undo flow. PDF and DOCX remain available; EPUB
and print wraparound covers are not included. Page presets change manuscript
geometry and do not certify a file against a printer's submission requirements.

Book checks: `node scripts/test-writer-book.js` and
`CHROMIUM_PATH=/usr/bin/chromium node scripts/test-writer-book-browser.js`
(omit `CHROMIUM_PATH` to use installed Playwright Chromium).

Webworks AI keeps a bounded conversation for each user and design file in the
current browser tab, including across reloads. Chat and design requests share
that context so follow-ups retain earlier specifications. **Clear chat** or a
fresh design brief starts a new conversation. This memory does not sync across
devices. Run its regression checks with `node scripts/test-ai-memory.js`.

AI text requests allow 15 seconds per provider and 45 seconds across providers.
Overloaded or timed-out providers are skipped for 60 seconds before retrying.
These limits can be adjusted on the server with `AI_PROVIDER_TIMEOUT_MS`,
`AI_REQUEST_TIMEOUT_MS`, and `AI_PROVIDER_COOLDOWN_MS`. The browser stops waiting
for an individual text request after 50 seconds. A design may use several text
requests. Run timeout/fallback checks with `node scripts/test-ai-timeouts.js`.

“Different design” remembers recent compositions per conversation and changes
the page structure and section order before changing copy or photos. Safe mode
uses a smaller layout vocabulary. Run repeated-generation regression checks
with `node scripts/test-design-diversity.js`.

```bash
# Geometry / boolean unit tests (no server)
npm run test:geometry

# Browser E2E (starts server unless more_E2E_URL is set)
npm run test:e2e
```

E2E requires Playwright Chromium:

```bash
npx playwright install chromium
```

CI runs `npm run test:ci` (geometry + E2E with a Postgres service).

## API highlights

| Endpoint | Description |
|----------|-------------|
| `POST /notify-interest` | Pro/Team billing waitlist (`pricing.html`) |
| `POST /product-waitlist` | Dashboard product waitlist |
| `GET /billing/plan` | Current user plan (auth) |
| `POST /deploy/credentials` | Save encrypted deploy tokens (auth) |
| `POST /deploy/netlify` | Upload ZIP → Netlify (auth, multipart) |
| `POST /deploy/ftp` | Upload ZIP → FTP (auth, optional `basic-ftp`) |
| `GET /admin/analytics` | Dashboard metrics (`?from=&to=` ISO dates) |
| `POST /analytics/track` | Client events (template_open, plugin_install) |

Deploy tokens are encrypted at rest using a key derived from `JWT_SECRET`.

## Deploy workflow

1. Open **Settings → Deploy** (`settings.html?panel=deploy-overview`)
2. Enter provider token (Netlify works end-to-end today)
3. Click **Deploy** — uploads a ZIP built from the editor canvas, or pick a ZIP file on the settings page
4. Vercel / GitHub / Cloudflare credentials are saved; automated API deploy is stubbed (501) for now

## Environment

See `.env.example` for all variables. Key ones:

| Variable | Required | Notes |
|----------|----------|-------|
| `DATABASE_URL` | Yes | PostgreSQL |
| `JWT_SECRET` | Yes | Min 32 chars |
| `PORT` | No | Default `3001` |
| `SMTP_*` | No | Magic links print to console if unset |
| `CORS_ORIGINS` | No | Comma-separated origins |

## License

ISC
