# Web Development Week 06 implementation and verification

Week 06, Positioning, Flexbox and Grid, is integrated into the loopback-only Volume II preview. The student Markdown is byte-for-byte identical to the supplied source. Four lessons, eight learning screens, six diagrams, four experiment placements, and 30 assessments retain their package IDs. Practice and quiz have separate routes.

Implementation commit `2dd0870`. [Browse all modified files](https://github.com/Tsiame550/More-designs/commit/2dd0870).

## Lesson routes and screenshots

Open `/courses#course/web-development/<screen-id>` on the local More server.

| Screen ID | Content | Integrated captures |
|---|---|---|
| `webdev-w06-l01-s01` | Normal flow and containing blocks | [Desktop](week06-screenshots/l01-s01-1440.png) |
| `webdev-w06-l01-s02` | I01 positioning, scroll and stacking | [Desktop](week06-screenshots/l01-s02-1440.png) · [Tablet](week06-screenshots/l01-s02-768.png) · [Mobile](week06-screenshots/l01-s02-390.png) |
| `webdev-w06-l02-s01` | Flexbox axes and alignment | [Desktop](week06-screenshots/l02-s01-1440.png) |
| `webdev-w06-l02-s02` | I02 live Flexbox measurements | [Desktop](week06-screenshots/l02-s02-1440.png) · [Tablet](week06-screenshots/l02-s02-768.png) · [Mobile](week06-screenshots/l02-s02-390.png) |
| `webdev-w06-l03-s01` | Grid tracks and gaps | [Desktop](week06-screenshots/l03-s01-1440.png) |
| `webdev-w06-l03-s02` | I03 real tracks and spans | [Desktop](week06-screenshots/l03-s02-1440.png) · [Tablet](week06-screenshots/l03-s02-768.png) · [Mobile](week06-screenshots/l03-s02-390.png) |
| `webdev-w06-l04-s01` | I04 layout choice and feedback | [Desktop](week06-screenshots/l04-s01-1440.png) · [Tablet](week06-screenshots/l04-s01-768.png) · [Mobile](week06-screenshots/l04-s01-390.png) |
| `webdev-w06-l04-s02` | Guided layout, two repairs, independent reading-club demonstration, workshop milestone | [Desktop](week06-screenshots/l04-s02-1440.png) |

## Implementation and test setup

- `js/learning/web-development.js` registers Week 06 and reuses the established placement, browser draft, mount and cleanup behavior. The supplied JavaScript and CSS render fixed trusted examples in script-disabled frames. Measurements come from the browser. No global CSP or sandbox permissions changed.
- `src/private/web-development/week06/` contains the teaching source, lesson render, diagrams, experiment files, public questions and rubrics, and the fallback starter download. Learners continue their existing project locally. The fallback download is optional and contains only starter files.
- `src/private/web-development/serve.mjs` and `attach-preview.js` publish only the local preview allowlist. Private answers and reference solutions remain outside the commit and served tree.
- `src/private/web-development/assessment-route.mjs` and `week06/verify.mjs` use separate additive Week 06 attempt and archive tables. The four practical assessments accept written evidence and project ZIPs. Instructors can accept alternative CSS by applying the supplied behavior, measurement, accessibility and reasoning criteria. The app stores archives as review evidence without extracting or executing them. Prior week records and archives are preserved.
- Configure `WEB_WEEK06_ANSWER_KEY` to the extracted private key outside public roots. Use `WEB_WEEK06_DATABASE` for persistent local SQLite history and `WEB_WEEK06_REVIEW_TOKEN` for instructor review. Run `python src/private/web-development/week06/test/integration.py` against the local server with these same key and token values. Set `COURSES_ORIGIN` for a different port and `WEEK06_SHOTS` to save screenshots.

## Actual test results

| Suite | Result |
|---|---|
| JavaScript syntax and official package validation | Passed. Eight screens, six diagrams, four placements and 30 matching public and private assessment IDs. |
| Supplied offline Chromium | Passed. Five positioning modes, containing block, scroll, stacking, Flexbox growth, alignment, wrapping and overflow, Grid patterns and spanning, four layout briefs, keyboard, reset, restoration, cleanup and three viewport widths. |
| Supplied reference | Passed. Five styled pages at three widths. Absolute card overlap and flex reference overflow were reproduced and repaired. Contact form preview showed its local receipt with zero observed requests on submission. |
| Supplied HTTP | Passed. Navigation, linked stylesheet, image, media and caption resources, no-send form, and private file denial. Media playback was outside the suite. |
| Integrated More server and Chromium | Passed. All eight screens at 1440, 768 and 390 pixels, six decoded diagrams, all four labs, viewport-triggered remeasurement, keyboard controls, reset, cleanup and draft restoration after navigation and reload. All 30 assessment flows passed with private local grading, including wrong-answer feedback, retry history, separate browser sessions, and four protected instructor archive review flows. Instructor scores were fixtures. |
| Local release restriction | Passed. The integrated server denied private files and raw starter paths. The production-mode local server returned 404 for five Week 06 lesson, prompt, API, archive and private source paths. |
| Earlier course smoke | Passed. The first screen of Web Development Weeks 01–05 and the Java Week 01 intro still opened. The Java remediation commits remain in branch history. |

## Remaining limits

The local verifier uses browser-session identities and a reviewer token. Production learner authentication, cross-device progress, official hosted grading, independent behavior review of uploaded solutions, deployed CSP and packaging, and manual screen-reader verification remain outstanding. Proposed grading weights stay inactive. Public access stays disabled. Week 07 was outside scope.
