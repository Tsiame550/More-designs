# Studio

Studio is the general marketing design workspace at `studio.html`. It replaces the retired editorial product in the dashboard, navigation, file routing, templates, quotas, community reuse, and PhotoLab integration.

## Interface conventions

Keep the workspace light. Use the existing More logo at `/img/more-logo.svg`; do not substitute a lettermark or introduce a new product logo. Interface text stays compact (generally 9–12 px), while artwork retains its chosen typography. The header exposes Dashboard/Home and a profile menu.

The left rail opens Templates, Text, Elements, Uploads, Brand, Resize, Layers, or History. Templates and page thumbnails render the real editable designs. The selection toolbar and right inspector appear only for an active layer, and expose controls for its type; advanced position and layer fields remain collapsed until requested. Brand settings persist with the design and can be saved as account brand kits. Canvas background and dimensions live in Resize. Download offers PNG/JPG/PDF directly, with HTML under More formats.

## Workflow

1. Create a social post, portrait post, story, flyer, A4 menu/price list, poster, banner, or custom-sized design.
2. Start blank or choose an admin-published template. All template pages are added as independent editable copies with fresh IDs; existing work is preserved.
3. Add text, shapes, and photos. Edit on the canvas or in Design details. Group, reorder, hide, lock, duplicate, copy/paste, and search layers.
4. Select a photo and choose **Edit photo · PhotoLab** for embedded image editing and selected-area adjustments.
5. Save automatically, or use Ctrl/Cmd+S. Export the current, selected, or all pages as PNG/JPG or PDF, or download HTML. Multiple raster pages download as a ZIP.

The new workspace has no issue, newsroom, newspaper, archive, or edition-publishing controls. The reusable canvas, typography, layers, image tools, and server-side renderers remain shared infrastructure, rather than a second product.

## Code

- `js/studio-catalog.js`: format sizes and editable general-purpose starter layouts; shared by browser and server.
- `studio.html`, `css/studio.css`, `js/studio.js`: the replacement workspace.
- `js/studio-data.js`, `studio-editor.js`, `studio-layers.js`: shared document and canvas behavior; existing saved multi-page layouts remain readable.
- `src/lib/studioTemplates.js`, `src/routes/studio-templates.js`: the new public/admin template catalog.
- `src/routes/studio-export.js`: authenticated preview, raster, and PDF exports, with shared publication output retained for Writer/Readly integrations.
- `src/lib/legacyStudioMigration.js`: the only boundary that knows the retired product identifier. File kinds and community source types are updated at bootstrap; stored payload identifiers are normalized when read. Existing publication tables are renamed into shared publication infrastructure before schema bootstrap, preserving Readly data. Old editorial templates are not republished into the general design catalog. It does not delete files, pages, or blocks. Obsolete product URLs are not served.

## Validation

```sh
npm run test:studio
npm run test:studio-chrome
npm run test:studio-workbench
npm run test:studio-composite
npm run test:studio-subject
npm run test:studio-campaign
npm run test:studio-performance
npm run test:studio-layers-browser
npm run test:photolab-selection
npm run test:photolab-embedded
npm run build
```

Browser checks cover real workspace selection, groups, clipboard, locking, resize, undo/redo, autosave/reload, story creation, editable menu templates, and embedded PhotoLab in both Studio and Webworks. They use isolated in-memory APIs. PNG/JPG/PDF endpoints and legacy-file normalization were also checked against a separate disposable PostgreSQL database.

Raster/PDF export needs Playwright Chromium. The renderer detects an explicitly configured executable, Playwright Chromium, and installed Chrome/Edge/Chromium on Windows, macOS and Linux. Run `npm run setup:studio-renderer` to install the bundled browser and `npm run check:studio-renderer` to verify readiness. Dimensions for raster export are limited to 8192 px per axis.

## Production tools

