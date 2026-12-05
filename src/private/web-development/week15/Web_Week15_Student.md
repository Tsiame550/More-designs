# Week 15 — State, Hooks, Forms and Routing

MORE Education | Volume IV: Modern Front-End Engineering

**Starting point:** You can build a component, pass typed props and render a list using stable keys. This week you will make the component-based dashboard respond to actions, synchronize with external work and navigate between views. All records are fictional. Keep the working Week 12 and Week 14 projects as separate versions.

## Lesson 01 — Change the interface

### L01-S01 — A value that survives a render

#### Why ordinary variables are not enough

Imagine a task dashboard with a button marked Complete. When the visitor presses it, the number of completed tasks should change. In Week 11, you manually updated the DOM. In React, you describe the interface for the current data and ask React to render that description. A local variable declared inside a component function is created again when the function runs. Changing it does not itself ask React to render again.

**State** is information that React remembers for a component between renders. A **render** is React calling components to calculate the interface for their current props and state. A **Hook** is a function that lets a component use React features such as state. Hooks such as `useState` and `useEffect` must be called at the top level of function components or custom Hooks, not inside ordinary conditions or loops. A **setter** is the function returned by `useState` that requests a state update.

```tsx
import { useState } from 'react';

function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>
    Completed: {count}
  </button>;
}
```

`useState(0)` supplies the starting value. The array destructuring gives us the current value and the setter. The button receives a function, not the result of calling the function. Pressing the button queues an update. React calculates a new view and commits any necessary DOM changes. It does not mean the entire website reloads. If a component is removed, its state may be discarded; identity and position matter, as we saw in Week 14.

![A render reads its snapshot; a setter queues an update and React produces a new view.](diagrams/snapshot.png)

#### Follow the snapshot

A **snapshot** is the value available to one render and its event handlers. Suppose `count` is 0 when you press a button. Three calls to `setCount(count + 1)` each request the value 1. They do not each read an already updated local variable. In one ordinary click handler React batches these updates. When you need the next value to depend on the previous queued value, use a **functional update**: a function that receives the previous value and returns the next value.

```tsx
function addThree() {
  setCount(n => n + 1);
  setCount(n => n + 1);
  setCount(n => n + 1);
}
```

Starting from 0, the queue now computes 1, then 2, then 3. The updater must be pure: no network calls, logging of grades, or mutation of external objects inside it. React may call an updater again in development to detect impurity. This example is about multiple updates in one event; three separate clicks are different events.

[INTERACTION:I01]

Predict each outcome before pressing a button. Start at 5. Try three direct replacements in one click, reset to 5, then try three functional updates. Write the requested values in order and explain the final committed value. Observe that the value captured by the handler does not change halfway through that handler.

[ASSESSMENT:C01]
[ASSESSMENT:C02]

### L01-S02 — Update records and share state

#### Do not edit the old record

An **immutable update** creates a new value instead of changing an existing state object or array. Imagine taking a photograph of the task list at each render. Editing the old list directly makes the previous photograph unreliable. Instead, make a replacement list. Use `map` when updating one record, `filter` when removing one, and spread when adding a record. Keep each task's stable ID.

```tsx
setTasks(previous => previous.map(task =>
  task.id === selectedId
    ? { ...task, done: !task.done }
    : task
));
```

The function receives the previous queued array. `map` creates another array. Only the matching task is replaced with an object containing its existing fields and a changed `done` value. No original object is mutated. Unchanged tasks can keep their identity. Avoid assigning `task.done = true` and returning the old array. React compares state values by identity, so reusing a mutated object can produce stale output and makes earlier snapshots unreliable.

#### Decide which component owns the information

**State ownership** identifies the component responsible for a particular piece of state. Suppose the summary and task list both need the same tasks. Giving each child its own copy creates two sources of truth. **Lifting state** means placing shared information in their nearest common parent. The parent passes records down through props and passes callback functions that children can invoke to request changes. The children do not mutate props.

