# Week 21 — Connecting Frontend and Backend

MORE Education | Volume VI — Full-Stack Software Development

**Prerequisites:** Week 16 React client and Week 20 protected API. Keep a separate working copy of each. Use only fictional accounts and a disposable local database provisioned by your instructor. The browser experiments do not access real accounts, cookies or PostgreSQL.

**Learning outcomes:** Define and validate API contracts; represent authenticated and signed-out views; handle confirmed and optimistic writes; connect a form to stored records; collect reproducible integration evidence.

**Vocabulary:** A contract is an agreement about input and output. An API client is code that sends requests and interprets responses. Session state describes the UI's current understanding of the authenticated session. A cache is a retained copy of information. An optimistic update displays a predicted result before the server confirms it. Consistency means the visible information agrees with the accepted application data. An origin is the combination of scheme, host and port.

## Lesson 01 — Connect the layers

### L01-S01 — Follow one task from the browser to storage

#### Why separate applications need an agreement

Our React dashboard already displays tasks. Our backend already understands project membership and knows how to store a task. But these programs cannot simply share a JavaScript variable: they execute in different processes. The browser sends a request over HTTP and waits for a response. Both programs must agree on the meaning of that exchange.

![A task request passes from the UI through the client, API and repository to stored records.](diagrams/layers.png)

Suppose Ari is an editor of the fictional Reading project. Ari fills in a title and a duration and presses Add task. The interface converts the duration from form text to a number. The API client constructs a request. The server checks the session, project permission and body. Only then does the repository create the record. The server returns its assigned ID and accepted values. The browser displays the result. Notice that the browser does not choose which database ID will be assigned.

#### Read the Week 20 contract

| Method and path | Successful response |
|---|---|
| GET /session | Object with authenticated and csrfToken |
| POST /login | New session state and csrfToken |
| POST /logout | 204, no body |
| GET /projects | Array of permitted projects |
| GET /projects/1/tasks | Array of task records |
| POST /projects/1/tasks | 201, one created task |
| PATCH /projects/1/tasks/2 | 200, one updated task |

These paths follow the Week 20 protected API, not the earlier Week 18 unprotected routes. Use the correct API baseline. A response of 401 means authentication is required; a 403 means the requested operation is denied; a 400 means the supplied request is invalid. A 204 does not contain JSON to parse.

[INTERACTION:I01]

Predict the path taken by an editor creating a task. Next switch to viewer. Notice that the fixture permission gate denies the write before the record changes. This lab runs a bounded in-memory service, not the real authentication system.

[ASSESSMENT:C01]
[ASSESSMENT:C02]

### L01-S02 — Define data at the boundary

#### A type describes the expected shape

TypeScript can describe a record expected from the server. Here is the exact shape used for a task in our project.

```typescript
interface Task {
  id: number;
  project_id: number;
  title: string;
  minutes: number;
  done: boolean;
}
```

The field `project_id` is not called `projectId` in the API response. A list is an array, not an object with an `items` property. The client can deliberately map names if necessary, but the mapping must be explicit. Merely writing `as Task[]` does not validate JSON. Check that the result is an array and every row contains a valid ID, the expected project, a title, a whole duration and a Boolean. Reject duplicate IDs. An empty array is valid and should display an empty-state message rather than an error.

![Expected contract, parsed unknown value, validation and accepted data.](diagrams/contract.png)

#### Where does the request go?

The base URL identifies the service the client requests. In a same-origin arrangement, the page and API share one scheme, host and port. A relative path such as `/projects` goes to that origin. During local development, an approved development gateway can forward API requests to the backend. It must preserve the backend's security contract, including its expected origin and cookie handling. Our Week 20 service checks the Host and Origin; never disable those checks simply to make development work.

A page served from port 5173 and an API served from port 3100 have different origins, even on the same machine. Cross-origin resource sharing (CORS) is a browser mechanism that lets a server explicitly allow selected origins to read responses. Credentialed cross-origin requests need carefully coordinated settings and cookie rules; a wildcard allowed origin is not appropriate with credentials. Use same-origin local serving for this course. CORS is not authorization.

