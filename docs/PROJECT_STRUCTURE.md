# more — Project structure

Quick map of the repo so you can see what lives where without opening every folder.

## Top level

```
more/
├── server.js              # Express API + static site host (port 3001)
├── package.json           # npm scripts, dependencies
├── vite.config.js         # Vite dev/build for editor bundle
├── .env / .env.example    # Secrets and config (never commit .env)
│
├── app.html               # Main design editor (canvas)
├── index.html             # Marketing landing
├── dashboard.html         # User dashboard
├── admin.html             # Admin console
├── …other *.html          # Marketing, auth, tools (served from repo root)
│
├── js/                    # Frontend editor runtime (~100 modules)
├── css/                   # Editor and marketing styles
├── plugins/               # Canvas plugin scripts
├── scripts/               # Node test runners + build helpers
├── src/                   # Backend (routes, lib, data, jobs)
├── docs/                  # Documentation
├── samples/               # Sample JSON projects (not auto-loaded)
├── template-previews/     # SVG thumbnails for template library
├── file-data/             # Local file storage (runtime, gitignored)
├── uploads/               # Deployed site artifacts (runtime, gitignored)
│
├── press/                 # Press / publication mini-app
├── readly/                # Readly reader mini-app
└── megstudio.html         # MegStudio editorial tool entry
```

HTML pages stay at the **repo root** on purpose — `server.js` and marketing routes expect paths like `/app.html`, `/pricing.html`.

---

## Frontend (`js/`)

Core editor loop:

| Area | Key files |
|------|-----------|
| Boot | `app.js`, `ui.js`, `state.js` |
| Canvas | `canvas.js`, `canvas-overlay.js`, `canvas-preview.js`, `canvas-features.js` |
| Pages & nav | `pages.js`, `template-nav.js` |
| Inspector | `panel.js`, `panel-layers.js`, `forms.js` |
| Code & export | `codegen.js`, `export-zip.js`, `deploy.js` |
| Sync | `sync.js`, `realtime.js` |
| Spine (shared brand/signals) | `more-spine.js` + `/spine` API (`src/lib/spine.js`) |
| Import | `html-import-rich.js`, `template-images.js` |

MegStudio, PhotoLab, and Readly have their own `megstudio-*.js`, `photolab.js` modules loaded from dedicated HTML entry points.

Vendor bundles: `js/vendor/` (e.g. martinez for booleans).

---

## Backend (`src/`)

```
src/
├── routes/          # Express routers (auth, files, deploy, billing, admin, …)
├── lib/             # Shared server logic (db, mailer, deploy, templates, …)
├── middleware/      # auth, admin security
├── jobs/            # Background jobs (trash purge)
├── data/            # Template kit source (production-template-kit.js)
└── scripts/         # DB migrations, template seeding, admin utilities
    └── legacy/      # Obsolete one-off scripts (not template seeds)
```

Entry: `server.js` mounts routes and serves `FRONTEND_DIR` (defaults to repo root).

---

## Scripts (`scripts/`)

| Script | npm command | Purpose |
|--------|-------------|---------|
| `test-geometry.js` | `test:geometry` | Boolean/geometry unit tests |
| `test-template-nav.js` | `test:template-nav` | Multi-page template nav |
| `test-ship-loop-nav.js` | `test:ship-loop` | Playwright ship-loop e2e |
| `verify-editor-scripts.js` | `test:scripts` | Editor script load order |
| `editor-scripts.js` | (used by app.html) | Script bundle manifest |
| `lib/` | — | Export validation helpers (dev) |

Full CI: `npm run test:ci`

---

## Template system

**Current (use this):**

- Source: `src/data/production-template-kit.js`
- Builder: `src/lib/siteTemplateBuilder.js`
- Seed: `npm run seed:templates` → `src/scripts/seed-production-templates.js`
- Previews: `template-previews/*.svg`

The old animated, multi-page, and SaaS showcase kits are gone. Seed from the production kit only.

---

## Runtime data (do not commit)

| Path | Purpose |
|------|---------|
| `file-data/` | Saved `.sv` documents and editions on disk |
| `uploads/sites/` | Exported/deployed site zips unpacked |
| `node_modules/` | npm dependencies |
| `.env` | Secrets |

These are listed in `.gitignore`.

---

## Mini-apps

| Folder / HTML | Product |
|---------------|---------|
| `app.html` + `js/` | Web design canvas (main editor) |
| `megstudio.html` | MegStudio — editorial / print |
| `megstudio.html` | MegStudio |
| `photolab.html` | PhotoLab |
| `press/` | Press publications |
| `readly/` | Readly reader |

---

## Common tasks

```bash
npm ci
cp .env.example .env          # set DATABASE_URL + JWT_SECRET
npm run server                # API + static site
npm run dev                   # Vite dev (optional)
npm run seed:templates        # refresh template library in DB
npm run test:ci               # run test suite
node src/scripts/migrate-announcements-columns.js   # one-off Postgres column fix
node src/scripts/promote-owner.js you@email.com
```

---

## What was cleaned up

- Removed duplicate sample JSON and stray `body.json`
- Removed one-off migration scripts (`merge-canvas-polish`, `split-panel-layers`) already applied
- Removed deprecated template kits and their seed scripts
- Moved sample project → `samples/`
- Moved export testing guide → `docs/export-testing-guide.md`
- Moved ad-hoc test helpers → `scripts/lib/`
