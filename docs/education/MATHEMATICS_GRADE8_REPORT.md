# Grade 8 Mathematics local verification

Open **Courses → High School → Mathematics and Natural Sciences → Mathematics Grade 8** on `high-school-preparation`. The course uses the shared High School lesson renderer and the existing per-screen draft store. The workbook is linked from each quarter project.

The four quarters contain 28 lessons, 56 core screens, 56 worked examples, 28 original SVG diagrams with PNG fallbacks, eight interactive laboratories, 112 practice records, 16 written review records and four separate project submissions. The lesson renderer uses MathML for numeric fractions, powers and square roots. The eight labs use the supplied models and local graphics.

The local verifier awards immediate feedback for supported exact arithmetic, rational and linear equivalents with matching required units. Supported practice answers use a bounded parser. Explanation tasks, format-specific questions and responses the verifier cannot establish go to human review. The review rubric covers concept, method, units, reasoning and checking. No course weights or automatic mastery are enabled.

| Check | Observed result |
| --- | --- |
| Package | All 34 supplied model tests passed, and package structure validation passed. |
| Standalone Chromium | All eight interaction and reset checks and 32 viewport checks passed. Keyboard activation passed with zero uncaught errors. |
| Integrated Chromium | All 56 core screens and 28 diagrams loaded at 320, 390, 768 and 1440 px. Verified eight lab mounts and resets, keyboard diagram enlargement and focus return, slider restoration after reload and cleanup on navigation. |
| Assessments | All 128 assessment forms and four project submissions were exercised with fictional input. Protected instructor feedback worked. Two server-side equivalence tests passed, including fractions, decimals, linear forms, units and ambiguous inputs. |
| Release guard | Grade 8 Mathematics assets and assessment routes returned 404 in production. Private answer and grading files were denied. Existing Biology manifests remained available locally. |

Create a local verifier key with `node src/private/math8/prepare-instructor-key.mjs <private-answers.json> <private-rubric.md> <new-output.json>`. Keep it outside served roots and set `MATH8_ANSWER_KEY`, `MATH8_DATABASE` and `MATH8_REVIEW_TOKEN` for local review.

Qualified educator review, national syllabus and exam mapping, actual 200% browser zoom, complete screen-reader and contrast checks, and authenticated cross-device progress remain open. Mathematics remains unpublished. No production deployment occurred.

[Implementation and changed files](https://github.com/Tsiame550/More-designs/commit/cfa0c8a) · [Screenshots](math8-screenshots/)
