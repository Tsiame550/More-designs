# Week 13 — TypeScript and Modern Development Tools

MORE Education · Volume IV · Modern Front-End Engineering

**Prerequisites:** Weeks 09–12. You should be able to write functions, work with arrays and objects, import modules and handle asynchronous results. This week we prepare the data layer of the task dashboard for React. Keep your Week 12 application intact; work in a new folder.

**Learning destination:** Explain what TypeScript checks, model a task with a type, narrow a union, write a generic function, check unknown JSON at runtime, and run a repeatable type-check and build. Do not move forward until you can explain why passing a compiler check is different from accepting a network response.

## Lesson 01 — Catch mistakes earlier

### L01-S01 — What does TypeScript solve?

#### A mistake we can find before running a program

In Week 10 we wrote functions that accept information and return new information. Imagine a function that calculates remaining study time. It expects two numbers, but someone passes text. JavaScript is a language with runtime types: a value has a type while the program is running. It may convert a value during an operation. The program can produce an unexpected result rather than report a mistake immediately.

```js
function addMinutes(a, b) {
  return a + b;
}
console.log(addMinutes(15, "30")); // "1530"
```

We expected 45. The result is text because `+` joins a string to the other operand in this example. We could write checks everywhere. But we would also like a tool that detects incompatible uses while we are developing.

**TypeScript** is a language that extends JavaScript with syntax for describing types and a static type checker. Static checking means examining the program before it runs. A **type annotation** is an explicit description of a value's expected type. A **compiler** is a program that translates source code and, in TypeScript's case, can report type errors. TypeScript can produce JavaScript; the browser normally runs that JavaScript, not the type annotations.

```ts
function addMinutes(a: number, b: number): number {
  return a + b;
}
console.log(addMinutes(15, 30));
```

The two parameter annotations say what inputs the function accepts. The annotation after the parentheses describes the return value. Passing `"30"` now produces a compiler diagnostic in a checked TypeScript program. A diagnostic is a message explaining a problem or warning in source code. It helps us find the line and the kind of mismatch.

![TypeScript source passes through a checker before JavaScript runs](diagrams/compiler.png)

TypeScript does not automatically change the string into a number. We must decide whether text is valid and convert it deliberately. Changing an annotation does not change the underlying value. For this week's project use `strict: true`, and `noEmitOnError: true` for the build. The second setting prevents a new JavaScript output from being emitted when errors are reported; it does not delete old output.

[ASSESSMENT:C01]

#### Predict, then explain

If a function accepts `number` and someone passes `true`, would it make sense to edit the function's parameter type simply to silence an error? First ask whether the function is supposed to accept a Boolean. The type should describe the intended contract, not hide the problem.

[ASSESSMENT:C02]

### L01-S02 — Inference, explicit types and compiler repairs

A **binding** connects a name to a value. TypeScript often infers a binding's type from its initial value. **Inference** means discovering a type from the code without an explicit annotation.

```ts
let minutes = 15;           // inferred number
let title: string = "Read"; // explicit string
const finished = false;     // inferred literal false
minutes = 30;
// minutes = "30";          // incompatible assignment
```

The inferred type of `minutes` is number. The variable can change, but assigning a string is incompatible. The constant `finished` is inferred as the literal type `false` here; not every `const` inference is a broad primitive type. For example, object properties may still be mutable. A type annotation is useful at module boundaries and when inference alone cannot express what we intend. Do not annotate everything merely to make a file look more professional.

A **compile-time error** is detected by checking source code; a **runtime error** occurs while code executes. A compiler may catch a missing argument, but a JSON file can still be missing when the app runs. A program that passes type checking can also contain a logic error, such as adding instead of subtracting.

```ts
function remaining(total: number, done: number): number {
  return total - done;
}
const result = remaining(8, 3);
```

Before repairing a diagnostic, read the expected type and the actual type. Locate where the value originated. Change the data or contract for a reason. Avoid `any` (a type that largely opts out of checking) and `as` assertions used merely to silence errors. An assertion tells the checker to treat a value as a type; it does not test or convert that value at runtime.

[INTERACTION:I02]

In the compiler repair laboratory, predict whether the broken and repaired source should pass. Reveal the recorded output generated by the installed TypeScript compiler. The offline lab selects from fixed source cases; it is not a free-form live compiler. You can run the exact same files with the approved local compiler. If the installed compiler differs, compare diagnostics by code and meaning, not wording.

[ASSESSMENT:C03]

## Lesson 02 — Describe data accurately

### L02-S01 — Objects, interfaces and optional properties

