# Web Development Week 08 implementation and verification

Week 08 is integrated into the private local Volume II preview. The student Markdown matches the supplied source byte for byte. The course retains four lessons, eight learning screens, six diagrams, four experiment placements and 30 assessment records. Practice and quiz have separate routes.

Implementation commit `aa6bcdb`. [Modified files](https://github.com/Tsiame550/More-designs/commit/aa6bcdb).

## Screens and screenshots

Open `/courses#course/web-development/webdev-w08-<screen>` on the local More server.

| Screen | Content | Integrated screenshots |
|---|---|---|
| l01-s01 | Easing and playback | [Desktop](week08-screenshots/l01-s01-1440.png) · [Tablet](week08-screenshots/l01-s01-768.png) · [Mobile](week08-screenshots/l01-s01-390.png) |
| l01-s02 | CSS transitions and keyframes | [Desktop](week08-screenshots/l01-s02-1440.png) · [Tablet](week08-screenshots/l01-s02-768.png) · [Mobile](week08-screenshots/l01-s02-390.png) |
| l02-s01 | SVG coordinates and geometry | [Desktop](week08-screenshots/l02-s01-1440.png) · [Tablet](week08-screenshots/l02-s01-768.png) · [Mobile](week08-screenshots/l02-s01-390.png) · [200% browser zoom](week08-screenshots/browser-zoom-200.png) |
| l02-s02 | SVG paths and illustration | [Desktop](week08-screenshots/l02-s02-1440.png) |
| l03-s01 | Design tokens | [Desktop](week08-screenshots/l03-s01-1440.png) · [Tablet](week08-screenshots/l03-s01-768.png) · [Mobile](week08-screenshots/l03-s01-390.png) |
| l03-s02 | Component variants and states | [Desktop](week08-screenshots/l03-s02-1440.png) |
| l04-s01 | Component and illustration lab, three repairs | [Desktop](week08-screenshots/l04-s01-1440.png) |
| l04-s02 | Independent mastery and Project 02 | [Desktop](week08-screenshots/l04-s02-1440.png) |

## Implementation

- `js/learning/web-development.js` registers Week 08 and waits for scoped styles before mounting the labs. The supplied implementations use Web Animations timing, CSS motion, SVG geometry, and actual computed custom-property effects. The existing course lifecycle stores supported formative state and destroys controllers on navigation.
- `src/private/web-development/week08/` contains the authoritative text, rendered lessons, diagrams, labs, public prompts, starter ZIP, local verifier, and integration tests. The archive contains student starter files. Learners can use their existing site for the guided work, three repairs, mastery exercise and Project 02.
- `serve.mjs`, `attach-preview.js`, and `assessment-route.mjs` extend the loopback allowlist and local assessment storage with additive Week 08 tables. The four practical tasks accept written evidence and a ZIP for criterion-based instructor review. Uploaded files are stored without execution. The private 100-point Project 02 rubric remains protected with the instructor key. No proposed grading weights are active. Prior histories remain available.

## Actual test evidence

- **Package and offline suites passed.** Validated the course inventory and exercised easing, playback, CSS transitions and keyframes, reduced motion, measured SVG geometry, computed tokens, keyboard operation, reset, restoration, and three widths.
- **Reference and HTTP suites passed.** Six reference pages passed 42 offline layout checks. All three deliberate defects reproduced and were repaired. The supplied HTTP smoke passed at 390, 768 and 1440 pixels on a temporary server containing approved preview assets.
- **Integrated More Courses passed.** All eight reading screens fit at 390, 768 and 1440 pixels. The six diagrams decoded. Chromium verified playback and pause, browser reduced-motion preference, keyboard focus, SVG path and scale, custom-property measurements, cleanup, and reload restoration. All 30 responses passed the local verification flow, including wrong-answer feedback, retries, two separate sessions and four reviewer-authorized archive reviews. Project 02 criteria totaled 100 points. Instructor scores in these tests were fixtures.
- **Actual Chromium 200% page zoom passed.** Browser zoom produced a 720 CSS-pixel viewport from a 1440-pixel test window. Six linked reference pages and the integrated SVG lesson passed reflow and keyboard focus checks. The reference image fit its viewport, native video playback advanced, and captions loaded.
- **Access and regression checks passed.** The integrated server denied private source, raw starter, key and rubric paths. A production-mode local process returned 404 for six tested Week 08 paths. Navigation smoke passed for Web Development Weeks 01–07 and Java Week 01. Java remediation remains in branch history.

## Setup and remaining limits

For local grading, set `WEB_WEEK08_ANSWER_KEY` to the extracted key outside served roots. Set `WEB_WEEK08_DATABASE` to a local SQLite path for persistent attempts and `WEB_WEEK08_REVIEW_TOKEN` for instructor review. Run `week08/test/integration.py` with the same verification settings as the local server. Set `WEEK08_PACKAGE` to the extracted package for `week08/test/zoom.py`. Both scripts accept `COURSES_ORIGIN` and `WEEK08_SHOTS`.

Hosted authentication and synchronization, official hosted grading, independent review of learner-uploaded evidence, deployed CSP and packaging, performance traces, and complete assistive-technology testing remain outstanding. Public learner access remains disabled. Week 09 was outside scope.
