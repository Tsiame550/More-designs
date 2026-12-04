# Week 10 — Functions, Arrays, Objects and Modules
MORE Education · Volume III · JavaScript and Browser Programming

**Prerequisites:** Week 09: expressions, conditions and loops. **Suggested effort:** 8–12 hours. Keep your completed workshop website and Week 09 dashboard. Make a new folder for this week's dashboard logic. This chapter uses fictional tasks only. The interactive page arrives in Week 11; our job now is to make the calculations reliable and reusable.

## Lesson 01 — Reuse behavior
### L01-S01 — From repeated instructions to functions
Imagine that the dashboard must calculate remaining tasks for three different study groups. Last week you might have written a subtraction for each group. If the calculation becomes more complicated, maintaining three copies of the same instructions becomes difficult. What if we could name the calculation, give it different inputs and reuse it?

A **function** is a reusable piece of code that can be called to perform a task. A **parameter** is a name declared by a function to receive an input. An **argument** is a value supplied when the function is called. A **return value** is the result a function sends back to its caller. Consider this example:

```js
function remaining(total, completed) {
  return total - completed;
}

const result = remaining(8, 3);
console.log(result);
```

The function declaration creates a binding named `remaining`. The names `total` and `completed` are parameters, not fixed numbers. The expression `remaining(8, 3)` is a call: 8 is the first argument, 3 is the second. JavaScript creates a new execution context for the call, binds the parameters, executes the subtraction and returns 5. The call expression produces 5, so `result` becomes 5. The console displays 5 afterwards.

![Inputs, function body and returned result.](diagrams/function.png)

A **call stack** is a record of active function calls, with the most recently entered call at the top. When a function calls another function, the caller waits for the result. When the called function returns, its active call ends and the caller continues. Our model displays the active names and local values, not actual memory addresses.

```js
function double(value) {
  return value * 2;
}
function remaining(total, completed) {
  return total - completed;
}
console.log(double(remaining(8, 3)));
```

Expected output: `10`. First JavaScript evaluates the inner argument `remaining(8, 3)`; it returns 5. Then `double(5)` returns 10. Finally the console receives 10. The inner call finishes before the outer call begins in this particular expression.

[INTERACTION:I01]

Predict the result, step through the trace, and change the two counts. Try zero completed tasks and all tasks completed. Observe when the inner call is active and when the caller receives a value. The experiment traces a fixed trusted program; it is not a general JavaScript debugger.

[ASSESSMENT:C01]
[ASSESSMENT:C02]

### L01-S02 — Return, scope and arrow functions
Displaying information is different from returning it. `console.log` displays a message; it does not return that message to your caller. A function that reaches its end without returning a value produces `undefined`.

```js
function showTotal(a, b) {
  console.log(a + b);
}
const answer = showTotal(2, 3);
console.log(answer);
```

Expected output:

```text
5
undefined
```

The first line is printed inside the function. The second line proves that `answer` did not receive 5. Change the function to `return a + b;` and print the result outside. Now the function can be reused inside another expression without printing anything unexpectedly.

**Scope** describes where a binding can be accessed in the program. A parameter and a variable declared inside a function are normally local to that call. A block is a group of statements enclosed in braces. Bindings declared with `let` or `const` belong to their enclosing block. A function may read bindings in its enclosing scope, but callers cannot directly read its local variables.

```js
const limit = 10;
function remaining(total, completed) {
  const difference = total - completed;
  return difference;
}
console.log(remaining(limit, 4)); // 6
// console.log(difference); // ReferenceError if executed
```

![Outer scope and separate function-local bindings.](diagrams/scope.png)

An **arrow function** is another syntax for writing a function. In this course we use it for short calculations. `const double = n => n * 2;` means that the expression after the arrow is returned automatically. With a block body you must write `return` explicitly.

```js
const double = n => n * 2;
const triple = n => {
  return n * 3;
};
console.log(double(4), triple(4)); // 8 12
```

