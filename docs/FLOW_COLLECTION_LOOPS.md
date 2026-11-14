# Collection loops and Airtable batch writes

Bulk runs can execute a saved workflow for leaves of nested input arrays. Open
**Bulk runs → Iterate through nested collections** and enter up to three paths,
each relative to the preceding item. Preview reports counts locally and sends
no actions. Iteration settings are fixed when the batch is created and apply to
all subsequent pasted or automatically imported pages.

This is durable iteration of a whole saved workflow, not a loop around selected
canvas steps. Each resulting leaf or group becomes an independently tracked
job, using the batch's pinned workflow definition and existing failure review,
pause, cancellation, pacing and quota controls.

## Example: orders and lines

Given a root input:

```json
{
  "customer": "Example customer",
  "orders": [
    {"number": "A", "lines": [{"Name": "First", "Quantity": 0}, {"Name": "Second", "Quantity": 2}]},
    {"number": "B", "lines": []}
  ]
}
```

Use paths `[["orders"], ["lines"]]` and group size 1. The workflow runs twice.
Each job retains the original root input and adds:

- `loop.item`: the current leaf (for example `{"Name":"First","Quantity":0}`).
- `loop.indexes`: zero-based indices at each loop level (for example `[0,0]`).
- `loop.parents`: preceding items below the root; here the containing order.
- `loop.items`: an array containing that leaf.
- `loop.contexts`: the matching array of `{indexes, parents}` contexts.
- `loop.size`: the number of leaves in this job.

Map trigger values from `loop.item.Name` and `loop.parents.0.number`, or use the
visual picker's nested paths with a representative expanded trigger sample.
The original root supplies fields such as `customer`. The name `loop` is reserved
when iteration is enabled; a root already containing it is rejected.

A path can include literal keys with spaces/dots and array indices expressed as
strings. An empty path selects an array item that is itself an array. Paths use
own properties and reject unsafe/prototype keys. Missing/non-array paths fail
the entire intake page before any of that page's jobs are admitted. Empty arrays
produce no jobs and increment the empty-collection count. There are no implicit
fallbacks for missing arrays.

## Grouping leaves

Set **Leaves per job** to 2–10 to split each root's leaf sequence into groups.
Groups may cross parent boundaries inside that root, but never cross roots or
pages. Each job receives `loop.items`, corresponding `loop.contexts`, and
`loop.size`. The single-leaf aliases `loop.item`, `loop.parents` and
`loop.indexes` are absent in grouped mode, including a short final group. Use
`loop.contexts` when grouped leaves have different parents.

Grouping does not automatically batch every connector. Configure an action that
accepts collections, such as Airtable batch mode, to use the grouped values.
Other steps execute once per group. Leaf objects must already contain the
intended destination field names/IDs; grouping does not rename fields or apply
per-leaf JavaScript transformations.

## Airtable native batch mode

Select an Airtable record step and set **Write mode → batch**. Map **Batch record
fields** to the trigger's `loop.items` as an array, or enter a static JSON array
of field objects. For example:

```json
[{"Name":"First","Quantity":0},{"Name":"Second","Enabled":false}]
```

The connector sends one native API request:

```json
{"records":[{"fields":{"Name":"First","Quantity":0}},{"fields":{"Name":"Second","Enabled":false}}]}
```

Each request contains 1–10 non-empty field objects, at most 60 fields per record,
and at most 12 KB of rendered request JSON. Numbers, booleans, arrays and objects
retain JSON types. Templates in static string leaves render once; typed mapped
values containing `{{...}}` remain literal. Credentials stay server-side, bound
to the fixed Airtable host. One batch request uses one shared rate reservation.

Batch output is `{records:[{id,index}], count, base_id, table_id}`. Returned field
values are excluded. Single mode retains its existing `{id,base_id,table_id}`
output. Update downstream field mappings when switching modes; mappings to the
inactive fields/records destination are rejected before execution. Switching
mode and applying mappings participate in editor history/publication controls.
Safe simulation never calls the connector and accepts explicit mock outputs.

A failed request, malformed/incomplete success response or worker loss can leave
external records already created. The whole job pauses for review and is never
automatically replayed. Check Airtable before explicitly continuing unstarted
jobs. Previously successful requests and failed job IDs remain immutable. This
is not a claim of atomic rollback or exactly-once external writes.

## Progress, persistence and limits

The server records root, leaf, job and empty-collection counts. Item progress
includes origin page and numeric loop positions (displayed one-based in the UI),
never input values. Page receipts, expanded jobs and their positions commit in
one transaction. Repeating a page key cannot expand or execute it twice. Invalid
paths or bounds roll back all intake from that page. Airtable imports atomically
commit their provider cursor and record receipts with expansion; a record with
an empty collection still receives a receipt. Invalid collection configuration
pauses imports without advancing the cursor. Finish with collected items or
cancel and create a corrected batch; existing settings cannot be changed.

Bounds remain 100 raw roots per page, 32 KB per root and per expanded job, 1000
roots/leaves/jobs per batch, and 2 MB of cumulative expanded input. Iteration
allows three levels, eight keys per path, groups of at most ten, and 4000 visits
per page. Large preserved root/parent contexts can reach the expanded-input bound;
reduce context size or group size. Each grouped job counts as one cloud run.
Existing state, deadline, failed-input retention and seven-day bulk expiry rules
still apply. No raw preview input or expanded values are written to browser
storage by the bulk controls.

The create API accepts `iteration: {paths: [["orders"],["lines"]], group_size: 2}`.
Subsequent page requests omit `iteration`; changes return 409. Existing batches
without this option retain their original one-input/one-job behavior. New schema
columns are installed idempotently during Flow initialization.

Run `npm run test:flow-iteration`, `npm run test:flow`,
`npm run test:flow-browser`, and `npm run test:flow-postgres`. Tests cover real
worker connector execution with synthetic provider responses, durable receipts,
version pinning, uncertain responses, reviewed continuation, input cleanup,
account isolation and editor mapping/undo behavior. Live provider verification
remains separate.