[ASSESSMENT:P01]
[ASSESSMENT:P02]

## Lesson 02 — Manage authenticated UI

### L02-S01 — Model session state, not just a login button

#### The first render does not know the answer

On initial load, the React application does not yet know whether an existing session is accepted by the server. Display a loading view while the supplied `/session` operation completes. If it returns authenticated false, show the sign-in form. If it returns authenticated true, load the permitted projects. If it fails because the service is unavailable, show a retry option. Do not confuse a network failure with a confirmed signed-out state.

![Loading branches to authenticated, signed out or error. An expired session returns to signed out.](diagrams/session.png)

[INTERACTION:I02]

Change the session result to signed in and select viewer. The model shows a read-only view. Expire the session. The view clears protected information and requests sign-in again. The simulated identity selector is not a real login system.

Use the Week 20 session endpoints as supplied. The browser handles its HttpOnly session cookie; the client does not need to inspect or decode it. The returned request verification token is held in memory and sent by the API client with mutations as required by the server. Never put passwords or session tokens into logs, saved drafts or classroom progress. In a real local project only use accounts created for this disposable environment.

[ASSESSMENT:C03]
[ASSESSMENT:C04]

### L02-S02 — Treat permission as a server decision

The project list includes a role for each permitted project. The interface can hide editing controls when that role is viewer, making the experience understandable. But a hidden button is not a security boundary. The server must still authorize each protected request independently. If a permission has changed since the UI was rendered, the next operation can be denied. Show a useful message and refresh permitted information without displaying internal error details.

A signed-in user can have zero permitted projects. This is a valid empty state, not a broken login. A signed-out or expired session must not continue displaying the previous account's records. When the application changes accounts, invalidate old requests, clear task data and clear session-specific caches. A late reply from an earlier session must not repopulate the current view.

#### Map failures to useful messages

| Condition | UI behavior |
|---|---|
| 400 invalid fields | Preserve the form draft; ask for correction |
| 401 authentication required | Clear protected data and return to sign-in |
| 403 denied | Explain lack of permission; do not claim success |
| 404 missing task | Show that the record is no longer available |
| 429 or service error | Explain retry later; do not automatically replay writes |

Keep messages accessible using a status region, meaningful labels and focus on the relevant control when practical. Do not reveal database diagnostics or credentials. Before writing code, predict the difference between expiry and a permission denial. The first requires an identity check; the second requires a permission decision.

[ASSESSMENT:P03]
[ASSESSMENT:P04]

## Lesson 03 — Manage data changes

### L03-S01 — Keep retained data fresh

#### Why a copy becomes stale

When the dashboard loads tasks, it retains their records in state. This is a local copy, not the database itself. Another permitted operation may update the database after the list is loaded. A retained list can therefore become stale. Invalidation means marking that copy as no longer reliable and arranging to read a fresh result. Use the accepted response to update the list, or invalidate and fetch the resource again. When an edit succeeds, the dashboard counts and the task row must describe the same accepted record.

![Request B finishes before earlier request A. Only the current request is accepted.](diagrams/race.png)

Consider two requests: A loads Reading; B loads Workshop. B finishes first. The user is now looking at Workshop. If the older A reply is applied indiscriminately, Reading records replace Workshop records. Give each load a generation number and apply a result only if it is still current. Abort requests when possible, but also check the generation before applying the result because cancellation does not guarantee the server stopped processing.

```javascript
const ticket = gate.begin();
const records = await api.tasks(projectId);
if (gate.current(ticket)) {
  setTasks(records);
}
```

Retrying a read after a temporary failure is often reasonable. Do not automatically repeat a creation request when its result is uncertain. The first request might already have created a record, even if its response was lost. Reload and reconcile first. A server-supported idempotency contract can address this in future work; it is not provided by the current API.

[ASSESSMENT:C05]
[ASSESSMENT:C06]