Arrow functions differ from ordinary functions in how they handle `this` and other details; they are not universally interchangeable. We do not need those details for our standalone calculations. A useful function has a clear responsibility. Prefer a calculation that returns a value over one that both changes unrelated data and prints messages. **Pure function** means a function whose result depends only on its inputs and which has no observable side effects, such as modifying outside data. This makes testing easier.

[ASSESSMENT:C03]
[ASSESSMENT:C04]

## Lesson 02 — Work with collections
### L02-S01 — Store several values together
The dashboard now needs to remember a list of task durations. We could create `minutes1`, `minutes2`, and so on, but the number of tasks can change. An **array** is an ordered collection of values. An **index** is the numeric position of an element, beginning at zero. The `length` property reports the array length; for our dense arrays, that is the number of elements.

```js
const minutes = [15, 30, 45];
console.log(minutes[0]); // 15
console.log(minutes[2]); // 45
console.log(minutes.length); // 3
console.log(minutes[3]); // undefined
```

![Indexes 0, 1 and 2 and the length of the array.](diagrams/array.png)

The last index in a nonempty dense array is `length - 1`. A loop with `i < minutes.length` visits each valid index in this example. An array can be empty, so the loop may execute zero times. `for...of` visits values directly, which is useful when the position is not needed.

```js
let total = 0;
for (const duration of minutes) {
  total += duration;
}
console.log(total); // 90
```

A **method** is a function accessed through a property, such as `minutes.push`. **Mutation** means changing an existing value's contents. `push` adds an element to the existing array; `pop` removes its last element and returns it (or undefined if empty). `const` prevents reassignment of the binding, not changes to the array.

```js
const values = [15, 30];
values.push(45);
const last = values.pop();
console.log(last); // 45
console.log(values); // [15, 30]
```

Use a separate array when the original data must remain unchanged. The spread syntax `...` inside an array literal copies its iterable elements into a new array: `const extended = [...values, 45];`. This is a shallow copy: nested objects are still shared, as we will see in Lesson 03.

[ASSESSMENT:C05]

### L02-S02 — Transform, select and summarize
A dashboard often needs to transform a list of values, select certain records and calculate totals. A **callback** is a function supplied to another operation so that operation can call it. The array methods below call our callbacks. First predict their results.

```js
const minutes = [15, 30, 45];
const doubled = minutes.map(n => n * 2);
const long = minutes.filter(n => n >= 30);
const first = minutes.find(n => n >= 30);
const total = minutes.reduce((sum, n) => sum + n, 0);
console.log(doubled); // [30, 60, 90]
console.log(long); // [30, 45]
console.log(first); // 30
console.log(total); // 90
```

`map` creates a new array containing one transformed result for each visited element. `filter` creates a new array containing the original elements that pass a test. `find` returns the first matching element, or undefined if none matches. `reduce` combines the elements into one accumulated result. The initial accumulator here is zero. On each call, `sum` is the previous accumulator and `n` is the current element. The callback's returned value becomes the next accumulator. Providing an initial value also allows the empty array to return zero in this sum example.

![Four transformations of the same task durations.](diagrams/transform.png)

[INTERACTION:I02]

Change the input list to empty and predict every result. Try a threshold larger than all the values. For reduce, follow the accumulator after every addition. The experiment uses native array methods and fixed callbacks. It does not run arbitrary entered code.

`map` and `filter` themselves create new arrays, but a callback can still mutate shared objects. `sort` changes its original array, and its default ordering compares string representations. For numeric ascending order, supply a comparison function: `(a, b) => a - b`. A negative result means a comes before b, positive means after, zero means equal for sorting. Copy first when the source order matters.

```js
const durations = [45, 5, 15];
const sorted = [...durations].sort((a, b) => a - b);
console.log(sorted); // [5, 15, 45]
console.log(durations); // [45, 5, 15]
```

[ASSESSMENT:C06]

## Lesson 03 — Model real information
### L03-S01 — Give related values names
A task contains more than its duration. We also need a title, identifier and completion state. An **object** is a collection of properties. A **property** is a named association with a value. Object literals use braces and key/value pairs separated by commas.

