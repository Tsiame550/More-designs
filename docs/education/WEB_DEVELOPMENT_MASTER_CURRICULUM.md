# Web Development: From First Principles to Full Stack
MORE Education | Master Curriculum v1.0 | 4 December 2026

## Course standard
### Purpose
Teach learners to understand, design, implement, test and explain accessible web applications. Begin with browser fundamentals and native technologies before frameworks. The audience is a complete beginner; the target is independent junior-level project capability, not a promise of employment.

### Duration and pacing
24 instructional weeks, approximately 8–12 hours per week (192–288 hours total). Four planned lessons each week, with flexible screen counts. Suggested allocation: 3–4 hours lessons and experiments, 2–3 hours guided lab, 2–3 hours independent practice/project, 1–2 hours feedback and review. Progress is mastery-based; learners may revisit material.

### Teaching method
Discover a familiar problem → explain the mechanism → define terms → visualize → experiment → build together → break and repair → build independently → assess and revisit. Apply these stages when useful, not as a rigid template. Define vocabulary before relying on it. Include deliberate retrieval of earlier concepts and a teach-back checkpoint.

### Technology sequence
HTML, CSS and native JavaScript; TypeScript, Vite and React; Node.js, Express and PostgreSQL; Git, testing, Docker and local/staging release. Use supported versions and locked dependencies verified at weekly authoring time. No paid service is required. Use local, fictional data and restricted execution. Hosting alternatives require approval.

### Assessment design
Each week: formative checkpoints with explanatory feedback, one guided lab, one repair challenge, 8–10 practice tasks, a ten-question quiz and a project milestone or independent task. Questions and rubric points will be authored with each package. Proposed weekly mastery threshold: 80%, with retries and remediation. Final grade weights and certificate conditions remain pending a separately approved assessment architecture.

### Integration status
Codex reports four preparation prototypes and a Studio foundation on web-development-preparation; no deployment or database changes. These are reported results, not independently audited. Keep course unpublished while DOM-connected execution limits, authenticated sync, trusted grading, project review, certificate rules and relevant Java staging checks remain outstanding.

## Volume 1 — Understanding the Web and HTML

### Week 01 — How the Internet and Web Work
**ID:** `webdev-w01`  
**Prerequisites:** None; basic file and browser use  
**Vocabulary:** Internet, network, packet, IP address, domain, DNS, URL, client, server, HTTP, HTTPS, resource, browser, hosting

- **webdev-w01-l01 · The connected world:** Distinguish a local network, the Internet and the Web; follow a message between two fictional devices.
- **webdev-w01-l02 · From a name to an address:** Explain URL parts, IP addresses, DNS resolution and caching using a fictional address; distinguish domain from a full URL.
- **webdev-w01-l03 · A conversation between programs:** Read a simplified HTTP request and response; interpret 200, 404 and 500; explain HTTPS as protected transport and not a guarantee of truthful content.
- **webdev-w01-l04 · From response to visible page:** Distinguish HTML structure, CSS presentation and JavaScript behavior; follow linked resources and inspect a local page with browser tools.

**Experiments:** Network route and DNS trace; request/response stage simulator; resource loading sequence (conceptual); inspect bundled local files (real browser).  
**Guided lab:** Open a provided local page and identify its address, HTML, CSS and image resources; use the Network panel with a supplied local fixture.  
**Break and repair:** A missing local image and a missing page: distinguish a resource 404 from a network failure.  
**Mastery evidence:** Draw and explain a complete website journey; identify each part of a URL and classify three responses.  
**Project milestone:** Plan a fictional business and its audience; submit a one-page content brief.  

### Week 02 — HTML from First Principles
**ID:** `webdev-w02`  
**Prerequisites:** Week 01: browser, file, resource  
**Vocabulary:** Markup, element, tag, attribute, nesting, document, doctype, heading, paragraph, link, list, relative path

- **webdev-w02-l01 · A document computers can understand:** Create an HTML file, explain opening and closing tags, text content and nesting; distinguish markup from programming.
- **webdev-w02-l02 · The anatomy of a page:** Build doctype, html, head, title, meta charset and body; distinguish browser-tab title from visible heading.
- **webdev-w02-l03 · Organize and connect information:** Use headings in logical order, paragraphs, emphasis, lists and anchors; explain relative paths and link destinations.
- **webdev-w02-l04 · Read and repair markup:** Use browser inspection to connect source with rendered elements; explain browser error recovery and validate document structure.

**Experiments:** HTML construction lab; source-to-preview mapping; nested element tree; relative-path navigator (real browser plus conceptual tree).  
**Guided lab:** Build a two-page business site with working relative navigation, a title and organized content.  
**Break and repair:** Repair incorrect nesting, missing closing tags and a broken relative link.  
**Mastery evidence:** Build a new page from a content outline; verify title, heading hierarchy, lists and links rather than exact markup.  
**Project milestone:** Create home and services pages using only HTML.  

