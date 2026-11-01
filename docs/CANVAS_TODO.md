# Canvas to-do list

Prioritized work for the web design canvas after the template fidelity fix.

## Done
- [x] Restore clean HTML passthrough on canvas (templates look like Preview again)
- [x] In-place edit: double-click text, click images to replace (keeps HTML fidelity)
- [x] Disable import autoLayout reflow that scattered converted layers
- [x] `Canvas.convertPassthroughToLayers()` for when freeform tools are needed
- [x] Selection clarity + Web inspector fields
- [x] Inline text / image / link / form editing in passthrough
- [x] Import fidelity stamps (`data-sv-edit`, image slots)
- [x] **Section insert** — Hero, Features, Pricing, CTA into live HTML
- [x] **Pages rail** as primary site UI (State-backed, opens on multi-page import)
- [x] **Web-first inspector** — Properties → Web; Code under Advanced/More in passthrough
- [x] **Preview vs Canvas badge** — `Canvas · HTML` / `Canvas · layers`
- [x] **Dirty-state banner** when Preview switches to layers
- [x] **Multi-page nav truth** — live `rawPageHtml` preferred over stale bundle for Open-in-tab

## How templates work now
1. Open template → canvas shows live HTML · badge **Canvas · HTML**
2. Click to select · Web inspector · Add section · responsive overrides
3. Multi-page templates open the **Pages** rail
4. Preview / Export / Open in browser / Deploy always use the same live HTML
5. **Duplicate as freeform** creates a *new* layers-only page — the HTML page stays the site

## Architecture (single truth)
- If `rawPageHtml` exists on a page, that HTML **is** the site (canvas, preview, export).
- `rawPageHtmlDirty` is legacy and must not hide live HTML (`SiteTruth.healDirtyFlags`).
- Freeform drawing tools are **disabled** on live-HTML pages (toolbar + shortcuts); use Web inspector or Duplicate as freeform.

## Later (ship loop)
1. Undo across HTML edits (passthrough typing / inspector commits)
2. Blank HTML site page (not freeform) from Pages rail
3. Section insert that matches template design system

## Done (ship loop)
- [x] **Multi-page export zip** — live HTML site when templates have `rawPageHtml`
- [x] **Deploy full site** — full multi-page live HTML
- [x] **Simple responsive overrides** — Tablet/Mobile `@media` on live HTML
- [x] **Photo slots after conversion** — slots on freeform copies + HTML replace
- [x] **Undo across import** — one history entry for template import
- [x] **Single HTML canvas truth** — no in-place convert; Duplicate as freeform only
- [x] **Freeform hit-targets** — paint overlay must stay `pointer-events: none` after leaving HTML passthrough (select/drag/resize/dbl-click)

## Do not chase
- Perfect DOM reconstruction of every CSS grid
- Showing absolute-layout conversion as editing the site

## Success check
Open a multi-page template → Pages rail opens → page looks like Preview → add a Features section → edit a CTA destination → Open in tab still shows your edits → Edit as layers → fidelity banner appears.
