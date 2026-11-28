# Canvas and responsive editing checks

This reliability pass focuses on the existing frontend design workflow: inserting
native layers, copying responsive frames, editing their contents, Undo/Redo,
saving/reopening a document, and comparing the rendered HTML export.

## Corrected behavior

- Single-layer insertion retains supplied responsive settings, as batch insertion
  already does. Callers' settings are cloned into the document.
- Duplicate and paste allocate fresh nested layer identities across all stored
  device variants. A device variant continues to reference its matching copied
  layer. Device-only children get fresh identities too.
- A duplicate's explicit tablet/mobile position receives the same offset as its
  desktop position. Paste in place retains all three positions. Dimensions,
  device text and other appearance values remain those of the source.
- Nested form names, internal references and copied interaction targets are
  remapped consistently; names already used in other frames are reserved.
- Desktop frame-content edits preserve different stored device values. Content
  that still inherits desktop follows the edit.
- HTML generation reads nested device snapshots for text and visibility. It
  includes device-only children and hides children omitted from a device's stored
  child list. Export normalization is disposable and does not rewrite the canvas.

## Checks

`npm run test:editing-stability` runs focused model checks and the real editor in
Chromium at desktop, tablet and mobile breakpoints. It exercises keyboard duplicate
and paste, native-inspector edits to a copied frame, unchanged source content,
Undo/Redo, save/reload, generated browser output, and an actual HTML ZIP served
back to the browser. It compares device text, visibility and copied-frame positions.
It also checks empty/gradient frame selection, text editing/cancellation, editor
stacking and frame-content paint while editing.

Relevant regression suites:

- `npm run test:webworks-responsive`
- `npm run test:webworks-resize`
- `npm run test:webworks-reliability`
- `npm run test:design-only`

These checks validate defined editing and frontend-export cases, rather than
certifying every possible imported or manually constructed scene. Webworks remains
a frontend design tool; this work does not restore website publishing.

## Selection deletion and nested device lifecycle

### Deletion behavior

- Deleting a selection records one Undo step. Locked layers remain unless the user explicitly confirms Clear canvas.
- Deleting a frame removes interaction references to its descendants, including device-only descendants, and clears surviving links to removed layer/form anchors.
- Right-clicking a selected layer preserves the multi-selection; the context menu's Delete action removes that selection.
- Deleting the final layer or clearing a canvas preserves its page and other pages. Remove pages explicitly through the Pages panel.
- Context menus fit within the viewport and scroll when needed.

### Nested device editing

Frames that exist only in Tablet or Mobile layouts can be opened and edited. Device edits remain separate from the desktop content. Saving while native frame contents are open commits the nested content without temporary editor layers.

### Verification

Run `npm run test:editing-lifecycle`. The unit checks cover atomic deletion, locks, nested interaction cleanup, device-only frames, document capture, and Undo/Redo. Browser checks exercise three native templates at all three device sizes, including nested text editing, deletion, root duplication, save/reopen, and HTML export. Additional browser checks cover context-menu multi-delete and keeping pages when their canvas is emptied.

For a manual check, insert a native template, double-click a frame and edit its text. Delete two selected layers and use Undo once. Duplicate a frame, switch devices, edit a device-only child, then save and reopen. Export each device size and check the edited content. Clear canvas and Undo to confirm both the design and its page remain available.