![A common parent owns the tasks and passes data and callbacks to two children.](diagrams/ownership.png)

The search text can also live in the parent if both the search field and list depend on it. A small input draft used by only one form may stay inside that form. State ownership should match the lifetime and consumers of the information. On paper, draw a component tree containing App, Summary, FilterBar and TaskList. Put tasks in App. Add arrows showing where data and events travel. Do not store a second completed count; calculate it from the tasks each render.

[ASSESSMENT:C03]
[ASSESSMENT:C04]

## Lesson 02 — Handle forms and interactions

### L02-S01 — Let state describe a form

A **controlled input** is an input whose current value is supplied by React state. When a visitor types, its change handler receives the new value, then requests a state update. The next render supplies the new value back to the input. A checkbox uses `checked` rather than `value` to describe whether it is selected. An uncontrolled input instead keeps its current value in the DOM; it is useful in some situations but is not the approach for this exercise.

```tsx
const [title, setTitle] = useState('');
const [minutes, setMinutes] = useState('15');

<label htmlFor="task-title">Task title</label>
<input id="task-title" value={title}
  onChange={event => setTitle(event.target.value)} />
```

Keep duration as text while the learner edits it. An empty string is a legitimate intermediate editing state, not automatically zero. Convert only when validating. A **validation rule** decides whether information is acceptable. Here the title must contain 1–80 trimmed characters, and duration must be a whole number from 0 to 1440. Reject blank duration before calling `Number`. The application uses fictional titles, not private information.

![Input events update draft state, which drives the displayed input.](diagrams/form.png)

```tsx
function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const result = validateDraft(title, minutes);
  if (!result.ok) {
    setMessage(result.error);
    return;
  }
  onSave(result.value);
  setMessage('Task saved.');
}
```

A submit button with `type="submit"` allows keyboard submission. A button inside a form used only to cancel should use `type="button"`. Associate errors with controls using `aria-describedby` when appropriate; announce feedback using a status region. Native input constraints can help, but this example also validates in the event handler. Never treat client checks as a security boundary. The later backend course will validate on the server too.

[INTERACTION:I02]

Try a blank title, an empty duration, `1.5`, `-1`, `1441`, and `0`. Predict whether each saves. After a valid submission, edit the draft and notice that the saved value does not change until another valid submission. A rejected submission must preserve the previous record. Do not clear the form on failure.

[ASSESSMENT:C05]
[ASSESSMENT:C06]

### L02-S02 — Calculate what you can derive

A **derived value** is calculated from other current values. A list of visible tasks is derived from tasks and filter state. Completed count, remaining count and total duration are also derived. Do not keep an extra state variable for information that can be calculated cheaply during rendering. Otherwise changing one record can leave a copied count stale.

```tsx
const visible = tasks.filter(task =>
  (filter === 'all' || task.done === (filter === 'done')) &&
  task.title.toLowerCase().includes(search.trim().toLowerCase())
);
const completed = tasks.filter(task => task.done).length;
```

Think through a simple example. Four tasks exist, two are completed. Selecting Open should show two tasks, but the full summary should still say four total. Toggling one of the open tasks makes the derived summary say three completed; the open view shows one. No separate update to `completed` is required. An empty filtered list should explain that nothing matches, rather than suggesting that the entire database is empty.

Editing a detail view introduces another kind of information: a draft. A draft is intentionally separate from the saved record because the visitor can cancel the edit. A draft should be initialized from the selected record; if a route changes to another record, use the record ID as the edit component's key to start a new draft. Do not overwrite a draft whenever the parent renders. On successful validation, request an immutable update to the matching record in the shared owner. Cancel returns to the detail view without saving.

[ASSESSMENT:P01]
[ASSESSMENT:P02]

## Lesson 03 — Synchronize with external work

### L03-S01 — Know when an Effect is needed

