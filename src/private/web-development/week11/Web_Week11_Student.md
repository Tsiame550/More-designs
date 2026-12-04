# Week 11 — DOM, Events and Interactive Interfaces
MORE Education · Volume III · JavaScript and Browser Programming

**Prerequisites:** Weeks 09–10: values, functions, arrays, objects and modules. Suggested effort: 8–12 hours. Preserve the previous dashboard and work in a new folder. Use fictional tasks only. This week connects reliable JavaScript logic to a real web page. No server, network requests or persistent storage is needed yet.

## Lesson 01 — See the browser's document
### L01-S01 — From HTML source to a tree
Imagine that your dashboard has a heading, a list of tasks and a button. Last week you calculated the number of completed tasks and printed the result. How can the program put that result inside the page, without rewriting the entire HTML file? The browser gives JavaScript a way to read and change the document it has built.

The **Document Object Model (DOM)** is the browser's object representation of a document. A **node** is an item in that representation, such as an element or a piece of text. An element node represents an HTML element. A text node represents text inside an element. The browser builds a tree when it parses HTML, so nodes can have parents, children and siblings. The DOM is not identical to the original source file: the browser can insert implied elements or repair some malformed markup, and JavaScript can change the live tree after parsing.

```html
<section id="tasks">
  <h2>Study tasks</h2>
  <ul><li>Read lesson</li><li>Practice functions</li></ul>
</section>
```

![A section contains a heading and list, and the list contains two list items.](diagrams/tree.png)

A **selector** is a pattern that identifies elements, as in CSS. `document.querySelector()` returns the first matching element, or `null` if nothing matches. `querySelectorAll()` returns a static collection of matching elements, called a NodeList. A static collection does not automatically add newly created elements. The selected elements themselves are live objects; modifying one changes the DOM. `document` represents the current document, and an element can also search within its own descendants.

```js
const section = document.querySelector('#tasks');
const first = section.querySelector('li');
console.log(first.textContent); // Read lesson
const items = section.querySelectorAll('li');
console.log(items.length); // 2
```

The first statement selects the section using its ID. The second selects the first list item inside it. The property `textContent` reads the text belonging to that element and its descendants. The third selection returns two elements. If an element may not exist, check the returned value before accessing a property. A selector with invalid syntax can throw an error; the experiment offers only predefined selectors.

[INTERACTION:I01]

Predict the match count before selecting `li`, `.open`, `#tasks` and `.missing`. Compare the displayed tree with the actual matched element list. Add a new item and compare an old NodeList with a fresh query. Explain why the two counts differ. The lab runs in a separate restricted document; it does not select elements from the MORE interface.

[ASSESSMENT:C01]
[ASSESSMENT:C02]

### L01-S02 — Change text and build elements safely
The DOM exposes properties and methods. A **property** holds information about an object, while a **method** is a function belonging to an object. Assigning `textContent` replaces an element's children with text (or removes them for an empty string). Use it when the content is ordinary text, including user-entered task titles. The browser does not treat that string as HTML markup. `innerHTML` instead parses a string as HTML, so it must not be used with untrusted text.

```js
const heading = document.querySelector('h2');
heading.textContent = 'My study tasks';

const item = document.createElement('li');
item.textContent = 'Practice <arrays>';
const list = document.querySelector('ul');
list.append(item);
```

`createElement` creates an element that is not yet attached to the document. `append` attaches it at the end of the list. The angle brackets in the title appear as ordinary text, not as another element. To remove the new item, call `item.remove()`. The element can still be referenced by a variable after removal; removing it from the tree does not erase every reference to it. Use `replaceChildren()` to clear or replace a controlled region without parsing a string.

![Select, create a detached node, set literal text, append it to the live tree.](diagrams/create.png)

Try the title `Read <b>lesson</b>` in a local trusted exercise. With `textContent`, the exact characters remain visible. Do not use this chapter to test other people's websites or enter sensitive data. In our own application, treat every entered title as plain text. `textContent` is appropriate for text nodes; it is not a universal sanitizer for URLs, styles or other contexts.

[ASSESSMENT:C03]

