# Week 12 — Asynchronous JavaScript, Fetch, APIs and Browser Storage

MORE Education | Volume III: JavaScript and Browser Programming

**Prerequisites:** Week 11 (DOM and events), Week 01 (HTTP). Revisit functions, return values and JSON-like object syntax from Week 10. **Goal:** Build an accessible dashboard that can wait for data, recover from failure and remember a small non-sensitive preference. All data in this chapter is fictional. No external accounts, personal data, live services or API keys are required.

## Lesson 01 — Work that finishes later

### L01-S01 — Waiting is not the same as blocking

#### Why do we need this?
Imagine asking the workshop receptionist to check whether a repair is ready. They send a message to the mechanic. While they wait for a reply, they can help another visitor. If the receptionist refuses to do anything else until the reply arrives, every visitor has to wait. A website faces a similar problem: a response may take milliseconds or seconds, and the interface should remain useful.

**Synchronous work** runs in the current sequence, one operation after another. **Asynchronous work** allows a result to become available later, after the current work has moved on. A **blocking** operation occupies the current JavaScript execution thread so other JavaScript callbacks on that thread cannot run. Asynchronous does not mean that all JavaScript executes in parallel. Browsers can manage timers, networking and other work outside the currently executing JavaScript callback.

```js
console.log('A: start');
setTimeout(() => console.log('C: later'), 0);
console.log('B: end');
```

The output is A, B, C. `setTimeout` asks the browser to schedule a callback after at least the specified delay, subject to scheduling rules. Zero does not mean the callback interrupts the currently running code. A **callback** is a function supplied for another operation to call. A **task** is a unit of scheduled work, such as a timer callback. A **microtask** is a smaller queued unit, used by promise reactions. The **event loop** is the browser mechanism that coordinates scheduled work, microtask checkpoints and opportunities to render. Our simplified model: finish current synchronous work, process queued microtasks, then later tasks when eligible. Real browsers also consider rendering, different task sources and throttling; do not treat the diagram as a complete scheduler.

![Current synchronous work completes before queued promise reactions and later timer callbacks.](diagrams/timeline.png)

```js
console.log('A');
setTimeout(() => console.log('D'), 0);
Promise.resolve().then(() => console.log('C'));
console.log('B');
```

A **promise** is an object representing an operation's eventual fulfillment or rejection. `Promise.resolve()` creates a promise fulfilled with `undefined` here. `then` registers a reaction, which runs as a microtask. In this specific example, A, B, C, D is the expected order. The timer callback is not a microtask. Do not assume an arbitrary network response will finish before another request simply because it started first.

[INTERACTION:I01]

Predict the order before pressing Run. Compare the synchronous labels, promise reaction and timer label. Change the delay, run again, and explain why the synchronous labels remain first. Observe that the probe button can respond while the delayed operation is pending. This experiment records real callbacks; it is not a general-purpose event-loop debugger.

[ASSESSMENT:C01]
[ASSESSMENT:C02]

### L01-S02 — Promises and async/await

A promise starts **pending** if its outcome is not yet available. It becomes **fulfilled** when it successfully settles with a value, or **rejected** when it settles with a reason. Fulfilled and rejected promises are settled and cannot change their settled outcome. A promise is not the result itself. A promise may be resolved to another still-pending promise; for now focus on its eventual settlement.

![A pending promise settles once, with a value or a rejection reason.](diagrams/promise.png)

```js
function waitForReport() {
  return new Promise(resolve => {
    setTimeout(() => resolve('Ready'), 300);
  });
}

async function showReport() {
  const report = await waitForReport();
  console.log(report);
}

showReport();
console.log('Continue other work');
```

An `async` function always returns a promise. `await` obtains the fulfillment value of a promise (or throws its rejection reason) and suspends that async function's continuation. It does not freeze the whole page. In this example, the call starts the timer, then the outer code displays Continue other work before the awaited report arrives. A synchronous CPU-heavy loop inside an async function still blocks the current thread; adding `async` is not a performance cure.

A **rejection** must be handled by the caller or by `try`/`catch`. Use `finally` for cleanup that should occur whether the operation succeeds or fails. Be careful if several requests share one loading indicator: an old request finishing must not hide a newer request's loading state.

```js
async function run() {
  try {
    const report = await waitForReport();
    console.log(report);
  } catch (error) {
    console.log('Could not get the report');
  } finally {
    console.log('This operation has finished');
  }
}
run();
```

If you use `const report = waitForReport()` without `await`, report refers to the promise, not the string Ready. A rejected promise without a handler can produce an unhandled rejection. Use explicit error handling at the boundary where you can display meaningful feedback. Practice by explaining why `await` is allowed inside this async function and what the caller receives. Top-level await is also available in JavaScript modules, but is not needed here.