### Week 03 — Semantic HTML, Images and Multimedia
**ID:** `webdev-w03`  
**Prerequisites:** Week 02: elements and links  
**Vocabulary:** Semantics, landmark, alternative text, caption, source, responsive image, intrinsic size, table header, transcript

- **webdev-w03-l01 · Give structure meaning:** Choose header, nav, main, section, article, aside and footer by purpose; distinguish semantic elements from generic div containers.
- **webdev-w03-l02 · Use images responsibly:** Explain src, alt, decorative images, figure and figcaption; use width and height and introduce picture/srcset with supplied assets.
- **webdev-w03-l03 · Sound and moving images:** Use audio and video controls, captions and transcripts; discuss media formats, bandwidth and permission to use assets.
- **webdev-w03-l04 · Present structured data:** Use caption, thead, tbody, th, scope and td; distinguish data tables from page layout; check landmarks in accessibility tools.

**Experiments:** Landmark explorer; meaningful alt-text comparison; image source selector; table header association lab (real browser).  
**Guided lab:** Build a service portfolio with local images, a captioned media fixture and a simple opening-hours table.  
**Break and repair:** Repair a meaningless landmark, missing alt text and ambiguous table headers.  
**Mastery evidence:** Choose elements for unfamiliar content and demonstrate keyboard-accessible navigation and appropriate image alternatives.  
**Project milestone:** Add a portfolio or gallery and a structured information page.  

### Week 04 — Forms, Accessibility and Website Structure
**ID:** `webdev-w04`  
**Prerequisites:** Weeks 02–03: semantic elements and attributes  
**Vocabulary:** Form, label, input, name, value, validation, required, focus, accessible name, GET, POST

- **webdev-w04-l01 · Collect information:** Connect labels and fields; explain name/value pairs; choose input types, textarea, select and button; use fieldset and legend.
- **webdev-w04-l02 · Form submission and constraints:** Explain GET and POST at a beginner level; observe fictional form data; use required and simple native constraints; explain server validation is still necessary.
- **webdev-w04-l03 · Make a page usable:** Practice keyboard order, focus, descriptive links, language and accessible names; use native controls before ARIA; check a screen-reader preview where available.
- **webdev-w04-l04 · Complete a multi-page website:** Plan navigation and content hierarchy; use reusable file organization; introduce local Git commits as a snapshot of changes.

**Experiments:** Form data explorer; native constraint laboratory; keyboard focus trace; semantic accessibility checker (actual DOM, manual checks).  
**Guided lab:** Create a contact form using a local no-send fixture, consistent navigation and accessible controls.  
**Break and repair:** Repair unlabeled fields, ambiguous links and unintended submit behavior.  
**Mastery evidence:** Demonstrate a usable form without a mouse, distinguish client and server validation, and explain successful submission data.  
**Project milestone:** Project 1: accessible multi-page business website; no real submission endpoint required.  

## Volume 2 — CSS and Professional Web Design

### Week 05 — CSS Fundamentals, Cascade and Box Model
**ID:** `webdev-w05`  
**Prerequisites:** Week 04: valid semantic HTML  
**Vocabulary:** Stylesheet, rule, selector, declaration, property, value, inheritance, cascade, specificity, content, padding, border, margin

- **webdev-w05-l01 · Give structure a visual identity:** Link an external stylesheet; use type, class and ID selectors, colors, font properties and reusable classes.
- **webdev-w05-l02 · Which rule wins?:** Explain source order, specificity, inheritance and the role of cascade origins/layers at an introductory level; avoid unnecessary !important.
- **webdev-w05-l03 · Every element has a box:** Measure width, height, padding, border and margin; compare content-box and border-box; introduce overflow and sizing units.
- **webdev-w05-l04 · Space and readability:** Use rem, percentages and max-width; introduce line height, spacing scales and consistent styles; inspect computed styles.

**Experiments:** Selector matching; cascade conflict explorer; actual box model measurements; typography comparison (real CSS).  
**Guided lab:** Style the Week 04 site using one stylesheet, a spacing scale and readable content width.  
**Break and repair:** Repair an overridden rule, unexpected width and overflowing text.  
**Mastery evidence:** Predict and verify computed styles and total element widths; style an unfamiliar component from requirements.  
**Project milestone:** Establish a visual identity for the business site.  

### Week 06 — Positioning, Flexbox and Grid
**ID:** `webdev-w06`  
**Prerequisites:** Week 05: box model and selectors  
**Vocabulary:** Normal flow, display, containing block, position, main axis, cross axis, flex item, grid track, gap