```js
const task = {
  id: 1,
  title: "Read lesson",
  minutes: 15,
  done: false,
  details: { subject: "JavaScript" }
};
console.log(task.title); // Read lesson
console.log(task["minutes"]); // 15
console.log(task.details.subject); // JavaScript
```

Dot notation uses a literal property name. Bracket notation can use an expression, for example `task[key]`. The nested object `details` stores related information. Missing ordinary properties usually produce undefined; accessing a property on undefined or null throws an error. Optional chaining `?.` stops that access and returns undefined when the preceding value is null or undefined. Nullish coalescing `??` supplies a fallback only for null or undefined, not for zero or false.

```js
const subject = task.details?.subject ?? "General";
const { title, minutes, done } = task;
console.log(subject, title, minutes, done);
```

**Destructuring** extracts values from an object or array into bindings. Here the names match the property names. A default in destructuring applies if a property is undefined, not if it is null. An array of objects represents a collection of structured records, such as tasks. Now we can use `tasks.filter(task => !task.done)` to select unfinished tasks and `tasks.map(task => task.title)` to obtain titles.

[ASSESSMENT:C07]

### L03-S02 — Understand references and shallow copies
Objects are compared by identity, not by a deep comparison of their contents. Assigning an object value to another binding does not create a second independent object. Both bindings refer to the same object. This shared access is often called aliasing. Our drawings use arrows to represent relationships, not physical memory addresses.

```js
const original = { title: "Read", done: false,
  details: { minutes: 15 } };
const alias = original;
alias.done = true;
console.log(original.done); // true
console.log(original === alias); // true
```

A **shallow copy** creates a new outer object while retaining the values of its properties. When a property refers to another object, both outer objects can still refer to that same nested object.

```js
const copy = { ...original };
copy.done = false;
copy.details.minutes = 30;
console.log(original.done); // true
console.log(original.details.minutes); // 30
```

![Alias and shallow copy relationships with a shared nested object.](diagrams/reference.png)

[INTERACTION:I03]

Select alias, shallow copy and nested copy in turn. Change the completion state and the nested minutes. Compare object identities and original values. Why can changing a nested value in a shallow copy still change the original? To update a known nested property independently, explicitly copy that level as well:

```js
const updated = {
  ...original,
  details: { ...original.details, minutes: 60 }
};
```

This is not a universal deep-copy technique; it copies only the levels shown. In our dashboard, use a new array and new changed task objects when updating a list. Do not change the old records during a filter or summary calculation. Objects containing the same properties can still be different identities: `({ done: true }) === ({ done: true })` is false.

[ASSESSMENT:C08]

## Lesson 04 — Organize code
### L04-S01 — Separate data from logic
A dashboard with one giant script becomes difficult to understand. A **module** is a file with its own module scope that can make selected bindings available to other modules. An **export** makes a binding available; an **import** brings access to an exported binding into another module. A **dependency** is a module another module needs.

Create these three files in one folder. The `.mjs` extension identifies JavaScript ES modules in Node.js; browser module scripts also accept it when served with an appropriate JavaScript media type.

```js
// data.mjs
export const tasks = [
  { id: 1, title: "Read", minutes: 15, done: true },
  { id: 2, title: "Practice", minutes: 30, done: false }
];
```

```js
// logic.mjs
export function summarize(tasks) {
  const completed = tasks.filter(t => t.done).length;
  return { total: tasks.length, completed,
    remaining: tasks.length - completed };
}
```

```js
// main.mjs
import { tasks } from "./data.mjs";
import { summarize } from "./logic.mjs";
console.log(summarize(tasks));
```

Run `node main.mjs` from the project folder. The result contains total 2, completed 1 and remaining 1. In a browser, use `<script type="module" src="./main.mjs"></script>` on a locally served classroom page; opening files directly may fail because module loading is subject to browser security rules. For this week's exercises, Node.js is sufficient. Relative imports use the importing file's location, not the terminal's current directory. Named imports must match named exports (unless explicitly renamed with `as`). Modules execute their top-level code once per module identity within an ordinary module graph. Imported bindings cannot be reassigned by the importer. Our logic functions take data as arguments instead of importing the fixture directly, which lets tests supply different arrays.