## Lesson 02 — Respond to actions
### L02-S01 — Events and listeners
When a visitor presses a button, the browser creates an **event**, an object describing an occurrence. A **listener** is a function registered to run when a specified event is delivered to an object. The browser dispatches events to a target. We register a listener once and let the browser call it later; we do not need a loop repeatedly checking whether a button has been clicked.

```html
<button id="add" type="button">Add task</button>
<p id="message" role="status"></p>
<script src="main.js" defer></script>
```

```js
const add = document.querySelector('#add');
const message = document.querySelector('#message');
add.addEventListener('click', () => {
  message.textContent = 'Add requested';
});
```

The `defer` attribute on this external classic script allows parsing to finish before the script runs. A module script is deferred by default unless configured otherwise. Without suitable timing, a selection might return null because the element has not been parsed yet. The first argument to `addEventListener` is an event type. The second is a function, not the result of calling it. A native button also supports keyboard activation; a plain div with a click listener is not a substitute for a button.

A **default action** is an action the browser may perform for an event, such as submitting a form. Listen to the form's `submit` event rather than just the button's click; pressing Enter in a form can also submit it. The event object is passed to your callback. Calling `event.preventDefault()` cancels the default action if the event is cancelable. It does not stop event propagation. The browser's usual form validation happens before a normal submit event is dispatched.

```js
const form = document.querySelector('#task-form');
form.addEventListener('submit', event => {
  event.preventDefault();
  const title = form.elements.namedItem('title').value.trim();
  // Validate the title and update our local data.
});
```

The `input` event is useful when the visitor edits a search field; it fires when a user changes its value. The `change` event commonly signals a committed value, such as selecting a checkbox or option. Changing `.value` in code does not automatically dispatch an input event. Our task dashboard will use submit to add a task, change to update a checkbox and input to filter by search text. Nothing will be transmitted.

[ASSESSMENT:C04]
[ASSESSMENT:C05]

### L02-S02 — Follow an event through the tree
**Propagation** describes how an event travels through its event path. For a normal bubbling click, the browser first visits ancestors during the capturing phase, delivers the event at its target, and then visits ancestors during the bubbling phase. Not all events bubble. A listener registered with `{capture: true}` participates in capture. A regular listener participates at the target or on the way back through ancestors when the event bubbles.

![A click travels down through ancestors to the button, then bubbles back up.](diagrams/event.png)

`event.target` is the object to which the event was dispatched (subject to retargeting across boundaries). `event.currentTarget` is the object whose listener is currently executing. Inside a button's listener they can differ if the click originated on a child element. In the following simple tree, the button has no child elements.

```js
outer.addEventListener('click', log, { capture: true });
inner.addEventListener('click', log, { capture: true });
button.addEventListener('click', log);
inner.addEventListener('click', log);
outer.addEventListener('click', log);
function log(event) {
  console.log(event.target.id, event.currentTarget.id);
}
```

Clicking the button produces five listener calls in the order outer, inner, button, inner, outer. Each line has the button as target, but currentTarget changes. `stopPropagation()` prevents further travel along the path; it does not cancel a default action or automatically suppress other listeners on the same object. Avoid unnecessary stopping because other parts of an interface may need the event. Use the browser laboratory to observe an actual event instead of assuming every event follows this same path.

[INTERACTION:I02]

Predict the sequence, click the target and compare phases and currentTarget. Enable stopping at the inner capture listener, then click again. Compare with stopping at the target. Finally activate the button with the keyboard. The trace comes from real listeners on a fixed tree, not fabricated rows.

[ASSESSMENT:C06]

## Lesson 03 — Keep interface and data in agreement
### L03-S01 — State is information, rendering is presentation
The dashboard has a task count, a list and a filter. If we change only the heading from "2 remaining" to "1 remaining", has the task actually been completed? No. Our JavaScript records still contain the old completion flags. The next calculation might display the old count again.

**Application state** is the information describing the application at a moment. Our state contains task records and a filter mode. A **render** operation converts the current state into the visible interface. A render is not necessarily the browser painting pixels immediately; here it means updating the DOM so its contents represent the current data. A useful small-app pattern is: receive an action, validate it, change the data, then render the affected regions. Derive counts from the data rather than maintaining separate counters that might disagree.

![Action, validation, state update, rendering and accessible feedback.](diagrams/state.png)

