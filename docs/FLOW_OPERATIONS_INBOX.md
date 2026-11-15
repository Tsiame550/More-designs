# Unified operations inbox

Open **Automate → Operations inbox** to triage problems across the signed-in
account, including when no saved workflow is selected. The existing per-workflow
metrics dashboard remains available as **Metrics** and **View all** run history.
Inbox scans use stored database state only: they do not probe providers, reveal
inputs/checkpoints, send mail or replay actions.

## Sources and affected workflows

The inbox records failed executions, API/Slack connection problems, paused bulk
runs, Airtable trigger health, pending/expired approvals, overdue waits and worker
outages with queued work. A shared connection incident lists its affected
workflows. Dependencies come from published definitions, active/paused bulk
snapshots and bulk import sources. Encrypted approval checkpoints are never
decrypted by incident detection; a connection used only by an old private
continuation can instead surface when that run reports a failure.

Connection detection uses stored health and missing references. It cannot prove
that an unverified credential works. Changes become visible after the normal
connection lifecycle/checks update health. Trigger/source failures use allowlisted
codes; job errors pass through the existing safe category filter. Raw provider
errors, request payloads, tokens, logs and response values never enter incident
records or incident history. Malformed credential references are represented by
an opaque hash rather than echoed as identifiers. Workflow and connection names
are current owner-visible configuration, rendered as text.

Newly recorded failed attempts have a permanent event identity. Controlled
recovery retains the run ID; a later failed worker attempt creates a distinct
incident, so resolving an earlier failure cannot hide it. Resolving one
after review does not cause the same failed attempt to be imported again. Recovery links show current run state
and identify when the incident recorded an earlier attempt. Live
conditions have one unresolved incident per resource/category. Observing recovery
resolves that incident automatically. A later recurrence creates a new episode,
preserving the old history. Increased severity reopens an acknowledged live
incident and adds a system escalation event.

Pending owner approvals appear as informational work until reminders or elapsed
decision deadlines require attention. Once the approval expires, the pending
condition recovers and an expired-outcome incident remains for review. A timed
wait is overdue after one minute beyond its saved due time. Worker outages require
no recent live heartbeat and queued work that has been eligible for at least one
minute, including manual runs on otherwise paused automations.

## Triage and recovery

Filter by state, workflow, category and severity; use **Load more incidents** for
stable cursor pagination. Header counts cover the account, not only the selected
filters. Lists show the first ten affected workflows and their total count;
incident history includes up to 100 affected workflow names. Filtering can match
any stored affected workflow even when it is beyond that display limit.

**Acknowledge** records owner attention without changing the source or retrying a
run. It persists across refreshes and background scans. **Resolve after review**
closes a historical failed/expired event; **Reopen** reverses that review when
needed. **Verify recovery** checks live source state again and refuses manual
resolution while the condition remains active. Resolution never changes a failed
job's status or claims that external effects were rolled back.

**Incident history** shows creation, acknowledgment, reviewed resolution, source
recovery, severity escalation and reopening, with actor/time metadata. Concurrent
updates use a version check; matching repeated decisions are idempotent and
conflicting stale changes return 409. Incidents are owner-scoped; team assignment
and operator roles belong to the later team-operations milestone.

**Review workflow** links to the relevant run, approval/wait inbox, bulk progress,
connection setup, trigger health or worker health. It never submits a run. Moving
to another workflow prompts before discarding unpublished local edits. For a
failed execution, the inbox fetches the exact safe historical run even if it is
outside the editor's latest-100 list. Existing explicit retry rules, windows and
bulk/continuation restrictions still apply in run history. Review previous
provider effects before retrying or creating replacement work.

## Monitoring, bounds and privacy

The API server reconciles account incidents at startup and once per minute,
independently of background worker availability. Opening/refreshing the inbox
also reconciles that account. Unique keys plus an account monitor lock prevent
duplicate incidents across API processes. No new notification delivery is added;
existing opt-in workflow alert email settings continue separately.

Historical discovery covers the last 30 days: failed-run completion dates (or
creation dates when completion is missing), and expired-pause creation dates.
Each scan imports up to 100 previously unseen failures and 100 expired outcomes.
If more remain, the response and UI report that another refresh will import the
next group. Each live category scans up to 1000 resources. A truncated scan does
not resolve unseen active incidents and reports its incomplete category.
Previously recorded history is retained until account deletion; deleting a
workflow preserves incident/audit records while removing its navigable name.

Lists return at most 50 incidents, and each detail returns the latest 50 audit
events. Cursors use creation timestamps with full stored precision and IDs as a
tie-breaker; source observations do not reorder older incidents. A new refresh
may reveal newly created episodes above an existing cursor. All endpoints require
authentication, scope queries to the owner and return `Cache-Control: no-store`.
Incident data is not written to browser storage by inbox controls. Closing the
inbox clears its rendered rows; stale responses cannot repopulate a closed or
changed inbox.

## API and verification

- `GET /flow/operations`: optional `state` (`active`, `open`, `acknowledged`,
  `resolved`, `all`), `kind`, `severity`, `automation_id`, `limit` (1–50), `cursor`.
  Returns incidents, account counts, coverage and `next_cursor`.
- `GET /flow/operations/:incidentId`: owner-scoped audit events, affected
  workflows, and the safe exact run projection for a failed-run incident.
- `POST /flow/operations/:incidentId/action`: `action` of `acknowledge`, `resolve`
  or `reopen`, with numeric `expected_version`. This API never executes recovery.

New tables/indexes are installed idempotently at Flow initialization. No incident
notes or arbitrary provider messages are accepted. Account deletion cascades the
records. Automated checks use `npm run test:flow`, `npm run test:flow-browser`
and `npm run test:flow-postgres`, covering concurrency, deduplication, recurrence,
source recovery, severity escalation, private safe projections, account isolation,
exact-run navigation and draft-preserving recovery controls. Provider responses
in existing integration tests are synthetic; inbox reconciliation itself makes
no provider requests.
