# Webworks AI design partner

Open **Ask AI** in the Webworks header, or **AI** in the left rail. The dock replaces the properties inspector while keeping the canvas visible on desktop. On phones it occupies the workspace; **View preview** opens the comparison canvas and **Back to chat** returns to the conversation.

The new implementation uses its own modules and `/webworks/assistant` API. It does not restore the retired multi-provider router, keyword layout recipes, or automatic editor mutations. Writer and Studio remain separate.

## Behavior

- Design/edit, creation, read-only review, questions and greetings share one model-backed conversation and the latest canvas context. There are no keyword-routed greeting responses or domain-specific layout recipes.
- The scope follows the selection unless the user chooses Whole page. A selection limits edits to those elements and descendants.
- The model proposes native text, rectangles, frames, ellipses and referenced images. It can search photos/brand marks, use local or owned cloud uploads, and crop or replace existing images. Existing imagery and full native subtrees can also be duplicated without rebuilding their data. Image generation, unrestricted browsing, imported-HTML editing and responsive-breakpoint mutations remain unavailable.
- All mutations require a validated preview and explicit Apply. The comparison preview paints a disposable snapshot through the native canvas renderer and uses the existing Forms renderer for controls. It never swaps live State; images, SVGs, typography, groups and effects use the same drawing path as the canvas. Discard keeps the current document.
- Removal uses a real `delete` operation with exact `deleteIds`. Preview lists the targeted layers and total removed-node count, including descendants. Apply removes nodes, layer-order entries, parent child references and affected prototype links, then clears deleted selections in the same undoable transaction. Locked/linked descendants and targets outside scope block the entire deletion. Active group-edit sessions must be finished first so temporary editing copies cannot restore a removed child. It never treats clearing text, hiding an element or writing a marker as deletion.
- A changed canvas or editing scope invalidates the proposal. Apply checks the original snapshot again and commits one normal undo entry. Locked and linked layers are protected. Native creation preserves existing layers unless the user explicitly enables page replacement; replacing the active page also removes its obsolete prototype links.
- Stop aborts the browser request, and a closed server connection aborts the upstream request. Requests also have deadlines. Errors never substitute template content.
- Conversation text and apply/discard/failure/stop outcomes are stored in this tab's session storage, separated by authenticated session and file. It is bounded to 40 messages; the latest 14 are sent as context. Unapplied proposals expire on reload. New conversation clears that file's current chat after confirmation.
- The server requires existing authentication and applies 40 generation requests and 80 draft reviews per user per hour through the shared rate-limit store. Tokens remain server-side.

## Draft review before Preview

Every editable proposal now receives a separate result review through `POST /webworks/assistant/review`. The browser prepares a disposable draft, compares it with the original scene, and sends the request, conversation, before/after layer context, bounded actual differences and available before/after images to the same configured model. The reviewer checks each requested outcome and whether unrelated content was preserved. Questions and read-only reviews do not trigger this extra pass.

Local checks flag new or worsened page overflow, container clipping, estimated text overflow, low contrast against known opaque solid backgrounds, and increased sibling overlaps. They include page-size and stacking changes. These findings are advisory: intentional overlaps, explicit offsets and unchanged pre-existing defects do not force an unsolicited redesign. Rich text, unknown backgrounds, image content, gradients and font metrics have limits; the UI does not label these heuristics a complete accessibility audit.

The model returns `ready`, `revise` or `unresolved`, with a list of requested outcomes and actual supplied layer IDs as evidence. Only `ready` with all outcomes met can expose Preview and Apply. The reviewer returns brief refinement instructions within a 2,048-token output budget. A separate generation request may prepare one complete correction **against the original snapshot**, then it is reviewed once more. The generation retains its full 8,192-token budget; the reviewer does not have to regenerate an entire page. That correction retains the original scope, locks, allowed operations and replacement permission; it cannot broaden selection or apply incrementally to the damaged draft. A failed correction, another revision request or an uncertain outcome produces an explanation without an applicable preview. This is separate from the existing one-attempt structural repair during initial generation.

Draft images use the native snapshot painter and existing Forms renderer, never a swap of live State. Before and proposed images are labeled and sent as actual image parts, at most two views of each scene (four images in a review). Images and draft data are not stored in chat history. With vision disabled or a partial capture/context, the review records its coverage; the collapsed review summary distinguishes layer-data checks from visual review. It lists the requested outcomes, remaining advisory findings, notes and whether the draft was refined. Model self-review reduces errors but does not guarantee correctness; the user still inspects Preview and chooses Apply.

