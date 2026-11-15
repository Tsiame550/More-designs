# MORE Flow — cloud automations and HTTP actions

## Run the services

Start the API with `npm run server` and a separate background worker with
`npm run worker`. Both require the existing PostgreSQL configuration.
Workflows and schedules are persisted in `flow_automations` and job history
in `jobs`. The worker checks due schedules approximately every 15 seconds.
Schedules support either a rolling minute interval or a calendar time in a chosen IANA time zone.

Open `/flow.html` while signed into MORE. Create a workflow, select the
trigger, **Save to cloud** and **Enable automation**. Edits pause a stored
automation until deliberately enabled again. **Run workflow** runs the
browser preview; **Run in cloud** queues the saved definition on the worker.

Webhook trigger URLs are only displayed upon creation. Store the secret URL
securely. A lost URL requires a new webhook automation.

## HTTP request action (Phase 3 initial integration)

The HTTP request node sends a JSON POST from the server worker. It cannot run
inside the local/browser preview. Configure an HTTPS URL, a JSON body and an
output field. Variables such as `{{customer}}` interpolate workflow data.

**This action is disabled by default** until a deployment administrator sets
`MORE_FLOW_HTTP_ALLOWED_HOSTS` to exact, comma-separated hostnames, e.g.:

```
MORE_FLOW_HTTP_ALLOWED_HOSTS=api.example.com,hooks.example.org
```

Only HTTPS, default port, no credentials in URL, and exact hostname matches
are accepted. Redirects are forbidden, and each request has an 8-second timeout
and 16 KB body/response limit. Request targets are checked for local/private
IP addresses, but **DNS can change between checking and connecting**. For
production, enforce outbound network restrictions at infrastructure level too,
including preventing access to private networks and cloud metadata endpoints.
Do not allowlist an untrusted hostname. Do not store credentials directly in
workflow URLs or JSON; future integrations need a dedicated encrypted secret
store.

The current action is a foundational JSON POST integration, not a full OAuth
connector or a general-purpose arbitrary HTTP client.

## Verify

```bash
npm run test:flow
npm run server
# Separate process:
npm run worker
```

For an end-to-end check, configure a test webhook receiver in your allowlist,
save a Flow containing a trigger → HTTP request → log node, and use **Run in
cloud**. Then inspect Recent runs. Run a scheduled workflow with the browser
closed to verify continuous worker operation. Automated tests cover core
behavior but do not replace a live deployment/database test.

## Slack integration (first dedicated app connector)

MORE Flow now supports a **Slack message** node through Slack OAuth v2. The
user connects one Slack workspace per MORE account. The app requests only
the bot `chat:write` and `channels:read` permissions. A workflow sends a message to a
Slack channel/conversation ID using the server-side encrypted bot token.

1. Create a Slack app in Slack's developer dashboard and enable OAuth.
2. Add bot OAuth scopes `chat:write` and `channels:read`.
3. Register exactly `https://YOUR_MORE_HOST/flow/slack/callback` as a
   redirect URL. Use the HTTPS origin that hosts MORE's API.
4. Configure the API server and the background worker with the same
   `JWT_SECRET` and `DATABASE_URL`. Add these to both API server and workers:

```env
MORE_SLACK_CLIENT_ID=YOUR_SLACK_CLIENT_ID
MORE_SLACK_CLIENT_SECRET=YOUR_SLACK_CLIENT_SECRET
MORE_SLACK_REDIRECT_URI=https://YOUR_MORE_HOST/flow/slack/callback
```

5. Open `/flow.html`, select **Connect Slack**, approve the requested scope
   in Slack, then choose a workflow with a **Slack message** node.
6. Configure its destination channel ID (e.g. `C12345678`) and message.
   Invite the Slack bot into the channel. Save to cloud, then select
   **Run in cloud** or enable a schedule.

Slack tokens are encrypted using MORE's existing credential encryption
module, not stored in localStorage or in workflow definitions. OAuth state
expires after ten minutes and is single-use. Disconnect removes the token
from MORE. You can also revoke the app in Slack workspace settings.

Token rotation, durable connection health, public member-channel browsing,
and reconnect notices are implemented. See [Slack connection lifecycle](FLOW_SLACK_LIFECYCLE.md)
for setup, refresh behavior, failure handling and verification.

**Limitations:** One workspace per MORE account and text messages only.
Revoked access requires the user's approval through OAuth again. The
implementation is covered by synthetic provider and real PostgreSQL tests;
live authorization still requires configuring and testing your own Slack app.

```bash
npm run test:flow
```

See `docs/CODE_COMMENTS.md` for code commenting conventions.

## Worker crash recovery

MORE Flow now checks for **orphaned executions** once per minute while a
worker is running. A job is considered orphaned only when it has been marked
running for at least five minutes and its owning worker has no recent healthy
heartbeat. It is marked **failed** with an explicit error, rather than silently
remaining running indefinitely.

**Recovery never automatically retries a Flow execution.** A worker can crash
after an external service already accepted a request but before MORE saved the
success result. Automatic replay could therefore send the same Slack message
or create the same external record twice. Review any side effects before using
the existing manual retry action.

The recovery query changes only `flow.run` jobs and does not interfere with
other background job types. Completing or failing an already recovered job
cannot overwrite its terminal status. Worker health diagnostics continue to
show whether the worker is reporting heartbeats.

Run `npm run test:flow-recovery` for the targeted unit checks or
`npm run test:flow` for the full Flow suite. Test against a live PostgreSQL
worker before relying on crash recovery in production.

## Execution debugger

Open **View all** in the saved workflow's Recent runs panel. Select any
execution to see its status, error, timeline and step-by-step execution. Click
a step to highlight the corresponding node on the current canvas. A workflow
can be edited after a historical run, so the canvas is only a visual guide;
step IDs from an old definition might no longer match current nodes.

New failed runs retain a diagnostic sequence of completed/failed steps, stored
in the job's result. These failure traces intentionally exclude raw inputs,
output data, logs, and node snapshots. Old failed executions cannot be
reconstructed retroactively and may show only their original error message.

**Retry failed run** still requires explicit confirmation. It uses original
input with the latest saved definition; previous actions could already have
succeeded before a failure, so retry can duplicate external effects.

Run `npm run test:flow-debugger` for the focused tests or
`npm run test:flow` for the full suite. A live PostgreSQL worker test is
still required before calling the debugger production-verified.

## Execution safeguards: concurrency, webhook deduplication and deadlines

- **One active job per automation:** PostgreSQL prevents simultaneous
  `flow.run` jobs for the same automation, even when several workers are
  processing the queue. Jobs for other automations can run concurrently.
  Extra runs remain queued until the active run finishes. The partial unique
  index is the final concurrency guard across workers.