- **webdev-w06-l01 · Understand layout flow:** Compare block and inline behavior, normal flow, relative and absolute positioning, fixed and sticky; explain containing blocks and stacking basics.
- **webdev-w06-l02 · One-dimensional arrangement:** Use flex-direction, justify-content, align-items, gap, wrap and flex growth/shrink; identify the main and cross axes.
- **webdev-w06-l03 · Two-dimensional arrangement:** Use grid-template-columns, rows, gaps, fr, repeat, minmax and placement; compare Grid with Flexbox.
- **webdev-w06-l04 · Compose layouts:** Combine header, navigation, cards and footer; select layout tools by content requirements and test long text.

**Experiments:** Positioning lab; real Flexbox control panel; real Grid track builder; layout choice challenge.  
**Guided lab:** Build a responsive-ready header and card grid with actual CSS; inspect item dimensions.  
**Break and repair:** Repair an absolute-positioned layout that overlaps and a flex item that overflows.  
**Mastery evidence:** Recreate a new layout using appropriate flow, flex or grid; explain why each chosen tool fits.  
**Project milestone:** Build the business site's navigation and service-card layout.  

### Week 07 — Responsive Design and UI Design Principles
**ID:** `webdev-w07`  
**Prerequisites:** Week 06: layout and sizing  
**Vocabulary:** Viewport, breakpoint, media query, fluid layout, visual hierarchy, contrast, affordance, wireframe

- **webdev-w07-l01 · Design for different screens:** Explain viewport and device width; use mobile-first layouts, media queries, fluid sizes and responsive images.
- **webdev-w07-l02 · Make information easy to scan:** Apply hierarchy, alignment, proximity, whitespace and readable typography; select spacing and color roles deliberately.
- **webdev-w07-l03 · Accessible visual decisions:** Measure text contrast, provide visible focus and usable controls; avoid using color alone; consider zoom, content reflow and long labels.
- **webdev-w07-l04 · Review a design systematically:** Create a wireframe, implement it, compare before/after and test viewport widths; explain trade-offs rather than copy a screenshot.

**Experiments:** Real viewport simulator; breakpoint explorer; type-scale lab; contrast and hierarchy comparison.  
**Guided lab:** Build a landing page from a brief and test 360, 768 and 1440 CSS pixels plus zoom and long text.  
**Break and repair:** Repair horizontal scrolling, small controls and a weak visual hierarchy.  
**Mastery evidence:** Create a responsive page from a new wireframe; demonstrate readable content and keyboard use.  
**Project milestone:** Refine the business site for small and large screens.  

### Week 08 — Animations, Transitions, SVG and Design Systems
**ID:** `webdev-w08`  
**Prerequisites:** Weeks 05–07: CSS layout and design  
**Vocabulary:** Transform, transition, keyframe, easing, duration, SVG, viewBox, path, design token, component

- **webdev-w08-l01 · Communicate through motion:** Use transform, transition and keyframes; compare duration, delay and easing; support prefers-reduced-motion and avoid needless animation.
- **webdev-w08-l02 · Draw with code:** Explain SVG coordinate axes and viewBox; draw rectangles, circles, lines and simple paths; use fill, stroke and accessible labels.
- **webdev-w08-l03 · Make design reusable:** Define custom properties for colors, spacing and typography; create reusable buttons, cards and states; document variants.
- **webdev-w08-l04 · Integrate and evaluate:** Build purposeful micro-interactions and original SVG art; inspect rendering cost, focus and motion preferences.

**Experiments:** Easing graph/playback; actual CSS transition and keyframe lab; SVG coordinate studio; token switcher.  
**Guided lab:** Create a small component library and an original responsive SVG illustration for the site.  
**Break and repair:** Repair an animation that hides focus, an incorrectly scaled SVG and inconsistent tokens.  
**Mastery evidence:** Build an original animated component that works without motion and explain its design choices.  
**Project milestone:** Project 2: polished responsive business site with original design and accessible motion.  

## Volume 3 — JavaScript and Browser Programming

### Week 09 — JavaScript Fundamentals
**ID:** `webdev-w09`  
**Prerequisites:** Week 08: HTML/CSS; no programming assumed  
**Vocabulary:** Program, statement, expression, variable, constant, type, Boolean, condition, loop, console

- **webdev-w09-l01 · Give a page behavior:** Use console.log, expressions, let and const; distinguish JavaScript execution from HTML and CSS.
- **webdev-w09-l02 · Represent information:** Use strings, numbers, booleans, null and undefined; explain conversion, template literals, strict equality and common numeric edge cases.
- **webdev-w09-l03 · Make decisions:** Use comparisons, logical operators, if/else and switch where useful; trace branches and validate inputs.
- **webdev-w09-l04 · Repeat work:** Use for and while loops with bounded examples; trace variables and termination; introduce debugger and error types.

