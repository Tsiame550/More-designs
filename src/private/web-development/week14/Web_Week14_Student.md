# Week 14 — React, JSX, Components and Props

MORE Education · Volume IV · Modern Front-End Engineering

**Prerequisites:** Week 13 typed functions, objects and modules. Preserve the Week 12 dashboard and Week 13 typed data layer. Work in a separate React project. This week uses fixed fictional records; interactive state, hooks, forms and routing belong to Week 15.

**Learning destination:** Build a static, responsive dashboard from reusable typed components. Explain JSX, the component tree, one-way data flow and stable keys. Demonstrate an accessible empty state and prove that rendering does not mutate input data.

## Lesson 01 — Break a page into pieces

### L01-S01 — Why components exist

#### Start with a familiar problem

Our dashboard shows three statistics: all tasks, completed tasks and remaining tasks. Each statistic has a label and a number. If we create the same HTML structure three times, a change to the design must be repeated three times. In a larger application, this repetition becomes hard to maintain. We want to describe the shared structure once and supply different information each time.

**React** is a JavaScript library for constructing user interfaces. A library is reusable code that a program can call. A **component** is a reusable unit of the interface. In this course, a component is normally a JavaScript or TypeScript function that describes what to display. A component can contain other components. A component name starts with an uppercase letter so JSX can distinguish it from ordinary HTML-like tags.

```tsx
function StatCard({ label, value }: {
  label: string;
  value: number;
}) {
  return (
    <section className="stat">
      <h2>{label}</h2>
      <p>{value}</p>
    </section>
  );
}
```

The braces around `label` and `value` in the markup insert their values into the description. We will examine this syntax in Lesson 02. The type annotation tells TypeScript that the component expects a text label and a numeric value. The function returns a description of the interface, not an HTML string.

```tsx
function Summary() {
  return (
    <div className="stats">
      <StatCard label="All tasks" value={4} />
      <StatCard label="Completed" value={2} />
      <StatCard label="Remaining" value={2} />
    </div>
  );
}
```

We have one component definition but three separate uses of it. Each use can receive different information. It is similar to calling a reusable function with different arguments, but React manages when components are called to describe the interface. Do not call components as ordinary functions in your application; use JSX such as `<StatCard />`.

**Composition** means combining smaller components to construct a larger component. A page may contain a header, a summary and a task list. The summary may contain several cards. This forms a **component tree**, a hierarchy describing how pieces of a React interface fit together. The component tree is not identical to the browser's DOM tree: a component may return multiple HTML elements or no visible element at all.

![A dashboard component tree, with Summary containing three StatCard uses.](diagrams/tree.png)

[INTERACTION:I01]

Predict the number of cards in each fixture before changing the tree. Inspect the rendered output. Count component uses separately from distinct component definitions. A card used three times is still one definition.

[ASSESSMENT:C01]

### L01-S02 — Describe the destination

In Week 11 we created elements with `document.createElement`, assigned text and inserted them into the page. This is an imperative approach: we tell the browser which operations to perform. React lets us describe what the interface should look like for a particular input. This is called a **declarative** approach. React works out which DOM updates are needed.

```tsx
function Status({ done }: { done: boolean }) {
  return <p>{done ? "Completed" : "Open"}</p>;
}
```

There is no command to locate a paragraph and replace its content. The description depends on `done`. If the parent supplies a different value and React renders again, the description may change. Rendering means React calls components to calculate their output. During the commit phase, React applies necessary changes to the DOM. The browser then paints the result. These are different stages: a render need not cause every DOM node to be recreated.

![Input data flows into a component, then React calculates output and commits DOM changes.](diagrams/render.png)

A React project normally contains an HTML file with a root element and a JavaScript entry module. Use the approved TypeScript/React template provided by MORE. Its pinned dependencies and genuine lockfile must be provided by the instructor; do not install arbitrary packages from unknown sources. The supplied starter source belongs inside that approved project.

```html
<div id="root"></div>
<script type="module" src="/src/main.tsx"></script>
```

```tsx
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./style.css";

const container = document.getElementById("root");
if (!container) throw new Error("Missing root");
createRoot(container).render(<App />);
```

`createRoot` connects React to the existing DOM container. Calling `render` supplies the component description. `.tsx` is the usual extension for TypeScript source that includes JSX. The approved build tool converts this source into JavaScript the browser understands. As in Week 13, type checking is separate from running the build. Use `npm run typecheck`, `npm run dev`, and `npm run build` according to the approved template. Inspect the actual scripts before running them.

