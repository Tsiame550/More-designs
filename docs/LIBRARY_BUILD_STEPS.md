# Library ? full build steps (strong · fast · efficient)

**Principle:** Ship the **closed loop** first (publish ? see it ? Use), then add social gravity, then polish. Every step must leave something demoable. No big-bang UI.

**Constraints (locked):** auth-only · Design + MegStudio publish · `/community` API · Components ? Library · no ratings · no guest browse.

---

## Operating rules (keep the build fast)

1. **Vertical slices, not layers** ? each step ends in a clickable path, not "API done / UI later."
2. **One source of truth** ? `creations` table + `/community/*`; never touch `library_items` for community.
3. **Copy proven patterns** ? auth like account pages; Use like `POST /templates/:id/use`; thumbs like existing thumbnail helpers.
4. **Auto-publish** ? skip moderation queue until after loop works.
5. **One page shell first** ? `community.html` with hash routes (`#/`, `#/c/:id`, `#/u/:user`, `#/me`) before splitting files.
6. **Counters denormalized** ? update counts in the same transaction as like/save; no live COUNT(*) on feed.
7. **Snapshot to disk** for large JSON; DB holds metadata + `snapshot_path` (faster queries).
8. **Stop rules** ? if a step blocks >1 day, cut scope (e.g. MegStudio publish ? Design-only until Design Use works).

```text
Loop v0 (must work before social):
  Sign in ? Publish from Design ? Appear in feed ? Open detail ? Use ? Editor opens
```

---

## STEP 0 ? Prep (½ day)

**Status: DONE**

- [x] Rename account nav: `library.html` label ? **Components**
- [x] **Library** ? `community.html` (auth-gated feed)
- [x] `requireAuth` preserves hash for deep links
- [x] Marketing page entry for community.html

---

## STEP 3 ? Feed UI (1 day)

**Status: DONE (browse + detail + profile + social actions)**

- [x] `community.html` + CSS
- [x] Auth gate via `AccountPages.requireAuth()`
- [x] Card grid, search, category chips, Recent/Trending
- [x] Tabs: All | Following | Saved | My Library
- [x] Detail `#c/:id` ? like/save/comment/follow/use/remix
- [x] Profile `#u/:username`

**Still next:** none ? Steps 0?10 complete.

---

## STEP 1 ? Schema (½?1 day)

**Status: DONE (IA backend)**

- [x] Migrate in [`src/lib/db.js`](../src/lib/db.js):
  - `creations` (meta + flags + counters + `snapshot_path` + `cover_url`)
  - `creation_likes`, `creation_saves`, `creation_comments`
  - `user_follows`, `creation_uses`, `creation_views`
- [x] Indexes: `(status, visibility, published_at DESC)`, `author_id`, `category`
- [x] Disk dir: `file-data/community/snapshots/` + `covers/`

---

## STEP 2 ? Community API core (1 day)

**Status: DONE (IA backend ? full social + use/remix API, no UI)**

File: `src/routes/community.js` ? mount `/community` ? **all routes `requireAuth`**.

| Endpoint | Notes |
|----------|--------|
| `GET /community/meta` | IA constants |
| `POST /community/creations` | publish |
| `GET /community/feed` | recent/trending, category, q, following, saved |
| `GET /community/creations/:id` | detail + viewer flags |
| `PATCH /community/creations/:id` | owner meta / update_snapshot |
| `DELETE /community/creations/:id` | soft ? `removed` |
| `GET /community/me` | my posts |
| `POST .../like` `.../save` | toggles |
| `GET/POST .../comments` · `DELETE /community/comments/:id` | |
| `POST .../use` `.../remix` `.../asset` | materialize file |
| `GET /community/users/:username` · `POST .../follow` | profiles |

- [x] Smoke: `npm run test:community`

---

## STEP 3 ? Feed UI

**Status: DONE** ? see above under Step 0/3.

---

## STEP 4 ? Publish from Design (1?1.5 days) ? critical path