An **external system** is something outside React's render calculation: a subscription, a timer, browser document property, or a network connection. An **Effect** lets a component synchronize with such a system after a commit. `useEffect` receives a setup function and optionally a dependency array. A **dependency** is a reactive value used by the setup or cleanup that React compares between commits. A **cleanup** function releases the resource created by the corresponding setup.

```tsx
useEffect(() => {
  const unsubscribe = source.subscribe(channel, onMessage);
  return () => unsubscribe();
}, [source, channel, onMessage]);
```

The example assumes a stable external source and a stable callback when their responsibilities do not change. Include all reactive values used by the effect. Do not silence dependency warnings merely to control the timing. When one dependency changes, React runs the old cleanup before the new setup. On unmount, React cleans up the last active setup. With an empty dependency array, the effect does not repeat because of changing reactive dependencies, but it can run again after remounting. In development Strict Mode, React may perform an extra setup-cleanup-setup cycle to test whether cleanup is correct. Do not use the phrase "runs exactly once" as a guarantee.

![Effect setup, dependency change, cleanup, new setup and final cleanup.](diagrams/effect.png)

[INTERACTION:I03]

Mount the fictional subscription for room A. Switch to room B. Send a pulse to the local fixture. Only B should receive it. Unmount the subscriber and send another pulse. Nothing should receive it. Compare the deliberately broken cleanup mode: old subscriptions remain registered until the lab is reset or destroyed. The fixture is bounded and local, so it never creates an external network connection. Predict the active subscription count at each point; development Strict Mode can introduce additional logged setup and cleanup pairs.

[ASSESSMENT:C07]
[ASSESSMENT:C08]

### L03-S02 — Avoid Effects that create unnecessary state

A render should calculate the interface without starting subscriptions, timers or requests. An event handler responds to a specific user action. An effect synchronizes an external system because the component is present or because its relevant values changed. Decide which one you need before writing code.

If you need the count of completed tasks, calculate it while rendering. Do not put `setCompleted(tasks.filter(...).length)` inside an effect. This creates an extra update and allows a stale value. If the user presses Save, validate and save in that event handler. If you need the document title to reflect the current dashboard, an effect can synchronize `document.title` and optionally restore the previous title on cleanup. In a classroom embedded preview, never change the host application's document title; use the isolated standalone document or a local fixture.

![Decision guide: calculate, respond to an event, or synchronize with an external system.](diagrams/decision.png)

For asynchronous work, returning an async function from the effect is not the cleanup contract. Put the asynchronous operation inside setup and return a synchronous cleanup function that cancels or marks old work obsolete. Week 12 already introduced aborting requests and stale-response guards. React does not automatically cancel a fetch when a component unmounts. The project in this week uses local data and a reversible document-title synchronization in its standalone application; no unnecessary fetching is needed.

[ASSESSMENT:P03]
[ASSESSMENT:P04]

## Lesson 04 — Navigate an application

### L04-S01 — Connect URLs to views

A **route** connects a URL path pattern to a view. A **router** matches the current location to the route definitions and coordinates navigation. A **route parameter** is a named segment in a pattern, such as `:id`. `/tasks/2` matches `/tasks/:id`, and the parameter `id` is the string `"2"`. Route matching alone does not prove that a corresponding record exists. Convert and validate the parameter and find the record by stable ID. Missing and invalid IDs need a meaningful not-found view.

```tsx
import { BrowserRouter, Routes, Route, Link } from 'react-router';

<BrowserRouter>
  <nav><Link to="/tasks">Tasks</Link></nav>
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/tasks" element={<TaskList />} />
    <Route path="/tasks/:id" element={<TaskDetail />} />
    <Route path="/tasks/:id/edit" element={<TaskEdit />} />
    <Route path="*" element={<NotFound />} />
  </Routes>
</BrowserRouter>
```

This is React Router v7 declarative syntax. Use the course's approved pinned version, not an arbitrary version downloaded during the lesson. `Link` supplies a navigable link while allowing client-side navigation in the app. `useParams` reads matched parameters; `useNavigate` is useful for navigation after a successful edit. Use links for ordinary navigation and buttons for actions. A programmatic navigation after saving can replace the edit history entry so Back returns to the earlier view rather than an old draft.