**Experiments:** Expression evaluator; variable trace; decision tree; bounded loop stepper (controlled execution).  
**Guided lab:** Implement fictional price-free inventory calculations and a text-based availability summary using provided data.  
**Break and repair:** Repair assignment versus comparison, string concatenation mistakes and an off-by-one loop.  
**Mastery evidence:** Predict outputs, explain types and implement a bounded conditional/loop solution without hints.  
**Project milestone:** Start a task or weather dashboard using hard-coded fixture data.  

### Week 10 — Functions, Arrays, Objects and Modules
**ID:** `webdev-w10`  
**Prerequisites:** Week 09: expressions, conditions, loops  
**Vocabulary:** Function, parameter, argument, return, scope, array, index, object, property, module

- **webdev-w10-l01 · Reuse behavior:** Define and call functions; distinguish parameters from arguments and return from console output; introduce arrow syntax and scope.
- **webdev-w10-l02 · Work with collections:** Use arrays, indexes, iteration, map, filter, find and reduce with simple examples; explain mutation and nonmutating alternatives.
- **webdev-w10-l03 · Model real information:** Use object properties, nested data, destructuring and spread; explain references and shallow copies; handle missing fields.
- **webdev-w10-l04 · Organize code:** Use named exports and imports in local modules; separate data from logic; test functions with representative edge cases.

**Experiments:** Function call trace; array transformation explorer; object reference diagram; module dependency view.  
**Guided lab:** Build and test dashboard filtering, sorting and summaries in separate modules.  
**Break and repair:** Repair missing returns, accidental mutation and incorrect imports.  
**Mastery evidence:** Write reusable functions for unfamiliar data with empty and boundary cases; explain reference behavior.  
**Project milestone:** Create reusable dashboard logic and data modules.  

### Week 11 — DOM, Events and Interactive Interfaces
**ID:** `webdev-w11`  
**Prerequisites:** Weeks 09–10: functions and data  
**Vocabulary:** Document Object Model, node, event, listener, target, propagation, state, render

- **webdev-w11-l01 · See the browser's document:** Connect HTML to the DOM tree; use querySelector and safe textContent updates; create and remove elements.
- **webdev-w11-l02 · Respond to actions:** Use addEventListener, click, input and submit; explain event objects, preventDefault and event propagation.
- **webdev-w11-l03 · Keep interface and data in agreement:** Define application state; update data then render; build accessible status feedback; introduce event delegation.
- **webdev-w11-l04 · Build a complete small interface:** Implement form handling, filtering and empty states; use DevTools to debug event and rendering problems.

**Experiments:** DOM tree and selection; event propagation trace; state-to-view lab; interactive bug repair (real isolated DOM runtime required).  
**Guided lab:** Build an accessible task list with add, complete, filter and delete operations using fictional tasks.  
**Break and repair:** Repair stale state, duplicate listeners and accidental markup injection using textContent.  
**Mastery evidence:** Implement a new interaction from requirements and demonstrate behavior by keyboard and automated DOM tests.  
**Project milestone:** Connect dashboard logic to an interactive interface.  

### Week 12 — Asynchronous JavaScript, Fetch, APIs and Browser Storage
**ID:** `webdev-w12`  
**Prerequisites:** Week 11: DOM and events; Week 01: HTTP  
**Vocabulary:** Asynchronous, promise, await, JSON, API, request, response, storage, origin, error state

- **webdev-w12-l01 · Work that finishes later:** Explain synchronous versus asynchronous work, promises, async/await and a simplified event loop; distinguish waiting from blocking.
- **webdev-w12-l02 · Ask for data:** Use fetch with bundled/mock responses, JSON parsing and response.ok; explain HTTP errors, network failures and same-origin/CORS concepts.
- **webdev-w12-l03 · Handle real application states:** Build loading, success, empty and error views; introduce cancellation and stale-response prevention; test deterministic fixtures.
- **webdev-w12-l04 · Remember non-sensitive preferences:** Use localStorage for small non-sensitive data, JSON serialization and versioned defaults; explain storage limits and privacy; avoid storing secrets.

**Experiments:** Promise timeline; fixture API request explorer; loading/error state machine; storage lifecycle lab.  
**Guided lab:** Build a dashboard using simulated weather data or a task API fixture; persist non-sensitive preferences.  
**Break and repair:** Repair missing await, unhandled HTTP errors and corrupted saved JSON.  
**Mastery evidence:** Demonstrate loading, error recovery and safe storage behavior using a controlled offline test fixture.  
**Project milestone:** Project 3: accessible interactive dashboard with tested async states.  

