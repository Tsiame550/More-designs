# MORE Flow — Account Usage Tracking (Feature 4)

## Scope

MORE now has account-level cloud-run **metering**, separate from the existing
per-workflow Operations analytics. This is a foundation for future plan
allowances and billing, **not a payments implementation or a statement of
charges**.

The **Automation → Usage & limits** button opens a read-only account-wide
summary with the selected UTC month, total cloud jobs newly queued, allowance
(if explicitly configured), remaining allowance, breakdown by run origin
(manual, scheduled, webhook, retry), and daily counts.

A run is metered when a **new Flow job is accepted and queued**, even if it
later fails or is cancelled. This is a clear and auditable unit, but is
**not** the same as completed runs, successful provider requests, individual
steps, or billable credits. A retry creates a new job and is counted as an
additional run; redelivery with the same webhook idempotency key does **not**
create or count another job. Rejected admissions, capacity failures, duplicate
webhooks, and expired retries are not counted.

## Database design

`src/lib/flowUsage.js` creates two PostgreSQL tables:

- `flow_usage_events`: one immutable, metadata-only row per newly queued
  job, keyed by job ID; user, workflow identifier, UTC month/date, run
  origin. **No payloads, outputs, errors, API credentials or prices.**
  There is deliberately no FK to `jobs`: the usage record survives
  retention cleanup of old completed job rows.
- `flow_usage_monthly`: per-owner, per-UTC-month admitted counter. An
  atomic conditional PostgreSQL upsert handles concurrent requests across
  API replicas, automation workers and multiple workflows in the same
  account.

`src/lib/flowAutomations.js` records metering inside the **same database
transaction as the queued job**. The admission layer has already applied
webhook deduplication and queue/rate protection. If accounting fails or a
configured allowance is exhausted, the transaction rolls back the new job
and the usage event together. Since the scheduler catches 429 responses
*inside* a transaction, it now uses a PostgreSQL SAVEPOINT around each
scheduled admission: rejected queued jobs and usage events roll back before
the next scheduled time advances. This must remain true as the system evolves.

There is **no retroactive charge or count** for old runs. Metering begins
when this feature is first deployed and the new tables have been created.

## Allowances and configuration

By default, usage is **unlimited**. The system does **not** enforce paid
plans, payment collection, subscriptions, invoice generation, or a default
charge per run.

An operator may set `MORE_FLOW_MONTHLY_RUN_LIMIT` to a positive integer
between 1 and 10,000,000. This enables the same number of admitted cloud
runs per account per UTC month across **all** its automations. The 429
response indicates `Monthly cloud-run allowance reached` and includes a
`Retry-After` header approximating the next UTC month boundary.

The variable is **opt-in and global**; it is not yet a plan-specific
entitlement or per-account override. All deployed API and worker replicas
must use the **same value**, or requests could be accepted under inconsistent
limits even though the database counter remains atomic. Do not interpret
this as commercial pricing. If the variable is absent/empty, no monthly cap is imposed.
Invalid settings throw a clear error on Flow initialization.

A production billing implementation requires separate design decisions on
plans, currency, taxing jurisdictions, payment providers, subscription
state, refunds, exceptions, failed runs, webhook retried deliveries, account
ownership, storage retention, compliance and customer communications.
**Do not quietly connect this meter to payments.**

## API and privacy

`GET /flow/usage?month=YYYY-MM` returns one owner's aggregate usage,
with `month` omitted defaulting to the current UTC month. Allowed months
are current through the previous 11 UTC months; invalid/future months
return HTTP 400. The normal Flow authentication middleware protects
this endpoint. The API never reads raw job payloads or secret values.

The usage view uses text nodes (not HTML interpolation of external data)
and displays metadata-only aggregates. The same account-scoped usage data
is available even when no particular saved workflow is selected.

The event ledger is retained to support future accounting reconciliation.
**There is not yet an automatic retention or export policy for the ledger.**
Define this with the product's actual privacy and finance requirements
before launch, rather than silently deleting accounting records.

## Tests

- `npm run test:flow-usage`: unit-level month validation, quota, duplicate
  job counting, account scoping, simulated transaction rollback, source
  breakdown and UI/API wiring.
- `npm run test:flow-api-isolation`: actual HTTP route handling with fake
  signed-in identities; account A cannot see account B's aggregate counts.
- `npm run test:flow`: includes usage and existing Flow tests.
- `npm run test:flow-postgres`: disposable Docker Postgres verification
  for concurrent quota admissions across different automations, replayed
  webhook IDs, account isolation and no orphaned metering events. This
  never uses an existing development/production database.

Code is committed on the `work` branch. Full local Node and Docker
regressions, browser acceptance and production rollout **are pending**.

## Codex engineering handoff

1. Add browser E2E cases for loading/current/prior months, empty data,
   login failures, 429 allowance status, and responsive dialog behavior.
2. Stress-test the PostgreSQL conditional upsert under multiple processes,
   concurrent webhooks, manual enqueues and scheduler workers.
3. Review month/day attribution around UTC rollover, application/db clock
   skew and retries held across midnight.
4. Implement an operator dashboard showing aggregated capacity and health,
   without exposing other customers' account data.
5. Develop a deliberate retention/export and reconciliation policy for
   usage events, and an opt-in migration strategy for users with old jobs.
6. Only after commercial decisions, introduce **versioned, account-specific**
   plan entitlements and billing with customer-visible terms. Do not charge
   users based merely on this initial metering implementation.
7. Preserve transactional atomicity, duplicate webhook non-counting,
   owner-scoped reads and unmetered safe simulations as invariants.

Note: **Testing Lab simulations are not cloud jobs** and therefore never
consume a monthly run allowance. Version history operations also do not
consume cloud-run allowance.

## Workflow breakdown and allowance warnings

The account usage summary includes `workflows`: the busiest 50 workflow IDs,
current owner-visible names, queued-run counts and a `deleted` flag. Ordering is
by count descending, then ID for stable ties. `other_workflow_runs` reports the
remaining queued-run count; `workflow_breakdown_limit` is 50. Grouping uses only
the signed-in owner's metering events and joins names on both workflow ID and
owner. Deleted workflow events remain counted under “Deleted workflow”; no job
payloads or outputs are read. Names reflect current names, not historical names.

The UI places the breakdown in a text dropdown and displays an allowance
warning at 80% usage, or a reached-limit message when no runs remain. Warnings
apply only to an explicitly configured current-month limit. Historical months
still make no claim about historical allowance settings. The UI clears the
previous month's results while loading and on failed refreshes.

Verified with isolated usage tests, disposable PostgreSQL deletion/owner checks,
and `npm run test:flow-insights-browser` covering escaped names, private version
previews, current/historical month warnings and error cleanup. These checks do
not constitute a live-provider or production acceptance test.
