# Week 23 — Git, Docker, Deployment and Monitoring

MORE Education | Volume VI — Full-Stack Software Development

Prerequisite: Week 22. All practical work uses disposable local copies and fictional data. No public deployment is required.

Learning outcomes: collaborate with Git, explain and demonstrate repeatable packaging, collect release and recovery evidence, diagnose health and monitoring failures.


## Commit history and branches — webdev-w23-l01-s01

When we finished Week 22, the task/team application had tests. Imagine two developers improving it at the same time. If both replace the same file without a shared history, one person's work may disappear. Git keeps a history of selected changes so we can review and combine work.

A repository is a folder with a tracked history. A commit is a recorded snapshot of the selected files, with a message and a unique identifier. The working tree is the current files on your computer. The staging area holds changes you have selected for the next commit. Saving a file is not the same as committing it.

A branch is a movable name that points to a commit. Creating a branch does not duplicate the whole project. New commits advance the current branch. For example, main can stay at commit B while feature advances to commit D. A merge combines histories. A pull request is a request for other developers to review changes before merging; it is a collaboration feature provided by a hosting service, not a Git command.

Example: Ari improves the task form on feature/form; Bo works on the dashboard. Each commits a small, tested change. Their reviewer compares the changes with main before accepting them.

A secret is information that must remain private, such as a database password. A .gitignore file tells Git which untracked files to ignore. It does not remove a file already tracked or erase its history. Never commit real credentials, even to a private repository. If a real credential was committed, tell the responsible maintainer and rotate it; deleting the file alone is not enough.

![Working tree: Edit the file; Staging area: Select change; Commit: Record snapshot; Branch: Advance pointer](../assets/webdev-w23-l01-s01.svg)

**P01 · What is the difference between saving a file and committing it?**

**P02 · Does adding a tracked secret to .gitignore remove it from Git history?**


## Review and resolve a conflict — webdev-w23-l01-s02

A conflict occurs when Git cannot safely combine changes automatically. For example, two branches change the same line from “Tasks” to different words. Git stops and marks the conflicting region. It does not know which text best matches the product requirements.

Read both versions, decide the intended result, remove the conflict markers, test and stage the resolved file. Complete the merge only after review. Never use a command that discards another developer's work just to remove a conflict. If the intended result is unclear, ask the author. A clean working tree means there are no pending tracked changes or untracked files reported by Git status; it does not prove the software is correct.

In an instructor-approved disposable repository, use the following sequence. The supplied Git lab creates a separate temporary repository and deliberately changes a harmless text file on both branches. It never edits MORE.

```sh
git status
git switch -c feature/title
# Edit title.txt in the disposable repository
git add title.txt
git diff --cached
git commit -m "Clarify task title"
git switch main
# Merge only after reviewing and testing
git merge feature/title
```

A review should check whether the changes meet the requirement, preserve earlier behavior, contain tests and omit secrets. A commit hash identifies a particular commit, not a guarantee of quality. Record the hash alongside test evidence.

Experiment E01: move the feature branch, diverge main, attempt a merge and resolve the simulated conflict. Compare the simulation with the real disposable Git lab.

![Common commit A: Shared base; Main B / Feature C: Different title edits; Conflict: Read both versions; Merge D: Review and test](../assets/webdev-w23-l01-s02.svg)

**P03 · Why does Git stop during a conflicting merge?**

**P04 · What should happen after editing the conflicting file and before committing the merge?**


## Images, containers and build context — webdev-w23-l02-s01

The application works on Ari's laptop, but Bo has a different operating system and runtime. Packaging reduces differences between environments. A build artifact is an output prepared from source code, such as a compiled React bundle. It is not necessarily a container.

An image is a packaged set of files and instructions used to start a container. A container is a running or stopped instance created from an image, with its own writable layer and process environment. Many containers can start from the same image. Containers share the host operating system kernel; they are not complete virtual machines. Isolation helps, but does not replace access control or secure configuration.