A task contains more than one value. An **object type** describes the properties an object is expected to have. An **interface** is one way to name an object-shaped contract.

```ts
interface Task {
  id: number;
  title: string;
  minutes: number;
  done: boolean;
  note?: string;
}
const task: Task = {
  id: 1, title: "Read", minutes: 15, done: false
};
```

The question mark on `note` means the property may be absent. Reading it can return `undefined`. You cannot safely call a string method on it until you know it is a string. An object with all required compatible properties can satisfy the interface even if it was not created using a special constructor. This is called structural typing: compatibility depends on structure. The interface is erased when TypeScript emits JavaScript. It does not create an object, a runtime test or a database table.

```ts
function noteLabel(task: Task): string {
  if (task.note === undefined) return "No note";
  return task.note.toUpperCase();
}
```

![Task fields and their type contract](diagrams/interface.png)

`Task[]` means an array whose elements are expected to satisfy Task. A **collection** is a group of values; arrays are ordered collections. A `readonly Task[]` parameter prevents ordinary writes to that array through that reference at compile time. It does not deeply freeze the objects or protect runtime data. Use a copy when sorting to avoid changing a caller's array.

```ts
function byDuration(tasks: readonly Task[]): Task[] {
  return [...tasks].sort((a, b) => a.minutes - b.minutes);
}
```

[ASSESSMENT:C04]

### L02-S02 — Unions, narrowing and generics

A **union** is a type that permits one of several alternatives. Use it to describe a value that can legitimately have different forms. A **literal type** describes a specific value, such as the string `"open"` rather than any string.

```ts
type Filter = "all" | "open" | "done";
function matches(task: Task, filter: Filter): boolean {
  if (filter === "all") return true;
  return task.done === (filter === "done");
}
```

A typo like `"don"` is caught at a typed call site. However, a value from an HTML select, JSON or localStorage still needs verification. **Narrowing** is the checker using conditions to refine what a value could be inside a branch.

```ts
function describe(value: string | number): string {
  if (typeof value === "number") {
    return `${value.toFixed(1)} minutes`;
  }
  return value.trim().toUpperCase();
}
```

Before the condition, `value` may be a string or number. Inside the first branch, it must be a number under the declared input contract. In the remaining branch, it must be a string. The actual `typeof` condition still runs in JavaScript. A union of objects can be narrowed by a shared literal property, such as `kind: "success"` or `kind: "error"`; this is a discriminated union.

![A union narrowed by a typeof check](diagrams/narrow.png)

[INTERACTION:I01]

A **generic** is a type parameter used to express a relationship without choosing one concrete type in advance. In this example, `T` stands for the type of elements provided by the caller.

```ts
function first<T>(items: readonly T[]): T | undefined {
  return items[0];
}
const firstNumber = first([15, 30]);
const firstTitle = first(["Read", "Practice"]);
```

The first result is `number | undefined`, the second `string | undefined`. Both may be undefined because an array could be empty. The generic preserves the relationship between the input element type and the output. It is not the same as `any`, which would lose that information. Use generics when the same logic works on several types. Do not introduce them just to make simple functions complicated.

[ASSESSMENT:C05]
[ASSESSMENT:C06]

## Lesson 03 — Manage a modern project

### L03-S01 — Packages, dependencies and reproducibility

When developers build larger applications, they use tools and libraries written for particular tasks. A **package** is a named distribution of code or tooling. A **dependency** is a package that another project needs. **npm** is a package manager and command-line tool for the JavaScript ecosystem. It can install declared dependencies and run named scripts. A package may be needed only during development, such as a type checker, or also by the application when it runs.

`package.json` is the project manifest: it describes the project, its scripts and dependencies. A **lockfile** records a resolved dependency graph so a team can install the same versions. The exact contents depend on the package manager. For npm, `package-lock.json` is normally committed along with `package.json`. `npm ci` installs from a consistent lockfile and fails if it disagrees with the manifest. It normally needs cached or downloadable packages; do not assume internet access. It removes an existing node_modules directory as part of a clean installation, so use it in an approved project folder, not a folder containing important unrelated files.

```json
{
  "name": "typed-dashboard",
  "private": true,
  "type": "module",
  "scripts": {
    "typecheck": "tsc --noEmit",
    "build": "tsc"
  }
}
```

This teaching snippet assumes an approved TypeScript compiler is already available. In a normal approved team template TypeScript is a pinned development dependency and the lockfile includes its resolved version. The supplied offline exercise has no third-party package dependencies and uses the provisioned compiler, version 5.8.3. The lockfile describes only that dependency-free exercise. A production template should pin all development tools and regenerate the lockfile using the approved package manager. Never download random tooling or execute unknown installation instructions.

