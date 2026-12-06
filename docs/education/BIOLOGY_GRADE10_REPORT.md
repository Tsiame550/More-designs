# Grade 10 Biology local verification

Open Courses → High School → Mathematics and Natural Sciences · Biology → Biology Grade 10 on the high-school-preparation branch. Core routes run from `/courses#course/bio10/bio10-l01-s01` through `bio10-l24-s02`. Grade 10 uses the existing Biology renderer. Four quarter reviews and four projects accompany the 48 core screens. Grade 8, Grade 9, Java and Web Development remain in the catalog.

The nine mapped specimen figures follow the authoritative student text. The package does not map the separate natural-history plate, so it appears at the opening of Quarter 2. Figures use WebP online and PNG in print. The 24 original SVG illustrations retain PNG fallbacks. Labs use fictional models and existing per-screen draft state.

| Check | Observed result |
|---|---|
| Supplied suites | 24 Node tests passed. Package structure validation passed. All eight standalone lab interaction and reset checks, 32 viewport checks and keyboard activation passed. |
| Integrated Chromium | All 48 screens at 320, 390, 768 and 1440 px. All 24 lesson diagrams loaded at each width. Nine mapped specimen figures decoded without duplicate placements, keyboard enlargement worked, and print selected PNG. All eight labs rendered and reset. Circulation state survived reload and cleaned up after navigation. |
| Local review | All 72 objective forms returned explanatory feedback for correct submissions. All 16 written and four project submissions reached pending review. Verified an authorized instructor review and blocked unauthorized reviewer and private-file requests. |
| Release guard | Grade 10 manifest, illustration and assessment paths returned 404 in production mode. |

To activate the local verifier, run `node src/private/bio10/prepare-instructor-key.mjs <private-answers.json> <private-rubric.md> <new-output.json>` and configure `BIO10_ANSWER_KEY`, `BIO10_DATABASE` and `BIO10_REVIEW_TOKEN`. Store keys outside served roots. Project reviews use Demonstrated, Needs Revision or Not Assessed. Proposed grading weights are inactive.

Qualified educator review, national syllabus and exam mapping, actual 200% browser zoom, comprehensive contrast and screen-reader checks, and authenticated cross-device progress remain open. No deployment occurred.

[Implementation and modified files](https://github.com/Tsiame550/More-designs/commit/580f1fc) · [Screenshots](bio10-screenshots/)