Checkpoint: distinguish the library, source file, build tool, browser and DOM container. Explain why removing the root element causes the example to fail. A working preview is not evidence that every type check passed.

[ASSESSMENT:C02]

## Lesson 02 — Write JSX

### L02-S01 — Markup inside JavaScript

**JSX** is a syntax extension that lets us describe interface elements using markup-like syntax in JavaScript. It resembles HTML but follows rules needed by JavaScript and React. JSX is transformed into JavaScript calls that produce React element descriptions. Those descriptions are not themselves DOM nodes. Modern tools commonly use an automatic JSX runtime; a classic transform uses `React.createElement`. Both approaches create descriptions that React can render.

```tsx
const name = "Reading club";
const count = 4;
const view = <h1 className="title">{name}: {count}</h1>;
```

A classic transform of the same expression is conceptually:

```js
React.createElement("h1", { className: "title" },
  name, ": ", count);
```

The browser eventually contains a heading with the class `title` and text `Reading club: 4`. JSX lets us place a JavaScript **expression** (something that produces a value) inside braces. A statement such as a complete `if` block does not fit there. Calculate a value before returning JSX, or use an expression such as the conditional operator.

HTML and JSX differ in several practical ways. Use `className` for CSS classes and `htmlFor` for a label association. Close every JSX tag: write `<img src="diagram.png" alt="Example" />` rather than leaving the tag open. JavaScript-based properties often use camelCase, such as `tabIndex`, while `aria-*` and `data-*` attributes keep their hyphens. Quoted attribute values are strings; braces evaluate an expression. `value="4"` is text; `value={4}` is a number when passed to our custom component.

```tsx
function Heading({ name }: { name: string }) {
  return <h2 className="title">{name}</h2>;
}
```

The component receives a string and uses it as text. React normally renders text values as text, rather than interpreting angle brackets inside them as HTML. Do not bypass this behavior with raw HTML insertion. A task title such as `<draft>` should appear literally.

![JSX source, React element description and committed browser HTML.](diagrams/jsx.png)

[INTERACTION:I03]

Switch between the fixed JSX examples. Compare source, classic transform explanation and actual DOM output. Predict the text, class and number of elements first. This experiment renders fixed React element descriptions equivalent to the JSX; it is not a live compiler for your source.

[ASSESSMENT:C03]

### L02-S02 — Combine and choose elements

A component returns one JavaScript value. If several JSX elements must be returned together, wrap them in a container or a **fragment**. A fragment groups children without adding an extra DOM element.

```tsx
function Welcome() {
  return (
    <>
      <h2>Welcome</h2>
      <p>Choose a task to review.</p>
    </>
  );
}
```

A fragment is useful when an extra wrapper would damage meaningful structure or layout. For example, two list items must remain children of a list. A section may still be appropriate when the content needs a meaningful group and heading. Do not use fragments to remove needed semantics.

**Conditional rendering** means choosing different interface descriptions according to information. For instance, a task list can show a helpful message when there are no records.

```tsx
function CountMessage({ count }: { count: number }) {
  if (count === 0) return <p>No tasks yet.</p>;
  return <p>{count} tasks available.</p>;
}
```

The conditional operator is useful when choosing between two short expressions. The logical AND operator `&&` is sometimes used to include an element only when a condition is true. Be careful: `count && <p>Tasks</p>` returns the number zero when count is zero, and React displays that zero. Use `count > 0 && <p>Tasks</p>` if you want a Boolean condition.

```tsx
function Notice({ count }: { count: number }) {
  return (
    <>
      {count === 0 ? <p>No tasks yet.</p> : null}
      {count > 0 && <p>Review your tasks.</p>}
    </>
  );
}
```

`null` is a deliberate absence of content. Avoid presenting empty, unexplained boxes. A meaningful empty state tells the visitor why no data is displayed and, if relevant, what to do next. An empty list is not an error by itself. Later we will distinguish loading, empty and error states with actual state management.

Practice: write a component that renders two headings and a paragraph without an unnecessary wrapper. Then predict what the logical AND expression does for zero and for three.

[ASSESSMENT:C04]

## Lesson 03 — Pass information downward

### L03-S01 — Typed props and composition