- **Optional webhook idempotency:** Send an `Idempotency-Key` header
  (1–128 ASCII letters, numbers, underscore, dot, colon or hyphen) when
  POSTing an event to a Flow webhook. Repeating the key for the same automation
  returns HTTP 202 with the same `job_id` and `duplicate: true`. Calls
  without this header continue to create separate jobs. Keys persist with the
  job record; send a fresh key for each new logical event. Reusing a key with
  different content still returns the original execution.
- **Execution duration:** The engine checks a maximum 120-second
  *cooperative* deadline at action boundaries. Connector network timeouts
  remain independent. This is not a hard kill switch and cannot forcibly
  interrupt a hung promise; avoid claims of guaranteed hard cancellation.
  Actions may already have completed externally when a deadline is reached.

Run `npm run test:flow-protection` for focused checks, or
`npm run test:flow` for the complete suite. Live PostgreSQL multi-worker
contention, scheduling, and webhook delivery tests remain necessary before
production use.

**Migration caution:** Creating `idx_flow_one_running` requires that no two
jobs are already marked running for the same Flow automation. Inspect and
reconcile legacy duplicates before upgrading a database with existing runs;
never silently replay previously executed external actions.

## Admission control and queue monitoring

MORE Flow now applies database-backed capacity checks to new manual,
scheduled, retried and webhook executions:

- **100 pending or running jobs per automation**. New external/manual
  requests receive HTTP `429` and `Retry-After: 60` when the workflow queue
  is full. Scheduled intervals are skipped while saturated rather than
  creating an unbounded backlog. All decisions use transactions that lock
  the automation row, including in multi-process deployments.
- **60 new webhook deliveries per minute per automation**. A durable
  PostgreSQL minute bucket enforces the limit across API instances. Repeat
  deliveries with a previously accepted `Idempotency-Key` return the same
  job ID without consuming another rate slot.
- **Scoped worker diagnostics** now report queue capacity, current-minute
  webhook usage, worker heartbeat and stalled job counts for the user's
  selected automation. The editor warns when the pending queue approaches or
  reaches capacity. Expired rate buckets are pruned periodically by workers.

**Operational considerations:** The limit is per automation, not a per-IP
edge firewall. Protect public webhook endpoints with your gateway's request
rate and body-size limits as well. This quota does not automatically refund
an accepted webhook when a downstream action fails. Clients should honor
`Retry-After` and use stable idempotency keys when repeating deliveries.
Avoid using an identical key for different logical events.

The `db.transaction()` helper now returns its callback's committed result;
that is needed for create/queue operations to return the generated job ID.

Focused checks: `npm run test:flow-protection`. Run the full Flow suite
with `npm run test:flow`. Before deploying, test the new admission table,
concurrent webhook delivery and schedule saturation against real PostgreSQL.

## Operations dashboard

Open a saved automation in **MORE Flow → Recent runs → View all** to see
its Operations overview above the run list. The period dropdown switches
between the last 7 and 30 days. The dashboard includes:

- Total executions, success rate (succeeded / completed), average elapsed
  milliseconds (from job enqueue to finish), queued/running pressure.
- Daily UTC execution bars grouped by success, failure and unfinished/other.
- Aggregated failure categories such as worker interruptions and time limits,
  without exposing raw error messages or workflow data.

The metrics endpoint is `GET /flow/:id/metrics?days=7` (also accepts
`days=30`). It is authenticated and requires that the workflow belongs to
the signed-in user. All database aggregates are scoped to the user and
workflow; data from other users and raw execution payloads are not returned.

The trend displays calendar-day bars while headline aggregates use a rolling
7/30-day window, so counts on the first boundary day can differ. This is a
read-only dashboard, not a billing or SLA accounting source. A success rate is
shown as unavailable when there are no completed jobs.

Run `npm run test:flow-metrics` for the focused mock tests, or
`npm run test:flow` for the full Flow suite. Verify against PostgreSQL and
the live editor before deployment.

## Dashboard operational alerts

Open a saved automation in **MORE Flow → Worker health → Operations**
(or **Recent runs → View all**) to inspect current operational warnings above
the performance charts.

The authenticated endpoint `GET /flow/:id/alerts` returns only read-only
categories and descriptions scoped to the automation owner. It currently
detects: three consecutive completed executions ending in failure; an enabled
workflow with an offline worker and queued jobs; queue saturation; and stalled
running jobs. An idle or paused workflow does not raise a worker-offline alert.

Warnings refresh when the Operations dialog opens or when **Refresh** is
pressed. They are **in-app observations only**: this version does not yet
send email, mobile push notifications, or continuously monitor outages while
the browser is closed. No external actions are automatically retried.
The alert response does not include run payloads, credentials or raw errors.

Run `npm run test:flow-alerts` for the focused checks and
`npm run test:flow` for the broader suite. Verify worker heartbeat behavior
and the alert display against a live database before production release.

## Persistent incident history and optional email alerts

MORE Flow now stores alert incidents in `flow_alert_history` for each saved
automation. An active incident is unique by automation and condition, so
polling does not generate repeated records or messages. A recovered condition
is marked **Resolved**; a later recurrence creates a new incident.

The API server checks conditions every minute independently from the Flow
worker. This permits worker-offline alerts while the worker itself is down,
provided the API server and database are running.

**Operations → Email operational alerts** is off by default. The user must
explicitly opt in for each automation, and an SMTP server must be configured
using the application's existing `SMTP_HOST`, `SMTP_PORT`,
`SMTP_USER`, `SMTP_PASS` and `EMAIL_FROM` settings. Without SMTP the
option is unavailable. Opting out cancels pending unsent messages. Old
incidents are never emailed just because the user opted in later.

Alerts are sent to the email address already associated with the account;
users cannot supply arbitrary recipients. Messages include only predefined
alert categories and explanatory text, not workflow input, output, secrets or
raw provider errors. An email is claimed once by the database; if the mailer
fails or a process crashes mid-send, manual inspection may be needed. This
at-most-once approach avoids deliberate automatic repeats that could spam
users, but cannot guarantee delivery. No push notifications are implemented.

Authenticated endpoints:
- `GET /flow/:id/alert-history` returns the latest 50 incidents.
- `GET /flow/:id/alert-preferences` returns the opt-in setting and SMTP
  availability.
- `PUT /flow/:id/alert-preferences` accepts a JSON boolean
  `email_enabled`, and only the automation owner can update it.

Run `npm run test:flow-alert-notifications` for focused tests and
`npm run test:flow` for the Flow suite. A live PostgreSQL and SMTP test
remains necessary before production release.

## Controlled beta preflight

