# MORE Flow — cloud automations and HTTP actions

## Run the services

Start the API with `npm run server` and a separate background worker with
`npm run worker`. Both require the existing PostgreSQL configuration.
Workflows and schedules are persisted in `flow_automations` and job history
in `jobs`. The worker checks due schedules approximately every 15 seconds.
A schedule is an interval measured from activation; it is not a calendar cron.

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
