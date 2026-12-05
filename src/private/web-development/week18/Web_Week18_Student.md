# Week 18 — Express, REST APIs and Middleware

MORE Education | Volume V — Backend and Database Engineering

**Prerequisite:** Week 17: local HTTP server. This week takes approximately 8–12 hours of study and practice. Work only with fictional records in a separate local workspace. Do not publish the classroom server or use real accounts.

**Learning outcomes:** Design resource routes; distinguish HTTP method semantics; explain middleware order; validate data before mutation; separate controllers and services; test and document a paginated API.

## Lesson 01 — Routes and resources

### L01-S01 — From requests to resource operations

#### Why do we need an API contract?

Last week our server returned a list of tasks. Now the dashboard needs to create a task, change its duration, mark it complete and remove it. The front end and backend must agree on how those operations are requested. Without an agreement, a front-end developer cannot know which URL to call, which fields to send or how to interpret failure.

An **API** (application programming interface) is an agreement describing how one program interacts with another. A **resource** is information that the interface identifies, such as a collection of tasks or a particular task. A **route** is a rule that connects an HTTP method and path to a handler. REST (representational state transfer) is an architectural style; a REST-oriented HTTP API uses resource identifiers and standard HTTP semantics. JSON is a common representation, not a requirement of REST. Our small service is a resource-oriented teaching example, not a claim of full REST conformance.

![Resource routes: a collection and its individual records](diagrams/resources.png)

A path alone does not tell us the operation. GET /tasks reads a collection; POST /tasks creates a record. GET /tasks/2 reads the record identified by 2. The colon in the pattern `/tasks/:id` introduces a route parameter; the colon is not part of the actual request URL.

| Method and path | Meaning | Success |
|---|---|---|
| GET /tasks | List tasks | 200 |
| GET /tasks/2 | Read one task | 200 |
| POST /tasks | Create a task | 201 |
| PUT /tasks/2 | Replace editable fields | 200 |
| PATCH /tasks/2 | Update selected fields | 200 |
| DELETE /tasks/2 | Remove record | 204 |

CRUD stands for Create, Read, Update and Delete. These four operations cover much of ordinary data management. This classroom contract keeps IDs immutable, so a replacement changes editable fields but not the record identifier. POST does not let the client choose an ID. The server allocates it.

[INTERACTION:I01]

Predict which handler matches before using the route matcher. Compare POST /teams (known path but unsupported method) with GET /unknown (unknown path). Compare `/tasks/0` with `/tasks/99`: the first matches the route pattern but has an invalid identifier; the second has a valid identifier for a record that is absent. Matching and validation are distinct stages.

[ASSESSMENT:C01]

[ASSESSMENT:C02]

### L01-S02 — Methods, responses and idempotence

A **status code** is a number describing the result of an HTTP request. It lets the client distinguish success from failure before interpreting the response body. The response also carries headers, such as Content-Type or Location. A 204 response has no body; the application must not try to parse it as JSON.

A client sends a JSON representation of a new task:

```json
{"title":"Read chapter","minutes":15,"done":false}
```

If it is accepted, the server responds with status 201, a Location header `/tasks/4`, and a representation containing the server-assigned ID. The client can then request that resource. If the JSON body is syntactically valid but the duration is a string, our contract responds with 400 and an error object. An unknown path or missing record returns 404. A method unsupported on a known classroom path returns 405 with an Allow header. Express does not create this 405 contract automatically; our handler implements it explicitly. A server failure returns 500 without leaking internal details.

![HTTP response: status, headers, and body](diagrams/response.png)

**Idempotence** means that repeating the same request has the same intended effect on the resource as making it once. GET is safe and idempotent; it is intended to read, not change data. PUT and DELETE are idempotent by semantics. DELETE may return 204 the first time and 404 on repetition, although the resource remains absent. POST creation is generally not idempotent: two accepted requests may create two IDs. PATCH is not guaranteed to be idempotent, although setting `done` to true in our example is. A request that increments minutes would behave differently if repeated. Idempotence is about intended effects, not identical responses or the absence of logging.

