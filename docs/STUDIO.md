# Studio

Studio is the general marketing design workspace at `studio.html`. It replaces the retired editorial product in the dashboard, navigation, file routing, templates, quotas, community reuse, and PhotoLab integration.

## Interface conventions

Keep the workspace light. Use the existing More logo at `/img/more-logo.svg`; do not substitute a lettermark or introduce a new product logo. Interface text stays compact (generally 9–12 px), while artwork retains its chosen typography. The header exposes Dashboard/Home and a profile menu.

The left rail opens Templates, Text, Elements, Uploads, Brand, Resize, or Layers. Templates and page thumbnails render the real editable designs. The selection toolbar and right inspector appear only for an active layer, and expose controls for its type; advanced position and layer fields remain collapsed until requested. Brand settings persist with the design. Canvas background and dimensions live in Resize. Download offers PNG/JPG/PDF directly, with HTML under More formats.

## Workflow

1. Create a social post, portrait post, story, flyer, A4 menu/price list, poster, banner, or custom-sized design.
2. Start blank or add an editable template. Templates add a new page rather than overwrite current work.
3. Add text, shapes, and photos. Edit on the canvas or in Design details. Group, reorder, hide, lock, duplicate, copy/paste, and search layers.
4. Select a photo and choose **Edit photo · PhotoLab** for embedded image editing and selected-area adjustments.
5. Save automatically, or use Ctrl/Cmd+S. Export the current page as PNG/JPG, or the project as PDF/HTML.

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
npm run test:studio-layers-browser
npm run test:photolab-selection
npm run test:photolab-embedded
npm run build
```

Browser checks cover real workspace selection, groups, clipboard, locking, resize, undo/redo, autosave/reload, story creation, editable menu templates, and embedded PhotoLab in both Studio and Webworks. They use isolated in-memory APIs. PNG/JPG/PDF endpoints and legacy-file normalization were also checked against a separate disposable PostgreSQL database.

Raster/PDF export needs Playwright Chromium. The renderer uses `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`, installed `/usr/bin/chromium`, or the Playwright browser. Dimensions for raster export are limited to 8192 px per axis.

Current boundaries: templates are editable starter layouts rather than an external asset marketplace; auto-resize between formats and collaborative conflict merging are not implemented. Save conflicts preserve a local draft and stop automatic writes until reviewed.