A **prop** is information passed to a component by the component that renders it. Props are like input arguments for an interface. The parent chooses the values; the child uses those values to describe its output. This is **one-way data flow**: information travels from parent to child. The child should not rewrite the input received from the parent.

```tsx
interface BadgeProps {
  readonly done: boolean;
  readonly label?: string;
}

function Badge({ done, label }: BadgeProps) {
  return <span>{label ?? (done ? "Done" : "Open")}</span>;
}
```

`readonly` expresses a restriction in TypeScript: assigning a new value through that property is not allowed by the checker. It does not automatically freeze runtime objects. A component should treat all props as read-only, including nested records and arrays, regardless of whether the type checker detects a mutation. The parent may supply new props in a later render.

```tsx
import type { ReactNode } from "react";

function Panel({ children }: { children: ReactNode }) {
  return <section className="panel">{children}</section>;
}
```

`children` is a prop containing nested React content. `ReactNode` describes the kinds of values React can render. A panel can provide a consistent layout while its parent chooses what is inside. This is composition: a component accepts content rather than knowing everything about the page.

![A parent passes label and value to a child; the child returns its element description.](diagrams/props.png)

[INTERACTION:I02]

Change the parent fixture. Notice how the same child components display different values. Inspect the actual rendered DOM and the typed props. Predict how a missing optional label differs from an explicitly supplied label. Do not change a child input in place.

[ASSESSMENT:C05]

### L03-S02 — Lists and the identity problem

Suppose our application contains several tasks. The source data is an array. We can use `map` to transform every record into a component description. A **key** is a value React uses to identify an item among its siblings when a list changes. Choose a stable identity stored in the record, such as its unique ID.

```tsx
interface Task {
  readonly id: number;
  readonly title: string;
  readonly done: boolean;
}

function TaskList({ tasks }: { tasks: readonly Task[] }) {
  if (tasks.length === 0) return <p>No tasks yet.</p>;
  return (
    <ul>
      {tasks.map(task => (
        <li key={task.id}>{task.title}</li>
      ))}
    </ul>
  );
}
```

The key belongs on the element directly returned by `map`. It should be unique among siblings and remain the same when that record moves. The same key can be used in another unrelated list. React handles `key` separately from ordinary props; if a child needs the ID, pass it as another prop or as part of the record.

An array index is a position, not a permanent record identity. When a record is inserted at the beginning, every later position changes. If a list uses indexes as keys, React may associate the existing DOM or local component state with a different record. The text might look correct while an editable draft or focus belongs to the wrong item. Random keys are also unsuitable because they can change on each render, causing unnecessary replacement. Fixed lists that will never reorder are a limited exception, not the pattern we use for tasks.

![Stable record IDs follow records when their positions change.](diagrams/keys.png)

[INTERACTION:I04]

Enter a fictional draft in the first row, then reverse the list. In stable-ID mode the draft follows the same record. In index mode the draft stays at the old position in this demonstration. The fields are native uncontrolled inputs: their value is stored by the browser, not by React state. We use them to make identity visible without teaching hooks yet. Switch modes to reset the list, repeat the test and explain the difference. The experiment uses actual React reconciliation when run with a provisioned React runtime.

[ASSESSMENT:C06]

## Lesson 04 — Organize reusable interfaces

### L04-S01 — Separate data from display

A well-organized interface has a clear responsibility for each component. The data module defines and validates records. A pure calculation derives statistics. A display component receives values and produces markup. A layout component arranges its children. A page component combines everything. This structure makes testing and debugging easier because you can investigate one responsibility at a time.

```tsx
function summarize(tasks: readonly Task[]) {
  const completed = tasks.filter(t => t.done).length;
  return { total: tasks.length, completed,
    remaining: tasks.length - completed };
}
```

This calculation belongs in a data or logic module. It does not need React or access to the DOM. Use the already tested Week 13 data layer rather than rewriting the validator inside every component. Our static dashboard uses trusted fictional fixture records. If data later comes from an API, validate it before passing it into display components.

![Data and pure logic modules feed the dashboard shell and reusable components.](diagrams/architecture.png)

A component should be pure with respect to its inputs: it must not mutate the task array, record objects or external data during rendering. Array methods such as `sort()` mutate the original array. Copy before sorting: `[...tasks].sort((a, b) => a.minutes - b.minutes)`. This copy is shallow, so it still shares record objects. Do not mutate those objects. Calculate summaries from data instead of maintaining a separate manually updated total. A new input should produce a matching view.