Run `npm run check:flow-beta` on the machine hosting MORE after updating
`work` and starting the API and worker with your usual configuration.
This is **read-only**: it starts a PostgreSQL read-only transaction and
rolls it back. It checks the Flow tables/indexes, duplicated running jobs,
worker heartbeats, current queue totals, and possibly stranded email claims.
It never runs workflows, sends mail, fixes records or performs migrations.

The command exits with code 1 when required checks fail. Missing worker
heartbeats will therefore fail the check even if the API itself is healthy.
A potentially stranded email marked `sending` may need manual investigation
rather than an automatic resend.

The alert reconciler now locks its automation row **before** evaluating the
current alert conditions. This avoids older concurrent observations being
applied after newer state has already been recorded.

Focused preflight test: `npm run test:flow-beta-preflight`.
The broader suite is `npm run test:flow`.
These mocked and source-level checks do not replace a genuine PostgreSQL
multi-worker test, live SMTP delivery test or a browser walkthrough.

## Rollback-only PostgreSQL smoke test

Run the new `npm run test:flow-db` only after explicitly setting
`MORE_FLOW_BETA_SMOKE=1`. It requires `DATABASE_URL` and a database
account with insert/update permissions on users, automations, jobs, and
alert history.

The script creates a synthetic account, automation, jobs and incidents inside
a single transaction. It checks webhook idempotency, the single-running-job
index, job completion and re-claiming, and active alert uniqueness with
resolution. **All synthetic records are rolled back**, including when an
assertion fails. It does not invoke the worker, HTTP actions or SMTP, and
does not edit existing user records. This is a database integration test,
not a substitute for multi-worker or live email testing.

For a non-mutating check use `npm run check:flow-beta` instead. For unit
simulation run `npm run test:flow-db-unit`. The database smoke test is
intentionally NOT included in the normal `npm run test:flow` suite because
it requires explicit authorization to use a real PostgreSQL database.

An alert now records `email_started_at` when claimed for SMTP delivery.
The preflight uses that timestamp to flag potentially stranded sending
messages. Pending email notifications for resolved conditions are cancelled,
and only active incidents can be claimed for email. Messages already being
sent cannot be reliably cancelled.

## Advanced manual node connections

MORE Flow's advanced canvas now supports direct node wiring. Drag from an
output handle on the right of a node to the input handle on the left of another
node. Or select an output handle and then click the destination input. With
a keyboard, focus an output handle and press Enter/Space, then focus the
destination input and press Enter/Space. Press Escape to cancel.

Condition nodes have distinct **True** (green, upper) and **False** (rust,
lower) outputs. Reconnecting one branch replaces only that branch. Ordinary
nodes have one outgoing path. Targets may have only one incoming connection,
triggers cannot be destinations, and cyclic connections are rejected
(including cycles in disconnected draft sections). Invalid changes leave the
existing wiring intact.

The right-side inspector **Add connection** action remains supported and
uses the same shared connection planner as direct canvas wiring. No
workflow schema change is required; existing saved flows continue working.

Run `npm run test:flow-connections` for the targeted regression checks and
`npm run test:flow` for the wider suite. Interactive pointer/keyboard
behaviors still need a browser acceptance test on the local MORE instance.

## Advanced manual editing: undo/redo and wire selection

The canvas now has **Undo** and **Redo** buttons and keyboard shortcuts:
Ctrl/Cmd+Z to undo, Ctrl/Cmd+Shift+Z to redo, when focus is outside editable
form controls. Native text-field undo is preserved while typing. The editor
keeps up to 80 snapshots in memory for the current editing session. New edits
discard redo history. Loading a saved cloud automation resets the history
boundary so undo cannot unexpectedly switch to a different workflow.

Clicking a wire (or focusing it and pressing Enter/Space) selects its source
node and focuses the corresponding **Remove** action in the inspector. Removing
the connection is explicit, not automatic. Subsequent edits can be undone.

This history is intentionally client-side and session-scoped; it does not
change cloud automation versions or restore deleted server-side jobs.
Run `npm run test:flow-edit-history` for focused regression checks.
Browser interaction testing is still required for mouse, touch and keyboard.

## Advanced manual preflight validation

The advanced workflow editor now includes a **Validate** action near the
canvas controls. It opens a compact inspector report with clickable issues,
highlighting the affected nodes. A report is cleared when the workflow
changes, so stale diagnostics are not presented as current.

Preflight checks graph structure (including unreachable nodes and invalid
connections), missing condition paths, invalid Set/Output field names,
HTTPS request endpoint and JSON syntax, and essential settings for GitHub,
Airtable, Notion and Slack actions. A missing True/False path is a warning,
not necessarily a blocking error, because terminating that path can be
intentional. Other actionable errors block local **Run workflow** and
**Save to cloud** until corrected.

The in-browser preflight does **not** verify that third-party credentials
are still valid, that URLs are reachable, or that provider actions will
succeed. The server continues to validate the workflow graph independently
when saving. Credentials are never read or displayed by the diagnostic
report.

Focused regression test: `npm run test:flow-diagnostics`. The full suite
is `npm run test:flow`. Browser interaction testing remains pending.

## Advanced manual editor: upstream variables

The node inspector now offers an **Insert variable** picker alongside text
fields that accept templates. It suggests top-level keys from manual trigger
JSON plus outputs from ancestor steps connected upstream of the selected
node. A selected variable is inserted at the caret as `{{field_name}}`;
the user can also type template expressions manually. Variables from future
(downstream) steps are not suggested.

This picker is intentionally advisory: a field produced on only one branch
might not exist on another execution path. It does not retrieve credentials,
query external services, execute workflows, or prove that a variable will be
present in every run. Nested paths can still be entered manually when the
underlying data supports them.

Run `npm run test:flow-variables` for focused regression checks and
`npm run test:flow` for the full Flow suite. Browser behavior remains to
be tested on the user's local instance.

## Advanced manual editor: variable reference validation

The **Validate** panel now checks `{{variable}}` references in supported
step configuration fields and direct condition field references. The check
uses example trigger input (when supplied) and the output names of steps
connected upstream of each node.

It distinguishes references that are produced only later in a workflow,
references absent from the example input, and nested example fields that do
not exist. Each diagnostic links to the affected node. Unverified data is
reported as a **warning**, not a blocking error, because webhooks and other
real triggers can provide different payloads from the sample. Connector
output objects may contain nested properties whose schemas are unknown, so
the preflight does not incorrectly reject those references.

This is static analysis only. It doesn't fetch secrets, make provider calls
or guarantee every runtime variable exists. Test with
`npm run test:flow-variable-checks`, or include the check in
`npm run test:flow`. Browser walkthrough remains pending.

## Privacy-first advanced step debugger

