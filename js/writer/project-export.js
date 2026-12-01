/* Reader formats and portable projects. ZIP mimetype is first and uncompressed. */
const WriterProjectExport = (/** Initialize the project export module in its private scope. */ () => {
  'use strict';
  const xml = /** Compute xml. Returns the transformed text. */ value => String(value == null ? '' : value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"']/g, /** Complete String.replace.replace; select c. */ c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
  /** Compute rtf. */
  function rtf(doc) {
    const encode = /** Encode value. Returns the result of String.split.map.join. */ value => String(value || '').split('').map(/** Choose the value for the matching condition. */ c => {
      const n = c.charCodeAt(0);
      if ('\\{}'.includes(c)) return '\\' + c;
      if (c === '\n') return '\\line ';
      return n > 127 ? '\\u' + (n > 32767 ? n - 65536 : n) + '?' : c;
    }).join('');
    return '{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Times New Roman;}}\\f0\\fs24\n' + doc.content.map(/** Build the formatted text or choose the value for the matching condition. */ b => b.type === 'pageBreak' ? '\\page\n' : b.type === 'heading' ? '\\b ' + encode(b.text) + '\\b0\\par\n' : encode(b.text) + '\\par\n').join('') + '}';
  }
  /** Compute inline. Returns the result of points.slice.map.join. */
  function inline(block) {
    const text = String(block.text || ''), marks = block.marks || [];
    const points = [...new Set([0, text.length, ...marks.flatMap(/** Complete marks.flatMap; build a result tuple. */ m => [Math.max(0, Math.min(text.length, m.from || 0)), Math.max(0, Math.min(text.length, m.to || 0))])])].sort(/** Compare a with b. */ (a, b) => a - b);
    return points.slice(0, -1).map(/** Reuse result. */ (start, index) => {
      const end = points[index + 1]; let result = xml(text.slice(start, end));
      for (const mark of marks.filter(/** Complete marks.filter. */ m => m.from <= start && m.to >= end)) {
        const tag = { bold: 'strong', italic: 'em' }[mark.type];
        if (tag) result = '<' + tag + '>' + result + '</' + tag + '>';
        if (mark.type === 'underline' || mark.type === 'strike') result = '<span class="' + mark.type + '">' + result + '</span>';
      }
      return result;
    }).join('');
  }
  /** Compute epub. Returns the result of WriterExport.zipStore. */
  function epub(doc, metadata, version = 3, options = {}) {
    const files = [{ name: 'mimetype', data: 'application/epub+zip' }], images = [], headings = [];
    const title = metadata.title || doc.meta?.title || 'Untitled book';
    let body = '';
    const fontFiles = [];
    if (options.fonts) for (const [kind, face] of Object.entries(options.fonts)) { const name = 'fonts/Book-' + kind + '.ttf'; files.push({ name: 'OEBPS/' + name, data: face.bytes }); fontFiles.push({ name, kind }); }
    if (options.license) files.push({ name: 'OEBPS/fonts/LICENSE.txt', data: options.license });
    let listTag = '';
    for (const block of doc.content) {
      if (block.type === 'listItem') { const tag = block.ordered ? 'ol' : 'ul'; if (listTag && listTag !== tag) body += '</' + listTag + '>'; if (listTag !== tag) body += '<' + tag + '>'; listTag = tag; body += '<li>' + inline(block).replace(/\n/g, '<br/>') + '</li>'; continue; }
      if (listTag) { body += '</' + listTag + '>'; listTag = ''; }
      if (block.type === 'heading') { const id = 'section-' + headings.length; headings.push({ id, title: block.text || 'Untitled section' }); body += '<h' + Math.min(3, block.level || 1) + ' id="' + id + '">' + inline(block) + '</h' + Math.min(3, block.level || 1) + '>'; }
      else if (block.type === 'figure') {
        const match = /^data:(image\/(?:png|jpeg|gif|svg\+xml));base64,([a-zA-Z0-9+/=\s]+)$/.exec(block.src || '');
        if (!match) throw Error('EPUB currently needs embedded PNG, JPEG, GIF or SVG images. Replace external image links before exporting.');
        const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/svg+xml': 'svg' }[match[1]], name = 'image-' + images.length + '.' + ext;
        const bytes = Uint8Array.from(atob(match[2]), /** Complete Uint8Array.from; compute char code at. */ c => c.charCodeAt(0));
        images.push({ name, mime: match[1], cover: !!block.bookCover }); files.push({ name: 'OEBPS/' + name, data: bytes });
        body += '<div class="figure"><img src="' + name + '" alt="' + xml(block.alt) + '"/></div>';
      } else if (block.type === 'table') body += '<table>' + (block.rows || []).map(/** Complete map. */ row => '<tr>' + row.map(/** Complete row.map; run inline. */ cell => '<td>' + inline(cell).replace(/\n/g, '<br/>') + '</td>').join('') + '</tr>').join('') + '</table>';
      else if (block.type === 'pageBreak') body += '<div class="page-break"></div>';
      else if (block.type === 'toc') continue;
      else if (typeof block.text === 'string') { const tag = block.ordered ? 'ol' : 'ul'; body += block.type === 'listItem' ? '<' + tag + '><li>' + inline(block) + '</li></' + tag + '>' : '<p class="' + (block.bookSceneBreak ? 'scene-break' : block.bookIndent === 0 ? 'no-indent' : 'body-text') + '">' + inline(block).replace(/\n/g, '<br/>') + '</p>'; }
    }
    if (listTag) body += '</' + listTag + '>';
    if (!headings.length) { headings.push({ id: 'book-start', title }); body = '<h1 id="book-start">' + xml(title) + '</h1>' + body; }
    const xhtml = /** Compute xhtml. */ (name, content, nav = false) => '<?xml version="1.0" encoding="UTF-8"?>' + (version === 2 ? '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">' : '<!DOCTYPE html>') + '<html xmlns="http://www.w3.org/1999/xhtml"' + (nav ? ' xmlns:epub="http://www.idpf.org/2007/ops"' : '') + ' xml:lang="' + xml(metadata.language || 'en') + '"><head><title>' + xml(name) + '</title><link rel="stylesheet" type="text/css" href="book.css"/></head><body>' + content + '</body></html>';
    files.push({ name: 'META-INF/container.xml', data: '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>' });
    files.push({ name: 'OEBPS/book.xhtml', data: xhtml(title, body) });
    files.push({ name: 'OEBPS/book.css', data: fontFiles.map(/** Complete fontFiles.map; run test. */ font => '@font-face{font-family:BookSerif;src:url(' + font.name + ');font-weight:' + (/bold/i.test(font.kind) ? '700' : '400') + ';font-style:' + (/italic/i.test(font.kind) ? 'italic' : 'normal') + ';}').join('') + '.underline{text-decoration:underline;}.strike{text-decoration:line-through;}body{font-family:BookSerif,serif;line-height:1.6;margin:5%;}h1,h2{page-break-before:always;}p{orphans:2;widows:2;}p{margin:0;text-indent:1.2em;white-space:pre-line;}.no-indent{ text-indent:0;}.scene-break{text-align:center;text-indent:0;margin:1.3em 0;}img{max-width:100%;height:auto;}.page-break{page-break-after:always;}table{border-collapse:collapse;}td{padding:.4em;border:1px solid #888;}' });
    if (version === 3) files.push({ name: 'OEBPS/nav.xhtml', data: xhtml('Contents', '<nav epub:type="toc"><h1>Contents</h1><ol>' + headings.map(/** Complete headings.map; run xml. */ h => '<li><a href="book.xhtml#' + h.id + '">' + xml(h.title) + '</a></li>').join('') + '</ol></nav>', true) });
    const identifier = metadata.isbn ? 'urn:isbn:' + metadata.isbn : 'urn:more-book:' + encodeURIComponent(metadata.id || Date.now().toString());
    files.push({ name: 'OEBPS/toc.ncx', data: '<?xml version="1.0"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="' + xml(identifier) + '"/><meta name="dtb:depth" content="1"/><meta name="dtb:totalPageCount" content="0"/><meta name="dtb:maxPageNumber" content="0"/></head><docTitle><text>' + xml(title) + '</text></docTitle><navMap>' + headings.map(/** Complete headings.map; run xml. */ (h, i) => '<navPoint id="n' + i + '" playOrder="' + (i + 1) + '"><navLabel><text>' + xml(h.title) + '</text></navLabel><content src="book.xhtml#' + h.id + '"/></navPoint>').join('') + '</navMap></ncx>' });
    const coverIndex = images.findIndex(/** Select image.cover. */ image => image.cover);
    files.push({ name: 'OEBPS/package.opf', data: '<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="' + version + '.0" unique-identifier="book-id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="book-id">' + xml(identifier) + '</dc:identifier><dc:title>' + xml(title) + '</dc:title>' + (metadata.author ? '<dc:creator>' + xml(metadata.author) + '</dc:creator>' : '') + '<dc:language>' + xml(metadata.language || 'en') + '</dc:language>' + (version === 3 ? '<meta property="dcterms:modified">' + new Date().toISOString().replace(/\.\d{3}Z$/, 'Z') + '</meta>' : '') + (coverIndex >= 0 ? '<meta name="cover" content="image-' + coverIndex + '"/>' : '') + '</metadata><manifest><item id="book" href="book.xhtml" media-type="application/xhtml+xml"/><item id="css" href="book.css" media-type="text/css"/><item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>' + (version === 3 ? '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>' : '') + fontFiles.map(/** Complete fontFiles.map. */ (font, i) => '<item id="font-' + i + '" href="' + font.name + '" media-type="' + (version === 2 ? 'application/vnd.ms-opentype' : 'font/ttf') + '"/>').join('') + (options.license ? '<item id="font-license" href="fonts/LICENSE.txt" media-type="text/plain"/>' : '') + images.map(/** Complete images.map. */ (image, i) => '<item id="image-' + i + '" href="' + image.name + '" media-type="' + image.mime + '"' + (version === 3 && image.cover ? ' properties="cover-image"' : '') + '/>').join('') + '</manifest><spine toc="ncx"><itemref idref="book"/></spine></package>' });
    return WriterExport.zipStore(files);
  }
  /** Compute epub async. Returns the result of epub. Performs a network request. */
  async function epubAsync(doc, metadata, version = 3) {
    const ready = await WriterPublishing.prepare(doc, 'epub'); const response = await fetch('/fonts/book/LICENSE.txt'); if (!response.ok) throw Error('The bundled font license could not be loaded.');
    return epub(doc, metadata, version, { fonts: ready.pack, license: await response.text() });
  }
  return { epub, epubAsync, rtf, inline };
})();
if (typeof globalThis !== 'undefined') globalThis.WriterProjectExport = WriterProjectExport;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterProjectExport;
