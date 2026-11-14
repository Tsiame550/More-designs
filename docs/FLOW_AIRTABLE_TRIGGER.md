# New Airtable record trigger

In **Automate**, choose **New Airtable record**. Select an Airtable connection,
browse or enter the base and table, choose 1–20 fields, and set a polling interval
of 1–60 minutes. Generate synthetic example input, review the field types in
Testing Lab, save the workflow to cloud, then enable it.

OAuth connections need explicit record-reading consent. In Connections, select
**Allow record reading in approved bases (needed for triggers)** and connect or
reconnect Airtable. The provider app must register `data.records:read` alongside
its existing scopes. A write-only grant is not silently upgraded. Existing
personal access tokens remain supported if they allow record reading; field
discovery additionally requires base metadata access.

Both the API server and background worker must run this version and share the
same database, credential encryption key and Airtable OAuth configuration.
Allow `api.airtable.com` through `MORE_FLOW_HTTP_ALLOWED_HOSTS`. Existing deployments
receive the new trigger-kind and usage-source constraints during initialization;
API/worker startup also creates the polling and receipt tables. This feature
does not require a new external scheduler or Airtable webhook registration.

## Start, pause and configuration changes

First activation records a durable start time. Existing table history is not
imported. Pause and re-enable preserve the cursor and unfinished page, so records
created during a pause or worker outage can be caught up after recovery.

Changing the connection ID, base or table starts a new watch
from re-enable and resets its delivery count. The editor explains this before
configuration. Reconnecting OAuth preserves its connection ID, so it preserves
the watch's backlog. Changing the selected fields, polling interval or workflow
actions keeps the saved source position. Reducing fields can therefore recover
an oversized pending event; previously delivered records are not backfilled with
newly selected fields. Every changed cloud save still pauses the workflow.
Forks start paused with an independent watch when first enabled. History snapshots
retain trigger configuration, not the runtime cursor or captured record values.

## Delivery and recovery

- A worker takes a short database lease for one due source. Provider reads happen
  outside the workflow transaction. Expired leases can be reclaimed by another
  worker; an old result cannot commit after a pause, source change or newer lease.
- Each scan has a fixed upper creation-time boundary, ten seconds behind the
  polling clock. That boundary remains fixed through pagination and recovery.
  A completed scan advances its durable cursor only after all pages are admitted.
- Subsequent scans overlap the previous five minutes. Durable, hashed event
  receipts prevent duplicate jobs for records already admitted, including after
  successful job history is deleted. Receipts are pruned only below the completed
  cursor's overlap boundary; unfinished scans retain all needed receipts.
- Airtable iterator expiry restarts the same window from its first page. Receipts
  suppress previously admitted records. Creation-time ties do not require a
  record-ID ordering or a user-created date field.
- Jobs, usage accounting and event receipts commit together. If queue capacity
  or monthly allowance is reached midway through a page, accepted records commit
  and the rest of that page remains pending. A rejected event's job, receipt and
  usage changes roll back together. Retrying it does not count earlier events twice.
- Requests use fixed approved HTTPS paths and follow no redirects. Provider
  conflicts, unavailable services and rate limits back off; access and configuration
  errors remain visible. No error advances the cursor past unread records.

The initial worker cadence is every 15 seconds, with up to three leased pages per
pass and 25 records per page. The selected interval applies between completed
scans; a backlog schedules its next page sooner. Response size is capped at 2 MB
and each admitted input at 128 KB. Oversized input blocks that page visibly so
the user can reduce selected fields instead of silently losing the event.

This is a polling trigger. A record deleted before it can be read cannot be
delivered; visibility delays beyond the five-minute overlap may also be missed.
It is not an immutable provider event log, and does not trigger on record edits.
Events are not guaranteed to execute in creation-time order.
These limits follow the provider's
[list-records API](https://airtable.com/developers/web/api/list-records), which
returns paginated current table contents and may expire iterators.

Deduplication concerns admission of workflow jobs. It does not claim exactly-once
external actions. Jobs retain the existing single-attempt behavior, safe history,
explicit retry policy and definition-fingerprint guard. A changed definition
cannot silently execute an old queued event; retries are user-reviewed and can
repeat earlier side effects.

## Input and privacy

Each admitted event has this shape; `fields` contains only the chosen immutable
Airtable field IDs, not display names or unselected record fields:

```json
{
  "airtable": {
    "record_id": "rec00000000000000",
    "base_id": "app00000000000000",
    "table_id": "tbl00000000000000",
    "created_time": "2026-01-01T00:00:00.000Z",
    "fields": { "fld00000000000000": "Example value" }
  }
}
```

For example, use `{{airtable.record_id}}` or
`{{airtable.fields.fld00000000000000}}` in a later step. Airtable may omit empty
fields; handle missing values in workflow rules. Generated examples are synthetic
strings, so review types before testing numeric, boolean, attachment or linked
record fields. Browsing fields requests schema metadata, not record values.

Polling state and receipts contain no record contents. Raw selected values exist
only in the queued job input under the existing retention policy; completion
removes successful inputs and retains shape-only diagnostics. Job history, errors
and trigger health never return captured field values or raw provider error bodies.

## Trigger health and verification

The editor displays the published watch's state, cumulative jobs queued, last
successful check and next check time. Visible pages refresh this metadata every
30 seconds; **Refresh trigger health** is read-only. Unpublished changes are
identified separately. The owner-scoped endpoint `GET /flow/:id/trigger-status`
excludes offsets, lease tokens, record IDs and record contents.

- `npm run test:flow`: includes configuration, read-consent, history/readiness
  and existing Flow regressions.
- `npm run test:flow-browser`: source browsing, selected fields, synthetic input,
  publication guards, undo/reload, visible health and stale-request protection.
- `npm run test:flow-postgres`: concurrent leases, pagination/tied timestamps,
  expired iterators, dedupe after job deletion, successful-input cleanup, pause and
  worker recovery, partial queue/monthly admission, errors, history/forks and owner
  isolation, against disposable PostgreSQL with synthetic provider responses.

Live verification still requires the deployment's Airtable app: approve record
reading, activate a test workflow, create a record, inspect its run, pause/create/
resume, revoke/reconnect access, and confirm recovery with the same connection ID.
