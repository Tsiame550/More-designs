# Web Development Week 15 verification

Implementation commit `a17c79a`. [Modified files](https://github.com/Tsiame550/More-designs/commit/a17c79a).

Week 15 is available in the local More Courses syllabus under Volume IV. The eight screens start at `/courses#course/web-development/webdev-w15-l01-s01`. The stored student Markdown matches the supplied file byte for byte. The rendered lesson preserves the original screen sequence, all six diagram references, all four lab anchors and all 30 assessment markers.

The existing lesson reader mounts the supplied lab components on their designated screens. The pinned bundle uses React and React DOM 19.3.1, React Router 7.18.7, TypeScript 5.9.3 and Vite 7.3.8. The labs use genuine React state, event batching, Effects and MemoryRouter. The separate dashboard uses BrowserRouter on a different loopback origin. The learner archive includes the supplied typed starter and all three broken fixtures. Learners can extract it to a new folder and keep their existing project. The answer key, repaired examples and reference project are stored outside the repository and the learner asset allowlist.

## Results

| Check | Observed result |
| --- | --- |
| Package and content | Validated 30 assessment mappings, four placements, eight screens and six SVG/PNG pairs. The authoritative Markdown matched byte for byte. |
| TypeScript and build | Passed 45 Node assertions and the supplied syntax-transpilation checks on 23 package files plus the integration entry. Strict TypeScript passed on the labs, starter and reference project. Hook lint, the lab bundle, the standalone reference build, the extracted starter build after `npm ci`, and the top-level app build passed. Vite reported warnings for an ignored React Router module directive and existing app scripts. |
| Supplied modern browser suite | Passed against the built assets over loopback HTTP in Chromium 154. Verified direct and functional state updates, zero and blank form values, Effect setup and cleanup, reset after deliberate missing cleanup, MemoryRouter navigation and the standalone editing workflow. |
| Additional browser checks | All eight screens rendered at 1440, 768 and 390 CSS pixels in the Courses interface. All diagrams loaded and all markers rendered. Keyboard activation, visible focus, status feedback, snapshot restore, disposal and remount passed. Development Strict Mode and all three broken/repaired pairs passed. |
| Routing | The embedded lab preserved the host URL and history length. Standalone direct URLs, reload, Back and Forward, invalid IDs, missing records, edit cancellation and saves passed. The reference resets unsaved in-memory changes on reload as designed. |
| Assessment | All 30 local records responded as expected. Objective items accepted supplied alternatives and returned feedback on retries. The four practical submissions entered pending review and retained instructor feedback and revision history. The local verifier stores evidence and ZIPs for rubric review. |
| Isolation | Unknown files, source and answer paths, and unauthorized review requests were denied. The production-mode preview middleware denied all tested Week 15 routes. No external requests originated from the standalone laboratories or the reference dashboard during the test. |
| Compatibility | The Java 21 syllabus opened. The implementation diff contains no prior lesson files or Java changes. |

[Chromium screenshots of all four labs at desktop, tablet and mobile widths](week15-screenshots/).

## Local assessment setup

Set `WEB_WEEK15_ANSWER_KEY` to the instructor-only key from the supplied package. Use `WEB_WEEK15_DATABASE` for a persistent local SQLite file and `WEB_WEEK15_REVIEW_TOKEN` for instructor reviews. The verifier creates `web_week15_attempts` and `week15_project_archives` in that local database on demand. There is no production migration. Without a configured key, the local verifier reports that the instructor bundle is required.

## Remaining verification

The branch contains Web Development Weeks 01–13. The Web Development Week 14 integration was unavailable in the inspected checkouts. Week 15 preserves the typed starter files from its package and keeps its original week number. Compatibility with a separately implemented Week 14 data layer still needs verification.

The authenticated app server requires a configured PostgreSQL database. Browser testing used the existing Courses frontend and real preview middleware in a loopback harness. Authenticated progress synchronization, deployed CSP and isolation, official grading and certificate eligibility remain release blockers. Screen reader and browser zoom checks are pending. Public access remains disabled and proposed grading weights remain inactive.
