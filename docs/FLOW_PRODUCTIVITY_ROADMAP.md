## Current priority: ready-made automations

Users should be able to choose an outcome and complete a short guided setup. The first implemented increment is **Turn customer emails into tasks**, available at `/automations.html`: Gmail connection, plain-language rules, example preview, explicit activation, and a built-in task inbox. See [setup and rollout requirements](FLOW_EMAIL_TO_TASKS.md). Google application configuration and live acceptance testing remain necessary before rollout.

Next, validate this complete journey with nontechnical users, then add the next requested ready-made outcome and external task destinations. Email replies should require a separate preview and approval design. Keep the advanced workflow editor available for users who need it.

# MORE Flow productivity implementation sequence

Each milestone must include working product behavior, recovery handling,
account isolation, meaningful tests, and documentation. A test fixture alone
does not complete an integration. Production provider authorization is verified
separately from automated synthetic tests.

| Stage | Deliverable | Acceptance |
| --- | --- | --- |
| 1a | Slack OAuth lifecycle | Rotation, health, browser binding and reconnect UX. Implemented; live Slack app verification remains. |
| 1b | Airtable OAuth | PKCE linking, safe rotation, permissions, health, stable reconnect IDs and existing action/discovery integration implemented; live Airtable app verification remains. |
| 2 | Useful event triggers | Airtable new-record polling implemented with durable cursors, receipts, leases, partial admission and trigger health. Live provider verification remains. Form, email, spreadsheet, CRM and file events remain future provider increments. |
| 3 | Visual field mapping | Implemented: upstream field picker, typed JSON destinations, transforms, missing-value rules, explicit private previews, diagnostics and shared simulation/worker execution. See field-mapping guide; live provider verification remains. |
| 4 | Bulk processing | Implemented: durable per-item jobs, pinned definitions, paged intake, Airtable cursor imports with record receipts and shared account/base pacing/cooldown, progress, cancellation and reviewed continuation. Nested collection loops and native Airtable batch writes implemented. Loops around selected canvas steps and additional provider pagination/rate budgets remain. |
| 5 | Human approval and waits | Owner-only approvals and waits implemented with encrypted checkpoints, pinned continuations, explicit scalar review, idempotent decisions/timers, deadlines and in-app reminders/expiry. Delegated approvers and external reminder/escalation delivery remain follow-up work. |
| 6 | Operations inbox | Account-scoped incident inbox implemented: failures, connections, bulk/trigger health, approvals and worker availability; affected workflows, versioned acknowledgment/resolution, recovery/recurrence audit and safe recovery links. Team assignment follows team roles in stage 8. |
| 7 | Execution reliability | Per-action encrypted checkpoints and receipts, explicit uncertain-outcome review, pinned recovery, same-job resume/finalization and stable opt-in HTTP idempotency keys implemented. Native provider guarantees and admission-time pinning for all queued runs remain follow-up work. |
| 8 | Team operations | Workflow owners, editor/operator permissions, shared connection controls and audit trails; support owner handover. |
| 9 | Complete business templates | Lead intake, invoice approval and customer onboarding, including setup checks and failure recovery. |
| 10 | Productivity evidence | Measure activation without help, completion without intervention, recovery time and manual work removed. Use observed results to prioritize further services. |
| Ongoing | Additional provider connections | Extend OAuth/app authorization to Notion, GitHub and future email/CRM providers according to their authentication models and the workflows being built. |

Stages overlap: every new trigger/action must adopt existing idempotency,
privacy, release and recovery protections as it is built. Stage 7 deepens those
protections rather than deferring basic correctness until then.

Current implementation starts from `fix/flow-audit-regressions` (`75ca38f`),
which fixes component insertion history, concurrent library quotas and the
Flow CI/browser regressions. Stage 1a details are in
[Slack connection lifecycle](FLOW_SLACK_LIFECYCLE.md).
Stage 1b details are in [Airtable OAuth connections](FLOW_AIRTABLE_OAUTH.md).
The first stage 2 provider is described in [Airtable new-record trigger](FLOW_AIRTABLE_TRIGGER.md).
Stage 3 is described in [Visual field mapping](FLOW_FIELD_MAPPING.md).
Stage 4 has started with [Durable bulk runs](FLOW_BULK_PROCESSING.md).
Airtable provider pagination and its shared native rate budget are implemented;
[Collection loops and native Airtable batching](FLOW_COLLECTION_LOOPS.md) are
also implemented. Loops around selected canvas steps and additional providers
remain. [Durable owner approvals and waits](FLOW_APPROVALS_AND_WAITS.md) now
implement the first stage-5 increment. The [operations inbox](FLOW_OPERATIONS_INBOX.md)
now implements stage 6 for account owners. [Checkpoint recovery](FLOW_CHECKPOINT_RECOVERY.md)
implements the first stage-7 reliability increment. The next core stage is team
ownership and operator permissions.
Additional event providers can adopt the existing durable admission pattern.
