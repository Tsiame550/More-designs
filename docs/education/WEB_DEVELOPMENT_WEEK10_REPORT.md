# Web Development Week 10 implementation report

Week 10 appears in Volume III in the shared Courses overview and lesson outline. The approved Markdown matches the supplied source byte for byte. Render comparison confirmed four lessons, eight teaching screens, seven diagrams, all four activity placements, all thirty assessment IDs and the original explanations, definitions and code examples. The practice and mastery screen follows the lessons.

The four labs preserve the supplied JavaScript unchanged. I01 calls real functions and records an educational trace. I02 uses native array methods and shows callback visits, empty and repeated values, and a missing match. I03 compares actual references and demonstrates aliasing, shallow copying and copying a nested object. I04 loads fixed module fixtures using the browser module loader. Its missing dependency is deliberately absent. The module fixtures use JavaScript MIME types and nosniff. The standalone loopback preview allows same-origin scripts and has no eval permission. The existing application CSP was not changed.

The starter archive includes the dashboard data engine, the three broken exercises and the learner's local tests. It excludes instructor tests, answers and reference solutions. The reading-club mastery task and the reusable dashboard milestone are included. The local verifier stores source and evidence ZIPs without executing them, supports protected instructor review, and retains revisions. The private review criteria cover return values, boundaries, validation and mutation and accept equivalent solutions. Existing learner projects, earlier lessons and Java content and remediation were preserved. Final grade weights remain inactive.

## Observed verification

| Check | Result |
| --- | --- |
| Supplied package and Node tests | Passed the package validator, syntax check, 296 core assertions, four invalid-scenario checks and 38 reference, boundary and repair assertions. |
| Supplied offline Chromium | Passed function and array traces, actual object identities, native module outcomes through its intercepted fixture origin, keyboard, reset, restoration and three widths. |
| Supplied HTTP smoke | Passed valid, wrong named export and missing file bundle paths over real loopback HTTP. |
| Integrated Courses Chromium | Passed actual function returns, native callback visits and early termination, empty and repeated arrays, identity and mutation checks, native success, a named-export error, and HTTP 404 for the absent dependency. Verified keyboard activation, reset, state restoration and cleanup. |
| HTTP and assessment boundary | Verified text/javascript and nosniff for all five served modules, the standalone preview CSP, and denial of private assets and the missing file. All thirty assessment records passed with meaningful feedback, separate local histories, protected source archive download, partial review and revision. |
| Layout and regression | Verified all Week 10 screens and all seven diagrams at 1440, 768 and 390 CSS px. Opened the first lesson of Weeks 01–09 and the Java 21 overview. |

## Screenshots and file inventory

Twelve captures show the four labs at desktop, tablet and mobile widths in [week10-screenshots](week10-screenshots/). Implementation commit `1ba07e3` adds the Week 10 package, module assets, verifier and browser test under `src/private/web-development/week10/`. It also updates the shared Courses loader and the private route allowlists. Run `git show --stat 1ba07e3` for the complete inventory.

## Local configuration and remaining limits

Set `WEB_WEEK10_ANSWER_KEY` to the private extracted key and `WEB_WEEK10_REVIEW_TOKEN` for rubric review. `WEB_WEEK10_DATABASE` optionally persists local verifier records. There is no production database migration. To replay the integrated test, set `WEEK10_PACKAGE` and `COURSES_ORIGIN` and run `python3 src/private/web-development/week10/test/integration.py`.

Tests used the real Courses frontend and local HTTP routes with separate browser sessions and an instructor token. Production identity, authenticated cross-device sync, trusted grading, production execution isolation and hard resource limits remain unverified. Manual screen-reader and cross-browser checks remain open. Public access and arbitrary learner-code execution stay disabled. Week 11 was left untouched.