A retry after an uncertain network failure must not blindly repeat POST creation; the first attempt may have succeeded. Later lessons introduce persistence and production safeguards. For now, inspect the list and report uncertainty.

**Practice:** Draw a table for three repeated requests: GET /tasks/1, PUT /tasks/1 with the same full body, POST /tasks twice with identical fields. Predict the final record count and state. Explain the difference to a partner.

[ASSESSMENT:P01]

[ASSESSMENT:P02]

## Lesson 02 — Process a request in stages

### L02-S01 — Express and middleware order

#### Why a framework?

Node's HTTP server lets us inspect incoming messages, but as routes grow we repeatedly write routing, body parsing and response code. Express is a Node.js web framework that provides routing and middleware facilities. We use the Express 5 API in this chapter. The downloadable project requires an approved Express installation; the embedded experiments run bounded JavaScript in the browser rather than a server process.

A **middleware** function is a function in the request-processing chain. It receives request and response objects and often a `next` function. A middleware may respond immediately, modify request information or pass control onward. `next()` advances to the next matching handler; `next(error)` transfers control to error-handling middleware. Middleware order matters because the framework processes registered layers in order.

```javascript
import express from "express";
const app = express();
app.use(express.json({ limit: "8kb" }));
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});
app.listen(3100, "127.0.0.1");
```

`express.json()` parses appropriate JSON request bodies. It does not guarantee that the parsed values match our business rules. The limit constrains input size. `app.get` registers a GET route; `res.json` serializes a value and sends a response. A request handler must send a response or deliberately hand control to the next handler. If it does neither, the client may wait until timeout. Do not call next after sending a final response unless the design explicitly supports that behavior.

![Middleware pipeline with success and rejection branches](diagrams/pipeline.png)

[INTERACTION:I02]

Use the middleware pipeline to trace valid JSON, malformed JSON, invalid task fields and an unexpected service error. In each case find the first failed stage. Predict which later stages should not execute. This bounded trace implements the same validation rules as the service, but is not a live Express request. Run the standalone HTTP test suite after provisioning Express to see the real request lifecycle.

[ASSESSMENT:C03]

[ASSESSMENT:C04]

### L02-S02 — Controllers, services and error handlers

Imagine that a request handler has 200 lines mixing validation, sorting, record updates and response formatting. It is difficult to test the rules without starting a server. A **controller** translates a request into an application operation and translates its result into a response. A **service** contains application rules and coordinates work. Our classroom service accepts plain method, path, query and body values so it can be tested without Express.

![Controller and service responsibilities](diagrams/layers.png)

```javascript
function controller(req, res) {
  const result = service.request(
    req.method, req.path, req.query, req.body
  );
  for (const [key, value] of Object.entries(result.headers)) {
    res.set(key, value);
  }
  if (result.status === 204) {
    return res.status(204).end();
  }
  return res.status(result.status).json(result.body);
}
```

The service does not need access to the socket or Express objects. The controller knows about HTTP, while the service knows our resource operations. In larger applications, separate route modules, service modules and data repositories. This week keeps the rules compact so you can follow the complete flow.

An **error handler** converts exceptional failures into an agreed response. Express error middleware has four parameters: `(err, req, res, next)`. Register it after routes. If headers were already sent, delegate the error onward rather than trying to send a second response. In Express 5, rejection of a returned promise from an async handler is forwarded automatically. An unmatched route is not automatically an exception: add a final ordinary 404 handler before error middleware.

```javascript
app.use((req, res) => {
  res.status(404).json({ error: {
    code: "NOT_FOUND", message: "Unknown route"
  }});
});
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  res.status(500).json({ error: {
    code: "INTERNAL_ERROR", message: "Request failed"
  }});
});
```

This abbreviated example covers unexpected failures; the reference adapter additionally maps malformed JSON and oversized payloads to appropriate client errors. Never send a stack trace, raw exception or secrets to the client. Keep debugging details in protected local logs without sensitive payloads. A predictable error shape makes the front end easier to build.

[ASSESSMENT:P03]

[ASSESSMENT:P04]

