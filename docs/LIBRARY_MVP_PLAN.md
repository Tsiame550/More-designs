# more Library — MVP build plan

**Based on:** [`LIBRARY_IA_TODO.md`](LIBRARY_IA_TODO.md) (approved, auth-only)  
**Execution order:** [`LIBRARY_BUILD_STEPS.md`](LIBRARY_BUILD_STEPS.md) (step-by-step critical path)  
**Goal:** Ship a usable creative community loop — publish → discover → social → Use/Remix — behind login.  
**Publish sources (MVP):** Design canvas files + MegStudio documents.  
**Out of MVP:** guest browse, star ratings, paid marketplace, PhotoLab-as-source, admin CMS polish beyond basic moderation hooks.

---

## Success criteria

A signed-in user can:

1. Open **Library** (auth-gated) and browse Trending / Recent / category filters  
2. Open a **creation detail** and **creator profile**  
3. **Like / Save / Comment / Follow**  
4. From Design or MegStudio, **Add to Library** (Showcase and/or Template/Remix)  
5. **Use** or **Remix** a Template/Remix creation into a new owned file and open the editor  
6. See **My Library** (own posts: unpublish / update cover+meta)

---

## Architecture sketch

```text
app.html / megstudio.html
  → Publish sheet → POST /community/creations
       ↓
  creations (+ snapshot blob / cover)
       ↓
  community.html (home) ← requireAuth
  creation.html?id= / community.html#c/:id
  u.html?u=:username  (or /u/:username via server rewrite)
       ↓
  POST .../use | .../remix → new files row → app.html / megstudio.html
```

**Do not** extend `library_items` / `/library`. New mount: **`/community`**.

Rename nav carefully:

| Old label | New |
|-----------|-----|
| Account “Library” → `library.html` | **Components** |
| New community | **Library** → `community.html` |

---

## Phase 0 — Schema + API skeleton

### Tables (Postgres)

- `creations`
  - `id`, `author_id` → users  
  - `source_type` (`design_file` | `megstudio`)  
  - `source_id` (file id or meg doc id)  
  - `snapshot` JSONB (or `snapshot_path` to disk under `file-data/community/`)  
  - `title`, `description`, `cover_url`  
  - `category` TEXT, `tags` JSONB  
  - `is_showcase`, `is_template`, `is_remixable`, `is_asset`, `is_portfolio` BOOLs  
  - `visibility` (`public` | `unlisted`), `status` (`pending` | `published` | `rejected` | `removed`)  
  - `remixed_from_id` NULL  
  - counters: `likes_count`, `saves_count`, `comments_count`, `views_count`, `uses_count`, `remixes_count`  
  - `created_at`, `updated_at`, `published_at`
- `creation_likes` (creation_id, user_id) UNIQUE  
- `creation_saves` (creation_id, user_id) UNIQUE  
- `creation_comments` (id, creation_id, user_id, body, created_at, resolved/hidden)  
- `user_follows` (follower_id, following_id) UNIQUE — not Readly  
- `creation_uses` (id, creation_id, user_id, action `use`|`remix`|`asset_add`, created_at)

Indexes: `status+visibility+published_at`, `author_id`, `category`, GIN on tags if needed.

**MVP moderation default:** auto-`published` on create (admins can later set pending); soft-delete via `removed`.

### Routes — `src/routes/community.js` (all `requireAuth`)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/community/feed` | list (q, category, sort=trending\|recent, following=1, saved=1) |
| GET | `/community/creations/:id` | detail + author + viewer flags (liked/saved/following) |
| POST | `/community/creations` | publish |
| PATCH | `/community/creations/:id` | owner update meta / republish snapshot |
| DELETE | `/community/creations/:id` | owner unpublish → `removed` or hard hide |
| POST | `/community/creations/:id/like` | toggle like |
| POST | `/community/creations/:id/save` | toggle save |
| GET/POST | `/community/creations/:id/comments` | list / add |
| DELETE | `/community/comments/:id` | author or mod |
| POST | `/community/creations/:id/use` | Template → new Design/Meg file |
| POST | `/community/creations/:id/remix` | Remix → new file + attribution |
| GET | `/community/users/:username` | public profile + creations |
| POST | `/community/users/:username/follow` | toggle follow |
| GET | `/community/me` | my creations |

Mount in [`server.js`](../server.js) next to templates/library. Serve HTML pages with auth redirect pattern used by account pages.

**Trending sort (SQL/app):**  
`uses*5 + remixes*5 + saves*3 + likes*2 + comments*2 + views*0.01` over last 7 days (or all-time for MVP v0 if time-window is heavy — prefer 7d if easy).

### Files to add/touch

- [`src/lib/db.js`](../src/lib/db.js) — migrations  
- `src/routes/community.js` — new  
- [`server.js`](../server.js) — mount + static HTML routes  
- Reuse snapshot ideas from [`src/routes/templates.js`](../src/routes/templates.js) `POST /:id/use`

---

## Phase 1 — Auth shell + Library home UI

### Pages

