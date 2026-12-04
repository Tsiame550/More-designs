# Web Development preparation report

## Scope and decisions

Base revision `5659c97fb4d846eb435d0466e7b9946e5ed5cced` on `courses-environment`. Work is on the local `web-development-preparation` branch. Week 01 teaching material is awaiting its approved package. The preparations have no course catalog entry and were tested through a loopback development harness.

- Reused the shared CodeMirror bundle and lesson renderer. Added an optional rendering hook in `js/learning/blocks.js`. Added Web Development renderers for definitions, code samples, design comparisons and registered experiments.
- Added course volume metadata and basic package validation. Each week supports an ordered lesson list of variable length.
- Implemented the Studio and four working prototypes in `src/private/web-development/`. The request visualizer is a simulation. HTML construction, box measurements and Flexbox use real browser rendering. The Studio has separate HTML/CSS preview and JavaScript console execution.
- Documented assessment and project integration contracts, including versioned attempts, multi-file drafts, persistent revision requests and authorized instructor review. Production API, database and grading integration await approved package requirements and staging verification. Grading weights remain unset.
- Updated `AGENTS.md` and added the seven Web Development standards under `docs/education/`. The Java audit documents, lessons, catalog, assessment services and remediation history were preserved.
- Database changes: none. The demo uses browser storage for code drafts. It creates no learner accounts or grade records.

## Verification

Executed with Chromium 154.0.8037.57 and Playwright. The test harness starts a fresh loopback server. It can save screenshots when `WEB_PREP_SCREENSHOTS` is set.

```sh
WEB_PREP_CHROMIUM=/usr/bin/chromium node src/private/web-development/test.mjs
```

| Check | Result |
| --- | --- |
| Desktop 1440, tablet 768, mobile 390 CSS px | Passed all four prototype flows at each width. Verified keyboard activation, invalid URL feedback, HTTP/HTTPS scenarios, prediction feedback, add/edit/select/remove, reset, box sizing and dimensions, computed Flexbox styles, and no document-level horizontal overflow. |
| Studio at all three widths | Passed manual run, HTML/CSS auto-update, frame sizes, console output, runtime error display, stop, reset, valid and incomplete practice feedback, and draft recovery after reload. |
| Security smoke | Passed in Chromium. HTML preview stripped the active script and external image URL. The independent fixture server recorded zero requests from the HTML/CSS/JavaScript test. Worker execution was bounded for a non-terminating example. A subsequent preview reset worked. |
| Java regression smoke | Passed in Chromium for catalog loading and existing heading/Java code rendering. The authenticated Java assessment and certificate paths require separate staging coverage. |
| Build and publication | `npm run build` passed using the installed dependency tree. Vite warned about existing legacy script tags and stale Browserslist data. The generated build contained no prototype page. The prototype server was used only on loopback. |
| Visual review | Spot-checked the mobile box model capture for readable controls, measured output and the color-coded rendering. Captured all four prototypes at all three widths. |

## Prototype screenshots

| Prototype | Desktop | Tablet | Mobile |
| --- | --- | --- | --- |
| Website request visualizer | [1440](preparation-screenshots/request-1440.png) | [768](preparation-screenshots/request-768.png) | [390](preparation-screenshots/request-390.png) |
| HTML construction laboratory | [1440](preparation-screenshots/html-1440.png) | [768](preparation-screenshots/html-768.png) | [390](preparation-screenshots/html-390.png) |
| CSS box model laboratory | [1440](preparation-screenshots/box-1440.png) | [768](preparation-screenshots/box-768.png) | [390](preparation-screenshots/box-390.png) |
| Flexbox playground | [1440](preparation-screenshots/flex-1440.png) | [768](preparation-screenshots/flex-768.png) | [390](preparation-screenshots/flex-390.png) |

## Remaining work

- Integrate the approved Week 01 package, validate its full asset and assessment inventory, and compare rendered material and experiment placement to the source.
- Generalize the applicable Java platform services once staging establishes the A01–A04 fixes. Implement authenticated Web Development drafts and attempt persistence, independently trusted graders, project reviews, and certificate rules.
- The prototype JavaScript worker provides console execution and runtime errors. DOM-connected JavaScript, hard resource limits and backend execution require a separate runner. HTML and CSS rely on browser parsing and have no full source diagnostics. Verify browser isolation across supported browsers before enabling arbitrary learner code.
- Complete keyboard traversal and assistive-technology checks in the authenticated course shell. The browser tests exercised representative keyboard actions without a screen reader.

## Commits

- `15866e6` documents the architecture and Java audit dependencies.
- `0c76e2a` adds the private Studio and four prototypes.
- `d9d9690` adds Chromium verification and prototype fixes.
