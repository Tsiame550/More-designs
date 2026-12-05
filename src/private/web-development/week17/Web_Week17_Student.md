# Week 17 — Node.js and Server Fundamentals

MORE Education | Volume V: Backend and Database Engineering

**Starting point:** Your front end can display tasks, validate forms and request fixture data. Now build the service that will eventually supply those records. Use a separate project folder and keep the Week 16 application intact. All data in this chapter is fictional. Run the service on your own computer only, bound to the loopback address. No external services, real credentials or public deployment are needed.

## Lesson 01 — JavaScript outside a browser

### L01-S01 — The language and its environment

#### Why do we need Node.js?

A browser can display a task dashboard and respond to clicks. But a shared application also needs a place to receive requests, apply rules and supply records. A browser tab is not a suitable permanent shared service: it can close at any moment, and its local state belongs to that browser. We need a program that can run independently of the user interface.

A **runtime** is an environment that executes a program and provides facilities the program can use. JavaScript is the language. The browser and Node.js are different runtimes. Both execute JavaScript, but they expose different APIs. A browser supplies the DOM, which represents the page. Node.js supplies APIs for local files, processes and network servers. Some APIs, such as promises, timers and Fetch in supported Node versions, are available in both environments. The presence of an API depends on the runtime and its version, not just the language.

![JavaScript language shared by browser and Node runtimes.](diagrams/runtime.png)

Try the following in a browser console, then in a Node script. The `typeof` operator returns the string `undefined` for an undeclared identifier without attempting to read its value.

```javascript
console.log(typeof document);
console.log(typeof process);
console.log(typeof Promise);
```

In a normal browser page, `document` is an object; Node normally has no document. Node provides a `process` object; an ordinary browser page does not. Promise is available in both. Bundlers or test tools can provide replacements for some globals, so use a plain environment when comparing these results. Do not assume that all browser code will run unchanged in Node.

[INTERACTION:I01]

Compare the observed runtime probes. Explain which API you would use to update a heading and which you would use to read an approved local file. The browser experiment shows an actual browser probe and recorded Node output, not a browser-hosted Node process.

[ASSESSMENT:C01]
[ASSESSMENT:C02]

### L01-S02 — Run a program as a process

A **process** is a running instance of a program, with its own execution state and resources. Starting `node hello.mjs` starts a Node process. If the script has no remaining work keeping the process alive, it finishes. A server normally remains alive while it is listening for requests.

A **working directory** is the directory from which a process resolves many relative paths. It is not necessarily the folder containing the script. In PowerShell, `Get-Location` shows your current directory. In Node, `process.cwd()` returns the process working directory. Make a new classroom folder, open it in VS Code, and save `hello.mjs`:

```javascript
console.log('Hello from Node');
console.log(process.version);
console.log(process.cwd());
```

Run `node --version`, then `node hello.mjs` in the terminal. Record the output. The `.mjs` extension tells Node to treat this file as an ECMAScript module. Recall imports and exports from Week 10. Node built-in modules have a `node:` prefix available in modern Node. They do not require downloading a package.

![A terminal starts a process whose working directory may differ from its script folder.](diagrams/process.png)

To find a fixture relative to a module, rather than relying on the terminal's current directory, construct a file URL from `import.meta.url`. This is the URL of the current module. `new URL('./fixtures/tasks.json', import.meta.url)` identifies a file beside the module's directory. The file API can accept that URL directly. Never use a path supplied by a web visitor as a file location in this exercise.

A process ID (PID) identifies a running process on the operating system. It can change each time the program starts. It is not a port, a user ID or a task ID. A process can open files and sockets, but it may not have permission to access every resource. Keep the course server separate from the MORE application's processes and files.

**Try:** run `node hello.mjs` twice. Does the output contain the browser DOM? Why does the command finish? From a different working directory, run the script by its full path and compare `process.cwd()`.

## Lesson 02 — A local server

### L02-S01 — Receive a request and send a response

A **server** is a program that provides a service to a client. The client sends an HTTP request. The server examines the request and sends an HTTP response. HTTP describes messages; it does not require that a server use a database. In this chapter the records are small arrays stored in memory.

