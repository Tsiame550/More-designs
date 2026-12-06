# Week 24 — Capstone Project and Career Preparation

MORE Education | Volume VI — Full-Stack Software Development

Prerequisites: Weeks 01–23 and verified volume milestones. Use fictional data and local or approved isolated staging only.

## Turn a problem into a requirement — webdev-w24-l01-s01

A capstone is a final project in which you demonstrate the skills learned throughout a course. You may extend the task/team application from Week 23 or build a different local full-stack application. Your contribution must contain at least one feature that you designed and implemented yourself. A copied tutorial alone is not sufficient evidence.

Start with a problem, not a technology. A requirement is something the software must do or a condition it must satisfy. A user story describes a need from the point of view of a user. An acceptance criterion is a condition that can be checked to decide whether a requirement has been met. Scope is the work included in the project; a milestone is a meaningful completed stage of that work.

Example: The fictional Reading Club has members who want to track books they have borrowed. Story: As a club member, I want to record a book return so I can see which books I still have. Acceptance criteria: a member can return their own active loan; the return is saved; a second return does not create another record; another member cannot return that loan.

Notice that “make it fast and secure” cannot be checked without more detail. Replace vague requirements with specific observable behavior. Use synthetic users Ari and Bo, a disposable database and a local application. No personal information, paid service or public hosting is needed.

Try it: Write a user story and three observable acceptance criteria for a task/team feature such as archiving a completed task. Include a failure case. Ask another learner or your instructor to explain what they would test.

![Problem: What needs to change? → User story: Who needs it and why? → Acceptance criteria: Observable conditions → Test evidence: Show each result](../assets/webdev-w24-l01-s01.svg)

**P01 · What is an acceptance criterion?**

**P02 · Why is “make it good” a weak requirement?**


## Choose a small scope and plan milestones — webdev-w24-l01-s02

A minimum viable product (MVP) is the smallest usable version that solves the chosen problem. It is not an excuse to remove access control or necessary validation. A dependency is work that must be ready before another task can be finished. A risk is an uncertain event that could harm the project. Record a risk together with a response.

For the Reading Club, a small release includes login, listing your loans and returning a loan. Email reminders and a social feed may be useful, but neither is necessary to demonstrate a return. Authentication, permission checks and persistence are essential. A feature may be desirable without being required for the first release.

Create milestones in dependency order: agree on the story and acceptance criteria; design the records and API; implement and test the backend; connect the accessible interface; collect release and recovery evidence. A milestone is complete only when you can show its result. If a prerequisite is missing, do not mark the dependent milestone done.

Experiment E01: Choose features for a fictional release with a 9-point effort budget. The points are estimates, not hours or grades. The four required items cost 8 points. Remove optional work if it prevents you from meeting the required scope. Observe how the readiness message changes.

Try it: Use starter/project-plan.md to list required and optional features, dependencies, risks and milestones. Explain one feature you intentionally postponed and why. Ask for feedback before adding more work.

![Required: Core need + safety → Optional: Useful, not essential → Milestones: Order by dependencies → Release scope: Testable and feasible](../assets/webdev-w24-l01-s02.svg)

**P03 · May you remove authorization to fit the effort budget?**

**P04 · What makes a milestone complete?**


## Design a complete feature across layers — webdev-w24-l02-s01

An architecture is the arrangement of parts of a system and the way those parts communicate. A data model describes the records, properties and relationships the application stores. A design decision is a choice made between alternatives, with a reason and a trade-off.

Example: A Reading Club loan has an id, memberId, bookId and returnedAt. A null returnedAt means it is still active. A foreign key connects the member and book to existing records. The interface displays a Return button for an active loan. The API receives POST /loans/:id/return, validates the identifier, checks the signed-in member and updates only an active loan owned by that member. The repository returns the saved state. The browser must not choose the authenticated member's identity.

The browser is responsible for an understandable interface. The server is responsible for validating input and deciding permissions. The database enforces persistent data constraints. Hiding a button is useful for usability but is not a permission check. If two return requests arrive, the database update must be conditional on the loan still being active. The actual application needs a database-backed test for this behavior.

Experiment E02: Review four architecture decisions. Choose where ownership, validation, persistence and accessible feedback belong. See the result of each choice. This is a model, not a live API or database.

Try it: Draw your own feature across the UI, API and database. Write the expected request, success response and error responses. Record why you chose your data model and what alternative you considered.

![Browser: Form and feedback → API: Session + permissions → Repository: Conditional write → Database: Saved records](../assets/webdev-w24-l02-s01.svg)

**P05 · Where must loan ownership be checked?**

**P06 · Why should the update require an active loan?**


## Build in small steps and review the result — webdev-w24-l02-s02

Implement one narrow part of the project at a time. A regression is a defect that appears in behavior that previously worked. A peer review is a structured examination by another learner or reviewer. A test fixture is controlled sample data used to reproduce a test.