![The entry module imports data and logic; tests depend only on logic.](diagrams/modules.png)

[INTERACTION:I04]

Explore the actual imports using the supplied module graph. Select the valid graph, an incorrect named export and a missing file. The lab uses real fixed module fixtures and reports success or failure. It does not accept arbitrary import URLs. In your project, fix the spelling or path before running again.

### L04-S02 — Test small responsibilities before combining them
A **test** is a repeatable check comparing what code actually does with an expected result. An **edge case** is an unusual or boundary input that can reveal mistakes. Empty lists, no matches, all tasks complete, repeated durations and a duration of zero are meaningful cases for the dashboard.

```js
import assert from "node:assert/strict";
import { summarize } from "./logic.mjs";
assert.deepEqual(summarize([]), {
  total: 0, completed: 0, remaining: 0
});
console.log("Test passed");
```

`assert.deepEqual` compares the structures and values in this Node.js example and throws if they differ. The message is printed only if the assertion passes. The browser does not provide `node:assert/strict`; execute this test with Node.js. A passing test shows that the checked input worked; it does not prove every possible input is correct. In the supplied project, tasks are fictional well-formed records: unique positive integer ids, nonempty titles, nonnegative finite integer minutes and Boolean completion flags. Reject malformed records at the data boundary. Keep calculation functions independent of the console and DOM.

![A test compares actual and expected results without altering input data.](diagrams/test.png)

### Guided laboratory — Dashboard data engine
Open the supplied lab folder. Complete `logic.mjs` using the stated contracts: `filterTasks(tasks, mode)` accepts all/open/done and returns a new array; `sortTasks(tasks)` returns a new array in ascending minutes, preserving input order for equal minutes; `summarize(tasks)` returns total, completed, remaining and totalMinutes. Reject unsupported modes and malformed records. `findTask(tasks, id)` returns the matching record or undefined. Test empty data, all complete, a missing id, ties and zero minutes. Compare the original array and objects before and after each calculation. Do not copy the instructor solution; explain your own decisions.

[ASSESSMENT:L01]

### Break and repair
In `lab/repair/` three programs are deliberately incorrect. One forgets the return inside a callback; one sorts the original list; one imports a name that is not exported. Run the trusted local files individually with Node.js. Record the observed output or error, explain the cause, then correct each defect. Demonstrate that the fixed program returns the expected output and preserves the original input. Do not change the requirements to make a test pass.

[ASSESSMENT:R01]

### Independent mastery — Reading club
Build a separate module that accepts records of books with id, title, pages and finished (Boolean). Implement `unfinished(books)`, `totalPages(books)` and `findBook(books, id)` without copying a ready-made answer. Use the same well-formed data contract, with nonnegative integer pages. Check empty data, zero pages, all finished and missing id. Explain why modifying a record returned by find may modify the original collection, and show how to create an independent updated record. Submit source, tests and explanation.

[ASSESSMENT:D01]

### Project milestone — Reusable task dashboard modules
Extend the Week 09 console dashboard using the supplied module structure, not a new visual interface. Keep fixture data in data.mjs, logic in logic.mjs and console presentation in main.mjs. Use the filtering, sorting, finding and summary functions; add at least one original fictional task and demonstrate four distinct cases. Save your previous milestone and commit the new changes locally. In Week 11 we will connect these functions to HTML. This milestone is formative and is not an extra weighted project.

[ASSESSMENT:M01]

## Practice and weekly mastery
Complete the following practice exercises before the quiz. Explain your predictions before running examples. If a result surprises you, trace the values rather than memorizing it. The proposed mastery threshold is 8/10 on the quiz plus practical evidence; the platform must not activate unapproved final grading weights. Review feedback and attempt corrections. All submitted work should use fictional data.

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