## Volume 4 — Modern Front-End Engineering

### Week 13 — TypeScript and Modern Development Tools
**ID:** `webdev-w13`  
**Prerequisites:** Weeks 09–12: JavaScript modules and async  
**Vocabulary:** Type annotation, union, narrowing, interface, generic, compiler, package, dependency, lockfile, bundler, lint

- **webdev-w13-l01 · Catch mistakes earlier:** Compare runtime JavaScript and compile-time TypeScript; use inference and explicit types; explain no runtime guarantee for external data.
- **webdev-w13-l02 · Describe data accurately:** Use object types, interfaces, optional fields, unions and narrowing; introduce generic functions and type-safe collections.
- **webdev-w13-l03 · Manage a modern project:** Explain npm, package.json, lockfiles, scripts and dependencies; use approved local templates; introduce Vite and version control hygiene.
- **webdev-w13-l04 · Verify data and builds:** Validate unknown inputs at runtime, avoid unnecessary any, run type-check and lint scripts, distinguish dev server from production build.

**Experiments:** Type narrowing trace; compiler error repair; package/build pipeline; runtime validation workbench.  
**Guided lab:** Convert dashboard data and functions to TypeScript and run reproducible build/type checks.  
**Break and repair:** Repair mismatched types, unsafe assumptions about JSON and broken imports.  
**Mastery evidence:** Implement a typed transformation and validate external data; explain compiler versus runtime errors.  
**Project milestone:** Prepare a typed project base for React.  

### Week 14 — React, JSX, Components and Props
**ID:** `webdev-w14`  
**Prerequisites:** Week 13: typed functions, objects, modules  
**Vocabulary:** Component, JSX, prop, render, composition, key, one-way data flow

- **webdev-w14-l01 · Break a page into pieces:** Explain reusable components and declarative rendering; create a React project from an approved template.
- **webdev-w14-l02 · Write JSX:** Explain expressions in JSX, attributes, fragments and conditional rendering; compare JSX with HTML and generated elements.
- **webdev-w14-l03 · Pass information downward:** Use typed props and children; compose components; render arrays with stable keys; avoid mutating props.
- **webdev-w14-l04 · Organize reusable interfaces:** Build a component hierarchy, use semantic HTML and CSS, separate display from data logic and inspect component relationships.

**Experiments:** Component tree; props flow; JSX-to-render preview; stable-key list demo (actual React when supported).  
**Guided lab:** Build a static React dashboard with typed components, cards and lists from fixture data.  
**Break and repair:** Repair incorrect JSX, missing keys and prop mutation.  
**Mastery evidence:** Build a new reusable component with typed props and meaningful empty-state rendering.  
**Project milestone:** Create the dashboard component library and shell.  

### Week 15 — State, Hooks, Forms and Routing
**ID:** `webdev-w15`  
**Prerequisites:** Week 14: React component composition  
**Vocabulary:** State, hook, controlled input, effect, dependency, cleanup, route, parameter

- **webdev-w15-l01 · Change the interface:** Use useState, immutable updates and functional updates; explain render snapshots and lifting shared state.
- **webdev-w15-l02 · Handle forms and interactions:** Use controlled inputs, form validation and accessible messages; derive values rather than duplicate state.
- **webdev-w15-l03 · Synchronize with external work:** Introduce useEffect only for synchronization with external systems; explain dependencies, cleanup and avoiding unnecessary effects.
- **webdev-w15-l04 · Navigate an application:** Use a supported router, route parameters, links, not-found views and navigation; explain client routing and server fallback.

**Experiments:** State update trace; form state lab; effect lifecycle explorer; route matcher.  
**Guided lab:** Build dashboard filtering, editing and detail routes using local fixtures.  
**Break and repair:** Repair stale state updates, missing cleanup and broken navigation.  
**Mastery evidence:** Implement a multi-view interaction with validated input and correct state updates; explain effect decisions.  
**Project milestone:** Add dashboard workflows and routes.  

### Week 16 — Application Architecture, Testing and Performance
**ID:** `webdev-w16`  
**Prerequisites:** Weeks 13–15: typed React, state, routes  
**Vocabulary:** Concern, integration test, component test, accessibility tree, bundle, profiling, memoization

- **webdev-w16-l01 · Organize a growing app:** Separate UI, application logic and data access; define component contracts; compare local and shared state and avoid needless global state.
- **webdev-w16-l02 · Test behavior:** Write tests for rendered behavior and user actions using a supported testing stack; use deterministic fixtures and meaningful assertions.
- **webdev-w16-l03 · Measure before optimizing:** Inspect browser performance and bundle sizes; explain unnecessary renders, lazy loading and memoization as measured choices.
- **webdev-w16-l04 · Review and ship a front end:** Check accessibility, responsive behavior, error states, build output and peer feedback; document known limitations.

