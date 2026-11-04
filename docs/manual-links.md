# Manual URL and scroll links

Select an element and open Advanced → Interactions. Add a Click interaction and choose Open URL or Scroll to. URL destinations accept http/https, mailto, tel and relative paths. Choose Same tab or New tab. For Scroll to, choose a destination element on the page and the scroll behavior.

HTML export now renders click URL/scroll interactions as native anchors, including links on nested content. Linked buttons become anchors rather than buttons nested inside links. Open-in-new-tab links include noopener/noreferrer. Scroll targets receive stable IDs, and export retains the chosen scrolling behavior. Hover-only interactions do not accidentally become click links. Simple direct element links also export as native anchors.

Interaction creation, edits and removal mark the document dirty and have undo/redo support. Repeated change/blur events with unchanged values do not create duplicate undo entries. URL fields report unsupported protocols, and preview/export use the same URL validation.

This update covers URL and in-page scroll navigation. Cross-page publishing routes, overlays, back actions and complex interaction sequences have separate runtimes and are not replaced by this native-link path.

Run `npm run test:manual-links` for browser checks of save/undo/redo, target selection, nested links, keyboard activation, new-tab attributes, scrolling and manual URL editing.
