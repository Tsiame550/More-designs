# MORE Flow — Workflow Forking (Feature 5)

## Purpose
Fork a currently published automation or an earlier published version into a separate, paused workflow. The source is unchanged. Forking a pinned checkpoint does not copy the pin itself.

## User interface
- Automation → Fork published creates a copy of the latest server-saved workflow.
- Automation → Version history → Fork this version creates a copy of the selected historical snapshot.
- Users name the new workflow and confirm that unpublished editor edits are not included.
- The fork opens as an independent saved automation; it stays paused until explicitly enabled.

## API
POST /flow/:id/forks requires an authenticated owner.
Payload: {"name":"My sandbox","expected_fingerprint":"<64-char SHA-256 hex>"}
Optional historical source: {"version_id":"<published version ID>"}.
The editor supplies a current source fingerprint to prevent stale forks. Input only accepts name, version_id and expected_fingerprint; it rejects enabled, secrets and caller-defined workflow bodies.
Responses: 201 paused new automation and source IDs, plus a fresh webhook secret if applicable; 400 bad input; 404 missing or other-owner resource; 409 stale source; 413 oversized snapshot; 422 invalid historical definition; 500 unexpected error.

## Security and operational behavior
- Owner and version access are checked inside a PostgreSQL transaction holding the source row lock.
- Every fork starts enabled=FALSE and next_run_at=NULL. No jobs, queued executions, source checkpoints or prior run histories are cloned.
- A webhook fork creates a new secret; the original hash and URL are never reused or returned. Copy the newly issued URL immediately because it is shown once.
- Calendar rules may be copied but remain inactive until the user explicitly enables the fork.
- Account-owned saved connection references may remain inside workflow nodes; validate them before activating the new workflow.
- Only the response carries origin IDs. Persistent fork ancestry and merging are not yet supported.

## Verification
- npm run test:flow-forks: isolated fork validation, no-provider calls, and UI wiring.
- npm run test:flow-api-isolation: authenticated endpoint ownership.
- npm run test:flow-postgres: real database fork, history, and webhook-secret checks with disposable Docker PostgreSQL.
- npm run test:flow includes fork tests.
Runtime npm tests, Docker execution and a browser walkthrough still need verification before production use.

## Codex refinements
Add browser end-to-end tests, concurrent fork/update rollback tests, idempotency keys to prevent duplicate forks, production quotas, branch provenance metadata and safeguards for connection references. Do not automatically enable forks or reuse provider credentials.

## Retry-safe requests

Fork requests optionally accept `idempotency_key` (1–128 letters, numbers,
underscores, periods, colons or hyphens). The browser retains the same key and
exact request body after uncertain network/server failures during the current
page session. Explicit client rejections clear the pending intent. Reloading
clears the browser's pending intent; this is not cross-device retry recovery.

The source row lock serializes matching requests. The first successful request
returns 201; replay returns 200 with `replayed: true` and the same owned fork.
Replays are resolved before source-freshness checks. Reusing a key with different
options returns 409. Deleting the resulting fork leaves a receipt tombstone;
retrying returns 409 rather than silently creating another workflow. Receipts
are removed when their source workflow or owner is deleted.

Receipts store identifiers and a request hash, never raw webhook secrets.
Only the original creation response includes a newly generated webhook secret;
a replay cannot recover it. If that response was lost, rotate the recovered
fork's secret before using its webhook. Existing forks are returned in their
current state; replay never pauses or rewrites an already edited fork.

Verified in disposable PostgreSQL: six concurrent identical requests produce
one fork, replay after source changes, conflicting options, owner isolation,
and deleted-fork retries. Existing isolated fork and full Flow tests also pass.