```js
let tasks = [
  { id: 1, title: 'Read lesson', minutes: 15, done: false },
  { id: 2, title: 'Review notes', minutes: 10, done: true }
];
function complete(id) {
  tasks = tasks.map(task => task.id === id
    ? { ...task, done: true } : task);
  render();
}
```

The `map` call returns an array; the matched task becomes a new record with an updated flag. Other records are retained. The function `render()` reads the new state. If the list is filtered to open tasks, completing a task may remove it from the displayed list. This is correct: the task still exists in state, but it no longer matches the view. Use a stable record ID rather than an array index for actions, because filtering and deletion change indexes.

A **derived value** is information calculated from existing state, such as `tasks.filter(t => t.done).length`. The count must refer to all tasks unless the interface explicitly labels it as the count of the filtered list. An **empty state** is a meaningful message shown when no records match, such as "No open tasks". It should not claim all tasks are deleted when the filter merely hides them.

[INTERACTION:I03]

Add a fictional title, complete a task, switch filters and delete a record. Compare the live task data with the displayed count and rendered list. Try completing every task with the Open filter active. Observe where focus moves after a row disappears. A status region provides concise feedback, and its content changes only when an action occurs. Actual screen-reader announcement behavior must be checked separately.

[ASSESSMENT:C07]

### L03-S02 — Event delegation and accessible updates
If the render function creates a new button for each task, adding a listener to every new button can work. However, repeating a registration on a persistent element every time we render can cause duplicate callbacks. **Event delegation** means placing a listener on a stable ancestor and using a bubbling event to identify the relevant descendant. The stable list remains in the DOM while its children change.

```js
list.addEventListener('click', event => {
  const button = event.target.closest('button[data-delete]');
  if (!button || !list.contains(button)) return;
  const id = Number(button.dataset.delete);
  removeTask(id);
});
```

`closest` searches an element and its ancestors for a match. Here native button clicks target elements; in more general event handlers guard that target is an Element before calling closest. `data-delete` is a custom data attribute storing the record ID as a string; `dataset.delete` reads that string. We convert it to a number and look up the record. We use the list as our boundary, so a matching ancestor outside it cannot trigger this action. Register this listener once, outside render. A named function and `removeEventListener` with the same type, function identity and capture setting can remove a listener. An AbortController can also group cleanup through a signal.

![One listener on the stable list handles clicks from current child buttons.](diagrams/delegate.png)

Replacing an entire list can destroy the focused control. **Focus** identifies the element receiving keyboard interaction. Restore focus to the corresponding control when it still exists; if it was removed, choose a sensible next target such as the list heading or filter. Do not move focus for unrelated updates. Use a real checkbox with a visible label, native buttons with meaningful names, and a persistent `role="status"` element for brief results. `role="status"` has polite live-region semantics, but a browser role check alone does not prove an announcement on every assistive technology. Do not rely only on color to communicate completion.

[ASSESSMENT:C08]

## Lesson 04 — Build a complete small interface
### L04-S01 — Form handling, filtering and debugging
A **bug** is a defect causing behavior that differs from the requirement. A **debugger** is a tool for pausing and inspecting execution. Browser Developer Tools let us inspect the live Elements tree, console messages, event listeners and JavaScript execution. Begin with a specific expected outcome: "Click Delete for task 2; task 2 disappears and total decreases by one." Reproduce the defect with small fictional data. Inspect the relevant handler, record ID, state and final DOM. Fix the cause, then repeat the same check.

![Trace a defect from event to state and view; compare expected and observed behavior.](diagrams/debug.png)

Three common failures in our dashboard are stale state (only the visible text changes), repeated listeners (one action runs more than once), and accidental markup parsing (entered titles are interpreted as elements rather than text). In the duplicate listener case, two separate anonymous functions are different function objects even when their source looks identical. Register once outside the render function. Calling `addEventListener` repeatedly with the same function identity, type and capture setting normally does not duplicate that listener; the broken example uses distinct callbacks. In the markup example the trusted fixture is only a harmless bold tag, not executable markup.

[INTERACTION:I04]

