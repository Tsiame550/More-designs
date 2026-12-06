# Web Development Week 21 verification

[Implementation and modified files](https://github.com/Tsiame550/More-designs/commit/49b1e4745a46a0c1ba9f73ce2b32c7b4323a4332) · [23 screenshots](week21-screenshots/)

Week 21 appears under Volume VI in the local MORE preview. The eight screen routes are `/courses#course/web-development/webdev-w21-l01-s01` through `webdev-w21-l04-s02`. The course preserves the authoritative Markdown, six diagrams and 30 assessment records. The four interactive labs mount at L01 S01, L02 S01, L03 S02 and L04 S01. They use the supplied browser bundle and controlled fixture. The fixture resets temporary records when remounted.

The downloadable starter keeps the Week 16 Overview and Tasks navigation pattern and reusable task-row component. Its API client connects to the Week 20 runtime without changes to the Week 20 backend. The starter has its own source tree, genuine npm lockfile, separate type-check and Vite build commands, and a loopback-only server for the two frontend routes and the API. It preserves drafts on failures, blocks duplicate pending saves and requires data reconciliation after an uncertain write. Student projects remain in their existing folders. Private keys and repair solutions remain outside the ZIP and served routes.

| Check | Observed result |
|---|---|
| Package validation and source parity | Eight screens, six diagram pairs, four exact placements, 30 assessment mappings and client parity passed. |
| Supplied Node and offline Chromium | 33 Node tests passed with zero skips. Four labs passed at 320, 390, 768 and 1440 px, including keyboard reset, supported restoration and cleanup. |
| Integrated MORE | Eight screens loaded at four viewport widths. All six diagrams loaded. Exercised all four labs, all 30 assessments, incorrect feedback and retry, protected archive review and private path denial. Major milestone review criteria total 100 points. |
| React and TypeScript | Strict TypeScript checking passed separately from Vite 7.3.8 bundling. React and ReactDOM 19.3.1 with React Router 7.18.7 rendered in Chromium. The Vite build emitted a React Router directive warning and completed. npm audit reported zero known issues for the starter at verification time. |
| Week 20 real HTTP suite | The supplied compound integration test passed against a new disposable PostgreSQL 16 database, including stored-record checks after denied writes and transaction rollback. MORE used a separate database. |
| Week 21 real browser workflow | Verified loading, login, the two routes including direct navigation and refresh, viewer read-only state, no permitted projects, validation feedback, draft retention on an interrupted request, retry of the session check, logout and expiry. Confirmed creation with HTTP 201, one stored record after a double click, editing with HTTP 200 and persistence after page reload and API process restart. Inspected HttpOnly and SameSite attributes in Chromium and checked that no tokens entered browser storage. |

The verification scripts are under `src/private/web-development/week21/test/`. Configure the normal local Week 21 assessor with `WEB_WEEK21_ANSWER_KEY`, `WEB_WEEK21_DATABASE` and `WEB_WEEK21_REVIEW_TOKEN`. For the separate classroom browser test, provide the built project directory, instructor Week 20 runtime directory, disposable database configuration, a private JSON file with fictional Ari/Bo/Cam passwords and a screenshot directory using the script's environment variables. The classroom tests use a shortened session lifetime for the expiration check.

The React starter is a separate classroom example. Integrating it into each learner's individual Week 16 dashboard is part of the milestone. The outage check interrupted the request in Chromium. Hosted authentication, production isolation, trusted grading, a full accessibility audit and the full cross-site cookie test matrix remain unverified. Public course access and proposed grade weights remain disabled.