A Dockerfile is a text recipe for building an image. The build context is the set of files available to the build process. A .dockerignore file excludes unnecessary or sensitive files from that context. Do not send a real .env file, database backup or Git history into the build. A base image provides the starting filesystem and runtime. Pin an instructor-approved, patched base image by digest (a content identifier), not just a changing tag.

A reproducible build means we record and control inputs, including the source commit, base image digest, dependency lockfile and build command. A lockfile records resolved dependency versions. Use npm ci for a Node application with a reviewed package-lock.json. Pinning inputs improves repeatability but does not automatically guarantee identical bytes: timestamps, platform and build tooling can also matter.

A volume is storage managed separately from a container's writable layer. Removing a container must not be confused with removing a volume. The task database needs deliberate persistent storage and backups.

![Source + lockfile: Build context; Dockerfile + base: Build recipe; Image: Packaged runtime; Container A / B: Separate instances](../assets/webdev-w23-l02-s01.svg)

**P05 · What is the difference between an image and a container?**

**P06 · Why pin a base image digest?**


## Run with controlled configuration — webdev-w23-l02-s02

An environment variable is a named value supplied to a running process, for example PORT=8080. Configuration can differ between environments without changing the program. A secret belongs in an approved runtime secret mechanism, never in a Dockerfile, image layer or public source. A non-root user is an account without root's administrative privileges; use it to reduce the impact of a defect.

This week's starter is a dependency-free Node.js health service, not the full task/team app. Its Dockerfile requires an approved base image supplied at build time. It starts as the node user provided by the approved official Node base. The full app must use its actual lockfiles, React build steps and approved database configuration; do not replace it with this sample.

```sh
# Set APPROVED_NODE_IMAGE to the instructor's digest reference
docker build --build-arg NODE_IMAGE="$APPROVED_NODE_IMAGE" -t more-week23:local .
docker run --name more-week23-lab --rm -p 127.0.0.1:18080:8080 -e PORT=8080 more-week23:local
```

Run these in a POSIX shell from starter/ only after approval; PowerShell users set the environment variable using $env:APPROVED_NODE_IMAGE and use that variable in the build argument. Binding to 127.0.0.1 limits the published port to the local host. The service listens inside the container on port 8080. The host port 18080 forwards to it. An exposed port in a Dockerfile is documentation, not publication by itself.

Open http://127.0.0.1:18080/health in a browser. Stop only your named lab container with docker stop more-week23-lab in another terminal. Do not mount the Docker socket, use privileged mode or publish to all interfaces.

Experiment E02: select build inputs, set the runtime user and port mapping, then build and run a simulated container. The browser never executes Docker.

**P07 · Why should the runtime use a non-root account?**

**P08 · In 127.0.0.1:18080:8080, which port is on the host?**


## Release preparation and evidence gates — webdev-w23-l03-s01

Deployment means placing a built application into an environment where it can run. A development environment is used to change software. A staging environment resembles the intended release environment and allows verification before real users are affected. Production is the environment serving real users. For this course, an approved local staging equivalent is sufficient; no payment, public account or live deployment is required.

A release candidate is a particular build being evaluated for release. A migration is a controlled change to the database structure, such as adding a task column. A backup is a recoverable copy of data. A restore uses that copy to recreate data in a separate destination. A smoke test is a small check that the most important behavior works after a change, such as loading health and creating a fictional task.

Before a release, identify the exact commit and build, run tests, review dependencies and configuration, verify the environment is disposable, prepare a backup, rehearse restore and review migration compatibility. Apply the approved migrations to staging, start the candidate and run smoke tests. A green health response is only one check; it does not prove that authorization or persistence works.

Record evidence, not just checkmarks: the command used, exit result, environment, version, date and observations. Check the hosting provider's current terms and costs with an instructor before choosing any provider. This course does not assume a free tier will remain available.

Experiment E03: mark each evidence gate as present or missing and inspect why a candidate remains blocked. The browser simulates the decision; it cannot confirm your real build, database or backup.

![Candidate: Commit + build; Staging: Backup + migration; Smoke tests: Check critical paths; Decision: Approve or block](../assets/webdev-w23-l03-s01.svg)

**P09 · Why do we rehearse a restore before applying migrations?**

