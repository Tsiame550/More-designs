# Webworks reliability repairs

## Recovery saves and status

Local recovery writes now run through a serialized queue. A write acknowledges only the edit generation it captured. Edits arriving during a write trigger another pass; an old-file or old-account completion cannot mark the newly opened work saved. IndexedDB or the localStorage fallback must accept the document before it is acknowledged. Failure of both leaves work dirty and displays a recovery warning.

The UI no longer changes to Synced on a fixed 600 ms timer. The cloud client owns cloud status, including pending, offline and conflicts. Completing a browser backup cannot replace those statuses. Local-only saves display Local after successful storage.

## Page operations

Clipboard insertion and page duplication share one layer-tree cloning function. It allocates nested IDs and remaps forms, component references, slots, variants, and interactions before insertion. A copied page starts with fresh history. Self-navigation links on the copy point at the copied page; links to other pages retain their destinations.

Page deletion asks for confirmation. After deletion, Undo on the surviving page restores the removed page at its original position; Redo removes it again. Restoring a page preserves its layer data and existing page history. This is session undo, not a permanent trash archive. Deleting the only page remains blocked.

## React exports and preview messages

React exports serialize copy, image defaults and labels as JavaScript string literals. Multiline text, quotes, backslashes and JSX-looking copy remain text. Non-image components no longer reference an undeclared alt variable. Group children use valid JSX styles and escaped content.

The preview bridge accepts messages only from the current preview iframe. Sandboxed srcdoc has an opaque origin, so the source WindowProxy is checked rather than expecting the editor's origin. Requests to open a URL also pass through the existing link-protocol validator.

## Module boundaries

`js/canvas-recovery.js` owns the serialized browser write queue, revision checks and storage fallback. It receives small adapters rather than reading editor globals. `js/ui.js` supplies capture/storage callbacks and translates completion or failure into editor feedback. The canonical editor boot list loads recovery before the UI; the module can also be required directly by isolated tests.

`js/codegen-react.js` owns React/TSX component rendering. `js/codegen.js` retains shared element resolution, styles, links and format dispatch, and supplies those helpers to the renderer. The canonical boot list loads the renderer first. Renderer tests import its factory directly rather than extracting function text from the larger module. This extraction preserves existing output; it does not expand framework-export support.

## Verification

`npm run test:webworks-reliability` covers controlled storage races and failures, account/file changes, page duplication and deletion, TSX parsing, preview message trust, and browser confirmation/undo/export workflows. Existing clipboard, component, history, cloud-save recovery, image-autosave and responsive appearance checks cover nearby behavior.

These are focused repairs and shared-logic cleanup. They do not claim parity between HTML and framework exports or a repository-wide module rewrite.

## File-switch save fencing and complete exports

Cloud saves now capture a save-context identity before yielding. File navigation, reopening the same file, disabling saves, or changing the API token/base prevents a stale operation from capturing or sending the current document. The same check guards success/error handling after a request. A stale response cannot advance the revision of a reopened document; pending edits in a new context schedule another save.

Full HTML export preserves mixed projects containing both live HTML and canvas-built pages, including empty pages, in project order. Canvas pages use their own layer order and retain generated runtime scripts. The ZIP metadata enumerates every included page; current-page exports remain scoped to the selected page.

React groups render child components recursively instead of flattening immediate children into placeholder divs. Nested text, images and groups retain their component rendering and positioning. Hidden children are omitted. This repairs nested-content loss; it does not establish full React/HTML feature parity.

`node scripts/test-webworks-high-priority.js` exercises pre-capture navigation/account changes, same-ID stale responses, recursive TSX parsing and extracted ZIP contents for mixed sites. It runs as part of `npm run test:webworks-reliability`.

## Clean HTML export contract

HTML ZIP downloads and publishing now share full-page document generation and `CleanExport.prepare`. Both live HTML pages and canvas pages pass through source separation before packaging. This preserves the compiler's artboard fitting, forms and motion runtime instead of stripping generated scripts out of the document.

The exported HTML source has no style attributes, style blocks, inline event handlers or inline executable scripts. Stylesheets and JavaScript keep their original document order. Non-executable data scripts, such as JSON-LD, remain data in HTML. Relative CSS image/import URLs and relative module imports are rebased when moved. Textarea and preformatted content retain their whitespace. Source documents are not modified.

All HTML, CSS and JavaScript files are formatted with vendored Prettier 3.6.2 (MIT), loaded locally only when an export is requested. The formatter is not a dependency of the exported website. CSS extraction uses descriptive element classes and a documented specificity guard to preserve inline declaration priority without promoting normal declarations to `!important`. Existing important declarations retain their meaning. Unknown external stylesheet selectors and third-party runtime behavior still require project-specific checks.

