# Week 16 — Application Architecture, Testing and Performance

MORE Education | Volume IV: Modern Front-End Engineering

**Starting point:** You have a typed React dashboard with components, shared state, validated forms and routes. Now make it dependable. By the end of this week you must be able to show evidence that your application works, is usable, and that your performance decisions solve measured problems. Preserve your Week 15 version; use a separate branch or copy. All examples use fictional records.

## Lesson 01 — Organize a growing app

### L01-S01 — Give each part a responsibility

#### Why one large file becomes difficult

Imagine a workshop with a receptionist, a mechanic and a storekeeper. If the receptionist must repair bicycles, count stock and answer every visitor, one change can interrupt every job. Our dashboard faces a similar problem. The task list must display records, but it should not also know how every record was loaded, validated and stored. A **concern** is a distinct responsibility of a program. Separating concerns makes it easier to change one responsibility without rewriting unrelated parts.

**Application architecture** describes how the parts of an application are organized and communicate. The UI layer displays information and requests changes. The application logic layer contains rules such as filtering and calculating completion. The data-access layer obtains and validates records. A **dependency** exists when one part needs another part to do its work. For example, the dashboard depends on its data source and its components. A card does not need to know the URL of a data source just to display a count.

![Dependencies run from the dashboard to its presentation, rules and data source.](diagrams/dependencies.png)

A **contract** describes what a part accepts, what it returns and what behavior callers can rely on. TypeScript helps describe the shape of a contract; tests can verify its behavior. The following contract allows a caller to obtain tasks without knowing how the data source is implemented.

```typescript
interface TaskRepository {
  load(): Promise<Task[]>;
}
```

A classroom repository might return validated fixture data. A future server repository might use Fetch. Both should return valid task arrays or report failure. The UI can display loading, empty, error or success states regardless of which repository is selected. The interface alone cannot prove that runtime data is valid. Keep the validation from Week 13 at the data boundary.

[INTERACTION:I01]

Select each module. Trace what it directly depends on and which modules can use it. Compare a dashboard using a repository with a summary card that directly accesses the repository. Explain why a data-source change should not require editing the summary card. The experiment shows an explicit architecture model, not an automatic analysis of arbitrary source code.

[ASSESSMENT:C01]
[ASSESSMENT:C02]

### L01-S02 — Put state where it belongs

#### Local, shared and derived information

**Local state** belongs to a component that needs to remember a value. A form draft that is not yet saved can stay in its form. **Shared state** belongs at an owner that can provide it to all components that need it. The task records should remain at the dashboard owner because the list, details and summary all depend on them. **Derived information** is calculated from other information; for example, remaining tasks equals total tasks minus completed tasks. Storing both the tasks and an independently editable remaining count creates an opportunity for disagreement.

![State ownership separates a temporary draft from the shared task records and derived counts.](diagrams/ownership.png)

```tsx
const [tasks, setTasks] = useState<Task[]>([]);
const summary = summarize(tasks);
```

Here, tasks are the remembered data. The summary is calculated from the current tasks. A form sends a validated update to the owner. The owner applies an immutable change, so every child receives consistent data. Moving all state into a global store is not automatically an improvement. **Global state** is state accessible beyond a single local component hierarchy through a shared mechanism. It can help when unrelated areas genuinely need the same information, but it also increases the number of places that can depend on that state. Use the smallest appropriate owner first.

Draw your Week 15 component tree. Label the owner of tasks, the search query and a temporary edit draft. Identify two pure functions that do not need React at all. A **pure function** returns its result from its inputs without changing external information. It is often easier to test such functions directly. Keep browser navigation and subscriptions in the UI/application boundary rather than hiding them inside a calculation.

[ASSESSMENT:P01]
[ASSESSMENT:P02]

## Lesson 02 — Test behavior

### L02-S01 — Prove what the user can do

#### From an expectation to a repeatable check

A test is a program that checks an expected behavior. A **unit test** examines a small piece of logic, such as a filter function. A **component test** renders a component and checks its behavior through its interface. An **integration test** checks that multiple parts work together, such as a form, state owner and task list. A browser end-to-end test can exercise a user journey through an assembled application. These categories can overlap; name the actual scope instead of assuming that a passing unit test proves the application works.

