# Web Development Week 11 implementation report

Week 11 appears in Volume III in the shared Courses layout. The approved Markdown is byte-for-byte intact. Render comparison confirmed the four lessons, eight teaching screens, six diagrams, four exact placements and all thirty assessments. The accessible dashboard lab, all three repair challenges, reading-club mastery task and dashboard milestone are included. The starter ZIP includes the supplied data and logic modules and unfinished presentation code. Week 10 and prior course files were preserved.

The integrated labs reuse the supplied fixed child code and generated frame bundle. They run in opaque-origin frames with only scripts and forms enabled by the sandbox. The restrictive frame CSP blocks form submission and network connections. The host checks source, opaque origin, activity, message shape and bounded state before using any message. Task titles restore only while the course page remains open. The host keeps a stable frame viewport to avoid moving controls during interaction. The standalone external frame is allowlisted only on the separate loopback fixture service. The Courses page uses the self-contained frame.

Practical submissions remain inert ZIP files for instructor review. The reviewer can evaluate behaviors, focus, state changes and explanations using private criteria and accept equivalent implementations. Attempts and revisions are preserved. Private references and keys stay outside Git and normal browser assets. Final weights remain inactive.

## Observed verification

| Check | Result |
| --- | --- |
| Supplied validation and syntax | Passed the package validator and both JavaScript syntax checks. |
| Supplied offline lab test | The original package run failed on pointer activation in the propagation trace in this Chromium environment. Replaying the supplied assertions with the integrated frame controller and keyboard-driven controls passed. The integrated Courses suite separately passed both pointer and keyboard interactions. |
| Supplied reference suite | Passed dashboard modules, task operations, literal text, stable IDs, focus restoration, four widths and all three broken/repaired fixture pairs. A separate instructor-only HTTP test loaded the original reference CSP and native modules and verified literal rendering. |
| Supplied HTTP smoke | Passed the self-contained preview and optional external-frame mode over loopback HTTP, including task submission and private path denial. |
| Integrated Courses Chromium | Passed static NodeList versus fresh queries, actual capture/target/bubble events, stops, state-derived counts and empty views, focus restoration, literal text, all three repairs, reset, session restoration, opaque parent isolation and cleanup. Manual browser checks rejected oversized, malformed and foreign-source frame messages. |
| Integrated assessment and layout | Passed all thirty records, incorrect feedback, two local learner histories, protected archive retrieval, partial rubric feedback and revision. All screens and six diagrams passed at 1440, 768 and 390 CSS px. |
| Regression | Week 10 integrated suite passed. Route smoke checks passed for Weeks 01–10 and Java 21. |

## Screenshots and files

Twelve captures show the four labs at desktop, tablet and mobile widths in [week11-screenshots](week11-screenshots/). Commit `64f280a` adds the Week 11 package, frame assets and integration suite under `src/private/web-development/week11/`, along with screenshots and the shared Courses loader and private route updates. Run `git show --stat 64f280a` for the full file inventory.

## Remaining limits

The tests used the Courses frontend and local routes. Production CSP and Trusted Types compatibility, separate screen-reader checks, authenticated progress synchronization, trusted grading and hard limits for learner-code execution remain unverified. Public access and arbitrary learner-code execution stay disabled. Week 12 was left untouched.

Set `WEB_WEEK11_ANSWER_KEY` and `WEB_WEEK11_REVIEW_TOKEN` on the local verifier to replay assessments. Run `python3 src/private/web-development/week11/test/integration.py` with `WEEK11_PACKAGE` and `COURSES_ORIGIN` set.
