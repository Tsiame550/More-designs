# Web Development Week 09 implementation report

Week 09 opens Volume III in the shared Courses outline. The approved Markdown and supplied experiment runtime are byte-for-byte intact. Render comparison verified the original definitions, explanations, examples and sequence, four lessons, eight teaching screens, seven diagrams and all experiment and assessment markers. Five additional screens preserve the guided inventory lab, three repairs, reading-club mastery, separate dashboard milestone and mastery review.

The four tools run only fixed native JavaScript expressions or bounded educational traces. The trace steps describe execution and are not an actual debugger. The shared renderer preserves supported selections through local progress and destroys the current lab on navigation. The download contains only the five supplied starter files. The dashboard starter is separate from the Volume II website. Weeks 01–08 and Java lesson and remediation files were preserved.

The local assessor retains attempts and revisions. Practical source and output evidence are submitted in ZIP files and stay inert. Reviewers use the private rubric and inspect results, boundary cases and explanations. Alternative valid implementations do not need to match a reference source. Only trusted supplied fixtures ran in the reference tests. No arbitrary learner-code runner or automatic practical credit was enabled. Keys, rubrics and reference solutions remain outside Git and browser assets. Final grading weights stay inactive.

## Observed verification

| Check | Result |
| --- | --- |
| Supplied package and Node checks | Passed package validation, syntax check, 164 core assertions, two invalid-input checks and 21 reference/repair executions. |
| Supplied offline Chromium | Passed all four labs, keyboard, reset, state restoration, cleanup and 1440/768/390px widths. |
| Supplied HTTP smoke | Passed against an allowlisted loopback server serving the preview, script and stylesheet. The private key route returned 404. |
| Integrated Courses Chromium | Passed all thirteen values and types, variable statement and console states, actual decision branches, bounded loop phases and zero/inclusive limits. Verified keyboard activation, live updates, reset, restoration and disposal on navigation. |
| Assessments and practical review | Passed all thirty records, incorrect feedback, two separate local histories, protected source download, partial rubric feedback and an inert revision with a different source path. |
| Layout and regression | All screens and seven images passed at 1440, 768 and 390 CSS px. Browser route smoke checks passed for Weeks 01–08 and the Java 21 overview. The prior-week checks were route smoke tests. |

The integrated tests used the Courses frontend and loopback routes. To replay them, configure the local verifier with `WEB_WEEK09_ANSWER_KEY` and `WEB_WEEK09_REVIEW_TOKEN`. Run `python3 src/private/web-development/week09/test/integration.py` with `WEEK09_PACKAGE` and `COURSES_ORIGIN` set. `WEB_WEEK09_DATABASE` optionally persists local review records. There is no production database migration.

## Screenshots and files

Twelve screenshots cover the four labs at all three widths in [week09-screenshots](week09-screenshots/). Commit `061fc04` adds `src/private/web-development/week09/`, the screenshots, and the small shared Courses and private route extensions. Run `git show --stat 061fc04` for the complete file inventory.

## Remaining limits

Authenticated synchronization, official grading, reviewer identity, certificate requirements and production isolation remain unverified. The review test used two local learner sessions and a local reviewer token. Learner-code execution stays disabled until isolation and hard resource limits are verified. The course is unpublished. Week 10 was left untouched.
