# Book editor requirement audit

The user-supplied source of truth is [BOOK_EDITOR_SPECIFICATION.md](BOOK_EDITOR_SPECIFICATION.md).
This audit does **not** declare the full product launch-ready. “Implemented” means a
working path exists in this iteration; broad compatibility and release testing
are still required. “Partial” is intentionally conservative for compound requirements.

## Workspace architecture

- **Manuscript:** bounded, independently loaded scene documents; hierarchical tree,
  item inspector, filter, breadcrumbs. Keyboard-accessible Move supplements drag/drop.
- **Plan:** synopses, statuses, targets, POV, optional beat overlays; cards or compact rows.
- **Story Bible:** typed entries, custom types, character/world fields, scene links and
  reverse references, reference images and typed directional relationships. Interactive
  relationship graphs and map editing remain incomplete.
- **Research:** separate notes, source URLs/captured text, tags, scene links and file attachments.
- **Progress:** manuscript/daily/session goals, deadline projection and writing activity.
- **Revision:** per-item snapshots, comparison, recoverable restore, ranged local comments,
  resolve/reopen/replies, track changes, crutch words and scoped/regex find & replace.
- **Compile:** included nodes in tree order, scene separators, submission/paperback presets,
  DOCX/PDF/EPUB 2/3/text/Markdown/RTF; project ZIP is a separate backup operation.

Only one specialist view is visible at a time. Writing has a persistent tree and
an optional writing companion. Advanced entry fields and item metadata live in
collapsed details. Empty features are not represented as working buttons.

## Data and migration contracts

New projects use `more_books_v1` IndexedDB stores: projects (metadata/tree/trash), scenes
(independent rich documents), snapshots, attachments, drafts, operations and protection.
The database upgrades in place from version 1 to version 2. Folder permissions and
handles stay only in the protection store and are never exported. Scene writes and count updates
are transactional. A stale scene revision creates a recovery snapshot instead of
silently overwriting another tab. Structure writes reject stale project revisions.
The editor holds only the active scene and a bounded recent undo cache; compilation
and explicit archive operations may assemble much more content. Search streams
records with an IndexedDB cursor. No universal hardware performance claim is made.

Existing cloud Writer files stay compatible. **Book project** creates a local copy;
it does not replace the original or silently migrate cloud documents. Local projects
are not cloud-synced and are not collaborative. Project ZIP backup/restore is the
portable interchange, with binary attachments and snapshot history. A restore uses
new identities and resets AI consent. Browser site-data deletion deletes local
projects; external backups remain necessary. Journal writes precede the main scene transaction, which clears that journal only
on an accepted save or after retaining a conflict snapshot. OS/browser termination
before the journal commits can still lose the last edit. Failed-save recovery
creates separate scenes instead of overwriting accepted text. Reviewed recovery
sources stay accessible; there is no permanent manuscript-trash purge in this iteration.

Protection offers external rotating folder ZIP backups via desktop Chrome/Edge
File System Access on HTTPS/localhost. Access is explicitly granted in the browser;
backups run only while the book is open and permission remains granted. The last
successful backup and permission/write errors are visible. On a failed main save,
manual/folder ZIPs also include an in-memory recovery draft, provided existing
project records can still be read; this does not claim the main save succeeded. File writes close before
rotation, which deletes only previously tracked app-created files. Web Locks prevent
concurrent backup writers in supporting browsers, and configuration generations
prevent an in-flight backup from overwriting a newer pause/folder setting. Manual
ZIP remains the fallback. Automated folder tests use real browser filesystem handles
in an OPFS test directory; physical/removable-drive and cross-browser checks remain.

Manuscript structure has a persistent 30-operation undo/redo log, separate from text
history. Moves preserve newer prose; undo/redo for splits/merges rejects documents
with newer edits. Deleted branches retain their independent scene records. Restored
ZIPs include trash, journals and recovery snapshots, with remapped IDs; structural
history is reset on restore rather than importing device-local operation IDs.

