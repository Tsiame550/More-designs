# Manual duplication and paste

- **Ctrl/Cmd+D** duplicates the selected layers together, offset by 20 pixels.
- **Ctrl/Cmd+C** copies the selected layers.
- **Ctrl/Cmd+V** pastes a batch. Repeated pastes step outward by another 20 pixels each time.
- **Ctrl/Cmd+Shift+V** pastes at the original copied positions. Paste in place is also available in the canvas context menu.

Each duplicate or paste batch is one undoable change. Copies preserve complete layer settings and nested content rather than rebuilding layers from a limited set of defaults. Nested layers receive new IDs.

When a form and its controls are copied together, the copied form gets a unique name and copied controls point to that name. Copying a control alone retains its existing form connection. Copied interactions point to copied targets when those targets are included in the same batch; references outside the batch remain external to it.

The editor includes interaction data in its clipboard JSON for supported browser clipboard access. If browser clipboard access is unavailable, copying and pasting within the current editor still uses its internal clipboard. This does not provide clipboard persistence after reloading the page.

Run `npm run test:manual-copy` for browser keyboard tests of atomic duplication, metadata preservation, nested IDs, form associations, copied interactions, undo/redo, paste in place and repeated offsets.
