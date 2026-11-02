# Megstudio editorial quality standard

Megstudio targets magazine and editorial layout. Judge a release by whether an editor can build, revise, proof, and deliver a real issue without losing work or rebuilding layouts to work around bugs.

## Foundation delivered in this pass

- Layer search, ordering, name selection, keyboard navigation, focus restoration, and group disclosure.
- Nested group movement, canvas resizing and rotation; position and size edits propagate to children.
- Group duplication and copy/paste preserve internal parent links and produce independent copies.
- Ungroup releases children; deletion includes descendants and respects inherited locks.
- Group visibility and locking apply to descendants. Hidden artwork is omitted from the canvas, HTML export, and EPUB.
- Undo/redo and autosave/reload are exercised through the real editor with an isolated file API.
- Cyclic legacy parent links do not hang the layer panel or disappear from search.

Validation:

```sh
npm run test:megstudio
npm run test:megstudio-chrome
npm run test:megstudio-layers-browser
npm run build
```

The browser test uses Playwright's bundled Chromium, or `/usr/bin/chromium` when installed. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to select another installed Chromium. It starts its own local file API and does not access real user documents. Set `MEGSTUDIO_SCREENSHOT` to capture the editor at the end.

## Next release gates

These are outstanding acceptance criteria, not claims about current capabilities.

| Area | Required evidence |
| --- | --- |
| Editorial typography | A real multi-page article reflows through linked frames, flags overset text, preserves paragraph styles, and handles widows, orphans, hyphenation, and font substitution predictably. |
| Layout precision | Nested group transforms, alignment, rotated bounds, masters, spreads, bleed, and image crops retain their geometry through save/reload and export. Cover artwork remains independently editable. |
| Production output | Compare rendered editor pages with exported PDF and EPUB; verify embedded fonts, transparency, bleed, page boxes, image resolution, and PDF/X output with an independent preflight tool. |
| Reliability | Network loss, failed saves, revision conflicts, undo after structural edits, and browser restart recover the intended document without silently overwriting a newer revision. |
| Performance | Benchmark a representative 100-page issue with nested groups, large images, and threaded text. Record input latency, save time, memory, and export time on stated hardware before setting release budgets. |
| Usability | Watch an editorial designer complete a cover, feature spread, corrections round, and print handoff. Resolve blockers found in those tasks before adding unrelated panels or tools. |

Known boundaries of this pass: browser persistence tests use an isolated in-memory API; they do not validate production authentication, database durability, collaboration, or a print provider. Font embedding, color management, complex rotated group bounds, and complete large-issue performance still require dedicated validation. The repository-wide CI command also has a previously identified failure in its separate editor-script check.
