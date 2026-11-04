# Webworks AI evaluation

This evaluates real provider responses through the production `AICanvasAgent`, canvas, responsive solver and HTML exporter in Chromium. It keeps evaluation work separate from user projects.

The editor is served by an isolated loopback server. Auth, plan/billing and file endpoints are stubs. Library search returns no matches and external asset requests are blocked, so this run assesses typography/shape layouts and editing rather than photography or production integration. Provider credentials stay in the Node process; no tokens are placed in reports or browser storage. The browser's token is an isolated test value.

## Run

Set Gemini or Cloudflare credentials in your local, ignored `.env` as described in `.env.example`. Do not commit credentials. Install Chromium or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to your browser executable.

```sh
# Start with one brief to conserve the free allowance.
npm run eval:ai -- --case=login
npm run eval:ai -- --case=portfolio

# All briefs, limited to 12 model calls in total by default.
npm run eval:ai

# Runner verification with artificial responses: does not evaluate creative quality.
npm run eval:ai:check
```

Available cases: `portfolio`, `bakery`, `software`, `event`, `login`, `completion`. The portfolio journey includes a targeted background edit and four redesign requests to expose repeated compositions. Completion starts from existing content and includes a read-only review.

Optional environment variables:

- `AI_EVAL_MAX_CALLS`: total provider-router calls, including section generation and repairs (default 12, maximum 100). One router call can use fallback providers or a rate-limit retry; the cap is not a billing or token cap.
- `AI_EVAL_OUTPUT`: report directory (default `artifacts/ai-eval/<timestamp>`).
- Existing provider timeouts, token caps and credentials apply normally. Free allowances may pause or stop the run; do not increase call budgets blindly.

Reports include `index.html`, `report.json`, native element snapshots, exported HTML and editor/desktop/mobile screenshots. Artifacts are ignored by Git. Open `index.html` locally to compare results. Missing credentials produce a blocked report and exit code 2. A runner failure exits 1; normal live runs record individual failures for review rather than pretending every attempt passed. A completed run may be partial if it exhausts its call budget.

## Assess results

Execution checks include preserved canvas on failure, one-step history, required brief text, native login fields, read-only reviews, placeholder copy and structural similarity on successive redesigns. Export checks include unnamed fields, broken images and horizontal overflow. These are diagnostics: an absent optional element or intentional overflow needs review rather than an automatic quality score.

For each result, review the screenshots and grade these separately from execution:

1. Hierarchy: is the purpose and primary action immediately clear?
2. Spacing: are alignment, rhythm and negative space deliberate?
3. Typography: is copy readable and consistently styled at both widths?
4. Distinctiveness: does the structure meaningfully differ between redesigns?
5. Brief fidelity: does it respect requested content, colors and constraints without invented claims?

Use 1–5 for each criterion and note concrete defects. Do not interpret synthetic runner success or a structurally valid plan as a good design. Compare providers only using the same briefs, budgets and model configuration. Record live output before deciding which weakness to fix next.