Semantic HTML is still essential. Use a main landmark for the page's primary content, headings to communicate hierarchy, lists for task collections and labels for controls. CSS controls presentation. React does not automatically make a page accessible. Inspect both the component tree and DOM, and verify the page at narrow and wide widths. Meaningful status text must remain understandable without color.

[ASSESSMENT:C07]

### L04-S02 — Build and inspect the dashboard

Start with the supplied `lab/src` files in your approved React TypeScript template. Retain the typed data module from Week 13. Complete the component definitions in `App.tsx` and `components.tsx`, then use the existing `main.tsx` entry point. Keep a local Git history. The interface is intentionally static: no new state, effects, APIs, persistence or routing in this week. Controls in the teaching experiments are provided by the instructor, not part of the learner project requirements.

Your dashboard should display a header, a main heading, three statistic cards and a task list. Use one `StatCard` definition for all three statistics. Each task row receives a typed, read-only task. The list uses record IDs as keys. A reusable panel accepts children. An empty fixture must render the same dashboard shell with zero counts and a meaningful empty message. Test long titles, repeated titles with distinct IDs, and an input containing angle brackets as ordinary text. Keep labels meaningful, spacing consistent, and the layout usable on a phone.

![Example dashboard composition: header, summary cards and task list.](diagrams/dashboard.png)

Use the approved build scripts to type-check and build. Open the local development preview and inspect the actual DOM and accessibility tree. Compare component relationships using the approved React developer tools if available. Verify the number of headings and list items, verify the statistics independently, and record the narrow and wide layouts. Check that fixture records are unchanged after render. If the view looks wrong, identify whether the data, prop, component or CSS is responsible.

[ASSESSMENT:C08]

## Practice — apply the ideas

Explain your answer before checking feedback. Use the fixed experiments when appropriate.

[ASSESSMENT:P01]
[ASSESSMENT:P02]
[ASSESSMENT:P03]
[ASSESSMENT:P04]
[ASSESSMENT:P05]
[ASSESSMENT:P06]
[ASSESSMENT:P07]
[ASSESSMENT:P08]

## Guided lab — Static typed dashboard

Use `lab/` in a vetted React TypeScript project. Complete the TODOs. Keep the provided data and CSS; improve the appearance if desired. Test the populated, empty and long-title fixtures. Show actual browser output, type-check/build results, and before/after data evidence. Explain why a component tree differs from the DOM tree. Submit your code and evidence rather than copying the reference.

[ASSESSMENT:LAB01]

## Break and repair

Three separate starter files contain intentional errors: invalid adjacent JSX elements, list children without stable keys, and an array sorted in place through props. Inspect each file independently; do not import broken examples into the main app. Diagnose the problem, repair it, run the relevant type-check or browser test and explain why the repair works. The missing-key warning requires a development React build; demonstrate stable identity through the interactive list as well. Record the actual error, not a guessed message.

[ASSESSMENT:R01]

## Independent mastery — Reading club

Without copying the dashboard component names, create a reusable `BookRow` and `BookList` using a typed record with ID, title and read status. Render a populated and an empty fixture. Include two books with identical titles but different IDs. Use meaningful semantics, keys and read-only inputs. Show a narrow and wide layout and explain the component relationships. If you cannot explain which information belongs in which component, revisit the lessons before progressing.

[ASSESSMENT:T01]

## Project milestone — Dashboard component library and shell

Preserve the previous working application. Create a new React shell with typed display components and a separate logic module. Add a small component inventory showing its prop contract, semantics, and normal and empty examples. Use a local Git commit, type-check/build evidence and browser evidence. Keep the asynchronous and interactive features in the earlier project intact; they will return in later weeks. The course milestone is not a production-ready app.

[ASSESSMENT:M01]

## Mastery quiz

Ten questions, one point each. Explain each choice during review. The proposed threshold is 8/10, pending approval. Passing a quiz does not replace verified practical work.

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

## Further reading

Official React documentation (optional reading; the course examples are original): https://react.dev/learn/describing-the-ui · https://react.dev/learn/writing-markup-with-jsx · https://react.dev/learn/passing-props-to-a-component · https://react.dev/learn/rendering-lists · https://react.dev/reference/react-dom/client/createRoot