**Status: DONE (Design Add to Library)**

- [x] File menu / Share area: **Add to Library** (also top-bar Library)
- [x] Modal: title, description, category, tags, types (Showcase default; Template + Remixable checkboxes)
- [x] Capture document JSON (same payload as cloud save)
- [x] Cover: canvas thumbnail PNG if available; else solid placeholder
- [x] `POST /community/creations` ? toast ? "View in Library"
- [x] Block publish if no `username` ? prompt set username (`PATCH /auth/me`)

**Done when:** Real Design file appears in Library feed with preview.

**Stop rule:** Do not start MegStudio publish until this works end-to-end.

**Still next:** none ? Steps 0?10 complete.

---

## STEP 5 ? Use / Remix (1 day) ? conversion

**Status: DONE**

**Why:** This is the business loop (community ? editor).

- [x] `POST /community/creations/:id/use` ? requires `is_template`
- [x] `POST /community/creations/:id/remix` ? requires `is_remixable`; attribution on new file `community.remixed_from_*`; re-publish carries `remixed_from_id`
- [x] Create `files` row from snapshot; respect free-plan file limits
- [x] Redirect `app.html#file=<id>` (MegStudio ? `megstudio.html` by `source_type`)
- [x] Detail CTAs: Use / Remix (hide if flags false)
- [x] Bump counters + `creation_uses` row
- [x] Client: `API.community.use` / `remix`
- [x] Smoke: `npm run test:community` (live publish ? use ? remix E2E)

**Done when:** Account B Uses Account A's template and lands in editor with content. ?

**Still next:** none ? Steps 0?10 complete.

---

## STEP 6 ? Social (1?1.5 days)

**Status: DONE**

**Why:** Retention ? only after loop works.

- [x] Like / Save toggles (feed cards + detail)
- [x] Comments list + post on detail
- [x] Follow on profile + detail; `GET /community/feed?following=1`
- [x] Saved tab `?saved=1`
- [x] Share: copy auth-required link
- [x] Smoke: like/save/comment/follow + Following/Saved feeds in `npm run test:community`

**Done when:** Two users can follow/like/comment; Following tab shows posts. ?

---

## STEP 7 ? Profiles + My Library (1 day)

**Status: DONE**

- [x] `#u/:username` ? avatar, bio, counts, creations grid; hide Follow on self; Edit profile link
- [x] `#me` + My Library tab ? unpublish, edit meta modal, "Update published" (re-snapshot from source)
- [x] Unique username UX on Profile (`field-username` + taken error) and publish gate
- [x] View count on detail (once per user/day)

**Done when:** Creator identity is real; authors can unpublish. ?

**Still next:** none ? Steps 0?10 complete.

---

## STEP 8 ? MegStudio publish (½?1 day)

**Status: DONE ? directed to Readly (not Design Library)**

**Rule:** MegStudio **Publish** ships editions to **Readly**. Do not mirror Design's "Add to Library" as the MegStudio publish path.

- [x] Publish chrome / desk / tools labeled **Publish to Readly**
- [x] Primary CTA ? `MegstudioPublishDesk.publishToReadly` ? `POST /files/:id/editions/publish`
- [x] On success: open Readly reader/hub URL (`hosted_url` / `reader_url` / `hub_url`)
- [x] Legacy publish modal / "Publish web edition" tool redirects to the Readly desk
- [x] Optional customer deploy (Netlify/Vercel/FTP) remains secondary on the desk
- [x] Library Use/Remix for `source_type: megstudio` still opens `megstudio.html#file=?` when a meg creation exists

**Done when:** Publish in MegStudio lands on Readly. ?

---

## STEP 9 ? Discovery strength (½ day)

**Status: DONE**

- [x] `sort=trending` with locked formula over **7-day** engagement window
- [x] Creators to follow strip (`GET /community/creators`)
- [x] Portfolio filter on profile (`?portfolio=1` + UI toggle)

**Done when:** Trending ? Recent on a seeded dataset. ?

