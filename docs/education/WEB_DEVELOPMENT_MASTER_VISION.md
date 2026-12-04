# MORE Education — Web Development Master Vision and Implementation Standard

## 1. Our vision

We are developing our second major course:

**Web Development: From First Principles to Full Stack**

This must not become another ordinary online programming course consisting of paragraphs, code examples and quizzes.

We want to create an interactive learning environment where students understand, visualize, experiment, design, build, make mistakes and solve problems independently.

Our educational philosophy remains:

**Simple English. Correct terminology. Deep understanding.**

The course must be suitable for complete beginners while maintaining professional technical depth.

## 2. Your responsibility as Codex

ChatGPT will act as the curriculum architect, educational content author and interactive experiment designer.

Codex will act as the implementation engineer.

Your responsibility is to:

- Translate the supplied educational material into exceptional learning experiences.
- Implement working interactive experiments.
- Build reusable educational tools.
- Preserve the intended lesson structure and presentation.
- Improve technical reliability, accessibility and usability.
- Verify assessments and grading.
- Report implementation problems honestly.

Do not independently shorten, summarize or replace the approved teaching material.

Do not independently generate entire weeks unless explicitly instructed.

## 3. Course curriculum

The course will initially contain 24 weeks divided into six volumes.

### Volume I — Understanding the Web and HTML

- Week 01: How the Internet and Web Work
- Week 02: HTML from First Principles
- Week 03: Semantic HTML, Images and Multimedia
- Week 04: Forms, Accessibility and Website Structure

Major project: A complete multi-page business website.

### Volume II — CSS and Professional Web Design

- Week 05: CSS Fundamentals, Cascade and Box Model
- Week 06: Positioning, Flexbox and Grid
- Week 07: Responsive Design and UI Design Principles
- Week 08: Animations, Transitions, SVG and Design Systems

Major project: A professional responsive website with original visual design and animations.

### Volume III — JavaScript and Browser Programming

- Week 09: JavaScript Fundamentals
- Week 10: Functions, Arrays, Objects and Modules
- Week 11: DOM, Events and Interactive Interfaces
- Week 12: Asynchronous JavaScript, Fetch, APIs and Browser Storage

Major project: An interactive weather dashboard or task management application.

### Volume IV — Modern Front-End Engineering

- Week 13: TypeScript and Modern Development Tools
- Week 14: React, JSX, Components and Props
- Week 15: State, Hooks, Forms and Routing
- Week 16: Application Architecture, Testing and Performance

Major project: A complete React dashboard.

### Volume V — Backend and Database Engineering

- Week 17: Node.js and Server Fundamentals
- Week 18: Express, REST APIs and Middleware
- Week 19: PostgreSQL and Database Integration
- Week 20: Authentication, Authorization and Secure Applications

Major project: A database-backed application with user accounts.

### Volume VI — Full-Stack Software Development

- Week 21: Connecting Frontend and Backend
- Week 22: Testing, Accessibility and Production Quality
- Week 23: Git, Docker, Deployment and Monitoring
- Week 24: Capstone Project and Career Preparation

Final project: An independently designed, tested and deployed full-stack application.

The detailed weekly objectives and teaching materials will be supplied separately.

## 4. Mandatory teaching structure

Every major concept should follow this sequence where appropriate.

### Discover

Introduce a familiar problem that gives students a reason to learn the concept.

### Understand

Explain the idea in simple English before introducing its technical name.

### Visualize

Use diagrams, illustrations or animations to reveal what is happening.

### Experiment

Allow learners to change values, make predictions and observe results.

### Build together

Guide learners through a real implementation, explaining each important instruction.

### Break and repair

Introduce a deliberately incorrect example and guide learners through finding and correcting the problem.

### Build independently

Provide a challenge that requires students to apply their knowledge without copying a completed solution.

### Master

Evaluate understanding through questions, practical exercises and meaningful feedback.

Do not mechanically force all eight stages into every small topic. Apply them where they improve learning.

## 5. Language and teaching requirements

Follow the existing Clarity-First Teaching Standard.

- Use simple, natural English.
- Define unfamiliar technical terms before relying on them.
- Explain why a technology exists before teaching its syntax.
- Introduce one major idea at a time.
- Use realistic examples.
- Break complicated explanations into manageable steps.
- Explain what happens behind the scenes.
- Anticipate beginner confusion.
- Do not introduce unnecessary complexity.
- Do not sacrifice technical accuracy or depth.