Generation, refinement and each server review have separate 60-second deadlines. The browser allows up to 280 seconds for an editable transaction: generation, optional refinement, two possible reviews, three bounded image captures and up to two ten-second image-loading stages. This is an upper bound, not an intentional wait; generation failures stop the flow immediately. Questions/read-only searches allow up to 75 seconds, including optional image-result loading. The former 20-second draft-review limit could abort a valid correction prematurely, and the former 65-second overall limit did not account for subsequent reviews. These deadlines now come from one shared timing module. The UI shows the current stage and elapsed seconds during longer waits, and Stop remains available. Disconnection, identity changes and stale canvas/selection checks cover every stage. Apply replays the complete checked proposal and compares the final draft fingerprint with the reviewed draft before making one Undo entry. Review errors never modify the project.

Run `npm run test:webworks-review` for controlled review contracts, route boundaries, actual proposed-image pixels, original-based correction, scope protection, bounded revisions, Stop, staleness, deadline/progress reporting and one-step Undo/Redo. `npm run ai:check:review` is an opt-in real-provider check using a disposable scene: it intentionally includes an unrelated deletion, requires a complete correction preserving every other property, and reviews the corrected draft. It announces both review stages and the separate refinement stage, prints a waiting update every ten seconds, and identifies the exact failed stage, elapsed time and deadline. It uses the same per-review deadline as the server. That CLI check supplies layer data only and never saves a project. Provider usage applies; controlled tests here are not proof of live Gemini success. Extending a deadline prevents an early local cancellation; it does not establish that an unresponsive provider will recover.

Temporary provider failures identify whether generation, refinement or draft review failed. If refinement fails temporarily, **Retry draft refinement** retains the original draft and review instructions, retries only refinement, then reviews the result before Preview. A failed generation has no draft to recover. When generation succeeded but review fails temporarily, **Retry draft review** checks the existing draft again without another generation call or duplicate user message. A reported cooldown disables this action until it expires. The draft, allocated IDs, original context, original selection/scope and remaining one-correction budget are retained only in this tab's memory. A new request, conversation, file/session change or reload releases that recovery state; no draft/image bytes are saved to conversation storage. Canvas/selection/scope changes invalidate reuse. Stop still cancels a retry, and Preview/Apply remain unavailable until a review passes. Each manual review attempt consumes the existing review rate limit.

## Connect a model

Live checks require credentials in the environment where they run. Controlled tests in this workspace do not establish live-model quality or connectivity.

For an existing Neon AI Gateway, set its bare branch host in `NEON_AI_GATEWAY_BASE_URL`, its credential in `NEON_AI_GATEWAY_TOKEN`, and an enabled model ID in `WEBWORKS_AI_MODEL`. Use the gateway's `/v1/models` catalog to choose an enabled model; credentials and model availability depend on the connected account. The service sends chat completions to `<branch-host>/v1/chat/completions`.

Alternatively, set `WEBWORKS_AI_API_KEY`, `WEBWORKS_AI_BASE_URL` (defaults to `https://api.openai.com/v1`) and `WEBWORKS_AI_MODEL` for an OpenAI-compatible provider supporting JSON output. Restart the backend after configuration. The UI reports Not connected when the server lacks credentials/model configuration; it does not invent an operational status. Connected means configured, not a provider health guarantee.

The gateway is preferred when both configurations are present. Providers are selected once from configuration; failed requests never fall back to a different provider. The model receives the bounded conversation, request scope, page metadata, selection, hierarchy and up to 180 layer records. Context prioritizes selected objects, descendants, ancestors, named targets and nearby/visible content before other layers. Page-relative bounds, coordinate space, z-order, inherited locks, active-breakpoint appearance and truncation metadata help relate visual references to real IDs. The scene is bounded below the API's text budget. Other-page names provide context only. Image search and upload lookup use the explicit asset tool below; inventory metadata alone is not visual inspection.

## Asset search and native images

The model chooses when to call `search_assets`, with `source` set to `photos`, `logos` or `uploads` and a short `query`. It uses the existing More Library: subject search through Pixabay when PIXABAY_API_KEY is configured (with Openverse as an alternative), brand marks through Simple Icons, and authenticated upload lookup scoped to the current user. Empty or unusable Pixabay results now try Openverse, as do Pixabay errors; successful Pixabay matches retain precedence. A blocked/unreadable alternative is a search failure, not an empty result list. Local Assets inventory is also available. There are no subject keyword recipes or fabricated image URLs. Brand marks are the Simple Icons artwork; they are not guaranteed to be official multicolor logos.

