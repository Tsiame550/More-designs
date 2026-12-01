# Importing a manuscript

Open **Projects → Import a book**, or **Compile → Import a manuscript**. Select a
file, inspect the outline and conversion notes, then choose **Create imported book**.
Import always creates a separate local book. Previewing or cancelling creates
nothing, and importing does not replace the open manuscript or other books.

The imported project contains the original upload as a Research attachment,
an **Import report** research note, and an **Imported original** snapshot for
each manuscript item. Export a project ZIP from Protection/Compile for a portable
backup, including these source files and snapshots.

## Word and Google Docs

Use `.docx`. Save older `.doc` documents as DOCX first. In Google Docs, download
**Microsoft Word (.docx)**. Use **Heading 1** for chapter titles, or explicit
`Chapter One`, `Chapter 1`, etc. labels. Preview lets you choose Heading 1,
Heading 2, chapter/part labels, or one chapter if automatic detection is wrong.

Conversion preserves text, chapter headings, basic bold/italic/underline/strike,
links, line and explicit page breaks, lists, table text and embedded images.
Word title/author/language metadata is read when available. Initial pages before
the first chapter remain opening pages. Imported chapter titles are kept verbatim
when compiling, rather than being renumbered into different titles.

This is a content conversion, not a replica of Word pagination: exact fonts,
spacing, styles, headers/footers, revision history and comments may differ or stay
only in the original. Footnotes/endnotes become ordinary reference text; check
placement and numbering. Word comments are not turned into Writer threads.
Use Compile's print settings to typeset the imported manuscript.

## Markdown and plain text

Markdown supports ATX/Setext headings, basic nested emphasis, code spans/blocks,
links, images, lists, blockquotes and simple pipe tables. Simple front matter can
supply `title`, `author` and `language`. Advanced Markdown, raw HTML and footnote
notation are retained as visible text rather than executed or converted into
full document features. Relative/remote image references remain reference text;
this importer never fetches manuscript image URLs. Embedded supported raster
images can be retained. Unsafe/local link targets are removed, keeping their text.

Plain text accepts UTF-8 (with/without BOM) and UTF-16 with a BOM. Blank lines
separate paragraphs; other line breaks remain in the paragraph. Standalone
`Chapter …` and `Part …` lines can define structure, even without a blank line
following them. Text with no detected structure becomes a chapter with a scene.

For both formats, standalone `***`, `* * *`, `#` or `⁂` markers can separate scenes.
Turn off scene splitting to keep them in the imported text. Trailing scene markers
can produce an empty final scene. Use the preview rather than assuming every
heading should be a chapter. Detection is English-label based; use heading-based
splitting or one chapter for other label conventions.

## Scrivener

ZIP the **complete** `.scriv` project folder, including its `.scrivx` manifest and
`Files` directory. Import that ZIP. A lone `.scrivx` file contains structure, not
the manuscript, so it cannot supply the book text. Only one project per ZIP is
accepted. Exporting DOCX from Scrivener is an alternative for unsupported projects.

The importer recognizes the modern `Files/Data/<UUID>/content.rtf` layout and
older `Files/Docs/<ID>.rtf` layout. It reads manuscript binder order and nesting,
folder/scene titles, basic RTF text/emphasis, synopses, labels, statuses and
Include-in-Compile flags. Folders with child folders become parts; leaf folders
become chapters; text items become scenes (or chapters when they contain children).

Research text and scene notes become research notes; supported archive resources
are retained as attachments. Missing manuscript text causes an error rather than
creating a silently incomplete book. Source trash, snapshots, comments, advanced
RTF formatting/objects and application-specific metadata remain in the original
ZIP. They are not converted into native Writer history or trash. Explicitly
included source status `Cut` is renamed `Cut (source status)` so Writer's special
Cut status cannot silently exclude that writing.

Standalone `.rtf` files are also accepted. RTF preserves basic emphasis,
paragraph alignment, Unicode escapes and common legacy codepages. Tables become
tab-separated paragraphs; images, footnotes, comments and advanced layout remain
in the source. Conversion notes flag these limitations.

## Limits and integrity

Uploads are limited to 25 MiB. ZIPs allow up to 10,000 entries, 80 MiB declared
expanded data and 25 MiB per entry. Standard stored/deflated, unencrypted ZIPs are
supported; ZIP64/multipart/symbolic-link archives are not. Directory/path and size
checks run first, then every entry is expanded within bounds and CRC-checked
before converters run. No archive files are extracted into a server filesystem.
All parsing happens locally. Parsed documents still use browser memory; very
large or unusual projects need further compatibility/performance testing.

Creating a book writes its project, scenes, original snapshots, research and
source attachments in one IndexedDB transaction. A storage error aborts that
transaction, leaving no partially imported book. Browser storage limits still
apply; keep the source file and an external backup.

Run `CHROMIUM_PATH=/usr/bin/chromium npm run test:imports` for compressed DOCX and
Scrivener fixtures, Markdown/TXT/RTF conversion, Unicode and marks, source retention,
ZIP checksum/path checks, storage-failure rollback and the preview/cancel/create
browser workflow. Real-world Scrivener variations and complex Word/RTF layouts
remain compatibility work; these fixtures are not a universal import guarantee.
