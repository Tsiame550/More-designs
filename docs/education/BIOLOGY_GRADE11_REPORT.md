# Grade 11 Biology local verification

Open **Courses → High School → Mathematics and Natural Sciences · Biology → Biology Grade 11** on the `high-school-preparation` branch. Lesson routes use `/courses#course/bio11/bio11-l01-s01` through `bio11-l24-s02`. Four quarter projects accompany the 48 core screens. The supplied manifest identifies the final investigation portfolio as the Quarter 4 project. The workbook is linked from each project screen.

The original 24 SVG diagrams retain PNG fallbacks. The nine specimen placements use WebP online and PNG in print. The eight labs are local fictional models with saved state through the existing lesson draft mechanism. Written reviews and projects require teacher assessment. Opening a lesson does not earn mastery. No overall grading weights were activated.

| Check | Observed result |
|---|---|
| Supplied model and structure checks | 24 tests passed with zero skips. Structure validation passed for 48 screens, all diagrams and specimen variants, eight lab placements, 88 assessments and four projects. |
| Supplied browser harness | All eight lab interactions and resets passed at four widths. Keyboard activation passed. No uncaught JavaScript errors. |
| Integrated MORE | All 48 core screens passed at 320, 390, 768 and 1440 px. Each width loaded all 24 original diagrams and all nine specimen placements. Verified keyboard enlargement and Escape, print PNG selection, lab mounting and reset, chromosome count restoration and cleanup. |
| Assessment | All 72 correct objective submissions returned feedback. All 16 written assessments and four project submissions entered pending review. A protected instructor request recorded feedback. Unauthorized review and private file paths were denied. |
| Release guard | Verified all four Biology manifests locally and confirmed Grade 11 assets and assessment routes returned 404 in production mode. |

For local assessment review, generate a key with `node src/private/bio11/prepare-instructor-key.mjs <private-answers.json> <private-rubric.md> <new-output.json>`. Keep it outside served roots and configure `BIO11_ANSWER_KEY`, `BIO11_DATABASE` and `BIO11_REVIEW_TOKEN`. The Chromium test is `src/private/bio11/test/course.py`.

Qualified educator review, syllabus and exam alignment, actual 200% page zoom, complete focus and contrast checks, screen-reader use and authenticated cross-device progress remain open. Grade 11 remains unpublished. No new grade or subject was authored.

[Implementation and modified files](https://github.com/Tsiame550/More-designs/commit/d0141ff) · [Screenshots](bio11-screenshots/)
