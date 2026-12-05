# Web Development Week 16 verification

Implementation commit `53b17fc`. [Modified files](https://github.com/Tsiame550/More-designs/commit/53b17fc).

Week 16 is available in the local Volume IV syllabus. Its first screen opens at `/courses#course/web-development/webdev-w16-l01-s01`. The student Markdown matches the supplied file byte for byte. The lesson reader presents all four lessons, eight screens, six diagrams, four lab markers and 30 assessment records in their supplied order.

The four embedded labs use controlled fixtures and native browser behavior. The dependency graph explains a conceptual model. The test runner exercises actual DOM behavior, including a renamed class and a broken filter. The profiler model times real bounded calculations. The accessibility lab uses actual focus and native controls for selected checks. The standalone reference dashboard runs React and separates the presentation, workflow functions and fixture repository. The starter preserves the Week 15 typed task module byte for byte and is intended for a separate working copy.

## Results

| Check | Observed result |
| --- | --- |
| Package and logic | `python validate_package.py` verified 30 mappings, four placements, eight screens and six SVG/PNG pairs. `node --check interactive/week16.js` passed. The supplied Node suite passed 32 strict-compiled assertions. The supplied transpiler passed 23 TS/TSX files using pinned local TypeScript 5.9.3. |
| Offline Chromium | `python interactive/test_offline.py` passed. All four labs, exact outputs at three bounded sizes, expected intentional test failures, native keyboard activation, reset, restoration and cleanup passed. |
| Integrated Courses preview | Passed all 32 screen and viewport combinations at 320, 390, 768 and 1440 CSS pixels. All diagrams decoded, all assessment forms appeared and all four controls mounted in their recorded locations. Keyboard activation, accessible names and focus restoration passed. Java 21 syllabus smoke passed. |
| Modern React tests | All eight supplied Vitest/jsdom tests passed. Four added checks covered invalid records and retry, delayed loading with stale-result rejection, the brittle test repair, and named native controls. The repeated-work repair passed in the supplied logic suite. The supplied standalone browser suite passed against the isolated built reference. Additional checks covered direct URLs, Back, Forward, refresh, invalid IDs and edit cancellation. |
| TypeScript, lint and build | Strict `tsc --noEmit`, Hook lint, reference Vite build, and extracted starter `npm ci`, lint and build passed. Reference output was 268.69 kB JS and 1.30 kB CSS before gzip. Starter output was 262.98 kB JS and 1.30 kB CSS before gzip. Vite warned about an ignored React Router module directive. |
| Local assessments | All 30 records responded as expected. Correct and incorrect answers returned submitted answers and feedback, supplied alternatives were accepted, and all practical submissions entered pending review. Major Project 04 retained its seven criteria totaling 100 points. Tested instructor feedback and revision history using fictional submissions. |
| Isolation | Private answers, reference files and undeclared asset and API paths were denied. Production-mode preview middleware denied all five Week 16 test routes. The local verifier did not execute any submitted code. |

[Screenshots of all four labs at desktop, tablet and mobile widths](week16-screenshots/).

## Performance evidence

The [calculation model trials](week16-model-measurements.txt) used 10,000 records. Both variants produce the same outputs with five ordinary calculations or three cached calculations. Values are specific to that browser run and timer resolution.

The separate [React Profiler trace](week16-react-profile.json) records five comparable trials with ten update commits total. Each trial opened a fresh standalone dashboard, selected the Open filter and completed task ID 2. The profiling build used `react-dom/profiling` and React's `Profiler` callback. Its measurements describe React renders in that fixture and support no claim about speed gains from the calculation model.

## Local setup and release limits

The locked starter uses React and React DOM 19.3.1, React Router 7.18.7, TypeScript 5.9.3, Vite 7.3.8, Vitest 3.2.7, jsdom 26.1.0 and Testing Library. The archive contains the incomplete starter, repair exercises and verification scaffolds. Private reference code, tests, answer keys and grading criteria stay outside the repository and learner asset allowlist.

Set `WEB_WEEK16_ANSWER_KEY` to the instructor-only key. Optional `WEB_WEEK16_DATABASE` and `WEB_WEEK16_REVIEW_TOKEN` configure persistent local SQLite attempts and instructor review. Local tables are created on demand. There is no production migration. The private reference uses in-memory edits and resets them on reload.

Course integration was verified through the existing Courses frontend and real preview middleware on loopback. Browser zoom, assistive technology review, the authenticated app server, deployed CSP and isolation, authenticated progress synchronization, trusted grading and certificate eligibility remain pending. Public access and proposed grade weights remain disabled. No Week 17 content was added.
