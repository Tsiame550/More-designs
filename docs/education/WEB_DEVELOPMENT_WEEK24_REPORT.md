# Web Development Week 24 verification

**Current local access.** Week 24 now appears under Courses → Web Development → Volume VI when MORE runs locally. The setup and release-guard notes below describe the initial draft verification.

[Implementation and modified files](https://github.com/Tsiame550/More-designs/commit/2471ded907499accabf7f1896a67bb4fb2022bf6) · [25 screenshots](week24-screenshots/)

Week 24 is the final week of Web Development. Start local MORE with `WEB_WEEK24_DRAFT=1`, then open **Courses → Web Development → Volume VI → Week 24**. The eight lesson routes use `/courses#course/web-development/webdev-w24-l01-s01` through `webdev-w24-l04-s02`. The guided capstone and mastery checkpoint use `webdev-w24-lab-s01` and `webdev-w24-assessment-s01`. The Word edition and starter ZIP are downloadable from the mastery checkpoint.

The four laboratories mount at L01 S02, L02 S01, L03 S01 and L04 S01. They use the supplied practice model and existing per-screen state storage. The starter contains seven documentation templates, the intentionally broken in-memory return model and its regression test. The repaired reference model and private assessment keys are excluded from the download. The original teaching text covers Project 6, independent feature design, peer review, the technical demonstration, interview practice and portfolio reflection.

| Check | Observed result |
|---|---|
| Supplied Node suite | 22 passed, zero skipped. In a temporary copy, the repeat-return test failed against the broken model and passed with the repaired reference. |
| Standalone Chromium | Four labs passed interaction checks, including keyboard selection and clearing state. All 16 viewport checks passed. |
| Integrated MORE | Eight learning screens, two supplemental screens and six diagrams rendered at 1440, 768, 390 and 320 px. Verified required scope and budget enforcement, all four architecture decisions, all seven evidence controls and all eight interview cards. Keyboard activation, visible focus, reload restoration, reset and navigation cleanup passed under reduced motion. |
| Assessment review | Submitted all 16 concept records and a fictional evidence ZIP. Unauthorized review and private answer paths were denied. The instructor review rejected feedback without required outcomes and accepted a fixture containing Demonstrated, Needs Revision and Not Assessed. These review marks carry no overall course weight. No completion was granted. |
| Real classroom baseline | The Week 22 browser journey passed against the existing React and Express app with fictional accounts and disposable PostgreSQL. Create returned 201 and edit 200. The edited row survived page reload and API restart. Viewer controls, validation, logout and expiry were exercised. This verifies the existing classroom app. |
| Release guard | Week 24 returned 404 when the draft flag was unset and in production even with the flag enabled. No deployment occurred. |

For instructor review, run `prepare-instructor-key.mjs` against the original private answer file and write the generated key outside served roots. Set `WEB_WEEK24_ANSWER_KEY`, `WEB_WEEK24_DATABASE` and `WEB_WEEK24_REVIEW_TOKEN`. For each capstone criterion begin feedback with the outcome followed by a colon. Use 1 for Demonstrated and 0 for Needs Revision or Not Assessed. Inspect real artifacts before recording outcomes.

Actual 200% browser zoom, a complete contrast and screen-reader review, a new capstone Docker build and an independent learner project with real instructor sign-off remain unverified. The Reading Club exercise is an in-memory model. The database-backed classroom run covered the existing task/team baseline. Week 24 remains unpublished and proposed course weights remain inactive.
