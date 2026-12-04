# Web Development execution security

## Local preparation harness

The harness binds to the IPv4 loopback address. Prototype code lives under `src/private`, which the normal application static guard and Vite private-path rules exclude. The published catalog remains the existing Java catalog. Use this harness for disposable examples.

HTML is parsed in an inert template. The preview uses a small allowlist of elements and attributes, plus data images in explicitly supported formats. Reconstruction excludes scripts, inline handlers, embedded documents, active links and forms. Input and nesting are bounded. The frame has an opaque origin with an empty sandbox permissions list. Its policy denies external loads and allows inline CSS and restricted data image usage.

JavaScript executes in a disposable worker created by a sandboxed, opaque-origin host frame. The host has a nonce for its fixed bridge and uses restrictive content rules. The worker inherits the host policy. A fresh message port carries the source and is scoped to its run. Only bounded text is displayed. The worker has a one-second time window. Stop or a subsequent run removes the host and closes the channel. Console messages are untrusted practice output.

Tested restrictions and viewport results are recorded in the preparation report. This prototype does not enforce a hard memory limit or support DOM access from JavaScript. It has no production origin, identity, server-side grading or backend execution. Browser process isolation and protection against all resource exhaustion scenarios require separate verification.

## Production release requirements

Use a dedicated, credential-free execution site with response-header policies and disposable browser processes for DOM-connected learner JavaScript. Keep the application cookies and credentials on the application site. Disable outbound network access by default at the runner boundary and supply cross-origin lesson fixtures through controlled interfaces. Limit time, memory, output, storage and concurrency. Terminate the complete process on timeout. Verify origin, capabilities, message schema, run identity, network policy and recovery on supported browsers.

Run backend code and SQL in separate resource-limited workers with disposable fixtures and no access to production databases, internal services or host files. Keep hidden tests and rubrics outside the learner process. Authenticate grading results as server-owned records. Bind grading to the submitted snapshot and grader revision. Verify deployment artifact and access-control boundaries before enabling enrollment.
