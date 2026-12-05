# Web Development Week 13 verification

Implementation commit `304e34e`. [Modified files](https://github.com/Tsiame550/More-designs/commit/304e34e).

The private Volume IV syllabus contains eight screens at `/courses#course/web-development/webdev-w13-l01-s01` through `webdev-w13-l04-s02`. The authoritative Markdown, seven diagrams, four experiment markers, and 30 assessment IDs are preserved. The compiled teaching routines run against fixed inputs. The compiler and build pipeline labs show recorded outcomes. The pipeline recording uses tsc for emission and a source convention check. The separate downloadable Vite starter uses actual Vite and ESLint, and runs type checking independently.

## Results

| Check | Evidence |
|---|---|
| Package validation and JS syntax | Passed for 30 records, four placements, eight screens and seven diagrams. |
| Fixed compiler and repair checks | Passed with Node 22.16.0 and TypeScript 5.8.3. Three compiler errors and three corrected cases matched expectations. Three repair pairs and failed-build non-emission passed. |
| Dependency-free reference | Typecheck, convention check, tsc emission and Node test scripts passed. 40 tests passed, including validator and transformation cases. |
| Optional Vite starter | npm generated its lockfile and installed with npm ci. Pinned TypeScript 5.8.3, ESLint 9.39.5, typescript-eslint 8.57.0 and Vite 7.3.8. Separate typecheck, ESLint and Vite build commands passed. |
| Chromium and supplied HTTP | Both passed. Offline Chromium checked two narrowing paths, all six recorded diagnostics, all eight pipeline states, all nine validator fixtures, keyboard controls, reset, restoration and cleanup. The HTTP smoke loaded all four labs from an allowlisted loopback fixture. |
| Integrated More Courses | Passed at 390, 768 and 1440 pixels. All seven diagrams decoded. Four labs, restored state on reload, disposal on navigation, 30 assessments, incorrect and correct retries, separate browser histories and four protected rubric reviews passed. Review scores were test fixtures. |
| Access and compatibility | Private files were denied in the integrated preview. Five Week 13 routes were denied in a separate production-mode process. Navigation smoke passed for available Web Weeks 01–09 and the Java syllabus. |

[Screenshots of all eight screens and all four labs at three widths](week13-screenshots/).

The lab download contains only the learner starter and optional pinned Vite template. Instructor answers and reference implementations stay outside the repository and serving tree. Local practical submissions store written evidence and ZIPs for rubric review without executing submitted code. Alternative valid implementations are evaluated against the private criteria. Use an external `WEB_WEEK13_ANSWER_KEY`, a local `WEB_WEEK13_DATABASE` SQLite path, and `WEB_WEEK13_REVIEW_TOKEN` to run the local assessment verifier.

## Remaining verification

The target branch supplied Web Development Weeks 01–09. Weeks 10–12 and the completed Week 12 dashboard were unavailable in the source inspected. Week 13 keeps its original number and continuation instructions, and the template does not overwrite existing project files. No Week 14 content was added.

Public learner access remains disabled and proposed grade weights remain inactive. Hosted account synchronization, production security review, independent grading of actual learner submissions, actual browser zoom and assistive technology verification remain pending.