**Experiments:** Component dependency map; test case runner; render count/profiler model; accessibility review lab.  
**Guided lab:** Add behavior tests, responsive checks and a performance measurement to the React dashboard.  
**Break and repair:** Repair inaccessible controls, a brittle test and unnecessary repeated work.  
**Mastery evidence:** Demonstrate reproducible tests and explain an evidence-based performance decision.  
**Project milestone:** Project 4: tested, accessible React dashboard.  

## Volume 5 — Backend and Database Engineering

### Week 17 — Node.js and Server Fundamentals
**ID:** `webdev-w17`  
**Prerequisites:** Weeks 09–13: JavaScript, modules, async, HTTP  
**Vocabulary:** Runtime, process, port, environment variable, server, request handler, event loop, filesystem

- **webdev-w17-l01 · JavaScript outside a browser:** Compare browser and Node.js capabilities; run local scripts; explain runtime, process and working directory.
- **webdev-w17-l02 · A local server:** Create a minimal HTTP server on loopback; read method/path and return a response; explain ports and request lifecycle.
- **webdev-w17-l03 · Read and write information:** Use approved fixture files and asynchronous filesystem operations; handle errors and explain why blocking work affects responsiveness.
- **webdev-w17-l04 · Configure and test a service:** Read non-secret environment configuration, validate settings, use structured logging and controlled shutdown; test local requests.

**Experiments:** Runtime comparison; local HTTP trace; async file operation explorer; request handler test (isolated local runner).  
**Guided lab:** Create a small local JSON service using fictional records and controlled fixtures.  
**Break and repair:** Repair a hanging handler, invalid JSON response and missing configuration.  
**Mastery evidence:** Return correct responses for known and unknown routes and explain async file operations.  
**Project milestone:** Start a local task/team backend with in-memory data.  

### Week 18 — Express, REST APIs and Middleware
**ID:** `webdev-w18`  
**Prerequisites:** Week 17: local server and HTTP  
**Vocabulary:** Route, resource, REST, middleware, controller, service, DTO, pagination, error handler

- **webdev-w18-l01 · Routes and resources:** Map GET, POST, PUT/PATCH and DELETE to resource operations; choose appropriate status codes and explain idempotence at a basic level.
- **webdev-w18-l02 · Process a request in stages:** Introduce Express routing, JSON parsing and middleware; trace order, next and errors; keep request handlers small.
- **webdev-w18-l03 · Validate and structure an API:** Check incoming data, separate controllers and services, provide consistent error responses and pagination with stable ordering.
- **webdev-w18-l04 · Test the API contract:** Write local request tests, document routes and examples using OpenAPI concepts; handle unknown routes and invalid input.

**Experiments:** Route matcher; middleware pipeline; validation gate; API response inspector (local test harness).  
**Guided lab:** Implement and test CRUD routes for fictional tasks with validation and paging.  
**Break and repair:** Repair a missing response, incorrect status code and inconsistent error handling.  
**Mastery evidence:** Implement an unfamiliar resource route with tests for valid and invalid input.  
**Project milestone:** Create documented task/team API routes.  

### Week 19 — PostgreSQL and Database Integration
**ID:** `webdev-w19`  
**Prerequisites:** Week 18: API layers; basic JS data  
**Vocabulary:** Table, row, column, primary key, foreign key, relation, SQL, constraint, transaction, repository, pool

- **webdev-w19-l01 · Model stored information:** Design related tables, choose keys and constraints, explain normalization using fictional tasks and projects.
- **webdev-w19-l02 · Ask and modify data:** Use SELECT, WHERE, JOIN, GROUP BY, INSERT, UPDATE and DELETE against isolated seeded data; explain ordering and indexes.
- **webdev-w19-l03 · Connect the server:** Use a maintained PostgreSQL driver, parameterized queries, connection pooling and repository methods; never construct SQL from untrusted text.
- **webdev-w19-l04 · Keep related changes consistent:** Explain transactions and rollback; add migrations and seed fixtures; verify database behavior and restart persistence.

**Experiments:** Relationship explorer; read-only query fixture lab; parameter binding diagram; transaction rollback simulator.  
**Guided lab:** Connect API to a disposable PostgreSQL database and test constraints and persistence.  
**Break and repair:** Repair incorrect relationships, missing validation and incomplete transaction handling in supplied local code.  
**Mastery evidence:** Implement a repository operation with parameterized inputs and tests of rollback and constraints.  
**Project milestone:** Replace in-memory task data with a database.  

### Week 20 — Authentication, Authorization and Secure Applications
**ID:** `webdev-w20`  
**Prerequisites:** Weeks 18–19: APIs and database  
**Vocabulary:** Identity, authentication, authorization, session, cookie, password hash, permission, CSRF, least privilege