For a request to browse or choose images before an edit, the model sets `presentation: "choices"` on the tool. The host returns the verified results directly as a gallery reply, without a post-search model call. This mode works for any subject/source and does not infer intent from keywords. For a search needed within a design proposal, omitted presentation or `"context"` retains the existing model continuation with tool results. A choices search that fails or returns no results reports that outcome directly, naming the source and exact query rather than implying no suitable images exist anywhere; an inline search returns the limitation to the model. Provider instructions distinguish new stock photos from existing uploads and ask for concrete subject terms without layout directions. Each search has an 18-second budget (including source fallback and upload lookup) within the unchanged 60-second generation deadline. Parent cancellation stops the lookup; a stalled lookup cannot hold the request until the overall deadline. Browsing, native creation and property editing are available on Desktop, Tablet and Mobile.

A search-only reply shows up to six actual image thumbnails and source links without editing the page. A broken thumbnail does not discard other readable choices; the gallery reports omitted previews and follow-up references use the order actually displayed. If no preview loads, the UI reports the failure without offering a placeholder. Stop cancels loading without displaying a late partial gallery. **Use image** starts an explicit Design & edit request for that exact result, retaining the current editing scope and requiring Preview/Apply. Signed result metadata remains available within the current tab/conversation for follow-up requests, so selecting a result does not search for a different picture. The latest displayed result order is also supplied for follow-ups such as “use the first photo.” Reload, a new conversation or a file/session change clears this result inventory; receipts expire after an hour. Expired/invalid results ask for a fresh search rather than silently substituting an image.

Searches return at most eight results, with a total of three tool calls and 24 server catalog records within the original generation deadline. Records carry user-bound, one-hour signed receipts; the model sees IDs, names, dimensions and source/license metadata, not receipt proofs or storage URLs. Review verifies the receipts again. Configured `JWT_SECRET` (or optional `WEBWORKS_ASSET_SIGNING_KEY`) provides a stable, separately derived signing key across instances; development without one uses a process-local key, so restarting invalidates old search receipts. Another user's receipt or modified source record is rejected. The owned image-file endpoint verifies authentication/ownership before reading storage, including S3; it avoids requiring a public storage URL or cross-origin image access.

Native image properties are `assetId`, `alt`, `imageFit` (`cover`, `contain`, `fill`, `none`) and `imageOffsetX/Y` (0–100). New images also require x/y/width/height. `assetId` must come from a returned catalog record or the current local inventory (`local:<id>`); raw `src`, arbitrary URLs and SVG code are not accepted in model proposals. Image replacement uses an edit to an existing image, preserving its geometry. Crop/fit edits retain the original pixels. Scope, locks, batches and replacement permission remain enforced by the shared planner.

When a page-level image overlaps a frame that already owns text, automatic responsive layout now considers the image and the frame's existing children together. Copy and imagery can stack or share a row as space permits, and following sections clear the expanded frame. The derived layout preserves desktop geometry and layer ownership. Explicit device overrides still take precedence; use **Reset selection to auto-fit** on an affected selection to remove an unwanted override. Regression coverage checks tablet/mobile bounds and non-overlap in native layout and standalone HTML export.

The browser resolves at most six distinct referenced images per proposal. Images load before draft preparation and visual review, with a ten-second bound, four-megabyte remote-file limit, a maximum 1536-pixel edge and at most 750,000 characters of embedded image data per prepared source. Decoding/rasterization makes images self-contained; SVG/animated uploads become static native images and transparent artwork is preserved. Small vector marks rasterize at a 1024-pixel edge for clear logo placement. Missing, denied, broken or undecodable images block Preview instead of producing a placeholder. These are image nodes: users can move, resize, crop, replace and undo them; original SVG vector paths are not imported as editable vectors.

The collapsed **Images and sources** section shows the selected images, credits and available source links. Source/license metadata stays on native image nodes. HTML/React ZIP export extracts the actual bytes into standalone image files and adds `IMAGE-SOURCES.txt`, while retaining the existing separate HTML/CSS/JS output. Preview and Apply use the same resolved image bindings and checked draft fingerprint. No library/document write occurs during search or image preparation; Apply adds the draft as one Undo entry. Review retries retain the already loaded bindings and IDs.

Run `npm run test:webworks-assets` for controlled model/tool contracts, owned-file reads, actual uploaded/photo pixels, native image insertion/replacement, Undo/Redo, image-loading failures and clean export with source credits. `npm run ai:check:assets` is opt-in and uses the configured real provider to search for a Google mark and forest photograph and validate returned asset references. It does not save a project or claim to test browser image rendering. Live provider/network availability must be checked on the target machine; controlled tests are not proof of external search availability.

