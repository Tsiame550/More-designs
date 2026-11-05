# Manual stacks and containers

Select at least two unlocked, top-level elements and press **Shift+A**, or use **Create stack** in the alignment tools. This makes a frame with real nested children and enables Auto layout. The operation is one undo step. Elements are ordered by their visual position along the inferred row/column axis.

With the new frame selected, use the Auto layout section of the properties inspector:

- Horizontal, Vertical, Wrap or Grid sets the layout. Grid adds a 1–12 Columns control.
- Gap and four-sided padding control spacing.
- Fixed keeps the frame dimensions; Hug sizes it to its visible children. For Wrap and Grid, Hug retains the width constraint and grows the height to fit rows.
- Child Fixed and Fill settings control main-axis space; Stretch fills the cross-axis. Existing Hug settings remain available.
- Packed, Space between and the justify/alignment settings position children.
- Child order controls move children earlier or later in the stack.

The numeric child geometry is refreshed on container edits/resizing and element notifications, so the 2D canvas, nested hit targets and flex HTML export use consistent positions. Disabling auto layout retains the calculated child positions as freehand positions. Hidden children do not consume layout space. Locked selections cannot be wrapped.

To move existing top-level layers into a container, open Layers and drag a layer onto a frame, group or component row. Dragging a selected layer moves the selection together. The container highlights during the drop. Freehand containers retain the moved layers’ world position/rotation; auto-layout containers arrange them using their flow. The operation preserves IDs and style properties and is one undo step.

Select a container to access its Contents/Children list under Auto layout. Each child has Move out, which returns it to the page at its world position, including when the parent is rotated. Locked objects/ancestors, button containers, cycles and group-editing promotions are protected. Moving between containers is possible by moving a child out and dragging it into the destination. Grid uses equal-width CSS tracks; child Fill occupies its cell while Fixed preserves its width. Gap, padding and child order apply to the grid. Existing breakpoint auto-fit derives smaller-screen geometry, which export preserves. Each grid child has a Column span control to occupy more than one track. Fill expands the child across that area; fixed widths remain fixed. Spans clamp to the current column count and preserve row order. Explicit track sizing, row spans and a fully expanded nested Layers tree remain separate improvements.

Validation: `npm run test:manual-nesting` covers real layer dragging, extraction, rotated transforms, locks/cycles, stack flow and atomic undo. `npm run test:manual-layout` checks the solver and real browser shortcut, nesting, reading order, fill sizing, padding/gap, exported positions, wrap height and undo.

## Inspect device-specific changes

The properties inspector shows the active device and whether the selected layer uses desktop base values, inherited values or custom device overrides. On tablet/mobile, expand **Device changes** to see the exact overrides. Each plain text **Reset** action removes only that property on the current device; **Reset all device changes** removes all overrides on that layer for that device. Other devices and desktop base values remain intact.

Resets are one undo step, mark the document for saving, and refresh the canvas and resolved property fields. Locked layers and nested group-editing selections cannot be reset here. Empty resets add no history entry. With auto-fit enabled, a reset follows the computed responsive value; with auto-fit disabled it inherits the desktop base. Position, size and supported appearance fields are device-specific; other settings remain shared. Device-specific stack settings are described below.

Validation: `npm run test:webworks-responsive` checks individual/all-property resets, independent device values, undo/redo, dirty state, locks/no-ops and exported mobile font values.

### Reuse device changes

Inside **Device changes**, **Copy changes to Tablet/Mobile** copies the selected layer's manually overridden values to the other small-screen device. Matching target properties are replaced, while unrelated target properties, the source device and desktop base remain untouched. Values copy literally rather than scaling to the target width; preview the target device afterward. The action is one undo step, skips locked/nested selections and makes no history entry when values already match. The API can also copy an explicit subset of source properties without affecting the rest.

Export keeps explicitly overridden device widths as pixel values, including values wider than the target artboard. Auto-derived edge-to-edge layouts still become fluid. This prevents a copied manual width from silently changing between the editor and downloaded HTML.

### Review responsive overflow

Open **Responsive settings → Check responsive overflow** to review top-level layers whose rotated bounds extend horizontally past tablet or mobile artboards. Results include the layer, device and overhang in pixels; click one to select that layer on the affected device. The check reads inherited/auto-fit values plus manual overrides without changing the active device, document or undo history. Hidden layers are ignored. Run it again after fixes; results are capped at 100.

This checks top-level design-layer bounds, including rotation, rather than nested content, shadows, intentional bleed, text overflow or live HTML/CSS. Some reported overhangs may be intentional. Live HTML directs users to responsive preview instead of claiming a clean result.

### Device-specific stacks

For an existing enabled Auto layout container, direction, gap, alignment, distribution, padding and grid-column edits on **Tablet/Mobile** are stored as partial overrides on that device. Untouched settings continue inheriting the desktop base. The inspector displays the effective device settings; its scope note explains that enabling layout, container/child sizing and child order remain shared.

A desktop grid can keep three columns while tablet uses two and mobile uses one column or a vertical stack. Changing device width recalculates child geometry without overwriting desktop children. The canvas and HTML export use the resulting numeric positions, with one undoable change per committed setting. Reset **Stack layout** in Device changes to restore inherited flow while preserving independent width/appearance overrides. Copying device changes can also transfer the stack override.