A **port** is a numbered transport endpoint used to direct network traffic to the appropriate service. The address `127.0.0.1` is IPv4 loopback: it refers to your own machine. Use port 3100 for this exercise. A port may already be occupied; if so, use another approved local port. Never replace the address with a public network binding for this lab.

![A local client connects to a loopback server, which selects a handler and sends a response.](diagrams/http.png)

A **request handler** is a function invoked to handle an incoming request. Node's `createServer` accepts such a function. Start with a single route, the combination of an HTTP method and path that the application recognizes.

```javascript
import { createServer } from 'node:http';

const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (req.method === 'GET' && path === '/health') {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8'
    });
    res.end(JSON.stringify({ status: 'ok' }));
    return;
  }
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});
server.listen(3100, '127.0.0.1');
```

Save this as `first-server.mjs`. Run `node first-server.mjs`. The terminal stays occupied because the listening server is active. Open another terminal and run `curl.exe http://127.0.0.1:3100/health` on Windows, or use your browser to inspect that address. The client sends a GET request. The handler sends status 200, a content-type header and a JSON body. The `end` call completes the response. Stop the classroom process with Ctrl+C when finished. If the terminal reports that the address is already in use, stop only your own earlier classroom process or change the classroom port.

[INTERACTION:I02]

Select a method and a path. Follow the request through the handler and inspect the response status, headers and serialized body. This browser lab executes the same bounded pure routing logic used by the reference service, but does not open a socket.

[ASSESSMENT:C03]
[ASSESSMENT:C04]

### L02-S02 — Define the response contract

The method expresses an intended operation. GET retrieves a representation. A path identifies a target such as `/tasks`. A query string can carry additional parameters, for example `/tasks?view=all`. For this week's service, only the pathname is used; the query does not change the route. We will implement richer operations and validation in Week 18.

A status code summarizes the result. `200` means the request succeeded. `404` means the requested resource is not found. `405` means the target exists but the method is not supported; include an `Allow` header listing the supported method. `500` represents an unexpected server failure. A JSON response must contain valid JSON, and the content type describes that representation. A JavaScript object is not itself an HTTP body. Serialize it with `JSON.stringify` before calling `res.end`.

| Request | Expected result |
|---|---|
| GET /health | 200, status object |
| GET /tasks | 200, array of fictional tasks |
| GET /teams | 200, array of fictional teams |
| GET /unknown | 404, JSON error |
| POST /tasks | 405, Allow: GET |

For this classroom service, the route selection function returns a plain result with status, headers and body. The HTTP adapter copies the status and headers into the real response and ends it with the body. Separating this logic makes it possible to verify many cases without opening a network port. The adapter still needs a real HTTP test because a successful pure function does not prove that the socket and response lifecycle work.

```javascript
const result = route('GET', '/tasks');
console.log(result.status);
console.log(JSON.parse(result.body));
```

**Predict:** what should happen for GET `/tasks?view=all`, GET `/missing`, and POST `/health`? Then verify your predictions. Never silently leave a request unfinished. Each supported path must return a complete response; each unsupported path must produce an explicit error response. Do not send two responses for one request.

## Lesson 03 — Read and write information

### L03-S01 — Work with approved fixture files

The **filesystem** is the operating system's organization of files and directories. A server can use files to obtain information. In Week 19 we will use a database for persistent records; this week we only read and write small classroom fixtures.

```javascript
import { readFile } from 'node:fs/promises';
const file = new URL('./fixtures/tasks.json', import.meta.url);

try {
  const text = await readFile(file, 'utf8');
  const tasks = JSON.parse(text);
  console.log(tasks.length);
} catch (error) {
  console.log('Could not load classroom fixture.');
}
```

`readFile` returns a promise. Its fulfillment value is the decoded text when UTF-8 is requested. `await` pauses this async function until the promise settles; it does not stop the entire Node process. Parsing JSON can throw even when the read succeeded. A successful read does not establish that the data has the correct structure. Validate the array and each record before accepting it. Use the TypeScript runtime validation idea from Week 13 even when writing plain JavaScript.

![Asynchronous read resolves with text, then parsing and validation decide whether records are accepted.](diagrams/files.png)

[INTERACTION:I03]