**Still next:** none ? Steps 0?10 complete.

---

## STEP 10 ? Hardening (½?1 day)
**Status: DONE**

- [x] Rate-limit publish / comment ? `src/lib/communityRateLimit.js`, per-user buckets on
      publish (12/h), comment (30/10m), reaction (240/h), follow (120/h), materialize (40/h).
      Overridable via `COMMUNITY_RATE_<ACTION>_MAX` / `_WINDOW_MS`. Returns `429` with
      `code: RATE_LIMITED` + `retry_after_seconds`; both API clients already surface the message.
- [x] Admin soft-remove ? `GET /admin/content/creations`, `PATCH /admin/content/creations/:id`
      (status / visibility), `PATCH /admin/content/creations/comments/:id` (hide, adjusts
      `comments_count`). Surfaced as the **Library** tab in `admin.html` ? Content.
      Owner-side `DELETE /community/creations/:id` still handles self-unpublish.
- [x] Smoke script: `scripts/test-community.js` ? 124 assertions across 7 sections
      (`npm run test:community`, also in `npm run test:ci`).
- [x] Update IA docs checkboxes
- [x] Performance: list queries select an explicit `CREATION_FIELDS` set (never `snapshot_path`);
      `/me` bounded to 200; feed viewer flags batched into 3 queries instead of 3 per row;
      snapshots read only when materializing a Use/Remix.

**Done when:** Automated smoke green; feed payload stays small. ?

---

## Parallelization map

```text
Critical path (serial):
  0 Prep ? 1 Schema ? 2 API ? 3 Feed UI ? 4 Design publish ? 5 Use/Remix

Can overlap after Step 2:
  · Constants/CSS card design while API finishes
  · Username prompt UI while publish modal builds

Only after Step 5:
  · Social (6), Profiles (7), MegStudio (8), Trending (9), Harden (10)
```

---

## Definition of "strong MVP" (ship gate)

Must all be true:

1. Auth-only Library entry  
2. Publish from Design with cover + category  
3. Feed + detail  
4. Template Use into editor  
5. Like + Comment + Follow (minimum social)  
6. My Library unpublish  
7. Components still intact  
8. Smoke script passes  

Nice-to-have in same release: MegStudio publish, Trending, Saved tab.

---

## Anti-patterns (efficiency killers)

- Building Behance-perfect masonry before Use works  
- Guest mode "just for SEO" (rejected by IA)  
- Merging with first-party `templates.html` mid-MVP  
- Storing full snapshot JSON in feed list queries  
- Ratings, tips, badges, DMs  
- Rewriting account shell / new design system  

---

## Suggested calendar (focused)

| Day | Step |
|-----|------|
| 1 | 0 + 1 + start 2 |
| 2 | Finish 2 + 3 |
| 3 | 4 Design publish |
| 4 | 5 Use/Remix + demo loop |
| 5 | 6 Social |
| 6 | 7 Profiles + My Library |
| 7 | 8 MegStudio + 9 Trending + 10 Harden |

Adjust length; **do not reorder** past Step 5.

---

## Next action

**Library MVP ship gate: PASS.**

| Gate | Status |
|------|--------|
| 1. Auth-only Library entry | Pass (`guest_browse: false`, `AP.requireAuth`) |
| 2. Publish from Design with cover + category | Pass |
| 3. Feed + detail | Pass (live HTML preview for passthrough) |
| 4. Template Use into editor | Pass ? fixed Sync `#room=` wiping `#file=` before ApiBridge load |
| 5. Like + Comment + Follow | Pass |
| 6. My Library unpublish | Pass |
| 7. Components still intact | Pass (`library.html` private store + Library link) |
| 8. Smoke script | Pass ? `npm run test:community` (**126** assertions) |

Also: `test:megstudio-chrome` script restored in `package.json`; PRIMARY_ACTIONS label lock updated to **Publish to Readly**.

Visual MVP (light paper + one blue accent): feed, detail, Use?editor verified in browser.
