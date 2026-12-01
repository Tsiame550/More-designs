# Manual positioning and snapping

Use the magnet control in Project tools to toggle snapping. While dragging, hold **Alt** to bypass both the eight-pixel grid and smart alignment guides temporarily. Release Alt to resume snapping.

Smart guides align layer edges and centers with nearby layers and with the artboard's edges and center. Their capture distance is five screen pixels, adjusted for canvas zoom. Guides disappear when the drag ends or when snapping is bypassed.

Select multiple layers and drag any selected unlocked layer to move the selection together. Their relative spacing is preserved even when their original positions are off the grid or the selection reaches an artboard boundary. Locked layers remain stationary. Each drag is one undoable movement.

These are editor positioning aids; exported pages use the resulting coordinates without guide overlays.

Run `npm run test:manual-snapping` for Chromium mouse tests of multi-selection spacing, locked layers, undo, Alt bypass, artboard alignment and zoom-dependent capture distance.

## Keyboard nudging

Arrow keys nudge the editable selection by the configured small step (1px by default); **Shift+Arrow** uses the large step (10px by default). Nudges start from the active device's resolved positions and write only the moved x/y axes. Desktop and other device values remain unchanged while editing tablet/mobile. Locked layers stay fixed.

A multi-selection moves by one common delta, preserving its spacing when a member reaches the horizontal edge or top of the artboard. Layers already outside an edge can move inward without being teleported. Downward movement can extend the document. Each selection movement is a single undoable batch; rapid repeats with the same step/direction/selection coalesce through the existing history window. Boundary no-ops and locked-only requests create no history entry. Focused text inputs, inline text editing and open tool menus retain their own arrow-key behavior.

## Dragging on smaller devices

Pointer dragging uses current-device positions, sizes and snap targets through release. Multi-selection movement keeps one common translation, including at artboard boundaries, while locked layers stay fixed. Only actually moved position axes become device overrides; desktop and other devices stay unchanged.

Each drag is one undo step from its first actual movement. A selection click without movement adds neither history nor dirty state. Released positions are retained and spatial hit targets are refreshed rather than being overwritten with desktop coordinates.
