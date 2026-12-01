# MORE Flow — Published Workflow Version History (Feature 3)

## User value

The Workflow Studio now records **published cloud workflow saves** and supports
browsing, comparing and restoring an earlier saved workflow. This is distinct
from MORE's existing file/canvas version system, and from local undo/redo.
It is not a backup of unsaved local drafts.

The editor's **Automation → Version history** button opens a compact list
of the latest 30 saved versions. Choosing a version shows a read-only,
structural comparison: node counts, changed nodes, connection count,
renaming, trigger and scheduling changes. The enhanced comparison also reports
renamed steps, type/setting changes, rewired connections and changed branch
assignments. It returns counts only, never step IDs, private labels, raw values
or destination URLs. No raw step configuration values
are rendered in that comparison.

A user can **Restore this version** only after confirmation. The server
requires an optimistic concurrency fingerprint to protect newer cloud edits.
If another session changed the published workflow, the restore rejects
with HTTP **409** and requires a refreshed history.

All true restores:
- Record the current published state as a `before_restore` version.
- Restore the historical name, definition, trigger and schedule settings.
- Force `enabled=FALSE` and `next_run_at=NULL`, preventing unreviewed
  execution of historical actions or schedules.
- Record the restored version as `restored`.
- Commit those steps in **one PostgreSQL transaction**, locked to the
  existing workflow row.
- Keep earlier versions available until normal bounded retention prunes them.

Identical saves are deduplicated and do not pause a running automation.
For workflows created before this feature, the next cloud save captures
the currently published state as a baseline, even if the save makes no changes.
On a changed save, the old state is captured **before** updating it.
Earlier unknown versions are not retroactively fabricated.

## Feature 4: Named release checkpoints

Pin up to **10 named checkpoints** per workflow beyond the **30 most recent
unpinned versions**. Choose an already published version in the version-history
dialog, name it (1–60 characters), pin it, and later rename or unpin it.
Names are unique within the workflow, case-insensitively. Pinning does not
save unsaved drafts.

The owner-scoped API is `PATCH /flow/:id/versions/:versionId/checkpoint`.
Use `{"pinned":true,"label":"Before release"}` to pin or rename, and
`{"pinned":false}` to unpin. Invalid input returns 400, missing/other-owner
resources 404, and duplicate names or quota exhaustion 409. Version list and
detail include the pin status and name; only detail exposes the historical
definition to the authenticated owner.

Pinning/unpinning is transactional and serialized with saves/restores by locking
the same workflow row. A pinned snapshot survives normal retention. Unpinning
an old snapshot may immediately prune it. At most **40 snapshots** exist per
workflow (30 ordinary + 10 pinned). Checkpoint changes never execute actions,
change schedules, or enable automation; restore still requires confirmation,
rejects stale fingerprints, and pauses the workflow. Existing webhook secrets
remain excluded from snapshots. Historical user-authored configurations can
contain literal secrets pasted by the user, so checkpoint access remains private.

Verification: `npm run test:flow-version-history`,
`npm run test:flow-api-isolation` and (with Docker)
`npm run test:flow-postgres`. Runtime and browser verification are still
required before a production launch.

## APIs

All routes are behind Flow's normal authentication middleware and scoped to
the signed-in account:

- `GET /flow/:id/versions` lists metadata and `current_fingerprint`.
- `GET /flow/:id/versions/:versionId` retrieves one owned snapshot.
- `POST /flow/:id/versions/:versionId/restore` accepts
  `{"expected_fingerprint":"<64-digit SHA-256 hex>"}`. Returns the
  restored, paused automation. Wrong-owner or missing IDs return **404**;
  stale fingerprints return **409**; malformed concurrency inputs return
  **400**. A re-restore of the current version is a no-op.

The current fingerprint is computed from the published name, definition,
trigger type and schedule settings; enabling/disabling or rescheduling
the next occurrence alone does not create a new version.

## Persistence and secrets

`flow_automation_versions` is PostgreSQL-backed, created by
`flowAutomations.init()`, with account and automation ownership keys and
cascading deletion. Snapshots are capped at **1 MB each** and retain at most
**30 versions per automation**, sorted by a monotonic sequence to avoid
timestamp ties. Recording is part of the same transaction as create/edit/
restore. No new filesystem storage or provider calls are used.

`webhook_secret_hash` is explicitly **excluded** from snapshots, history
lists and history detail. Restoring an old webhook into an already-webhook
automation retains its existing secret. Restoring an old webhook after it
had been changed to a non-webhook trigger generates a **new** secret, returned
only once to the owner as a new URL; the restored automation stays paused.
The original URL cannot be recovered from history.

**Security limitation:** historical workflow definitions may contain
literal values typed into node configuration, potentially including secrets
if an author incorrectly pasted credentials there. That is why version
detail is account-owner-only, why UI comparisons hide configuration values,
and why users should store API credentials in the dedicated connection
manager instead of putting tokens directly in workflow nodes. Production
retention and storage policies should account for this duplication.

## Tests and verification

- `npm run test:flow-version-history` checks structural diff privacy,
  snapshot filtering, API and browser wiring.
- `npm run test:flow-api-isolation` checks auth and cross-account access
  to listing, detail and restore routes with synthetic accounts.
- `npm run test:flow-postgres` uses a disposable Docker PostgreSQL DB and
  checks creation, version retention, no-op save behavior, stale-restore
  rejection, cross-account denial, restore/undo and webhook-secret rotation.
- `npm run test:flow` includes the first two tests automatically.

These tests are committed but **not yet verified on the user's PC or live
production deployment**. A real UI walkthrough and Docker suite are
required before declaring version history production-ready.

## Codex refinement tasks

1. Create browser end-to-end tests that open the history, compare versions,
   attempt restore with unsaved local edits, reject a stale restore, and
   verify that a successful restore pauses the automation and reloads the
   correct canvas.
2. Strengthen concurrency and crash tests around restore, retention,
   webhook-secret rotation and errors in transaction steps.
3. Test the enhanced node and connection comparison against actual edited
   workflows. Keep the comparison private: return only structural counts,
   never node IDs, secrets, raw settings, labels or destination URLs.
4. Consider named release checkpoints and version labels, including an
   explicit user workflow for keeping a checkpoint beyond the automatic
   retention window (with quota design).
5. Add quotas and administration for heavy users; audit histories for
   credentials inadvertently embedded in old workflow definitions.
6. Preserve account ownership, immutable snapshots, 409 stale-write
   protection, and the **restore-never-auto-enables** requirement.

If a historical definition is restored, a separately queued older job must
still pass the existing definition-fingerprint guard before execution.
Do not silently requeue or re-execute historical jobs.

Do not treat the File Studio's `/files/:id/versions` feature as equivalent:
it stores canvas files and has a different permission/storage model.

## Restore impact preview

Selecting a published snapshot now shows a short impact summary before the
collapsed detailed counts. It distinguishes an identical workflow, presentation
or name changes, and changes to execution. Step coordinates and labels are the
only node fields treated as presentation; unknown fields are conservatively
reported as behavior changes. Top-level definition settings also count as
behavior changes. This is a structural comparison, not a guarantee that a
restored workflow will run successfully.

Detailed counts remain available under **Detailed changes**, including behavior
changes and presentation-only steps. Previews still return counts and booleans
only: no node IDs, labels, config values or credentials. Restore remains an
explicit action and continues to pause the automation. Run
`npm run test:flow-insights-browser` for the synthetic browser checks.