## Canvas vision and general understanding

For a vision-enabled provider, each request can include an overview and a detailed selection crop of the current canvas. Native graphics use the editor's actual paint functions, without viewport culling or hover chrome; a locally bundled, pinned html2canvas renderer composites DOM controls. Capture uses a detached clone and never changes selection, zoom or document state. Images are at most 1536 pixels on the longest side, with no more than two inline JPEG/PNG images per request. The server checks encoded size, actual image-header dimensions and metadata; it never fetches screenshot URLs. Binary image data is supplied as real Gemini image parts or OpenAI-compatible image content, separately from text metadata. Images are not saved in conversation storage.

Gemini canvas vision is enabled by default. Set `WEBWORKS_AI_VISION=1` only for an image-capable OpenAI-compatible model; those providers default to text-only. `WEBWORKS_AI_VISION=0` disables image input. Capture failure, inaccessible images and imported HTML are reported as visual-unavailable context; embedded content can produce a partial view. Imported HTML also supplies a bounded text summary with scripts/styles removed. The assistant is instructed to distinguish visual assessment from layer-data-only reasoning, and the response's server-authored `contextUsed` reports what was supplied.

The prompt uses the user's intent, current canvas and conversation to interpret follow-ups, spatial references and broad design briefs. It declares the actual native editing capabilities and missing tools rather than pretending that imagery, browsing, publishing or arbitrary code execution is available. Vision improves perception; it does not add those action capabilities or guarantee a particular model's design quality. Previews, scope/lock checks and explicit Apply remain required.

## Verification

`npm run test:webworks-assistant` runs pure scene/visual/proposal/provider/deletion tests and a browser flow against controlled responses. It checks selection-aware context budgets, hierarchy and coordinates, image validation/transport, visual retention during correction, scope/lock enforcement, model-backed conversation, preview/apply/undo, discard, review, stale previews, cancellation, restoration and responsive layouts. Browser checks decode an actual captured image and verify a painted canvas color at its expected coordinates, while proving the document and zoom remain unchanged. Deletion checks cover nested and ID-reference children, protected descendants, link cleanup, export, Discard, and one-step Undo/Redo restoring the complete graph and selection. These checks do not assess live-model design quality.

## Direct Gemini connection

Set `GEMINI_API_KEY` in the backend `.env` and restart the server. `GEMINI_MODEL` is optional and defaults to `gemini-3.8-flash`; set it to an enabled Gemini model ID when needed. Gemini requests use Google’s native Interactions API with JSON output, `store: false`, and low thinking effort. The protocol follows https://aistudio.google.com/api-reference/interactions-api. Generic OpenAI-compatible providers retain their own request format. Neon configuration takes precedence, followed by an explicit `WEBWORKS_AI_API_KEY`, then Gemini. The default OpenAI base URL in `.env.example` does not redirect Gemini credentials to OpenAI. Keys remain server-side and are never returned by the status endpoint.

Connection status starts as Configured when credentials exist and becomes Connected after a successful provider response. Its title states whether a canvas image, partial view or only layer data was supplied. Provider failures distinguish rejected keys, denied permissions, unavailable models, quota/rate limits and unsupported request settings without returning raw provider messages or keys.

Gemini requests use low reasoning effort. Ask replies have a 1,024-token output budget, reviews 2,048, and design plans 8,192; the 60-second server deadline and proposal validation still apply. Actual provider response times depend on Google and project quota.

## Live connection check

Run `npm run ai:check` from the project root. This opt-in check reads that project’s `.env` and checks a real reply, selected-button edit, exact-layer deletion and disposable composition. The deletion check requires operation `delete` and verifies the node is absent from the proposed draft while every other property remains intact; a copy/style patch cannot pass. When vision is enabled, it also asks the model to identify the color of an image-only fixture with no layer-color hints. The fixture and sample brief are regression tests, not production design recipes. Each check makes a real provider request; structural correction or transient retries can add calls under the same deadline. The script prints timings and redacted errors, never the key. It does not save or alter an existing project. Provider token usage applies. This check requires a working local provider credential; the ordinary unit/browser suite uses controlled responses and is not evidence of live connectivity.