[ASSESSMENT:C03]

## Lesson 02 — Ask for data

### L02-S01 — Request, response and JSON

A **request** is a message asking a service to perform an operation. A **response** is the message returned. An **API** (Application Programming Interface) defines how software communicates with another piece of software; a web API usually specifies URLs, methods, fields and expected responses. Reuse Week 01's HTTP idea: the browser asks for a resource, and a server responds. In our classroom we use a **fixture**, a fixed, known example of data or behavior used for practice and testing.

**JSON** (JavaScript Object Notation) is a text format for representing information. Unlike a JavaScript object literal, JSON uses double quotes for property names and strings, and does not contain functions or comments. `JSON.parse` converts valid JSON text into JavaScript values. `JSON.stringify` converts supported JavaScript values into JSON text. A response body can contain JSON even when its HTTP status represents an error.

![A request travels to a fixture endpoint; status and body arrive, then JSON is parsed and checked.](diagrams/request.png)

```json
[{"id":1,"title":"Read lesson","minutes":15,"done":true}]
```

```js
async function getTasks() {
  const response = await fetch('./tasks.json');
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const tasks = await response.json();
  return tasks;
}
```

`fetch` starts a request and returns a promise for a `Response`. A `Response` holds the status, headers and body. `response.ok` is true for HTTP status codes 200 through 299. `response.json()` reads and parses the body asynchronously, returning another promise. Both steps need attention. Even a 200 response can contain invalid JSON, or valid JSON with the wrong structure. Verify the expected array and fields before rendering them. A body is generally consumed once; reading `json()` twice on the same response normally fails unless you clone it first.

In this example `./tasks.json` is resolved relative to the document's base URL, not the module file. Run the supplied classroom website from its approved static preview server; do not depend on double-clicking files to use module imports and fetch. The offline experiment uses a deterministic adapter returning actual Response objects instead of a real server. The reference project also contains a real same-origin static fetch path.

[ASSESSMENT:C04]

### L02-S02 — Understand failure instead of hiding it

A network failure, HTTP error, JSON parse error and invalid data shape are different. With ordinary fetch, HTTP 404 (Not Found) and 500 (server error) usually fulfill the fetch promise with a Response; the status itself does not reject it. A network failure may reject before there is any usable Response. `response.json()` rejects when parsing fails. A valid JSON object may still be the wrong type for our task list.

An **origin** consists of a scheme (such as https), host and port. Two URLs may have different paths but the same origin. Browsers generally restrict cross-origin reads. **CORS** (Cross-Origin Resource Sharing) allows a server to explicitly permit certain cross-origin reads using response headers. It is not a way to bypass an authorization rule. Do not switch to `no-cors` as a fix: an opaque response generally prevents JavaScript from reading its status or body. Use the approved same-origin fixtures; never add real credentials to classroom requests. A rejected fetch alone cannot always tell us whether DNS, connectivity or CORS was the reason.

[INTERACTION:I02]

Choose Success, Empty, HTTP 404, HTTP 500, Network failure, Invalid JSON and Invalid shape. Predict whether the first promise fulfills, whether status is OK and whether data is usable. Compare actual status and error category. The fixture returns a native Response for HTTP cases; network failure is simulated by a rejection, not by disconnecting your device. It makes no external request. An empty array is a successful result, not an error.

[ASSESSMENT:C05]

## Lesson 03 — Handle real application states

### L03-S01 — Design the interface around state

An **application state** is the information describing what the application currently knows and what it is doing. An asynchronous interface needs more than a list of tasks. It needs to distinguish idle (not requested yet), loading (request active), success (records available), empty (successful response with zero records), and error (request or processing failed). The user should know what is happening without having to open developer tools.

![Idle moves to loading, then to success, empty or error; retry returns to loading.](diagrams/states.png)

Design the following behavior: show Loading immediately before starting the operation; set `aria-busy` on the results region while waiting; announce concise changes through a status region; display records or a clear empty message; show a useful error and a Retry control on failure. Keep interactive controls keyboard accessible. Avoid relying on a spinner or color alone. Do not remove a focused control without a predictable focus destination. Keep the previous usable records or clear them consistently; the reference clears them when a new load starts and labels that decision.

```js
async function loadTasks() {
  render({ phase: 'loading' });
  try {
    const tasks = await getTasks();
    render({ phase: tasks.length ? 'success' : 'empty', tasks });
  } catch (error) {
    render({ phase: 'error', message: 'Unable to load tasks. Retry.' });
  }
}
```

