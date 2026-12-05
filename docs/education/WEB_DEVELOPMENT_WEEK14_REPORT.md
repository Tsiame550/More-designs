# Web Development Week 14 verification

Implementation commit `898a8a9`. [Modified files](https://github.com/Tsiame550/More-designs/commit/898a8a9).

The local Volume IV preview contains four lessons and eight screens, from `webdev-w14-l01-s01` to `webdev-w14-l04-s02`, at `/courses#course/web-development/<screen-id>`. It uses the authoritative Markdown, seven diagrams, the supplied four laboratory placements and all 30 assessment records. The four practical tasks accept a ZIP and written evidence for private rubric review. The verifier stores archives without extracting or executing them. Alternative valid solutions can meet the same criteria.

## Toolchain and results

- **Tooling.** Installed the npm-generated lockfile with `npm ci`. React and ReactDOM 19.2.3, TypeScript 5.8.3 and Vite 7.3.8 are pinned in the student ZIP. Separate TypeScript checks and Vite builds passed for the starter, instructor reference and standalone preview. The starter ESLint command passed. The local course imports a bundled ES module exporting React and createRoot without setting global React variables. The production bundle was built from a two-line entry exporting React from `react` and createRoot from `react-dom/client`, using esbuild 0.28.2 in production mode.
- **Supplied validation and browser tests.** Package validation and syntax checks passed. The supplied modern HTTP harness passed all four labs, at 320, 390, 768 and 1440 pixels. It exercised actual fragments with two native children, props, literal angle brackets and uncontrolled inputs under both key strategies. The separate legacy-only harness was skipped in favor of the modern runtime.
- **Reference and repairs.** Chromium passed 12 layout checks across standard, empty and unusual frozen fixture inputs. Counts were 4/2/2, 0/0/0 and 3/1/2. Literal angle brackets and empty messaging rendered correctly. TypeScript reproduced TS2657 for adjacent JSX, and the repaired fragment rendered two children. In development React the broken list warned about missing keys and the fixed list did not. Broken sorting mutated the input to [1,2,3]. The repaired sort displayed the same result and kept the input [3,1,2].
- **Integrated Courses.** All eight routes passed at three widths, all seven diagrams loaded, and the four real React laboratories passed. Keyboard reset, reload restoration, navigation cleanup, and transient input behavior passed. All 30 local assessment records received responses. The exercise covered retries, separate session histories, private path denial and four protected archive reviews with fixture scores.
- **Learner files.** The starter retains the supplied static dashboard and typed data model. It is delivered separately so learners can keep their existing dashboard. The remote Weeks 10–12 merge landed during integration. The final branch includes Weeks 01–14, and Weeks 10–13 navigation passed after rebasing. Migrating a learner’s existing dashboard was outside this verification.

[Integrated screenshots for all eight screens](week14-screenshots/).

## Local setup and release limits

Use `WEB_WEEK14_ANSWER_KEY` for the private key outside served roots, `WEB_WEEK14_DATABASE` for local SQLite history and `WEB_WEEK14_REVIEW_TOKEN` for instructor review. The test at `src/private/web-development/week14/test/integration.py` uses the same key and reviewer settings and supports `COURSES_ORIGIN` and `WEEK14_SHOTS`.

Public learner access and proposed grading weights remain disabled. Production account synchronization, trusted grading of independent submissions, deployed policy, actual browser zoom, and full assistive-technology verification remain pending. No Week 15 content was authored.
