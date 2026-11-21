# Webworks AI action coverage

Updated 21 November 2026. The gaps recorded in the original audit at `3bd07bb` are now connected through dedicated operations, an isolated draft engine, JSON-mode provider requests, the capability manifest, and the editor's Apply/Undo flow.

| Action | Current support |
| --- | --- |
| Move | Page-space translation with local-coordinate conversion through rotated and mirrored containers. |
| Resize / scale | Separate box-resize and subtree-scale actions; scaling can include typography and appearance. |
| Align | Deterministic visual-bounds alignment against selection or artboard. |
| Distribute | Equal visual gaps across three or more targets. |
| Duplicate | Full existing layer data, media and metadata; new IDs and remapped internal references/links. |
| Group / ungroup | Stable child IDs and preserved world pose; undoable hierarchy changes. |
| Reorder | Front/back/one-step changes for root or nested siblings. |
| Reparent | Move into/out of containers; preserve world pose or use destination auto layout. |
| Combined changes | Ordered mixed operations, result aliases and one atomic final draft/Undo step. |
| Add background | `insert` with `placement: "back"` puts new content behind existing layers. |
| Images and assets | Model-directed photo/brand/upload lookup, native insertion, fit/crop and selected image replacement using verified result IDs. |

The model chooses the action and exact targets. Deterministic code calculates the result; it does not rely on the model rewriting an image, fabricating a duplicate or calculating all geometry as individual patches.

## Verification

- `npm run ai:audit`: exercises the actual JSON-mode request format and advertised capabilities and disposable action drafts without network calls or `.env`.
- `npm run test:webworks-assistant-plan`: existing edit/context/delete regressions plus new geometry, hierarchy, copying, reference-remapping, scope/lock, auto-layout and browser/server parity checks.
- `npm run test:webworks-actions`: additionally exercises all ten actions through actual browser proposals, native preview pixels, Apply, Discard, stale-preview protection and one-step Undo/Redo.
- `npm run test:webworks-review`: checks pre-preview review, actual draft-image pixels, unintended-change correction against the original scene, bounded revisions, cancellation/staleness, original-scope enforcement, intentional overlap and one-step Apply/Undo/Redo. Provider replies are controlled fixtures.
- `npm run test:webworks-assets`: checks tool execution, owner-bound result receipts/upload reads, actual image pixels, search-result selection, native image insertion/replacement, one-step Undo/Redo, export position and standalone files/source credits. Provider responses and image-search results are controlled fixtures.
- Existing native layout/copy/scale/nesting browser checks guard the shared layout extraction and editor behavior.

The new preview uses the live canvas drawing code with a supplied snapshot, without swapping State. Forms use their existing DOM renderer. A separate model review compares requested outcomes against actual before/after scene data, differences and available images, with at most one corrected draft before Preview. Apply reruns validation against the original fingerprint and scope and verifies the reviewed draft fingerprint before committing. Advisory geometry/contrast findings have partial coverage and do not guarantee design quality.

The audit exits 0 for verified drafts, 2 for missing operations, 1 for a probe error. It is an offline capability check, not evidence that a live provider generated a valid proposal. To test the real configured model locally, run `npm run ai:check:actions` for ten individual actions, or `npm run ai:check:batch` for one combined transaction. Both use disposable scenes and never save a project.

`npm run ai:check:review` separately verifies that the configured model detects and corrects an unintended deletion, then approves the corrected disposable draft. It is a layer-data test; browser fixtures test the actual image path. No live-provider result is claimed from offline tests.

The CLI now names each running stage and reports its real elapsed time/deadline, with waiting updates every ten seconds. Reviews share the server's 60-second budget; the previous review command actually stopped at 20 seconds while incorrectly reporting 60. Browser edit transactions also account for generation plus both reviews rather than sharing a generation-only deadline. Controlled tests simulate a response beyond the former cutoff, enforce a hard timeout, and check response-body cancellation and redaction. Longer budgets do not prove provider availability.

Transient HTTP 502/503/504 handling now spaces at most three identical provider attempts and honors `Retry-After`/Google RPC cooldowns within the existing deadline. Error responses identify generation versus review. When only review failed temporarily, the browser retains one disposable draft for an explicit review retry, preserving IDs, scope and the remaining correction budget. Tests verify no extra generation or Apply, cooldowns, stale/scope protection, Stop, and one-step Undo after recovery. Changing the document/session or starting another request discards recovery state. Persistent provider outages remain external failures; no provider/model fallback is performed.

Asset tools reuse Openverse subject search, Simple Icons and the current user's uploads. Search-only replies can show results; choosing one starts a scoped proposal for its exact ID. New imagery is loaded into self-contained raster data before visual review, while source/license metadata stays with the native node and exports in `IMAGE-SOURCES.txt`. Arbitrary model URLs/SVG code are rejected; image generation and responsive-breakpoint editing remain outside this change. `npm run ai:check:assets` provides opt-in real provider/catalog reference checks. This workspace's attempted live media test encountered an external connection refusal, so external search availability has not been established here.

Malformed model JSON now gets one complete format regeneration, sharing the original generation structural-correction budget and deadline. The request, history, scope, images and available asset references remain intact. Truncated output is never patched into a draft. `npm run test:webworks-json` includes the reported full school-page request through the real parser with controlled model responses, valid native preview pixels, one-step Apply/Undo/Redo and failure without mutation when regeneration is also malformed. Provider/auth failures and read-only violations are not JSON retries; no editor schema or model fallback was introduced.

## Boundaries

Changes require Preview and Apply. Visible context layers are explicitly marked separately from editable targets. Known scope mismatches are checked before returning a proposal; a broader-scope retry requires a user click and never grants replacement permission. Locks, linked content, group-edit sessions, selected scope and stale snapshots remain protected. A selected action cannot modify unrelated auto-layout siblings or an out-of-scope destination; choose Whole page for those requests. Auto-layout controls managed child positions, so reorder/reparent are supported there while direct move/align/distribute are refused. Resize changes box dimensions; scale changes subtree geometry. Desktop base edits only; imported HTML remains review-only. Proposals can contain one operation or a bounded ordered batch. All batch steps retain the original scope, locks and preview isolation. External asset tools remain separate work.

See [the action protocol and options](webworks-assistant.md#general-layer-actions).