Select the valid, missing or malformed fixture. Inspect the real recorded Node trace for each case. Start the browser's asynchronous ordering demonstration and compare its output with the Node record. The browser demonstration is not reading your local disk. The supplied `file-demo.mjs` runs real `node:fs/promises` operations against only the included fixture files.

[ASSESSMENT:C05]
[ASSESSMENT:C06]

Writing a file is another asynchronous operation. Use a dedicated scratch directory created by `mkdtemp`, not an existing important file. `writeFile` replaces the contents of a target unless configured otherwise. In the supplied demonstration the output is a newly created file in that temporary directory. Run the demo and verify that the written JSON can be read back; the temporary directory is removed afterwards. No visitor can choose the output path. This is not yet a durable database, and simultaneous writes to a shared file need additional design.

### L03-S02 — Why blocking work matters

Recall the event loop from Week 12. Node has an event loop that coordinates callbacks and asynchronous work. JavaScript execution on its main thread handles one JavaScript callback at a time. Many asynchronous filesystem operations are handled outside the executing JavaScript callback, using operating-system facilities and Node's worker pool. When a result is ready, the appropriate continuation can run later. This does not imply that every operation executes in parallel.

![Blocking work delays later callbacks; async waiting lets other eligible callbacks proceed.](diagrams/eventloop.png)

Compare these two ideas: a synchronous file read returns only after the read finishes, while an asynchronous read starts the operation and returns a promise. If a request handler performs expensive synchronous work, other ready requests on the same event loop may have to wait. Asynchronous APIs help avoid blocking while waiting for I/O. They do not automatically make CPU-heavy JavaScript non-blocking: a large calculation or a large JSON parse still consumes main-thread time.

```javascript
console.log('A: before reading');
const pending = readFile(file, 'utf8');
console.log('B: read started');
const text = await pending;
console.log('C: read finished');
```

The B message appears before C in this example. The actual elapsed time depends on the environment; do not treat one timing trial as a universal result. Use the fixed small fixtures, not enormous files or endless loops. To distinguish read errors from parse errors, handle the read, parse and validation stages separately. The reference returns a short category such as `FILE_MISSING` or `INVALID_JSON` to the caller. It does not reveal the machine's absolute paths to clients.

**Explain back:** If an async read fails, does the server have to stop? Why can a callback still block other work even inside an async function? Predict the trace for a malformed fixture.

## Lesson 04 — Configure and test a service

### L04-S01 — Configure before starting

An **environment variable** is a named string supplied to a process by its environment. It lets the same program run with different settings without editing its source. In our lab only a non-secret port setting is accepted. `process.env.PORT` may be undefined if not supplied. Environment values are strings; convert and validate them before use.

```javascript
const raw = process.env.PORT ?? '3100';
if (!/^\d+$/.test(raw)) {
  throw new Error('PORT must contain digits');
}
const port = Number(raw);
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error('Invalid classroom port');
}
```

In PowerShell, `$env:PORT = '3101'` sets the value for commands launched in that terminal. Run the service and check the printed address. `Remove-Item Env:PORT` removes that setting again. In the reference, a missing value uses the documented default; a blank or invalid value is rejected before listening. The host remains hard-coded to loopback. Do not print the full environment; other variables could contain secrets. Do not put credentials in this week's files.

![Startup validates configuration before listening, logs events and shuts down cleanly.](diagrams/lifecycle.png)

A **structured log** stores events as named fields, often serialized as JSON lines. A log with `event`, `status` and a duration is easier to search than an unstructured sentence. Log only approved details. The reference logs a fixed route classification, method and response status, not a request body or raw query. A log records an event; it does not replace a test.

A **controlled shutdown** stops accepting new connections and allows existing requests to finish. In Node, `server.close()` stops listening and invokes its callback when the server closes. Ctrl+C normally sends SIGINT to a terminal process; SIGTERM is commonly used by process managers. Register handlers in the executable entry point, not when importing a library for tests. The supplied service uses an idempotent close operation with a short deadline and sets a failure exit code if forced shutdown is required. This introductory policy is not a complete production deployment strategy.

[INTERACTION:I04]

Choose the request contract case and run the assertion. Switch to the broken implementation and observe the actual failed comparison. The browser executes fixed request-handler logic, not arbitrary learner code. Run the separate local Node test suite to verify the real adapter and filesystem behavior.