- The user template shelf comes only from the published admin catalog. The Photo Art pack contains four photo-based compositions that are imported as drafts. Legacy layout helpers remain internal compatibility utilities and are never a browser fallback catalog.
- Smart guides and snapping, page/selection alignment, and equal-gap distribution respect locked layers. Undo preserves arrangement changes.
- Text tools include font previews, uploaded WOFF/WOFF2/TTF/OTF fonts (8 MB maximum), reusable styles, and measured overflow warnings. Font assets are reused in saved brand kits and embedded in PDF output.
- Photo tools offer nondestructive drag-to-reposition cropping, zoom, shape masks, and background removal. Background removal uses color keying and works best on solid backdrops; PhotoLab supports selected-area refinement.
- Resize can create a proportionally fitted or reflowed copy while retaining the original page. Reflow may require manual adjustments; run Checks before export.
- Menu/price blocks store editable name, description, and price rows, align prices, and grow when rows are added. Brand typography and color can be applied to these blocks.
- Account brand kits include colors, fonts, logo, contact details, and website. Logo and contact details can be placed on the canvas.
- Download supports selected pages, 1×/2×/3× raster scale, transparent PNG, and PDF bleed/crop marks with trim/bleed boxes. Mixed-size PDF pages retain their dimensions. Checks flag overflow, off-canvas layers, unavailable custom fonts, and low-resolution photos. Raster limits are 8192 px per axis, 50 pages, and 100 million total output pixels.
- Recovery includes offline local drafts, reconnect saving, downloadable JSON backups, and named versions using the existing version-history plan entitlement. Restoring a version first saves a safety snapshot. A revision conflict offers a separate copy or review of the latest server file; it never silently overwrites another revision.

Templates are starter layouts, and collaborative conflict merging is not implemented. Local drafts depend on browser storage; use named versions or JSON backups for durable independent recovery.

`node scripts/test-studio-production-api.js` additionally validates real authenticated exports, decoded PNG alpha, ZIP pages, embedded PDF fonts, mixed page sizes, print boxes, brand kits, and versions. It requires a running backend connected to the same disposable PostgreSQL database with a name starting `studio_production_check_`, configured `ASSET_BASE_URL`, Chromium, and `pdffonts`. Never target a user database.

## Complex compositions

Select a photo and expand **Layer mask** to hide or reveal parts of it with a brush, polygon, dragged rectangle or ellipse. Brush size, hardness and opacity, edge feathering, undo/redo strokes, reveal/hide-all, inversion, mask density and directional gradient fades are available in the focused mask dialog. Switch between the photo on transparency and a black-and-white mask preview, or compare the original. Density reduces the strength of hidden areas; inversion reverses the mask. Hide/Reveal strokes continue to act as labelled after inversion. Apply commits one host undo step; closing the dialog discards its edits. Masks can be disabled temporarily, removed, or reopened. Source pixels are preserved. Masks use layer-relative coordinates so they scale with resized frames.

**Image inside text** creates a text-shaped mask with an editable text/font/weight recipe. The alpha mask is stored as PNG at up to 2048 pixels on its longest side for consistent export font appearance; resizing a small frame very large may require reapplying the text mask. A text mask replaces a brush mask and vice versa. Crop/reposition remains available underneath either mask.

**Duplicate in place** preserves alignment so designers can keep one photo behind typography and mask another copy above it, or reveal a subject beyond a frame. Copies are independent layers. Use the layer controls to order them.

Expand **Creative effects** for blend modes, alpha-aware soft shadows, glow, blur, horizontal/vertical flipping, and skew. Text has an additional outline/outline-only section; shapes have a two-color directional gradient. These settings remain editable and use the shared renderer in the editor, HTML, PNG/JPG, and PDF output. Selection outlines and handles remain editor chrome.

The light workspace and compact UI remain unchanged, with advanced sections collapsed until opened. Perspective warping, linked adjustment layers, and a Photoshop-equivalent raster engine are not implemented.

## Assisted marketing workflows

**Select subject** runs the bundled U²-NetP model on the user's device in a dedicated CPU/WASM worker. It loads the local ONNX runtime and 4.5 MB model only when requested, needs no external AI keys, and sends no photo to an AI service. Main-thread image processing is bounded to 1024 pixels for edge guidance. Cancel closes the task and terminates inference; failures leave the photo and mask unchanged and offer manual masking. Model sessions expire after a minute of inactivity and the selection cache holds three sources. See `models/studio/README.md` for provenance, checksum, and license. The Express server serves the pinned runtime from `/vendor/studio-onnx/1.22.0/`; Vite proxies that path to the local backend.

The selection becomes a reversible alpha mask over the original photo and stays aligned when its crop or fit changes. **Layer mask → Refine subject edges** offers source-guided edge smoothing and shrink/expand controls, plus Hide/Reveal brushes and a zoomable, scrollable preview for hair, fabric, and product detail. Fine or low-contrast edges can need manual correction; the small foreground model selects the salient subject rather than identifying each person separately. Print checks flag masks enlarged beyond their useful detail.