`npm run test:webworks-device-layout` checks independent columns/gap/direction, inherited fields, unchanged base children, undo/redo, device reset and exported child geometry at desktop/tablet/mobile sizes.

### Device visibility

In the properties inspector, expand **Device visibility** to **Show/Hide** the selected top-level layer on tablet or mobile without leaving the current device. **Use base** removes only that device's visibility override, retaining sizing, stack and appearance changes. The current visible/hidden state and base inheritance are shown as plain text. Locked layers and nested group-editing selections are protected; each actual change is one undo step and is saved normally.

HTML export retains base-hidden layers explicitly shown on a smaller device, and restates visibility per device so tablet hiding does not inadvertently hide mobile content. `npm run test:webworks-visibility` checks these export cases alongside independent state, inheritance, undo/redo and no-op/lock behavior.

### Fit a layer's width

Overflow results offer **Fit width on Tablet/Mobile** when an unlocked, unrotated top-level layer can be adjusted directly. The action narrows an oversized layer to the artboard width and moves it inside the horizontal edges. It creates only the needed x/width overrides on that device; desktop, other devices, explicit height settings, text styling and appearance remain unchanged. Enabled auto-layout containers recalculate their children using the fitted width; Hug containers may consequently grow taller. The operation is one undo step and is saved normally; already-fitting layers create no history entry.

Rotated layers, locked layers, nested selections, unsupported drawing types and freehand containers with children remain manual-review results. Fit width does not reflow the page vertically or resize typography. Review the result in preview, especially wrapped text and image crops.

### Wrap and fit plain text height

Select a plain text layer and choose **Style → Typography → Wrap and fit height**. The action enables wrapping at its current resolved width and measures the required height with the canvas text engine plus a browser wrapping check, including font metrics, line spacing and padding. Width, font size, position and other devices remain unchanged. On tablet/mobile, wrapping and height are device overrides; the ordinary Text wrap control is now device-specific too.

This is a one-time fit with one undo step, rather than a permanent automatic-height mode. Run it again after changing text, typography or width. Locked/nested selections, rich text spans and invalid widths are protected. Font loading is awaited; switching selection, page or device cancels a pending fit. Other page layers are not moved vertically.

### Alignment and distribution on the current device

Open **Project tools → Align layers** for a vertical text list of alignment and distribution actions. **Automatic** aligns one layer to the artboard and multiple layers to the selection bounds. Choose **Artboard** to align a multi-selection against page edges/centers, or **Selection** to align within the selected bounds. Distribution needs three editable layers and equalizes visual gaps.

Commands use the current device's resolved positions, sizes and rotated bounds. They change only the chosen x/y axis on that device, preserve locked/nested selections, and create one undo step only when a move occurs. Desktop base geometry and other device overrides remain intact when editing tablet/mobile.

### Keep working after undo and redo

Canvas history now restores the relevant top-level selection, including multi-selection and the primary layer. Undoing grouping or deletion can reselect the restored layers; redo restores the resulting selection. Selection IDs that are absent or temporary group-editing proxies are discarded. Older snapshots retain the current valid selection. This metadata belongs to editor history and does not appear in exported HTML.

Escape closes an open Webworks tools dropdown without clearing the layer selection. With no menu open, Escape keeps its normal canvas deselection behavior. Dialog keyboard handling remains independent.

### Resize on tablet and mobile

Resize handles use the layer's effective device dimensions throughout the drag and on release. Holding **Shift** on a corner keeps the current device's aspect ratio, rather than the desktop ratio. Only changed position/dimension fields become device overrides. Desktop and other devices stay intact, and enabled stack children reflow to the new width.

Each resize gesture is one undoable edit. Clicking a handle without changing geometry adds no history entry or dirty state. Locked layers are protected. Device-specific resizing does not run shared Hug updates on unrelated desktop containers.

### Rotate on the current device

For top-level layers, rotation handles and the rotation field now create tablet/mobile overrides rather than modifying the desktop base. Nested group-editing retains shared child rotation. The handle uses the effective device center and preserves the pointer's starting offset. Hold **Shift** for 15-degree increments. Each changed gesture is one undo step; clicking without rotating does not create an edit, and locked layers are protected.

Rotation appears in **Device changes** and works with reset/copy controls. Export restates device angles so tablet rotation does not leak into a mobile layer that inherits its base angle. Desktop and other device angles remain independent.

### Device copy and appearance in HTML export

HTML page exports now preserve device-specific opacity, font weight and text content alongside size, color and fill. Device values are restated so a tablet-only edit does not leak into mobile inheritance. Explicit zero opacity and empty text remain valid values.

Text layers and leaf labels use CSS-switched content variants for different device copy; inactive variants are hidden, and switching viewport widths does not require JavaScript. Copy is escaped as text, including angle brackets. Leaf-label typography uses the effective device values instead of being stuck at desktop inline styles. Standalone responsive HTML element exports include these rules too. This applies to the supported desktop/tablet/mobile HTML workflows; framework exporters remain separate paths.