A **fixture** is controlled input prepared for a test. Use fixed fictional tasks with known IDs and completion values. A **deterministic** test should give the same result for the same controlled conditions. Avoid depending on an external API, current date or uncontrolled random data. An **assertion** compares actual behavior with an expectation and fails when they disagree.

![Arrange, act and assert form a repeatable behavior test.](diagrams/testing.png)

For a task filter, arrange two records (one open and one complete), act by selecting Open, and assert that the open record is displayed and the completed record is absent. If no matching record exists, check the empty message. Do not simply assert that the component exists. A test with no meaningful assertion can pass even when the feature is broken.

[INTERACTION:I02]

Run each test against the normal fixture. Change the CSS class without changing behavior. Compare the semantic test with the class-dependent test. Enable the broken filter and run the behavior test again. Observe the expected and actual results. The runner exercises a small real DOM interface; it is not a general-purpose learner-code execution environment.

[ASSESSMENT:C03]
[ASSESSMENT:C04]

### L02-S02 — Write tests that survive refactoring

#### Observe behavior rather than incidental structure

A **refactor** changes internal organization while keeping intended behavior. If we rename a CSS class or extract a component, the user's action should still work. A **brittle test** fails because an incidental implementation detail changed, even though intended behavior stayed correct. Tests may legitimately check a structural contract when that structure is itself required, but do not rely on arbitrary DOM positions or generated class names for a user journey.

The following is a React Testing Library example for a named TaskList component with an accessible Filter control. It uses an approved Vitest configuration and user-event library. The component contract in your project may differ; adapt the import and props without changing the behavior being tested.

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { TaskList } from './TaskList';

const fixture = [
  { id: 1, title: 'Read lesson', minutes: 15, done: false },
  { id: 2, title: 'Completed review', minutes: 10, done: true }
];

test('Open shows only open tasks', async () => {
  const user = userEvent.setup();
  render(<TaskList tasks={fixture} />);
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Filter' }),
    'open'
  );
  expect(screen.getByText('Read lesson')).toBeTruthy();
  expect(screen.queryByText('Completed review')).toBeNull();
});
```

The example uses an accessible role and name to find a control; it awaits the user action before asserting. `getBy` queries throw if there is not exactly one matching element; `queryBy` can return null when a matching element is absent. Use `findBy` or an appropriate waiting assertion for asynchronous content. Choose unique fixture titles or scope queries to a specific record when titles repeat. Do not replace meaningful assertions with long arbitrary sleeps. Test the expected failure as well as the success. If a test never fails when the feature is deliberately broken, investigate whether it is checking the right thing.

Write a short test plan: complete a task, edit a valid title, reject an invalid duration, filter to zero matches, open a missing ID, recover from a failed fixture load. For each case state the starting data, action and observable result. Include at least one actual browser keyboard interaction. Preserve prior work rather than overwriting it with test fixtures.

[ASSESSMENT:P03]
[ASSESSMENT:P04]

## Lesson 03 — Measure before optimizing

### L03-S01 — Find the expensive work

#### Rendering is not the same as changing the DOM

A fast application responds without unnecessary delays. But do not guess which function is slow from its length. **Profiling** is measuring where execution time or other resources are spent. A **render** calculates a React component's output; a commit applies relevant changes. React can render without changing a particular DOM element. Many small renders may be harmless. One expensive calculation can matter more than dozens of cheap ones.

A **bundle** is output produced by build tooling that packages application code and dependencies for delivery. More downloaded bytes can increase transfer, parsing and execution work; the actual effect depends on caching, compression, network and device conditions. A build report may show uncompressed or compressed sizes. Record which measure you use, and distinguish the initial route's required assets from later chunks. **Lazy loading** defers loading something until needed. It can reduce initial work but may add a delay when that feature is first opened.

![Measure baseline, change one factor, measure again and compare.](diagrams/measurement.png)

Use a repeatable measurement: choose the same fictional dataset, device/browser, build mode and interaction. Record at least five comparable trials after a warm-up and report a median, not only the fastest trial. Keep the raw measurements. A development build may contain additional checks, and React Strict Mode can intentionally repeat some work in development. Record those settings. Use browser Performance recordings to inspect scripting, rendering and other work; use React DevTools Profiler or an appropriate profiling build to inspect commits and durations. Do not call a synthetic calculation a React commit measurement.

[INTERACTION:I03]

Select cached or uncached work, then run the same five-action sequence. The model performs actual bounded JavaScript calculations and counts calls. It shows elapsed time measured in this browser, not actual React component renders. Compare equal outputs and calculation counts. Change the dataset size and repeat. A result with zero displayed milliseconds may be below clock resolution; it does not mean no work occurred.

[ASSESSMENT:C05]
[ASSESSMENT:C06]

### L03-S02 — Reuse results only when useful

**Memoization** means reusing the result of an earlier calculation when its relevant inputs have not changed. In React, `useMemo` can cache a calculation between renders using a dependency list. `memo` can help React skip some re-renders when a component receives unchanged props. Neither is a promise that React will never render or recalculate. Both add complexity and have a cost. Never use them to make incorrect code behave correctly.

```tsx
const visible = useMemo(
  () => visibleTasks(tasks, filter, search),
  [tasks, filter, search]
);
```

The dependencies include every reactive value read by the calculation. If the search changes, the result must be recalculated. If a task array is mutated without changing its identity, caching may reuse stale results. Maintain immutable updates. A new object created on every render can also defeat caching based on identity. First reduce unnecessary state and Effects; then measure the expensive calculation. If the baseline is already acceptable, keeping a simpler implementation is a valid decision.

For lazy loading, a dashboard may defer a nonessential report screen:

```tsx
const Reports = lazy(() => import('./Reports'));
// Inside a route or view:
<Suspense fallback={<p role="status">Loading report...</p>}>
  <Reports />