The book application shell has a narrowly scoped static-asset service-worker cache.
It never caches API data, tokens or project documents. Offline reload is supported
only after a successful shell cache installation on HTTPS/localhost. Reference fonts
from external services may fall back to installed fonts offline.

AI is optional, per-project opt-in, and proposed writing requires approval before
insertion. Provider retention/training terms are external to this application; no
unverified provider-wide privacy guarantee is made.

## Release gaps that remain important

- Full UI localization, accessibility audit, scene-switch performance SLA across
  devices, and stress/crash/recovery testing are not complete.
- Customizable colored labels, complete per-session statistics and streaks need work.
  Structural undo is now available for 30 operations with newer-edit guards; it does
  not merge later prose edits across a reverted split or merge.
- Typed relationships, entity reference images, saved criteria filters, a dated/manual
  timeline and bounded reference consistency reports now have working paths. See
  [BOOK_AUTHOR_TOOLS.md](BOOK_AUTHOR_TOOLS.md). Interactive graphs/map editing, freeform
  spatial planning and semantic plot/fact reasoning are not implemented.
- Project-native cloud sync, comments permissions/co-editing, mobile capture/dictation,
  encryption and branch-merge/conflict-resolution UI are not implemented.
- Reader exports now include bundled licensed font embedding in PDF/EPUB, tested
  EPUBCheck fixtures, trim/typography controls, PDF paragraph splitting, logical folios
  and DOCX sections. See [BOOK_PUBLISHING.md](BOOK_PUBLISHING.md). Arbitrary custom font embedding,
  print bleed/crop marks, KDP/Ingram certification, advanced verse/drop-cap
  typography, complex scripts, cross-scene references and complex chart export need further work.
  PDF tables/footnotes/dynamic fields and unsupported inline marks are blocked by
  preflight. DOCX references the bundled family but does not embed it.
- Preview-first book import now supports DOCX, Markdown, TXT, RTF and common zipped
  Scrivener v2/v3 layouts, with original files/reports, independent scene documents
  and transactional creation. See [BOOK_IMPORTS.md](BOOK_IMPORTS.md). Complex Word/RTF
  layout, source revision/comment history and broader Scrivener compatibility remain
  incomplete; this is not a universal lossless interchange implementation.
- Local English (US) vocabulary/custom dictionary reports, mechanical grammar/style
  checks, optional live/preview punctuation and focus/typewriter controls now exist.
  Native spelling uses its separate browser dictionary. Full multilingual/contextual
  grammar, advanced typography, split editor, sprints and TTS remain incomplete.

## Evidence

`test-writer-project.js`: hierarchy/cycle checks, scene split/merge/comments, branch
copy, stale-write recovery, compile exclusions/style preservation, attachment archive
roundtrip/CRC checks, EPUB package checks, and 500,000-word cursor-search timing.
`test-writer-project-ui.js`: application-level project workflow and reload tests.
`test-writer-author.js`: local dictionary/grammar, guarded/snapshotted corrections,
rich-text/comment-safe punctuation and undo, focus controls, images/relations, saved
views, timeline/reference reports and archive restore with no provider calls.
`test-writer-import.js`: compressed DOCX/Scrivener fixtures, Markdown/TXT/RTF, Unicode,
chapter/scene detection, mark offsets, source retention/archive roundtrip, ZIP guards,
transaction rollback and preview/cancel/create/reload with the original book retained.
`test-writer-publishing.js`: Unicode/font embedding, PDF text completeness, trim sizes,
front/body numbering, DOCX section XML, persisted Compile controls, optional official
EPUBCheck invocation (5.2.1 used for this iteration with zero errors/warnings).
`test-writer-protection.js`: in-place v1 database migration; moves/split/merge undo
and redo; stale-write and newer-prose guards; trash/archive restoration; forced main
save failure followed by latest-draft recovery after reload; actual editor cursor
split/merge and structural history; folder backup rotation, permission loss and
failed-write preservation; folder controls through a browser filesystem test backend.
`test-writer-book.js` / `test-writer-book-browser.js`: flat-book compatibility,
first/single-page chapter insertion and undo/redo, heading repaint, empty-page caret,
and focused block insertion with undo.
Existing Writer engine suite still has the previously recorded `moreLoad.pane`
assertion failure; this iteration does not claim a green full suite.

