# Web Development Week 17 verification

Implementation `4e9dcf3`. [Modified files](https://github.com/Tsiame550/More-designs/commit/4e9dcf3).

Week 17 appears in Volume V. The eight screens are at `/courses#course/web-development/webdev-w17-l01-s01` through `webdev-w17-l04-s02`. The original Markdown, six diagrams and four placement IDs are preserved. The browser uses live web runtime probes, the supplied shared routing model, recorded Node output and bounded handler assertions. The standalone starter ZIP includes fictional fixtures and repair exercises. It is designed for a separate local workspace so students can keep their Week 16 front end. The four practical submissions support private rubric review, with ZIPs stored as evidence and evaluated against behavior and reasoning.

## Executed checks

- Package validation passed for four lessons, eight screens, six diagram pairs, 30 assessment mappings, four placements and shared routing identity. The Word edition was inspected as extracted text.
- `node --test private/reference/test.mjs private/test_repairs.mjs` on Node 22.16.0 passed 32 tests with zero skipped, including real loopback HTTP, configuration, fixture filesystem operations and all three repairs.
- Shell checks against the supplied trusted reference confirmed invalid configuration exited with code 1, valid startup bound to 127.0.0.1, the response parsed as JSON, and SIGTERM produced a clean close.
- Fresh outputs from `node private/reference/runtime.mjs` and `node private/reference/file-demo.mjs` exactly matched the browser records.
- `python interactive/test_offline.py` passed four labs and 16 viewport checks, including keyboard controls, state restoration, reset, cleanup and controlled failures.
- `src/private/web-development/week17/test/integration.py` passed on the local MORE server at 320, 390, 768 and 1440 pixels. It verified the four labs, six loaded diagrams, all 30 assessment flows, retry feedback, session isolation, private-resource denial, and four protected review flows with fixture scores. A 320-pixel upload overflow was fixed before the passing run.

[20 integrated screenshots](week17-screenshots/).

## Local setup and limits

Use `WEB_WEEK17_ANSWER_KEY` for the external private key, `WEB_WEEK17_DATABASE` for local SQLite history, and `WEB_WEEK17_REVIEW_TOKEN` for the local reviewer. The integration test accepts `COURSES_ORIGIN` and `WEEK17_SHOTS`.

Private answers and reference source stay outside the served tree. The starter contains exercises with intentional TODOs. The reference test results apply to the completed instructor copy. No learner Node execution runs inside MORE. Public access and proposed grade weights stay disabled. Hosted asset delivery, authenticated progress, trusted grading of real submissions, and full accessibility verification are pending.
