# Writer to-do list

Phased work for Writer (*Design it. Ship it. Own it.*). Each phase ends in a file someone owns or a URL that is live. Not a Word clone.

## Already in the product

Do not rebuild these. Finish the gaps in the phases below.

- Paginated sheets, headers and footers, breaks, columns, zoom
- Styles, tables, charts, images, stamps, QR, barcodes, signatures
- Mail merge, comments, track-changes lite, versions
- Verified citations (DOI before insert; AI does not supply sources)
- DOCX in, Markdown in and out, PDF / HTML / DOCX out
- Handoff to Design, MegStudio, and Forms
- Live URL, ship score, Spine brand kits, form fields on the page

## Phase 1 — The sheet is the truth

The page on screen is the page that prints and the page in the PDF.

- [x] Headers, footers, page numbers, columns, and breaks land in the same place on screen and in PDF
- [x] Print uses the same page boxes as the canvas (no second layout)
- [x] A short doc shows every edge of each sheet; a long doc stacks separate sheets
- [x] Widow, orphan, and keep-with-next so a heading does not sit alone at the bottom of a page

## Phase 2 — Code you can merge

Styles leave Writer as CSS, not as a ribbon preset that dies on export.

- [x] Each Writer style exports as a CSS token (family, size, weight, line height, color, space after)
- [x] HTML export uses those tokens; a developer can edit the CSS without touching the document JSON
- [x] Markdown export stays a clean merge target for git
- [x] Booleans in the document (header on, page numbers, columns) are booleans in the export, not baked-in markup only

## Phase 3 — One session, three outputs

Cloud save, then ship, without rebuilding the document in another tool.

- [x] From one open document: print PDF, owned HTML or Markdown, and a live URL
- [x] The live page uses the same HTML as the export
- [x] Republish updates the URL in place; the previous URL does not fork a second copy
- [x] Status in the bar tells you which of the three is current

## Phase 4 — Ship gate

Publish is blocked until the document is actually ready. This is not a grammar check.

- [x] Block on leftover `{{merge fields}}`
- [x] Block on a required signature that is still blank
- [x] Block on a cross-reference whose target is gone
- [x] Block on a citation that was never verified
- [ ] Block on brand colors or fonts that are not in the applied Spine kit, with a one-click apply
- [x] Each blocker names the page and the block, and jumps there

## Phase 5 — Review that survives the handoff

Comments and suggestions still make sense after the file leaves Writer.

- [ ] Comments export into DOCX and into HTML (anchored to the same block)
- [ ] Accept and reject on suggestions is included in the DOCX handoff
- [ ] A named version can be diffed as text and restored without losing page setup
- [ ] No live cursors in this phase

## Phase 6 — The letter is the form, and the brand travels

- [ ] Fields drawn on the page are the published form; nobody retypes the questions
- [ ] Required, kind, and options on the sheet are the same values Forms publishes
- [ ] Applying a Spine kit updates Writer styles and the exported CSS together
- [ ] The live URL shows the kit, not a default Inter page

## Phase 7 — An edition, shared with MegStudio

Cover, article, and back matter as linked pages. This is the editorial wedge.

- [ ] A Writer document can be a set of pages with one shared master (header, footer, page numbers)
- [ ] The same article updates the MegStudio spread it was sent to
- [ ] Charts stay bound to their table; a table edit updates the chart in Writer and in the spread
- [ ] Scope stays honest: about 500 blocks, not a CMS

## Phase 8 — Stay fast at that scope

Typing must not rebuild every page.

- [ ] Dirty render: only the page that changed is measured and painted again
- [ ] History stores the change, not a full clone of every other page
- [ ] Opening a long document shows page 1 before the rest is measured

## Do not chase

- Real-time cursors and a Google Docs clone
- A Webflow CMS before export and deploy are undeniable
- More AI rewrite modes (improve, shorten, expand are enough)
- Canva-style stickers, memes, or social-only layouts
- Anything that only improves the mockup and has no ship path

## Success check

Open a document → see real page edges → edit → export HTML a developer can commit → export a PDF that matches the sheet → publish a live URL → the ship gate blocks a leftover merge field, a blank signature, and an unverified citation → the same story can update a MegStudio spread.