![Route patterns lead to list, detail, edit or not-found views.](diagrams/routes.png)

[INTERACTION:I04]

Try `/`, `/tasks`, `/tasks/2`, `/tasks/2/edit`, `/tasks/999` and `/unknown`. Explain the difference between an unmatched route and a matched route with no record. Use Back and Forward in the laboratory's local memory history. This does not change the outer course URL. The standalone application uses browser history and requires server support for direct links.

[ASSESSMENT:P05]
[ASSESSMENT:P06]

### L04-S02 — Build and test the complete workflow

**Client-side routing** changes the active view using browser history without a full page navigation for ordinary internal links. Refreshing a deep URL is different. The browser requests `/tasks/2` from the server. A static host must return the application's HTML shell for appropriate application routes, then React Router matches the URL. This is a **server fallback**. It must not rewrite missing JS, CSS, API requests or private instructor files into the HTML shell. Keep the course preview in its approved base path, and test direct entry, refresh, links, and history navigation. An embedded lab should use `MemoryRouter` instead of changing the host history.

The Week 14 component shell becomes an application with one owner for task records and several views. Reuse the typed task model. Filter the records, open a detail view, edit title and duration, and return to the details. Test two records with the same title but different IDs. Select one, save, and verify that the other did not change. Test a rejected input and cancel. Test a missing record, an invalid parameter, and an unknown route. Keep visible focus indicators, labelled controls and text descriptions of each view. On navigation, update the standalone document title and ensure keyboard users can reach the main heading; test focus behavior rather than assuming routing supplies it.

[ASSESSMENT:P07]
[ASSESSMENT:P08]

## Guided laboratory — Dashboard workflows and routes

[ASSESSMENT:LAB01]

Open `lab/` in the approved React/TypeScript/Vite template. Read the existing task model and fixtures. The starter shows the navigation and a basic list; complete the form, state updates and routes. Work on a copy of Week 14, not the previous finished version. Start with state in App, pass callbacks down, derive the visible list and counts, then add the edit view and routing. Use local fixtures only. Test the standard, empty and unusual datasets, plus invalid drafts. Record actual outcomes and explain which component owns each piece of state. No screenshots alone establish correctness.

## Break and repair — Three defects

[ASSESSMENT:R01]

Use the separate broken files in `lab/repair/`. First reproduce the stale state update (three direct replacements instead of three increments); then repair the missing unsubscribe; then replace the wrong task route with the correct stable-ID link. Explain the causes, demonstrate before/after behavior and prove that reset/unmount releases fixture subscriptions. Do not add real subscriptions, remote APIs or credentials.

## Independent mastery — Reading club

[ASSESSMENT:T01]

Create a reading-club app with three fictional books, a filter, a detail route and an edit form for a title and page count. Validate title and whole pages from 0 to 2000. Use a shared state owner, immutable updates, derived counts and stable IDs. Provide a useful not-found page. Choose one legitimate synchronization with an external system in the standalone app, or explain why no effect is needed for a given feature. Show evidence of valid/invalid edits, back/forward, and state consistency.

## Project milestone — React dashboard workflows

[ASSESSMENT:M01]

Retain the original typed data layer and Week 14 components. Submit the dashboard with list, detail, edit and not-found views; controlled search/filter and edits; shared state; accessible messages; route parameter validation; and a tested cleanup example. The fixture data is intentionally not persisted across full page reloads. Explain that distinction and provide route fallback evidence from an approved local server. Keep the Week 12 working application intact. Do not add production dependencies or publish without approval.

## Weekly mastery quiz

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

React documentation: https://react.dev/learn/queueing-a-series-of-state-updates ; https://react.dev/learn/sharing-state-between-components ; https://react.dev/learn/synchronizing-with-effects ; https://react.dev/reference/react/useEffect . React Router declarative routing: https://reactrouter.com/start/declarative/routing .