- **webdev-w20-l01 · Understand identity and access:** Distinguish authentication and authorization; design permission rules for fictional users and projects; deny by default.
- **webdev-w20-l02 · Use established authentication tools:** Explain salted password hashing and session lifecycle; use an approved maintained library and supplied local accounts; avoid custom crypto and real credentials.
- **webdev-w20-l03 · Protect application data:** Teach secure cookie attributes, CSRF prevention, safe output handling, parameterized queries and server-side authorization; JWT trade-offs conceptually.
- **webdev-w20-l04 · Verify security behavior:** Test permitted and denied actions, logout, expiration and invalid input with synthetic accounts; review logs and configuration without exposing secrets.

**Experiments:** Identity/permission matrix; session lifecycle diagram; defensive validation and access-rule test workbench (authorized local fixtures only).  
**Guided lab:** Integrate a supplied local authentication starter and enforce project membership on server operations.  
**Break and repair:** Repair missing permission checks in a toy application; verify denial with tests, not against external systems.  
**Mastery evidence:** Explain identity vs permission; demonstrate isolation between fictional accounts and safe logout.  
**Project milestone:** Project 5: database-backed application with verified access controls.  

## Volume 6 — Full-Stack Software Development

### Week 21 — Connecting Frontend and Backend
**ID:** `webdev-w21`  
**Prerequisites:** Weeks 16 and 20: React client and protected API  
**Vocabulary:** Contract, API client, session state, cache, optimistic update, consistency, origin

- **webdev-w21-l01 · Connect the layers:** Define typed API request/response contracts; configure the local API base URL; handle same-origin setups and explicit allowed origins.
- **webdev-w21-l02 · Manage authenticated UI:** Use supplied session mechanisms; implement loading and signed-out views; enforce permissions on server, not merely hidden UI buttons.
- **webdev-w21-l03 · Manage data changes:** Read and update server data; explain cache invalidation, retry and stale responses; compare confirmed and optimistic updates with rollback.
- **webdev-w21-l04 · Build end-to-end workflows:** Connect routes, forms, validation errors and database records; test across frontend and API with synthetic accounts.

**Experiments:** Request trace across layers; session state visualizer; stale response and rollback explorer; workflow runner.  
**Guided lab:** Connect React dashboard to the task/team API; demonstrate create, edit and reload with persistence.  
**Break and repair:** Repair mismatch between API shape and UI, stale cache and incorrect error messages.  
**Mastery evidence:** Implement an unfamiliar end-to-end workflow and verify correct persistence and permission checks.  
**Project milestone:** Integrate the front end and back end into one application.  

### Week 22 — Testing, Accessibility and Production Quality
**ID:** `webdev-w22`  
**Prerequisites:** Week 21: complete local full stack  
**Vocabulary:** Unit test, integration test, end-to-end test, fixture, regression, accessibility audit, performance budget

- **webdev-w22-l01 · Build a test strategy:** Choose unit, component, integration and end-to-end tests based on risks; use reproducible fixtures and meaningful assertions.
- **webdev-w22-l02 · Verify complete user journeys:** Test success and failure, invalid inputs, empty states and access control with local synthetic data; record actual evidence.
- **webdev-w22-l03 · Assess usability and accessibility:** Use automated checks plus keyboard, focus, zoom, contrast and screen-reader review; explain why automation is incomplete.
- **webdev-w22-l04 · Measure reliability:** Inspect performance, error logs and resource use; define budgets and known limitations; review dependency versions and security advisories before release.

**Experiments:** Test matrix; failure state explorer; accessibility review panel; performance trace viewer.  
**Guided lab:** Run an end-to-end test suite and perform a manual accessibility review of the integrated app.  
**Break and repair:** Repair a regression identified by a failing test and document the root cause.  
**Mastery evidence:** Present actual test evidence, accessible workflow and measured performance baseline; identify remaining gaps.  
**Project milestone:** Improve and harden the integrated application.  

### Week 23 — Git, Docker, Deployment and Monitoring
**ID:** `webdev-w23`  
**Prerequisites:** Week 22: tests and integrated app; Git bridge from Week 04  
**Vocabulary:** Commit, branch, merge, pull request, build artifact, image, container, deployment, migration, monitoring

- **webdev-w23-l01 · Collaborate safely:** Use Git branches, meaningful commits, review and conflict resolution in a disposable repository; exclude secrets and generated files.
- **webdev-w23-l02 · Package reproducibly:** Explain Docker images and containers, build context, Dockerfile and environment configuration; use non-root runtime and approved base images.
- **webdev-w23-l03 · Prepare a release:** Use a staging environment or approved local equivalent; run migrations and smoke tests, protect secrets, plan backup and rollback; verify hosting terms before choosing a provider.
- **webdev-w23-l04 · Observe the running service:** Use health checks, logs and basic metrics without sensitive data; diagnose fixture failures and document recovery procedures.

