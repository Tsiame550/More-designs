# Web Development Week 01 implementation and verification

## Scope

Week 01 is available at `/week01/` from the loopback-only preparation harness. It has four lessons, eight teaching screens and separate practice, quiz and mastery/project sections. The public course catalog and deployed application routes retain their existing configuration.

The source Markdown matches the supplied file byte for byte. An independent render comparison confirmed the full prose, headings, definitions, examples, tables and lists. The five SVG diagrams preserve the original alternatives. Restoring the six activity markers and thirty assessment markers from the rendered HTML produced the same Markdown-rendered HTML, and the six activity anchors match the supplied placement manifest.

- I01, I03, I04 and I05 are conceptual traces and preserve all twelve scenarios.
- I02 uses native URL parsing with selectable path, query and fragment and sends no request.
- I06 renders the supplied normal, plain and broken HTML files with a sandboxed, opaque-origin iframe and explicit fixture allowlist. Its supplied CSS, JavaScript and SVG are unchanged.
- The guided lab download contains only the trusted fixture files and supplied local Python server. The repair instructions create a separate copy. The fictional business brief is the project milestone.
- The local verifier supports choice and exact responses, attempt history, pending rubric reviews, criterion feedback and revisions. Assessment weights remain a proposal. The credited bundle and scenario verification JSON stay outside Git and the harness asset list. The learner-visible trace feedback remains formative.

## Local use

Use a Node version supporting `node:sqlite` and run from the repository root.

```sh
WEB_WEEK01_ANSWER_KEY=/private/extracted-package/private/answer_key.json \
  node src/private/web-development/serve.mjs
```

Open `http://127.0.0.1:4179/week01/` on the same machine. Configure `WEB_WEEK01_DATABASE` with a private SQLite file path to retain attempt records across verifier restarts. The default database is in memory. The local browser session cookie scopes assessments to a local learner session. Hosted access and official scoring require an authenticated platform integration.

An instructor can optionally configure `WEB_WEEK01_REVIEW_TOKEN` and call `POST /week01/api/review` with the bearer token, attempt `id`, and ordered `criteria` entries containing integer `score` and non-empty `feedback`. The allowed scores come from the private rubric. Keep the token and rubric in the instructor environment. The local preview exposes no instructor UI. Learners can reload to read completed feedback and submit a revised attempt.

## Verification performed

| Check | Observed result |
| --- | --- |
| Supplied Python Playwright suite, unmodified | Reached the broken-image case on two runs. Chromium executed the earlier scenario, URL and fixture checks. Playwright timed out waiting for the iframe response event both times. |
| Supplied suite with a local test-only observation change | Passed after replacing the iframe event wait with an assertion on the iframe image and a direct HTTP 404 check. The original supplied suite was preserved. The remaining checks included restored state, actual browser resource responses and all three widths. |
| Integrated Playwright suite | Passed all twelve trace scenarios, URL controls, sandboxed trusted fixture behavior, HTTP resource status, reset, thirty assessment submissions, two isolated local learner sessions, restricted assets, private reviewer control, partial review and revision history. |
| Responsive, keyboard and feedback | Passed at 1440, 768 and 390 CSS pixels. Checked no page overflow, all five diagram alternatives and images, focus, keyboard step activation and announced step feedback. Spot-checked the mobile lab capture visually. |
| Downloadable classroom lab | Verified the repair copy, successful local document and asset requests, 404 for the missing asset and document, and a connection failure after stopping the supplied server. |
| Existing preparation and Java checks | Existing Chromium suite passed at all three widths, including Java catalog and renderer smoke. Java teaching, routes and remediation files were untouched. Authenticated Java end-to-end tests were outside this run. |

Repeat the integrated suite with Python Playwright and Chromium:

```sh
WEEK01_PACKAGE=/path/to/extracted-package \
WEEK01_SCREENSHOTS=/path/to/screenshots \
  python3 src/private/web-development/week01/test/integration.py
```

[Screenshot index](week01-screenshots/) includes the Week 01 opening and each of the six experiments at desktop, tablet and mobile widths.

## Modified files and commits

- `6d7e917` records the previously verified master curriculum registration and flexible screen validation.
- `890f690` adds the Week 01 materials, diagrams, experiment code, downloadable fixtures, assessor, page and regression suite under `src/private/web-development/week01/`. It updates `src/private/web-development/serve.mjs` and its private landing page, plus adds the screenshot evidence.
- This report documents the tested implementation and release limits.

## Release limits

The harness is unpublished and the verification sessions use local cookies. Before any production use, complete authenticated progress and draft sync, trusted grading and audit trails, instructor identity and permissions, certificate policy, deployment isolation, and staging checks. The lab runs supplied code only. Full assistive-technology and cross-browser verification remain open. No Week 02 content was authored.

## Courses catalog entry

The Courses page includes a permanent Web Development row. On localhost or 127.0.0.1, choose the row to open the same course overview used by Java 21. Start or continue from the overview, and navigate the Week 01 teaching, practice, quiz and mastery screens with the shared outline and screen controls. The usual `npm run server` starts and stops the loopback preview automatically outside production. The preview uses port 4179 internally. Configure the private answer-key path in the environment before starting the app if you need assessment verification. On hosted sites the row displays Planned and provides no lesson access.

A Chromium smoke test exercised the localhost catalog with the application frontend, opened Week 01 inside the Courses page, submitted a correct response with the local verifier, and returned to the catalog. It also checked that Java 21 still appears and that the hosted catalog markup displays Planned.

The current design uses the Java 21 course renderer directly. The old catalog preview URL redirects to the course overview. Browser tests traversed all eleven screens, counted the six activities, five diagrams and thirty assessments, submitted an answer, activated the real fixture button, checked mobile layout, and opened the Java 21 overview. The separate Week 01 reference integration suite still passes. The full-page preview frame was removed. The isolated classroom fixture retains its sandboxed frame.

- [Course overview](week01-screenshots/overview-1440.png)
- [Desktop lesson](week01-screenshots/lesson-1440.png)
- [Mobile lesson](week01-screenshots/lesson-390.png)
