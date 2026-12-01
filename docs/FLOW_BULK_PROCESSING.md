# Durable bulk runs

Open **Automate → Bulk runs** for a saved workflow. Enter an array of JSON
objects, review the published actions and authorize the submission. Each object
becomes the trigger input for one complete execution of that workflow. Bulk
runs pin the definition saved at submission; later edits do not alter the batch.
Connected credentials remain subject to current authorization/revocation.

## Pages, pacing and progress

Submit at most 100 objects per page. Uncheck **This is the last page** to keep
accepting pages, then choose that batch in **Add items to** for subsequent
pages. Submit an empty final page to close intake without adding items. The UI
retains a submission key in memory after a failed response so retrying the same
submission does not add duplicates. Reloading discards that key: check progress
before resubmitting after an uncertain response. API clients should retain keys.

Each batch admits one item at a time. Existing workflow queue/usage admission
limits still apply, and concurrent workers cannot admit an item twice. A durable
interval of 1–60 seconds separates items, measured conservatively from the prior
item's completion. Queue/quota pressure retains pending items and checks again
after one minute. Each admitted item counts as one normal cloud run.

Refresh progress to see per-item states and run IDs. **Pause** stops future
admission; an already queued or running item can finish. **Cancel remaining**
also cancels queued jobs and deletes never-started input. A provider call already
running may finish and create an external effect. Cancellation is permanent.

## Failure and recovery

A failed or orphaned item pauses its batch without automatic replay. Completed
items keep their original job IDs and are never repeated during continuation.
Review failed items in normal run history and check their external effects.
**Continue past failed items** requires explicit acknowledgment and starts only
never-admitted items. Failed jobs remain failed and are marked as reviewed in
bulk progress. A completed batch can therefore include reviewed failures; check
the item counts. The ordinary failed-run retry route rejects bulk items. Submit
an individual replacement only after reviewing possible duplicate effects.

Worker restarts retain page receipts, item/job linkage, pinned definitions and
progress. The existing worker heartbeat recovery marks abandoned executions
failed, then bulk dispatch pauses the batch. Transactions commit the job and
item link together; a crash cannot leave an admitted item eligible for another
job. Provider errors including 429 pause the batch; this version does not
silently retry writes or implement shared provider-specific Retry-After budgets.

## Bounds and privacy

Each owner can have five active/paused batches. A batch accepts at most 1000
items and 2 MB cumulative JSON input. Pages are limited to 256 KB and individual
items to 32 KB. The normal engine's state, duration and action limits also apply.
Bulk input expires after seven days, including paused batches, and the worker
cancels remaining work and clears pending input. The worker must be running to
perform dispatch and expiration cleanup.

The browser does not save pasted bulk input in local/session storage. Closing
the dialog clears it. The server retains never-admitted input only until
admission, cancellation or expiry; admitted inputs follow the existing successful
completion cleanup and failed-input retention policy. Progress endpoints return
only IDs, states, counts and timestamps, never item values or pinned definitions.
All endpoints scope both the automation and batch to the authenticated owner.

## API

- `POST /flow/:id/bulk`: `request_key`, `page_key`, `items`, `sealed`,
  `interval_ms`, and `definition_fingerprint` (SHA-256 of recursively key-sorted
  published definition JSON). A matching existing request key returns its batch;
  reusing it with changed input returns 409.
- `POST /flow/:id/bulk/:batchId/pages`: `page_key`, `items`, `sealed`.
  Repeated matching page keys are idempotent even after intake is sealed.
- `GET /flow/:id/bulk`: latest 20 batches, their item statuses and progress counts.
- `POST /flow/:id/bulk/:batchId/control`: `action` of `pause`, `resume`, `cancel`
  or `skip_failed`. The last requires `acknowledge: true`.

