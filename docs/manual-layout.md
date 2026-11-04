# Manual stacks and containers

Select at least two unlocked, top-level elements and press **Shift+A**, or use **Create stack** in the alignment tools. This makes a frame with real nested children and enables Auto layout. The operation is one undo step. Elements are ordered by their visual position along the inferred row/column axis.

With the new frame selected, use the Auto layout section of the properties inspector:

- Horizontal, Vertical or Wrap sets the flow direction.
- Gap and four-sided padding control spacing.
- Fixed keeps the frame dimensions; Hug sizes it to its visible children. For Wrap, Hug retains the width constraint and grows the height to fit rows.
- Child Fixed and Fill settings control main-axis space; Stretch fills the cross-axis. Existing Hug settings remain available.
- Packed, Space between and the justify/alignment settings position children.
- Child order controls move children earlier or later in the stack.

The numeric child geometry is refreshed on container edits/resizing and element notifications, so the 2D canvas, nested hit targets and flex HTML export use consistent positions. Disabling auto layout retains the calculated child positions as freehand positions. Hidden children do not consume layout space. Locked selections cannot be wrapped.

This update covers stacks and true nesting when wrapping a selection. It does not add CSS Grid or drag-to-reparent existing nested layers; those remain separate manual-workflow improvements.

Validation: `npm run test:manual-layout` checks the solver and real browser shortcut, nesting, reading order, fill sizing, padding/gap, exported positions, wrap height and undo.