A difficult concept should receive a better explanation, not simply a shorter explanation.

## 6. Interactive learning is a primary requirement

Interactive tools must be part of the teaching process, not decorative additions.

For example, when teaching the CSS box model, students should be able to change:

- Content width.
- Padding.
- Border width.
- Margin.
- Box-sizing behavior.

The visualization, actual rendered element, CSS code and calculated measurements must update together.

When teaching Flexbox, students must be able to change layout properties and observe genuine CSS rendering.

When teaching HTML, students must be able to write or modify elements and immediately see the resulting page.

When teaching JavaScript, students should be able to observe variables, decisions, events and changes to the page.

All interactive tools must have an identifiable educational objective.

## 7. Build a reusable educational component system

Do not create completely unrelated implementations for every experiment.

Develop a reusable foundation that can support the following tools.

### Web coding laboratory

- HTML editor.
- CSS editor.
- JavaScript editor.
- Live preview.
- Run and reset controls.
- Console output.
- Error reporting.
- Starter code.
- Expected behavior.
- Exercise validation.
- Responsive preview.

### Browser and network visualizer

- Client and server diagrams.
- Website request stages.
- DNS explanations.
- HTTP requests and responses.
- Status codes.
- Resource loading.
- Step-by-step execution.

### HTML structure explorer

- Parent and child elements.
- Nested elements.
- DOM tree.
- Element selection.
- Source-to-preview mapping.

### CSS laboratory

- Box model.
- Cascade and specificity.
- Flexbox.
- Grid.
- Positioning.
- Responsive layouts.
- Typography.
- Colors and spacing.

### Animation laboratory

- Transforms.
- Transitions.
- Keyframes.
- Duration.
- Delay.
- Easing.
- Playback controls.
- Reduced-motion support.

### SVG drawing studio

- Coordinate system.
- Shapes.
- Paths.
- Fill and stroke.
- Transformations.
- Live SVG preview.
- Editable parameters.

### JavaScript execution visualizer

- Variables and values.
- Conditional execution.
- Loops.
- Functions.
- Arrays and objects.
- Events.
- Asynchronous operations.
- Step-by-step execution.

### React explorer

- Component relationships.
- Props.
- State.
- Event handling.
- Rendering and updates.
- Data flow.

### Backend and database laboratory

- API request and response inspection.
- Application layers.
- Database relationships.
- Query results.
- Validation.
- Transactions.
- Authentication and authorization concepts.

### Debugging laboratory

- Deliberately broken examples.
- Error messages.
- Guided investigation.
- Independent repair challenges.
- Automated behavior verification.

Build these tools progressively as their associated lessons are authored.

Do not implement empty placeholder tools simply to claim that the architecture is complete.

## 8. Actual execution versus simulations

Clearly distinguish between three types of educational tools:

1. Conceptual simulations that explain mechanisms.
2. Real browser experiments that execute HTML, CSS or JavaScript.
3. Isolated execution laboratories that run backend applications or database operations.

Where actual browser rendering is practical, prefer it over manually approximating browser behavior.

For example, Flexbox and Grid laboratories should use real CSS layout rules.

Do not describe a conceptual simulation as an actual programming environment.

## 9. Professional visual design education

Students must learn more than how to make a website function.

Teach them how to create interfaces that are attractive, understandable and accessible.

The course will include:

- Typography.
- Visual hierarchy.
- Color theory.
- Contrast.
- Whitespace.
- Alignment.
- Layout composition.
- Responsive design.
- Design systems.
- Micro-interactions.
- SVG illustrations.
- Animation.
- Accessibility.
- Consistency.

Where appropriate, provide side-by-side comparisons of poorly designed and improved interfaces.

Explain why the improved design works.

Do not teach students that professional design simply means adding gradients, shadows, rounded corners or animations everywhere.

## 10. Lesson presentation

The educational interface must look like a professional learning environment, not a technical documentation website.

Use:

- Clear headings.
- Comfortable reading widths.
- Readable typography.
- Short teaching paragraphs.
- Well-formatted code.
- Useful illustrations.
- Interactive diagrams.
- Properly spaced sections.
- Responsive layouts.

Place each experiment immediately after the explanation it supports.

Do not place all interactive experiments at the bottom of a lesson.

Do not convert every paragraph into a separate card.

Avoid unnecessary visual clutter and distracting interface decorations.

## 11. Assessment requirements

Every checkpoint, exercise, quiz and practical challenge must have appropriate grading criteria.

After submission, students should receive:

