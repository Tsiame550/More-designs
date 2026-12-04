# Web Development architecture proposal

The [Master Curriculum](WEB_DEVELOPMENT_MASTER_CURRICULUM.md) is the authoritative educational blueprint. See the [compatibility map](WEB_DEVELOPMENT_CURRICULUM_COMPATIBILITY.md) for implementation prerequisites and release blockers.

## Repository verification and reuse

Reviewed the courses-environment branch at `5659c97`, including the Java audit and Phase 01 remediation. The preparation surface is a loopback-only development harness. Course publication still comes from `js/learning/catalog.js`, which currently registers Java.

| Area | Existing implementation | Preparation decision |
| --- | --- | --- |
| Registration and navigation | `courses.html`, `js/courses.js`, catalog, course view, and `courseStudent.js` | Reuse the course shell and enrollment patterns after extracting course-scoped readiness and routing. |
| Lessons and interactions | `blocks.js`, `course-experiment.js`, `simulations.js` | Add an optional block-renderer hook. Existing dispatch contains Java-specific types. |
| Editors and execution | `editor-view.bundle.js`, `code-editors.js`, `courseJava.js` | Reuse CodeMirror setup. Create browser-specific preview and execution adapters. Retain Java runner as-is. |
| Assessment and exams | `courseAssessments.js`, `courseExperiments.js`, `courseTimedExam.js` | Reuse authenticated attempt and feedback patterns after parameterizing Java graders and IDs. Browser execution results are practice evidence only. |
| Progress | `courseProgress.js`, `javaCourseProgress.js`, `model.js` | Reuse the atomic merge pattern and differentiate formative progress from verified credit. Java tables and routes remain course-specific. |
| Projects and revisions | `courseAssessments.js`, `adminCourseReviews.js`, `admin.html` | Reuse submission and reviewer workflows after adding project snapshots and persistent revision requests. |
| Certificates | `javaCourseGrades.js`, `javaCourseCompletion.js` | Reuse reconciliation and idempotent issuance patterns after weights and criteria are approved. |
| Private resources | `javaInstructorBundle.js`, `javaAssessmentReadiness.js`, `src/private/learning` | Reuse versioned, read-only bundle and protected readiness patterns. Web grading assets require a separate deployment bundle. |

Introduce browser experiments through a small shared lesson integration point. Keep Java course content and remediation outside the change. Route shared platform fixes through the existing remediation work and record which Web Development features depend on each fix.

## Weekly package and lesson rendering

Preserve supplied course, week, lesson, assessment, and experiment identifiers. Bind each experiment to its approved lesson anchor and preserve teaching order. Each experiment registration records its type, learning objective, starter state, expected behavior, student-visible instructions, and optional practice or assessment reference. Version the package and grader independently. Store an attempt against the versions it used so later edits preserve its history.

Validate unique identifiers, valid anchors, required assets, and references in the package intake process. Keep public assets and release-approved feedback in the learner delivery path. Keep private rubric logic, hidden tests, and reference solutions in access-controlled server storage. Scan public bundles, asset manifests, logs, and deployment outputs for accidental inclusion. When feedback is due, return only the approved explanation or model solution for that learner and attempt.

## Reusable experiment components

Use a shared lesson embed for title, objective, accessible controls, reset, and status. Resolve each manifest entry to a tool only when approved material calls for it. Keep experiment state per instance and define the behavior of drafts separately from submitted attempts.

- **Conceptual simulation.** Represent an approved model with explicit steps and readable state. A network visualizer can share step controls and event presentation across DNS, HTTP, status codes, and resource loading.
- **Real browser experiment.** Reuse the editor, run/reset controls, viewport controls, console, diagnostics, and optional practice checks. Use browser DOM and computed layout for HTML structure, CSS, SVG, and rendered measurements. Flexbox and Grid render with browser rules. Animation controls honor reduced motion. JavaScript and React explorers can share event and state presentation where the lesson defines what to observe.
- **Isolated backend laboratory.** Use a separate execution service and disposable application or database state. Inspect requests, application flow, and query results using course fixtures. Apply resource limits and controlled networking. Production credentials, production databases, and internal services stay outside this environment.

## Browser isolation design

Use a dedicated, cookieless execution site separate from the learning application. Serve previews in a sandboxed frame with the minimum capabilities. Grant script permission only for activities that require JavaScript. Keep the frame at an opaque origin and omit permissions for top navigation, popups, downloads, forms, and privileged browser APIs unless an approved lesson has a specific reviewed need. Serve a restrictive Content Security Policy in response headers and allow only controlled fixture resources. Verify restrictions on all supported browsers, including navigation and network behavior. Use controlled fixtures for API and storage concepts, with any broader access evaluated separately.

Send the preview only lesson source and public fixtures. Use a narrowly scoped messaging channel tied to the current frame and run, validate payload shape and size, and discard messages from stale runs. Treat console output, errors, and all preview messages as untrusted text. Limit output and maintain a replaceable preview. Frame replacement aids recovery, while browser UI responsiveness and hard execution limits require separate verification. If the local preview cannot meet those limits or network controls, use a disposable browser process in a restricted runner before enabling arbitrary JavaScript.

## Grading and records

Keep local validation as practice feedback. For scored work, submit source or an answer snapshot to the authenticated platform. Run private checks in an isolated grader, with scoring logic and fixture control outside the learner-controlled execution context. Grade semantic DOM, computed styles, layout, behavior, responsive behavior, and accessibility as appropriate. Use multiple valid implementations and targeted failures to verify the checks. Add rubric-based instructor review for creative requirements. Persist an attempt before evaluation, distinguish grader failure from learner failure, and make duplicate requests and delayed results safe. Return the attempt status, answer, score, authorized feedback or model solution, and retry policy. Derive progress, final grades, and certificate eligibility from verified server records.

## Project and assessment integration contracts

- Course volume records contain four week IDs. Week manifests own ordered, variable-length lesson lists. Only a release-approved package enters the learner catalog.
- An authenticated project draft contains learner, project and package identifiers, a revision, and a bounded set of relative files. Use conditional draft writes and conflict feedback. Reject absolute paths, traversal, and duplicate normalized paths. Milestone submissions snapshot a draft into an immutable attempt. Store instructor feedback, rubric version and revision requests on that attempt. A resubmission references its predecessor.
- Assessments use course, item and package identifiers, submission schema and grader version. Question handlers cover single and multiple selection, short answer, completion and output prediction. Browser graders evaluate DOM, computed CSS, layout at specified widths, accessibility and observable JavaScript behavior. Repair uses the same behavioral checks. Creative work combines objective checks with a versioned instructor rubric.
- Store an immutable submission and idempotency key before evaluation. Persist objective results and authorized review decisions. A revision request returns actionable feedback while eligibility stays gated. Keep grading weights unset until supplied.