Direct Gemini uses `GEMINI_MODEL`, accepts the older `GEMINI_AI_MODEL` alias, and defaults to `gemini-3.8-flash`. It no longer inherits a model name from a separately configured OpenAI provider. The native API request pins `Api-Revision: 2026-05-20`, reads final `model_output` text only, and rejects incomplete interactions. Explicit HTTP 502/503/504 responses allow at most three total attempts under the original cancellation deadline, using the identical model/provider/request. Retries wait roughly one then two seconds with small jitter, honoring a longer `Retry-After` header (seconds or HTTP date) or Google RPC `RetryInfo` delay. A requested wait over 30 seconds is reported without retrying early. Authentication, settings, missing-model and quota failures are not automatically retried. Exhausted transient failures carry a safe cooldown and stage to the UI; raw provider diagnostics and credentials remain private. These steps improve recovery from brief failures but cannot guarantee Google availability.

Gemini uses JSON mode with `response_format: { type: "text", mime_type: "application/json" }`. No editor-specific `schema` is sent. The combined-action schema duplicated the recursive layer definitions and introduced a provider grammar-compilation risk (HTTP 400). JSON mode keeps that compilation independent of the editor's growing operation toolkit. The same format was used by the earlier native Interactions integration.

The response contract still uses `kind`, `message` and `operation`, with operation-specific payloads and empty unused root arrays. The prompt and server-authored capability manifest describe available operations. The shared local validator enforces the actual contract, including edit property types/ranges, unique edit IDs, new-layer geometry, action options, batch limits and result references. The service also checks every proposed operation, including batch steps, against the current scope's permitted operations before returning it. Read-only tasks, imported HTML and unsupported breakpoints reject edit proposals immediately. Replacement still requires explicit whole-page permission.

Parsing accepts a complete JSON object, one JSON object wrapped in explanatory text or a Markdown fence, a leading BOM, and an object encoded once as a JSON string. Formatting wrappers are removed losslessly. Multiple candidate objects, empty output, malformed JSON and truncated output remain rejected as drafts. Only final model output is parsed, never thought content. Malformed/empty JSON, an invalid response envelope or an explicit incomplete/output-length response can trigger one complete regenerated response against the original request, context, images and verified asset results. No fragment is patched, completed with guessed brackets or previewed. Generation shares this one correction budget with structural validation; JSON followed by invalid properties (or the reverse) cannot create another retry loop. Review has one format correction within its own existing deadline, followed by the same evidence/scope/correction checks. Authentication/provider errors, read-only violations, unsupported evidence and out-of-scope edits do not become format retries. Every proposal still receives snapshot, scope and lock validation in the browser and requires Apply. There is no provider/model switch or repeat loop for HTTP 400; local `ai:check` commands preserve redacted rejection diagnostics for other settings errors.

`npm run test:webworks-json` exercises malformed full-page compositions, a shared repair limit, preserved source assets/images, cancellation and both provider protocols. Its browser fixture uses the reported school-page request through the actual backend parser with controlled provider responses, checks real preview pixels, Apply/Undo/Redo, and verifies that a second malformed response preserves the existing document. This is regression coverage, not proof of live model design quality.

The server and preview share structural validation: proposals need their matching nonempty payload. Edits, deletions, compositions and layer actions cannot mix their payloads; deletion lists must contain 1–120 unique existing IDs and cannot change page height. Container deletion includes all descendants and refuses to remove protected content. The snapshot validator resolves both nested objects and ID-reference children, preserving inherited scope and lock rules. Layer limits, scopes and locks are enforced locally; missing operations are never inferred. `ai:check` verifies that changing the button text preserves every other property and layer. For Google HTTP 400/422 failures, this disposable CLI check also prints the provider's rejection detail with the configured key redacted. That detail is non-enumerable and is never sent to the editor's HTTP response.

New layer properties require `x`, `y`, `width` and `height` in the shared local validator, including nested children. Existing-layer patches remain partial so a text edit does not need geometry. The shared validator checks every new layer's dimensions, property ranges, type, nesting and layer count on the server before a composition reaches the editor, and again before creating its preview. It never guesses missing dimensions. The live composition check exercises this creation path and verifies that the source design remains intact.

An empty `children: []` is accepted on any supported layer and omitted when building a leaf; it contains no nested layers and does not require conversion into a frame. Nonempty children still require a frame. If an editable request returns a structurally invalid proposal, the service supplies the validation error and rejected draft as data for one corrective generation, using the same provider, model, context, scope and cancellation deadline. The correction must pass the same validator, then the usual preview/Apply checks. This shares the generation format-recovery budget described above. A second invalid proposal fails without changing the design. Read-only violations and provider request errors do not trigger structural correction.


## General layer actions

The model can request deterministic editing actions with exact existing IDs. The shared pure layer engine executes the same action in browser previews and Node validation; it does not run model-generated code. Apply reruns the action against the unchanged snapshot using the same allocated ID prefix, commits its draft and remapped links, and selects the resulting editable root in one Undo step. Undo/Redo includes selection, hierarchy, order and links.