Select each broken case. Run the fixed scenario and compare observations: state versus view, number of listener calls, or literal title versus parsed child element. Predict a repair, enable it and repeat. This is a limited controlled experiment, not an arbitrary code runner. In your own lab use a breakpoint at the first line of the event handler, inspect `event.target`, step through the state update and confirm the count from the current array. If a button seems unresponsive, check for console errors, a null selector, disabled controls or a listener attached to a removed element.

### L04-S02 — Connect the dashboard engine to HTML
Reuse Week 10's task records and pure functions, which calculate summaries and filter data without touching the page. Keep data, logic and presentation separate. Store a monotonically increasing next ID; do not reuse an ID just because a record was deleted. Validate trimmed titles (1–80 characters in this exercise), integer minutes from 0 to 1440, and supported filter values. Empty input and whitespace-only titles must not be accepted. Do not collect names, real contact details or other personal information. Use the browser's form constraints as a first check, then validate in your logic too.

```js
function renderSummary(tasks) {
  const summary = summarize(tasks);
  document.querySelector('#total').textContent = String(summary.total);
  document.querySelector('#remaining').textContent = String(summary.remaining);
}
```

This function updates two text regions from one summary. The list renderer should use `createElement`, `textContent`, and `replaceChildren`. Render only the affected region; keep the search input and form mounted while filtering. The guided reference restores focus by task ID and control kind when a row survives a re-render. Keep the live status separate from the list so it does not disappear during rendering.

### Guided laboratory — Accessible task list
Open the `lab/` folder. Use a local static server serving only the lab folder (for example `python -m http.server 8000` from that folder). Open the local page in your browser. The starter intentionally lacks the application logic. Complete it using the Week 10 engine and the stated contracts. Add, complete, filter and delete fictional tasks. Include total, completed and remaining counts, search, a filter and meaningful empty states. A successful add clears the form and focuses the title field. Completing or deleting a visible task restores a sensible focus position. Keep titles literal, register listeners once, and prevent actual form submission. The status region reports the result. Test empty, whitespace-only and long titles, zero minutes, no matches, all complete, repeated actions and stable IDs. Save before and after screenshots, test outcomes and your own explanation.

[ASSESSMENT:L01]

### Break and repair
Open the three supplied fixed classroom examples in `lab/repair/` using your local server. Reproduce stale state, duplicate listeners and accidental markup interpretation using the harmless title `Read <b>lesson</b>`. Repair each without changing the requirement; record what happened before and after. Avoid arbitrary HTML insertion with learner input. Compare both data and the DOM, then confirm a second action remains correct. The teacher reference contains one valid repair, not the only valid implementation.

[ASSESSMENT:R01]

### Independent mastery — Reading club
Build a separate reading-club interface using records with id, title, pages and finished. Reuse the pattern but do not copy the task dashboard's appearance. Implement a form to add a book, a labeled checkbox to mark it finished, a filter and delete buttons. Add an original interaction: a page-count threshold filter that combines with the finished filter. Derive counts from the whole collection; display an empty message for no matches. Provide keyboard evidence, literal text rendering and automated DOM tests of at least five cases (empty, add, complete, filter, delete). Explain how the new interaction reaches state and render, and how focus is preserved. No personal data or network calls.

[ASSESSMENT:D01]

### Project milestone — Connect the dashboard logic to a page
Keep the Week 10 data and calculation modules. Add HTML, CSS and a presentation module that renders their results. Integrate task addition, completion, search, filtering and deletion; preserve the visual design skills from Volume II. Record meaningful local commits. Demonstrate at least four action sequences and the zero-record state. Save your previous milestone. This is formative and does not add a separate weighted project. Week 12 will introduce asynchronous operations and browser storage. Refreshing this week's page intentionally resets data; do not promise persistence yet.

[ASSESSMENT:M01]

## Practice and weekly mastery
Predict, observe and explain before progressing. The proposed quiz threshold is 8/10 plus practical mastery evidence. Grading weights remain inactive pending approval. Review feedback, make corrections and explain your reasoning using fictional data.

### Practice — Predict and explain

[ASSESSMENT:P01]
[ASSESSMENT:P02]
[ASSESSMENT:P03]
[ASSESSMENT:P04]
[ASSESSMENT:P05]
[ASSESSMENT:P06]
[ASSESSMENT:P07]
[ASSESSMENT:P08]

### Weekly quiz — Demonstrate mastery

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