Begin with the model and API contract. Use the existing session and permission mechanisms from Weeks 20–21. Add tests for a valid return, a missing or malformed ID, a return by the wrong member and a repeated return. Use a known fictional fixture and check that rejected requests do not change stored data. Then connect the frontend, showing loading, success, empty and error states. After reloading, the returned loan must remain returned.

Use a meaningful Git commit for each verified change. A useful review describes what was inspected, what actually happened and which improvement is needed. For example: “The API correctly rejected Bo's request for Ari's loan, but the error message disappeared before a keyboard user could reach it.” Report the observation rather than guessing about the developer.

The supplied example return service is an in-memory model; restarting it loses the records. It illustrates validation, ownership and repeat-return checks. It does not prove the real application implements those rules. Run the provided Node tests, then implement equivalent integration checks against your disposable PostgreSQL database.

Try it: Use starter/peer-review.md to review a fictional sample or a consenting learner's local project. Identify one defect and suggest a specific test. Avoid sharing private source code or secrets.

**P07 · What evidence shows a rejected return did not change data?**

**P08 · Why is an in-memory test not sufficient proof of persistence?**


## Collect evidence that another developer can reproduce — webdev-w24-l03-s01

Evidence is an observation or record that supports a claim. Reproducible evidence allows another person to repeat the relevant steps and check the same result. A README is a project document explaining purpose, setup and usage. An API document describes request paths, inputs, responses and permission requirements.

Your evidence bundle must identify the source commit and environment, setup and build commands, test data, expected outcomes and actual outcomes. Attach actual test output, relevant screenshots and known limitations. A screenshot can show an interface, but it cannot prove that an authorization check happened on the server or that a database write survived a restart.

For the return feature, show an active fixture loan, return it, reload the page, restart the local API and verify the stored result. Then use a separate fixture to demonstrate a rejected return. Record HTTP statuses and before/after database observations without recording session tokens or passwords. Run a keyboard-only flow and record focus, labels, error feedback and zoom behavior.

Experiment E03: Inspect the evidence checklist. For each category choose Missing, Model only or Actual evidence recorded. Marking a simulated item complete cannot establish a real release. Your instructor must inspect the evidence itself; the browser checklist merely helps organize it.

Try it: Fill starter/evidence.md with actual commands and observations. Write “not tested” where evidence is missing. A local demo is acceptable. Never claim that your project is hosted if it is not.

![Claim: What should work? → Procedure: Repeatable steps → Actual outcome: Observed result → Limitations: What is unverified?](../assets/webdev-w24-l03-s01.svg)

**P09 · Can a screenshot alone prove authorization?**

**P10 · What must a reproducible report identify?**


## Present a five-minute technical demonstration — webdev-w24-l03-s02

A demonstration is a short presentation showing what the application actually does. A portfolio is a collection of work showing your skills and contributions. A strong portfolio explains the problem, your decisions, your own work and evidence rather than simply listing technologies.

Use a five-minute sequence: first 45 seconds for the problem and user story; next 90 seconds for a working journey; next 60 seconds for the architecture and one trade-off; next 60 seconds for a failure case and test result; last 45 seconds for limitations and next steps. Prepare a local demonstration and a resettable fixture. Do not depend on a live external service.

If a demonstration fails, describe the observed problem, use the logs and explain your recovery plan. Do not hide a failure or substitute a staged screenshot while claiming it is live. A recorded demonstration must be labelled as recorded. State whether the environment is local, staging or public.

Example portfolio entry: “Reading Club — local full-stack application. I added the return workflow, implemented ownership checks and verified rejected requests. The test report identifies the commit and local setup. Public hosting has not been tested.” Only make this claim after doing the work.

Try it: Rehearse with starter/demo.md. Ask the reviewer to choose one acceptance criterion and one failure case you did not plan to show. Explain how you can demonstrate each. A demo is not a substitute for the actual tests.

![0:00–0:45: Problem and story → 0:45–2:15: Working journey → 2:15–4:15: Design and failure → 4:15–5:00: Limits and next steps](../assets/webdev-w24-l03-s02.svg)

**P11 · Why identify the demonstration environment?**

**P12 · What should you do when a live demo fails?**


## Think through interview and debugging questions — webdev-w24-l04-s01

Debugging is the process of finding and correcting the cause of an unexpected behavior. A symptom is what you observe; a root cause is the underlying reason it happens. A hypothesis is a possible explanation that you can test. Avoid changing many things at once because you may not know which change fixed the problem.

Suppose the Return button appears to work but the loan becomes active again after reload. The symptom is lost state. Possible causes include a frontend-only change, a rejected API request, a write that was not committed or a stale read. Inspect the request status, response and local database result. Pick the cause that the evidence supports. Repair the smallest relevant behavior, repeat the failing test and run related regression tests.