**Quick design actions** offers Place behind text, Weave through text, Break out of frame, and Add product shadow. **Weave through text** needs an overlapping unlocked photo and text in the same group. It preserves the original below the text and creates an aligned foreground copy immediately above it, keeping crop, rotation, effects and the source image. The foreground starts hidden and opens the mask editor in Reveal mode: paint or select only the portions that cross the lettering. This makes interwoven typography without flattening the artwork. Creation and mask application each have a host undo step; cancelling mask edits leaves the newly created hidden foreground layer for later work. Behind-text operates within the same layer group. Breakout needs an enabled subject mask and an overlapping, unrotated rectangle/ellipse: it creates an independently editable framed photo below a border and leaves the foreground subject above it. The frame becomes an outline, and host undo restores the entire action. Reset flip/skew/rotation first. Shadows remain editable effects.

**Color & lighting** provides reversible exposure, temperature, tint, contrast, saturation, ready-made looks, and reference-photo matching. Temperature/tint use RGB channel gains rather than hue rotation; matching uses the same math as the shared renderer. Matching samples visible cropped/masked pixels, proposes tonal/color settings, and leaves source pixels intact. It provides a starting point, not physical relighting or guaranteed colorimetric equivalence. Reset or undo any result. **Replace photo** keeps frame geometry and clears source-specific crop/masks so an old cutout cannot affect a new photo.

Three layered campaign families—product, event, and service—include original replaceable vector illustrations. **Resize → Campaign formats** creates matching social, portrait, story, flyer, A4, poster, or landscape pages. These families have native compositions for each aspect ratio and preserve edited copy, fonts, color, and image sources. Additional user artwork is retained proportionally. Other designs use proportional fit. Generated pages are independent, editable copies; later changes do not automatically synchronize. Review Checks after custom edits.

Page thumbnails update by page identity and content signature; unchanged pages retain their DOM and decoded images. Mask previews paint at animation-frame cadence and cache stable SVG masks by revision. Editor and exports preserve the same deliberate text line breaks. Browser stress checks cover 20 pages, 4,000 layers, and a shared 4096×4096 image; their timing budgets are smoke checks on the test machine, not a promise for every device.

Validation includes real bundled-model inference on a public-domain NASA photo, main-thread responsiveness, alpha rendered through SVG masks, guided refinement, quick actions, independent source preservation, native typography fit across all campaign formats, save/reload/undo, offline/conflict recovery, and subject/lighting pixel agreement between PNG and rasterized PDF. Production checks require `pdftoppm` as well as `pdffonts` and use a guarded disposable database only.

## Guided creation and the existing online library

Templates now offers **Create a marketing campaign**. The four-step guide covers purpose (product ad, event flyer, or social campaign), copy/price/photo, a saved brand kit or manual branding, and matching formats with previews. Back preserves entered fields. Selected custom fonts load before text is fitted to each initial frame. Brand colors use readable text/button contrasts against the solid template background; image backgrounds and later free-form edits still need visual review. The resulting pages are ordinary editable Studio layers and share a campaign group.

**Library** uses the existing `MoreLibrary` client and `/media/categories`, `/media/items`, and `/media/file` services, plus the existing authenticated `/assets` and `/library` endpoints. There is no second media backend. Visual shelves include photos, icons, textures, patterns, backgrounds, shapes, and other still artwork. Video and font/palette-pairing shelves stay in the full Library, since this picker places still artwork. Search, shelf selection, paging, selection credit, retry states, and account uploads are available in the editor and guide.

Online assets are fetched through More Library and uploaded once into account asset storage before placement. This gives designs stable owned snapshots. **Save to my assets** stores reusable metadata under the existing `studio-media` library kind. Saved and uploaded assets reuse their owned source instead of downloading the provider file again. Placement supports a new layer, replacement of an unlocked photo, or a background behind artwork. Replacement clears crop and source-specific masks while preserving frame geometry. Stale selections/projects are rejected after async preparation.

Imported layers retain source/creator/license metadata when supplied by the online provider. Inspect **Asset source & credit** or download a source-credit text file from Download. Generated library assets retain their provider credit. These records preserve available attribution; they do not replace the provider's license terms.

## Reviewed campaign-wide updates