[ASSESSMENT:C07]
[ASSESSMENT:C08]

### L04-S02 — Build evidence that your service works

An **assertion** compares an actual result with an expected result. The `node:test` module and `node:assert/strict` provide a built-in test runner and assertions. Start with a known request and verify the status, parsed body and headers. Then verify unknown routes, unsupported methods and the absence of configuration. Use a fresh local instance for each HTTP test run. Test code can use port zero to let the operating system allocate an available ephemeral port; the ordinary classroom command uses a validated nonzero port.

```javascript
import test from 'node:test';
import assert from 'node:assert/strict';
import routing from './routing.cjs';
const { route } = routing;

test('unknown path returns JSON 404', () => {
  const result = route('GET', '/missing');
  assert.equal(result.status, 404);
  assert.equal(JSON.parse(result.body).error, 'Not found');
});
```

The test first verifies pure behavior. A second test should start the actual HTTP server on loopback, send requests to its assigned port and close the server in a `finally` block. If your environment prevents binding a local socket, record that test as blocked; do not report it as passing. Use the provided adapter double as additional evidence, not as a replacement for actual transport verification.

When a handler hangs, ask whether every branch calls `res.end`. When JSON cannot be parsed, inspect the response content type and raw body before changing the client. When startup fails, inspect the validated configuration instead of silently substituting a random value. Write a test that reproduces each problem before fixing it, then keep that test as a regression check.

**Exit checkpoint:** explain the complete journey from a browser request to a JSON response. Describe what happens if the fixture read rejects, if the route is unknown, and if the port is already occupied. Demonstrate how to stop the process and show test results. Do not proceed to Express until you can explain each responsibility in the basic server.

## Practice — Recall and apply

[ASSESSMENT:P01]
[ASSESSMENT:P02]
[ASSESSMENT:P03]
[ASSESSMENT:P04]
[ASSESSMENT:P05]
[ASSESSMENT:P06]
[ASSESSMENT:P07]
[ASSESSMENT:P08]

## Guided laboratory — A local JSON service

Copy the starter folder `lab` into a separate workspace. Start by running the runtime probe and file demonstration. Implement `routing.cjs` so every contract case from Lesson 02 returns the expected result. Complete the missing configuration and handler logic in `server.mjs`. Use only the included fictional task and team records, the fixed route paths and loopback binding. Load a fixture for the separate filesystem demonstration; keep the HTTP task/team records in memory for this milestone. No write endpoint is required yet. Use `node --test test.mjs` to check the public contract. Start the service, inspect its responses locally and stop it. Submit source, terminal evidence and a short explanation. If binding is blocked, submit the pure and adapter tests plus the actual error and request a supervised transport test.

[ASSESSMENT:L01]

## Break and repair — Three controlled defects

Use the small broken functions in `lab/repair`. A hanging handler never completes a response; verify with an adapter double, not an indefinite request. An invalid JSON body cannot be parsed; verify failure and repair with serialization. Missing configuration produces an invalid port; add the documented default and reject invalid supplied settings. Keep one regression test for each defect. Do not modify MORE or a running production server.

[ASSESSMENT:R01]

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

## Independent mastery — Reading club service

Create a separate local service for a fictional reading club. Return a book array on GET `/books`, a health object on GET `/health`, 404 for unknown paths and 405 for an unsupported method on a known path. Include a fixed asynchronous JSON fixture operation with a missing-file or parse-error test. Validate the port, use loopback, finish every response and demonstrate controlled shutdown. Explain why asynchronous reading is not the same as blocking the whole process. Do not copy the private reference; equivalent correct implementations are accepted.

[ASSESSMENT:T01]

## Project milestone — Task and team backend

Create the backend folder beside your Week 16 front-end project. Keep the front end unchanged for now. Provide GET `/health`, `/tasks` and `/teams`; use in-memory fictional arrays and a consistent JSON response contract. Include configuration validation, bounded logs, shutdown, a README with run/test commands and the route table. Keep the fixture exercise separate from the in-memory service. Retain test evidence and a note describing which records are lost on restart. Week 18 will introduce Express, middleware and write operations; Week 19 will introduce PostgreSQL. Do not claim database persistence or public deployment.

[ASSESSMENT:M01]