- **`community.html`** — Library home (account shell via [`js/account-pages.js`](../js/account-pages.js))  
  - `AccountPages.requireAuth()` on load  
  - Search, category chips, sort (Trending / Recent)  
  - Tabs: All | Following | Saved  
  - Creation cards: cover, title, category, ★-free stats (likes/views), creator chip, Follow  
- **`community-creation.html`** (or hash route on same page) — detail  
- **`u.html`** — creator profile (`?u=` or path rewrite)

### Nav

- [`js/account-pages.js`](../js/account-pages.js): rename Library → **Components**; add **Library** → `community.html`  
- Dashboard / marketing links: Library → login with `redirect=community.html`

### Deliverable

Signed-in browse of empty/seeded feed; guests hitting URL bounce to login.

---

## Phase 2 — Social

- Like / Save toggles on card + detail  
- Comment thread on detail  
- Follow on profile + card; Following feed filters `user_follows`  
- Increment/decrement counters transactionally  
- Share: copy link `community.html#c/<id>` (still auth-gated)

---

## Phase 3 — Publish from editors

### Design ([`app.html`](../app.html) / export or File menu)

- **Add to Library** opens modal: title, description, cover (auto from canvas thumb if [`js/thumbnail.js`](../js/thumbnail.js) exists), category, tags, type checkboxes (Showcase default; Template/Remix if allowed)  
- Snapshot = current document JSON (same shape as file save)  
- Cover upload or generate PNG thumb → `/assets` or community cover path  
- `POST /community/creations` with `source_type: design_file`

### MegStudio ([`megstudio.html`](../megstudio.html))

- Same modal; snapshot = MegStudio doc envelope  
- `source_type: megstudio`  
- Category default `Magazine` when from MegStudio

### My Library panel

- List mine; Unpublish; Edit meta; “Update published” re-snapshots current source if still owned

---

## Phase 4 — Use / Remix (conversion)

| Action | Gate | Result |
|--------|------|--------|
| **Use** | `is_template` | Clone snapshot → new `files` (or meg doc) owned by viewer → open editor |
| **Remix** | `is_remixable` | Same clone + set `remixed_from_id` on optional re-publish; store attribution on new file metadata |
| **Add to Assets** | `is_asset` | Defer if cover-only; MVP can skip Asset type UI or only allow when source is image asset |

Mirror plan limits from template use (free file caps) — reuse error messaging from [`templates.html`](../templates.html).

Log `creation_uses`; bump `uses_count` / `remixes_count`.

---

## Phase 5 — Profiles + polish

- Ensure `username` unique; prompt set-username if missing before first publish  
- Profile: bio, avatar, follower/following counts, creations grid (Portfolio filter = `is_portfolio`)  
- View count: once per user/session on detail GET  
- Empty states + seed 2–3 demo creations (optional script)  
- Basic admin: list/remove via extend [`src/routes/adminContent.js`](../src/routes/adminContent.js) or minimal `/admin/community` — can be thin

---

## Explicit non-goals (MVP)

- Guest access of any kind  
- Star ratings  
- Stripe / paid downloads  
- Plugin marketplace merge  
- Replacing first-party [`templates.html`](../templates.html) (keep parallel; later can mirror official kits as Creations)  
- Full A/B discovery ML (“Recommended for you”) — static Trending/Recent only  
- Team co-publish UI (owner-only publish)

---

## Implementation order (checklist)

1. [x] DB migrations for community tables  
2. [x] `community.js` API + mount + auth on all routes  
3. [x] `community.html` home + auth gate + feed UI  
4. [x] Creation detail + comments/like/save  
5. [x] Profile via `#u/:username` + follow + Following feed  
6. [x] Nav rename Components + Library entry points  
7. [x] Publish modal Design; MegStudio publish → Readly (not Design Library)  
8. [x] Use + Remix endpoints + editor open  
9. [x] My Library manage/unpublish  
10. [x] Smoke tests: auth redirect, publish, feed, like, use (+ rate limit / admin)  
11. [x] Update [`LIBRARY_IA_TODO.md`](LIBRARY_IA_TODO.md) “Next” items as done  

**Build tracker:** [`LIBRARY_BUILD_STEPS.md`](LIBRARY_BUILD_STEPS.md) Steps 0–10 complete (`npm run test:community` — 124 passed).

---

## Test plan (manual)

- Logged out → `/community.html` → login → return  
- Publish from Design as Showcase → appears in Recent  
- Publish as Template → second account Use → new file opens  
- Remix → attribution / remixed_from set  
- Like/Save/Comment/Follow persist after refresh  
- Unpublish removes from feed, detail 404/gone for others  
- Components page still works for private snippets  

---

## Effort guide (rough)

| Phase | Scope |
|-------|--------|
| 0 Schema + API | Foundation |
| 1 Home UI | Browse |
| 2 Social | Engagement |
| 3 Publish | Supply |
| 4 Use/Remix | Conversion |
| 5 Profiles + polish | Identity |

Ship **0 → 4** as MVP; phase 5 can trail by days if username already set for testers.
