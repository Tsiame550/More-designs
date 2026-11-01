# more Library — IA todo list (approved)

**Status:** Architecture approved + **MVP build complete** (Steps 0–10)  
**Approved:** 2026-09-09  
**Amendment:** Library is **auth-only**. Guests must sign in to browse, view, and interact.  
**Shipped:** see [`LIBRARY_BUILD_STEPS.md`](LIBRARY_BUILD_STEPS.md) · smoke `npm run test:community`

---

## Product definition

- [x] Library = public **creative community** (creations, not status posts)
- [x] Private [`library.html`](../library.html) stays **My components** — do not overload
- [x] Tagline fit: create → publish → discover → use/remix in more (*Design it. Ship it. Own it.*)

---

## Access / roles

- [x] **Guests:** no Library access — sign-in (or signup) required to enter
- [x] Marketing may tease Library; deep links redirect to `login.html?redirect=…`
- [x] **Free account:** browse, like, save, comment, follow, Use / Remix / Add asset, publish (plan limits apply)
- [x] **Paid / Team:** same + higher limits / team publish later
- [x] **Admin / mod:** feature, reject, remove creations; moderate comments

| Actor | Enter Library | Social | Use / Remix / Publish |
|-------|---------------|--------|------------------------|
| Guest | No → login | No | No |
| Free+ | Yes | Yes | Yes |
| Admin | Yes | Yes | Yes + moderate |

---

## Entities

- [x] **Creation** — published post (preview, metadata, snapshot, rules)
- [x] **Creator** — real profile `/u/:username` from `users` fields
- [x] **Source** — private Design file / MegStudio doc / asset / brand kit
- [x] **Publication type** — Showcase | Template | Remix | Asset | Portfolio
- [x] **Category** (one) + **style tags** (many)

---

## Publish types (rules)

- [x] **Showcase** — view + social only
- [x] **Template** — **Use** → new owned file from snapshot
- [x] **Remix** — **Remix** → fork + `remixed_from` attribution
- [x] **Asset** — **Add to My Assets**
- [x] **Portfolio** — showcase weighted on creator profile
- [x] Owner (or team admin) only may publish
- [x] Publish pins an **immutable snapshot**; “Update published” is explicit
- [x] Visibility: Public | Unlisted (still requires auth to open Library; unlisted = not listed in discovery)
- [x] Moderation status: `pending` | `published` | `rejected` | `removed`

---

## Categories & tags

- [x] Primary: Magazine, Poster, Presentation, Logo, Social, Photo, Illustration, UI, Website, Template, Brand, Other
- [x] Style tags: Minimal, Luxury, Editorial, Dark, Typography, Corporate, Streetwear, Retro, Futuristic, African, …
- [x] Search: title, description, category, tags, creator username

---

## Discovery IA (pages — shipped)

- [x] Library home — search, category chips, Trending, Recent, Creators to follow; Following / Saved tabs
- [x] Creation detail — preview, type CTAs, comments, creator chip
- [x] Creator profile — `/u/:username` creations grid
- [x] My Library — my published / pending / unpublish
- [x] Publish sheet — from Design; MegStudio Publish → Readly
- [x] Nav naming: **Library** (community) vs **Components** (private store) vs **Templates** (first-party kits)

---

## Social primitives

- [x] Like, Save, Comment, Follow (user→user), Share link
- [x] **Ratings deferred** (no vanity stars in v1); multi-axis only if needed later
- [x] Trending formula (v1): uses/remixes weighted highest, then saves/likes/comments, light views; rolling window

---

## Funnel (auth-first)

```text
Marketing / share link
  → Sign in / Sign up (required)
  → Library discover
  → Like / Save / Comment / Follow
  → Use / Remix / Open in more
  → Create
  → Publish to Library
  → Loop
```

- [x] Every share link to a creation requires session; else login with `redirect` back to creation
- [x] CTA copy: “Sign in to more” / “Create a free account” then land on intended creation or Use flow
- [x] Proof line on creations: “Made in more”

---

## Schema outline (implemented)

- [x] `creations` — author, source, snapshot_path, title, cover, category, tags, type flags, visibility, status, counts
- [x] `creation_likes` / `creation_saves` / `creation_comments`
- [x] `user_follows` (follower_id, following_id) — distinct from Readly publication follows
- [x] `creation_uses` — audit use | remix | asset_add
- [x] `creation_views` — one view per user per day
- [x] Do **not** reuse `library_items` for community posts
- [x] API mount: `GET/POST /community/*` (auth-only) — see `src/routes/community.js`
- [x] Constants: `src/lib/communityConstants.js` · storage: `src/lib/communityStorage.js`
- [x] Smoke: `node scripts/test-community.js`
- [x] Reuse template **Use** pattern for Template/Remix materialization (API + UI)

## Explicit non-goals (this phase)

- [x] Guest browse: **rejected** — auth-only
- [x] No star ratings v1
- [x] No paid marketplace checkout
- [x] No replacing private Components library

---

## Next after this checklist

- [x] Separate **MVP build plan**: see [`LIBRARY_MVP_PLAN.md`](LIBRARY_MVP_PLAN.md)
- [x] IA backend (schema + `/community` API)
- [x] Implement UI phases from [`LIBRARY_BUILD_STEPS.md`](LIBRARY_BUILD_STEPS.md) Steps 0–10
- [x] Follow + Following feed included in MVP UI phase
- [x] Migrate nav label: current Library → Components where needed
- [x] Guest browse: **rejected** — auth-only (see Access / roles)
- [x] Hardening: rate limits, admin soft-remove, feed payload bounds

**Library creative-community IA is complete for MVP.**