### L03-S02 — Compare confirmed and optimistic updates

A confirmed update waits for the server's accepted record before changing the saved view. Show pending feedback, disable duplicate submission and preserve the draft on failure. This is the strategy used in the reference dashboard because it is easy to reason about.

An optimistic update displays a predicted result immediately. For example, a task checkbox appears completed before the server responds. If the server accepts the change, reconcile the view with the returned record. If the server rejects the change, roll back to the previous confirmed value and explain the failure. Rollback here is a UI action; it is different from a database transaction rollback. An uncertain network result may require a fresh server read to discover whether the write actually succeeded.

![Pending change leads either to server confirmation or restoration of previous confirmed state.](diagrams/rollback.png)

[INTERACTION:I03]

First run the late-response comparison with newest-request protection. Disable it and compare the displayed result. Then choose rejected save and run the optimistic update. Observe the temporary `true`, followed by restored `false`. The supplied helper supports one pending mutation at a time; overlapping optimistic writes need additional conflict handling. The lab models the arrival order, and executes the actual bounded optimistic helper.

[ASSESSMENT:P05]
[ASSESSMENT:P06]

## Lesson 04 — Build end-to-end workflows

### L04-S01 — Connect a real user journey

#### Guided lab: task creation and editing

Start from the supplied Week 16 dashboard and Week 20 API. Keep the API and its authorization rules intact. Use the same-origin classroom build described in `lab/README.md`. Start by testing the API with its own approved integration suite. Connect the session view and load the permitted projects. Select one project and fetch its tasks. The starter supports a single selected project and one pending operation at a time.

Use a controlled form with title and minutes. A valid duration is an integer from zero through 1440. Convert the string after checking it is not empty. Send a creation request with title, minutes and done. Use the returned ID, not the array index. Reload the list from the server. Select that record, edit its title and duration, and save through PATCH. Reload again and verify the accepted values. Keep the draft if validation fails. Check that a viewer cannot change the same record. Do not use real credentials or other systems for testing.

![One workflow connects create, accepted record, edit and reload.](diagrams/workflow.png)

[INTERACTION:I04]

Create a fictional task, edit it and reload the fixture records. Change the role to viewer and attempt a new creation. Verify the denial. The fixture reload reads the same temporary in-memory store; it is not proof of PostgreSQL persistence. Real persistence evidence requires a real database-backed API and a page reload or service restart with the expected record still present.

[ASSESSMENT:C07]
[ASSESSMENT:C08]
[ASSESSMENT:L01]

### L04-S02 — Repair failures and prove the workflow

#### Break and repair

Repair three isolated defects: (1) a client reads `response.items` although the server returns an array; (2) an old load result replaces a newer result because the generation was not checked; (3) a denied request displays a generic success message. For each, reproduce the defect with the synthetic fixture, explain the cause, make the smallest safe correction and show a failing-before/passing-after assertion. Keep the official server controls unchanged. The private reference illustrates valid repairs but other correct implementations are acceptable.

#### Independent mastery and milestone

Build an unfamiliar reading-club workflow that renames a reading task and updates its duration. Validate the form, use the server's accepted record, refresh the selected project and verify the result after reload. Test an invalid duration and a viewer denial; verify stored records remain unchanged. Explain which layer performs each decision. Record what was executed, what environment was used and which requirements remain unverified.

For the milestone, integrate the entire dashboard with the protected task/team API, preserving the existing project data and typed component design. Submit the source, reproducible setup, request contract, test evidence and limitations. No grade is earned merely by a beautiful screenshot. A working browser fixture is valuable practice, but it is not evidence of a live database-backed workflow.

[ASSESSMENT:P07]
[ASSESSMENT:P08]
[ASSESSMENT:R01]
[ASSESSMENT:T01]
[ASSESSMENT:M01]

## Weekly knowledge check

Complete without inspecting the instructor key. Explain incorrect answers, revise the relevant lesson and retry according to the approved course policy.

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
