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

Writer now has a local-first **Book project** workspace with independent manuscript
items and seven focused areas: Manuscript, Plan, Story Bible, Research, Progress,
Revision, and Compile. Open `writer.html#project=new` to create a local project
without signing in. From an existing Writer file, **Book project** makes an
independent local copy; the original cloud file stays intact.

Projects journal scenes in IndexedDB, keep local snapshots, reject conflicting
scene writes, and support full project ZIP backup/restore with attachments.
They are local to the browser profile and are **not cloud-synced**. Download
backups before clearing browser storage or moving devices. Offline reload needs
one successful online visit to install the static book-shell cache.

**Protection** in the book sidebar provides interrupted-draft preview/recovery,
a deleted-branch restore list, and persistent structural undo/redo for the last
30 operations. Split/merge undo stops if affected documents have newer writing;
text undo remains independent. Recovery always creates a new scene. The draft
journal is committed before the main scene save and cleared in that save's
transaction. A crash before a journal transaction commits can still lose the
latest edit; this is not an unconditional no-data-loss guarantee.

For automatic external backups, open **Protection → Choose backup folder** in
desktop Chrome/Edge on HTTPS or localhost. Grant access to a folder on your
computer or mounted drive. Changed projects are backed up while the book is open
(default: every five minutes, last ten ZIPs retained). Reconnect access if the
browser revokes permission. A new ZIP is closed before older app-created backups
are rotated; unrelated files are never removed. Finished files remain after
clearing browser storage. Other browsers retain manual ZIP download/restore.
Restore a backup with **Compile → Restore a project archive**. Archives include
deleted items and pending drafts; restored copies get fresh IDs and a fresh
structural undo history. Folder handles/permissions are device-specific and are
never included in the archive. If a main save fails, ZIP backups also include the
current in-memory scene as a recovery draft, provided the project can still be read.

**Writing tools** adds optional live punctuation, paragraph focus/typewriter
controls, and a portable book dictionary. **Revision** runs local English spelling
and mechanical grammar/style reports with reviewable, snapshotted corrections.
**Plan** includes saved filters, a story timeline and reference consistency checks;
**Story Bible** supports images and structured relationships with reverse links.
See [BOOK_AUTHOR_TOOLS.md](docs/BOOK_AUTHOR_TOOLS.md) for workflows and limitations.
These are local heuristics, not a full multilingual grammar or plot-fact service.

**Projects → Import a book** accepts DOCX, Markdown, TXT, RTF and zipped Scrivener
projects with an outline preview and chapter-detection options. Import creates a
new book, retains the source upload and conversion report, and writes the whole
project atomically. See [BOOK_IMPORTS.md](docs/BOOK_IMPORTS.md) for preparation,
format support and conversion limits.

Compile includes book trim/margin/typography controls and a **Check book** preflight.
PDF and EPUB embed the licensed Liberation Serif family. PDF/DOCX separate opening
Roman numerals from the main text; submission uses continuous Arabic numbering.
See [BOOK_PUBLISHING.md](docs/BOOK_PUBLISHING.md) for usage, independent EPUBCheck
validation and remaining print/format limitations.

Compile supports included nodes, scene separators, submission/paperback presets,
DOCX, PDF, EPUB 2/3, plain text, Markdown and RTF. EPUB currently requires embedded
images. The original book workspace also retains chapter navigation, reordering and deletion,
front/back matter, cover artwork, six book starters, author metadata and word
targets. Existing Writer files remain editable. Book content and settings use
the existing document save and undo flow. Print wraparound covers are not included. Page presets change manuscript
geometry and do not certify a file against a printer's submission requirements.

The complete user specification and an honest feature-by-feature audit are in
[BOOK_EDITOR_SPECIFICATION.md](docs/BOOK_EDITOR_SPECIFICATION.md) and
[BOOK_EDITOR_STATUS.md](docs/BOOK_EDITOR_STATUS.md). This implementation is not
the complete launch specification; the audit records remaining integration and
validation work, including localization, advanced typography, accessibility,
collaboration, encryption and advanced production workflows.

Book checks: `node scripts/test-writer-book.js` and
`CHROMIUM_PATH=/usr/bin/chromium node scripts/test-writer-book-browser.js`
(omit `CHROMIUM_PATH` to use installed Playwright Chromium).
Run the complete book regression target with `CHROMIUM_PATH=/usr/bin/chromium npm run test:books`.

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