```json
{
  "kind": "proposal",
  "message": "Align the selected layers to the left.",
  "operation": "align",
  "action": { "ids": ["card-a", "card-b"], "direction": "left", "reference": "selection" },
  "updates": [],
  "deleteIds": [],
  "elements": []
}
```

| Operation | Action options in addition to `ids` | Behavior |
| --- | --- | --- |
| `move` | `dx` and/or `dy` | Translate in page canvas pixels, including across rotated or mirrored ancestors. |
| `resize` | `width` and/or `height` | Resize one box; child sizes remain independent except when managed by auto layout. |
| `scale` | `factor`, optional `scaleAppearance` | Scale full subtrees around the selection's visual top-left; factor 2 doubles size. Appearance scales by default. |
| `align` | `direction`, optional `reference` | Directions: left, center-h, right, top, center-v, bottom. References: auto, artboard, selection. Uses rotated visual bounds. |
| `distribute` | `axis`: h or v | Equalize visual gaps across at least three independent targets, preserving the outer extent. |
| `duplicate` | Optional `dx`, `dy` | Copy existing layer graphs, media, metadata and interactions. Default offset is 20 pixels on each axis. Remap nested IDs, form names/references, slots, variant child overrides and copied prototype links. |
| `group` | Optional `label` | Wrap at least two sibling layers, retaining their IDs, stacking order and world pose. Place the wrapper at the frontmost selected position. |
| `ungroup` | None | Unwrap nonempty groups, preserving child IDs and world pose. Remove links whose targets disappear with the wrapper. |
| `reorder` | `direction`: front, back, forward, backward | Change the order within a shared parent; support root and nested layers. |
| `reparent` | `parentId` | Move into an editable frame, group, component or form-container. An empty string means the page. Preserve world pose outside auto layout; reject cycles and button containers. |

Use only the chosen action's options. `ids` must be a nonempty list of at most 120 unique existing IDs; copying is limited to 120 nodes including descendants. Ancestor/descendant targets collapse to their outermost roots so content is not transformed twice. A layer action cannot contain nonempty updates/elements/deleteIds, page-height changes or insertion placement. No-op proposals fail without adding history.

Ordinary `insert` also accepts `placement: "back"` to add a background behind existing content. Default insertion remains at the front. This placement does not grant arbitrary new image or code insertion.

Selected scope permits duplication/grouping results derived from selected source layers. It still protects unrelated layers and destinations: choose Whole page when a destination or affected auto-layout sibling lies outside scope. Locked or linked descendants and active group-edit sessions block actions that would affect them. Auto-layout owns child positions, so move/align/distribute of managed children are rejected with an explanation; reorder and reparent use the same `LayerLayout.layoutChildren` solver as the editor. All supported actions are available on Tablet/Mobile. Geometry changes use the active device; deletion, copying, grouping, ordering and reparenting change shared document structure. These actions work on the active page, either individually or in the combined proposals below. Referenced image insertion uses the asset tool described above.

Run `npm run test:webworks-actions` for controlled geometry/provider-contract tests and browser Preview → Apply → Undo/Redo checks. It works from PowerShell as well as Unix shells. `npm run ai:audit` now verifies all ten dedicated action drafts, a combined proposal and background insertion and exits 0 on success, 2 for missing coverage, or 1 for an audit error. These commands do not contact Gemini.

For real model verification, `npm run ai:check:actions` reads the local `.env` and makes ten independent requests against a disposable scene, one per action. It checks returned proposals and resulting geometry/content, prints timings, and never saves a project. Provider usage applies; configured credentials and model availability are required. This is separate from `npm run ai:check`, which retains its reply/vision/edit/delete/composition checks. Controlled tests alone do not establish live provider success.


## Combined proposals

A user request may combine copy/style edits, deletion, insertion and layer actions in one `batch` proposal. The model returns ordered steps; the shared planner builds a single disposable final draft. No intermediate step is committed, previewed as live State or saved to the project. A failure at any step rejects the entire proposal and reports its step number. Apply reruns the complete transaction against the unchanged snapshot/scope, then commits one history entry with nodes, hierarchy, order, links and selection.

```json
{
  "kind": "proposal",
  "message": "Preview the requested changes together.",
  "operation": "batch",
  "updates": [],
  "deleteIds": [],
  "elements": [],
  "steps": [
    { "operation": "edit", "updates": [{ "id": "existing-button", "props": { "text": "Login" } }] },
    { "operation": "delete", "deleteIds": ["unused-label"] },
    {
      "operation": "insert",
      "as": "panel",
      "elements": [{ "type": "frame", "props": { "x": 0, "y": 300, "width": 800, "height": 200 } }]
    },
    { "operation": "reparent", "action": { "ids": ["existing-button"], "parentId": "$panel" } }
  ]
}
```

