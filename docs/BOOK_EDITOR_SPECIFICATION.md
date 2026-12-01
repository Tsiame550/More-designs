# Complete Feature Specification for a Book-Writing-Only Tool

Below is a comprehensive, exhaustive list of everything such a tool must contain, organized by subsystem. I've marked each item as **[Must]** (non-negotiable for launch), **[Should]** (strongly expected, differentiator), or **[Nice]** (polish/competitive edge).

---

## 1. Project & File Management

- **[Must]** Create/open/close a "book project" as a single container (folder-based or bundled file) holding manuscript, notes, research, and settings.
- **[Must]** Multiple projects openable; recent-projects list.
- **[Must]** Auto-save at configurable intervals (e.g., every 30s) plus save-on-blur.
- **[Must]** Crash recovery: restore unsaved work after abnormal exit.
- **[Must]** Manual snapshots/versions per scene or per chapter, with restore.
- **[Must]** Automatic version history (e.g., hourly/daily rollback points).
- **[Should]** Project templates: novel, novella, memoir, non-fiction, picture book, screenplay-adjacent prose.
- **[Should]** Duplicate/clone project (for branching drafts).
- **[Should]** Project metadata: title, subtitle, series name, series number, author name, genre, target audience, language, ISBN (optional), word-count target.
- **[Nice]** Cloud sync across devices (own backend or Dropbox/iCloud/Google Drive integration).
- **[Nice]** Import from Word/DOCX/Markdown/Scrivener/plain text, preserving chapter breaks.

---

## 2. Manuscript Structure (the core)

