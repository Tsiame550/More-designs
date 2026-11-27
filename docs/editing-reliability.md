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
