# Week 22 — Testing, Accessibility and Production Quality

Prerequisite: Week 21 — complete local full stack. Use only fictional accounts and a disposable local test database. Browser experiments are simulations, not production evidence.

Learning outcomes: choose appropriate tests; verify user journeys; evaluate accessibility; measure reliability; repair regressions and document evidence.


## Choose the right test — webdev-w22-l01-s01

### One application, many possible failures

Last week we connected a React dashboard to a protected API and database. This week we must prove that the application behaves correctly even when something goes wrong. A test is a repeatable check of an expected behavior. A bug is a defect in the program; a regression is a behavior that used to work but stops working after a change.

A unit test checks one small piece of logic without real external services. A component test checks an interface component and how it reacts to input. An integration test checks whether connected parts cooperate. An end-to-end (E2E) test follows a user through the application, from the browser to the backend and, when relevant, storage.

![Unit: validate duration; Component: show error; Integration: API + storage; E2E: sign in → create → reload](../assets/webdev-w22-l01-s01.svg)

Suppose Ari enters a duration of zero. A unit test can check the duration rule; a component test can check that an error appears; an integration test can verify that the API rejects the invalid value without saving a task. An E2E test checks that Ari sees the error through the actual browser. Do not make every check an E2E test: it costs more time and is harder to diagnose.

| Risk | Useful first test | Why |
| --- | --- | --- |
| Wrong duration rule | Unit | Pinpoint the logic |
| Missing error message | Component | Check visible feedback |
| Task not stored | Integration | Check API and database |
| Broken sign-in journey | E2E | Check the whole path |

**P01 · Which test best checks the duration rule in isolation? Explain why.**

**P02 · Which test checks that an actual browser can create and reload a task?**


## Design repeatable tests — webdev-w22-l01-s02

### Arrange, act, assert

A fixture is prepared test data or a prepared environment. For example, a test database may contain a fictional editor, a viewer and a project named Reading. A fixture should begin in a known state so that one test does not depend on the previous test. Reset only an explicitly designated disposable test database.

An assertion is a statement that must be true for a test to pass. Arrange prepares the starting state; act performs the operation; assert compares the actual result with the expected result. A useful assertion checks a specific outcome, not merely that an operation ran.

![Arrange: valid input; Act: call validator; Assert: expected true](../assets/webdev-w22-l01-s02.svg)

```
import test from 'node:test';
import assert from 'node:assert/strict';
const valid = n => Number.isInteger(n) && n > 0;
test('zero is rejected', () => {
  const duration = 0;          // arrange
  const result = valid(duration); // act
  assert.equal(result, false); // assert
});
```

A boundary is the edge of an allowed range. If duration must be a positive whole number, test 0, 1, a negative value, a fraction and text. Choose limits from the actual Week 20 contract. A test that only uses 15 could miss several errors. Never weaken a correct test simply to make a broken program pass.

Experiment E01 — Test matrix: select a risk and a test type, check the choice, then explain what a different test would miss. Use the runnable example to change the duration rule and observe a real failing assertion.

**P03 · Why does a fixture need to be reset between tests?**

**P04 · Write an assertion for a duration of 1 if the rule is positive whole numbers.**


## Verify complete journeys — webdev-w22-l02-s01

### A successful journey is more than a successful request

A user journey is a series of actions taken to reach a goal. An E2E runner controls a browser and checks what a real user can observe. A journey should start with a known fixture, use the normal interface, and verify the result after each important transition.

![Sign in; Open Reading; Create task; Reload; Task still visible](../assets/webdev-w22-l02-s01.svg)

Create a fictional editor named Ari and an empty Reading project in a disposable environment. Sign in, open the project, create a task titled Read chapter with duration 15, then reload. Confirm the title and duration remain visible. Reloading matters because local UI state alone could make the task appear saved even when storage failed.

| Step | Expected evidence |
| --- | --- |
| Sign in | Permitted project displayed |
| Create | Accepted title and duration appear |
| Reload | Same accepted task remains |
| Sign out | Protected view no longer accessible |

Prefer selectors based on what users can see or hear, such as a button’s accessible name or a form label. A selector is how a test identifies an element. Wait for the expected condition instead of sleeping for an arbitrary number of seconds. Save the test runner output and record which revision, browser and fixture were used.

**P05 · Why is checking the task immediately after clicking Add not enough?**

**P06 · Name two pieces of evidence from the successful journey.**


## Test the unhappy paths — webdev-w22-l02-s02

### An application must fail clearly and safely

A failure state is the interface shown when an operation cannot complete. An empty state is the interface shown when a valid collection contains no items. They are different: an empty project is not a failed request. A loading state tells the user an operation is still in progress.

![Request starts; Success / empty; Invalid / denied; Unavailable / retry](../assets/webdev-w22-l02-s02.svg)

