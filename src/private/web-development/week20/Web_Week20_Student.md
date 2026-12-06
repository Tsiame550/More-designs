# Week 20 — Authentication, Authorization and Secure Applications

**MORE Education | Volume V — Backend and Database Engineering**

**Prerequisites:** Weeks 18–19: APIs and relational databases. **Goal:** Protect project data using verified identity, project membership and independent server-side checks. All exercises use supplied fictional accounts and disposable local fixtures. Never test another person's application or use real passwords, cookies or personal information. The browser experiments are controlled models, not an authentication system.

## Lesson 01 — Understand identity and access

### L01-S01 — Who are you, and what may you do?

#### Why a database is not enough

Our Week 19 API remembers tasks after a restart. But persistence alone cannot tell us whether a request should be allowed. Imagine a reading club and a workshop sharing the same application. Ari edits reading tasks. Bo can read the reading project and edit workshop tasks. Cam has no project memberships. Every account has an identity, but not every account has permission to perform every operation.

**Identity** is the information that identifies an account, such as a stable user ID. **Authentication** establishes whether the person or program presenting a credential is associated with that identity. **Authorization** decides whether that authenticated identity may perform a particular action on a particular resource. Signing in successfully does not grant access to everything. A **permission** describes an allowed action. A **role** groups permissions, for example viewer or editor. A **membership** connects a particular account to a particular project with a role.

![Authentication identifies an account; authorization evaluates its requested action on a project.](diagrams/identity.png)

Our classroom policy has three users, three projects and four task operations. Ari is an editor of Reading. Bo is a viewer of Reading and an editor of Workshop. Cam has no membership. Planning has no members. A viewer may read; an editor may read, create, update and delete. All other actions are denied. The fact that a project exists does not mean a person may see it. Do not give a viewer editing rights merely because they have an account.

[INTERACTION:I01]

Predict Ari's read permission for Reading, Bo's update permission for Reading, and Cam's read permission for Workshop. Inspect the results. Now change only the project. An identity can remain the same while its permissions change. If the account is signed out, the model returns 401. If an authenticated account lacks membership or permission, it returns 403. These are classroom choices: production services may use a consistent 404 policy to avoid exposing resource existence.

[ASSESSMENT:C01]

[ASSESSMENT:C02]

### L01-S02 — Build permission rules before building routes

**Deny by default** means an operation is not allowed unless the policy explicitly permits it. **Least privilege** means an account or service receives only the access needed for its responsibilities. A viewer does not need editing permissions. An application database role does not need administrative powers. A migration role may need schema-changing privileges, but the runtime role should not.

![A membership table associates each account with a project and a limited role.](diagrams/membership.png)

A simple permission function is useful because we can test its behavior without starting a server. The supplied model has exactly two recognized roles and four recognized operations. Unrecognized values do not become permissions.

```javascript
function permits(role, action) {
  if (role === 'viewer') return action === 'read';
  if (role === 'editor') {
    return ['read', 'create', 'update', 'delete'].includes(action);
  }
  return false;
}
```

This function alone is not a complete authorization system. The server must establish the account from a verified session and load the membership from trusted stored data. Never accept a role or account ID supplied in an editable task body as proof of permission. The project identifier in a route identifies the resource the user wishes to access; it does not grant access. A task lookup must be scoped to that project too, so a task belonging to a different project cannot be returned or modified by that operation.

We store a unique pair of user ID and project ID in the membership table. A foreign key connects each pair to valid accounts and projects. A role constraint limits accepted values. Use the permission check for every protected server operation, including list, detail, create, update, delete and completion. A list must return only the records the account may see. Hiding an edit button can improve usability, but the API must enforce the same rules regardless of the client interface.

**Practice:** Draw a matrix with users as rows, projects as columns and permitted operations in each cell. Explain the difference between a person who is signed out and an authenticated viewer requesting an edit. Describe what should happen if a new role is introduced without any permission rules.

[ASSESSMENT:P01]

[ASSESSMENT:P02]

## Lesson 02 — Use established authentication tools

