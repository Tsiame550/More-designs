# MORE Flow productivity implementation sequence

Each milestone must include working product behavior, recovery handling,
account isolation, meaningful tests, and documentation. A test fixture alone
does not complete an integration. Production provider authorization is verified
separately from automated synthetic tests.

| Stage | Deliverable | Acceptance |
| --- | --- | --- |
| 1a | Slack OAuth lifecycle | Rotation, health, browser binding and reconnect UX. Implemented; live Slack app verification remains. |
| 1b | OAuth for additional native services | Start with Airtable; connect without copying API keys, refresh safely, show permissions and recover from revoked access. Extend to Notion/GitHub according to their provider authentication models. |
| 2 | Useful event triggers | Select a polling/event provider, persist cursors, deduplicate deliveries, recover after downtime, and show trigger health. Add form, email, spreadsheet, CRM and file events incrementally. |
| 3 | Visual field mapping | Inspect representative trigger/step output, choose fields, preview transformations and flag missing/type-incompatible mappings. Keep sample data private and explicitly retained. |
| 4 | Bulk processing | Durable bounded loops, pagination, batching, provider rate limits, per-item progress and cancellation. Preserve successful items across recovery. |
| 5 | Human approval and waits | Durable pause/resume, authorized approvers, deadlines, reminders and escalation. Resume once even after duplicate responses. |
| 6 | Operations inbox | Account/team-scoped incidents with cause, affected workflows, safe recovery choices, acknowledgment and resolution. Include connection problems. |
| 7 | Execution reliability | Provider idempotency, uncertain-outcome handling, checkpoints and controlled resume without repeating completed external actions. Pin in-flight runs to published versions. |
| 8 | Team operations | Workflow owners, editor/operator permissions, shared connection controls and audit trails; support owner handover. |
| 9 | Complete business templates | Lead intake, invoice approval and customer onboarding, including setup checks and failure recovery. |
| 10 | Productivity evidence | Measure activation without help, completion without intervention, recovery time and manual work removed. Use observed results to prioritize further services. |

Stages overlap: every new trigger/action must adopt existing idempotency,
privacy, release and recovery protections as it is built. Stage 7 deepens those
protections rather than deferring basic correctness until then.

Current implementation starts from `fix/flow-audit-regressions` (`75ca38f`),
which fixes component insertion history, concurrent library quotas and the
Flow CI/browser regressions. Stage 1a details are in
[Slack connection lifecycle](FLOW_SLACK_LIFECYCLE.md).