`render` here is our application function, not a built-in browser function. The example assumes one request at a time; the next screen handles overlapping requests. Give users a retry action, not a message that silently promises automatic recovery. When testing, check both state and actual rendered content. Do not show raw internal error messages as the only user feedback.

[INTERACTION:I03]

Select a failure, start the request, observe loading, then retry with success. Test empty and invalid data. Next choose the race demonstration and compare guarded and unguarded behavior. The lab uses fixed delays and actual promise completion; it is not contacting a live service.

[ASSESSMENT:C06]

### L03-S02 — Cancellation and stale responses

A **stale response** belongs to an older operation whose result is no longer wanted. Suppose the user starts request A, then starts B. B finishes first. A finishes afterward. If the application simply renders every completion, the interface can show A even though B was the most recent choice. The problem is not that JavaScript statements ran simultaneously; the completions happened in an unexpected order.

![Request A starts first but completes after B. A must not replace B's current result.](diagrams/race.png)

An **AbortController** creates an `AbortSignal` that can request cancellation of supported asynchronous operations, including fetch. Cancellation does not guarantee a remote server stopped work, and some adapters may ignore the signal. Use a sequence number as an additional guard. Every load gets its own number, and only the newest may change the current interface. Guard success, failure and cleanup.

```js
let sequence = 0;
let controller;
async function refresh() {
  const id = ++sequence;
  controller?.abort();
  controller = new AbortController();
  render({ phase: 'loading' });
  try {
    const tasks = await getTasks(controller.signal);
    if (id !== sequence) return;
    render({ phase: tasks.length ? 'success' : 'empty', tasks });
  } catch (error) {
    if (id !== sequence) return;
    render({ phase: 'error', message: 'Unable to load tasks. Retry.' });
  }
}
```

Here `getTasks` must pass the signal to `fetch` (or an adapter that honors it). The optional chaining `?.` calls abort only when a controller exists. The sequence guard remains important if a response already arrived or an adapter ignores cancellation. If a user cancels the current request without starting a new one, invalidate its number and show an intentional cancellation state, rather than leaving Loading forever. The supplied controller implements that policy with an idle phase and cancellation message. Test a late success and a late error; the old operation should not change current records or messages. Use controlled fixtures to avoid flaky tests based on unpredictable internet delays.

[ASSESSMENT:C07]

## Lesson 04 — Remember non-sensitive preferences

### L04-S01 — Browser storage and serialization

**Persistence** means information survives beyond the lifetime of a single running program. `localStorage` is a browser storage interface for string key/value pairs scoped to an origin, often retained across reloads. It is synchronous; storing large amounts or parsing large text can block JavaScript. It is not a database server, and a browser may deny access, clear storage, or reject writes due to storage limits. Private browsing and browser policies affect retention. Other scripts running on that origin may be able to read it. It is not a secure place for secrets, credentials, payment data, private notes or personal information.

![Preferences are validated, serialized to text, stored under a key, read and parsed on reload.](diagrams/storage.png)

```js
const KEY = 'more-w12-classroom-preferences';
const preferences = { version: 1, filter: 'open' };
localStorage.setItem(KEY, JSON.stringify(preferences));
const raw = localStorage.getItem(KEY);
const saved = raw === null ? null : JSON.parse(raw);
```

The key is a name used to locate a stored string. `getItem` returns null if absent. JSON parsing may fail if stored text is corrupt. A version field tells our application which shape it expects. Use defaults if the version or allowed filter is wrong. Do not call `localStorage.clear()` because it removes unrelated keys for the same origin. Remove only your own key. Do not access the main MORE platform's storage from experiments. An opaque sandbox origin may reject access altogether; the lab demonstrates that restriction and uses an explicitly labelled in-memory adapter to model reloads. The standalone reference uses a dedicated classroom origin for native storage.

[INTERACTION:I04]

Save the Open preference. Inspect the serialized text and simulate reloading the preferences. Inject a malformed JSON fixture, wrong version, wrong filter, or denied-storage fixture. Observe the recovery. Try the native storage probe inside the restricted frame: denial is expected. Compare removing just the classroom key with a general clear operation (the lab never performs a general clear).

[ASSESSMENT:C08]

### L04-S02 — Make storage failures safe

A safe storage reader must handle missing keys, malformed JSON, incompatible versions, invalid fields and denied access. A writer must also handle errors. Passing the storage object as an argument allows us to test it with an in-memory adapter, without using the actual origin's stored values. Accessing `window.localStorage` can itself throw, so acquire it inside a try block. The default filter is All.

```js
function readPreferences(storage) {
  const defaults = { version: 1, filter: 'all' };
  try {
    const raw = storage.getItem(KEY);
    if (raw === null) return defaults;
    const parsed = JSON.parse(raw);
    if (parsed?.version === 1 &&
        ['all', 'open', 'done'].includes(parsed.filter)) {
      return { version: 1, filter: parsed.filter };
    }
  } catch (error) {
    // Show an appropriate non-sensitive recovery notice in the UI.
  }
  return defaults;
}
```

The project persists only a filter preference, not task titles or server responses. It keeps working when saving is unavailable, and announces that the preference could not be saved. A preference change must still update the current interface. If the saved format is invalid, recover to defaults and offer a reset or later valid save; do not repeatedly crash on reload. The reference reports the recovery reason, and provides a Remove saved preference control. Students should explain why serializing an object does not encrypt it. If a browser stores a string, it remains readable by permitted code.

#### Build, test and explain
The data and logic modules from Week 10 remain useful. Week 11 added native DOM interaction. Now introduce an async data-loading layer and a storage module without mixing them into every DOM event. Create deterministic fixtures for success, empty, HTTP errors, invalid JSON, invalid structure and a network rejection. Run the newest-request guard and cancellation tests. Verify accessible loading text, retry behavior and preference recovery. Keep task titles fictional and render them literally with textContent. The starter files give you the Week 11 interface and incomplete Week 12 modules; implement the missing parts rather than replacing earlier project work. Reference solutions are instructor-only.

## Practice — Predict before executing
[ASSESSMENT:P01]
[ASSESSMENT:P02]
[ASSESSMENT:P03]
[ASSESSMENT:P04]
[ASSESSMENT:P05]
[ASSESSMENT:P06]
[ASSESSMENT:P07]
[ASSESSMENT:P08]

## Guided laboratory — A reliable asynchronous task dashboard

Start with the supplied `lab` directory or your own Week 11 project. Retain the add, complete, delete, filter and search behaviors. Load a local `tasks.json` using an approved static server. Add a fixture selector and Load, Retry and Cancel controls. Use real asynchronous operations and the controlled fixtures. Validate data before it reaches your state. During loading, show a text status and prevent edits that would be overwritten by a response; restore the controls when loading settles. On a successful new load, replace the current task records and derive a safe next ID. On error or cancellation, show a clear message and a route back to a usable view. In this example the old records are cleared when loading begins. Only the latest request may update the interface. Keep the filter preference separate from task data. Use the approved storage origin, or the in-memory adapter if browser storage is unavailable. No real network accounts, credentials or personal information.

Submit the seven fixture outcomes, a successful retry, the race sequence, cancellation and a preference recovery trace. Include screen captures, test results and a short explanation of the boundaries between request, state, rendering and storage. The private reference includes a real same-origin fetch path and fixture paths; do not publish private files.

[ASSESSMENT:L01]

## Break and repair

Three starter modules under `lab/repair` contain one defect each. Reproduce before editing: missing await returns the wrong kind of value, unchecked HTTP failure accepts an error body, and corrupted JSON throws. Repair each with an appropriate test. Demonstrate that a rejected or failed request does not become a success view. Explain why catching all errors without showing a user-visible recovery message is not enough.

[ASSESSMENT:R01]

## Independent mastery demonstration

Build a reading-club dashboard from a new fixture of fictional books or reading tasks. Provide success, empty and failure responses, loading feedback, Retry, overlapping request protection and one small versioned filter preference. Test corrupted saved JSON and denied storage. Explain why a 404 may fulfill fetch, why awaiting does not freeze the page and why a delayed obsolete response cannot overwrite the newest view. Use your own design and data; do not copy the instructor project.

[ASSESSMENT:D01]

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

## Major Project 03 — Accessible interactive dashboard

Complete the task dashboard that began in Week 09. Deliver a responsive, accessible web application with separate data/logic, asynchronous loading, storage and view modules. Maintain stable task IDs, literal text rendering, validation, filtering, searching, counts and keyboard interaction. Include a controlled offline fixture mode and a real same-origin static resource mode. Show loading, success, empty and error, test Retry and Cancel, and demonstrate stale response protection even for an adapter that ignores cancellation. Persist only one non-sensitive preference with versioned defaults and graceful failures. Include a test matrix, local revision history and a short explanation of design decisions. Do not deploy or collect real user data. Submit an original solution; equivalent correct architecture is welcome. This completes Volume III. The project is graded using a 100-point rubric; overall grade weighting remains proposed and inactive until approved.

[ASSESSMENT:M01]
