# MegStudio to-do list

Prioritized work for the editorial / print wedge (*Design it. Ship it. Own it.*) — not Figma parity.

> **Note:** `docs/CANVAS_TODO.md` is the *web design* canvas. This file is MegStudio only.

## Done
- [x] Progressive chrome (`html.meg-clean`): Guides flyout, align until selection, slim workflow
- [x] Props disclosure: Page first; Issue / Document / advanced collapsed
- [x] Mode-filter + thin menubar (magazine / newspaper / newsletter)
- [x] Publish-first Export — Publish CTA; formats under Advanced ▾
- [x] Customer-owned edition deploy (Netlify / Vercel / FTP) + site ZIP
- [x] Replace `window.prompt` power tools with in-panel inspectors
- [x] Spread + master discovery polish (subbar Spread, masters strip, facing cues)
- [x] Spine colors / fonts in props chrome (brand + often-used pickers)
- [x] Lock meg-clean with UI tests + this TODO doc

## meg-clean chrome contract (do not regress)

Locked by `npm run test:megstudio-chrome` (`scripts/test-megstudio-chrome.js`):

1. Root `<html class="meg-clean">`
2. **Publish** is the primary ship CTA; export formats live under the ▾ caret
3. Workflow bar PRIMARY_ACTIONS = Insert · Styles · Issue · Publish (only Publish is `primary`)
4. `#subbar-align` starts `hidden` (show only with selection)
5. **Spread** is a first-class subbar control — not buried in Guides
6. Pages panel exposes `#masters-strip`
7. Mode filtering hides Newspaper / Print where the mode says so
8. Menus portal / overflow stay visible (`overflow: visible`, high z-index)

## How an issue ships now
1. Open / create issue → calm menubar + thin subbar
2. Mode = Magazine | Newspaper | Newsletter
3. Place story + art; apply master / spread as needed
4. Brand & type in props (kit + Spine often-used)
5. **Publish** → desk (Readly / customer deploy) or Advanced ▾ for HTML/PDF/ZIP

## Architecture (editorial truth)
- Document model lives in `js/megstudio-data.js`; canvas craft in `megstudio-editor.js`
- Modes / PRIMARY_ACTIONS: `js/megstudio-workspace.js`
- Menubar groups: `js/megstudio-menubar.js` (filter by mode categories)
- Cross-tool brand memory: `js/more-spine.js` + `js/megstudio-brand.js`
- Ship path: publish desk + `deploy.js` + `/files/:id/export/site-zip`

## Cover quality (next — fashion / editorial covers)

Reference: full-bleed photo masthead (Essence), flat-color masthead behind a cutout (AURA, Uncle Waffles). Both end with a barcode. `generateCover` builds those two stacks as editable blocks.

Already enough — do not rebuild: z-order, opacity, rotation, blend, bleed and crop marks, PDF/X, custom font upload, tracking, small caps, vertical text, page fill, `object-fit: cover`.

### P0 — without these the covers are impossible
1. [x] **Subject cutout, alpha kept.** `keyImageData` in `js/image-ops.js` walks in from the edges, feathers the fringe, and pulls the backdrop color out of it. Interior pixels that match the backdrop stay. `compressImage`, `autoEnhance`, and crop in `js/megstudio-images.js` write PNG once any pixel is transparent. A busy photograph is tightened so it is not eaten. Fine hair on a messy background is still the P2 edge refine — this matte is for a flat studio sweep.
2. [x] **Cover stack, one action, still editable blocks.** Cover generator → Photo cover, or Type behind subject. `classic` maps to photo, `bold` maps to the cutout. Blocks stay editable: ground or portrait, masthead, date, cover line, deck, credit.
3. [x] **Two display faces, plus a halo.** Bebas Neue and Bodoni Moda load in the editor and in exported HTML. Masthead size fits the trim. Stroke and halo are on the type block (More typography) and in client + server HTML export.

### P1 — cover furniture
4. [x] **Barcode block.** EAN-13 / UPC-A in `js/ean13.js`, white quiet zone, lower corner, inset past the bleed. Cover generator places it. The code is editable on the block. Client and server HTML export the SVG.
5. [x] **Cover line styles.** Cover rail (tracked small caps), cover quote, cover date, cover price, cover deck. Rails sit left and right on the cutout. Price uses the issue price. Apply them from the text-style list.
6. [x] **Scrim behind type on a photo.** Darken or lighten only the text block (Scrim in More typography). Photo headline and deck start on Darken. It is not a full-page gradient.

### P2 — finish the matte and the proof
7. [x] **Edge refine.** Refine edge brushes the matte: Restore brings fur, braids, and nails back, Erase cuts leftover backdrop. It paints alpha only. It does not re-run the corner key.
8. [x] **Cover proof.** Print preflight flags a masthead that stops inside the margin, a barcode in the bleed, and white type whose contrast fails on the pixels behind it. A dark scrim holds the line. A generated cover passes.

### Do not build for this
- A generator that paints the whole cover and leaves nothing editable.
- Sticker / social libraries.
- Another inside-page feature before a cover from this list exports to PDF/X with the alpha intact.

## Later (craft → power)
1. Dirty canvas + cheaper history (~500 elements) — stop full-stage rebuilds
2. True spread craft: gutter-crossing, facing-page edit feel
3. Sidebar collapsed by default — rail-only until Pages / Tools opened
4. Newsletter mode end-to-end (digital-first ship, minimal print)
5. TOC / continuation / jump-line workflow in chrome (not buried menus)
6. Visual brand kit + library browsers (kill remaining number prompts)
7. Perf: virtualize thumbs; chrome a11y live regions for save / publish

## Do not chase
- Canva (memes, stickers, social-only)
- Deep Webflow CMS clone before export + deploy stay undeniable
- Features that only improve mockups without a ship path

## Success check
Open an issue → calm chrome → place story + art → toggle Spread / apply a master → pick a Spine/brand color in props → **Publish** (or deploy to their host) → live reader / print package without hunting menus or prompts.

## Tests
```bash
npm run test:megstudio          # model / export / brand / menubar
npm run test:megstudio-chrome   # meg-clean HTML/CSS/workspace lock
npm run test:spine              # shared Spine store
```
