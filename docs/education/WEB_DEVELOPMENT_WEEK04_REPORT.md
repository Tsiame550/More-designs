# Web Development Week 04 implementation report

Week 04 uses the shared Java 21 course overview, lesson outline and screen navigation. The approved Markdown is byte-for-byte intact. Rendering comparison verified the four lessons, eight teaching screens, five diagrams, four exact experiment placements, and thirty assessment records. Practice and quiz follow the teaching screens. The contact lab and repair are part of screen L04-S01. The reading-club mastery demonstration, local Git practice and Accessible Multi-page Business Website project are part of L04-S02.

## Labs and review

- I01 reads native FormData, including the named submitter. Its GET and POST displays are examples only. I02 reads native ValidityState and lets the browser gate invalid submissions.
- I03 tracks real focus events and native keyboard activation. I04 inspects actual DOM, labels, landmarks, document language and button types inside a fixed script-disabled fixture. Its five checks are limited and do not establish accessibility conformance.
- The lab download preserves the original no-send script and form security policy. The integrated form labs prevent submission, use a browser-local fallback destination and clear free-text notes and email when learners revisit them. Safe control selections can restore during the page session.
- Project 1 displays the original seven criteria totaling 100 points before submission. Learners can submit their portable fictional website, assets, and written test and local Git evidence. The reviewer assesses behavior and structure and can accept different file organizations and valid equivalent implementations.
- The local verifier stores pending reviews, criterion feedback and separate revisions. Project archives are inert attachments. Only a reviewer can download them. The application does not unpack or execute submissions. The answer key and reference solutions stay outside Git and browser assets. Final grading weights remain inactive.

## Observed verification

| Check | Result |
| --- | --- |
| Supplied offline Chromium tests | Passed all four labs, actual FormData and named submitter, native validation flags, keyboard activation, roles, reset, and restoration. |
| Supplied offline no-send test | Passed native validation, Help, local receipt and zero POST requests. |
| Supplied static reference check | Passed five pages and the repaired page, labels and constraints, local assets, caption references, transcript, and assessment mapping and point totals. |
| Supplied HTTP Chromium suite | Passed five-page navigation, native validation and local receipt with zero POST requests. A separate browser check blocked the no-send script and confirmed the fixture CSP prevented form submission. |
| Integrated Chromium suite | Passed all 30 assessments, literal prompts, accepted alternatives, separate local learner histories, the 100-point rubric, protected project ZIP handling, partial review and a revised submission. The browser verified native form errors, actual FormData, keyboard movement and activation, focus outline, DOM labels and landmark roles, and zero requests from the classroom forms. |
| Layout and prior work | All ten screens and five diagrams rendered at 1440, 768 and 390px with no page overflow. Week 01–03 regression suites and Java overview smoke checks passed. The Week 03 replay verified media playback and captions. Java teaching and remediation files were untouched. |
| Local Git practice | Staged the supplied starter files in a disposable repository and created a local snapshot with a fictional identity and no remote. |

## Local configuration and release limits

The integrated tests used the real Courses frontend and loopback routes with separate local browser sessions. They did not verify production account authentication or hosted access. Configure `WEB_WEEK04_ANSWER_KEY` and `WEB_WEEK04_REVIEW_TOKEN` for the local verifier. `WEB_WEEK04_DATABASE` optionally persists the local SQLite attempts and project archives. There is no production database migration.

Run `python3 src/private/web-development/week04/test/integration.py` with `WEEK04_PACKAGE` pointing to the extracted package and `COURSES_ORIGIN` set to the local Courses server. The reviewer route accepts its bearer token and the attempt ID. Set the `download` query parameter to retrieve a project ZIP for review in an approved isolated environment.

Production security, authenticated progress synchronization, trusted grading, authenticated reviewer identity, certificate eligibility and manual screen-reader checks remain open. The course is unpublished and Week 05 was left untouched.

## Screenshots and file inventory

[Week 04 screenshots](week04-screenshots/) contains fifteen captures of the four labs and the project lesson across desktop, tablet and mobile. Implementation commit `77c2d08` adds `src/private/web-development/week04/`, the screenshots, and updates the shared Courses adapter, route allowlists and assessment components. Run `git show --stat 77c2d08` for the complete modified-file inventory.
