# More AI canvas actions

Chat now calls `AICanvasAgent` before the legacy keyword router. The model receives the active page, nested element IDs and geometry, styles, selection, conversation, recent successful targets, and recent design signatures. Selection is optional. Empty-page context is explicit and stale target IDs are excluded from recent results. If the model invents an edit target on an empty page, a bounded plan repair asks it to create the requested content (or clarify a genuinely undefined goal). Full compositions normalize declared parent dependencies before construction. The same route handles the Design with AI and Different design controls; screenshot reconstruction retains its dedicated vision path.

The model returns a validated JSON plan with `mode` (`chat`, `clarify`, `edit`, or `design`) and tool actions. Available actions create, update, move, and nest native elements, change page background, replace the active page with a new composition, and search More Library. Buttons are editable frames containing text. The executor translates anchors into page or parent coordinates and preserves actual parent/child relationships. It resolves unique IDs, exact labels/text, or the recent target and asks for clarification when a reference is missing or ambiguous.

Live HTML supports background, element/style/text updates, creation, movement, and nesting through selectors. Edits operate on a detached DOM and preserve the existing document. A new full-page composition is native editable canvas content. Other pages are not replaced. The planner's current tool set targets the active page; multi-page site generation and screenshot reconstruction remain separate workflows.

Plans are staged on a copy. Locked layers, invalid properties, bad geometry, unsafe URL schemes, nesting cycles, and ambiguous targets prevent any commit. New images must load before committing, and Library credits are retained. If the page changes while the request or photo loading is pending, the plan is discarded. One history entry covers the whole edit. The executor checks the rendered state against an immutable expected result and rolls back if they differ. Requested text ink is preserved instead of silently changed by automatic contrast repair.

Successful edit reports are generated from verified tool receipts, not the model's past-tense claims. Provider, validation, or resource errors leave the prior canvas in place. Undo/redo uses the editor's normal history and saving uses normal dirty state.

## Incomplete-plan recovery

Complete flat element lists and nested child trees are normalized into native tool actions. The common CSS `color` property is normalized to foreground `textColor` for creation and updates; explicit `textColor` takes precedence and `fill` retains background semantics. Aliases pass the normal color validation. Library search uses the same app origin as the shared Library UI. Failed or empty searches return availability feedback to the planner so it can finish with existing assets, typography and shapes instead of aborting the entire request. Final plan failures include their validation reason for troubleshooting. Canvas requests opt into provider JSON output mode (Gemini response MIME type; Cloudflare/Groq response format). Cloudflare structured response objects are serialized and completion/truncation metadata is forwarded. Parsing accepts complete JSON inside Markdown or commentary using balanced delimiters; it never fills in truncated content. Malformed JSON, missing actions, output truncation, and invalid plan properties receive up to two model repair requests with validation feedback. Partial plans never reach the canvas. Provider failures, locked objects, and ambiguous targets still stop without changing the page. Provider completion metadata identifies output truncation; the Groq response ceiling now matches the agent’s 8192-token request.

Login designs can use native email/password inputs and textareas. Nested form controls mount in the live canvas alongside the 2D overlay and export as HTML controls. This creates the editable interface; connecting authentication still requires an application backend.

## Freestyle design

The model chooses the composition rather than cycling through `RECIPES`, `REDESIGN_LAYOUTS`, or template fallback pages. Its prompt includes recent geometry, the brief, available assets, and a unique request nonce. Structural signatures ignore wording and colors. A candidate that substantially repeats the current/recent structure is sent back for a different composition, up to three rejected candidates. If the model continues to repeat itself, the existing design is kept and an error is reported. This bounds requests without introducing a fixed design cycle. It cannot guarantee artistic quality from a particular model.

## Verification

- `npm run test:ai-agent`: isolated validation, follow-up references, atomic failure, stale work, verification rollback, and repetition tests; actual browser chat/edit/undo, text paint, Library resources, and HTML checks.
- `npm run test:ai-workspace`: chat UI, conversation continuity, mobile view switching, and normal editor transitions.
- `node scripts/test-ai-memory.js` and `node scripts/test-ai-design.js`: existing memory and design checks.

Browser/model regression tests use controlled AI responses. Evaluate creative quality against the configured live provider using several briefs and repeated redesign requests; a passing fixture verifies execution and repetition protection, not subjective model quality.

## Section generation

For substantial pages the planner can return a `compose` outline (2–8 named sections with heights and goals, shared style, width, and background). Each section receives the original brief, entire outline, shared style, available assets and names of completed sections. It returns one compact native composition in section-local coordinates. Each section is validated independently and may receive one repair. No section changes the live canvas during generation. Status messages report building and validated section counts. The final page nests the validated sections in vertically arranged frames, checks all normal resource/staleness/repetition rules, and commits in one undo step. Existing single-screen design and small-edit plans remain supported. Section generation does not bypass provider quotas or guarantee live-model quality.

## Design assistance

Design tools shows Suggest improvements and Finish this page when the canvas contains work. Review requests carry a read-only workflow; edit responses are rejected and repaired instead of applied. Completion requests include observed palette/font/type-scale evidence and accept only additions and page-height growth. Existing native layer properties and hierarchy are checked before commit; HTML completion checks original element attributes and text. A failed preservation check leaves the canvas untouched. Successful completion uses normal verification, saving and a single undo step. These actions request model suggestions/completion on demand; they do not run or consume AI quota during ordinary manual editing.