New successful cloud executions persist only step status, time, branch, and a
**field-name/type summary** of each completed step and final output. The
workflow engine still handles real data in memory while running, but the
successful job result no longer stores raw result values, provider responses,
or log message contents for debugging. Fields whose names resemble tokens,
passwords, credentials, session secrets, or API keys are omitted even from
these summaries.

The local inspector and execution console now display field names and broad
types instead of raw snapshots or log values. The cloud run-history view no
longer displays raw `result.data` or `result.logs`, including for
historical runs whose records used the previous format.

**Important migration limitation:** this change does not delete raw data
already persisted by earlier successful runs. Older database records may
still contain sensitive payloads and should be reviewed and purged using a
separate, explicitly approved migration before production release. Existing
job input payloads and raw error messages also require a separate retention
and redaction audit. This is a privacy improvement, not a claim of complete
end-to-end data minimization.

The dedicated test is `npm run test:flow-debug-privacy`. It uses fake
provider responses containing secret sentinel values to verify that new
success results omit them. Browser walkthrough and live PostgreSQL
verification remain pending.

## Failed-run error privacy and legacy history API

Failed Flow runs now store **generic classified error messages** rather than
raw provider exception strings. Examples include connection authorization,
rate limiting, network failure, timeout and unavailable service. Failed-step
traces are rebuilt from allowlisted node IDs, type, status and branch fields,
with generic error labels only. This protects new failures even when a handler
throws before its normal workflow execution stage. Worker console messages
also avoid printing raw Flow provider exceptions.

The owner-scoped `GET /flow/:id/runs` endpoint now projects **both new and
legacy** job results through an allowlist before responding. Previously stored
raw snapshots, provider results, final data and log values are not returned,
while safe field names/types from newly summarized successful runs remain
available for debugging. This does **not** physically erase existing values.

**Retention remains an open beta requirement:** earlier job records and queued
input payloads may still contain customer data in PostgreSQL, and retrying a
failed job currently requires its original input. A destructive cleanup or
retention policy must be designed and reviewed before launch; this change
intentionally makes no irreversible deletions. Database access and backups
must still be protected.

Run `npm run test:flow-safe-errors` for focused regression tests, or
`npm run test:flow` for the full suite. Live DB and browser checks are
pending.

## Successful Flow job input minimization and retention audit

Successful `flow.run` jobs now clear their original trigger input in the
**same PostgreSQL UPDATE** that marks the job succeeded. The job retains
only `payload.automationId` for history, ownership queries and metrics.
Other job types are not changed. Flow job results remain the safe
field-name/type summary from the advanced debugger.

**Failed Flow executions are different:** the current explicit failed-run
retry feature depends on the original input. Failed, queued and running
jobs retain their input for now; a separate retention limit and retry-expiry
policy is still required before launch. Existing successful records are
**not** backfilled by this change, nor are historical records deleted.

Run `npm run check:flow-retention` on an authorized development database
to obtain aggregate counts of terminal jobs retaining input, counts older
than seven days and possible legacy raw result records. The command is
**strictly read-only** and intentionally prints no customer values.
Database backups and retention requirements must be reviewed before
implementing historical cleanup. This audit is not a production-ready
retention policy.

Use `npm run test:flow-input-retention` for the targeted mocked SQL
regression. Live PostgreSQL verification remains pending.

## Failed-run retry expiry (advanced beta)

A failed Flow execution can now be retried only within a bounded time after
its recorded `finished_at` timestamp. The default window is **7 days**.
Operators may set `MORE_FLOW_RETRY_DAYS` to a whole number from **1–30**;
invalid settings are rejected rather than silently extending the window.

The owner-scoped retry endpoint checks the deadline **before reading the old
input or queuing another job**. Expired runs return HTTP 410 with a short
message. Missing or malformed completion timestamps cannot be used to bypass
expiry. The existing retry warning about possible repeated external writes
still applies to valid retries.

**Important:** expiry currently prevents replay but does **not** erase old
job input or earlier database backups. Failed-run payload cleanup must be
designed and reviewed separately, because it is destructive and affects the
existing retry behavior. The read-only retention audit still reports retained
historical inputs. Nothing in this change automatically deletes old data.

Test with `npm run test:flow-retry-expiry` or `npm run test:flow`.
Browser and live PostgreSQL acceptance tests remain outstanding.

## Cloud retry origin tracking

A queued failed-run retry already carries `payload.retryOf`. Completed
`flow.run` jobs now preserve this **source job ID** alongside
`payload.automationId` when deleting customer input on success. Keeping the
retry ID is necessary for the partial unique `idx_flow_single_retry` index:
previously, removing `retryOf` on successful completion could permit a
second retry of the same original failure.

The authenticated execution-history API returns a narrowly validated
`retry_of` UUID, if present. The monitoring UI displays **Retry of** in
the run list and **Retried from** in the execution details, and shows
**Retried as** on an original run when the corresponding retry is in the
current owner's recent history. No original workflow input is exposed.

**Existing-data caveat:** previously completed retries that had their
`retryOf` metadata erased cannot automatically be linked back to their
original runs. This change preserves lineage for new completed retries;
it does not guess historical relationships or modify old database records.

Test with `npm run test:flow-retry-lineage`, or `npm run test:flow`.
Live PostgreSQL verification is still required.

## High-priority reliability fixes

### Webhook delivery identity survives completion

Successful jobs retain `automationId`, optional `retryOf`, and optional
`idempotencyKey` as metadata. Trigger input is still removed in the same
completion statement. The existing unique index and admission lookup therefore
continue to reject redelivery after success. A key is scoped to its automation;
the same key remains independent in another automation. Preserve this metadata
in any future retention or archival operation.

This change prevents further loss of delivery keys. It cannot reconstruct keys
already removed from historical successful jobs by earlier versions. No existing
jobs are replayed or rewritten by this fix.

### Verified account-scoped drafts

Flow now resolves `/auth/me` before restoring a browser draft. The verified
account ID selects both its draft storage and its session selection metadata.
Cached `more_user_id` values are not trusted to choose the owner. Anonymous work
uses a separate namespace. An invalid authenticated session does not fall back
to another account's or anonymous saved data. A changed token invalidates the
open editor and reloads before it can write or publish under the new session.

The old shared `more.flow.v1` value is kept, but is not automatically imported:
there is no trustworthy owner recorded on that legacy draft. Previously saved
cloud workflows remain available through the cloud workflow chooser. Existing
JSON backups can be imported explicitly by their owner.

### Local backup is separate from publication