**P10 · Does a green health response prove a release is ready?**


## Rollback and database compatibility — webdev-w23-l03-s02

A rollback returns the application to a previously approved version when a release fails. The old application may not work with the new database structure. For example, version 1 reads the column title; version 2 removes it and uses name. Starting version 1 again will fail if title no longer exists.

A backward-compatible change allows the older version to continue working during a transition. One approach is to add a new column while retaining the old one, migrate and validate data, update the application, then remove the obsolete column only in a later approved release. Changes to live data need their own migration plan and review. Do not simply reverse a destructive migration or restore over a live database: either action may lose newer records.

A recovery plan explains what failed, who is allowed to act, which version is safe to start, what happens to database data and which tests prove recovery. If rollback compatibility is unknown, stop the release and consult the instructor. A restore rehearsal should always use a separate disposable database and never overwrite the original. Record the record count and a known fixture before and after restoring.

Example: version 2 fails its readiness check. In a local exercise, stop version 2. If the database remains compatible, start the previously tested version 1 and run the smoke checks again. If not, keep the release blocked and rehearse a compatible recovery against an isolated copy. Do not expose the failed service publicly.

Practice: write a one-page rollback plan for the Reading project, including the previous image identifier and the evidence that its database contract remains compatible.

![Version 1: Reads title; Add name: Keep title; Version 2: Validate transition; Later release: Remove only after review](../assets/webdev-w23-l03-s02.svg)

**P11 · Why can application rollback fail after a migration?**

**P12 · Where should you rehearse a database restore?**


## Health checks, logs and metrics — webdev-w23-l04-s01

Monitoring means repeatedly observing a running service to understand its condition. A health check is a small request or command that reports whether a service is functioning for a specific purpose. A liveness check asks whether the process is running and responsive. A readiness check asks whether it is prepared to receive its expected workload. A database-dependent API may be alive but not ready if its database cannot be reached.

A log is a record of an event. A structured log uses named fields, such as time, level, event and requestId. A request ID is an identifier used to connect events belonging to one request. A metric is a measured number recorded over time, such as response duration or the count of failed requests. An alert is a signal that a measured condition needs attention. Never log credentials, cookies, private request bodies or raw database connection strings.

An HTTP response with status 200 normally indicates success; 503 means a service is temporarily unavailable. The starter health service demonstrates 200 for /health and either 200 or 503 for /ready according to a fictional configuration flag. It does not probe PostgreSQL. A real readiness check should use a bounded dependency check and avoid leaking internal details.

Consider ten requests, of which two failed. The error rate is 2 / 10 × 100 = 20%. A small sample is not proof of the service's long-term reliability. If there are no requests, the rate is unknown, not zero. Record the time window and sample count. Use the actual Week 22 performance baseline rather than inventing a production target.

![Request ID R7: Incoming request; API log: Status + duration; Dependency check: Ready / unavailable; Metrics: Count + error rate](../assets/webdev-w23-l04-s01.svg)

**P13 · Can a process be alive but not ready? Give an example.**

**P14 · If 3 of 20 requests fail, what is the error rate?**


## Diagnose, recover and record — webdev-w23-l04-s02

Diagnosis means using evidence to identify why a problem happened. Begin with what users observe, then inspect health and recent structured logs. Compare the failing version with the last known good version. Change one suspected cause at a time, retest and document the result. Do not make random changes until an error disappears.

A controlled local example: /health returns 200, /ready returns 503 and the fixture log contains CONFIG_NOT_READY. This means the process is responding, but its simulated readiness setting is false. Inspect the approved configuration. Correct the fictional READY setting, restart only the lab service and repeat both health requests. Record the before and after statuses. In the full application, identify the actual failing dependency; changing the sample flag cannot repair a real database outage.

An incident is an event that disrupts expected service. An operations note should record the symptom, start time, affected version, evidence, action, result and prevention idea. Never paste secrets into reports. A passing check after a repair is useful, but repeat the critical user journey to check for regressions.

Experiment E04: select healthy, unavailable dependency or slow-response fixture. Read the simulated health statuses and sanitized log; calculate the error rate and select the appropriate next action. Repair only the selected scenario and compare the before and after evidence. All metrics are fictional, not collected from MORE.

