# Writer workspace cleanup

The manuscript workspace opens with a compact Home toolbar. **All tools** restores
Clipboard, History, Editing, Insert, and Tools groups; **Fewer tools** returns to
the everyday writing controls. Ribbon groups wrap instead of requiring horizontal
scrolling. The existing commands, IDs, keyboard shortcuts, and other tabs remain.

The manuscript navigation is narrower, uses a smaller heading, and folds optional
front/back matter. Expanded/collapsed choices survive manuscript refreshes. On
narrow screens the navigation starts closed and has a close button. Phones use
the existing mobile navigation instead of showing a second navigation rail.

Zoom now means the displayed percentage: 100% uses the page's native dimensions
and is independent of window height. The previous renderer fitted the entire page
to the window and multiplied that fit by the displayed zoom. The workspace starts
at 100%; **Fit** explicitly fits a page to the available window, clicking the zoom
percentage resets to 100%, and +/- adjust the current zoom. The supported range is
25–200%. Printing/export page dimensions and document content are unchanged.

The current document title and save status remain visible. The stage uses a softer
background and lighter paper shadows; one zoom control remains in the canvas.

Validation:
- `npm run test:writer-workspace`: actual zoom, window resizing, fit/reset,
  compact/full tools, typing, optional matter, sidebar navigation, and bounds at
  desktop/tablet/phone widths.
- `CHROMIUM_PATH=/usr/bin/chromium node scripts/test-writer-book-browser.js`:
  chapter creation, caret behavior, Undo/Redo, metadata, cover artwork, reload.
- `CHROMIUM_PATH=/usr/bin/chromium node scripts/test-writer-project-ui.js`:
  existing independent project workflows and reload.
- Book model, document validation, ribbon icons, and HTML/DOCX/PDF generation.

The older `test-writer-engine.js` suite has a pre-existing source-string assertion
requiring `moreLoad.pane` in writer.js. The committed baseline did not contain it;
this change does not alter that loading-panel implementation or its assertion.

## Versions panel

Versions opens beside the manuscript, rather than replacing the editor. It is
available from More → Versions and View → Versions. The panel is nonmodal and
closes with its × button or Escape. On phones it occupies the lower part of the
writing surface, leaving the manuscript visible above it. The panel is excluded
from print output.

History has distinct loading, empty, plan-required, permission, and service-error
states. Plan-required responses explain the feature and link to the plans page;
other failures offer retry. Save a version is shown only after the history API
confirms access. Server plan and access checks remain unchanged. A late history
response cannot reopen a closed panel. Saved versions retain Compare and Restore.

`npm run test:writer-versions` covers these states, live editing beside the panel,
saving, comparison/restoration, close/focus behavior, and desktop/phone geometry.
