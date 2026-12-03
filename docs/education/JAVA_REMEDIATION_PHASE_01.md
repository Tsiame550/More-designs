# Java course remediation · Phase 01

Work started from audit commit `7f06c32`. The changes below preserve the published lesson and assessment identifiers. No learner records, previous attempts, existing certificates or approved course content were deleted. Verification used disposable databases, fixture authentication and the current application routes. All four findings remain open pending independent verification in staging.

## A01 · Persistent learner progress

- **Root cause.** The last lesson and formative completion lived in browser storage. Authenticated assessment history already existed separately.
- **Correction.** Added an account-scoped progress endpoint that stores the most recently committed lesson visit and merges formative acknowledgments atomically. Migration imports acknowledgments from account-specific browser storage and fills the resume lesson only when the server has no lesson. The server independently derives verified activities from trusted assessment records. Formative acknowledgments cannot create a quiz result, grade or certificate. Drafts and detailed local activity state retain their existing storage.
- **Modified files.** `server.js`, `src/lib/db.js`, `src/lib/javaCourseProgress.js`, `src/routes/courseProgress.js`, `js/courses.js`, `js/learning/course-view.js`, `js/learning/model.js`.
- **Migration.** Startup creates `java21_learner_progress` additively. Existing assessment tables supply verified activity history directly. No data rewrite is required.
- **Actual results.** API tests passed for unauthorized requests, invalid IDs, concurrent merges, a second learner's isolation, migration preserving the newer server visit, and mastery sourced from a persisted quiz. Two independent Chromium contexts resumed the same lesson. Clearing and restoring the fixture token hid and restored account-specific resume.
- **Commits.** `97a8f11`, `b8e2451`.
- **Open.** Verify real sign-out and sign-in, session renewal across devices, unavailable-network recovery and synchronization against the staging identity provider. Simultaneous sessions use database commit order for the latest visit.

## A02 · Trusted Week 13 coverage

- **Root cause.** Maven output and the coverage report originated in the learner execution environment and were treated as verification evidence.
- **Correction.** A learner POST always saves the original source for instructor review. Credit requires an authenticated instructor's separately run canonical build, passing tests, meaningful assertions, measured counts of at least 80%, and a trusted run reference. The saved review binds the evidence to the submitted source hash and reviewer. The learner response omits the private evidence record. Existing runner isolation settings are unchanged.
- **Modified files.** `src/routes/courseAssessments.js`, `src/routes/adminCourseReviews.js`, `admin.html`.
- **Migration.** Existing JSON review records remain in place. The gradebook requires independent review provenance for Week 13 coverage credit. Older reviews may need instructor re-verification.
- **Actual results.** The API saved a pending submission despite a client-supplied pass claim. It rejected a learner review, missing evidence and 79% coverage. It accepted a fixture instructor attestation at 80%, rejected duplicate review and withheld the private evidence from the learner.
- **Commit.** `e24bbd6`.
- **Open.** Separate execution and evidence collection are an instructor workflow. The API validates the attestation and thresholds. It does not authenticate an external run artifact or execute the independent verification itself. Verify the complete instructor workflow with legitimate Java 21 Maven submissions before release.

## A03 · Assessment deployment readiness

- **Root cause.** The individual grading packages were configured separately and enrollment did not check whether those inputs were available.
- **Correction.** Introduced a versioned private bundle with a SHA-256 file inventory and a readiness check against the registered course and all 16 grader loaders. An owner or admin can read readiness at `GET /admin/course-reviews/assessment-readiness` with an admin session. The endpoint reports status and missing grading IDs. New enrollment returns 503 when readiness fails. Existing learners retain access to their enrollment record.
- **Modified files.** `.env.example`, `server.js`, `scripts/manifest-java-instructor-bundle.js`, `src/lib/javaInstructorBundle.js`, `src/lib/javaAssessmentReadiness.js`, `src/routes/adminCourseReviews.js`, `src/routes/courseStudent.js`.
- **Migration.** No database migration. In a private location outside the repository and served roots, use directories `01` through `16`. Put `Java_Week01_Answer_Key.json` in `01`, the Week 02 feedback addendum in `02`, and the approved grader inputs with their relative paths in `03` through `16`. Generate the inventory using `node scripts/manifest-java-instructor-bundle.js /private/path`. Use the approved full reference materials when preparing the bundle. Mount it read-only, set `JAVA21_INSTRUCTOR_BUNDLE_DIR` and restart. Readiness is evaluated per process. The approved manifest is supplied through the trusted deployment configuration. Keep it and the bundle out of Git and public assets.
- **Actual results.** Prepared a disposable bundle from the private course inputs. All 16 loaders and the required grading ID checks passed. Fresh application fixture processes passed readiness with the bundle and blocked new enrollment without it. Each of the 16 weekly quizzes scored 10/10 through the authenticated grading endpoint using its private key.
- **Commit.** `2253ba3`.
- **Open.** Provision the approved read-only bundle in staging and verify each assessment category after a clean deployment and restart, including lab execution, projects, individual experiments and exams. The inventory detects changes relative to its approved manifest. It cannot establish provenance if the deployment itself supplies an unapproved manifest.

## A04 · Final grades and certificates

- **Root cause.** The overall grade depended on a separately entered lab percentage and did not enforce independent capstone evidence at certificate issuance.
- **Correction.** Reconciles recorded quiz results, individual lab and assignment scores, instructor-reviewed projects, timed midterm results and independently attested capstone reviews. Preserves the weights of 15%, 20%, 30%, 10% and 25%. The existing weekly 80% mastery checks remain separate. The grading implementation uses the best recorded score for each activity, gives the 41 included labs and assignments equal weight within their category, and leaves a category ungraded when required results are missing. The capstone requires the independently run artifact checks and 70% measured line coverage. A grade of at least 70% is required for issuance. Concurrent issuance requests return the existing certificate ID.
- **Modified files.** `src/lib/javaCourseGrades.js`, `src/routes/javaCourseCompletion.js`, `src/routes/adminCourseReviews.js`, `src/routes/courseAssessments.js`, `admin.html`, `js/learning/java21-certificate.js`.
- **Migration.** No destructive schema changes. Historical aggregate lab records remain stored. They no longer supply the grade. Reconcile any missing individual reviews in staging. Existing certificate IDs remain verifiable. New issuance requires explicit verification evidence even for historical capstone submissions.
- **Actual results.** The authenticated completion route reconciled a fixture gradebook with 41 labs and assignments, 16 quizzes, three projects, the midterm and the capstone. It rejected incomplete and pending grades, 69% capstone coverage and a 69.75% final grade. It accepted 70% coverage and a 70% final grade. Concurrent certificate requests returned the same ID. Public lookup succeeded and another learner could not issue the certificate.
- **Commit.** `803b819`.
- **Open.** Reconcile a real learner gradebook and independently execute and inspect the capstone application, database, API, tests and evidence. Complete the staging enrollment-to-certificate journey without preview bypasses. Fixture evidence does not establish that these artifacts ran successfully.

## Release status

No production deployment was made. The four High findings require independent verification. The remaining findings in the course audit also stay in scope for release review.
