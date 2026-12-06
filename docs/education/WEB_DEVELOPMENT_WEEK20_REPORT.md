# Web Development Week 20 verification

[Implementation and changed files](https://github.com/Tsiame550/More-designs/commit/5917fcd111280697929886953e7d67671877ec10) · [20 MORE screenshots](week20-screenshots/)

Week 20 appears in Volume V. The eight routes follow `/courses#course/web-development/webdev-w20-l01-s01` through `webdev-w20-l04-s02`. The course loads the supplied teaching text and all six original diagrams. The four browser labs are controlled models of identity and permissions, session lifecycle, independent request checks and access-rule tests. They sit at L01 S01, L02 S02, L03 S01 and L04 S01 respectively.

The standalone starter ships with an npm-generated lockfile pinning Express 5.3.0, pg 8.23.1, Argon2 0.45.2, express-session 1.19.0 and express-rate-limit 8.7.5. Its documented role-rule exercise starts from deny by default. Keep the completed Week 19 API in its own folder. The three repair exercises, fictional library mastery task and Major Project 05 use private instructor review criteria. Review accepts different valid implementations and checks evidence against the rubric. The Major Project 05 criteria total 100 points.

| Check | Observed result |
|---|---|
| Package validation | Eight screens, six diagrams, four placements and 30 assessment mappings passed. |
| Supplied Node logic and repair suite | 43 tests passed, zero skipped. |
| Supplied offline Chromium suite | Four labs passed at four widths. Keyboard reset, restoration and cleanup passed. |
| Supplied real HTTP suite | One compound integration test passed against PostgreSQL 16 in a disposable loopback container. Two migration runs succeeded. Verified Argon2id login, session renewal, expiration and logout, project membership, origin and CSRF checks, unchanged data on denial, rollback and API restart persistence. |
| Dependency audit | npm reported zero known production dependency vulnerabilities for the reference project at verification time. |
| Integrated MORE | Eight screens at 320, 390, 768 and 1440 pixels. All six diagrams loaded and all four labs passed interaction checks. Tested keyboard activation, reset, restoration and cleanup. Submitted all 30 assessment records, exercised incorrect feedback and retry, verified local session isolation, reviewed four protected archives, checked the 100-point project rubric and confirmed private paths return 404. |

The real HTTP suite exercised the private instructor reference using fictional accounts and a database role dedicated to that lab. MORE itself used a separate disposable database. The classroom application was bound to loopback. The supplied HTTP suite checks cookie attributes through HTTP headers. Full browser enforcement of cookie rules, rate-limiter recovery, hosted authenticated learner progress and production grading and security remain unverified.

For local review, configure `WEB_WEEK20_ANSWER_KEY` with the extracted private answer key outside the served roots, `WEB_WEEK20_DATABASE` with a local SQLite file and `WEB_WEEK20_REVIEW_TOKEN` with a private reviewer token. Run the integrated browser test at `src/private/web-development/week20/test/integration.py` against local MORE. Instructor scores in the test are fixtures. Public access and proposed overall grade weights remain disabled.