| Scenario | Expected visible result | Stored result |
| --- | --- | --- |
| Empty project | Clear empty message | No tasks |
| Invalid duration | Field error; form retained | No new task |
| Viewer attempts edit | No edit ability; denial if checked at API | Unchanged |
| Service unavailable | Error and safe retry option | Do not assume success |
| Expired session | Sign-in state | No new unauthorized write |

Use synthetic roles and a local test environment. A hidden Edit button improves usability, but it does not prove access control. Verify the supplied API permission tests independently using the existing test harness. Do not test third-party accounts or live production data.

Experiment E02 — Failure state explorer: choose an outcome and predict the correct UI state. The simulator represents expected behavior only; it never contacts your API. In the real lab, distinguish confirmed rejection from an uncertain network outcome. Do not automatically repeat a write if it may already have succeeded.

**P07 · Is a valid empty array an error? What should the UI show?**

**P08 · Why is hiding a button not proof that a viewer cannot edit?**


## Assess usability and accessibility — webdev-w22-l03-s01

### Make the same goal reachable in different ways

Usability describes how easily a person can complete a task. Accessibility means that people with different abilities can perceive, understand, navigate and operate an interface. A screen reader is software that reads interface information aloud or presents it through braille. Keyboard focus identifies which element receives the next keyboard action.

![Visible label; Keyboard focus; Meaningful message; Task completed](../assets/webdev-w22-l03-s01.svg)

Use native HTML controls before inventing custom ones. A label connects a text description with a form input; a button provides built-in keyboard behavior. A placeholder is not a replacement for a label. A visible focus indicator helps users know where they are. Error feedback should explain the problem in text, not just with color.

```
<label for="duration">Duration (minutes)</label>
<input id="duration" type="number" min="1"
       aria-describedby="duration-help">
<p id="duration-help">Enter a positive whole number.</p>
<button type="submit">Add task</button>
<p role="status" id="result"></p>
```

The status region exists before updates occur. When a task is confirmed, update its text to communicate the result. For invalid fields, also associate the specific error with the field and set aria-invalid when appropriate. ARIA provides extra accessibility information; it does not automatically implement keyboard behavior.

**P09 · What does a visible focus indicator tell a keyboard user?**

**P10 · Why is a placeholder not enough to label an input?**


## Run an accessibility review — webdev-w22-l03-s02

### Automated tools are only one part of the check

An accessibility audit is a structured review of barriers. Automated tools can identify some issues, such as certain missing labels or contrast failures. They cannot reliably decide whether every label is meaningful, whether the order makes sense, or whether the whole workflow is usable.

| Manual check | What to do | Pass evidence |
| --- | --- | --- |
| Keyboard | Tab, Shift+Tab, Enter/Space | All controls reachable and usable |
| Focus | Open and close a dialog if present | Focus visible; returns logically |
| Zoom | Review at 200% browser zoom | Essential content and controls usable |
| Contrast | Check text and background | Record ratios and target |
| Screen reader | Navigate headings and form | Names, errors and status understandable |

Contrast is the difference in luminance between foreground and background. For WCAG AA text, the usual minimum is 4.5:1 for normal text and 3:1 for large text, with defined exceptions. Use a contrast checker, then inspect the actual interface. A 200% zoom check alone does not establish full WCAG conformance.

Experiment E03 — Accessibility review panel: switch between a weak form and an improved form. Try keyboard navigation; compare labels, focus, instructions and status feedback. Mark each manual review as pass, fail or not tested only after observing it. A simulated checklist is not a real audit.

Document each finding with the screen, observed behavior, expected behavior, severity and repair. Example: duration label missing; screen reader announces only an unlabeled edit field; associate a visible label with the input and repeat the test.

**P11 · Give one problem an automated accessibility tool might miss.**

**P12 · What should be recorded if you cannot test with a screen reader?**


## Measure reliability and performance — webdev-w22-l04-s01

### Measure before you optimize

Reliability means the application keeps behaving correctly under expected conditions. Performance describes how quickly and efficiently it responds. A performance trace is a timeline of work during an interaction. A performance budget is an agreed limit or target for a measurable quantity, such as response time or transferred bytes.

![Request: 120 ms; Server: 180 ms; Transfer: 80 ms; Render: 120 ms](../assets/webdev-w22-l04-s01.svg)

The example trace is synthetic and sequential: 120 + 180 + 80 + 120 = 500 ms. Real browser work may overlap, so measure the full elapsed duration rather than blindly adding every trace event. A bottleneck is the part that limits overall performance. Inspect the largest relevant contributor before changing code.

| Metric | Illustrative local target | Record |
| --- | --- | --- |
| Create-to-visible | ≤ 800 ms | 5 runs; median and max |
| Initial transfer | ≤ 500 KB | Cold cache; bytes |
| API failures | 0 unexpected in suite | Count and scenario |
| Resource use | Record baseline | Memory/CPU and conditions |