**Resize → Edit matching formats** updates headline, description, price, call to action, image, or branding in a selected subset of the current campaign group. Preview lists affected layers, skipped locks, and missing fields; applying is disabled until a review exists. Changing inputs invalidates that review. Stale or newly locked targets reject the whole update before mutation. One host undo step restores all applied changes. Other campaign groups and unchecked pages keep their artwork.

The **Campaign field** inspector can assign matching roles to custom text, image, or button-background layers. A page can use one layer for each role. Guided and native campaign templates already assign these roles. Generated format copies remain independent by default; changes propagate only through the reviewed campaign action.

## Interaction and release evidence

The design canvas is keyboard-focusable with instructions for arrow-key movement. Native feature dialogs trap Tab and restore focus to the invoking control. Touch/pen input bridges to the existing selection/drag/resize history logic, double-tap supports inline editing, and space-drag pans the workspace. Phone layouts start with the sidebar collapsed for loaded designs; form sizes, touch targets and reduced-motion rules adapt to the device.

See [STUDIO_VALIDATION.md](STUDIO_VALIDATION.md) for automated checks, known environment restrictions, and the participant-study protocol. Automated task checks are not human usability research or universal browser certification. A dedicated GitHub Actions workflow runs the editor tasks for Chromium, Firefox and WebKit with trace artifacts when those browsers are available in CI.

## Admin-controlled photographic templates

Studio loads `/studio/templates` and fetches the published detail again before applying a design. It never populates the shelf from `StudioCatalog.TEMPLATES`. Empty catalogs and API failures show only the blank-canvas option, with an empty/error/retry message. Guided creation also requires an admin-published design; it does not silently use a built-in illustration template. No template read or application startup writes database records.

In **Admin → Studio templates**:

1. Choose **Import photo-art pack as drafts**. Import is idempotent: existing designs, edits, and publish states are preserved. The legacy `seed-designs` endpoint now imports drafts even if an old caller sends `publish: true`.
2. Review the actual layered composition, copy and source information. Fifteen template sets are supplied across four collections. Volume 01 and Volume 02 include: Kinetic / Flow, Afterlight / New voices, Arc / Everyday essentials, Sol / Golden hour, Velocity / Built for motion, Ritual / The slow morning, and Still / Somewhere slower. Volume 03 adds Pulse / Woven motion, Noir / Beyond the frame, Horizon / The soft escape, and Aero / Reflected future, demonstrating reveal bands, complementary inverted masks, photographic fades and masked reflections. The three Volume 02 sets contain two editable pages each: sports feed/story, café promotion/menu, and hospitality campaign/editorial. Volume 04 adds Rouge / Silk after dark, Muse / Cobalt couture, Stack / Double trouble and Frequency / Silver silence, with fresh photographic source assets for fragrance, fashion, food and premium audio campaigns.
3. Use **More Library** or **Upload photo** to replace a source, or open an editing copy in Studio for full layer/mask/type work. Save there, return to Admin, and **Load saved artwork** using its file ID. JSON backup import is also supported.
4. Save and explicitly publish from Admin. Publishing validates editable pages, unique layer IDs, group structure and fonts, and renders a cover from the saved design. Missing images/fonts stop publication. A single flattened image does not qualify as an editable template.
5. Unpublish to remove a design from the user shelf. Existing user copies remain independent. **Move old starters to drafts** hides the previous starter catalog without deleting artwork or user projects. Photo-slot uploads put a template back into draft state until reviewed and republished.

The supplied photographic cutouts are generated assets depicting fictional models and unbranded products. They are labelled in admin/source metadata and documented in `template-assets/studio-art/README.md`; they are not presented as real-person shoots or licensed stock photos. Administrators can replace them with their own or appropriately licensed photography. Source images, typography, gradients, masks, atmospheric layers and shadows are independent editable components. Layout-space masks can be retained across template image replacement; subject-specific masks are reset.

Published copies preserve parent/group, master and text-style references while receiving fresh IDs. Fonts and masters merge into the current design; all pages are retained. Export uses the document origin for relative template assets and sizes photos to their frames, matching editor object-fit behavior.

`npm run test:studio-admin-templates` exercises the real admin UI functions, authenticated draft import/edit/publish, cover rendering, More Library photo-slot upload, ordinary-user rejection, empty/error/published shelf states, Studio application, idempotent import, old-starter retirement and unpublish with independent user copies. It requires a disposable PostgreSQL database whose name starts `studio_template_check_` and the runtime JWT secret. It resets only that guarded test database's template records. `npm run render:studio-art` rebuilds the supplied preview PNGs from their layered documents.

