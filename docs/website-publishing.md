# Webworks: frontend design and code export

Website publishing has been removed from Webworks. The editor produces frontend
canvas designs, browser previews, and HTML/React/image exports. There is no Publish
website action, deployment section in Export/Settings, or live-site release panel.
**Manage content** supports reusable design content through two steps: Add content
and Place on page. It does not publish a live CMS.

Existing designs, collections, saved files and historical hosting data are retained.
Old Webworks publishing, external deployment and release-restore requests fail with
HTTP 410. Queued design deployment jobs are also refused before accessing storage
or external providers. An old browser tab cannot enqueue another design deployment.
There is no new hosting configuration requirement for design preview or export.

The legacy hosting database/storage helpers remain for the separate standalone
Formbuilder tool and compatibility with historical files. They accept only owned
Formbuilder files, not Webworks designs. This does not reintroduce hosting controls
into the frontend design editor. Existing historical artifacts are not deleted or
republished by this change.

See [website-content.md](website-content.md) for design content and
`npm run test:design-only` for the removal and retained frontend workflow checks.