## Lesson 03 — Validate and structure an API

### L03-S01 — Validate before changing data

A form may enforce minimum and maximum values, but the server still receives a request from outside its process. Treat incoming fields as untrusted. **Validation** checks whether data meets the agreed constraints. A **DTO** (data transfer object) describes the fields exchanged across an interface. It is distinct from an internal record, which may contain server-managed fields. Our create DTO contains title, minutes and done; an output task also contains id.

| Field | Rule |
|---|---|
| title | Trimmed non-empty string, 1–80 characters |
| minutes | Integer number, 0–1440 |
| done | Boolean true or false |
| id | Not accepted in create/update bodies |

Require all editable fields for POST and PUT. PATCH accepts a nonempty subset. Reject unknown fields. In a real application, additional authorization checks are required; this isolated in-memory exercise has no accounts or real personal information. A string `"false"` is not the Boolean false. Using Boolean("false") produces true because nonempty strings are truthy, so implicit conversion would be incorrect.

![Validation gate rejects incorrect fields before mutation](diagrams/validation.png)

```javascript
if (!Number.isInteger(input.minutes) ||
    input.minutes < 0 || input.minutes > 1440) {
  return { error: "Invalid minutes" };
}
```

[INTERACTION:I03]

Select a valid body, zero duration, a missing field, a string duration and an unknown field. Compare full and partial validation. Explain why zero is accepted but an empty PATCH is not. The gate executes the actual service validator. It does not store or transmit your data.

After all fields pass validation, construct a new object using only the permitted properties. Never blindly spread the entire input into stored records. On any validation failure, leave the existing record unchanged. Validation is not the same as authentication (checking identity) or authorization (checking permission); those topics come later.

[ASSESSMENT:C05]

[ASSESSMENT:C06]

### L03-S02 — Pagination and consistent errors

A collection may contain thousands of records. Sending them all at once wastes bandwidth and processing. **Pagination** divides a collection into manageable groups. Our contract accepts positive whole-number query parameters `page` and `limit`, with defaults 1 and 2 and maximum limit 20. The page is one-based. Sort records by ascending ID before taking a slice. That makes page boundaries predictable for a fixed collection. Offset pagination can still shift when records are inserted or deleted between requests.

![Sorted records divided into pages](diagrams/paging.png)

For GET /tasks?page=2&limit=2, skip two records and return at most two. With the initial three records, the response contains only ID 3. The metadata tells the client the selected page, limit and total number of records. A page beyond the end returns 200 with an empty items array; it is not a missing route. Reject zero, fractional numbers, repeated query keys and excessive limits. Do not silently accept ambiguous values.

```javascript
const sorted = [...tasks].sort((a, b) => a.id - b.id);
const start = (page - 1) * limit;
const items = sorted.slice(start, start + limit);
```

A consistent error response contains an error object with a machine-readable code and a human-readable message. The client may use the code to select behavior and the message to explain what happened. For example, `INVALID_QUERY` means the query did not satisfy the pagination contract. A 404 may mean an unknown route or a missing record. Do not use a 200 response to hide a failure. Avoid making clients guess whether a message means success.

**Practice:** With records 1 through 7 and limit 3, write the three nonempty pages. Predict the fourth page and the total field. Explain what changes if record 2 disappears between page requests.

[ASSESSMENT:P05]

[ASSESSMENT:P06]

## Lesson 04 — Test the API contract

### L04-S01 — Inspect actual behavior

A **contract test** verifies observable agreement: method, path, status, headers, representation and effects on subsequent requests. Testing only the happy path is insufficient. Test invalid fields, unknown routes, unsupported methods, empty collections and boundary values. A service test calls a plain function. An HTTP integration test starts the local Express server and sends real requests. It checks routing, parsing, middleware and serialization in addition to application rules.

[INTERACTION:I04]

The response inspector uses a fresh fictional in-memory store. Send GET /tasks, then POST /tasks, GET /tasks/4, PATCH /tasks/4 and DELETE /tasks/4. Inspect the status, headers and body. Repeating GET after deletion should return 404. Reset to reproduce the original fixture. The browser executes the shared service logic; it does not open a network connection. Actual HTTP transport must be verified using the supplied Express integration tests.