![Manifest, lockfile and approved toolchain](diagrams/packages.png)

A **script** is a named command defined in the manifest. `npm run typecheck` runs the type checker without emitting JavaScript. `npm run build` runs the build script. A **linter** checks code against a set of conventions or patterns. A lint pass does not prove that a program is correct. The offline template includes a small source-convention check for explicit `any`, `@ts-ignore`, and formatting; it is not a full linter or a security scanner. In the approved React project, use the team's ESLint configuration or equivalent.

[ASSESSMENT:C07]

### L03-S02 — From source to a running app

A **bundler** combines or transforms a project's modules and assets into output suitable for serving. A **development server** serves files during development and may refresh the view when files change. **Vite** is a modern frontend development and build tool. Its development server and production build are different workflows. A Vite TypeScript transform generally strips types without performing complete type checking; keep an explicit `tsc --noEmit` script or equivalent type-check step. The precise command depends on the approved template. This week the offline project uses `tsc` to emit modules, not Vite or a bundler. You will meet the Vite-based React template next week.

![Type-check, lint, build and runtime test pipeline](diagrams/pipeline.png)

In your approved offline project terminal, run these commands from the project folder. Check the compiler version first (`tsc --version`). Use Node.js and npm already provisioned by the instructor. Do not install packages outside the approved template. The build emits `dist/` from `src/` and the test uses those emitted modules. Keep source and build output separate.

```sh
npm run typecheck
npm run lint
npm run build
npm test
```

The build may pass even if a feature is logically incorrect. Tests check actual results. A deployment serves the production artifacts or uses a server appropriate to the application; a development server is not a production deployment. The offline build is an ES module output for Node testing; it is not a bundled website. Inspect the emitted `dist/tasks.js` and notice that interfaces and annotations have disappeared.

[INTERACTION:I03]

Use Git to record source files, tests, configuration and lockfiles. Do not commit `node_modules/`, generated `dist/`, `.env` files or credentials. A `.gitignore` tells Git which untracked paths to ignore; it does not remove previously tracked files or protect secrets already committed. Use `git status` before a commit. Preserve earlier projects and keep this new typed layer separate. The pipeline laboratory displays real recorded results from local commands, with selectable stages and a failing source case. Repeat the commands to generate your own evidence.

[ASSESSMENT:C08]

## Lesson 04 — Verify data and builds

### L04-S01 — The boundary between types and real values

An API response is external to your program. In Week 12 you checked response status and parsed JSON. Parsing JSON answers whether the text is valid JSON; it does not answer whether the data matches a Task. Even a successful response with HTTP status 200 might contain a record with `minutes: "15"` or `done: "false"`.

**Runtime validation** means checking actual values while the program runs. The `unknown` type allows a value to exist without letting you assume its structure. In TypeScript, `JSON.parse` returns `any` by default, so assign its result to `unknown` at the boundary.

```ts
const raw: unknown = JSON.parse(jsonText);
```

Use a guard before accessing properties. The condition `typeof value === "object"` also matches null, so exclude null. Arrays are objects too; exclude arrays when checking individual records. The `in` operator can check a property on an object after you establish that it is an object. A type predicate (`value is Task`) tells the checker what a successful guard proves. It is your responsibility to make its implementation truthful.

```ts
function isTask(value: unknown): value is Task {
  if (typeof value !== "object" || value === null ||
      Array.isArray(value)) return false;
  return "id" in value &&
    typeof value.id === "number" &&
    Number.isSafeInteger(value.id) && value.id > 0 &&
    "title" in value && typeof value.title === "string" &&
    value.title.trim().length > 0 && value.title.length <= 80 &&
    "minutes" in value && typeof value.minutes === "number" &&
    Number.isInteger(value.minutes) &&
    value.minutes >= 0 && value.minutes <= 1440 &&
    "done" in value && typeof value.done === "boolean" &&
    (!("note" in value) || typeof value.note === "string");
}
```

The full collection check rejects duplicate IDs and more than 100 tasks. It constructs fresh, known fields rather than retaining unexpected properties. This protects the application data model, but is not a general-purpose security guarantee. Use parsed, bounded classroom JSON only. A type predicate cannot defend against all possible hostile JavaScript objects, such as objects with throwing getters. Do not treat it as a sandbox.

![External data is untrusted until it passes runtime validation](diagrams/validation.png)

[INTERACTION:I04]

Test a valid record, empty list, malformed JSON, missing field, string minutes, duplicate IDs and oversized values. Predict which stage rejects each one. Inspect the actual result. Do not use real personal information in the fixture laboratory. A failed check should produce a controlled error state and preserve previously valid data in a real app.

