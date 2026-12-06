# Grade 9 Biology local draft verification

[Implementation and changed files](https://github.com/Tsiame550/More-designs/commit/5d8d067537d9f6f4ab5a79eb7dff8124711370e4) · [Screenshots](bio9-screenshots/)

Run MORE locally on `high-school-preparation`. Open **Courses → High School → Mathematics and Natural Sciences · Biology → Biology Grade 9**. Grade 8 is linked as prior learning. The four quarters contain 24 lessons and 48 core screens, plus four review and four project screens. Core routes follow `/courses#course/bio9/bio9-l01-s01` through `bio9-l24-s02`. The illustrated workbook is available from each project screen.

All 24 original SVGs and PNG fallbacks are included. The eight fixed browser models are placed at lessons 02, 04, 09, 12, 15, 18, 20 and 23. They use per-screen draft state and fictional data. The projects accept labelled diagrams and fictional examples. Instructor review accepts equivalent scientific wording. No course weight or automatic mastery is assigned.

| Check | Result |
|---|---|
| Supplied Node tests | 24 passed, zero skips or failures. |
| Supplied isolated Chromium | Eight interactive checks, eight resets, 32 viewport checks and keyboard activation passed with zero uncaught script errors. |
| MORE in Chromium | All 48 core screens at 1440, 768, 390 and 320 px. All 24 diagrams loaded at each width. Verified all eight lab mounts and keyboard resets, diagram enlargement and Escape, diffusion state restoration after reload and cleanup on navigation. Grade 8 and Grade 9 both appeared in the catalog. |
| Local assessment | All 72 objective forms returned explanatory feedback for correct submissions. All 16 written forms and four project submissions reached pending review. The protected instructor endpoint recorded fixture feedback. Private key paths and unauthenticated review requests were denied. |
| Release guard | Both Biology courses' manifest and assessment routes were blocked in production mode. |

To enable local assessment feedback, run `node src/private/bio9/prepare-instructor-key.mjs <private-answers.json> <private-project-rubric.md> <new-output.json>`. Keep the output outside served roots and configure `BIO9_ANSWER_KEY`, `BIO9_DATABASE` and `BIO9_REVIEW_TOKEN`. The local integration test is `src/private/bio9/test/course.py`.

Qualified educator review, national syllabus and examination mapping, actual 200% browser zoom, complete contrast and screen-reader verification and authenticated cross-device progress remain open. No public release or deployment occurred.