A median is the middle value of ordered measurements. For 420, 450, 500, 550 and 900 ms, the median is 500 ms; the maximum is 900 ms. The median alone hides slow cases. A local target is not a universal production guarantee. Record browser, hardware, build mode, network and cache state.

Experiment E04 — Performance trace viewer: adjust four synthetic durations, compare total with the budget and identify the longest stage. Then measure the real application separately with browser developer tools.

**P13 · Calculate the total for 100, 200, 50 and 150 ms (sequential).**

**P14 · Why should a report include the maximum as well as the median?**


## Review release risks — webdev-w22-l04-s02

### Logs, dependencies and known limitations

A log is a recorded event from an application. An error log helps diagnose an unexpected failure. A dependency is a library that your application relies on. A security advisory is a notice describing a known security problem in software. A release is a version made available to users.

When a test fails, match the observed action to relevant client and server logs. Record a timestamp, operation, status and a safe request identifier if available. Never copy passwords, tokens, session cookies or personal records into evidence. Use browser and server logs only for the authorized local project.

![Observe failure; Find evidence; Repair cause; Repeat tests](../assets/webdev-w22-l04-s02.svg)

Review declared dependencies and their lockfile. In a Node project, npm ls shows installed dependencies; npm audit can report known advisories using registry information when available. Review severity, affected versions, actual usage and available fixes. A clean audit is not proof of security. Do not blindly force upgrades: test compatible changes in a separate branch.

```
npm ls --depth=0
npm audit
# Review reports before changing versions.
# Run your project’s existing tests after an approved fix.
```

A release decision must reflect evidence. Block release for critical failures, unauthorized writes, lost data, or essential inaccessible workflows. Record unresolved lower-priority issues with owners and follow-up dates. Week 23 will cover deployment and monitoring; this week does not publish the application.

**P15 · Why should a log never contain a session cookie?**

**P16 · Does a clean dependency audit prove an application is secure? Explain.**


## Guided lab and repair challenge — webdev-w22-lab-s01

### Harden the Week 21 task/team application

Goal: produce a repeatable local quality report, not a demonstration that only works once. Keep a clean copy of your Week 21 project. Use fictional accounts and the designated test database. Confirm the local environment before resetting any fixture.

1. Record the commit, environment and fixture. Run existing unit and API integration tests.

2. Run the supplied browser journey after mapping its selectors and fixture to your actual Week 21 app. Test create, reload, validation, empty state, sign-out and viewer permissions. Record actual results; do not invent output.

3. Review the create-task workflow with keyboard, focus, zoom, contrast and a screen reader if available. Run an available automated checker and record what it does not cover.

4. Measure create-to-visible latency five times under documented conditions; record median, maximum, transfer size, logs and resource observations. Review dependencies and advisories.

5. Repair one regression, repeat the original failing test, then rerun related checks. Attach before/after evidence.

Break and repair: in a separate exercise copy, change the positive-duration validator from n > 0 to n >= 0. Run the unit test for zero. Explain the failure, restore the correct condition and rerun the tests. For the real integrated app, choose an observed regression; never damage a shared or live environment.

| Evidence field | Fill in actual result |
| --- | --- |
| Commit / fixture / environment | _______________________ |
| Test command / pass-fail counts | _______________________ |
| Manual review / unresolved items | _______________________ |
| 5 timings / median / max | _______________________ |
| Root cause / repair / retest | _______________________ |

Submission: attach commands and output, screenshots without secrets, the completed review, measured baseline and remaining limitations. If a check cannot run, mark it BLOCKED with a reason, not PASS.


## Mastery checkpoint — webdev-w22-assessment-s01

### Prove the application is ready for the next week

Answer the sixteen practice questions without looking at the explanations. Then complete the practical assessment independently. You must be able to justify the testing layer, interpret failures, identify accessibility barriers and report measured results.

| Assessment item | Points |
| --- | --- |
| P01–P16: correct concepts (1 each) | 16 |
| Reproducible test suite + fixture evidence | 8 |
| Successful and failure journeys + access checks | 8 |
| Manual accessibility review and repair | 8 |
| Measured baseline and dependency review | 6 |
| Regression repair and retest evidence | 4 |
| Total | 50 |

Mastery gate: at least 40/50, plus all critical checks. Critical checks: data persists, invalid input does not save, unauthorized writes are rejected by the supplied server tests, essential controls work by keyboard, no secrets are exposed in evidence, and measured results are real. A blocked critical check prevents mastery until resolved.

Independent challenge: add a new test for an existing task-edit workflow. Include one success and one failure. Review its keyboard operation and capture a measurement. Explain why your test would detect a regression and what remains untested.

Reflection: What failed? Which test found it? Why did it fail? What did you change? Which test proved the repair? What risk remains?

Milestone: improve and harden the integrated application. Next: Week 23 — Git, Docker, Deployment and Monitoring. Do not publish or deploy this week.