Stage 4 provides durable bulk workflow execution, paged intake and automatic
Airtable imports with a shared native Airtable rate budget. Nested collection iteration and native Airtable batch writes are described in
[Collection loops and batch writes](FLOW_COLLECTION_LOOPS.md). Loops around
selected canvas steps and additional provider budgets remain increments.
No arbitrary pagination URLs are fetched by the bulk API.

## Verification

`npm run test:flow`, `npm run test:flow-browser` and
`npm run test:flow-postgres` cover existing behavior, the editor, authenticated
routes, concurrent intake/dispatch, pinned versions, pacing, privacy, failure
continuation, cancellation and expiry. Provider responses in automated checks
are synthetic; live account verification is separate.

## Automatic Airtable imports

Choose **Import existing Airtable records** in Bulk runs, select a connection,
browse bases/tables and load field names. Select 1–20 fields, review the workflow's
mappings and authorize the import. A trigger already configured for Airtable
supplies defaults. Manual IDs remain available where schema discovery is not
permitted. Browsing metadata does not import record values.

The worker reads pages of up to 25 records from the fixed Airtable API. Each
record becomes the same `airtable` trigger object used by Airtable event triggers:
`record_id`, `base_id`, `table_id`, `created_time`, and selected `fields` keyed by
field ID. Map destinations from `airtable.fields.<field ID>` before submission.
The import includes records created on or before submission. This creation-time
boundary excludes later records; it is not a snapshot of field values, deletions
or changes made while the import is running.

The private cursor, record receipts and newly collected input commit atomically.
Only one worker holds a source lease. Expired leases can be reclaimed, and stale
responses after takeover, pause or cancellation cannot commit. Record IDs are
deduplicated within a batch, including after restarting an expired cursor. A new
batch intentionally has a new receipt scope and can process those records again.
New pages wait until the previous page's pending input has been admitted.

Progress shows import health, committed pages and unique records. Read failures
and 429 responses retry with bounded backoff; five consecutive failures pause
the batch. Authorization, invalid/expired cursors, malformed responses and size
limits pause immediately. **Restart source scan** resets the private cursor while
preserving record receipts; **Finish with collected items** seals intake without
fetching more records. Both preserve an existing pause, so review item failures
and resume separately. A batch may stop at the existing 1000-item/2 MB bound or
100 committed provider pages. Limits never silently discard the rest of a page.
Provider batches do not accept pasted pages. Cancellation/expiry also clears the
private cursor. The worker needs to run for import, retries and cleanup.

The create API accepts an optional `source` with `provider: "airtable"`,
`credential_id`, `base_id`, `table_id`, and `field_ids`, with an empty `items`
array. Source imports always begin unsealed. The server validates connection
ownership and record-read permission. Additional source controls use
`POST /flow/:id/bulk/:batchId/source-control` with `action` of `restart_source`
or `finish_source`. Progress exposes no source configuration, cursor or values.

## Shared Airtable rate budget

Flow's native Airtable record reads (polling/imports), schema field lookup and
record writes share a durable account-and-base budget across connections,
workflows and workers: one reservation per 250 ms. A 429 persists a shared
cooldown, honoring numeric or HTTP-date Retry-After with a 30-second minimum and
one-hour maximum. Brief contention waits up to two seconds; longer waits stop
before the request. Read sources retry at the saved cursor. Writes remain
non-replaying failures and follow existing batch review safeguards.

This is an account/base limit, not coordination between different MORE accounts
sharing an external base. Generic HTTP actions, destination-browsing APIs,
provider token endpoints and other providers do not use this budget yet. Provider
responses remain authoritative, and native Airtable write batching and nested collection iteration are described
in the collection-loop guide. Loops around selected canvas steps remain separate. Automated checks use synthetic Airtable
responses; live-account verification remains separate.

## Nested collections and grouped requests

Bulk runs can now expand nested arrays into durable leaf jobs and group up to
ten leaves per job. The Airtable action supports native batch mode with typed
record arrays and non-replaying failure handling. See
[Collection loops and batch writes](FLOW_COLLECTION_LOOPS.md) for context fields,
limits, progress and recovery semantics.
