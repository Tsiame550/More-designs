# Slack connection lifecycle

The first productivity milestone deepens the existing Slack OAuth connection.
It supports encrypted rotating access and refresh tokens, durable health,
browser-bound OAuth callbacks, and a persistent reconnect notice in Flow.

## Deployment

Configure `MORE_SLACK_CLIENT_ID`, `MORE_SLACK_CLIENT_SECRET`, and
`MORE_SLACK_REDIRECT_URI` on the API server **and workers**. All processes
must share `JWT_SECRET` and `DATABASE_URL`. Never place secrets in frontend
configuration or workflow definitions. The callback must be the exact HTTPS
API URL registered in Slack, such as `https://example.com/flow/slack/callback`.
Serve Flow and its API from the same site so the OAuth browser cookie works.

The Slack app requests bot scopes `chat:write` and `channels:read`. Public
channel browsing lists channels the bot has joined; private channel IDs still
require manual entry. Existing chat-only installations can still send messages.
Reconnect to grant channel browsing permission.

New installations work with or without Slack token rotation enabled. Existing
non-expiring tokens remain supported. To move an existing installation to
rotating tokens, enable rotation in the Slack app and reconnect through OAuth.
MORE does not automatically exchange legacy tokens through `oauth.v2.exchange`.
Slack's rotation setting cannot be disabled once enabled; validate your
development app first. Provider behavior follows
[Slack's token rotation documentation](https://docs.slack.dev/authentication/using-token-rotation/).

## Refresh and failure behavior

- Each Slack action, access check, and channel lookup resolves the current
  account-owned connection before contacting Slack.
- Access expiring within two minutes is refreshed on demand. PostgreSQL locks
  the connection row during refresh, serializing API and worker processes.
  The replacement access token, refresh token, and expiry commit together.
- Network errors, malformed responses and rate limits preserve the stored
  credentials and set a shared retry delay. An access token still valid for at
  least ten seconds may finish the requested operation; expired access fails
  without sending a message. These failures do not trigger a new OAuth prompt.
- Rejected or revoked credentials persist `reconnect_required`. Further calls
  stop contacting Slack until the account reconnects. Messages are never
  automatically replayed after an authorization failure.
- Health updates match the ciphertext that produced the observation. A slow
  response cannot overwrite a later reconnect or recreate a disconnected row.
- Missing optional channel-browsing permission does not block chat-only actions.

Health metadata contains a controlled status/error code, last verification
time, granted scopes, expiry and an automatic-refresh flag. It never includes
access tokens, refresh tokens, ciphertext or raw provider errors.

The reconnect notice appears above the editor's sidebar menus, including when
Connections is collapsed. Review connection opens the Slack controls. While
the page is visible, metadata refreshes every minute and on focus. These reads
do not call Slack. Revocation is detected by an action or explicit access check;
there is no background provider-health sweep or email delivery in this milestone.

## OAuth boundary

State is single-use, account-owned and valid for ten minutes. Authorize also
sets an HttpOnly, Secure, SameSite=Lax browser cookie restricted to the callback
path. A callback must match both the browser cookie and database state. Denial
consumes the valid state; completion clears the browser cookie. Starting a new
authorization in the same browser replaces the previous browser binding.

## Verification

- `npm run test:flow`: connector behavior, isolation and existing Flow regressions.
- `npm run test:flow-browser`: reconnect notice, review navigation and existing
  publication/account behavior, using synthetic endpoints.
- `npm run test:flow-postgres`: real transaction locking with eight concurrent
  refresh callers, replacement refresh-token use, backoff, revocation, stale
  response protection, secret privacy and actual OAuth callback routes. Provider
  replies are synthetic; the database is a disposable PostgreSQL container.

Before enabling a production Slack app, complete a live OAuth install, confirm
the workspace and permissions, exercise rotation in the development app, revoke
access to verify the notice, and reconnect. Automated tests do not grant Slack
app registration, distribution approval or production credentials.
