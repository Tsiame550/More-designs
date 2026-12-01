# Codebridge local draft recovery

Unsaved changes are backed up in browser local storage after a short typing debounce, on failed saving, and when leaving the page. Backups contain code, head content, libraries, settings and project name. Separate session entries prevent one editor tab from deleting another tab's backup.

After the project successfully loads from the cloud, Codebridge checks for a local draft in the same account/API/project scope. It offers the most recent differing draft:

- **Restore draft** loads its content into the editor and queues a cloud save. Its recovery copy remains until saving succeeds. If current unsaved edits would be replaced, the editor asks first.
- **Keep cloud version** dismisses and removes that offered draft without saving or replacing the loaded code.

A message identifies drafts whose original cloud version differs from the current cloud version. Nothing restores automatically. Older independent session drafts are retained; cleanup does not erase unrelated session backups.

Account scope uses the authenticated token's subject when available, so normal token renewal retains recovery access. The storage key contains a SHA-256 scope digest, not the token. Tokens without a subject are scoped by a digest of the token and API address. This browser-side scoping supplements normal project authorization; recovery is offered only after cloud loading succeeds.

Local backup is not an offline project loader. Storage can be blocked, full, cleared or unavailable; an unavailable-backup message leaves editing and cloud saving operational. Browser crashes can still lose the last brief typing interval. Recovery data remains on the current browser until acknowledged saving, explicit dismissal, or browser storage removal.

Run `npm run test:codebridge-drafts` for recovery, changed-cloud messaging, account/project separation, code-pane restoration, failed-save retention, successful cleanup, dismissal and storage failure tests.