Local **Save** confirms only browser durability. Cloud run/enable checks compare
the actual definition and trigger settings with the current published workflow.
Definition object-key order is ignored, matching PostgreSQL JSONB semantics.
Reloading unpublished edits restores the draft while retaining the cloud-run
block. Pausing an active automation remains available even with unpublished
editor changes.

When a cloud request is in flight, users can continue editing. Its response
acknowledges only the submitted content: newer changes stay backed up locally,
are labelled unpublished, and cannot be run in cloud until published. Trigger
edits are not overwritten by the follow-up refresh. Starting a new editor
context while saving prevents the old response from attaching itself to the
new draft. Rejected saves leave the existing publication comparison intact.

### Regression coverage

`npm run test:flow-publication` checks publication comparisons and actual
webhook admission/completion modules with simulated storage. It covers pending
and completed redelivery, retained retry lineage, removed input, and independent
keys across automations. This is not a live PostgreSQL test.

`npm run test:flow-browser` uses Chromium and a synthetic loopback API to test
verified account isolation, ignored legacy data, local-save/reload publication
guards, JSONB key order, rejected saves, edits during saving, reload recovery,
and pausing an active workflow with unpublished changes. It does not send
requests to external providers. Flow CI now runs both the normal suite and this
browser regression.


### Execution resource and side-effect safeguards

Flow preflights every set/output field before the first action, so an unsafe
field on a downstream node cannot cause earlier provider writes. Connector
request fields still undergo their existing validation before their request.

HTTP, GitHub, Airtable, Notion and Slack read response streams with a 16 KB
byte cap, cancelling at the first oversized chunk. Slack OAuth exchange uses
the same reader. Existing request timeouts remain in effect. A response error
after a provider accepted a write does not undo that write; no automatic replay
has been added.

Execution input and accumulated state are limited to 1 MB of serialized UTF-8
JSON. Logs are limited to 64 KB. Cloud workers disable raw step snapshots;
local preview snapshots stop at a total 2 MB and mark later snapshots omitted.
Cloud per-step field lists are consequently empty, while final field shape
metadata remains available. These limits apply inside the engine; the shared
HTTP JSON parser retains its existing request limit.

`npm run test:flow-resources` checks chunk cancellation, unsafe downstream
fields before effects, metadata-only cloud traces, bounded local snapshots,
and oversized input/state rejection. Provider responses are simulated and no
live provider writes are performed by these tests.


### Manual setup guidance

Workflow checks now use account-scoped connection metadata to flag missing
API connections, mismatched credential hosts, and missing or unverified Slack
connections. Local checks show these as warnings so drafts remain editable;
cloud execution and activation require them to pass. Pausing remains available.
Click an issue to inspect its step; API connection issues also open the
connection settings. Reload the page to recheck Slack after a failed lookup.

Connection panels wait for verified account identity and reject responses after
an account changes. Stored connection metadata does not prove that a provider
token remains valid or has sufficient permissions. The worker still checks
credentials at execution; staging provider verification remains outstanding.


### Preview and real cloud tests

Preview locally runs workflows containing only local steps. If connected service
actions exist anywhere in the graph, it stops before execution and directs the
user to cloud testing. Cloud tests list every possible service action before
queueing; conditions may skip some listed actions. Cancel queues nothing.
The review does not execute templates or display message bodies or tokens.
After review, the client rechecks publication, editor generation and connection
setup. This is a real run, not a sandbox or rollback; provider writes cannot be
undone by closing the review. Workflows without service actions queue as before.
Browser regression tests exercise cancellation and explicit start against a
synthetic API, with no outbound provider writes.


### Failed-run recovery guidance

Run details explain known failure categories and offer a shortcut to inspect the
failed step on the current canvas. Missing historical steps are reported rather
than guessed. Advice uses fixed text and sanitized status metadata, never raw
provider messages. Sanitizing known error categories repeatedly preserves them.

The details count successful service steps and explain that a retry starts at
the trigger, uses original retained input and the current saved definition, and
may duplicate previous actions. Even a failed request may have reached a service.
Retry controls require published corrections and passing connection/setup checks.
The server continues to enforce ownership and retry expiry; guidance does not
promise rollback, resume-from-step, or exactly-once provider delivery.


### Guided starter mode (first increment)

“Help me build an automation” offers goal, compatible service, and starting event
choices. Team notification uses Slack; enquiry capture uses Airtable or Notion;
follow-up tasks use GitHub or Notion. Start events are manual or webhook.
The result is an unpublished two-step draft in the same manual editor, with
illustrative input and immediate setup diagnostics. Existing unsaved or
unpublished work requires replacement confirmation. Cancel leaves it unchanged.

This is a guided starter, not a complete no-code setup assistant. Users still
connect accounts, choose channels/repositories/tables/pages and map real incoming
fields in the inspector. Nothing is saved to cloud, enabled, or executed by the
wizard. Scheduling remains available in the manual editor, where users must
provide data explicitly instead of relying on illustrative customer input.


### Guided destination setup

An optional destination dropdown section now offers saved connections filtered
to the selected service, plus channel, repository, table/base or parent-page
fields. Values carry into the draft; users can leave them empty and finish later.
The wizard accepts no API secrets and cannot override action types or output
field names. Connection management remains in the existing account panels.
Airtable starters disclose their expected Name, Email and Message columns.
IDs and provider permissions are still user-supplied, not discovered or tested
live. Browser checks use synthetic connection metadata and verify host filtering
and that chosen IDs reach the generated draft without any provider write.


### Guided incoming field mapping

The guided builder accepts separate incoming paths for name, email and message.
Nested object paths such as customer.full_name update action templates and the
synthetic sample input together. No real webhook payload is captured or sent.
Unsafe/reserved segments, arrays, overlapping paths, duplicate paths and paths
over eight segments or 160 characters are rejected before replacing the draft.
Sample objects have no inherited properties. The existing defaults remain for
simple events; real webhook senders must match the chosen object structure.
Unit and browser checks cover nested mapping and rejected unsafe paths.

### Guided draft review

Guided setup first reviews the starting event, service, rendered action content
using synthetic input, and outstanding setup diagnostics. The user then chooses
Create draft. Reviewing never replaces the existing workflow or queues a run.
Editing a choice or refreshing connection metadata invalidates the review.
Preview content is inserted as plain text and excludes credential identifiers.
A complete-looking configuration does not establish provider access; the review
explicitly directs users to a real cloud test after saving and setup.


### Discover mapping paths from a sample event

The mapping section accepts a JSON object up to 16 KB and lists at most 200
supported scalar paths, up to eight levels deep. Users can select those paths
for name, email and message instead of typing them. Arrays, nulls, invalid keys
and reserved prototype segments are excluded. Sample values are cleared from
the textarea on discovery (including errors) and on closing the dialog; no
sample values are stored, sent to the server, or used by the generated draft.
Only path names populate the selectors. Draft previews and test input continue
to use synthetic values. Field selection does not verify real future events.