### L02-S01 — Protect the credential at rest

A **credential** is information used to establish identity. A password is one example. A well-designed application never needs to retrieve the original password from its database. Instead it stores a **password hash**, a representation produced by a dedicated password-hashing algorithm. Verification uses the supplied password and the stored hash representation to determine whether they match. A password hash is not ordinary reversible encryption.

A **salt** is a unique random value used when creating a password hash. It prevents accounts with identical passwords from automatically having identical stored hash representations. A password-hashing algorithm deliberately uses computing resources, making repeated guessing more costly. Use a maintained, reviewed password-hashing library, rather than inventing an algorithm or using a fast general-purpose digest alone. Our reference uses Argon2id through an approved library. The instructor must review the library version, settings and resource requirements before use. Salts are generated by the library. The encoded hash stores the information needed for verification; do not expose it to clients.

![A maintained password-hashing library generates a stored representation and verifies a later credential.](diagrams/hash.png)

```javascript
// Fictional local account setup only.
const hash = await argon2.hash(fixturePassword, {
  type: argon2.argon2id
});
const matches = await argon2.verify(hash, fixturePassword);
```

The complete reference specifies an instructor-reviewed minimum memory and iteration configuration. The password is supplied only by the local test setup. Do not put real credentials in examples, logs, source control or the learner's browser laboratory. The package creates synthetic secrets at test time. The sign-in response should give a generic failure message when credentials do not match. Bound input size and sign-in attempts to protect the service; expensive password hashing is not a substitute for rate limits. A full production identity system also needs account recovery, appropriate password policies, abuse controls and often multifactor authentication. Those are beyond this local exercise.

[ASSESSMENT:C03]

[ASSESSMENT:C04]

### L02-S02 — Keep a session, then end it safely

HTTP requests are separate exchanges. A **session** is a way for a server to associate a series of requests with an authenticated account. A **cookie** is a small piece of data a browser can store and send with appropriate requests according to its attributes. In our reference, the cookie holds an opaque session identifier; the account identity and session state remain server-side. The identifier is not the password. Use established session middleware to generate and manage identifiers instead of building an authentication protocol from scratch.

![The server manages the session record; the browser carries only the session identifier.](diagrams/session.png)

At sign-in, the server verifies the credential, regenerates the session identifier and records the account identity with an expiration time. For each protected request it checks that the session exists and has not expired. A valid session identifies the account, but permission checks still follow. Logout destroys the session on the server and clears the browser cookie. Clearing a cookie without invalidating the server-side record is insufficient. Session expiration is enforced on the server, not just by changing the appearance of the interface.

[INTERACTION:I02]

Use the fictional sign-in control. Advance the model's clock and observe the session expire. Log out, then sign in again. The generation number is only a visualization of session renewal, not a real session identifier. The model uses three ticks to make expiration easy to see. The reference uses a bounded real-time lifetime and a local disposable session store. A production system needs an approved persistent or shared store, idle and absolute expiration policy, secure transport and operational review.

A **JWT** (JSON Web Token) is a format for representing claims in a token. Signed tokens can be verified using an approved library, but a signature does not hide the claims or prove every requested action is authorized. JWTs introduce choices about storage, expiry, revocation and key management. Server-side sessions are easier to reason about for our local lesson. We do not implement custom tokens or teach learners to manipulate credentials. Choose a maintained authentication solution for a real product.

[ASSESSMENT:P03]

[ASSESSMENT:P04]

## Lesson 03 — Protect application data

### L03-S01 — Cookies and request verification

Cookie attributes affect when and how a browser handles a cookie. **HttpOnly** prevents ordinary page JavaScript from directly reading that cookie. **Secure** restricts transmission to secure contexts according to browser rules; use HTTPS in deployment. **SameSite** limits certain cross-site uses of cookies. Our local reference uses an explicit loopback HTTP-only configuration, so Secure is disabled there; never treat this as an acceptable public deployment configuration. Set a narrow cookie scope, avoid unnecessary Domain attributes, and keep the cookie lifetime bounded. A session cookie is sensitive even though it is not a password.

