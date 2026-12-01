# Per-action checkpoints and controlled recovery

New cloud execution segments save encrypted state at step boundaries and record
receipts around provider requests. A failure or worker interruption does not
queue a retry automatically. Open a failed run from history or the operations
inbox, then choose **Checkpoint recovery** to inspect the saved version, current
boundary, action receipts and earlier recovery decisions.

## Choose a recovery outcome

- **Resume from saved boundary** continues a `ready` checkpoint. Earlier
  completed steps are skipped; the saved state and exact producer outputs are
  restored. This does not apply current editor changes.
- **Finalize completed run** handles a crash after final completion was saved
  but before the job status was updated. It records success on the same run ID
  without executing workflow actions again.
- **Retry uncertain action** is available for an `in_flight` receipt. The request
  may already have reached the provider, including when no response was received.
  Check external effects and explicitly accept the possibility of duplication.
- **Record confirmed completion and continue** requires that same explicit
  review and the normalized JSON output of the completed action. The server
  restores the action output and source binding, adds its completion receipt,
  then continues after it without calling that action again.
- **Cancel remaining work** clears retained state and ends recovery. Earlier
  external effects are preserved; cancellation does not determine whether an
  uncertain request succeeded.

The failed-run whole-workflow retry route refuses executions that already have
a durable checkpoint. Older failures without checkpoints retain their existing
explicit retry rules. Checkpoint recovery does not edit saved definitions or
repair invalid input/configuration. If a pinned configuration is wrong, review
prior effects before cancelling and submitting corrected work as a new run.

## Confirming provider output

Supply the same normalized result shape the connector would return, with no
credentials or private authorization fields. HTTP accepts bounded JSON. Native
connectors require their result objects: Slack `ok/channel/ts`, GitHub
`number/url`, Notion `id/url`, and Airtable `id/base_id/table_id` or batch
`records/count/base_id/table_id`. Batch Airtable records contain `{id,index}`.
The Airtable destination must match the original request and every original
batch record needs confirmation. A partial external batch outcome must be
reviewed separately, rather than declared complete with missing records.

Confirmed JSON is limited to 16 KB, 12 nested levels, safe keys, and finite
numbers. Existing 1 MB state and 2 MB retained-output limits still apply. Values
are encrypted in the continuation and never placed in receipt/history metadata.
The editor clears entered output when recovery succeeds or the run dialog
closes; it does not persist it in local/session storage. Lost-response retries
reuse the same request ID for the same decision while the panel remains open.
After reload, inspect current state before submitting another decision.

## Receipts and provider idempotency

Before a provider callback, the worker commits an `in_flight` receipt and its
pre-action checkpoint. After success, the receipt and next-state checkpoint
commit in one transaction. If that transaction cannot be confirmed, the earlier
receipt remains uncertain; the worker never assumes that a write did not happen.
Internal steps also have saved boundaries. Safe simulation writes no receipts
or checkpoints and never contacts providers.

For an HTTP action whose target explicitly supports `Idempotency-Key`, choose
**Idempotency header → key**. The worker supplies an opaque stable key for that
run and node, reusing it during an authorized retry. Keys differ across nodes
and new runs. This does not establish a provider guarantee: check the target's
key semantics, retention window and request-body requirements. Request templates
and input stay pinned; credentials continue to resolve under current access.

Native Slack, GitHub, Notion and Airtable writes in this increment do not gain
an unsupported idempotency claim. Their receipts still prevent accidental replay
of completed steps, and uncertain retries require owner review. The system does
not promise exactly-once external effects. Creating a new run intentionally has
a new identity and may repeat earlier effects. A later failed attempt on the same
recovered run creates a new operations incident; an earlier reviewed failure
stays resolved.

## Persistence, authorization and limits

Recovery decisions are owner-only, authenticated and version-checked. A
client-generated UUID request ID plus a hash of the decision makes matching
repeated requests idempotent. Reusing a request ID with changed content returns
409. Decisions keep node/attempt/boundary metadata and a sanitized failure trace,
never confirmed output. Stale worker attempts cannot overwrite a newer attempt.
Recovery queues the same job rather than adding a replacement or a usage charge.
Queue capacity is rechecked under the workflow admission lock; lock contention
or a full queue returns 429 and preserves the failed checkpoint for another try.

The first checkpoint removes original input from the job payload in the same
transaction as saving encrypted state. Checkpoints bind the run, owner,
automation and definition fingerprint, using the existing AES-256-GCM secret-box
key derived from `JWT_SECRET`. Keep this key stable across API/worker processes.
A wrong key, altered binding or missing state fails before remaining actions.
Checkpoint-enabled cloud definitions must fit within 256 KB, and checkpoints
within 4 MB. Execution state, source-output, step-count and log limits remain
bounded across resumes. Active provider deadlines still apply per worker segment.

Recovery state expires after seven days without a new pause installation.
Completed checkpoints retain only safe result metadata; successful/cancelled or
expired state is cleared by the worker cleanup loop. Pause/wait installation
atomically moves approved state into a new checkpoint before consuming its old
ciphertext; saving another pause clears the duplicate recovery ciphertext. This
closes the restart gap between approval resume and the next executed step.

A queued run whose published definition changed before its first execution still
fails closed under the existing revision policy. Once execution starts, recovery
uses its saved definition even if later edits occur. This increment does not pin
all queued jobs to a historical version at admission.

Bulk item recovery is allowed only while the parent batch remains active/paused.
Cancelling a batch clears item checkpoints and prevents new recovery decisions.
Boundary checks stop remaining actions when cancellation is observed; an action
already in flight can still finish. A running item stopped at such a boundary
can appear failed and needs the same external-effect review. The operator can
recover a failed item while its batch is paused, then separately resume unstarted
items once item failures are resolved.

## API and verification

- `GET /flow/:id/runs/:runId/recovery`: safe checkpoint metadata, allowed actions,
  receipts and latest 50 recovery decision records. No ciphertext or raw values.
- `POST /flow/:id/runs/:runId/recovery`: `action` (`resume`, `finalize`,
  `retry_uncertain`, `confirm_completed`, `cancel`), `expected_version`, and UUID
  `request_id`. Uncertain choices require `confirm_uncertain: true`; confirmed
  completion additionally requires `output`. Success returns the same `job_id`.

Responses are owner-scoped and non-cacheable. Private state is encrypted;
receipt/decision metadata is retained until job/account deletion. New schema is
installed idempotently during Flow initialization. The worker must run for
queued recovery and retention cleanup.

Run `npm run test:flow-checkpoint-recovery`, `npm run test:flow`,
`npm run test:flow-browser`, and `npm run test:flow-postgres`. Checks include a
real SIGKILL/completion-boundary recovery, encrypted state, exact source outputs,
pinned continuation, uncertain provider responses, stable optional HTTP keys,
concurrent request deduplication, queue/version/attempt fences, cancellation,
expiry, account isolation, lost-response UI behavior and storage privacy.
Provider responses are synthetic; live target idempotency verification remains
separate.