</Suspense>
```

The module supplies a default export. Suspense supplies the pending view; a surrounding error boundary handles a render or chunk-load failure. Event-handler and asynchronous request failures should be handled at their own boundary. Inspect the actual build output: dynamic import does not by itself prove that the first download is smaller, and shared chunks may still be loaded initially. Check that the report remains usable and that failure has a recovery path. Choose a single performance improvement for your project. Report the evidence that justifies keeping or rejecting it.

[ASSESSMENT:P05]
[ASSESSMENT:P06]

## Lesson 04 — Review and ship a front end

### L04-S01 — Review the interface from a user's perspective

#### More than a screenshot

The **accessibility tree** is the browser's representation of semantic information exposed to assistive technology. It is related to the DOM but not identical. It includes concepts such as roles, names and states. An accessible name tells a user what a control does. A native button already has button semantics and supports keyboard activation. A generic `div` with a click listener does not gain those behaviors automatically.

![The DOM contributes semantic roles, names and states to the accessibility tree.](diagrams/accessibility.png)

```html
<label for="task-search">Search tasks</label>
<input id="task-search" type="search">
<button type="button">Clear search</button>
<p role="status">2 tasks found</p>
```

A visible label helps sighted users and can provide an accessible name through its association with the input. Use native semantics where possible. `role="status"` provides a polite live region for relevant updates; avoid announcing every tiny change unnecessarily. Check visible keyboard focus, meaningful headings, contrast, zoom, reflow, empty states and errors. Do not remove outlines without providing a visible replacement. Automated checks detect some issues, but they cannot prove that a page is fully accessible. Use the browser accessibility inspector and a manual keyboard review, and obtain assistive-technology feedback where possible.

[INTERACTION:I04]

Compare the defective control group with its repaired version. Click the action in both. Then use Tab and Enter or Space to reach and activate the repaired control. Inspect the label association and visible focus. The laboratory checks selected DOM properties and real activation; it does not claim to be a complete accessibility audit. In your standalone browser project, inspect the computed accessible name and role in the accessibility tree.

[ASSESSMENT:C07]
[ASSESSMENT:C08]

### L04-S02 — Prepare a release candidate

#### Evidence before release

A **release candidate** is a version prepared for review and possible release. It is not automatically a production deployment. Run the approved type checker, lint checks, tests and production build independently. Inspect build output, check that assets load from the intended paths, and verify direct route navigation and refresh on the preview server. Check keyboard navigation, invalid input, missing records, fixture failure/retry and long text. Test at small, medium and large widths; include zoom and reflow, not merely a screenshot at one resolution. Use a fictional dataset. Never include secrets in front-end code or screenshots.

![Release review combines test evidence, accessibility, performance and documented limitations.](diagrams/release.png)

Ask a classmate or instructor to try the dashboard using a short task script. Ask them to locate a task, edit it, use the filter and recover from an error. Record observed difficulties rather than just asking whether the page looks good. Fix issues, rerun the relevant tests and note which checks remain unverified. If a check was not executed, record it as not run. Do not describe a simulated measurement as a production result.

Your release notes should identify the tested version, browser and viewport sizes, commands and outcomes, performance conditions, known limitations and next steps. Include a comparison of the old and new architecture. A successful build does not prove server authorization, security, accessibility or official grade correctness. This front-end project has no real accounts or server data; it uses deterministic local fixtures until Volume V introduces a backend.

[ASSESSMENT:P07]
[ASSESSMENT:P08]

## Guided laboratory — Improve the Focus dashboard

[ASSESSMENT:L01]

Use a separate copy of your Week 15 dashboard. Retain the existing task routes and edit behavior. Extract a repository contract and keep validation at its boundary. Split view components from shared state and pure logic. Add an explicit loading, failure/retry and empty state using the provided fictional fixture repository. Keep task edits in memory for now. Write at least six behavior tests, including one failure case and one keyboard action. Test at 320, 390, 768 and 1440 CSS pixels and record zoom/reflow findings. Measure one calculation or interaction five times with unchanged conditions, compare a single improvement and explain whether you kept it. The starter offers the architecture and test scaffold; adapt it to your own dashboard.

## Break and repair — Three defects

[ASSESSMENT:R01]

The supplied repair files isolate three issues. First replace a click-only div and unlabelled input with named native controls. Demonstrate keyboard access. Second replace the brittle class query with a meaningful user-facing assertion; the behavior test must still detect a broken filter. Third remove duplicate derived work (calculate the summary once per unchanged input within a render) and confirm the same result. Count calls before and after. Do not introduce global caches that return stale results. Explain why each correction solves a real problem.

## Independent mastery — Reading-club release review

[ASSESSMENT:T01]

Without copying the dashboard UI, create a small reading-club page using fictional book records and a pure filtering function. Provide a named filter, empty message and completion action. Submit three behavior tests including a deliberately broken case, keyboard evidence, responsive evidence and a repeatable measurement. Explain which state belongs locally, which belongs in the parent and why the chosen performance change is justified or unnecessary.

## Weekly knowledge check

[ASSESSMENT:Q01]
[ASSESSMENT:Q02]
[ASSESSMENT:Q03]
[ASSESSMENT:Q04]
[ASSESSMENT:Q05]
[ASSESSMENT:Q06]
[ASSESSMENT:Q07]
[ASSESSMENT:Q08]
[ASSESSMENT:Q09]
[ASSESSMENT:Q10]

## Major Project 04 — Tested, accessible React dashboard

[ASSESSMENT:M01]

Deliver a reproducible React application, not just screenshots. Extend the typed dashboard from Weeks 13–15. Include summary, list, details and edit routes; validated edits and stable IDs; a fixture data source with loading, error, retry and empty states; semantic controls and responsive layout. A lazily loaded report is optional if justified by measurement. Supply a dependency map, source files, test commands and outputs, build report, keyboard/accessibility review, responsive evidence, before/after measurement, peer feedback and known limitations. No external network or real personal records are required. Mark unexecuted checks honestly. Instructor review accepts alternative correct implementations. The 100-point project rubric is supplied; course-wide grade weights remain unapproved.

## Further reading

- React: memoization and measurement — https://react.dev/reference/react/useMemo and https://react.dev/reference/react/memo
- React: Profiler — https://react.dev/reference/react/Profiler
- Testing Library: queries — https://testing-library.com/docs/queries/about/
- Chrome DevTools: accessibility inspection — https://developer.chrome.com/docs/devtools/accessibility/reference/
- Chrome DevTools: performance recording — https://developer.chrome.com/docs/devtools/performance/reference/
