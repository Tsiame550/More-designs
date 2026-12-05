# Web Development Week 18 verification

[Implementation and modified files](https://github.com/Tsiame550/More-designs/commit/219de3b) · [20 integrated screenshots](week18-screenshots/)

Week 18 appears in Volume V at `/courses#course/web-development/webdev-w18-l01-s01` through `webdev-w18-l04-s02`. The authoritative Markdown matches the package byte for byte. The integration retains four lessons, eight screens, six diagrams, four experiment placements and 30 assessment records. The browser labs reuse the supplied service. Their middleware pipeline is a model. The standalone classroom project uses Express over HTTP. Students can work in a separate folder and keep their Week 17 server and earlier frontend projects.

| Check | Result |
|---|---|
| Package validation and JavaScript syntax | Passed for all screen and assessment mappings, diagrams, placements and shared service identity. |
| Node 22.16.0 service and repair suite | 36 tests passed, zero skipped. |
| Express dependency | Pinned 5.3.0 and generated the starter lockfile with npm. The instructor reference dependency audit reported zero known vulnerabilities at the time of testing. |
| Supplied Express HTTP suite | Passed against a real loopback server. Covered status codes, Location, Allow, an empty 204 body, malformed JSON and error envelopes. |
| OpenAPI and additional HTTP checks | Swagger Parser validated the OpenAPI 3.1 document. Live checks exercised all eight documented operations and validated declared response bodies with Ajv. Oversized JSON returned 413, an unsupported JSON charset returned 415, and a text/plain body was rejected by DTO validation with 400. |
| Supplied offline Chromium | Four labs passed, including bounded route matching, pipeline failures, full and partial validation, CRUD, reset, keyboard activation, supported state restoration and cleanup. |
| Integrated MORE Chromium | All eight screens fit at 320, 390, 768 and 1440 pixels. Six diagrams loaded. All 30 local assessment flows, retries, separate browser histories, four protected review flows and private-path denial passed. Instructor scores were fixtures. |

The standalone starter contains exercises and the pinned lockfile. The HTTP results apply to the completed instructor reference. The guided lab, three repairs, reading-club exercise and task/team milestone use private criterion-based review, so alternate implementations can meet the same requirements. The preview stores submissions as evidence without executing them.

Use `WEB_WEEK18_ANSWER_KEY` for the private key outside served directories, `WEB_WEEK18_DATABASE` for local history and `WEB_WEEK18_REVIEW_TOKEN` for protected local review. The integration test is in `src/private/web-development/week18/test/integration.py`.

Hosted integration, production execution isolation, authenticated progress, trusted grading of learner submissions and full accessibility verification remain pending. Public learner access and proposed grading weights remain disabled.