### L04-S02 — Integrate, verify and prepare for React

In a real application, separate external data parsing, reusable transformations and rendering. The dashboard's data layer will export `parseTasks`, `filterTasks`, `summarize`, `first` and `byDuration`. We keep the DOM and fetch layer from Week 12 separate this week. The typed project is not a replacement for the complete Week 12 website. It is a new foundation that can be integrated into the next volume's interface. Use the local fixture text, not live external requests.

![Typed dashboard data flow and verification](diagrams/architecture.png)

```ts
import { parseTasks, summarize } from "./tasks.js";
const raw = '[{"id":1,"title":"Read","minutes":15,"done":true}]';
const tasks = parseTasks(raw);
console.log(summarize(tasks));
```

In this Node ESM template we use `.js` in TypeScript imports because the emitted files end in `.js`; TypeScript's NodeNext module resolution resolves the corresponding `.ts` source during development. An import path is an address for another module. A missing file or mismatched export can prevent compilation or loading. Fix the address or export, rather than adding a declaration that pretends the module exists. A Vite-based project may use different module resolution settings. Follow its approved configuration.

#### Evidence before progression

Run type-check, lint, build and tests. Inspect the output. Try valid data, an empty array and a rejected record. Show that filtering and sorting do not change the original list. Explain the difference between a missing import detected during type checking and a failed request while the app is running. A clean compiler result is not proof of a successful network call, correct data or a polished interface.

## Formative practice

[ASSESSMENT:P01]
[ASSESSMENT:P02]
[ASSESSMENT:P03]
[ASSESSMENT:P04]
[ASSESSMENT:P05]
[ASSESSMENT:P06]
[ASSESSMENT:P07]
[ASSESSMENT:P08]

## Guided lab — Convert the dashboard logic to TypeScript

[ASSESSMENT:LAB01]

1. Copy the `lab` starter to a separate working directory. Run `tsc --version` and record the version. Inspect package.json, the lockfile and tsconfig.json. The compiler must be provisioned; the exercise requires no package download.
2. Define Task and Filter. Implement `first<T>`, `filterTasks`, `byDuration` and `summarize`. A summary contains total, completed, remaining and totalMinutes. Include an empty collection case.
3. Implement `isTask` and `parseTasks` with the contract in Lesson 04. Reject malformed JSON, non-array roots, more than 100 records, duplicate IDs, invalid title, non-integer/out-of-range duration, non-Boolean completion and invalid optional note. Limit JSON text to 100,000 characters. Return freshly constructed Task records with known fields. Reject data rather than guessing conversions.
4. Run the four scripts. The starter tests fail until you implement the functions. Add a boundary case of your own. Demonstrate that emitted JavaScript has no interface or annotation syntax. Record a failing compiler diagnostic and its repair.
5. Submit source files, test output and a short explanation. Do not submit node_modules, generated files or personal data. The private reference is for instructor verification, not a required source-code match.

## Break and repair

[ASSESSMENT:R01]

Inspect the three files in `lab/repair`. First run the mismatched-type and broken-import examples separately with `tsc --strict --noEmit --module NodeNext --moduleResolution NodeNext --target ES2022 <file>`. For the JSON example, explain why the unsafe assertion compiles but does not validate; replace it with the checked parser. Keep repaired files outside the main src folder until the isolated errors are understood. Record expected versus observed behavior for all three, then rerun the main scripts.

## Independent mastery demonstration

[ASSESSMENT:T01]

Design a typed reading-club collection: each record has a positive safe integer ID, non-empty title and Boolean `read` flag. Reject unknown JSON if the structure, IDs or types are wrong. Write a generic helper or reuse `first`, filter unread books, and show tests for an empty array, duplicate IDs and valid input. Explain one compile-time error and one runtime validation failure. Use fictional titles. Do not reuse the task validator unchanged: explain the different contract.

## Weekly quiz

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

## Project milestone — A typed foundation for React

[ASSESSMENT:M01]

Keep the Week 12 dashboard working. Create a separate typed-data module folder. Export Task, Filter and the reusable transformation and validation functions. Show a successful type-check, limited lint check, build and runtime test, with the exact tool versions. Record a meaningful local Git commit. Document the boundary where Week 14's component interface will call your data functions. No new framework or public deployment is required for Week 13. The instructor will review your evidence and explanation before progression.

**Teach-back:** Explain to another student why `const tasks = JSON.parse(text) as Task[]` is not a validation step. Explain what you would check before trusting the result and what an automated test can verify.