Each step contains its operation and usual payload, optionally `as`; it has no `kind`, `message` or `title`. Omit unused step fields. Root batch arrays are empty, with no root action, height or placement. Steps cannot nest batches, return replies or replace a page. Explicit page replacement remains a separate proposal. Limits are 2–12 steps, 120 newly allocated nodes across the whole transaction (including copied descendants and temporary groups), and 360 total typed layer targets after reference expansion. Existing single-operation requests remain supported.

`as` binds a step's results under a unique, case-sensitive alias: 1–32 letters/digits/underscores/hyphens starting with a letter. Only later steps may use it:

- `$panel` expands to every result root in an ID list, or one root in a single-target field.
- `$copies:0` selects the first result root.
- `$panel:0/1` selects the second child of its first root; additional `/index` segments traverse the current draft hierarchy.

References are resolved only in `updates[].id`, `deleteIds`, `action.ids` and `action.parentId`. Text/style values remain literal. Insert aliases bind new roots; duplicate aliases bind copies; group aliases bind the wrapper; ungroup aliases bind promoted children. Edit and geometry/ordering/reparent aliases bind their targets. Deletion cannot define an alias. Missing, ambiguous, forward or stale references reject the transaction; the model never supplies generated IDs. Child indices refer to the current draft, including previous reordering/deletion.

Selected scope starts with the original selected layers and descendants. Later steps retain authority over those identities and structural results derived from them. Deleting the last selected layer never converts the remaining steps to Whole page. Ungrouping a selected container can be followed by edits to its surviving children. Inserting new compositions still needs Whole page, and every step retains lock, linked-layer, group-edit and destination checks.

Redundant no-op steps are skipped and excluded from the action count, but their existing targets can still define an alias. A transaction whose final design is unchanged is rejected without adding history, even if dictionary property order changed internally. The preview card shows the effective action count and explains that Undo restores the whole change; lists beyond six changes expand so every proposed change can be reviewed. Discard, cancellation, failure or a stale canvas/scope leave live data unchanged.

`npm run test:webworks-assistant-plan` includes offline mixed-proposal, reference, scope-lineage, budget, atomic-failure and server/browser parity checks. `npm run test:webworks-actions` also exercises an eight-step mixed proposal in the actual browser, including native preview, complete change-list expansion, Discard, Apply, copied links, one-step Undo/Redo, late failure and stale protection.

To test the configured real model locally, run `npm run ai:check:batch`. It reads the local `.env`, asks for a combined disposable navigation edit, validates the returned transaction and checks source immutability. It makes a real provider request (correction/retry may add calls), uses provider quota, and never saves a project. No live-model success is inferred from the offline suite.


## Font weights in AI proposals

The shared planner accepts numeric font weights from 100 to 900, including decimal weights for variable fonts. Absolute CSS forms such as `"700"`, `"bold"` (700), and `"normal"` (400) are normalized to numbers before creating native layers or applying edits. This also applies to nested compositions and batch steps. The provider response and current document are not mutated. Relative or inherited keywords (`bolder`, `lighter`, `inherit`), malformed values, and weights outside that range remain rejected; feedback specifies the expected range. Other numeric properties still require numbers.

The provider instructions request numeric weights. Equivalent CSS syntax does not consume a correction request, including when JSON regeneration has already used the one correction budget. The full-page browser regression checks normalized weights in the review context, Apply/Undo/Redo, and the computed text styles of the standalone HTML export. These controlled provider tests do not establish live Gemini behavior.

## JSON-mode regression coverage

`test-webworks-assistant-json-mode.js` exercises the reported button request (edit its label/colors, duplicate it at a specified offset, then relabel the copy). Its controlled provider rejects requests containing a response schema; the adapter must send JSON-only Interactions settings and validate the complete resulting draft. It additionally checks local rejection/correction of unsupported properties, illegal colors, selected-scope insertions, unauthorized replacement and read-only edits. Other provider HTTP 400 errors still fail once with a redacted local diagnostic. This is an adapter regression test, not a live Gemini acceptance check; run `npm run ai:check:batch` with the local configured credential to verify the real provider.


## Visible context and editable scope

The AI sees nearby layers to understand the design, but visibility does not grant permission to edit them. Each scene row now includes `inScope` and `editable`, and `editScope` lists the selected roots, editable IDs, context-only IDs and protected IDs. These permissions come from the actual request's scope and parent relationships; overlapping text, similar labels and geometric proximity do not make a sibling part of a selected button. Whole page retains the visual selection as a target hint while permitting other unlocked layers on that page.

