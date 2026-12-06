# Grade 8 Biology local draft verification

[Implementation and changed files](https://github.com/Tsiame550/More-designs/commit/0a4cf5e018969c00f43b4573b5ad90101be2c8a0) · [Screenshots](bio8-screenshots/)

Use the `high-school-preparation` branch and run MORE locally. Navigate to **Courses → High School → Mathematics and Natural Sciences · Biology → Biology Grade 8**. The syllabus has four quarters with six topics each. Each topic has a discovery screen and an application screen. Each quarter ends with a written review and project. Lesson links use `/courses#course/bio8/bio8-l01-s01` through `bio8-l24-s02`.

The course uses the four supplied Markdown files, 24 original SVGs with PNG fallbacks, and the supplied lab models. Lab state saves through the existing lesson draft mechanism. The diagrams have an enlarged view and accessible labels. Projects accept fictional examples or diagrams. Correctness feedback for practice comes from the local verifier. Written answers and project evidence await teacher review. Lab actions and viewing a screen grant no mastery or overall grade weight.

| Check | Observed evidence |
|---|---|
| Supplied Node suite | 23 passed, zero failures and zero skips. |
| Supplied isolated Chromium run | Eight lab interactions, eight resets, 32 viewport checks, eight SVG loads and keyboard activation passed. |
| MORE in Chromium | All 48 core screens rendered at 1440, 768, 390 and 320 px. Verified 24 SVGs at each width, all eight lab mounts and keyboard resets, diagram enlargement and Escape, journey restoration after reload and cleanup on navigation. |
| Local grader | All 72 objective forms returned explanatory feedback for correct submissions. All 16 written and four practical fixture submissions entered pending review. Protected instructor review recorded feedback. Private URLs and unauthorized reviewer requests were denied. |
| Release guard | Verified that Biology assets and assessment routes return 404 in production mode. Java and Web Development still appeared in the local catalog. |

To enable assessment feedback in the local draft, run `node src/private/bio8/prepare-instructor-key.mjs <private-answers.json> <private-project-rubric.md> <new-output.json>` using the original package's instructor files. Store the output outside served roots and configure `BIO8_ANSWER_KEY`, `BIO8_DATABASE` and `BIO8_REVIEW_TOKEN`. For project criteria, begin feedback with Demonstrated, Needs Revision or Not Assessed followed by a colon and the review. Give 1 only for Demonstrated. The biology labs execute fixed models and make no requests to a classroom or production database.

Qualified educator review and national syllabus mapping remain pending. Actual 200% browser zoom, full contrast and screen-reader audits, exhaustive interaction combinations, and authenticated cross-device Biology progress were not verified. Biology is a local curriculum draft and remains unpublished.
