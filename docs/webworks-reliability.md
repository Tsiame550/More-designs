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