## Editable text materials

Select one straight text layer and expand **Text effects → Browse 50 effects**. Search by material name or filter ten categories: Metals, Glass & crystal, Light & energy, Nature, Fabric, Liquids, Stone & clay, Sweet shop, Print & craft and Playful. The preset browser previews each material before choosing it. Applying a preset preserves the words, font, size and original text formatting. Color, texture size, depth and contrast remain adjustable. Remove material restores the underlying formatting; changes use normal save/reload and host undo/redo.

These are 50 deterministic, stylized procedural treatments, including chrome, gold, glass, ice, fur, velvet, denim, water, marble, chocolate and neon. Fur/flame/fabric imitate their surfaces with patterns; they do not generate photorealistic hairs, fire extending outside letters, physically refractive glass, or 3D geometry. No AI generation service is called. The selected recipe is stored as `textMaterial`, with a shared renderer in the editor, client HTML and server HTML/raster/PDF exports. Unknown material IDs fall back to ordinary text; numeric controls and custom colors are bounded. Material fills currently require straight text; path text keeps its normal rendering and the material picker explains the restriction. Inline word editing shows the normal editable text and restores the material after editing.

`npm run test:studio-text-materials` checks all 50 presets in Chromium for visible filled glyphs, safe values, source preservation and identical material styles between editor and both HTML exporters. `STUDIO_MATERIAL_GALLERY=/absolute/path.png` saves a reference sheet. The workbench browser check covers search, categories, application, texture settings, remove, save/reload and undo/redo.

## Reversible compositing and generated lettering

Select a photo and open **Compositing**:

- **Create linked copy** shares source, position, dimensions, rotation/skew/flip and crop. Masks, opacity and effects remain independent. Moving or cropping either member updates its linked peers on commit. If a member is locked, a shared geometry edit restores the saved aligned geometry; unlock all members before moving the set. **Unlink this copy** preserves the artwork as an independent layer.
- **Clip to frame** uses an existing rectangle or ellipse in the same group. The clipping mask follows both photo and frame transforms. Moving/resizing the frame changes the visible area without cropping source pixels. Hidden or deleted frames hide clipped pixels until the frame is restored or **Release clipping frame** is used.
- **Add photo adjustment layer** creates a named layer above the photos. Its exposure, temperature, tint, contrast and saturation affect lower photos in the same group. Hide, reorder, reset or delete it to compare. Original photo settings remain unchanged. This first adjustment-layer implementation targets photos, not text or shape colors.
- **Mask solid backdrop** creates a reversible color-key alpha mask with tolerance and softness controls. Preview before applying and correct similarly colored foreground details with the Reveal brush. It cannot infer the physical transparency of glass against an arbitrary background.

Subject-mask refinement adds edge contrast and black, white and warm-neutral review backgrounds. Model selection remains U²-NetP; these controls improve manual review and alpha cleanup without claiming a new high-resolution segmentation model.

**Text effects → Generate photographic lettering** uses the existing authenticated `/ai/status` and `/ai/image` service. It checks image-provider availability, requests a material image, uploads the result into account asset storage and requires a preview before placement. Words, material and generated-image provenance are stored on the resulting image; the original text is retained separately and may be hidden by an explicit checkbox. The image pixels themselves are not live editable text. Generation can misspell words or include a background, so quality review is necessary. Closing the dialog cancels the active fetch and stale designs/previews cannot be placed. This environment has no configured image provider, so live generation quality remains unverified; fixture tests validate the workflow only.

Guided campaigns offer **Preserve composition** and **Reflow** adaptation, both with previews. Clipping references, adjustment targets and linked-copy identities survive fresh template/page IDs. Review masks and overlaps after reflow before export.

Run `test:studio-compositing` for linked masks/geometry, group-lock protection, cloning, source-preserving adjustments, exported clipping pixels, color-key alpha and generated-lettering contracts. The actual workbench browser test covers the new controls, AI-unavailable state, fixture-based generation/placement and source-preserving undo. The runnable human-study materials are in `docs/research/STUDIO_PILOT_KIT.md`; human sessions remain pending.


## Publishing renderer setup and failures

Playwright is a production dependency because template publication, raster export and PDF rendering need its runtime. After installing dependencies, run `npm run check:studio-renderer`. The shared launcher tries `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`, the bundled Playwright browser, PATH candidates and standard Chrome/Edge install locations. An invalid configured executable can fall back to another working candidate. Windows does not require `/usr/bin/chromium` or a manually entered Linux path.

