# Web Development implementation roadmap

## Current scope

Complete the repository review, preserve the master vision, and document the architecture and roadmap while the course author prepares the content. Build and verify private preparation prototypes. Week 01 authoring and implementation await the approved package and the user's instruction to begin.

## 1. Verify the shared platform

Inspect the repository instructions, current course routes and registries, Java lesson rendering, assessment and feedback paths, progress and attempt storage, private asset handling, and grade and certificate logic. Review the current Java audit and remediation status. Record source paths, inspected revision, test evidence, and reuse decisions. Coordinate shared platform fixes through the existing remediation work.

| Audit area to verify | Dependency for Web Development | Evidence before release |
| --- | --- | --- |
| Progress and cross-device sync | Durable course and lesson completion | Two signed-in sessions observe the same progress after refresh, with defined behavior for concurrent writes |
| Trusted grading and persistent attempts | Quizzes and practical submissions | Server verifies ownership and computes score, repeated submissions are handled safely, and attempts survive reconnects and retries |
| Private instructor assets | Private keys, tests, and model solutions | Student roles and public deployment artifacts cannot access restricted materials |
| Final grades and certificates | Course completion and eligibility | Scores can be reconciled from stored attempts and rubric outcomes, and repeated eligibility events yield one correct issuance |
| Accessible navigation and meaningful feedback | Lesson and assessment interaction | Keyboard and mobile flows work, and each supported assessment outcome presents actionable feedback |
| Deployment readiness | Student-facing release | Staging configuration, migrations, artifact checks, and smoke tests are recorded |

The table records dependencies from the master vision. Confirm each finding's actual status against the audit before treating it as an open defect or a verified fix.

## 2. Integrate the first approved package

1. Inventory the supplied documents, teaching assets, experiment source, placement manifest, starter projects, assessment items, reference solutions, and tests. Record the package version and any missing inputs.
2. Map supplied IDs and anchors to the course schema. Keep the approved wording, examples, section order, and placement. Ask the content owner to resolve inconsistencies that change meaning, grading, or learner outcomes.
3. Verify the student and instructor visibility of each asset. Keep original private files outside public build inputs and route student-visible feedback through its approved release policy.
4. Implement the smallest reusable lesson embed and the first real experiment required by the package. Verify its purpose, starting state, controls, expected behavior, and placement beside its explanation.
5. Integrate assessments through verified shared services. Compare behavior against the source package before sign-off.

## 3. Grow the laboratories as lessons require them

Build network visualization when a supplied lesson needs a conceptual model. Add browser-based HTML, CSS, and JavaScript controls as the associated packages call for them. Reuse the same editor, preview, action controls, diagnostics, and grading interfaces when appropriate. Extend these for SVG, animation, debugging, and React when approved activities justify the extension. Add backend and database execution only after isolated runner controls and disposable fixtures have been validated.

## 4. Verify each weekly release

- Compare every rendered lesson to the approved package and confirm experiment placement, examples, starter code, and expected output.
- Run experiment tests for typical and boundary inputs, real rendered behavior, reset, errors, and responsive viewports.
- Grade representative valid alternatives and targeted incorrect submissions. Verify partial credit, pending review, feedback release, retry, persisted attempts, and cross-device progress.
- Verify preview isolation and private asset access with permission tests and deployment artifact checks.
- Verify desktop and mobile layouts, keyboard navigation, focus behavior, status announcements, and reduced motion where applicable.
- Record revision, package and grader versions, environment, commands, automated and manual results, limitations, and desktop and mobile screenshots of implemented learning activities.

These are planned checks. Weekly completion requires recorded evidence and any release blockers resolved.

## Audit dependencies

A01 requires staging identity renewal, offline recovery and two-device verification. A02 requires independently authenticated execution evidence before credit for learner-run work. A03 requires the approved private bundle and a clean-deploy replay. A04 requires real gradebook reconciliation and an enrollment-to-certificate staging run. A05 informs persistent revision requests. A06 informs language-aware highlighting. A07–A11 inform editorial comparison, control replay, real account and accessibility tests, and portable per-experiment fixtures. The Java Phase 01 report records fixture passes and leaves A01–A04 open for independent staging verification.