```javascript
const response = await fetch(url + "/tasks", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ title: "Practice", minutes: 20, done: false })
});
assert.equal(response.status, 201);
assert.equal(response.headers.get("location"), "/tasks/4");
```

A test must start from known data, arrange the action and assert the result. Use an isolated service instance for each case to prevent accidental dependence on earlier tests. Check that rejected input does not change a stored record. For a DELETE success, check both the 204 status and the empty response. A request that never completes must fail the test within a finite timeout. Never claim a test passed because its code exists.

[ASSESSMENT:C07]

[ASSESSMENT:C08]

### L04-S02 — Document the contract and build the service

**OpenAPI** is a standard format for describing HTTP APIs, including paths, operations, parameters, request bodies and responses. Documentation helps clients work independently. The supplied OpenAPI example describes the exact classroom API. It is a contract description, not a running server. Keep it consistent with tests and implementation. Record whether a field is required, what types are accepted, and which statuses may occur. For GET /tasks, document page and limit, the page envelope, and the 400 error. For POST, document the create DTO, 201 body and Location header. For DELETE, document the absent response body.

**Guided lab:** Extract `lab/` into a separate local project. Use an approved Node.js 22 or later runtime and an approved patched Express 5 dependency. The template pins 5.1.0 as a teaching compatibility baseline; review dependency advisories and obtain a genuine lockfile before installation in the approved environment. Run `npm install` locally only after approval, then `npm test`. Initial starter tests intentionally fail because the service is incomplete. Implement resource matching, validation and in-memory CRUD, then run the service tests. Run `npm run test:http` to exercise real loopback HTTP requests. Start the app with `npm start` and stop it using Ctrl+C. Bind only to 127.0.0.1. Use fictional data and no credentials.

Begin by getting GET /health, GET /teams and GET /tasks working. Add one task route at a time. Give each new record a stable numeric ID that is never reused during the process lifetime. Separate parsing from validation. Make POST return 201 and Location. Implement PUT replacement and PATCH subset updates. Implement DELETE without a body. Add paging and error cases, then review the API description. Keep earlier dashboard work unchanged; the integration milestone is a documented backend, not a new deployed application.

[ASSESSMENT:L01]

**Break and repair:** The three files in lab/repair deliberately fail separate contracts: a handler sets the status but never sends a response; a creation handler sends 200 instead of 201; a validation error does not use the common error envelope. Demonstrate the failure first using a response double (a small test object that records calls), repair each defect and explain how a real HTTP test detects it. Do not leave a hanging server running.

[ASSESSMENT:R01]

**Independent mastery:** Add a fictional reading-club book resource using the same principles. Choose a title and pages DTO, assign IDs on the server, implement GET and POST with valid and invalid tests. Do not copy the task source line for line. Explain your data contract and prove that invalid data leaves the collection unchanged.

[ASSESSMENT:T01]

**Project milestone:** Complete a documented task/team API with task CRUD, read-only teams, stable pagination and consistent errors. Submit source, tests, API description, actual outputs and a short explanation of where middleware, controller and service responsibilities lie.

[ASSESSMENT:M01]

[ASSESSMENT:P07]

[ASSESSMENT:P08]

## Weekly mastery quiz

Attempt without the instructor key. The proposed checkpoint is 8/10; practical evidence must also be reviewed. Revisit the relevant teaching screen when a concept is unclear.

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

## Before moving forward

Explain the request lifecycle without reading your notes. Demonstrate one rejected and one accepted request. Explain why a 204 response has no body, how a new task gets an ID and why a partial update is different from replacement. Show your tests and discuss what they do not prove. Week 19 replaces the in-memory collection with PostgreSQL.

**Further reading:** Express 5 routing (https://expressjs.com/en/5x/guide/routing/), using middleware (https://expressjs.com/en/5x/guide/using-middleware/), error handling (https://expressjs.com/en/5x/guide/error-handling/).