**Experiments:** Git history simulator; build/container explorer; release checklist; health and log trace (actual local build if available).  
**Guided lab:** Package and run the application locally or in approved staging; verify health and restore a test backup.  
**Break and repair:** Repair a failed build or missing setting using controlled logs; rehearse rollback.  
**Mastery evidence:** Demonstrate a reproducible build, deployment evidence and recovery plan; no paid account or public exposure required.  
**Project milestone:** Prepare a tested release candidate and operations notes.  

### Week 24 — Capstone Project and Career Preparation
**ID:** `webdev-w24`  
**Prerequisites:** Weeks 01–23; verified volume milestones  
**Vocabulary:** Requirement, user story, acceptance criterion, scope, milestone, portfolio, demo, retrospective

- **webdev-w24-l01 · Plan and scope:** Choose an original app or extend the course project with independently designed features; define user stories, acceptance tests, data model and release risks.
- **webdev-w24-l02 · Build and review:** Implement frontend, API and database changes; document design decisions, test results, accessibility and safe authorization; conduct peer review.
- **webdev-w24-l03 · Demonstrate evidence:** Present a reproducible build, README, API documentation, test results, meaningful Git history and five-minute demonstration; distinguish local and hosted evidence.
- **webdev-w24-l04 · Prepare for further learning:** Practice explaining browser, CSS, JavaScript, React, API and database concepts; solve debugging tasks; create an honest portfolio and learning plan.

**Experiments:** Scope prioritizer; architecture review; evidence checklist; interview/debugging practice cards.  
**Guided lab:** Complete capstone integration and a mock technical interview; review another fictional or consenting learner project using a rubric.  
**Break and repair:** Fix one independently identified defect and show before/after regression evidence.  
**Mastery evidence:** Defend design decisions, demonstrate an original working feature, explain failure handling and submit reproducible verification evidence.  
**Project milestone:** Project 6: independently assessed full-stack capstone; approved local/staging demo accepted if hosting is unavailable.  

## Implementation and release contracts
### Course evidence
Six volume projects: HTML business site; responsive designed site; vanilla JavaScript dashboard; React dashboard; database-backed application with accounts; independent full-stack capstone. Weeks 01–08 evolve the same site. Weeks 09–16 evolve a dashboard; a task/team dashboard is the recommended continuity option. Weather dashboards may use fixture data; a task/team backend can be introduced separately. Weeks 17–24 evolve the full-stack application.

### Project review
Judge objective behavior, accessibility, maintainability, independent reasoning and documented decisions. Accept multiple valid solutions. Creative design is rubric-reviewed rather than scored by screenshot similarity alone. Each major project must have a brief, starter assets where needed, examples, submission criteria, feedback and revision path. Capstone requires original work, frontend, API, relational database, server-side access controls, automated tests, README, meaningful commits and a demonstration. Coverage thresholds and grade weights await separate approval.

### Experiment contracts
Use conceptual simulations for invisible mechanisms; actual browser rendering for HTML/CSS; restricted DOM runtime for JavaScript; supported isolated workers for package builds, servers and SQL. Each tool has an objective, exact placement, accessible controls, state, reset, prediction and feedback where appropriate. Mark unavailable execution capabilities as blockers; never simulate a real result and call it verified.

### Weekly package contract
Provide student lesson Markdown and editable Word edition; stable course/week/lesson/screen/activity IDs; visual assets, placement manifest, runnable examples and experiment source, starter files, public assessment records, private answers and rubrics, automated tests and implementation guide. Validate package integrity and preserve content. Use a stable namespace such as webdev-w01-l01; actual screen and activity IDs are assigned by each approved package.

### Release gates
Require independent assessment verification, account-scoped progress/drafts, controlled code execution and recovery, private answer assets, protected readiness checks, staging enrollment and review, verified completion, keyboard and assistive technology checks, and regression coverage. Verify actual DOM isolation before Weeks 11–12 are opened. Verify framework runners before Weeks 13–16 and backend/database workers before Weeks 17–24. Keep Java remediation separate.

### Approval and next task
The 24-week sequence is the agreed direction; this document proposes detailed objectives, labs, project scope, IDs and pacing. It does not grant production approval, finalize grading weights, or authorize independent lesson writing. Codex should store the Markdown under docs/education/WEB_DEVELOPMENT_MASTER_CURRICULUM.md, map its preparation tooling to the plan, report blockers and wait for the approved Week 01 package.