Generated HTML runtimes now change rules in the external `css/runtime-styles.css` stylesheet instead of writing style attributes. Responsive fitting, interactions, validation, submission status and motion settling use this adapter. Initial extracted declarations retain their priority and custom properties; clearing them restores the original stylesheet rules. Transient ripple and lightbox rules are released when their elements are removed. Form exports include the form runtime and preserve validation targets. React output uses typed components and external stylesheets; semantic refactoring of arbitrary imported markup is not performed automatically.

Export validation rejects authored JavaScript that directly accesses DOM styles or sets a style attribute. This is a fail-closed source check, not a sandbox for arbitrary third-party scripts. Lottie playback export is currently blocked because its third-party player creates inline styles; use a static image instead. Unknown externally hosted scripts still require project-specific review.

`npm run test:clean-export` enforces zero inline DOM styling during representative resize, validation and motion interactions, transient stylesheet rule cleanup, source separation, formatting, path resolution, event behavior, module imports, invalid-source refusal, idempotency, and exact screenshot equality at 390, 768 and 1440 pixels for representative documents and a ZIP from the actual editor/compiler. These fixtures do not establish pixel equivalence for every possible design. Existing multi-page, mixed-page, deployment and recovery tests remain required.

## Clean React project exports

React ZIPs now contain typed `.tsx` page components and imported CSS files. Component and nested layer styles, image cropping, SVG presentation, placement and breakpoint rules are external CSS. Every top-level layer is rendered by the page component. Blank pages are retained, and component identifiers are unique even when different page slugs normalize to the same name. Local images use build-resolved asset URLs; SVG files use a proper `.svg` extension.

`useArtboardFit` responds to viewport changes by updating rules in the loaded stylesheet through CSSOM. It never assigns an element style attribute, and removes its window/visual-viewport listeners on unmount. Page navigation uses hashes, supports browser Back, and removes its hash listener on unmount. The generated build runs TypeScript checks before Vite production compilation.

HTML and React share typography, nested-group, image and responsive CSS helpers. Arrow markup and quoted font-feature settings are escaped correctly for the HTML reference path. React export refuses live HTML pages, forms, rich text, video/Lottie, motion and device-specific text variants that this native component renderer cannot faithfully preserve. The message directs users to HTML export. It does not silently emit a reduced version of those designs. This remains a supported-feature contract rather than universal React/HTML parity.

`npm run test:react-export` builds a ZIP from the actual editor, installs its own dependencies in a temporary project, type-checks and builds it, and opens the production bundle in Chromium. It checks nested content, all page layers, vectors/images, blank pages, component-name collisions, navigation/Back, zero DOM style attributes after resize/navigation, and exact reference screenshots at 390, 768 and 1440 pixels for the fixture. CI runs it alongside the HTML export and reliability suites.

## Full-width page preview

Full-page browser previews and HTML/React exports scale the active artboard to the viewport width, including widths above the desktop artboard. They start at the top-left with no preview inset or vertical centering. Taller content scrolls vertically rather than shrinking to fit the window height. Explicit selected-frame previews retain their bounded frame view. Browser regressions cover origin and width at 390, 768, 1440 and 1920 pixels as well as exact HTML/React visual equivalence.

Preview geometry uses the authored artboard width and the original (0, 0) origin. Layers crossing the top/left/right edges no longer expand the page or add synthetic padding; vertical content may extend the page below its initial frame. `npm run test:webworks-preview` opens the real browser-tab preview and compares it with the actual editor canvas: layer bounds, sampled Canvas2D fill colours, button label placement, and live form-button text/colours/type at 1440 and 1920 pixels. This checks the canvas itself rather than using generated HTML as its sole reference.

Plain text and leaf button labels now carry an explicit line height and a font-metric baseline offset so CSS line boxes match the Canvas2D top baseline. React uses the same label declarations. The canvas preview regression checks rendered glyph bounds with a two-pixel tolerance for rasterization differences, alongside exact geometric bounds and sampled fill colours.

Canvas rendering preserves authored text colours. It no longer guesses contrast from overlapping layers or writes colour changes into the document during a paint. The preview regression moves a white-label button into and out of a light navbar and checks both its stored colour and rendered glyphs. Existing documents already recoloured by older builds need their intended colour selected again.

Motion presets use one labelled select per category, preserving effects in other categories when changing or clearing a choice. Keyframe controls are collapsed under Edit keyframes. `npm run test:webworks-motion-panel` covers these controls in a browser.

The Style inspector shows typography only for text or labelled layers, and omits shape fill for text layers. Motion, Border and Shadow start collapsed; explicit expansion remains in effect through property updates. Section headers support Enter/Space and expose expansion state. `npm run test:webworks-style-panel` verifies contextual visibility and expansion in the browser.
