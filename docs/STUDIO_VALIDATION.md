# Studio workflow validation

Automated task scenarios supplement user research; they do not establish that beginners or professional designers find the product usable. No participant sessions have been conducted by this implementation.

## Participant study to run

Recruit at least three people who regularly make simple promotions and three marketing designers. Use their own ordinary marketing brief and assets with permission. Observe their screen, ask them to think aloud, and avoid coaching until a task is marked blocked. Obtain consent before recording. Record anonymous participant IDs only.

| Task | Success criterion | Evidence to collect |
| --- | --- | --- |
| Create a product ad | Complete guided setup with More Library or an uploaded photo and a saved brand kit; create post/story/flyer | Time, wrong turns, requests for help, copy/brand accuracy |
| Reuse an asset | Find a texture or icon, save it, and place its saved copy in another design | Search terms, source-switching confusion, reuse success |
| Update a campaign | Change price and headline in two formats; leave the third unchanged and one headline locked | Whether preview/skipped-layer wording is understood; no unexpected changes |
| Make an advanced composition | Select a subject, refine its edges, weave it through text, create a frame breakout, and adjust lighting | Result quality, control discoverability, reversible editing |
| Recover an experiment | Undo/redo a campaign update; recover an offline draft after reconnect | Confidence, data loss, visible save/error status |
| Export | Review checks, export selected formats, and identify source credits | Correct pages, legibility, output settings and credit discoverability |

After each task ask: “How easy or difficult was this task?” (1 very difficult, 7 very easy). Finish by asking what was most confusing and what they would change. Avoid claiming a usability score until participants have completed the study.

Targets for a pilot: five of six participants complete guided creation without intervention, every bulk update respects selection and locks, no recovery data loss, and no severe blocker in export. Revise targets after observing actual tasks. File a concrete issue for each recurring blocker, with steps and anonymized evidence.

Record sessions in this format:

```csv
participant_id,experience,task,completed,seconds,help_count,ease_1_to_7,observed_problem
```

## Automated coverage

- `npm run test:studio-library`: real generated-shelf routes plus a deterministic photo-provider credit/license contract.
- `npm run test:studio-admin-templates`: isolated database and actual admin/Studio UI path for draft import, publication, cover rendering, library replacement, unpublish and independent user copies. Requires the guarded template-test database.
- `npm run test:studio-workflows`: guided drafts, role-based updates, group isolation, locked layers, geometry, and atomic stale-review rejection.
- `npm run test:studio-marketing`: actual browser creation with the existing More Library API contract, uploads, saved account assets, brand kits, campaign preview/apply/undo, retry states, keyboard trapping, and axe WCAG checks. External photo-provider responses use deterministic fixtures in this test.
- `npm run test:studio-mobile`: a 390×844 touch viewport, real touch drag and undo, responsive dialog bounds, and preserved wizard fields.
- `npm run test:studio-campaign`: text fits native campaign formats; layers remain editable.
- `npm run test:studio-subject`: real bundled-model inference and edge refinement.
- `npm run test:studio-composite`: rendered alpha, feathering, color-channel adjustments, and export behavior.
- `npm run test:studio-performance`: 20 pages, 4,000 layers, a shared 4K source, save and preview reuse.
- `npm run test:studio-production-api`: isolated PostgreSQL-backed raster/PDF parity, fonts, print boxes, asset/library persistence, versions, and access checks. Requires the guarded disposable database, backend, Chromium and Poppler utilities described in STUDIO.md.

The `.github/workflows/studio-workflows.yml` workflow installs browser engines, runs full fixture-based editor/marketing tasks, and retains traces. It has not been executed from this workspace. Firefox/WebKit commands are provided (`test:studio-firefox`, `test:studio-webkit`), but their browser downloads are blocked by this cloud environment's outbound policy. They must run in CI or an environment with those browsers installed. Do not mark Firefox, Safari, or real iOS verified based on Chromium emulation.

The existing `test:media` includes live Openverse search/download. It cannot finish here because `api.openverse.org` is unavailable from this environment. Generated shelves and the local API path can be tested without that provider. Live provider search/download must be checked in the deployed environment; Studio shows retry errors and retains uploads as an alternative.

## Release evidence and remaining gates

Record the exact commit and environment for a release. Check Chrome, Firefox and Safari on desktop; test real iOS and Android touch behavior; test reduced motion and keyboard-only operation. Check output from representative photographs, transparent artwork, custom fonts, long copy, and both ordinary and complex compositions. Inspect print output at actual size, not only scaled previews.

Human participant sessions, Firefox/WebKit execution, live external-provider checks and physical-device testing remain release gates. Keep them visible rather than treating automated UI checks as product research or universal browser certification.

The concrete four-brief pilot kit is [research/STUDIO_PILOT_KIT.md](research/STUDIO_PILOT_KIT.md), with an empty results CSV for real observations. New automated coverage includes `test:studio-compositing` and workbench tasks for linked-copy movement, clipping, adjustment layers, AI provider unavailability and generated-image placement. AI results in those browser tasks are deterministic fixtures, not evidence of photographic quality or correct generated spelling.