The server recomputes this summary rather than trusting client-supplied permission flags. Before returning a proposal, it checks literal IDs against the supplied current scene, scope and inherited protection flags. A known out-of-scope target receives one correction request with the allowed IDs and an instruction to preserve all required changes or ask for broader scope. New result aliases retain the existing batch validation and are resolved against the full snapshot. Unknown/omitted targets and locked/linked/group-edit targets also receive bounded feedback; broader scope does not unlock them. This scene preflight is advisory: the full immutable snapshot validator remains authoritative at Preview and Apply.

If the model cannot resolve a genuine scope boundary after that correction, the service returns a clarification rather than an invalid preview. A reply may contain `scopeSuggestion: "page"` for an editable selected-scope request. The UI offers **Use Whole page and retry**. That button changes the visible scope and resends the same request only when the user clicks it; it never grants page replacement or applies a proposal. A changed canvas, selection, request type or identity prevents the old retry from running against an unexpected scene. A valid retry still requires a new preview and Apply.

The browser also preflights targets before displaying a model's proposed-change message, so an older or mocked server cannot display a misleading promise to change inaccessible layers. Scope summaries participate in the existing 170,000-character context budget and are recomputed when rows are trimmed.

`test-webworks-assistant-scope.js` covers an overlapping button shape and a separate text label, permissions for actual descendants, forged flags, inherited locks, scope-preserving correction, clarification and context budgets. The browser scope fixture verifies the explicit Whole page retry, no mutation before Apply, no replacement permission, atomic Undo, and stale-retry protection. These are controlled tests; they do not establish live-model behavior on a user's project.


## AI creation and editing on Tablet and Mobile

The active device supplies the AI context, dimensions, before/after preview and result review. Property edits use the same device-specific routing as the inspector: position, size, font size/weight, copy, fill, text color, opacity, rotation and wrap become overrides for the current device. Desktop values and other devices' overrides are preserved. Other properties, including image sources, remain shared as in the editor. New layers and explicit whole-page replacements change shared document structure; their authored layout is pinned for the active device. Deletion, duplication, grouping, ungrouping, ordering and reparenting are shared document changes on every device. Move, resize, alignment and distribution use the active layout. Batches retain one reviewed Apply and Undo.

The planner works from an immutable resolved device scene, merges validated changes into native responsive data, and resolves the resulting draft before review. Apply repeats that computation, checks the reviewed fingerprint and creates one Undo entry. Imported HTML remains conversation/review-only. Selected scope, locks, explicit replacement permission, stale-canvas guards and cancellation remain enforced.

The asset browser suite also exercises hospital-login creation on Tablet/Mobile, nested device-only copy/color edits, source preservation, reviewed preview, standalone HTML and Undo/Redo with controlled provider replies. HTML supports device-specific copy; React export retains its existing limitation for responsive text overrides. These checks do not establish live Gemini design quality.


## Manually editing generated frame contents

Double-click a native frame with children, or choose **Edit frame contents** from its Layers row. Its children become ordinary selectable editing targets for text, style, movement and resizing. Double-click a nested frame to go deeper; press Escape to finish, including when a property field has focus. Locked and linked containers remain protected. Tablet/Mobile edits preserve desktop values for device-specific properties. Frame bounds and layer ownership are retained.

Empty frames remain selected instead of opening a blank text editor. Inline text editing starts from the visible device copy and appears above the canvas; only the canvas text is suppressed while fills, gradients, borders and shadows remain painted. Escape restores the original copy without rewriting the document. Frame-content editing refuses to hide contents when usable child hit targets cannot be prepared. The visibility regression checks the live canvas on Desktop, Tablet and Mobile, plus inline commit/Undo/Redo and content-edit selection.

Editing uses temporary selection proxies. Save/history capture materializes their changes into the original native child records; temporary IDs and editing flags are excluded. Undo/Redo, changing pages/devices, opening AI and exporting finish or restore the edit session safely. Responsive child copies are pruned on shared deletions and rebound to the new native IDs on duplication, preventing ghost or detached contents.

`test-webworks-device-actions.js` covers device geometry, shared structure, batch aliases, scope/locks, link cleanup, copied IDs, ghost removal and rotated frame edits. The asset browser suite also covers real frame double-clicks and Layers controls, nested manual edits, property input, saving while editing, Undo/Redo, and multi-action transactions on Tablet/Mobile. Provider replies are controlled in these browser checks.
