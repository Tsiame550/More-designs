# Codebridge save reliability

Codebridge queues cloud saves so only one request is active at a time. Changes made during an active save are sent afterward as a new snapshot, including the latest project name, code, libraries and settings. An older response cannot mark newer edits as saved.

The status distinguishes Unsaved changes, Saving, Saved, and Save failed. Failed requests leave editor content intact and expose **Retry save**. Ctrl/Cmd+S also retries. Reconnecting triggers another save if changes are pending. Requests time out after 15 seconds rather than leaving the status stuck indefinitely.

The Dashboard button waits for the latest save to succeed. If saving fails, it keeps the editor open. Closing, reloading, or navigating away with unsaved changes requests the browser's standard leave warning; browsers control whether that warning is displayed. Local recovery is described in [Codebridge drafts](codebridge-drafts.md). Save serialization does not provide cross-tab conflict resolution.

`npm run test:codebridge-save` runs Chromium against a local mock API. Tests hold responses while typing newer code, reject requests, retry, simulate reconnection, check the unsaved-navigation guard, and verify Dashboard navigation waits for successful saving. No live account or external API is required.