Before approving the week, demonstrate your release candidate to an instructor. Show actual tests, Git history, local or staging build evidence, recovery rehearsal and accessible critical workflow. If Docker or PostgreSQL is unavailable, report the blocked evidence; a browser model cannot satisfy that practical requirement.

**P15 · What should you inspect first when readiness fails but liveness passes?**

**P16 · Why should an incident report include before and after evidence?**


## Guided lab — From source to release candidate

Work in a separate approved copy of the Week 21/22 app. Record its path, current commit and environment. Keep the original project and production data untouched. Complete each step and attach real evidence; write BLOCKED if a tool or approval is missing.

1. Run the supplied real Git lab: `node examples/git-lab.mjs`. It creates a temporary repository, stages and commits two harmless edits, demonstrates a conflict, resolves it and removes only that temporary repository. Capture its output. In your own local course copy, review `git status` and the candidate commit. Do not commit secrets.
2. Run the starter tests from the package root: `node --test tests/release.test.mjs`. Run `node starter/server.mjs` and open `/health` and `/ready` at http://127.0.0.1:18080. Stop it with Ctrl+C. Start with READY=0 (PowerShell: `$env:READY='0'`; POSIX: `READY=0 node starter/server.mjs`), verify readiness 503, stop, clear the setting and restart. Record results. The starter is not the integrated app.
3. With instructor approval, obtain a patched official Node image digest, build and run the starter as described in Lesson 2. Record the exact digest, build output, non-root user check and loopback binding. Then adapt the packaging recipe to the full app's real lockfiles and build commands; do not substitute this service for the task/team project.
4. Use an isolated local PostgreSQL role and database provisioned by your instructor. With the approved backup tools, make a backup of fictional records and restore it into a second disposable database. Verify known records and counts in both. Run actual migration and API smoke tests against the approved staging copy. Record any failures; never restore over the source.
5. Run the Week 22 tests and accessibility checks against the candidate. Verify health, readiness, task creation, reload, permission rejection and session behavior. Rehearse a rollback only when compatibility is verified. Record the candidate commit, build ID, commands, observed results and recovery notes in starter/evidence.md.

A checked browser simulation is learning evidence, not proof of a real deployment. Ask the instructor to review the release candidate; keep it private and unpublished.


## Break, repair and independent mastery

Challenge A — Git conflict: use the disposable Git lab and explain why automatic merge stops. Modify only the temporary exercise text, compare both branches, resolve it, and show the merge commit with both parents. Explain why a successful merge does not prove the application is correct.

Challenge B — Failed build: in a disposable copy of the sample Dockerfile, use an incorrect COPY filename. Predict the result, build with the approved base image, capture the failing build output, repair the filename and rebuild. If Docker is missing, mark this actual challenge blocked and use E02 to explain the concept. Do not change MORE's deployment configuration.

Challenge C — Readiness failure: start the local starter with READY=0. Record /health=200 and /ready=503. Stop it, clear the fictional setting, restart, and verify /ready=200. Explain why this demonstration is not a real database health check.

Independent mastery: prepare a release candidate for a fictional reading-club feature in your local full-stack project. Without copying the worked example, choose a branch, create a meaningful commit, build reproducibly, document dependency and configuration decisions, and produce a reviewable release record. Demonstrate a real smoke-test result, successful backup restore in a separate database, and a recovery plan that preserves newer data. Explain one remaining risk. Submit the evidence, not real credentials or private account details.

Mastery gate: an instructor reviews (1) meaningful Git history and review, (2) actual repeatable build and non-root runtime evidence, (3) actual staging/local release checks and restore rehearsal, (4) health/log/metric diagnosis and recovery, and (5) accurate disclosure of gaps. Mark each as demonstrated, needs revision or blocked. No automatic completion based on opening screens. No paid hosting or public exposure required. Keep unapproved grading weights inactive.

Project milestone: a tested, private release candidate and operations notes for the task/team app. Week 24 will use this evidence for the capstone.
