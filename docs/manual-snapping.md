# Manual positioning and snapping

Use the magnet control in Project tools to toggle snapping. While dragging, hold **Alt** to bypass both the eight-pixel grid and smart alignment guides temporarily. Release Alt to resume snapping.

Smart guides align layer edges and centers with nearby layers and with the artboard's edges and center. Their capture distance is five screen pixels, adjusted for canvas zoom. Guides disappear when the drag ends or when snapping is bypassed.

Select multiple layers and drag any selected unlocked layer to move the selection together. Their relative spacing is preserved even when their original positions are off the grid or the selection reaches an artboard boundary. Locked layers remain stationary. Each drag is one undoable movement.

These are editor positioning aids; exported pages use the resulting coordinates without guide overlays.

Run `npm run test:manual-snapping` for Chromium mouse tests of multi-selection spacing, locked layers, undo, Alt bypass, artboard alignment and zoom-dependent capture distance.
