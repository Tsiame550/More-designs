# MORE Flow — Workflow Testing Lab (Feature 2)

## Goal

Let people verify workflow logic and branch outcomes **before** they publish or
execute a real external action. The Testing Lab runs locally in the browser and
never creates jobs, sends HTTP requests, posts Slack messages, or writes records.

This feature extends the existing `Test safely` dry-run foundation; it is not
the same as `Run in cloud` (which can have real provider side effects).

## Current implementation

- Open **Test safely** in `flow.html` to access the Testing Lab.
- Enter an illustrative JSON object as **Sample trigger input**.
- Optionally enter **Simulated provider responses** as a JSON object whose keys
  are external-action **node IDs**, for example:
  ```json
  {
    "http_step": {"approved": true, "status": "ready"},
    "github_step": {"number": 123}
  }
  ```
  These are test fixtures, **not actual HTTP or provider responses**.
- Optionally select an **Expected final step**; the report marks its assertion
  PASS only when the simulation completes at that exact node.
- Run the scenario. The result lists each executed node, the branch taken by
  conditions, simulated/mocked provider actions, and unvisited nodes. Select
  a step to focus its corresponding node in the workflow canvas.
- Change mock outputs or sample input to exercise the other branch. Each run
  covers **one** path through the workflow, not every possible path.

## Architecture and safety invariants

- `js/flow-simulation.js`: parse/validate sample input and mock response
  fixtures, build a **shape-only** report, evaluate expected final steps.
- `js/flow-engine.js`: `run(..., {dryRun:true,mockOutputs:{...}})`
  intercepts **every** supported provider action at the engine boundary;
  provider callbacks are never called during dry runs, even if supplied.
  Missing mocks result in clearly labeled **placeholders**.
- `flow.html`: the modal interface, in-memory inputs, trace highlighting,
  skipped-step list, expectation result and browser-only operation.
- `scripts/test-flow-simulation.js`: positive/negative branch scenarios,
  privacy checks, invalid mock rejection, and zero provider invocations.
- `scripts/test-flow-dry-run.js`: original dry-run safeguards.
- `npm run test:flow-simulation` or `npm run test:flow` to run tests.

The testing interface **must not** send sample values or mocked provider
responses to an API. It must not store them in localStorage, sessionStorage,
cloud job history, or debug snapshots. On dialog close, it clears the sample
and mock text areas. Visible results contain only node IDs, labels, step
statuses, branch names, field names/types and aggregate counters. Error text
shown for unexpected execution problems is generic.

Input limits are 128 KB; all mocks together 64 KB; a single mock 16 KB.
Mock responses must be JSON objects and may only target external-action nodes;
unsafe prototype-related property keys are rejected. The engine retains its
existing 1 MB runtime-state limit, 300-step bound and execution deadline.

## Important limitations

This is **not** a guarantee that a real workflow will succeed. A mock can
only approximate a provider's behavior. It cannot validate real credentials,
permissions, network access, API rate limits, provider data shape, latency,
or external side effects. Default placeholder outputs are even less realistic.
The Testing Lab also does not simulate actual scheduler timing.

No real client data, passwords, auth tokens or provider secrets should be
placed into test fixtures. Prefer synthetic examples.

## Codex deepening backlog

This is an implementation handoff, not a claim that these refinements already
exist. Keep the non-negotiable no-provider-call and privacy contracts while
improving the feature:

1. **Browser E2E coverage**: open/close, invalid input, sample overrides,
   mock-driven true/false branches, expectation pass/fail, clickable steps
   and keyboard/focus management.
2. **Provider-specific mock templates**: opt-in, locally generated *synthetic*
   examples for HTTP, Slack, GitHub, Airtable and Notion, tagged as examples;
   never use stored credentials to fetch real data in safe mode.
3. **Scenario management**: multiple named cases with distinct sample inputs
   and expectations. If adding persistence, require explicit user opt-in,
   redact/separate secrets and do not automatically sync fixtures.
4. **Branch coverage visualization**: show which paths remain untested across
   the current in-memory session, without claiming complete logical coverage.
5. **Diagnostics**: better distinction between malformed test fixtures,
   configuration warnings, and genuine workflow-logic failures.
6. **Security review**: fuzz JSON bounds/prototype keys, ensure all current and
   future provider nodes use the no-side-effect dry-run interception path,
   and verify no test input appears in logs, telemetry or crash reporting.

Before merging Codex changes, run `npm run test:flow-simulation`,
`npm run test:flow-dry-run`, and `npm run test:flow`. A real browser
walkthrough is still required before claiming the interface is production-ready.
