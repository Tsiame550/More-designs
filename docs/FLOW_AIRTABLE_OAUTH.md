# Airtable OAuth connections

Users can connect Airtable from **Connections → Connect Airtable** without
copying a personal access token. Name the connection, approve access in Airtable,
then select it in an Airtable workflow step. OAuth connections appear beside
existing bearer-token connections in the saved connection list and editor pickers.
The existing record action and base/table browser support both connection types.

## Deployment

Register an Airtable OAuth integration. Configure these on the API server and
workers, alongside their shared `DATABASE_URL` and `JWT_SECRET`:

```env
MORE_AIRTABLE_CLIENT_ID=YOUR_CLIENT_ID
MORE_AIRTABLE_CLIENT_SECRET=YOUR_CLIENT_SECRET
MORE_AIRTABLE_REDIRECT_URI=https://YOUR_API_HOST/flow/airtable/callback
MORE_FLOW_HTTP_ALLOWED_HOSTS=api.airtable.com
```

Keep any other API hostnames already present in the allowlist. A client secret
may be omitted only for an Airtable integration registered without one. The
callback must use HTTPS, have the exact path above, and have no query or fragment.
Serve the editor and API from the same site for the secure callback cookie.

Register scopes `data.records:write` and `schema.bases:read`. The user chooses
which bases or workspaces to grant access to; resource permissions still apply.
The application currently creates records and browses base/table structure.
Record-content read permission is requested only when the user selects
**Allow record reading in approved bases (needed for triggers)**. Register the
optional `data.records:read` scope in the Airtable app to support this choice.
Reconnect an existing write-only connection with this option to activate the
[new-record trigger](FLOW_AIRTABLE_TRIGGER.md); its credential ID stays the same.
Previously granted read access is preserved on later reconnects. Existing
write-only grants continue refreshing without being silently upgraded.

Follow [Airtable's OAuth integration guide](https://airtable.com/developers/web/guides/oauth-integrations)
for app registration and distribution. Configure the provider's required public
support, privacy and terms information before making the integration available
outside development. Protocol behavior follows
[Airtable's OAuth reference](https://airtable.com/developers/web/api/oauth-reference).

## Token lifecycle and recovery

- Access tokens and rotating refresh tokens are encrypted in the existing
  owner-scoped credential store. Token values and PKCE verifiers never appear
  in workflow JSON, metadata responses or browser storage.
- Grants use PKCE S256, single-use ten-minute state receipts, and an HttpOnly,
  Secure, SameSite=Lax browser-binding cookie restricted to the callback path.
  Both the browser binding and server state must match. Cancellation consumes
  the state and preserves existing connections.
- Requests refresh expiring access on demand with a two-minute margin.
  PostgreSQL row locking serializes refresh across workers and API instances.
  Replacement access and refresh tokens, scope and expiry commit together.
- Rate limits, provider conflicts, uncertain network outcomes and malformed
  responses back off without looping or dropping the stored refresh token.
  Expired refresh credentials and rejected grants require explicit reconnect.
- A reconnect preserves the credential ID already referenced by workflows.
  Generation checks prevent two competing reconnect callbacks from overwriting
  each other. Deleting a connection invalidates pending reconnect receipts.
- A provider 401 records a reconnect requirement for the observed access token;
  known expired access records a temporary refresh problem instead. A
  resource-specific 403 records a permissions issue without revoking access to
  other bases. Late responses cannot overwrite newer token generations or clear
  a recorded revocation. Record creation is never automatically replayed.
- Health metadata is refreshed on focus and once per visible minute. A notice
  above the sidebar menus remains visible when Connections is collapsed. Reading
  metadata does not call Airtable; revocation is detected by an action, destination
  lookup or explicit access check. There is no provider-health sweep or email
  alert delivery in this milestone.

Disconnecting/removing a connection deletes MORE's stored tokens. It does not
revoke the integration in Airtable; users can revoke access in Airtable settings.
Personal-access-token connections keep their existing behavior and are not
converted to OAuth automatically.

## Verification

- `npm run test:flow-airtable`: existing action tests plus PKCE, encrypted opaque
  tokens, scope validation, state expiry/replay and public/confidential clients.
- `npm run test:flow`: full Flow regression suite.
- `npm run test:flow-browser`: publication/account regressions and the Airtable
  connection UX, redirects, reconnect requests, cancellation and removal.
- `npm run test:flow-postgres`: actual OAuth routes/session checks, eight concurrent
  refresh callers, replacement-token use, stable reconnect IDs, competing callbacks,
  grant revocation, backoff, stale-response protection, discovery and record creation.

Automated tests use synthetic provider responses and disposable PostgreSQL.
Live app registration, consent, access to selected bases, token refresh, revocation
and reconnect must still be verified with the deployment's own Airtable app.
