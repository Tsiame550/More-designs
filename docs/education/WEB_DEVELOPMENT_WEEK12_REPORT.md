# Web Development Week 12 implementation report

Week 12 completes Volume III in the shared Courses layout. The approved Markdown is byte-for-byte intact. Render comparison verified four lessons, eight teaching screens, six diagrams, four exact activity placements and thirty assessments. The guided async dashboard, three repairs, reading-club mastery task and Major Project 03 follow their approved order. The starter download keeps Week 09–11 learner work separate and includes the supplied helper module and unfinished wiring. The integration retains the latest repository syllabus design and preserves earlier lessons and Java remediation.

The four labs run fixed classroom code inside opaque frames with only `allow-scripts`. The supplied frame and its restrictive hashed CSP were reproduced unchanged. The host validates source, opaque origin, activity and exact allowlisted settings. On navigation it removes the frame and listener. It saves selections locally without storing transient results or sending data to a service. The storage experiment uses a memory adapter. The native read-only probe confirms the frame receives a storage access error.

The local verifier keeps submissions inert and preserves review and revision history. Learners see the supplied rubric criteria, including the 100-point Major Project 03 rubric, before submission. Instructors can accept equivalent work against the observable requirements. No official score or grade weight is taken from lab messages or client state. Private keys and reference implementations remain outside Git and learner routes.

## Observed verification

| Check | Result |
| --- | --- |
| Supplied package, build and Node | Passed validation, frame rebuild, both syntax checks and 55 assertions covering native response parsing, validation, cancellation, stale success and error, preference recovery and three repair cases. |
| Supplied offline Chromium and reference | Passed all four labs with zero network requests. The controlled intercepted reference origin navigated successfully in this environment. Its seven fixture states, task operations, localStorage reload/corrupt recovery, focus and four layouts passed. |
| Supplied HTTP smoke | Passed loopback preview and a separate instructor-only origin. Observed real same-origin HTTP for `tasks.json` and native filter persistence across reload with the reference CSP intact. Learner routes denied private assets. |
| Integrated Chromium | Passed actual callback ordering, all seven native Response scenarios, loading, retry and cancellation. With the demo guard on, neither late success nor late error replaced the newer result. With it off, the comparison reproduced both stale outcomes. Checked simulated storage recovery, native storage denial, keyboard operation, reset, restoration, cleanup and zero frame requests. |
| Message and assessment boundary | Rejected wrong-source, wrong-activity, oversized and malformed messages. Passed all thirty assessment submissions, feedback, two separate local histories, protected project source archive and revised attempt. |
| Layout and regression | All screens and six diagrams passed at 1440, 768 and 390 CSS px. A separate Chromium 200% tab zoom test passed keyboard activation and visible focus in I01. Week 11 integrated regression passed and route smoke checks passed for Weeks 01–11 and the Java 21 overview. |

## Screenshots and files

Thirteen captures cover the four labs at desktop, tablet and mobile widths and the 200% zoom check in [week12-screenshots](week12-screenshots/). Implementation commit `c427bee` adds the Week 12 package and tests under `src/private/web-development/week12/` and updates the shared Courses loader, private route allowlists and local assessment routing. Run `git show --stat c427bee` for the complete file inventory.

## Remaining limits

Set `WEB_WEEK12_ANSWER_KEY` and `WEB_WEEK12_REVIEW_TOKEN` on the local verifier to replay assessments. Run `python3 src/private/web-development/week12/test/integration.py` with `WEEK12_PACKAGE` and `COURSES_ORIGIN` set. The HTTP smoke used local allowlists and an instructor-only disposable origin. Production CSP and Trusted Types compatibility, authenticated cross-device progress, trusted grading, screen-reader verification and hard runtime limits for arbitrary learner code remain unverified. Public access and arbitrary learner execution stay disabled. Week 13 was left untouched.
