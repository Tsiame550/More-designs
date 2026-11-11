# Published connection readiness

Expand **Connection readiness** in Automation and choose **Check published
connections**. This explicitly performs read-only provider probes against the
saved workflow, excluding unpublished canvas changes. It does not run actions,
change enablement, create jobs or enforce a new activation gate.

The authenticated endpoint `POST /flow/:id/readiness` first looks up the workflow
by owner. Missing or inaccessible workflows return 404 before any provider call.
Invalid graphs return a blocked report. The report includes the snapshot
fingerprint, graph validity, stale flag and per-action status: blocked, review
or checked. No credentials, destination identifiers, raw provider responses or
provider error text are returned.

Checks cover saved credential existence and hostname matching, then use existing
fixed-endpoint connection probes. GitHub repository and Notion parent-page
visibility use the existing destination probes. Slack authentication is checked;
channel delivery remains unverified. Airtable destination access, custom HTTP
authentication and all write permissions remain review items. Missing or rejected
connections are blocked; timeouts, limits and unavailable probes require review.

At most the first six external actions receive live probes, in batches of three.
Repeated credentials and destinations share probes within the request. Remaining
actions are explicitly marked for individual review. A second owner-scoped read
flags the report stale if the published definition changed during checking.
Browser results clear on workflow changes, cloud saves and connection events;
in-flight results from an invalidated context are discarded. Checks describe
access at check time and cannot guarantee later delivery or permissions.

Verification: `npm run test:flow-readiness`, the full Flow suite's authenticated
owner-isolation checks, and synthetic readiness browser coverage in
`npm run test:flow-insights-browser`. No live provider credentials are used in
tests. Real write access still needs a user-reviewed cloud test.