### Guided conditional rules

Guided workflows can optionally check whether an incoming field has a value,
equals text, or contains text. Comparisons follow the existing engine's
case-sensitive semantics. The builder creates explicit true and false paths:
the true path invokes the chosen action; the false path logs a fixed skip note.
The review explains the rule and whether synthetic input would match. It does
not predict whether future real events match. Discovered sample paths are also
available as rule-field suggestions. Comparison values are plain text capped
at 500 characters; template expressions are rejected. Existing unconditional
starters stay unchanged. Mock connector tests cover matching and skipped events;
browser tests verify the rule preview and generated configuration.


### Resume trigger settings and guided choices

Valid trigger settings now have an account-scoped local backup tied to the
selected automation ID (or the unlinked draft). Reload preserves unpublished
trigger changes as well as the canvas, and publication compares both. New-flow
and explicit load operations reset or replace the trigger backup appropriately.
Webhook secrets and run input are never part of this metadata.

The guided form separately restores its last reviewed choices, including service
IDs, mapping paths and an optional rule. It stores no API tokens or pasted sample
event values. Reopening the form does not regenerate the current canvas. Creating
a guided replacement asks before overwriting any existing local draft, including
one already saved locally. Reviewed choices are a starting point, not a reverse
conversion of manual edits. Invalid stored metadata is ignored.


### Incoming webhook setup guide

Webhook controls now explain sender configuration (POST JSON), cloud publication,
activation, worker availability, delivery keys, status codes and run-history
verification. A 202 response is explicitly described as queue acceptance rather
than successful completion. Localhost reachability and one-time secret visibility
are called out; the guide never embeds the secret URL in examples.

A bounded synthetic JSON example preserves sample-input shape while replacing
values, omitting secret-like fields and unsafe prototype keys, and reducing
arrays to one synthetic item. Users must review these illustrative values for
their sender; a generated example is not provider validation. Opening or copying
the guide sends no events. Browser checks verify no run is queued and private
sample values do not appear in the example.


### Isolated PostgreSQL integration verification

`npm run test:flow-postgres` creates a disposable PostgreSQL 16 Docker container
bound to a random loopback port. It overrides the child database URL and never
uses the caller's DATABASE_URL. It requires the postgres:16 image to be present
(`docker pull postgres:16` when needed), a local Docker daemon and Docker socket
access. Endpoint/context overrides are cleared so a saved remote Docker context
cannot redirect it. The container is removed on ordinary success or failure;
force-killing the parent can require manual removal of its more-flow-test-* container.

The tests call actual persistence, queue and scheduler modules against PostgreSQL:
concurrent webhook admission, deduplication after success/failure, input removal,
owner mutation/retry isolation, worker claiming, queue limits, concurrent retry
uniqueness and scheduler locks. They invoke no provider connector writes. A
separate CI job runs them alongside the existing simulated and browser suites.
This verification exposed and fixed completion SQL using the JSON key `?`
operator through the wrapper's `?` placeholder translator. `jsonb_exists` avoids
that ambiguity without changing the shared database wrapper.
Live provider OAuth and staging end-to-end delivery remain unverified.


### PostgreSQL HTTP boundary checks

The isolated PostgreSQL command now also mounts the actual Flow router and
real JWT/session middleware in an ephemeral loopback Express app. Synthetic
JWT signing keys are generated for the child, auth bypass is disabled, and
credential allowlisting is restricted to example.invalid. No provider network
requests are made. Tests cover create/list, webhook activation and acceptance,
concurrent delivery/redelivery after completion, invalid/paused deliveries,
owner-only mutation/run/history/retry, queue-full responses with Retry-After,
credential encryption and metadata isolation, and invalid, revoked, expired
or suspended sessions.

This harness verifies the Flow router and its database/auth dependencies. It
does not boot the entire production server or validate deployment middleware,
TLS, proxy/body-parser configuration, OAuth callbacks or live provider access.
The synthetic credential is stored only in the disposable database and deleted
before teardown; the test never consumes caller credentials or production URLs.


### Real worker lifecycle and shutdown verification

The isolated database test now starts the actual worker process in a temporary
working directory so it cannot load a project .env file. An API webhook is
claimed and executed through the real handler/engine, then inspected through
run history. Tests confirm input removal, safe output, unchanged delivery
identity and deduplicated redelivery. A test-only database trigger delays a
second completion so SIGTERM occurs with active work; the job must finish and
the worker must persist its stopped heartbeat before exiting.

This exposed competing database and worker signal handlers. Workers now opt
out of the database's default handlers, drain their active work, mark stopped,
and explicitly close the pool. Other callers retain the default database signal
behavior. The test invokes only local set/log actions; live provider execution,
deployment supervisor behavior remains a separate check.


### Abrupt worker failure and orphan recovery

The isolated suite now force-kills a real worker while completion is delayed in
the disposable database. It terminates that test worker's tagged database
backends to roll back in-flight completion, then advances persisted timestamps
instead of waiting the five-minute grace period. A fresh heartbeat must protect
an old running job; after the heartbeat is aged, a replacement worker must mark
the orphan failed without enqueueing or executing it again. Redelivery remains
deduplicated. An explicit API retry creates a separate successful job while the
original remains failed. History and process output must omit private input.

Interrupted runs now retain the safe category “Worker execution interrupted”
and explain that previous actions should be checked before retrying. No
external provider writes are used by the crash test. This tests persisted
recovery rules and process failure, not a production supervisor restart policy,
real-time five-minute waiting or exactly-once delivery to outside services.


### Read-only API connection checks

Saved API connections offer Check access for GitHub (`GET /user`), Airtable
(`GET /v0/meta/whoami`) and Notion (`GET /v1/users/me`). Endpoints are fixed in
server code, host approval and public DNS checks apply, redirects are blocked,
and responses have an eight-second timeout and 16 KB read cap. Tokens are
resolved only after an owner-scoped lookup. Results return fixed messages and
a timestamp, never provider identity or response bodies; they are not persisted
as a guarantee of future access. Other hosts report unsupported without a request.

These checks do not create messages, records, issues or pages, and do not prove
access to specific destinations. Slack remains on its separate OAuth connection
flow. Tests simulate provider responses and verify HTTP owner isolation against
PostgreSQL; browser tests cover the Check access action. No live provider token
was used to validate the new checks in this workspace.


### Slack bot access checks

