# Manual image framing

Select an image to reveal its Content controls. Fit provides Cover (crop to fill the frame), Contain (show the whole image), Fill (stretch), and None/actual size (natural pixel dimensions, clipped by the frame). X/Y position controls and the nine position presets place the image within the frame; Contain can align the unused space too. Reset crop restores centered Cover.

A slider drag uses one undo entry and marks the document dirty. Presets and reset are undoable. Locked images have disabled controls. Replacing an existing photo retains its frame dimensions, rotation, fit and position; default-size heuristics apply only to empty placeholders. Late replacements are discarded if the target/page changes or a newer replacement supersedes them.

The canvas uses the same fit/position geometry as exported object-fit/object-position. Position values clamp to 0–100%. These controls adjust framing without modifying the source pixels.

Run `npm run test:manual-images` to check placement math plus real slider dragging, undo/save, presets, file replacement, frame retention, actual-size export and reset in Chromium.
