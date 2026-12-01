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
- **Insert example mock responses** creates synthetic provider-shaped fixtures.
  The fixtures use fake IDs/URLs and do not read any account credentials.
- Expand **Multiple test cases and branch coverage** to edit an in-memory JSON
  array of up to **10 named scenarios**. The UI starts with two editable
  synthetic examples. A case may contain `name`, `input`, `mocks` and
  optional `expected` (the expected final node ID).
- **Run all test cases** executes each case with `dryRun:true`, reports
  PASS/FAIL and allows inspection of the metadata-only steps for each case.
  Aggregate coverage counts visited nodes and both TRUE/FALSE outcomes for
  every condition, including missing branch wiring. Coverage is observed
  across the current in-memory testing session only. This is not a proof of
  complete logical correctness or provider availability.

## Architecture and safety invariants

- `js/flow-simulation.js`: parse/validate sample input and mock response
  fixtures, in-memory named suites, deterministic fake provider examples,
  build **shape-only** reports, evaluate expected final steps and coverage.
- `js/flow-engine.js`: `run(..., {dryRun:true,mockOutputs:{...}})`
  intercepts **every** supported provider action at the engine boundary;
  provider callbacks are never called during dry runs, even if supplied.
  Missing mocks result in clearly labeled **placeholders**. Direct engine
  callers must also pass safe bounded mock objects (16 KB, no prototype
  keys); future unknown actions fail closed in dry-run mode.
- `flow.html`: the modal interface, in-memory inputs, trace highlighting,
  skipped-step list, expectation result and browser-only operation.
- `scripts/test-flow-simulation.js`: positive/negative branch scenarios,
  batch test suites, uncovered/wiring-aware branch coverage, privacy checks,
  invalid mock rejection, and zero provider invocations.
- `scripts/test-flow-dry-run.js`: original dry-run safeguards.
- `npm run test:flow-simulation` or `npm run test:flow` to run tests.

The testing interface **must not** send sample values or mocked provider
responses to an API. It must not store them in localStorage, sessionStorage,
cloud job history, or debug snapshots. On dialog close, it clears the sample,
mock and suite text areas, and the in-memory metadata reports. Visible results
contain only node IDs, labels, step statuses, branch names, field names/types
and aggregate counters. Error text
shown for unexpected execution problems is generic.

Input limits are 128 KB; all mocks together 64 KB; a single mock 16 KB;
batch-suite JSON is limited to 256 KB and ten cases.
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
3. **Scenario organization**: in-memory batch cases already exist. Improve
   editing, cloning and ordering of cases without inventing persistent
   storage. If persistence is proposed, require explicit opt-in and strong
   fixture privacy design; never automatically sync sample data.
4. **Coverage UX**: node and both-branch coverage accounting already exists.
   Consider a visual canvas overlay and more precise indication of untested
   paths. Do not claim coverage guarantees real provider behavior.
5. **Diagnostics**: better distinction between malformed test fixtures,
   configuration warnings, and genuine workflow-logic failures.
6. **Security review**: fuzz JSON bounds/prototype keys, ensure all current and
   future provider nodes use the no-side-effect dry-run interception path,
   and verify no test input appears in logs, telemetry or crash reporting.

Before merging Codex changes, run `npm run test:flow-simulation`,
`npm run test:flow-dry-run`, and `npm run test:flow`. A real browser
walkthrough is still required before claiming the interface is production-ready.

## Current validation status

GitHub changes include regression tests but have **not yet been executed on the
user's PC**. Source syntax and isolated pure-JavaScript scenario checks passed,
including two distinct conditional paths, aggregate coverage, rejected unsafe
mock content, and zero calls to the supplied provider callback. These are not
a substitute for the full Node.js suite, browser E2E tests, or live acceptance.

## Step assertions

Suite cases accept an optional `assertions` array (maximum 50 checks per case):

```json
{"name":"Approval route","assertions":[
  {"node":"request","check":"visited"},
  {"node":"request","check":"status","value":"mocked"},
  {"node":"decision","check":"branch","value":"true"},
  {"node":"rejected","check":"notVisited"}
]}
```

Node IDs must belong to the current workflow. Branch checks apply only to
conditions; status values are passed, failed, mocked or placeholder. A case
passes only if execution completes, its optional final-step expectation passes,
and all step assertions pass. By default a failed execution remains a failed case. Negative scenarios can
explicitly opt into `expectedStatus: "failed"` as described below. Each case shows its check count; selecting a
failed case explains failed checks using node IDs and metadata only.

Assertions never inspect or retain sample values or provider outputs. They
remain in memory and clear when the lab closes. Missing nodes, unsupported
checks and excessive check counts are rejected before execution. Run
`npm run test:flow-assertions-browser` for the focused browser regression.

## Safe failure scenarios

Single simulations now accept a failures JSON object under **Simulate provider
failures**, keyed by external action node ID. Allowed categories are `error`,
`timeout` and `rate_limit`. The engine throws a fixed synthetic error locally;
it never waits for a real timeout or invokes a provider callback. If a step has
both a mock output and a failure fixture, the failure takes precedence.

Suite cases accept `failures` and `expectedStatus` (`completed` by default, or
`failed`). An expected failure passes only when the engine returns a failed
execution and every supplied assertion passes. Fixture validation and harness
errors never count as successful negative tests. `expected` final-step assertions
continue to require successful completion; omit that field for failure cases.

```json
{"name":"Timeout stops delivery","failures":{"request":"timeout"},
 "expectedStatus":"failed","assertions":[
  {"node":"request","check":"status","value":"failed"},
  {"node":"delivery","check":"notVisited"}
 ]}
```

Failure reports contain only a fixed category and normal trace metadata. Inputs,
outputs and raw errors remain hidden and fixtures clear on close. This tests the
current engine's stop-on-error behavior; it does not add automatic retries,
catch branches or a simulated clock.