The Slack connection panel now offers Check access using the fixed read-only
`GET https://slack.com/api/auth.test` endpoint. The stored bot credential is
looked up by authenticated owner; it is never sent to the browser. Public DNS,
redirect blocking, an eight-second timeout and a 16 KB response limit apply.
Results use fixed messages and exclude Slack workspace/user identity and raw
provider errors. Known revoked/invalid tokens prompt reconnection; rate limits
and temporary failures remain distinct. The check does not send a message or
prove channel membership or message permissions.

A failed or uncertain check updates local setup guidance; no lasting permission
guarantee is stored. Mock provider tests cover the request and safe failures,
PostgreSQL HTTP checks cover auth and account isolation without contacting Slack,
and browser tests cover the button. Live Slack credentials remain untested.

## Advanced scheduling: local-time daily and weekly runs

Choose **Schedule** in the editor, then **At a specific time** to select
**Every day**, **Selected weekdays**, or **Monthly** (days 1–28). Set the local time in HH:mm and an
IANA time zone such as `Africa/Maseru` or `America/New_York`. Save to
cloud and enable the automation. **Every X minutes** remains available for
existing interval-based workflows.

The time zone is saved with each calendar rule in the nullable
`flow_automations.schedule_rule` JSONB column. Existing interval schedules
keep their `schedule_minutes` and do not change behavior. Starting the API
runs `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` for existing databases.

The worker computes the next calendar occurrence in the selected time zone
rather than adding a fixed number of UTC hours. This accounts for daylight
saving changes. A local time that does not exist during a spring-forward
transition is **skipped**; a repeated local time during a fall-back transition
runs **only once that local date**. Missed scheduled occurrences are not
backfilled after downtime, and scheduling is best-effort subject to worker
availability and queue pressure; the scheduler checks for due work about
every 15 seconds. No exact-second guarantee is provided.

Editing a saved schedule pauses its automation, requiring the owner to
save and enable it again. Schedule input is validated on the server, and
local trigger settings are backed up in account-scoped browser storage.

Run `npm run test:flow-calendar` for deterministic daily/weekly/monthly/time-zone/DST
regressions, or `npm run test:flow` for the broader suite. A real PostgreSQL
test and browser walkthrough are still required before considering the
new mode production verified.

Current limitation: monthly calendar schedules support days 1–28 to avoid
ambiguous shorter months. The editor does not yet support holiday exceptions,
month-end rules or a cron expression.

## Safe workflow simulation (Test safely)

The editor now has **Test safely** beside **Preview locally**. It uses the
current canvas definition and the sample JSON input from Workflow settings.
The workflow engine executes local **Set**, **Condition**, and **Log** steps
and traces the branch selected by each condition.

All connected-service actions (**HTTP**, **Slack**, **GitHub**, **Airtable**,
**Notion**) are simulated with clearly marked placeholder objects
(`{simulated:true,provider:'...',status:'skipped'}`). No connector callback
is invoked even when one is supplied, and no network request or external
record is created by the simulation. The engine enforces the guard itself;
the UI is not the security boundary.

The execution log shows the step statuses, simulated action counts and
branch decisions. It does **not** show raw inputs, credentials, log values
or output contents. This is not a real provider test: downstream conditions
using a simulated output might branch differently with real provider data.
A successful simulation proves only the local workflow logic and shape, not
connector authorization or production delivery. Existing **Preview locally**
retains its previous restrictions on external actions, and **Run in cloud**
remains the explicit live execution path with a side-effect review.

Run `npm run test:flow-dry-run` to verify the engine skips all connector
callbacks, preserves condition branches, and rejects unsafe output fields.
The full unit suite includes it through `npm run test:flow`.
### Read-only destination visibility checks

GitHub issue and Notion page inspectors now offer Check destination visibility.
The server resolves an owner-scoped connection and uses fixed GET routes for the
configured repository or parent page. It rejects template expressions, invalid
IDs, path traversal and mismatched service connections before any request.
Existing host approval, public DNS, redirect, timeout and response-size controls
apply. The client sends only the destination fields and action type, never issue
content, page content or sample event values. Editing settings invalidates the
visible result; checks do not modify or activate a workflow.

Visibility does not prove permission to create issues or insert content, and the
result says so. Airtable and Slack destinations are not included in this check.
Provider requests are simulated in tests; PostgreSQL tests verify ownership and
invalid configuration without outgoing requests. Browser checks exercise the
inspector action and verify that no content or workflow runs are sent.


### Queued definition and simulation audit fixes

Every admitted run now captures a SHA-256 fingerprint of the current definition
under the existing automation admission lock. Execution checks the owned saved
definition against that fingerprint before any engine or connector action.
Editing a pending run's definition therefore stops that run rather than silently
running replacement actions. Explicit retry captures the current saved version.
JSONB key order does not change a fingerprint. Pausing alone does not cancel
already admitted runs with the same definition; active executions keep their
in-memory definition.

**Rollout:** legacy pending jobs without fingerprints stop safely and require
explicit retry after review. No fingerprint is guessed or backfilled from a
potentially changed definition. Definition-change failures have dedicated safe
recovery guidance. Delivery identity and retry lineage remain unchanged.

Simulation badges and trace summaries now say Simulated for skipped provider
actions. Safe summaries retain the dry-run and simulated markers, and inspector
node fields append after the trace section instead of erasing it.

Guided draft creation saves account-scoped recovery metadata containing only
mapping paths and the source definition, never sample event values. A matching
draft regenerates fixed synthetic input. Legacy reviewed choices can migrate
when they regenerate the exact restored definition. A mismatched recovery record
requires fresh test input before simulation, local preview or a real cloud test.
Users can enter that input in the trigger inspector; values stay in memory.

Real PostgreSQL regressions cover edited calendar jobs, explicit retry version
capture and fail-closed legacy jobs. Browser regressions cover legacy guided
sample recovery, mismatched-draft review, input non-persistence, simulated badges
and visible inspector traces. Live provider writes are not part of these tests.

### Multiple guided actions

Guided setup can add up to four actions after the initial goal, for five total.
Each action has its own compatible service, saved connection and destination
fields. The extra actions can be reordered or removed in the wizard; the initial
goal stays first. Review lists every action's synthetic content in execution
order and identifies setup issues by action number. No action is sent while
building, reviewing or simulating the draft.

The generated graph uses the existing engine's sequential execution. A shared
optional rule gates the entire chain. A failed action stops later actions, and
an explicit retry starts the workflow again, potentially repeating earlier
writes. Result fields are distinct even for repeated services, and do not
replace the incoming mapped root fields. All guided actions initially use the
same incoming name/email/message mappings; users can wire provider output into
later content in the manual editor when needed.

Last-reviewed choices restore the full action sequence and each destination's
settings. Existing single-action choices remain supported. Synthetic sample
recovery still checks the originating definition. Unit tests cover generated
order, shared rules, stop-on-failure, result isolation and the action limit;
browser tests cover adding, moving, removing, reviewing, safe simulation and
reload recovery. Real provider permissions and writes were not tested here.


