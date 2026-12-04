# Web Development Week 07 implementation and verification

Responsive Design and UI Design Principles is integrated in the loopback-only Volume II preview. The approved Markdown, all six diagrams, four laboratory placements and 30 assessment IDs are preserved. The four lessons contain eight learning screens, with separate practice and quiz routes.

Implementation commit `4743fd9`. [Browse the modified files](https://github.com/Tsiame550/More-designs/commit/4743fd9).

## Screens and screenshots

Open `/courses#course/web-development/webdev-w07-<screen>` on the local More server.

| Screen | Content | Integrated screenshots |
|---|---|---|
| l01-s01 | Responsive viewport lab | [Desktop](week07-screenshots/l01-s01-1440.png) · [Tablet](week07-screenshots/l01-s01-768.png) · [Mobile](week07-screenshots/l01-s01-390.png) |
| l01-s02 | Media-query lab | [Desktop](week07-screenshots/l01-s02-1440.png) · [Tablet](week07-screenshots/l01-s02-768.png) · [Mobile](week07-screenshots/l01-s02-390.png) · [200% browser zoom](week07-screenshots/browser-zoom-200.png) |
| l02-s01 | Visual hierarchy | [Desktop](week07-screenshots/l02-s01-1440.png) |
| l02-s02 | Computed typography lab | [Desktop](week07-screenshots/l02-s02-1440.png) · [Tablet](week07-screenshots/l02-s02-768.png) · [Mobile](week07-screenshots/l02-s02-390.png) |
| l03-s01 | Contrast principles | [Desktop](week07-screenshots/l03-s01-1440.png) |
| l03-s02 | Contrast, hierarchy and focus lab | [Desktop](week07-screenshots/l03-s02-1440.png) · [Tablet](week07-screenshots/l03-s02-768.png) · [Mobile](week07-screenshots/l03-s02-390.png) |
| l04-s01 | Brief and wireframe | [Desktop](week07-screenshots/l04-s01-1440.png) |
| l04-s02 | Guided landing page, three repairs, reading-club exercise, and responsive workshop milestone | [Desktop](week07-screenshots/l04-s02-1440.png) |

## Changes and verification

- `js/learning/web-development.js` registers the course materials and uses the existing placement checks, draft storage and disposal. The supplied JavaScript and CSS measure actual iframe width, media query matches, and computed typography. Wide samples scroll inside the preview. Contrast is calculated for opaque colors and the lesson explains the limits of that measurement. Global CSP and frame permissions were preserved.
- `src/private/web-development/week07/` contains the lesson source and rendering, diagrams, starter ZIP, public questions, original experiments, verifier, and integration tests. Only student starter files are included in the ZIP. Learners continue their previous project. The local assessment flow accepts written evidence and ZIP submissions for all four practical activities. Instructors review actual behavior, accessibility, measurements and reasoning against private criteria. Alternative valid designs can earn credit. The app stores archives without extracting or running them.
- `assessment-route.mjs`, `serve.mjs` and `attach-preview.js` add the separate Week 07 attempt and archive tables and loopback allowlist. Instructor answers, rubrics and reference solutions are outside the browser-facing assets. No new grading weights or unlock rules are active.
- **Package and offline tests passed.** Validated 30 assessments and four placements. Replayed viewport, breakpoint, typography, contrast, hierarchy, reset and keyboard checks at three host widths.
- **Reference and HTTP suites passed.** Five reference pages passed 40 responsive layout checks at eight widths. Additional checks verified long content, visible focus and all three deliberate repair defects. The HTTP run loaded linked resources and denied the private key path.
- **Integrated More Courses passed.** All eight screens fit at 1440, 768 and 390 CSS pixels. All six diagrams decoded. Real media queries gave 1, 2, 2 and 3 columns at 599, 600, 999 and 1000 pixels. The browser checks covered long text, computed type, contrast and hierarchy changes, keyboard focus, reset, route cleanup, and state restoration on navigation and reload. All 30 assessment responses, wrong-answer and retry feedback, two independent session histories and four protected review flows passed using fixture instructor scores.
- **Actual 200% Chromium zoom passed.** A disposable Chromium profile used the browser's page zoom preference. The 1440-pixel test window produced a 720 CSS-pixel layout viewport at device pixel ratio 2. The five HTTP reference pages and integrated media-query lesson passed reflow and focus checks. A reference image rendered within the viewport, video playback advanced and captions loaded.
- **Access and regression checks passed.** Local tests denied the raw starter, private files and rubric request. A separate production-mode process returned 404 for six tested Week 07 lesson, prompt, archive, API, rubric and source paths. Navigation smoke checks passed for Weeks 01–06 and Java Week 01.

## Local test setup and release limits

Set `WEB_WEEK07_ANSWER_KEY` to the supplied private key outside served roots, `WEB_WEEK07_DATABASE` to a local SQLite path for persistent attempt history, and `WEB_WEEK07_REVIEW_TOKEN` for local instructor review. Run `test/integration.py` from the Week 07 integration directory with the same key and reviewer settings. For `test/zoom.py`, set `WEEK07_PACKAGE` to the extracted package. Both tests accept `COURSES_ORIGIN` and `WEEK07_SHOTS`.

The current preview uses browser-session identities and instructor-token review. Production account authentication, cross-device progress, official hosted grading, independent review of uploaded learner projects, production packaging and CSP, and manual screen-reader verification remain outstanding. Public learner access remains disabled. Week 08 was outside scope.
