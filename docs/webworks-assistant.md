# Webworks AI design partner

Open **Ask AI** in the Webworks header, or **AI** in the left rail. The dock replaces the properties inspector while keeping the canvas visible on desktop. On phones it occupies the workspace; **View preview** opens the comparison canvas and **Back to chat** returns to the conversation.

The new implementation uses its own modules and `/webworks/assistant` API. It does not restore the retired multi-provider router, keyword layout recipes, or automatic editor mutations. Writer and Studio remain separate.

## Behavior

- Design/edit, creation, read-only review, questions and greetings share one model-backed conversation and the latest canvas context. There are no keyword-routed greeting responses or domain-specific layout recipes.
- The scope follows the selection unless the user chooses Whole page. A selection limits edits to those elements and descendants.
- The model proposes native text, rectangles, frames, and ellipses. Existing imagery is preserved; image generation, imported-HTML editing and responsive-breakpoint mutations are not included in this first version.
- All mutations require a validated preview and explicit Apply. The comparison preview is detached DOM and never changes editor state. Discard keeps the current document.
- A changed canvas or editing scope invalidates the proposal. Apply checks the original snapshot again and commits one normal undo entry. Locked and linked layers are protected. Native creation preserves existing layers unless the user explicitly enables page replacement; replacing the active page also removes its obsolete prototype links.
- Stop aborts the browser request, and a closed server connection aborts the upstream request. Requests also have deadlines. Errors never substitute template content.
- Conversation text and apply/discard/failure/stop outcomes are stored in this tab's session storage, separated by authenticated session and file. It is bounded to 40 messages; the latest 14 are sent as context. Unapplied proposals expire on reload. New conversation clears that file's current chat after confirmation.
- The server requires existing authentication and applies 40 requests per user per hour through the shared rate-limit store. Tokens remain server-side.

## Connect a model

Live checks require credentials in the environment where they run. Controlled tests in this workspace do not establish live-model quality or connectivity.

For an existing Neon AI Gateway, set its bare branch host in `NEON_AI_GATEWAY_BASE_URL`, its credential in `NEON_AI_GATEWAY_TOKEN`, and an enabled model ID in `WEBWORKS_AI_MODEL`. Use the gateway's `/v1/models` catalog to choose an enabled model; credentials and model availability depend on the connected account. The service sends chat completions to `<branch-host>/v1/chat/completions`.

Alternatively, set `WEBWORKS_AI_API_KEY`, `WEBWORKS_AI_BASE_URL` (defaults to `https://api.openai.com/v1`) and `WEBWORKS_AI_MODEL` for an OpenAI-compatible provider supporting JSON output. Restart the backend after configuration. The UI reports Not connected when the server lacks credentials/model configuration; it does not invent an operational status. Connected means configured, not a provider health guarantee.

The gateway is preferred when both configurations are present. Providers are selected once from configuration; failed requests never fall back to a different provider. The model receives the bounded conversation, request scope, page metadata, selection, hierarchy and up to 180 layer records. Context prioritizes selected objects, descendants, ancestors, named targets and nearby/visible content before other layers. Page-relative bounds, coordinate space, z-order, inherited locks, active-breakpoint appearance and truncation metadata help relate visual references to real IDs. The scene is bounded below the API's text budget. Other-page names and uploaded-asset metadata provide context, not content access or a new tool capability.

## Canvas vision and general understanding

For a vision-enabled provider, each request can include an overview and a detailed selection crop of the current canvas. Native graphics use the editor's actual paint functions, without viewport culling or hover chrome; a locally bundled, pinned html2canvas renderer composites DOM controls. Capture uses a detached clone and never changes selection, zoom or document state. Images are at most 1536 pixels on the longest side, with no more than two inline JPEG/PNG images per request. The server checks encoded size, actual image-header dimensions and metadata; it never fetches screenshot URLs. Binary image data is supplied as real Gemini image parts or OpenAI-compatible image content, separately from text metadata. Images are not saved in conversation storage.

Gemini canvas vision is enabled by default. Set `WEBWORKS_AI_VISION=1` only for an image-capable OpenAI-compatible model; those providers default to text-only. `WEBWORKS_AI_VISION=0` disables image input. Capture failure, inaccessible images and imported HTML are reported as visual-unavailable context; embedded content can produce a partial view. Imported HTML also supplies a bounded text summary with scripts/styles removed. The assistant is instructed to distinguish visual assessment from layer-data-only reasoning, and the response's server-authored `contextUsed` reports what was supplied.

The prompt uses the user's intent, current canvas and conversation to interpret follow-ups, spatial references and broad design briefs. It declares the actual native editing capabilities and missing tools rather than pretending that imagery, browsing, publishing or arbitrary code execution is available. Vision improves perception; it does not add those action capabilities or guarantee a particular model's design quality. Previews, scope/lock checks and explicit Apply remain required.

## Verification

