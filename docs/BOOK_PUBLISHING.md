# Book publishing

Open **Compile** in a local book project. Choose **Print book interior** or
**Agent submission**, then an output format. **Check book** checks supported
content, metadata, image decoding and font coverage before download. It does
not run EPUBCheck in the browser or certify printer acceptance.

## Print layout

Supported trims: 6 × 9, 5.5 × 8.5, 5 × 8 inches, A5, A4, US Letter, and custom
100–300 mm wide by 150–420 mm high. Expand **Page layout & typography** to set
inside/outside/top/bottom margins, an additional binding gutter, body point size,
line spacing, first-line indentation, running headers and folios.

The inside margin includes the gutter and switches sides on facing PDF/DOCX
pages. Cover/title/copyright pages have no printed folios. Other opening pages
use Roman numerals; the main text restarts at 1 and back matter continues it.
Submission uses Letter, one-inch margins, 12-point text, double spacing, and
continuous Arabic page numbering in the header. Chapter boundaries start new
pages. Body paragraphs after headings or scene separators have no first-line
indent. Long PDF paragraphs split across pages with widow/orphan guards.

PDF includes document title/author, logical page labels and heading bookmarks.
DOCX uses Word sections, page-number fields, mirrored-margin settings, paragraph
indentation and keep-with-next properties. Its table-of-contents field can be
updated in Word. Pagination can vary in Word because it uses its own layout engine.
The print controls affect compiled copies, not original scene documents.

## Fonts and ebooks

PDF and EPUB embed unmodified Liberation Serif Regular/Bold/Italic/BoldItalic
under SIL OFL 1.1. The source fonts and attribution are in `fonts/book/`; EPUB
includes the license. This avoids installed-font permission prompts and silent
substitution. DOCX references the family but does not embed its files; install
Liberation Serif when you need the same family in Word. Custom font embedding
is not implemented. The static offline shell caches the bundled font assets.

EPUB is reflowable: trim dimensions, running headers and printed folios do not
apply to the reader's screen. EPUB 2 includes NCX; EPUB 3 includes NCX and a
navigation document. Both include metadata, a cover-image declaration, embedded
font faces, rich inline formatting, continuous ordered lists and supported images.
Reader settings can override typography.

## Limits to check before publication

- The built-in font covers Latin, Greek and Cyrillic. Missing glyphs and scripts
  needing unsupported shaping are blocked. This is not multilingual shaping support.
- Publishing preflight blocks unsupported blocks/inline marks, dynamic fields,
  footnotes and external images rather than silently dropping them. PDF tables
  are not yet supported by the book layout; use DOCX or EPUB. Advanced tables,
  cross-references, nested lists and complex scholarly apparatus need further work.
- Use embedded PNG/JPEG artwork. Images fit proportionally inside the page; no
  bleed/crop marks or wraparound/spine cover generation is provided. Check image
  resolution and proof every page. There is no KDP/Ingram/PDF-X certification.
- A passing sample fixture does not certify every future manuscript. Validate
  the actual EPUB and review the actual PDF before distribution.

## Verification

`CHROMIUM_PATH=/usr/bin/chromium npm run test:publishing` checks font parsing,
Unicode extraction, long-paragraph completeness, trim geometry, folio transitions,
DOCX XML, ordered lists, preflight, and persistent Compile controls/downloads.
PDF inspection uses `pdffonts`/`pdftotext` when installed. The full book test target
also runs this suite and existing editor/protection/offline checks.

Download the official [EPUBCheck release](https://github.com/w3c/epubcheck/releases)
and set its jar path for independent validation:

```bash
CHROMIUM_PATH=/usr/bin/chromium EPUBCHECK_JAR=/path/to/epubcheck.jar npm run test:publishing
```

This iteration was checked with EPUBCheck 5.2.1: EPUB 2.0.1 and EPUB 3.3 rules,
zero errors and warnings for the generated cover/front matter/long-text fixtures.
The jar is a developer validation tool, not a runtime dependency or a bundled
service. If it is absent, the test explicitly reports that independent EPUBCheck
was not run.