**CSRF** (cross-site request forgery) refers to unwanted state-changing requests that may rely on the browser automatically attaching authentication information. Protect state-changing routes with appropriate request verification. In our local same-origin classroom design, the server checks the Origin header and a session-bound CSRF token. An unsafe request with either check missing or invalid is denied. SameSite is useful additional protection, not a replacement for the explicit verification rule. A read-only GET must not perform an intentional data mutation. Login and logout also have explicit request verification. CORS is a browser mechanism governing cross-origin access to responses; it does not substitute for authentication, authorization or CSRF protection.

![Independent gates check the session, permission, request origin/token and input.](diagrams/gates.png)

Consider a request to create a fictional task. The server checks identity, membership, permission and request verification before storing a record. Invalid inputs should produce an appropriate error, not a partial update. A signed-in editor sending an invalid duration still fails validation. A viewer sending perfectly valid data still lacks write permission. The checks answer different questions and cannot replace one another.

[INTERACTION:I03]

Select an active session and editor membership. Choose Create and the valid task. The request passes when both verification checks match. Change one check at a time. Then try a viewer with a valid body. Finally try invalid minutes with a valid editor session and both verification checks. Explain why a legitimate account can still send invalid data.

[ASSESSMENT:C05]

[ASSESSMENT:C06]

### L03-S02 — Apply protection at each boundary

Input validation checks that data has an appropriate shape and allowed values. Our task contract accepts title, minutes and done. The title is nonblank and bounded; minutes is an integer from 0 to 1440; done is Boolean. The project is selected by the route and authorized against trusted membership. The body cannot change project ownership, account identity or roles. A partial update accepts only permitted editable fields and must contain at least one field. The database retains its own constraints.

Keep values separate from SQL instructions through parameterized queries. The server's repository queries also scope operations by project ID. A safe SQL parameter does not itself enforce project membership. A valid title containing punctuation is ordinary data. In a React view, render task titles as text using normal JSX expressions; in plain DOM code, use textContent. Do not interpret untrusted strings as HTML. Server validation does not replace safe rendering, and safe rendering does not replace authorization.

```javascript
// Within a server-authorized project operation:
const result = await client.query(
  'SELECT id, title FROM tasks WHERE project_id=$1 AND id=$2',
  [projectId, taskId]
);
```

The reference wraps each protected project operation in a transaction, verifies the membership on the same database client, and uses both project and task identifiers when working with a single task. The membership is locked for the duration of the operation so cooperating membership changes cannot invalidate the check midway through. The client receives only the allowed record fields. It never receives stored password hashes, session-store contents or internal database errors. Do not keep an unprotected copy of the old API mounted alongside the protected one. The earlier version remains a separate classroom baseline.

A **security boundary** separates data or actions with different trust levels. Our server is the authority for permission decisions; the frontend is not. Database permissions, transport protections, and output handling form additional boundaries. Protect secrets with environment configuration and restrict the application role to the necessary tables and operations.

[ASSESSMENT:P05]

[ASSESSMENT:P06]

## Lesson 04 — Verify security behavior

### L04-S01 — Turn the permission matrix into tests

A security requirement should be testable. Begin with a fictional account, a fictional project, an action and an expected result. Then exercise the application and compare the actual result. Testing both success and denial matters. A service that denies all requests is not useful; a service that permits all requests is not safe. A correct application must distinguish the cases.

![The same controlled fixture is tested against permitted and denied actions.](diagrams/tests.png)

[INTERACTION:I04]

The workbench runs seven fixed access-rule assertions against a corrected policy and a deliberately defective local model. The defective model only checks whether an account is signed in. It therefore incorrectly permits some operations. Restore the corrected model and rerun the tests. All seven assertions should pass. This is an isolated unit-model demonstration, not a test of an external application.

Write tests for two editors in different projects, a viewer, an account without membership and a signed-out request. Test list, read and write operations. Check the database state before and after a denied operation: an error response alone does not prove the operation had no effect. Verify that valid changes persist after restarting the API. Test the case where a task ID belongs to another project and verify that no unrelated record is returned or changed. The supplied PostgreSQL integration suite must be executed in a separate disposable database; the local browser cannot establish real database or cookie behavior.

