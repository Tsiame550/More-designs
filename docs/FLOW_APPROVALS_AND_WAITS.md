# Durable owner approvals and waits

Add **Owner approval** or **Wait** from Core steps. These are cloud execution
boundaries: earlier actions finish, the run saves an encrypted continuation and
releases its worker slot. Approval or timer completion queues that same run ID
once. Its next worker starts after the pause, preserving earlier outputs and
using the original workflow definition, even if the editor has since changed.

## Configure and review

An approval has a static prompt, owner approver, decision deadline of 1–604800
seconds, and an in-app reminder interval of 60–604800 seconds. Only the saved
workflow's owner may approve, reject or cancel. Arbitrary user IDs and dynamic
prompts are rejected. Delegated/team approvers are not implemented in this
increment.

Optional **Review fields** are up to ten JSON paths, for example
`[["invoice","number"],["invoice","amount"],["customer","name"]]`.
The paths read the execution state at the approval boundary, including earlier
step outputs. Configure only the fields needed for the decision. In **Automate →
Approvals & waits**, click **Review configured details** to reveal those values.
Only scalar values are returned; strings are truncated to 256 characters and
objects/missing fields show as unavailable. Unsafe paths and private-looking key
names are rejected, but the heuristic cannot recognize every sensitive scalar.
Review fields and prompts are intentional saved configuration.

The inbox normally returns only pause/run/step IDs, state, a version fingerprint,
deadlines, reminder counts and decision metadata. It never returns the encrypted
checkpoint or raw run input. Explicit review has a separate owner-authenticated,
non-cacheable endpoint. Values stay in the dialog's memory/DOM, render as text,
and clear when hidden, refreshed, closed or left. Automatic inbox refresh pauses
while review values are displayed. They do not enter browser storage or history
results.

**Approve and resume** confirms the decision, queues remaining work and records
the actor/time. **Reject** and **Cancel remaining** cancel the unexecuted work and
delete the retained checkpoint. Duplicate matching responses return the original
decision without queueing again; conflicting or late responses cannot override
it. An approval decision cannot cancel effects that happened before the pause.

## Waits, reminders and deadlines

A Wait has a duration of 1–604800 seconds. No worker sleeps for that duration;
the timer is persisted in PostgreSQL. A running worker scans timers and queues
due waits. Waits cannot be approved/rejected but the owner can cancel them while
pending. Timers are not promises of exact wall-clock execution: worker downtime,
queue load and another running job of that automation can delay continuation.

In-app reminders flag owner attention at the configured interval, coalescing
missed intervals during downtime into one reminder. Approval expiry cancels
remaining work and stays visible in the inbox as expired. This is the current
deadline handling; external email/Slack reminders, delegated escalation and
team assignment remain follow-up work. No external messages are sent by this
feature.

The worker must run for timer wakeups, reminders, expiry and cleanup. Decisions
are accepted through the API even if it is offline; the continuation waits in
the queue. Dates in the editor display in the browser's local time zone.

## Checkpoints and recovery

The checkpoint contains the pinned definition, next step, step count, execution
state, required source outputs and bounded prior trace/log state. It is encrypted
with AES-256-GCM using the application's existing secret-box key derived from
`JWT_SECRET`. Keep that key stable across API/worker processes and restarts.
Decrypting a checkpoint with a changed key fails closed before remaining actions.
Flow/credential access to the database and key must remain restricted.

Checkpoint insertion and transition to `waiting` commit together, atomically
removing original input from the job payload. Waiting runs hold no worker lease,
are excluded from orphan recovery, and count toward the 100-run pending queue
bound. Resuming retains the same job and usage receipt; it adds no new monthly
run charge. The job attempt counter advances for each worker segment. Claiming
a continuation atomically transfers its state into an encrypted per-action
checkpoint before consuming the pause ciphertext. Remaining steps then execute
under [controlled checkpoint recovery](FLOW_CHECKPOINT_RECOVERY.md). A stale worker's completion/failure cannot overwrite a newer
attempt.

If a worker crashes before committing a pause, existing orphan recovery fails
the running job rather than replaying effects. If it crashes after a saved pause,
that pending state survives. If it crashes during a resumed segment, orphan
recovery again fails it without replay. Ordinary failed-run retry rejects runs
that have used a continuation; inspect checkpoint recovery to preserve completed
actions and explicitly review uncertain effects before authorizing recovery.
This preserves prior actions but does not claim exactly-once provider writes or
automatic recovery from uncertain external outcomes.

Pause workflows are limited to 256 KB definition JSON; checkpoints to 4 MB. The
existing 1 MB state, 2 MB retained source outputs, 300-step and bounded-log limits
still apply across continuations. Deadlines/durations are at most seven days;
unconsumed encrypted state expires one day after the configured due time (at
most eight days from pause). Expired queued continuations are cancelled, and
terminal/expired state is cleaned by the worker. Multiple sequential approvals
and waits have separate receipts. A pause at the final step can resume directly
to completion.

Bulk runs treat waiting items as active, so they do not admit the next item while
an earlier one awaits a decision or timer. Bulk cancellation/expiry also cancels
waiting jobs, clears retained continuations and removes unstarted input. A
currently running action can still finish; external effects are not rolled back.

Local Run stops at these cloud-only steps. Safe simulation skips approvals and
wait durations without saving checkpoints, authorizing decisions or contacting
providers. It can use explicit mock outputs to check downstream mappings.

## API and verification

- `GET /flow/:id/pauses`: the owner's latest 100 pauses, metadata only.
- `GET /flow/:id/pauses/:pauseId/review`: explicit scalar review fields for a
  pending, unexpired owner approval. No checkpoint is returned.
- `POST /flow/:id/pauses/:pauseId/resolve`: `action` of `approve`, `reject` or
  `cancel`. Expired decisions return an expired outcome; conflicting decisions
  return 409. Cross-owner access returns 404; authentication is required.

New schema is installed idempotently during Flow initialization. Tests include
`npm run test:flow-pauses`, `npm run test:flow`, `npm run test:flow-browser` and
`npm run test:flow-postgres`. Coverage includes encrypted state, exact source
outputs, pinned versions, concurrent responses/timers, reminders, deadlines,
worker-attempt fencing, fresh-process continuation, bulk cancellation,
authenticated owner isolation and safe review rendering. Provider responses in
automated tests are synthetic; live integration verification is separate.
