# Website publishing and releases

Open a saved Webworks project, then **Pages → Website tools → Publish website**.
The panel saves the project and exports all pages as HTML, including navigation,
styles and bundled assets. The release name is optional. After the first publish,
updates keep the same URL. The panel lists the newest 50 saved releases and marks
the live version. **Restore v…** switches the live website after confirmation;
it does not replace the editor draft or change its undo history.

A publish prepares a new directory, then records its immutable release and active
pointer in one database transaction. Failed writes keep the prior release live.
Concurrent updates using the same base release are rejected after the first update.
The saved project revision is checked again when a queued job actually publishes.
Restore verifies stored file checksums before switching the pointer. Existing sites
receive a snapshot of their previous content when first updated with this version.
Legacy snapshots retain their original form behavior; new releases pin native form
validation to the saved release schema. An inactive form version asks the visitor
to reload. Notification preferences remain those of the current project.

## Local development

With `APP_ORIGIN=http://localhost:3001`, leave `HOSTING_ORIGIN` empty. A local
published URL works on your machine; it is not a publicly accessible deployment.
Restart the backend after pulling to apply the additive release-table migration.
Local website publishes run inline when `JOBS_INLINE` is unset, so no separate
worker is needed. If `JOBS_INLINE=0` is explicitly configured, run `npm run worker`
in a second terminal, or set `JOBS_INLINE=1` and restart the backend. Production
retains its worker queue. The panel shows save/export/upload/queue progress and
remains closable; closing stops waiting and does not cancel a job already uploaded.
If a job may still be running, reopen the panel and Refresh before retrying.

## Public hosting

Set `APP_ORIGIN` to the editor's HTTPS origin and `HOSTING_ORIGIN` to a **different
HTTPS hostname**, for example `https://sites.example.net`. Point that hostname at
the running backend and configure TLS at the hosting provider/reverse proxy.
The hosting hostname serves `/h/…` visitor content and health checks, not the editor
or account APIs. Requests for hosted content on the editor hostname redirect to
the hosting origin. Native form submissions go to the app origin with CORS allowed
for the configured hosting origin. Keep `HOSTING_ORIGIN` as an origin without a path.

Set `HOSTED_SITES_DIR` to persistent storage writable by the server and deployment
worker. Both processes must see the same filesystem and database. Back up both;
a database backup alone cannot restore website bytes. Releases are retained until
site/project removal or operator maintenance; this feature does not prune storage.
Do not place hosting storage inside the public frontend or static uploads folder.
Application hosting, DNS, TLS, and per-customer custom domains are not provisioned
by this panel. A production deployment refuses publishing until the separate HTTPS
hosting origin is configured. Test DNS and HTTPS on the actual public server.

## Verification

`npm run test:site-pages` checks the real editor, responsive full-site exports,
page links, shared sections and undo/redo. `npm run test:site-releases` uses an
isolated PGlite installation supplied with `SITE_RELEASE_TEST_ENGINE` (the module's
absolute path). It checks publish/update/restore with real SQL and ZIP files,
failed-transaction recovery, stale update guards, owner access, actual form
submissions, and the browser publishing panel with the real deploy client. It
uses a fixture upload adapter instead of a production job worker. PGlite is a test
engine, not a production dependency.