- Correct, incorrect, partially correct or pending-review status.
- Their submitted answer.
- The correct answer or an appropriate model solution.
- A clear explanation.
- Their score.
- Retry opportunities where applicable.

Web development assignments must accept alternative valid implementations.

Do not grade HTML, CSS or JavaScript solely through exact source-code comparison.

Use suitable checks such as:

- DOM structure.
- Semantic correctness.
- Computed CSS properties.
- Rendered layout.
- Functional behavior.
- Responsive behavior.
- Accessibility.
- Automated browser tests.

For creative design assignments, combine measurable requirements with a clear instructor-review rubric.

Protect private assessment answers and reference solutions.

## 12. Independent problem-solving

Do not provide completed solutions before students have an opportunity to attempt independent exercises.

Use progressive challenges:

- Follow a guided example.
- Modify the example.
- Reproduce a concept independently.
- Repair a broken implementation.
- Build an original solution.

Hints should help students think rather than immediately reveal the entire answer.

## 13. Safe code execution

Learner code must never have unrestricted access to the MORE Education application or its infrastructure.

Browser previews must run in appropriately isolated environments.

Protect:

- Authentication credentials.
- Application cookies and tokens.
- Production databases.
- Other learners' information.
- Private grading assets.
- Host files.
- Internal services.

Use appropriate execution limits, network restrictions and sandboxing for backend laboratories.

Never execute learner SQL against the production database.

Do not treat an ordinary iframe or a client-reported score as a complete security boundary.

## 14. Learn from the Java course

The Java course audit revealed important platform requirements.

Web Development must not repeat those weaknesses.

Ensure:

- Server-persisted learner progress.
- Reliable cross-device synchronization.
- Trusted grading.
- Private instructor assets.
- Deployment readiness checks.
- Persistent assessment attempts.
- Reliable final grades.
- Verified certificate eligibility.
- Accessible navigation.
- Meaningful feedback.

Reuse corrected shared platform functionality rather than creating another inconsistent assessment or progress system.

Keep the existing Java remediation work separate and intact.

## 15. Weekly delivery format

Every weekly package supplied by ChatGPT should be treated as the authoritative instructional source.

Packages may contain:

- Complete student lesson material.
- Word documents.
- Interactive source code.
- Diagrams and illustrations.
- Experiment placement manifests.
- Practice exercises.
- Answer keys.
- Feedback explanations.
- Starter projects.
- Private reference solutions.
- Automated tests.
- Implementation instructions.
- Visual reference previews.

Preserve the supplied lesson IDs, assessment IDs, experiment identifiers and educational intent.

## 16. Definition of a completed week

A week is not complete merely because its lesson pages exist.

Before reporting completion, verify:

- All approved educational content is present.
- Every required experiment works.
- Every experiment appears in the correct location.
- Code examples produce the expected results.
- Assessments accept appropriate valid answers.
- Incorrect answers receive useful feedback.
- Progress persists correctly.
- Desktop and mobile layouts work.
- Keyboard controls are accessible.
- Private solutions remain protected.
- Automated and manual test results are recorded.

Provide screenshots or other visual evidence of the implemented learning experiences.

Report all remaining limitations.

Never fabricate test results.

## 17. Immediate implementation task

Before developing Week 01:

1. Inspect the existing MORE Education course architecture.
2. Identify which Java course components can be safely reused.
3. Identify the additional capabilities required for Web Development.
4. Design an extensible architecture for interactive browser laboratories.
5. Design a safe approach to live HTML, CSS and JavaScript execution.
6. Propose an implementation and testing strategy.
7. Document how weekly educational packages will be integrated.
8. Identify dependencies on unresolved Java audit findings.

Save this master vision as:

docs/education/WEB_DEVELOPMENT_MASTER_VISION.md

Save your architecture proposal as:

docs/education/WEB_DEVELOPMENT_ARCHITECTURE.md

Save your implementation roadmap as:

docs/education/WEB_DEVELOPMENT_ROADMAP.md

Update the applicable AGENTS.md instructions to reference these documents whenever working on the Web Development course.

Preserve unrelated repository instructions.

Do not begin authoring Week 01 independently.

Do not modify approved Java teaching content or interrupt its remediation work.

## Final principle

We are not building a website that merely contains courses.

We are building an environment where students learn by understanding, experimenting, designing, debugging and creating.

Our success is measured by what learners can understand, explain and build independently.

Simple English. Correct terminology. Deep understanding. Exceptional learning experiences.