[ASSESSMENT:C07]

[ASSESSMENT:C08]

### L04-S02 — Review the complete local service

Test a successful sign-in, a rejected sign-in, allowed and denied project actions, invalid input, logout and expiration. The integration suite uses generated fictional credentials; do not enter your own passwords. After logout, verify a protected operation is denied. Check that a session expires even if the page still displays an earlier signed-in view. A server restart removes the reference's temporary sessions; task records remain stored in PostgreSQL. The local test suite uses a shortened lifetime so expiry is reproducible.

Review logs using an allowlist of safe fields such as a generated request identifier, HTTP status and duration. Do not record request bodies, credentials, raw cookies, session IDs, CSRF tokens, database connection strings or internal exception details. An operational log should help understand whether a request succeeded without exposing its secrets. Use generic client-facing error messages, keep diagnostics private and review configuration before starting a service. Keep dependency versions approved and patched. This classroom service is not a production identity platform.

**Checklist:** Every route is protected or explicitly public. Project membership is checked on every protected operation. Session expiration and logout invalidate access. Mutating requests require origin and token checks. Invalid bodies never change the stored records. The service runs on loopback, never connects to MORE's own database and uses fictional accounts only. The browser lab never executes arbitrary learner Node.js or SQL. Instructor-held tests and answer keys remain private.

[ASSESSMENT:P07]

[ASSESSMENT:P08]

## Guided laboratory — Add authentication and project membership

Use the standalone local project and the instructor-approved disposable PostgreSQL database named more_week20_lab. Do not reuse a shared database or real user account. The supplied setup script generates fictional credentials for test execution. The starter includes authentication wiring, schema and a membership function to complete. Implement the viewer/editor policy; keep validation, request verification and project-scoped SQL intact. Run the policy tests first, then provision reviewed pinned dependencies and run the actual HTTP/database integration tests. Compare the project list for Ari and Bo. Verify permitted reads and edits, rejected writes, logout, expiry, invalid bodies and unchanged records after denial. Record actual test output and any unexecuted checks.

[ASSESSMENT:L01]

## Break and repair

Repair three supplied local models: an access decision that checks identity without membership, a validation routine that accepts unapproved fields, and a session decision that ignores expiration. For each, run a fixed expected-denial assertion, explain the missing check, repair the function and rerun the same assertion. Do not test external accounts or systems, collect credentials or remove security checks to make the tests pass.

[ASSESSMENT:R01]

## Independent mastery demonstration

Design a fictional library project with two members and one nonmember. Specify reader and editor permissions, then implement and test the rules against fixed synthetic records. Demonstrate a permitted action, a denied action, an expired session and safe logout. Explain how the server establishes identity independently of a request body. Provide a short security review and note what a unit model does not establish about a real application.

[ASSESSMENT:T01]

## Weekly quiz — 10 points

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

## Major Project 05 — Database-backed application with verified access controls

Build on your Week 19 task/team API, preserving the earlier baseline. Integrate maintained password-hashing and session libraries, add fictional accounts and memberships through a new migration, and scope all task operations to authorized projects. Supply a documented permission matrix, read and write contracts, origin/token protection, validation, generic errors and bounded local configuration. Verify permitted and denied operations with two editors, a viewer and a nonmember; verify logout, expiration, restart persistence, transaction rollback and unchanged records following denials. Submit actual HTTP/database test evidence and a short review of remaining production requirements. Do not publish the service. If a required runtime or database is unavailable, report the project as incomplete rather than claiming a pass.

[ASSESSMENT:M01]

## Further reading

OWASP Password Storage, Authorization, Session Management and Cross-Site Request Forgery Prevention Cheat Sheets (cheatsheetseries.owasp.org). Express session middleware documentation (expressjs.com/en/resources/middleware/session/). The supplied source notes include direct links. Use reviewed maintained libraries and instructor-supervised local fixtures.