### Browse GitHub repositories and Notion pages

Manual node settings and guided actions now offer Browse destinations for
GitHub and Notion connections. Choosing a result fills repository owner/name
or the Notion parent page ID; manual fields remain editable. This is metadata
discovery, not a permission-to-write guarantee. Listings are not persisted in
browser storage or the database, and browsing does not edit or run a workflow.

The server looks up the connection by authenticated owner, enforces the matching
service type, and uses fixed provider routes. GitHub uses GET /user/repos;
Notion uses the read-only POST /v1/search filtered to pages. Each request reads
at most 256 KB with an eight-second timeout and returns at most 20 sanitized
names/IDs. No provider URLs are followed. GitHub pagination derives page numbers
(up to 100 pages) rather than following Link URLs; Notion cursors are bounded
and validated. Responses omit descriptions, page content and credentials.
Existing deployment host approval and public DNS checks apply.

Pagination is explicit. Stale results are ignored after changing connections,
accounts or mounted editor controls. Provider access varies with token scopes
and shared pages; listing errors leave manual ID entry available. Airtable and
Slack destination listing are not included yet. Mock provider tests verify
fixed paths, metadata projection, pagination and response limits. PostgreSQL
checks verify owner isolation, and browser tests cover manual/guided selection,
pagination and stale responses without contacting live providers.


### Airtable base and table selection

The [new Airtable record trigger](FLOW_AIRTABLE_TRIGGER.md) adds durable polling
with selected fields, explicit read consent, catch-up cursors, deduplicated job
admission and trigger health. First activation starts with new records rather
than importing table history.

Airtable can now be connected through OAuth without copying a personal access
token. See [Airtable OAuth connections](FLOW_AIRTABLE_OAUTH.md) for deployment,
scopes, refresh, reconnect behavior and verification. Existing bearer-token
connections remain supported in the same pickers.

Destination browsing now includes Airtable in manual and guided actions. With
an Airtable connection selected, browse bases, choose one, then browse its tables.
Selection fills the existing base/table ID fields. Changing a base clears the
previous table selection and invalidates pending results. Manual ID entry stays
available when metadata access is unavailable.

The server uses fixed GET /v0/meta/bases and GET /v0/meta/bases/{baseId}/tables
routes, validates base IDs and bounded offset cursors, and returns only names
and IDs. Airtable pages may contain up to 100 entries. Table lists are capped at
100 with an explicit truncation message; responses over 256 KB fail safely and
leave manual entry available. Schema/field definitions are not returned.

Airtable metadata browsing requires the appropriate token metadata scope,
including schema.bases:read and access to the base. Visibility does not prove
record-write permissions or that the table has the starter's Name, Email and
Message columns. Mock provider tests cover paths and metadata projection;
browser tests cover base/table selection and clearing old table IDs. No live
Airtable credential or provider write was used for these checks.


### Slack public channel picker

Manual Slack steps and guided Slack actions can now browse public channels the
installed bot has joined. Selecting a name fills the channel ID. Private channel
IDs remain manually editable; the picker does not request private-channel read
scope, join channels or send messages.

New Slack authorization requests include channels:read alongside chat:write.
Existing chat-only installations remain valid for sending and manual IDs;
listing reports a reconnect hint if the read scope is absent. Channel browsing
uses owner-scoped stored credentials and fixed GET conversations.list requests,
with public DNS validation, no redirects, an eight-second timeout and a 256 KB
response cap. Each page projects at most 100 channel IDs/names; topics, purpose,
members and workspace identity are not returned. Pagination cursors are bounded
and encoded, never used as URLs.

Mock-provider tests verify public/member filtering, scope errors and safe
metadata projection. PostgreSQL tests verify authentication and isolation from
another user's Slack install; browser tests cover guided/manual selection and
confirm no run is queued. Live Slack permissions and credentials remain untested.

## Visual field mapping

Use **Map field** in the node inspector to select trigger fields or connected
upstream outputs, apply a transform and choose missing-value behavior. JSON
destinations preserve native value types. Preview is explicit; representative
output examples stay in editor memory and are excluded from saved definitions.
See [Visual field mapping](FLOW_FIELD_MAPPING.md) for setup, privacy, runtime
limits and verification.

## Durable bulk runs

Use **Automate → Bulk runs** to submit JSON objects as separate executions of
the saved workflow. Paged intake, item progress, pause/cancel, pinned definitions
and reviewed continuation preserve successful items across recovery. See
[Durable bulk runs](FLOW_BULK_PROCESSING.md) for limits and API details.

Bulk runs also import existing Airtable records automatically. Source leases,
cursor checkpoints and record receipts preserve progress across worker recovery.
Native Airtable reads/writes share an account/base rate budget and 429 cooldown;
progress shows source health and recovery controls. See the bulk guide for exact
coverage and limits.

Bulk collection loops now expand up to three nested arrays, preserve parent
context and optionally group leaves into durable jobs. Airtable batch mode
creates up to ten records per native request. See
[Collection loops and batch writes](FLOW_COLLECTION_LOOPS.md) for setup and
non-replaying recovery behavior.

## Durable owner approvals and waits

Core steps now include owner approval and timed wait boundaries. The cloud
worker stores an encrypted continuation and resumes after the boundary using
the original definition, preserving completed actions. **Automate → Approvals
& waits** provides owner decisions, optional scalar review, in-app reminders
and deadline outcomes. See [Approvals and waits](FLOW_APPROVALS_AND_WAITS.md)
for authorization, retention, recovery and API details.

## Account-wide operations inbox

**Automate → Operations inbox** brings failed runs, connections, bulk/trigger
health and approval/wait problems into one owner-scoped queue. Acknowledge, review
or verify recovery with durable history; recovery links preserve draft guards
and never execute workflows automatically. The original metrics view remains
available. See [Operations inbox](FLOW_OPERATIONS_INBOX.md) for detection coverage,
limits, audit behavior and APIs.

## Controlled checkpoint recovery

New cloud executions save per-action encrypted checkpoints and receipts. Failed
runs offer **Checkpoint recovery** to resume after completed work, finalize a
known completion, or explicitly reconcile an uncertain provider outcome. HTTP
actions can send stable idempotency keys when the target supports them. See
[Checkpoint recovery](FLOW_CHECKPOINT_RECOVERY.md) for limits, API and provider
guarantees.

## Ready-made automations

The guided Gmail → task inbox is available at `/automations.html`. See [Email-to-task setup, limits and rollout requirements](FLOW_EMAIL_TO_TASKS.md).
