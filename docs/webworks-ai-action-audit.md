# Webworks AI editing action audit

Audited 17 November 2026 against the deletion-support baseline `8dd7c2e`.
This audits the general editing toolkit. It does not add new operations or change saved designs.

## Finding

The editor has a richer editing engine than the AI can access. The AI currently emits property patches, deletions, primitive insertions and explicitly permitted page replacement. It cannot call the editor's duplication, grouping, stacking or reparenting commands. Better canvas context alone cannot close those gaps.

The server advertises `edit`, `delete`, `insert` in whole-page scope; selected scope advertises `edit`, `delete`. Whole-page replacement is added only with explicit replacement permission. The Gemini response schema agrees with that operation list.

| Action | AI support | Observed limitation | Existing editor implementation |
| --- | --- | --- | --- |
| Move | Partial | Selected-layer `x`/`y` edits work. The planner applies exact patches; it does not calculate a shared translation or resolve world/local geometry for the model. | `Canvas.nudgeSelection` |
| Resize / scale | Partial | Width/height patches work. Doubling a frame's size leaves its child's width and font size unchanged. Ordinary resizing is supported; proportional subtree scaling needs separate calculations. | `Canvas.scaleSelection`, canvas resize handlers |
| Align | Partial | Multiple layers can receive equal coordinates. The model must calculate coordinates itself, including rotation, reference bounds and parent coordinate spaces. | `Canvas.align` |
| Distribute | Partial | Equal spacing can be expressed as numeric edits, but there is no deterministic gap/distribution command. | `Canvas.distribute` |
| Duplicate | Unavailable as an operation | `duplicate` is rejected. Rebuilding primitives through insertion cannot duplicate arbitrary images, interactions, forms or metadata; inserting an image is rejected. Selected scope cannot insert. | `State.duplicateElements`, `State.insertCopies` |
| Group / ungroup | Unavailable as operations | Both operation names are rejected. Creating a new frame cannot wrap existing layers. Deleting a container removes its descendants, so deletion cannot implement ungrouping. | `State.groupElements`, `State.ungroupElements` |
| Reorder | Unavailable as an operation | A `zIndex` patch is rejected. New roots always append to the front of the stack. There is no insertion-position or send-back command. | `State.reorderLayer`, `State.moveToFront`, `State.moveToBack`, `AutoLayout.reorderChild` |
| Reparent | Unavailable as an operation | A `parentId` patch is rejected. Neither the schema nor planner provides a way to move an existing layer into or out of a container. | `AutoLayout.reparent` |

“Partial” means an action can be expressed through numeric edits in simple cases. It does not mean the model reliably performs the equivalent native command for every hierarchy or rotation.

## Concrete reproductions

The offline audit uses the actual provider-request builder and shared proposal planner, with a stubbed provider and disposable layer snapshots:

1. Move selected heading from `(40, 40)` to `(120, 90)`: accepted, source snapshot preserved.
2. Resize frame from `400 × 240` to `800 × 480`: accepted. Nested text remains `200` pixels wide with a `24` pixel font; this is resizing, not proportional scaling.
3. Align heading and image by supplying `x: 100` for each: accepted.
4. Supply three positions calculated to produce equal 40 pixel gaps: accepted. The audit supplies the arithmetic; the planner does not solve it.
5. Request `duplicate`, `group` or `ungroup`: rejected as an unsupported operation.
6. Patch `zIndex` or `parentId`: rejected as an unsupported property.
7. Insert an opaque page-size rectangle labelled Background: accepted, but its ID is last in the order array, in front of the existing heading, frame and image. The planner has no way to request insertion behind them. The array-order result is verified; this audit does not claim a live model produced that exact proposal.
8. Attempt to reconstruct an image through `insert`: rejected as an unsupported layer type.

The background case is the most immediate visible consequence: adding a background can obscure existing work. Whole-page replacement would require permission and rebuilding content; it is not a proper substitute for changing stacking order.

## Native engine verification

Existing isolated browser checks passed for:

- Alignment and distribution: artboard reference, effective mobile geometry, rotation, locks, no-op history and Undo/Redo.
- Copying: multiple roots, nested IDs and metadata, form/interaction reference remapping, repeated offsets and Undo/Redo.
- Scaling: rotated geometry, nested content, optional appearance scaling, locked layers, dirty state and Undo/Redo.
- Reparenting: actual layer drag, rotated world-position/style preservation, Move out, locks, cycle prevention, stack layout and atomic Undo.

The isolated State history check also passed grouping and duplication selection restoration. These checks establish that native implementations are available to build on; they do not establish that the AI can invoke them.

## Recommended implementation order

1. Expose deterministic reorder and reparent operations, with explicit target IDs, parent IDs and insertion positions. Preserve world pose when moving between containers; validate cycles, scope and locks.
2. Expose duplication and group/ungroup using full native layer graphs. Remap internal IDs and references; preserve metadata and interactions. Never approximate duplication by asking the model to rewrite the original content.
3. Add translate, resize/scale, alignment and distribution operations with explicit reference/axis/options. Let the editor's geometry code calculate results instead of requiring model arithmetic.

Use the same operation semantics in preview and Apply. Native commands currently mutate live State and history; calling them directly during preview would break preview isolation. Extract or adapt them to work on a disposable draft, then commit a validated result as one undoable change. Keep current permission, scope, lock and stale-snapshot checks.

## Reproduce locally

```sh
npm run ai:audit
```

No key, server or `.env` is needed. The audit prints observed coverage and returns **2 while the documented gaps remain**, **1 for a probe error**. It is deliberately separate from normal regression tests and is not a live provider readiness check. Reassess the probes when adding new protocol operations; unsupported-operation checks alone do not validate a future command's behavior.

Native checks used:

```sh
WEBWORKS_ALIGNMENT_ONLY=1 node scripts/test-webworks-shell.js
WEBWORKS_COPY_ONLY=1 node scripts/test-webworks-shell.js
WEBWORKS_SCALE_ONLY=1 node scripts/test-webworks-shell.js
WEBWORKS_NESTING_ONLY=1 node scripts/test-webworks-shell.js
node scripts/test-history-selection.js
```

No live Gemini requests were made during this audit. Desktop-only base editing and imported-HTML read-only behavior are existing restrictions, not failures reproduced here. Combined proposals and external asset tools remain separate follow-up work.

## Sources

- [Proposal validation and draft preparation](../js/webworks-assistant-plan.js)
- [Provider schema, instructions and capability manifest](../src/lib/webworksAssistant.js)
- [Preview and Apply lifecycle](../js/webworks-assistant.js)
- [Native geometry commands](../js/canvas.js)
- [Native copying, grouping and stacking](../js/state.js)
- [Native reparenting and layout](../js/autolayout.js)
- [Repeatable offline probes](../scripts/audit-webworks-ai-actions.js)
