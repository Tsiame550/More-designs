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

This first stage-4 increment provides durable bulk workflow execution and paged
intake. Automatic provider cursor fetching, nested in-workflow loops, provider
batch APIs and shared provider rate-limit budgets remain follow-up increments.
No arbitrary pagination URLs are fetched by the bulk API.

## Verification

`npm run test:flow`, `npm run test:flow-browser` and
`npm run test:flow-postgres` cover existing behavior, the editor, authenticated
routes, concurrent intake/dispatch, pinned versions, pacing, privacy, failure
continuation, cancellation and expiry. Provider responses in automated checks
are synthetic; live account verification is separate.