If no browser is installed, run `npm run setup:studio-renderer` and restart the server. On Linux, missing system libraries may also require `npx playwright install-deps chromium`. An optional `STUDIO_RENDER_BASE_URL` can specify a reachable internal HTTP(S) app origin for cover images and fonts when a reverse proxy's public origin is not reachable from the renderer.

Unchanged bundled photo-art templates can still publish when no usable browser is available: the renderer stores their shipped pre-rendered cover through the normal asset-storage adapter. This fallback requires an exact canonical match to the bundled content and matching SHA-256 values for the cover, all source images and custom fonts in `template-assets/studio-art/covers-manifest.json`. Changed artwork, photo overrides or modified files cannot reuse it. Metadata changes outside the artwork do not invalidate the cover. `npm run render:studio-art` rebuilds the cover manifest after rendering the collections. Custom or edited artwork needs a working browser to generate its actual cover.

Publishing now returns distinct errors for an unavailable browser, an invalid render origin, missing images, failed fonts, render timeouts, screenshot failure and cover-storage failure. The same errors reach create/update-and-publish and the Publish toggle. Failed renders never change draft publication state. Query strings are omitted from photo errors, and known error causes are logged on the server for diagnosis. No automatic publication is introduced.

`npm run test:studio-publishing` verifies browser candidate selection including Windows paths, invalid-executable fallback, every packaged cover, stale content and changed-asset rejection, explicit storage/browser/image/font failures, real cover rendering, and the actual Publish route with a database fixture. It verifies a failed render leaves the draft untouched and a successful publication returns a fetchable stored cover. Windows and Linux CI jobs are configured; local execution in this cloud workspace verifies Linux only.


## Download artwork outside the page

In **Download → Pages & output**, enable **Include artwork outside page** for PNG, JPG or standard PDF. The exporter measures visible rendered layer frames and transforms, includes conservative space for shadows/glow/strokes and optional extra padding, and expands only the temporary export canvas. Original page dimensions and saved layer positions remain unchanged. Negative coordinates, rotations/skews, linked copies, reflections and mask intersections remain in their existing composition.

**Outside-page background** controls the added space: transparent, match the original page background, or a chosen color. The original page remains a separate background rectangle. Leave **Transparent PNG background** unchecked when you want that rectangle retained behind a floating object; checking it also removes the original page color. JPG uses white for transparent outside areas. PDF retains the artwork and its depth appearance but viewers display transparent page areas as white paper. These are flat visual exports, not rotatable 3D models.

The setting applies per selected page, including multi-page PDF or ZIP image exports. Expanded PDF pages can have different output dimensions. Crop marks, imposition and print/PDF-X presets cannot be combined with expanded artwork; the UI makes the bleed checkbox mutually exclusive, and the API rejects explicit incompatible options. HTML retains normal page bounds. Image output remains limited to 8192 pixels per axis at the chosen scale and a 100-million-pixel total budget; very distant artwork must be moved closer or exported at a smaller scale. Transparent source margins and masked frames can leave conservative extra space in the result.

`npm run test:studio-outside-export` verifies normal output dimensions remain unchanged, expanded PNG pixels retain negative-position artwork and shadows, original/background colors and alpha are correct, exported PDF pixels retain the same off-page content, differently sized expanded PDF pages render correctly, limits reject extreme positions, and the document is not mutated. The PDF pixel check requires Poppler's `pdftoppm`. The workbench browser task covers background/padding controls, bleed exclusion and the actual expanded download query.


### Preventing accidental page-only downloads

The **Include artwork outside page** switch now appears at the top of Download. Studio detects visible off-page layers (including transforms and paint padding) and selects full-artwork export automatically until the user makes an explicit choice. The choice is remembered per design in browser storage. If full artwork is switched off while visible artwork is outside the selected pages, PNG/JPG and standard PDF downloads ask **Include full artwork** or **Crop to page** before proceeding. Print bleed exports keep their explicit page/print behavior.

Expanded download responses acknowledge `X-Studio-Export-Bounds: expanded`, exposed through CORS. The editor checks this before saving the file. A stale server that silently ignores the expansion query now produces a visible restart/update message instead of a cropped download. Expanded files use `-full-artwork` in their name so users can distinguish them from previous page-only downloads. Off-page checks no longer repeat the generic warning when expansion already includes that artwork.