When answering interview questions, define the term first, explain why it matters, give an example and state a limitation. For example: “HTTP is a protocol for exchanging requests and responses. The browser uses it to ask the API to return a loan. A successful response does not on its own prove the UI rendered it correctly.” Explain in your own words.

Experiment E04: Practice interview and debugging cards. Select an answer and compare the reasoning. Try to explain your choice aloud before reading the feedback. The card score measures practice recall only; it does not certify job readiness.

Try it: Complete the controlled repair in examples/return-model-broken.mjs. The supplied regression test should fail before the repair. Fix the missing rule and run it again. Keep both test outputs and explain the cause.

![Observe: What failed? → Hypothesis: Possible cause → Test: Isolate evidence → Repair + retest: Prevent regression](../assets/webdev-w24-l04-s01.svg)

**P13 · What is the difference between a symptom and root cause?**

**P14 · Why change one relevant thing at a time?**


## Reflect, prepare a portfolio and plan further learning — webdev-w24-l04-s02

A retrospective is a review of completed work to decide what went well, what was difficult and what to improve next. It differs from a technical test because it reflects on the development process. A learning plan turns identified gaps into specific future practice.

Review your original acceptance criteria. For each, identify the matching implementation and test evidence. Explain one design decision and its trade-off. Record one limitation and one concrete next step. For example, if screen-reader testing was not available, record that limitation and plan an instructor-assisted review rather than claiming full accessibility.

Make a portfolio that includes your project description, role, screenshots using synthetic data, README, API reference, architecture diagram, tests and contribution history. A private repository or local submission is acceptable. Do not publish passwords, private assessment answers, other learners' data or code that you lack permission to share. If you use libraries or AI assistance, acknowledge them where required and be prepared to explain the code yourself.

Practice explaining HTML semantics, the CSS box model, JavaScript events, React state, HTTP, database relationships, server-side authorization and testing. Pick two areas where you struggled and write a small task to revisit each. A course completion record reflects the assessed course work, not a guarantee of employment or professional certification.

Final checkpoint: Submit Project 6. Demonstrate the original feature, defend decisions, show failure handling, provide reproducible evidence and complete the independent repair. Your instructor reviews actual evidence before recording mastery.

**P15 · What is a retrospective for?**

**P16 · Does completing this course guarantee employment?**


## Guided lab — Project 6: independently assessed capstone

1. Choose an original project or an original extension to the existing task/team application. Write one user story, at least three acceptance criteria (including one rejection case), a data model and a risk response. Review your scope with the instructor.
2. Implement the frontend, API and persistent storage changes in a separate approved working copy. Use synthetic accounts and a disposable database. Check permissions at the server and verify stored outcomes. Use existing authentication and session mechanisms rather than inventing new ones.
3. Run the course regression suite, your unit and integration tests and at least one complete user journey. Record the commit, commands, fixture and actual outcome. Restart the local API and re-check persistence. Check keyboard navigation, visible focus, labels, errors and zoom at 200%. Record gaps.
4. Review a fictional or consenting learner's project with the peer-review template. Identify one actionable finding and a test. Perform the controlled repair and then fix one independently identified defect in your own project; capture failing and passing regression evidence.
5. Package the local release using Week 23 procedures, document the setup, API, backup/restore and recovery plan, and record actual release evidence. Never use MORE's production database or deploy without approval.
6. Rehearse a five-minute demo and mock technical interview. Submit the portfolio and reflection templates. Explain your own design choices and demonstrate one unfamiliar failure case requested by the reviewer.

### Independent repair
Record the symptom, expected behavior, fixture, failing test output, root cause, minimal repair, passing test output and related regression results. The controlled model is practice, not a replacement for an independent capstone defect. If a real defect is unavailable, request an instructor-provided controlled defect in your own disposable project copy.

## Mastery checkpoint — evidence review

Submit the project plan, source commit, setup README, API reference, architecture diagram, actual test output, accessibility observations, release and recovery notes, five-minute demo, peer review and retrospective. The instructor verifies the work, not just the checklist. Use the following criteria; grading weights are proposals only and must remain inactive until approved.

- Original contribution and scope: clearly identified original feature, observable acceptance criteria and feasible milestones.
- Full-stack correctness: connected UI, validated API, database persistence after restart, server-side access control and rejected-request invariants.
- Quality and repair: actual regression evidence, an independent repair, accessibility observations and known limitations.
- Reproducibility and operations: commit, repeatable setup, test commands, local release evidence, backup and recovery plan.
- Communication and reflection: live or labelled recorded demonstration, design trade-off, technical reasoning, honest portfolio and concrete learning plan.

For every criterion record Demonstrated, Needs revision or Not assessed. A simulated result or unexecuted test cannot establish mastery. Missing evidence must remain missing. Do not award course completion automatically for opening screens or selecting checklist items.

### Final reflection
What did you build yourself? What failed and how did you find the cause? What trade-off did you make? Which evidence is strongest? Which claim remains unverified? What will you learn next and how will you demonstrate it?
