# Web Development Week 02 implementation report

Week 02 uses the same Courses overview, lesson outline and screen navigation as Java 21 and Week 01. The approved source is preserved byte for byte. An independent render comparison verified its definitions, headings, explanations, examples, lists and tables, plus all four placement markers and thirty assessments. Four lessons contain eight teaching screens. Practice, quiz and mastery/project follow the teaching screens. All five diagrams are displayed with their supplied alternatives.

The integrated package retains the supplied native HTML experiment implementation. I01 renders an allowlisted reconstruction inside a script-free sandbox. I02 maps the source to a real rendered document and a modeled tab. I03 builds its tree from actual parsed nodes. I04 resolves paths with the URL parser and navigates the two supplied sandboxed documents with real links. The normal local Courses command starts the fixture listener automatically. Experiment state restores within the current course page session.

The guided lab downloads the two starters and the original broken-markup fixture. Practical submissions collect HTML source files as text with written evidence. The local verifier preserves attempts and leaves practical credit pending for criterion-by-criterion review of source, document structure, meaningful markup and tested navigation. Reviewers can accept alternative valid implementations. The answer key, rubric and reference solutions remain outside Git and browser assets. The proposal does not configure final grade weights.

## Verification

| Check | Result |
| --- | --- |
| Supplied offline Playwright | Passed I01–I03, reset, restoration and three widths. |
| Supplied full Playwright | Passed all four labs, actual relative links and fragments, restricted markup, restored state, private path denial and three widths. |
| Supplied private reference check | Passed five reference documents and assessment/link mapping. This is a structural fixture check. |
| Integrated Chromium suite | Passed all 30 submissions, literal tag rendering, accepted alternatives, case-sensitive paths, separate local learner histories, private reviewer access, submitted source, partial feedback and revision. Passed keyboard activation, editor rejection without an external request, draft restoration within the page session, source mapping, parsed tree and sandboxed fixture navigation. |
| Layout and accessibility | All eleven integrated screens and five diagrams checked at 1440, 768 and 390px. Verified label lookup, keyboard activation and live status feedback. Full assistive-technology testing remains pending. |
| Local lab and repair | Download archive checked. Chromium verified the broken destination, the repaired link, lists, forward and return navigation and a fragment over loopback HTTP. The managed browser blocked direct file navigation. |
| Week 01 and Java | Week 01's existing Chromium suite passed, including its 30 assessments. The Java catalog and overview smoke checks passed. Java files and lesson content were untouched. |

## Screenshots

| Exercises | Desktop | Tablet | Mobile |
| --- | --- | --- | --- |
| Restricted HTML editor | [1440](week02-screenshots/l01-s02-1440.png) | [768](week02-screenshots/l01-s02-768.png) | [390](week02-screenshots/l01-s02-390.png) |
| Source mapping and element tree | [1440](week02-screenshots/l02-s02-1440.png) | [768](week02-screenshots/l02-s02-768.png) | [390](week02-screenshots/l02-s02-390.png) |
| Relative-path navigator | [1440](week02-screenshots/l03-s02-1440.png) | [768](week02-screenshots/l03-s02-768.png) | [390](week02-screenshots/l03-s02-390.png) |

## Local configuration and release limits

Set `WEB_WEEK02_ANSWER_KEY` to the private extracted answer key before starting More Courses. Optionally configure `WEB_WEEK02_DATABASE` to persist attempts across restarts and `WEB_WEEK02_REVIEW_TOKEN` for instructor review. The local SQLite verifier provisions an attempt table. The application database and Week 01 table were preserved. Key-free installations can read and use the lessons and labs, while assessment submission requires the private bundle. The reviewer may retrieve the rubric and submitted source by attempt ID from the protected Week 02 review route and return criterion-specific scores and feedback.

Run the repository integration test with `WEEK02_PACKAGE` set to the extracted package and `COURSES_ORIGIN` set to the local Courses origin. It uses two separate browser contexts with learner sessions. These sessions do not verify production authentication or progress synchronization. Production isolation, instructor identity, trusted grading, full cross-browser and assistive-technology checks remain release gates. The course remains unpublished.

Implementation commit `b40cb0e` adds `src/private/web-development/week02/`, generalizes the course adapter and local assessment route, and adds the screenshots. View its file inventory with `git show --stat b40cb0e`.