`npm run test:webworks-assistant` runs pure scene/visual/proposal/provider tests and a browser flow against controlled responses. It checks selection-aware context budgets, hierarchy and coordinates, image validation/transport, visual retention during correction, scope/lock enforcement, model-backed conversation, preview/apply/undo, discard, review, stale previews, cancellation, restoration and responsive layouts. Browser checks decode an actual captured image and verify a painted canvas color at its expected coordinates, while proving the document and zoom remain unchanged. These checks do not assess live-model design quality.

## Direct Gemini connection

Set `GEMINI_API_KEY` in the backend `.env` and restart the server. `GEMINI_MODEL` is optional and defaults to `gemini-3.8-flash`; set it to an enabled Gemini model ID when needed. Gemini requests use Google’s native Interactions API with JSON output, `store: false`, and low thinking effort. The protocol follows https://aistudio.google.com/api-reference/interactions-api. Generic OpenAI-compatible providers retain their own request format. Neon configuration takes precedence, followed by an explicit `WEBWORKS_AI_API_KEY`, then Gemini. The default OpenAI base URL in `.env.example` does not redirect Gemini credentials to OpenAI. Keys remain server-side and are never returned by the status endpoint.

Connection status starts as Configured when credentials exist and becomes Connected after a successful provider response. Its title states whether a canvas image, partial view or only layer data was supplied. Provider failures distinguish rejected keys, denied permissions, unavailable models, quota/rate limits and unsupported request settings without returning raw provider messages or keys.

Gemini requests use low reasoning effort. Ask replies have a 1,024-token output budget, reviews 2,048, and design plans 8,192; the 60-second server deadline and proposal validation still apply. Actual provider response times depend on Google and project quota.

## Live connection check

Run `npm run ai:check` from the project root. This opt-in check reads that project’s `.env` and checks a real reply, selected-button edit and disposable composition. When vision is enabled, it also asks the model to identify the color of an image-only fixture with no layer-color hints. The fixture and sample brief are regression tests, not production design recipes. Each check makes a real provider request; structural correction or transient retries can add calls under the same deadline. The script prints timings and redacted errors, never the key. It does not save or alter an existing project. Provider token usage applies. This check requires a working local provider credential; the ordinary unit/browser suite uses controlled responses and is not evidence of live connectivity.

Direct Gemini uses `GEMINI_MODEL`, accepts the older `GEMINI_AI_MODEL` alias, and defaults to `gemini-3.8-flash`. It no longer inherits a model name from a separately configured OpenAI provider. The native API request pins `Api-Revision: 2026-05-20`, reads final `model_output` text only, and rejects incomplete interactions. An explicit HTTP 502/503/504 is retried once under the original cancellation deadline, using the same model/provider.

Gemini JSON output is constrained by an explicit response schema for supported replies, edits and native layer properties. Parsing also accepts a single complete Markdown JSON fence or leading BOM; prose, empty output and truncated JSON remain rejected. Only final model output is parsed, never thought content. Every edit still passes scope/lock validation and requires Apply. The live check includes the selected-button text edit to `login`.

The provider schema uses one object with required `kind`, `message` and `operation`. Editable requests also require `updates`; whole-page requests require `elements`. Replies use operation `reply`, and unused arrays are empty. Selected-layer requests expose only reply/edit operations and omit composition fields. Replacement is exposed only with whole-page scope and explicit replacement permission. Avoid schema unions and counted arrays: [Google documents](https://aistudio.google.com/docs/structured-output#simplifying-complex-schemas) that these can exceed its grammar complexity limit and cause HTTP 400 even when a schema is valid JSON Schema.

The server and preview share structural validation: proposals need their matching nonempty payload, edits cannot include new elements, and compositions cannot include updates. Layer limits, scopes and locks are still enforced locally; missing operations are never inferred. `ai:check` verifies that changing the button text preserves every other property and layer. For Google HTTP 400/422 failures, this disposable CLI check also prints the provider's rejection detail with the configured key redacted. That detail is non-enumerable and is never sent to the editor's HTTP response.

New layer properties require `x`, `y`, `width` and `height` in the provider schema, including nested children. Existing-layer patches remain partial so a text edit does not need geometry. The shared validator checks every new layer's dimensions, property ranges, type, nesting and layer count on the server before a composition reaches the editor, and again before creating its preview. It never guesses missing dimensions. The live composition check exercises this creation path and verifies that the source design remains intact.

An empty `children: []` is accepted on any supported layer and omitted when building a leaf; it contains no nested layers and does not require conversion into a frame. Nonempty children still require a frame. If an editable request returns a structurally invalid proposal, the service supplies the validation error and rejected draft as data for one corrective generation, using the same provider, model, context, scope and cancellation deadline. The correction must pass the same validator, then the usual preview/Apply checks. A second invalid proposal fails without changing the design. Read-only violations, incomplete/invalid JSON, and provider request errors do not trigger structural correction.
