# Web Development Week 05 implementation and verification

Week 05 is available in the loopback-only More Courses preview. The authoritative Markdown is preserved byte for byte. The integrated Volume II contains four lessons with eight learning screens, plus separate practice and quiz screens. The four native browser laboratories appear at the markers in `placement.json`. The five original diagrams, examples, tables, and explanations remain in reading order.

Implementation commit `1e2d29e`. [Browse the modified files](https://github.com/Tsiame550/More-designs/commit/1e2d29e).

## Route and evidence map

| Screen ID | Content | Integrated screenshots |
|---|---|---|
| `webdev-w05-l01-s01` | Stylesheets and rules | [Desktop](week05-screenshots/l01-s01-1440.png) |
| `webdev-w05-l01-s02` | I01 selector matching | [Desktop](week05-screenshots/l01-s02-1440.png) · [Tablet](week05-screenshots/l01-s02-768.png) · [Mobile](week05-screenshots/l01-s02-390.png) |
| `webdev-w05-l02-s01` | Cascade and specificity | [Desktop](week05-screenshots/l02-s01-1440.png) |
| `webdev-w05-l02-s02` | I02 live cascade conflicts | [Desktop](week05-screenshots/l02-s02-1440.png) · [Tablet](week05-screenshots/l02-s02-768.png) · [Mobile](week05-screenshots/l02-s02-390.png) |
| `webdev-w05-l03-s01` | Box model regions | [Desktop](week05-screenshots/l03-s01-1440.png) |
| `webdev-w05-l03-s02` | I03 live dimensions and overflow | [Desktop](week05-screenshots/l03-s02-1440.png) · [Tablet](week05-screenshots/l03-s02-768.png) · [Mobile](week05-screenshots/l03-s02-390.png) |
| `webdev-w05-l04-s01` | I04 rendered typography | [Desktop](week05-screenshots/l04-s01-1440.png) · [Tablet](week05-screenshots/l04-s01-768.png) · [Mobile](week05-screenshots/l04-s01-390.png) |
| `webdev-w05-l04-s02` | Guided styling, repair, independent work, and visual identity milestone | [Desktop](week05-screenshots/l04-s02-1440.png) |

Each screen opens at `/courses#course/web-development/<screen-id>` on the local More server.

## Implementation

- `js/learning/web-development.js` registers Volume II, checks experiment placement, and restores the formative draft through existing lesson storage. `js/learning/course-view.js` disposes the lab controller when the learner leaves the screen.
- `src/private/web-development/week05/` contains the authoritative student Markdown, rendered teaching pages, diagrams, the supplied lab JavaScript and CSS, public prompts and criteria, the fallback starter download, and the local test and verifier. Trusted static experiment markup runs with `allow-same-origin` and without script permission inside a restricted child document. Native selectors, computed styles, rendered dimensions, and overflow are read by the parent. Learner-supplied source is never interpolated into these previews.
- `src/private/web-development/attach-preview.js` and `serve.mjs` extend the local allowlist. The instructor answer key and reference project are kept outside the served tree and this commit. The isolated starter download contains only student files.
- `src/private/web-development/assessment-route.mjs` and `week01/activities.mjs` extend the existing history and instructor review flow to all four Week 05 practical tasks. Each can accept a ZIP and written evidence. Week 05 local tables are additive. Learners continue their own five-page project. The fallback download is optional. Reviews score linked resources, computed behavior, measurements, readability, accessibility and reasoning. Alternative CSS implementations can meet the same criteria. Uploaded ZIPs are stored as evidence and downloaded only by the local reviewer. The app does not extract or run them.
- Configure `WEB_WEEK05_ANSWER_KEY` to the extracted private answer-key path outside public roots. Use an external `WEB_WEEK05_DATABASE` SQLite path for persistent local attempt history and set `WEB_WEEK05_REVIEW_TOKEN` for instructor review. Use a disposable database for repeatable tests. Proposed grading weights and unlock rules remain inactive.

## Actual results

| Check | Result |
|---|---|
| JavaScript syntax and supplied `validate_package.py` | Passed. Eight learning screens, 30 matching assessment IDs, four markers, five diagrams and no answer fields in public records. |
| Supplied offline Chromium suite | Passed. Seven native selector cases, six cascade cases plus rule reversal, box and overflow measurements, typography measurements, keyboard controls, reset, recorded state restoration, and three widths. |
| Supplied reference suite | Passed. Five styled pages at 390, 768 and 1440 pixels with offline CSS injection, all three repair defects reproduced and corrected, and local form receipt with zero observed submission requests. |
| Supplied HTTP suite | Passed. Actual CSS, image, media and caption requests, local navigation and no-send form, and private file denial in the temporary test tree. Media playback was outside this suite. |
| Integrated Chromium against the running More server | Passed. All eight screens at 390, 768 and 1440 pixels without document overflow, all five diagrams decoded, four real labs, reload restoration, 30 assessment responses, feedback and retry history, isolated browser contexts, and all four instructor archive review flows. Instructor review scores were test fixtures. |
| Local preview access checks | Passed. Private source, raw starter path and instructor key returned 404. A separate production-mode local process returned 404 for the preview page, question API, answer submission route, starter archive and private source. |
| Regression smoke | Passed. First screen navigation for Web Development Weeks 01–04 and Java Week 01. Java sources and the remediation commits are present in the branch. |

The integrated test is `src/private/web-development/week05/test/integration.py`. Run it with the same local Week 05 key and instructor token as the running server. Set `WEEK05_SHOTS` to capture screenshots.

## Release limits

The local verifier uses separate browser-session identities and instructor-token review. Production account authentication, an isolated grader for learner submissions, deployed CSP and frontend packaging, staging persistence, and manual screen-reader testing remain unverified. Fixture rubric scores do not establish that an uploaded learner site passed a behavioral review. No public release was made and Week 06 was outside scope.
