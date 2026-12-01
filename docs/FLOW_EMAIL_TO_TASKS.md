# Ready-made email → tasks

Open `/automations.html`, sign in, connect Gmail, and choose optional sender, recipient and subject rules. All supplied rules must match. Preview a fictional example, confirm the rules, and turn the automation on. Matching new inbox messages become tasks in the built-in task inbox. Users can complete, reopen, delete, or open the original email.

The first activation starts from now; it does not import old mail. Pausing and resuming unchanged rules catches up from saved progress. Changing rules starts from now. If Google expires the saved history, the user must explicitly agree to restart from now; messages in that gap are not imported.

## Operator setup

Run the usual API and worker processes against the same PostgreSQL database. Startup creates the required owner-scoped tables. Configure:

- `MORE_GOOGLE_CLIENT_ID` and `MORE_GOOGLE_CLIENT_SECRET` from a Google OAuth web application with Gmail API enabled.
- `MORE_GOOGLE_REDIRECT_URI`: an HTTPS callback ending in `/flow/gmail/callback`, registered exactly with Google.
- `MORE_GOOGLE_RETURN_ORIGIN`: optional HTTPS frontend origin when the frontend and API have different origins. The callback returns to `/automations.html` there.
- The existing stable `JWT_SECRET` used to encrypt stored connection credentials.

For local HTTPS tunnels, add the exact tunnel origin to `CORS_ORIGINS` and sign in on that origin. Auth email links and callback fallback destinations preserve an allowlisted browser/proxy origin; unapproved hosts use the configured `MAGIC_LINK_BASE_URL`. The automation sign-in link returns to the automation page.

Use HTTPS and a same-site frontend/API arrangement: the OAuth binding cookie is Secure, HttpOnly and SameSite=Lax. Browser API requests include credentials; configure existing CORS settings for the frontend origin when necessary.

The requested scope is `https://www.googleapis.com/auth/gmail.metadata`. Configure Google's consent screen and authorized test users, and complete Google's applicable restricted-scope verification/security requirements before public rollout. Automated tests use synthetic Google responses. Real consent, token refresh and inbox delivery still require live acceptance testing with the configured Google application.

The activity panel shows open and completed tasks, this month’s creation count, the allowance reset date, and the last attempted and successful Gmail checks. A successful check with no matches explains which rules to review. Refresh updates these figures; completing and deleting tasks update them immediately.

## Behavior and limits

One Gmail account and one email-to-task recipe are supported per MORE account. Tasks are stored inside MORE; external task destinations and automated replies are not implemented in this increment. The worker checks due recipes periodically, with bounded metadata reads per pass, durable history cursors, leases and duplicate receipts. Provider backoff can delay processing. This is periodic processing, not instant delivery.

The current limits are 1,000 created tasks per account per UTC calendar month and 1,000 open tasks. A blocked message keeps its place for a later retry. Closing tasks frees open-task capacity; monthly capacity resets next month. Reopening a completed task also checks the open-task limit, serialized with worker intake. Repeating an already completed update is idempotent. Deleting a task retains its duplicate receipt so the same message is not recreated.

Only selected headers and message identifiers are requested. Saved tasks contain subject, sender, list name and original message/account identifiers; message bodies, attachments and snippets are not stored. Example preview input is not saved. Grants and PKCE verifiers are encrypted; callbacks are single-use and bound to the browser and original owner. Activity is owner-scoped.

Disconnecting deletes local credentials and pauses processing while retaining tasks and duplicate protection. It does not revoke the grant in Google's account settings; users can remove MORE there separately. Reconnecting a different mailbox pauses the recipe and resets its cursor for explicit setup.

## Validation

`npm run test:email-task-template` checks rule matching and spoofed display names. `npm run test:flow-browser` includes guided setup, consent, rule changes, task actions, rendering safety, mobile layout and anonymous preview. `npm run test:flow-postgres` covers encrypted OAuth grants, refresh concurrency, stale callbacks, activation, bounded history paging, deduplication, ownership, pause fencing and history expiry against real PostgreSQL with synthetic provider responses.