- **[Must]** Hierarchical tree: Book → Part → Chapter → Scene, unlimited depth, drag-and-drop reorder.
- **[Must]** Each node is an independent document (scene), editable separately, assembled virtually.
- **[Must]** Create/rename/delete/duplicate/move nodes.
- **[Must]** Collapse/expand branches; collapse-all.
- **[Must]** Split a scene at cursor; merge two scenes.
- **[Must]** Status per node: Draft / Revised / Final / Needs Work / Cut (customizable).
- **[Must]** Label/tag per node (color-coded), filterable.
- **[Must]** Per-node synopsis/summary field (short description shown in outline).
- **[Must]** Per-node word count and target.
- **[Must]** "Include in compile/export" toggle per node (so cut scenes stay in project but don't export).
- **[Must]** Chapter/scene numbering that auto-updates on reorder.
- **[Should]** Virtual "index cards" (corkboard) view of scenes.
- **[Should]** Outline view: spreadsheet-like rows (title, synopsis, status, label, word count, target, POV, date).
- **[Should]** Collections/smart folders: saved filters (e.g., "all scenes from Villain's POV," "all unwritten scenes").
- **[Should]** Freeform board/canvas view for rearranging cards spatially.
- **[Should]** Undo/redo across structural operations (not just text).
- **[Nice]** Timeline view mapping scenes to in-story dates.
- **[Nice]** Multiple simultaneous manuscripts in one project (e.g., main + companion novella).

---

## 3. Text Editor

- **[Must]** Rich text: bold, italic, underline, strikethrough, headings, blockquote, lists, horizontal rule.
- **[Must]** Paragraph styles (body, heading 1–3, quote, verse/poetry).
- **[Must]** Font family/size/color, line spacing, paragraph spacing, first-line indent, alignment.
- **[Must]** Find & replace (in current doc, current chapter, whole manuscript; with regex option).
- **[Must]** Spell check (multi-language, custom dictionary, add-to-dictionary).
- **[Must]** Grammar/style check (basic: repeated words, double spaces, capitalization after periods).
- **[Must]** Undo/redo with generous depth.
- **[Must]** Word/character count: current scene, current chapter, selection, whole book.
- **[Must]** Auto-correct and smart quotes (curly quotes, em-dashes, ellipses).
- **[Must]** Paste-as-plain-text.
- **[Should]** Focus mode / distraction-free (hide all UI except text).
- **[Should]** Typewriter scrolling (keep cursor vertically centered).
- **[Should]** Paragraph/sentence focus (dim everything except current paragraph/sentence).
- **[Should]** Full-screen mode.
- **[Should]** Markdown shortcuts (type `#` → heading, `**text**` → bold).
- **[Should]** Inline comments/annotations (highlight text, attach note; not counted in word count; resolvable).
- **[Should]** Highlights in multiple colors for self-marking.
- **[Should]** Footnotes/endnotes.
- **[Should]** Bookmarks within a document.
- **[Should]** Customizable keyboard shortcuts.
- **[Nice]** Split-editor view (two scenes side by side, or same scene at two positions).
- **[Nice]** Read-aloud / text-to-speech (for proofreading by ear).
- **[Nice]** Writing sprints / Pomodoro timer integrated.
- **[Nice]** Ambient soundscapes (optional, off by default).

---

## 4. Outlining & Planning Tools

- **[Must]** Outline editor separate from manuscript (plan first, write later).
- **[Must]** Synopsis field per node (see §2).
- **[Must]** Story-structure templates: three-act, four-act, hero's journey, save-the-cat, seven-point, romance beat sheet — as optional overlays.
- **[Should]** Beat sheet view: assign beats to scenes, see coverage.
- **[Should]** Chapter-by-chapter summary document.
- **[Should]** POV tracker: assign POV character per scene; filter/see balance.
- **[Should]** Subplot tracker: tag scenes by subplot; see each subplot's arc.
- **[Nice]** Character-arc grid: characters × chapters matrix.
- **[Nice]** Tension/pace graph: manually rate each scene; visualize curve.

---

## 5. Character & Setting Database (Story Bible)

- **[Must]** Character entries: name, aliases, role (protagonist/antagonist/supporting/minor), age, appearance, personality, motivation, goal, conflict, flaw, backstory, relationships (link to other characters), arc notes, voice/speech notes, photo/reference image.
- **[Must]** Location entries: name, description, geography, history, rules, associated characters, reference images.
- **[Must]** Item/object entries (especially for fantasy/sci-fi): name, description, rules, owner, appearances.
- **[Must]** Organization/group/faction entries.
- **[Must]** Custom entry types (user-defined: e.g., "Magic System," "Timeline Event," "Culture").
- **[Must]** Link entries to scenes ("appears in") and see reverse index.
- **[Must]** Search across all entries.
- **[Should]** Relationship map/graph visualization.
- **[Should]** Consistency checker: flag a character acting "out of character" only if you define rules; at minimum flag name spelling variants and age contradictions you've entered.
- **[Should]** Name generator (cultural/linguistic presets).
- **[Nice]** Family tree builder.
- **[Nice]** Map upload with pins linked to locations.

---

## 6. Research & Notes

- **[Must]** Free-form notes per project, per chapter, per scene.
- **[Must]** Attach files: images, PDFs, DOCX, audio, video (view/play in-app or open externally).
- **[Must]** Web clippings: paste URL + captured text/screenshot.
- **[Must]** Research folder separate from manuscript tree.
- **[Should]** Side-by-side reference panel while writing (open a note/image/PDF next to the editor).
- **[Should]** Split-screen: manuscript + research simultaneously.
- **[Should]** Tag and search research items.
- **[Nice]** Built-in web browser for research without leaving app.
- **[Nice]** OCR on images/PDFs to make them searchable.
- **[Nice]** Citation capture (for non-fiction).

---

## 7. Search & Navigation

- **[Must]** Global search across manuscript, notes, story bible, research (with filters by type).
- **[Must]** Quick-open / command palette (jump to any scene/character/note by name).
- **[Must]** Find & replace project-wide.
- **[Must]** Breadcrumb navigation (Book > Part > Chapter > Scene).
- **[Should]** Saved searches / smart collections.
- **[Should]** Back/forward navigation history.
- **[Nice]** Search by status/label/POV/date written.

---

## 8. Goals, Tracking & Motivation

- **[Must]** Daily word-count goal; progress indicator.
- **[Must]** Session word-count goal.
- **[Must]** Full-manuscript target word count; progress bar.
- **[Must]** Deadline setting with projected daily target ("you need X words/day to finish by date").
- **[Must]** Writing history: words written per day/session, streak counter.
- **[Should]** Per-chapter/per-scene word targets with over/under indicators.
- **[Should]** Calendar heatmap of writing activity.
- **[Nice]** Achievements/milestones (e.g., "10k words," "finished draft").
- **[Nice]** Export writing stats as CSV.

---

## 9. Revision & Editing Workflow

- **[Must]** Track changes / suggestion mode (for self-editing or editor feedback).
- **[Must]** Comments with resolve/reopen; comment list panel.
- **[Must]** Compare versions (diff view between snapshots).
- **[Must]** Global find for crutch words (filter words: "just," "really," "very," "she saw," "he felt"; overused adverbs; passive voice) — report, not auto-change.
- **[Should]** Readability statistics (Flesch-Kincaid, grade level).
- **[Should]** Repetition detector (same word/phrase within N words).
- **[Should]** Dialogue/prose ratio per chapter.
- **[Should]** Proofing list: project-wide list of flagged items to fix one by one.
- **[Nice]** Style-sheet generator (consistent spellings, capitalization of invented terms).
- **[Nice]** Beta-reader mode: share read-only link/file with comment permission only.

---

## 10. Export & Compile (critical for "usable output")

- **[Must]** Compile/export selected nodes only (respect "include in export").
- **[Must]** Export formats: DOCX, PDF, EPUB 2/3, plain text, Markdown, RTF.
- **[Must]** Standard manuscript format preset: double-spaced, 12pt Courier/Times, 1" margins, header with Author / Title / page number, chapter starts on new page, `#` or blank line for scene breaks.
- **[Must]** Chapter heading styles auto-applied from structure.
- **[Must]** Front/back matter: title page, copyright page, dedication, acknowledgments, about the author, table of contents (auto-generated).
- **[Must]** Customizable separators (scene break glyphs: `* * *`, `#`, blank).
- **[Must]** Page size (A4, US Letter, 6×9, 5.5×8.5, custom) and margins.
- **[Must]** Font embedding for EPUB/PDF.
- **[Should]** Export presets per destination: "Agent submission," "Self-publish paperback," "E-book," "Beta readers."
- **[Should]** Export stylesheets: write in one format, export in another (e.g., write in Markdown, export formatted DOCX).
- **[Should]** Include/exclude comments and synopses in export (off by default).
- **[Should]** EPUB metadata (title, author, language, cover image, ISBN).
- **[Should]** Cover image upload and embedding.
- **[Should]** Print-ready PDF with bleed/crop marks (for self-publishers).
- **[Nice]** KDP/IngramSpark-ready presets.
- **[Nice]** Audiobook script export (dialogue-tagged).
- **[Nice]** Batch export multiple formats at once.

---

## 11. Formatting & Typography

- **[Must]** Smart quotes, em/en dashes, ellipses, non-breaking spaces.
- **[Must]** Automatic scene-break handling.
- **[Must]** First-line indent and no-indent-after-break rules.
- **[Must]** Widow/orphan control in export.
- **[Should]** Drop caps (export).
- **[Should]** Custom chapter-heading templates.
- **[Should]** Poetry/verse formatting (preserve line breaks, no indent).
- **[Nice]** Typographic ligatures and kerning controls.
- **[Nice]** Custom fonts upload (for self-publishing).

---

## 12. Collaboration & Sharing

- **[Must]** Export a read-only copy for beta readers (PDF/EPUB/DOCX).
- **[Should]** Share project or selected chapters with role permissions: view / comment / edit.
- **[Should]** Real-time co-editing (at least for editor–author pairs).
- **[Should]** Comment threads with @mentions and notifications.
- **[Nice]** Change-tracking handoff between author and editor (accept/reject per change).
- **[Nice]** Version-branch merge (if two people edit offline).

---

## 13. Data Safety & Privacy

- **[Must]** Local-first storage (works offline; no forced cloud).
- **[Must]** Automatic backups (local, rotating, restorable).
- **[Must]** Export entire project as a portable archive (zip) for migration.
- **[Must]** Clear data-ownership policy; no training on user manuscripts without opt-in.
- **[Should]** Encryption at rest (optional password on project).
- **[Should]** Sync conflict resolution (never silently overwrite).
- **[Nice]** End-to-end encrypted cloud sync.

---

## 14. Customization & Accessibility

- **[Must]** Light/dark themes; sepia/warm-paper mode.
- **[Must]** Adjustable font, size, line height, page width, margins in editor.
- **[Must]** Screen-reader compatibility and keyboard-only navigation.
- **[Must]** UI localization (at least English + major languages).
- **[Should]** Dyslexia-friendly font option (OpenDyslexic).
- **[Should]** High-contrast mode; colorblind-safe labels.
- **[Should]** Customizable workspace layouts (panels dockable/hideable).
- **[Nice]** Per-project theme (mood-setting).
- **[Nice]** RTL language support.

---

## 15. Performance & Reliability

- **[Must]** Handle 500k+ word manuscripts without lag (lazy-load scenes; don't load whole book into memory).
- **[Must]** Instant scene switching (<100ms perceived).
- **[Must]** No data loss on crash (journaled writes).
- **[Must]** Search across 500k words in <1s.
- **[Should]** Background indexing for search/stats.
- **[Nice]** Native apps (Windows/macOS/Linux) + web + mobile companion for capture.

---

## 16. Mobile & Capture

- **[Should]** Mobile app or companion for writing on the go (phone/tablet), syncing with desktop.
- **[Should]** Quick-capture inbox: jot ideas/notes into a project from anywhere, sort later.
- **[Nice]** Voice dictation / speech-to-text capture.
- **[Nice]** Offline mobile editing with sync-on-reconnect.
- **[Nice]** Apple Watch / widget quick note (edge case).

---

## 17. Onboarding & Help

- **[Must]** In-app tutorial / sample project showing structure, story bible, compile.
- **[Must]** Searchable help docs and keyboard-shortcut reference.
- **[Should]** Contextual tips on first use of each feature.
- **[Should]** Import guide from common tools (Word, Scrivener, Google Docs).
- **[Nice]** Video walkthroughs; community forum.

---

## 18. Deliberately Excluded (to keep it "book-writing only")

Worth stating explicitly so the product stays focused:
- No screenplay/teleplay formatting modes (or only as an export preset, not a core mode).
- No blogging/CMS publishing pipeline.
- No general note-taking / task management / PKM graph features beyond book research.
- No social network or public discovery feed.
- No AI ghostwriting as a core feature (optional assist only, clearly opt-in, never auto-inserting prose).

---

## Priority Summary (what to build first)

**Launch-critical (Must):** §2 structure, §3 editor core, §5 story bible basics, §8 goals, §9 comments/versions, §10 compile/export with standard manuscript format, §13 backups, §15 performance.

**Differentiators (Should):** corkboard/outline views, side-by-side research, structure templates, revision analyzers (crutch words), export presets, mobile capture, collaboration/comment sharing.

**Polish (Nice):** timeline, maps, relationship graphs, TTS, sprints, audiobook export, encryption, achievements.

The single most important insight: **structure + compile are the product.** Everything else supports the loop of "capture idea → organize into scenes → write → revise → export a submittable file." If those two pillars are weak, no amount of AI or bells and whistles will retain writers.