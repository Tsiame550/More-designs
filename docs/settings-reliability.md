# Main settings reliability

The standalone settings page initializes controls from saved preferences. Browser preferences use `more_settings:<user id>` (or `:anonymous`). Legacy editor preferences migrate, but unowned profile fields, awards and local password hashes do not migrate between accounts. Preferences are local to this browser; profile updates use the account API.

Password changes require the current password verified with bcrypt on the server. They revoke other sessions and preserve the current session. Google and email-link accounts can set a password through email recovery. The unsupported regular-account 2FA toggle is disabled rather than implying protection. Signing out other sessions calls the authenticated session-revocation endpoint and reports server failure.

Downloaded asset cache clearing removes only Cache Storage entries named `more-static-*` or `more-assets-*`. It never clears localStorage, IndexedDB, login tokens, or drafts. Profile server rejection is reported as local-only saving. Update information no longer claims a successful version check.

Connected Webworks preferences include scheduled browser auto-save and its delay, save on tab switch, zoom step/default/cursor origin, undo entry limit (the memory cap still applies), remote cursor and label visibility, comment pins/resolved comments, default PNG scale, and default responsive/semantic/accessibility/token/dark-mode code options. Explicit per-layer code options take priority. Recovery copies on page exit and manual saves remain available when scheduled auto-save is disabled.

Other settings still need integration work: arbitrary external libraries, project sharing from the standalone page, formatting preferences, units, telemetry consent, and image format/hidden-layer export defaults. This change does not claim those are implemented.

Run `npm run test:settings-reliability` for account handler and browser checks. The handler checks use a mocked database and real bcrypt; they do not exercise a live database or email provider.
