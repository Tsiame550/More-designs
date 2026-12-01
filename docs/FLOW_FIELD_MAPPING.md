# Visual field mapping

The node inspector's **Map field** control selects data from the trigger or a
connected upstream output step. Search nested fields, choose a transform, then
choose whether a missing source stops the run, supplies null or uses a literal
fallback. Apply participates in undo/redo, autosave and publication safeguards.
An existing mapping can be edited or removed; clear all mappings repairs a step
whose sources have been removed.

## Configure and preview

1. Select a destination field and open **Map field**.
2. Select the trigger or an upstream step. Choose a known field, or load a
   representative JSON example to discover nested keys and array positions.
3. For JSON bodies, headers and Airtable fields, choose an existing destination
   path or add a top-level key. Choose an expected type where appropriate.
4. Choose one transform and a missing-value policy. Click **Preview** explicitly
   to inspect the result, then apply and run a safe test.

Airtable schema buttons explicitly read field names/types, not record values.
Native connector outputs use Flow's normalized shape: GitHub exposes number/url,
Airtable id/base_id/table_id, Notion id/url, and Slack ok/channel/ts. HTTP response
examples should match the actual response. Examples are illustrative and cannot
guarantee a provider's future response shape. Safe tests need their own mocked
upstream action outputs; preview examples are not copied into those mocks.

Whole-field mappings override the static control, which becomes read-only until
the mapping is removed. JSON leaf mappings override those paths while preserving
other static content and legacy templates. Source bindings use step IDs, so
reusing or changing an output alias does not silently select a different step.
The trigger source remains the original run input.

## Types and missing values

JSON destinations and Set values preserve numbers, booleans, arrays and objects.
Text destinations accept scalar values. Choose text conversion, JSON text or
Join deliberately when passing structured data into a text field. Supported
transforms are identity, text, number, boolean, trim, lowercase, uppercase, JSON
parse, JSON stringify and scalar-array join. Each mapping has one transform;
additional Set steps can compose transformations.

Numeric conversion requires a finite numeric value or decimal string. Boolean
conversion accepts booleans, 0/1 and strings true/false. A missing property differs
from an existing null: missing-value rules apply only to absent properties.
Fallbacks are final literal scalar values and bypass the transform. Null is
allowed for typed JSON destinations; downstream provider requirements still
apply. Type mismatches stop execution before the affected action is called.

Static invalid sources, overlapping destinations, unsafe paths and credential
targets are rejected before execution. Sample/type warnings are advisory where
runtime data is unknown. A dynamic failure can occur after earlier actions have
succeeded; mapping does not add automatic retries or roll back those actions.
Mapped text containing `{{...}}` remains literal and is not evaluated again.

## Privacy and limits

Representative output examples stay in editor memory until cleared, workflow
replacement, account change or reload. They are excluded from saved definitions,
components and browser storage. Existing trigger examples use the editor's
current test input. Preview values appear only on request and are bounded and
rendered as text. User-authored fallback literals are intentionally saved as
configuration. Private-looking source field names are blocked; this heuristic
cannot identify every sensitive value, so use sanitized examples.

Limits: 40 mappings and 64 KB metadata per step; 32 KB pasted examples; 200
catalog fields; source/destination paths of at most eight segments; 64 KB per
mapped input value; 256 KB resolved step configuration; and 2 MB total retained
mapping-source outputs. Existing workflow state and execution limits also apply.
Only referenced producer outputs are retained. Paths reject prototype keys and
control characters; mappings cannot target credentials or execute expressions
or custom JavaScript. Arrays support whole values and discovered sample indices;
durable iteration belongs to the next bulk-processing milestone.

Reusable components must include their upstream producer steps. Component
metadata preserves the original trigger ID and rebinds both trigger and internal
step references when inserted into another workflow.

## Stored definition

Mappings live in `node.config.field_mappings`, for example:

```json
{
  "target": {"field": "body", "path": ["quantity"], "expected_type": "number"},
  "source": {"node_id": "start", "path": ["order", "quantity"]},
  "transform": "number",
  "required": true
}
```

The shared mapping engine runs in browser simulation and cloud workers. No
schema migration is needed. Verification covers typed provider payloads, exact
source identity, privacy, missing/type failures, safe mocks, browser editing and
undo/redo, persisted worker execution, version history, forks and component
rebinding. Run `npm run test:flow-mappings`, `npm run test:flow`,
`npm run test:flow-browser` and `npm run test:flow-postgres`. Automated provider
responses are synthetic; live integration verification remains separate.

Airtable batch mode adds a JSON-array `records` mapping destination and returns
`records`/`count` instead of the single-mode `id`. Map an entire `loop.items`
array for grouped bulk runs. Inactive single/batch mapping destinations are
rejected. See [Collection loops and batch writes](FLOW_COLLECTION_LOOPS.md).