## Complete traceability

IDs use source section and item order. The source preserves every requirement,
including intentionally excluded features and priority guidance.

| ID | Priority | Status | Requirement |
|---|---|---|---|
| 1.01 | Must | Partial / integration or validation remains | Create/open/close a "book project" as a single container (folder-based or bundled file) holding manuscript, notes, research, and settings. |
| 1.02 | Must | Implemented | Multiple projects openable; recent-projects list. |
| 1.03 | Must | Partial / integration or validation remains | Auto-save at configurable intervals (e.g., every 30s) plus save-on-blur. |
| 1.04 | Must | Partial / integration or validation remains | Crash recovery: restore unsaved work after abnormal exit. |
| 1.05 | Must | Implemented | Manual snapshots/versions per scene or per chapter, with restore. |
| 1.06 | Must | Implemented | Automatic version history (e.g., hourly/daily rollback points). |
| 1.07 | Should | Partial / integration or validation remains | Project templates: novel, novella, memoir, non-fiction, picture book, screenplay-adjacent prose. |
| 1.08 | Should | Partial / integration or validation remains | Duplicate/clone project (for branching drafts). |
| 1.09 | Should | Implemented | Project metadata: title, subtitle, series name, series number, author name, genre, target audience, language, ISBN (optional), word-count target. |
| 1.10 | Nice | Partial / integration or validation remains | Cloud sync across devices (own backend or Dropbox/iCloud/Google Drive integration). |
| 1.11 | Nice | Partial / integration or validation remains | Import from Word/DOCX/Markdown/Scrivener/plain text, preserving chapter breaks. |
| 2.01 | Must | Implemented | Hierarchical tree: Book → Part → Chapter → Scene, unlimited depth, drag-and-drop reorder. |
| 2.02 | Must | Implemented | Each node is an independent document (scene), editable separately, assembled virtually. |
| 2.03 | Must | Partial / integration or validation remains | Create/rename/delete/duplicate/move nodes. |
| 2.04 | Must | Implemented | Collapse/expand branches; collapse-all. |
| 2.05 | Must | Partial / integration or validation remains | Split a scene at cursor; merge two scenes. |
| 2.06 | Must | Implemented | Status per node: Draft / Revised / Final / Needs Work / Cut (customizable). |
| 2.07 | Must | Partial / integration or validation remains | Label/tag per node (color-coded), filterable. |
| 2.08 | Must | Implemented | Per-node synopsis/summary field (short description shown in outline). |
| 2.09 | Must | Implemented | Per-node word count and target. |
| 2.10 | Must | Partial / integration or validation remains | "Include in compile/export" toggle per node (so cut scenes stay in project but don't export). |
| 2.11 | Must | Partial / integration or validation remains | Chapter/scene numbering that auto-updates on reorder. |
| 2.12 | Should | Implemented | Virtual "index cards" (corkboard) view of scenes. |
| 2.13 | Should | Partial / integration or validation remains | Outline view: spreadsheet-like rows (title, synopsis, status, label, word count, target, POV, date). |
| 2.14 | Should | Partial / integration or validation remains | Collections/smart folders: saved filters (e.g., "all scenes from Villain's POV," "all unwritten scenes"). |
| 2.15 | Should | Partial / integration or validation remains | Freeform board/canvas view for rearranging cards spatially. |
| 2.16 | Should | Implemented (30 operations; newer-edit guard) | Undo/redo across structural operations (not just text). |
| 2.17 | Nice | Planned | Timeline view mapping scenes to in-story dates. |
| 2.18 | Nice | Planned | Multiple simultaneous manuscripts in one project (e.g., main + companion novella). |
| 3.01 | Must | Partial / integration or validation remains | Rich text: bold, italic, underline, strikethrough, headings, blockquote, lists, horizontal rule. |
| 3.02 | Must | Partial / integration or validation remains | Paragraph styles (body, heading 1–3, quote, verse/poetry). |
| 3.03 | Must | Partial / integration or validation remains | Font family/size/color, line spacing, paragraph spacing, first-line indent, alignment. |
| 3.04 | Must | Partial / integration or validation remains | Find & replace (in current doc, current chapter, whole manuscript; with regex option). |
| 3.05 | Must | Partial / integration or validation remains | Spell check (multi-language, custom dictionary, add-to-dictionary). |
| 3.06 | Must | Partial / integration or validation remains | Grammar/style check (basic: repeated words, double spaces, capitalization after periods). |
| 3.07 | Must | Partial / integration or validation remains | Undo/redo with generous depth. |
| 3.08 | Must | Partial / integration or validation remains | Word/character count: current scene, current chapter, selection, whole book. |
| 3.09 | Must | Partial / integration or validation remains | Auto-correct and smart quotes (curly quotes, em-dashes, ellipses). |
| 3.10 | Must | Partial / integration or validation remains | Paste-as-plain-text. |
| 3.11 | Should | Partial / integration or validation remains | Focus mode / distraction-free (hide all UI except text). |
| 3.12 | Should | Partial / integration or validation remains | Typewriter scrolling (keep cursor vertically centered). |
| 3.13 | Should | Partial / integration or validation remains | Paragraph/sentence focus (dim everything except current paragraph/sentence). |
| 3.14 | Should | Partial / integration or validation remains | Full-screen mode. |
| 3.15 | Should | Partial / integration or validation remains | Markdown shortcuts (type `#` → heading, `**text**` → bold). |
| 3.16 | Should | Partial / integration or validation remains | Inline comments/annotations (highlight text, attach note; not counted in word count; resolvable). |
| 3.17 | Should | Partial / integration or validation remains | Highlights in multiple colors for self-marking. |
| 3.18 | Should | Partial / integration or validation remains | Footnotes/endnotes. |
| 3.19 | Should | Partial / integration or validation remains | Bookmarks within a document. |
| 3.20 | Should | Partial / integration or validation remains | Customizable keyboard shortcuts. |
| 3.21 | Nice | Partial / integration or validation remains | Split-editor view (two scenes side by side, or same scene at two positions). |
| 3.22 | Nice | Partial / integration or validation remains | Read-aloud / text-to-speech (for proofreading by ear). |
| 3.23 | Nice | Partial / integration or validation remains | Writing sprints / Pomodoro timer integrated. |
| 3.24 | Nice | Partial / integration or validation remains | Ambient soundscapes (optional, off by default). |
| 4.01 | Must | Implemented | Outline editor separate from manuscript (plan first, write later). |
| 4.02 | Must | Implemented | Synopsis field per node (see §2). |
| 4.03 | Must | Implemented | Story-structure templates: three-act, four-act, hero's journey, save-the-cat, seven-point, romance beat sheet — as optional overlays. |
| 4.04 | Should | Implemented | Beat sheet view: assign beats to scenes, see coverage. |
| 4.05 | Should | Partial / integration or validation remains | Chapter-by-chapter summary document. |
| 4.06 | Should | Partial / integration or validation remains | POV tracker: assign POV character per scene; filter/see balance. |
| 4.07 | Should | Partial / integration or validation remains | Subplot tracker: tag scenes by subplot; see each subplot's arc. |
| 4.08 | Nice | Planned | Character-arc grid: characters × chapters matrix. |
| 4.09 | Nice | Planned | Tension/pace graph: manually rate each scene; visualize curve. |
| 5.01 | Must | Partial / integration or validation remains | Character entries: name, aliases, role (protagonist/antagonist/supporting/minor), age, appearance, personality, motivation, goal, conflict, flaw, backstory, relationships (link to other characters), arc notes, voice/speech notes, photo/reference image. |
| 5.02 | Must | Partial / integration or validation remains | Location entries: name, description, geography, history, rules, associated characters, reference images. |
| 5.03 | Must | Partial / integration or validation remains | Item/object entries (especially for fantasy/sci-fi): name, description, rules, owner, appearances. |
| 5.04 | Must | Partial / integration or validation remains | Organization/group/faction entries. |
| 5.05 | Must | Implemented | Custom entry types (user-defined: e.g., "Magic System," "Timeline Event," "Culture"). |
| 5.06 | Must | Implemented | Link entries to scenes ("appears in") and see reverse index. |
| 5.07 | Must | Implemented | Search across all entries. |
| 5.08 | Should | Partial / integration or validation remains | Relationship map/graph visualization. |
| 5.09 | Should | Partial / integration or validation remains | Consistency checker: flag a character acting "out of character" only if you define rules; at minimum flag name spelling variants and age contradictions you've entered. |
| 5.10 | Should | Planned | Name generator (cultural/linguistic presets). |
| 5.11 | Nice | Planned | Family tree builder. |
| 5.12 | Nice | Planned | Map upload with pins linked to locations. |
| 6.01 | Must | Implemented | Free-form notes per project, per chapter, per scene. |
| 6.02 | Must | Implemented | Attach files: images, PDFs, DOCX, audio, video (view/play in-app or open externally). |
| 6.03 | Must | Implemented | Web clippings: paste URL + captured text/screenshot. |
| 6.04 | Must | Implemented | Research folder separate from manuscript tree. |
| 6.05 | Should | Partial / integration or validation remains | Side-by-side reference panel while writing (open a note/image/PDF next to the editor). |
| 6.06 | Should | Partial / integration or validation remains | Split-screen: manuscript + research simultaneously. |
| 6.07 | Should | Partial / integration or validation remains | Tag and search research items. |
| 6.08 | Nice | Planned | Built-in web browser for research without leaving app. |
| 6.09 | Nice | Partial / integration or validation remains | OCR on images/PDFs to make them searchable. |
| 6.10 | Nice | Partial / integration or validation remains | Citation capture (for non-fiction). |
| 7.01 | Must | Partial / integration or validation remains | Global search across manuscript, notes, story bible, research (with filters by type). |
| 7.02 | Must | Implemented | Quick-open / command palette (jump to any scene/character/note by name). |
| 7.03 | Must | Implemented | Find & replace project-wide. |
| 7.04 | Must | Implemented | Breadcrumb navigation (Book > Part > Chapter > Scene). |
| 7.05 | Should | Partial / integration or validation remains | Saved searches / smart collections. |
| 7.06 | Should | Partial / integration or validation remains | Back/forward navigation history. |
| 7.07 | Nice | Partial / integration or validation remains | Search by status/label/POV/date written. |
| 8.01 | Must | Implemented | Daily word-count goal; progress indicator. |
| 8.02 | Must | Implemented | Session word-count goal. |
| 8.03 | Must | Implemented | Full-manuscript target word count; progress bar. |
| 8.04 | Must | Implemented | Deadline setting with projected daily target ("you need X words/day to finish by date"). |
| 8.05 | Must | Partial / integration or validation remains | Writing history: words written per day/session, streak counter. |
| 8.06 | Should | Partial / integration or validation remains | Per-chapter/per-scene word targets with over/under indicators. |
| 8.07 | Should | Partial / integration or validation remains | Calendar heatmap of writing activity. |
| 8.08 | Nice | Partial / integration or validation remains | Achievements/milestones (e.g., "10k words," "finished draft"). |
| 8.09 | Nice | Partial / integration or validation remains | Export writing stats as CSV. |
| 9.01 | Must | Implemented | Track changes / suggestion mode (for self-editing or editor feedback). |
| 9.02 | Must | Implemented | Comments with resolve/reopen; comment list panel. |
| 9.03 | Must | Partial / integration or validation remains | Compare versions (diff view between snapshots). |
| 9.04 | Must | Partial / integration or validation remains | Global find for crutch words (filter words: "just," "really," "very," "she saw," "he felt"; overused adverbs; passive voice) — report, not auto-change. |
| 9.05 | Should | Partial / integration or validation remains | Readability statistics (Flesch-Kincaid, grade level). |
| 9.06 | Should | Partial / integration or validation remains | Repetition detector (same word/phrase within N words). |
| 9.07 | Should | Partial / integration or validation remains | Dialogue/prose ratio per chapter. |
| 9.08 | Should | Partial / integration or validation remains | Proofing list: project-wide list of flagged items to fix one by one. |
| 9.09 | Nice | Planned | Style-sheet generator (consistent spellings, capitalization of invented terms). |
| 9.10 | Nice | Partial / integration or validation remains | Beta-reader mode: share read-only link/file with comment permission only. |
| 10.01 | Must | Implemented | Compile/export selected nodes only (respect "include in export"). |
| 10.02 | Must | Implemented | Export formats: DOCX, PDF, EPUB 2/3, plain text, Markdown, RTF. |
| 10.03 | Must | Partial / integration or validation remains | Standard manuscript format preset: double-spaced, 12pt Courier/Times, 1" margins, header with Author / Title / page number, chapter starts on new page, `#` or blank line for scene breaks. |
| 10.04 | Must | Implemented | Chapter heading styles auto-applied from structure. |
| 10.05 | Must | Partial / integration or validation remains | Front/back matter: title page, copyright page, dedication, acknowledgments, about the author, table of contents (auto-generated). |
| 10.06 | Must | Implemented | Customizable separators (scene break glyphs: `* * *`, `#`, blank). |
| 10.07 | Must | Partial / integration or validation remains | Page size (A4, US Letter, 6×9, 5.5×8.5, custom) and margins. |
| 10.08 | Must | Partial / integration or validation remains | Font embedding for EPUB/PDF. |
| 10.09 | Should | Partial / integration or validation remains | Export presets per destination: "Agent submission," "Self-publish paperback," "E-book," "Beta readers." |
| 10.10 | Should | Partial / integration or validation remains | Export stylesheets: write in one format, export in another (e.g., write in Markdown, export formatted DOCX). |
| 10.11 | Should | Partial / integration or validation remains | Include/exclude comments and synopses in export (off by default). |
| 10.12 | Should | Implemented | EPUB metadata (title, author, language, cover image, ISBN). |
| 10.13 | Should | Implemented | Cover image upload and embedding. |
| 10.14 | Should | Partial / integration or validation remains | Print-ready PDF with bleed/crop marks (for self-publishers). |
| 10.15 | Nice | Partial / integration or validation remains | KDP/IngramSpark-ready presets. |
| 10.16 | Nice | Partial / integration or validation remains | Audiobook script export (dialogue-tagged). |
| 10.17 | Nice | Partial / integration or validation remains | Batch export multiple formats at once. |
| 11.01 | Must | Partial / integration or validation remains | Smart quotes, em/en dashes, ellipses, non-breaking spaces. |
| 11.02 | Must | Partial / integration or validation remains | Automatic scene-break handling. |
| 11.03 | Must | Partial / integration or validation remains | First-line indent and no-indent-after-break rules. |
| 11.04 | Must | Partial / integration or validation remains | Widow/orphan control in export. |
| 11.05 | Should | Partial / integration or validation remains | Drop caps (export). |
| 11.06 | Should | Partial / integration or validation remains | Custom chapter-heading templates. |
| 11.07 | Should | Partial / integration or validation remains | Poetry/verse formatting (preserve line breaks, no indent). |
| 11.08 | Nice | Partial / integration or validation remains | Typographic ligatures and kerning controls. |
| 11.09 | Nice | Planned | Custom fonts upload (for self-publishing). |
| 12.01 | Must | Implemented | Export a read-only copy for beta readers (PDF/EPUB/DOCX). |
| 12.02 | Should | Partial / integration or validation remains | Share project or selected chapters with role permissions: view / comment / edit. |
| 12.03 | Should | Partial / integration or validation remains | Real-time co-editing (at least for editor–author pairs). |
| 12.04 | Should | Partial / integration or validation remains | Comment threads with @mentions and notifications. |
| 12.05 | Nice | Partial / integration or validation remains | Change-tracking handoff between author and editor (accept/reject per change). |
| 12.06 | Nice | Partial / integration or validation remains | Version-branch merge (if two people edit offline). |
| 13.01 | Must | Implemented | Local-first storage (works offline; no forced cloud). |
| 13.02 | Must | Partial / integration or validation remains | Automatic backups (local, rotating, restorable). |
| 13.03 | Must | Implemented | Export entire project as a portable archive (zip) for migration. |
| 13.04 | Must | Partial / integration or validation remains | Clear data-ownership policy; no training on user manuscripts without opt-in. |
| 13.05 | Should | Partial / integration or validation remains | Encryption at rest (optional password on project). |
| 13.06 | Should | Partial / integration or validation remains | Sync conflict resolution (never silently overwrite). |
| 13.07 | Nice | Partial / integration or validation remains | End-to-end encrypted cloud sync. |
| 14.01 | Must | Partial / integration or validation remains | Light/dark themes; sepia/warm-paper mode. |
| 14.02 | Must | Partial / integration or validation remains | Adjustable font, size, line height, page width, margins in editor. |
| 14.03 | Must | Partial / integration or validation remains | Screen-reader compatibility and keyboard-only navigation. |
| 14.04 | Must | Partial / integration or validation remains | UI localization (at least English + major languages). |
| 14.05 | Should | Partial / integration or validation remains | Dyslexia-friendly font option (OpenDyslexic). |
| 14.06 | Should | Partial / integration or validation remains | High-contrast mode; colorblind-safe labels. |
| 14.07 | Should | Partial / integration or validation remains | Customizable workspace layouts (panels dockable/hideable). |
| 14.08 | Nice | Partial / integration or validation remains | Per-project theme (mood-setting). |
| 14.09 | Nice | Partial / integration or validation remains | RTL language support. |
| 15.01 | Must | Partial / integration or validation remains | Handle 500k+ word manuscripts without lag (lazy-load scenes; don't load whole book into memory). |
| 15.02 | Must | Partial / integration or validation remains | Instant scene switching (<100ms perceived). |
| 15.03 | Must | Partial / integration or validation remains | No data loss on crash (journaled writes). |
| 15.04 | Must | Partial / integration or validation remains | Search across 500k words in <1s. |
| 15.05 | Should | Partial / integration or validation remains | Background indexing for search/stats. |
| 15.06 | Nice | Planned | Native apps (Windows/macOS/Linux) + web + mobile companion for capture. |
| 16.01 | Should | Partial / integration or validation remains | Mobile app or companion for writing on the go (phone/tablet), syncing with desktop. |
| 16.02 | Should | Partial / integration or validation remains | Quick-capture inbox: jot ideas/notes into a project from anywhere, sort later. |
| 16.03 | Nice | Partial / integration or validation remains | Voice dictation / speech-to-text capture. |
| 16.04 | Nice | Partial / integration or validation remains | Offline mobile editing with sync-on-reconnect. |
| 16.05 | Nice | Partial / integration or validation remains | Apple Watch / widget quick note (edge case). |
| 17.01 | Must | Implemented | In-app tutorial / sample project showing structure, story bible, compile. |
| 17.02 | Must | Implemented | Searchable help docs and keyboard-shortcut reference. |
| 17.03 | Should | Partial / integration or validation remains | Contextual tips on first use of each feature. |
| 17.04 | Should | Implemented (Word/Scrivener/Google Docs guide) | Import guide from common tools (Word, Scrivener, Google Docs). |
| 17.05 | Nice | Partial / integration or validation remains | Video walkthroughs; community forum. |
