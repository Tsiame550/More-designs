# Writing and planning tools

These tools belong to a local book project. They use no AI provider and do not
send manuscript text to a spelling/grammar service. Their settings, dictionary,
references, images, links, timeline metadata and saved-view definitions are included
in project ZIP backups/restores.

## Writing controls and dictionary

Open **Writing tools** in the workspace bar (also available in Revision). Save the
preferences to return to the manuscript. Options include:

- Smart English-style quotation marks, apostrophes, double-hyphen dashes and
  three-dot ellipses while typing prose. Pasted text, composition/IME input,
  code/link spans and suggestion mode are not automatically converted.
- Paragraph focus, which dims surrounding paragraphs, and typewriter scrolling,
  which keeps the caret near the canvas midpoint. These are view controls and
  do not alter compiled typography.
- The existing distraction-free focus mode, with **Exit focus** or Escape to leave.
- Browser spelling underlines, using the project's language code.
- A book-specific custom dictionary of up to 2,000 words, one per line. Import/export
  a UTF-8 TXT list; importing a list updates the form and Save applies it.

Writer's custom dictionary applies to its own English (US) report. It cannot
programmatically change the browser/OS spelling dictionary. Browser underlines can
therefore disagree; turn them off if preferred. Story Bible names and alias tokens
are also accepted by the local report. Custom possessives and known hyphenated
components are accepted. Non-English spelling still relies on the browser; the
local vocabulary is not a multilingual proofreader.

The local vocabulary is a generated, licensed SCOWL/Hunspell-derived word list in
`dictionaries/en-US/`, with attribution. `scripts/build-writer-dictionary.py` can
rebuild it from an installed `en_US.aff`/`en_US.dic` directory. This is a bounded
report vocabulary, not a complete Hunspell engine or a guarantee that an unlisted
word is wrong.

## Revision reports and corrections

In **Revision → Writing & proofreading**, choose the current item or included
manuscript. Reports check prose blocks for possible repeated words, internal
spacing, spaces before punctuation, sentence capitalization, a small set of
English usage patterns and optional English spelling/style issues. Code/link
ranges are skipped. Tables and advanced linguistic grammar are not covered.
Style flags include long sentences and possible passive constructions; fiction,
dialect, abbreviations, poetry and intentional repetition can produce false positives.

Reports show at most 200 suggestions and may stop scanning at that limit. Go to a
passage, edit a suggested correction, apply it, add a spelling to the dictionary,
or ignore it for the current report. A correction verifies the exact source block
has not changed; otherwise rerun the report. Each applied correction keeps an
original snapshot. Corrections in the active scene also enter its ordinary text
undo history. After a correction, other hits in that block are cleared because
ranges may have shifted. Rerun for current results. Suggestion mode must be off
before direct corrections.

**Preview smart punctuation** offers a before/after preview for existing prose in
the selected item (up to ten changed-passage previews; the whole item is converted).
Applying it keeps a snapshot and preserves basic rich marks
and anchored comment ranges. It skips headings, code/link spans and scene-marker
paragraphs. Quotation rules are English-style heuristics, not locale-aware
linguistic typography. Live conversions have a literal-text undo step so authors
can retain straight punctuation deliberately.

## Planning views and saved filters

**Plan** offers Outline, Board, Timeline and Consistency views. The existing story
beat overlays remain optional. Expand **Filter manuscript & save a view** to filter
by title/synopsis/metadata keyword, item kind, status, label, POV, compile inclusion,
or zero words. Save a named view and choose it from the sidebar's saved-view menu.
Definitions are dynamic criteria, not copied scenes or stored result IDs.

The sidebar keeps matching ancestors for context. Included/excluded filtering
respects excluded/Cut parent branches. Clear a filter or choose **All manuscript
items** to see everything. Adding an item clears the temporary filter and opens
the new item. Saved definitions survive reload and ZIP restore; current view
selection is session-local. Deleting a saved view does not delete writing.

## Story Bible images and relationships

Save an entry, then add a reference image or structured relationship below its
edit form. PNG/JPEG/WebP uploads under 5 MiB/25 megapixels are resized to at most
640 pixels on the long side and kept in local attachment records, separate from
the small project metadata written during typing. They stay out of manuscript reader
exports but are included in complete project ZIPs. Replaced/unlinked image files
remain available as Research attachments; removing an image association does not
permanently erase its file. Uploading/replacing an image
preserves the current entry form's unsaved name/description fields by saving them
together.

Relationships link another existing entry with a label such as sister, rival,
owner or member. The target entry lists incoming links. Links are directional;
Writer does not invent inverse labels, biological facts or causal relationships.
The older free-text Relationships field remains available. Deleting a referenced
entry leaves a detectable missing target instead of silently inventing a replacement.
Scene links to deleted/missing items stay selectable until explicitly removed.

Interactive relationship graphs, map editors, spatial freeform boards and
AI-based character/plot fact reasoning remain future work.

## Timeline and consistency

In **Plan → Timeline**, schedule the selected item or edit a scheduled row. Start
and optional end values accept ISO dates (`YYYY-MM-DD`, optionally `THH:mm`) or
fictional labels such as Day 2. Calendar dates sort first; labels sort naturally.
Manual numeric positions provide a custom sequence. Notes describe events without
being inserted into prose. Sorting this view never reorders the manuscript or
changes compile order. Clear both dates and manual position to unschedule an item.

**Consistency** checks explicit references: duplicate names/aliases, broken or
self-targeted relationships, scene links to missing/deleted items, unmatched POVs,
invalid ISO dates and an end before its start. It also checks literal included-text
mentions for capitalization variants and missing appearance links. Add an appearance
link only after reviewing the match. Results do not rewrite prose or verify the
truth of the story.

Mention scanning is bounded to 200 entries, 20 names/aliases per entry and terms
of 3–160 characters; results are capped at 200 and the report flags caps. These
are reference checks, not typo inference or semantic continuity analysis. Case
variants, flashbacks, shared names and incidental mentions need an author's judgment.
References changed after a report should be rechecked.

## Validation

`CHROMIUM_PATH=/usr/bin/chromium npm run test:author` covers local/custom spelling,
mechanical grammar, stale-fix rejection, snapshots, punctuation/marks/comments,
live literal undo, correction undo/redo, passage navigation, focus preferences,
images/links, saved filters, date/manual ordering, reference checks and ZIP restore.
The browser test asserts no AI provider requests. The full book regression target
includes these checks alongside import, publishing, protection and offline checks.
