# Web Development Week 19 verification

[Implementation and modified files](https://github.com/Tsiame550/More-designs/commit/2ce4abd) · [20 integrated screenshots](week19-screenshots/)

Week 19 appears in Volume V. The eight learning routes use `/courses#course/web-development/webdev-w19-l01-s01` through `webdev-w19-l04-s02`. The authoritative Markdown, six diagrams, four lab placements and 30 assessment IDs are preserved. The browser offers bounded relationship, binding and transaction models and explicitly recorded SQLite query results. Students get a separate starter ZIP with Express 5.3.0 and pg 8.23.1 pinned in an npm-generated lockfile. They can keep the existing Week 18 API and earlier frontend projects in their original folders.

| Check | Actual result |
|---|---|
| Package validation | Passed screen, assessment, placement and diagram inventory. |
| Node 22.16.0 logic and repairs | 27 tests passed, zero skipped. The separate SQLite foreign-key repair passed. |
| Recorded SQLite fixtures | Regenerated four query results. Three constraint rejections, rollback and commit/reopen checks passed. The generated browser records matched the committed file. |
| Disposable PostgreSQL 16 | Used a separate loopback container and a dedicated role without administrator privileges. Applied both migrations and seed, reran migration, compared version inventory and verified stable seed row counts. Actual PK, FK, NOT NULL and CHECK rejections passed. |
| Supplied PostgreSQL HTTP suite | Passed actual HTTP CRUD and invalid inputs, database-backed rollback when the second write failed, successful commit and persistence after recreating the API server and database pool. |
| Additional loopback transport checks | PUT, repeatable sorted pagination, malformed JSON 400 and oversized JSON 413 with error envelopes passed. |
| Dependency verification | Installed pinned versions and generated the lockfile with npm. Reference dependency audit reported zero known vulnerabilities at the time of testing. |
| Supplied offline Chromium | Four labs, 16 lab viewport checks, keyboard reset, restoration and cleanup passed. |
| Integrated MORE | All eight routes fit at 320, 390, 768 and 1440 pixels. The six diagrams loaded and all four labs worked. All 30 local assessment flows, retries, session isolation, four protected rubric reviews and private path denial passed. Instructor scores were fixtures. |

The guided lab, three repairs, reading-club exercise and persistent task/team milestone accept written evidence and ZIP submissions. Instructors use protected criteria and can accept alternative correct implementations. MORE stores submitted archives without extracting or executing them. The standalone starter contains learner exercises. The PostgreSQL results apply to the private instructor reference.

For local assessment review, set `WEB_WEEK19_ANSWER_KEY` to the extracted key outside served roots, `WEB_WEEK19_DATABASE` to a local SQLite history path and `WEB_WEEK19_REVIEW_TOKEN` for instructor review. The browser integration test is in `src/private/web-development/week19/test/integration.py`.

Public learner access and proposed grading weights remain disabled. Hosted integration, authenticated progress, trusted grading of independent learner work and production isolation remain pending. No Week 20 content was added.
