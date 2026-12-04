# Web Development Week 03 implementation report

Week 03 uses the shared Java 21 course overview, outline and screen navigation. The approved Markdown and media match the supplied files byte for byte. Independent rendering comparison confirmed four lessons, eight teaching screens, five diagrams, four exact experiment placements and all thirty prompts. Practice, quiz and the mastery/project screens follow the teaching screens. Literal HTML remains text in examples and assessments.

I01 shows actual semantic and generic markup. I02 compares informative, decorative and functional images. I03 reports the iframe's viewport, browser-selected source and natural image width. I04 uses real table elements and explicit row and column scopes. The supplied runtime and authored iframe boundary are preserved. Same-origin DOM inspection is limited to fixed examples with scripts disabled. The local server allows explicit files.

The approved media demonstration appears alongside the captions lesson. It retains native audio and video controls, the original PNG, WAV, MP4 and WebVTT files, and a visible transcript and downloads. The media route supplies correct types and byte ranges for playback and seeking. No autoplay is enabled.

The download contains the class starter files, the original broken HTML, media and the classroom-only server. Local practical submissions store HTML source as text and keep attempts pending for criterion-specific human review. Reviewers can accept valid alternatives based on structure, semantics and behavior. No submitted source executes. Keys, rubrics and reference solutions remain outside Git and outside browser assets. The existing assessment proposal remains inactive.

## Observed verification

| Check | Result |
| --- | --- |
| Supplied offline Chromium | Passed all four labs, native landmark and link roles, alt cases, table headers, state restoration, all four responsive image widths and three page widths. |
| Supplied reference checker | Passed reference structure, resource and assessment mappings, image dimensions, WAV length, caption timing and MP4 audio/video decoding. |
| Supplied full HTTP Chromium | Passed combined preview, three page widths, actual MP4 playback and pause, both loaded captions, and private path denial. |
| Integrated Courses Chromium | Passed all four labs, actual small source at 400 and 500 CSS px, wide source at 501 and 700, and natural widths of 400 and 800 respectively. Passed the 700px internal preview on a 390px page, native roles, keyboard reset, table scopes and feedback. |
| Integrated media | Verified MIME types, a partial-content response, native audio and video keyboard playback and pause, video seek, both VTT cues and visible transcript. |
| Integrated assessments | All 30 prompts passed. Tested choice answers, accepted exact alternatives, incorrect feedback, files stored as inert text, two local learner histories, authenticated local reviewer access, partial rubric feedback and revision. |
| Responsive layout | All eleven screens and all five diagrams verified at 1440, 768 and 390px with no page-level horizontal overflow. Browser accessibility roles, labels, keyboard and live feedback checked. |
| Portfolio and repair | Tested the starter archive and original broken page, three-page navigation, and repaired landmark and table structure over loopback HTTP with private reference fixtures. |
| Prior work | Week 01 and Week 02 browser regression suites passed. The integrated Java 21 overview smoke check passed. Java teaching and remediation files were untouched. |

The integrated suite runs with the Courses routes and shared UI in a loopback test harness, with private keys configured. Repeat with `WEEK03_PACKAGE`, `COURSES_ORIGIN`, and optional `WEEK03_SCREENSHOTS` using `python3 src/private/web-development/week03/test/integration.py`. Configure `WEB_WEEK03_ANSWER_KEY` for submissions and `WEB_WEEK03_REVIEW_TOKEN` for local rubric review. `WEB_WEEK03_DATABASE` optionally persists the local verifier records. The application database has no migration.

## Screenshots and changed files

Fifteen screenshots cover the four experiments and media at all three widths in [week03-screenshots](week03-screenshots/). Commit `5083bd7` adds the staged Week 03 package, the local assessment adapter and tests, and updates the shared Courses adapter and private preview routes. Run `git show --stat 5083bd7` for the file inventory.

## Remaining limitations

The staging identity provider, authenticated progress/draft sync, official trusted grading, instructor identity and release isolation remain unverified. Browser accessibility role and keyboard checks were performed in Chromium. Separate screen-reader and cross-browser codec checks remain open. The course is unpublished and Week 04 was not authored.
