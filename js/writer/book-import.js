/* Local, preview-first manuscript imports. Parsing never writes project data. */
const WriterBookImport = (/** Initialize the book import module in its private scope. */ () => {
  'use strict';
  const LIMIT = 25 * 1024 * 1024, EXPANDED = 80 * 1024 * 1024;
  const P = /** Compute p. Returns writer project. */ () => WriterProject, M = /** Compute m. Returns writer model. */ () => WriterModel;
  const paragraph = /** Compute paragraph. Returns an object containing text, marks. */ (text = '', marks = []) => ({ ...M().emptyParagraph(), text, marks });
  /** Decode bytes and input. Returns the result of decode. */
  function decode(bytes, fallback = false) {
    if (bytes[0] === 255 && bytes[1] === 254) return new TextDecoder('utf-16le', { fatal: true }).decode(bytes.subarray(2));
    if (bytes[0] === 254 && bytes[1] === 255) return new TextDecoder('utf-16be', { fatal: true }).decode(bytes.subarray(2));
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^\uFEFF/, ''); }
    catch (_) { if (fallback) return new TextDecoder('windows-1252').decode(bytes); throw Error('Use UTF-8 or UTF-16 text encoding, then try importing again.'); }
  }
  /** Compute xml. Returns doc. */
  function xml(text) { if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw Error('XML declarations with external entities are not supported.'); const doc = new DOMParser().parseFromString(text, 'application/xml'); if (doc.querySelector('parsererror')) throw Error('The source project contains invalid XML.'); return doc; }
  /** Compute zip. Returns files. */
  async function zip(buffer) {
    const data = new Uint8Array(buffer), view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    if (data.length < 22) throw Error('This ZIP file is incomplete.');
    let end = -1;
    for (let i = data.length - 22; i >= Math.max(0, data.length - 65557); i--) if (view.getUint32(i, true) === 0x06054b50 && i + 22 + view.getUint16(i + 20, true) === data.length) { end = i; break; }
    if (end < 0 || view.getUint16(end + 4, true) || view.getUint16(end + 6, true)) throw Error('Use a complete, single-part ZIP file.');
    const count = view.getUint16(end + 10, true), size = view.getUint32(end + 12, true), offset = view.getUint32(end + 16, true);
    if (count === 65535 || count > 10000 || offset + size > end) throw Error('This archive is too large or uses an unsupported ZIP layout.');
    const files = new Map(); let at = offset, total = 0;
    for (let n = 0; n < count; n++) {
      if (at + 46 > end || view.getUint32(at, true) !== 0x02014b50) throw Error('The ZIP directory is damaged.');
      const flags = view.getUint16(at + 8, true), method = view.getUint16(at + 10, true), compressed = view.getUint32(at + 20, true), length = view.getUint32(at + 24, true), nameLength = view.getUint16(at + 28, true), extra = view.getUint16(at + 30, true), comment = view.getUint16(at + 32, true), local = view.getUint32(at + 42, true), crc = view.getUint32(at + 16, true);
      if (at + 46 + nameLength + extra + comment > end) throw Error('The ZIP directory is incomplete.');
      const name = decode(data.subarray(at + 46, at + 46 + nameLength), !(flags & 2048)).replace(/\\/g, '/');
      if (!name || name.startsWith('/') || /^[a-z]:/i.test(name) || name.split('/').some(/** Check s against. */ s => s === '..') || name.includes('\0') || files.has(name)) throw Error('The ZIP contains an unsafe or duplicate path.');
      if (flags & 1 || ![0, 8].includes(method)) throw Error('Use an unencrypted ZIP with standard compression.');
      if (((view.getUint32(at + 38, true) >>> 16) & 0xf000) === 0xa000) throw Error('ZIP symbolic links are not supported.');
      total += length; if (total > EXPANDED || length > LIMIT || length === 0xffffffff || local + 30 > offset) throw Error('Keep the archive under 80 MB expanded and each entry under 25 MB.');
      let cached;
      files.set(name, { name, length, /** Read the supplied value. Returns bytes. */ async read() {
        if (cached) return cached;
        if (view.getUint32(local, true) !== 0x04034b50) throw Error('A ZIP entry is damaged.');
        const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
        if (start + compressed > offset) throw Error('A ZIP entry is incomplete.');
        const raw = data.subarray(start, start + compressed); let bytes;
        if (method === 0) bytes = new Uint8Array(raw);
        else {
          if (typeof DecompressionStream === 'undefined') throw Error('This browser cannot unpack compressed projects. Use a current Chrome, Edge, Firefox or Safari.');
          const reader = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), chunks = []; let received = 0;
          try { while (true) { const next = await reader.read(); if (next.done) break; received += next.value.length; if (received > length || received > LIMIT) { await reader.cancel(); throw Error('A ZIP entry expands beyond its declared size.'); } chunks.push(next.value); } } finally { reader.releaseLock(); }
          bytes = new Uint8Array(received); let pos = 0; for (const chunk of chunks) { bytes.set(chunk, pos); pos += chunk.length; }
        }
        if (bytes.length !== length || WriterExport.crc32(bytes) !== crc) throw Error('A ZIP entry failed its integrity check.'); cached = bytes; return bytes;
      } });
      at += 46 + nameLength + extra + comment;
    }
    if (at !== offset + size) throw Error('The ZIP directory size is inconsistent.');
    return files;
  }
  /** Compute checked zip. Returns files. */
  async function checkedZip(buffer) {
    const files = await zip(buffer);
    // Verify every entry before a converter can allocate/decompress untrusted payloads.
    for (const entry of files.values()) await entry.read();
    return files;
  }
  /** Compute inline. Returns an object containing text, marks. */
  function inline(source, depth = 0) {
    if (depth > 20) return { text: source, marks: [] };
    let text = '', marks = [], i = 0;
    const append = /** Append chunk and type and extra. */ (chunk, type, extra) => { const nested = type === 'code' ? { text: chunk, marks: [] } : inline(chunk, depth + 1), from = text.length; text += nested.text; marks.push(...nested.marks.map(/** Build a result with from, to. */ m => ({ ...m, from: m.from + from, to: m.to + from }))); if (type && nested.text) marks.push({ type, from, to: text.length, ...extra }); };
    while (i < source.length) {
      if (source[i] === '\\' && i + 1 < source.length) { text += source[i + 1]; i += 2; continue; }
      if (source[i] === '[') { const close = source.indexOf('](', i + 1), end = close >= 0 ? source.indexOf(')', close + 2) : -1; if (end > close && close > i) { append(source.slice(i + 1, close), 'link', { href: source.slice(close + 2, end) }); i = end + 1; continue; } }
      const token = ['***', '___', '**', '__', '~~', '*', '_', '`'].find(/** Compute starts with and exclude. */ t => source.startsWith(t, i) && !(t.includes('_') && /[\p{L}\p{N}]/u.test(source[i - 1] || '') && /[\p{L}\p{N}]/u.test(source[i + t.length] || '')));
      if (token) { let end = source.indexOf(token, i + token.length); if (token.length === 1) while (end >= 0 && (source[end - 1] === token || source[end + 1] === token)) end = source.indexOf(token, end + 1); if (end > i + token.length) { const start = text.length; append(source.slice(i + token.length, end), token === '`' ? 'code' : token === '~~' ? 'strike' : token.length >= 2 ? 'bold' : 'italic'); if (token.length === 3) marks.push({ type: 'italic', from: start, to: text.length }); i = end + token.length; continue; } }
      text += source[i++];
    }
    return { text, marks };
  }
  /** Compute markdown. Returns doc. */
  function markdown(raw, title, warnings) {
    const doc = P().documentFor(title), lines = raw.replace(/\r\n?/g, '\n').split('\n'), blocks = []; let i = 0;
    if (lines[0] === '---') { const end = lines.indexOf('---', 1); if (end > 0) { for (const line of lines.slice(1, end)) { const m = /^(title|author|language):\s*(.*?)\s*$/.exec(line); if (m) doc.meta[m[1] === 'language' ? 'locale' : m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2'); } i = end + 1; warnings.push('Only title, author and language are read from Markdown front matter. The original file retains other metadata.'); } }
    if (/^\s*\[\^[^\]]+\]:/m.test(raw)) warnings.push('Markdown footnote notation is retained as literal text, not structured footnotes.');
    if (/<\/?[a-z][^>]*>/i.test(raw)) warnings.push('Raw HTML is retained as visible text; it is not executed.');
    const push = /** Push text and input. */ (text, extra = {}) => { const content = inline(text); blocks.push({ ...paragraph(content.text, content.marks), ...extra }); };
    const tableCells = /** Compute table cells. Returns cells. */ line => { let cells = [], cell = '', escaped = false; for (const ch of line.trim().replace(/^\|/, '').replace(/\|$/, '')) { if (escaped) { cell += ch; escaped = false; } else if (ch === '\\') escaped = true; else if (ch === '|') { cells.push(inline(cell.trim())); cell = ''; } else cell += ch; } cells.push(inline(cell.trim())); return cells; };
    while (i < lines.length) {
      const line = lines[i], trim = line.trim(); if (!trim) { i++; continue; }
      const fence = /^(`{3,}|~{3,})/.exec(trim);
      if (fence) { const contents = []; i++; while (i < lines.length && !lines[i].trim().startsWith(fence[1])) contents.push(lines[i++]); i++; const text = contents.join('\n'); blocks.push(paragraph(text, text ? [{ type: 'code', from: 0, to: text.length }] : [])); continue; }
      const heading = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(trim);
      if (heading) { const content = inline(heading[2]); blocks.push({ ...M().headingBlock(Math.min(3, heading[1].length), content.text), marks: content.marks }); if (heading[1].length > 3) warnings.push('Heading levels 4–6 are retained as level 3 headings.'); i++; continue; }
      if (i + 1 < lines.length && /^\s*(?:={3,}|-{3,})\s*$/.test(lines[i + 1])) { const content = inline(trim); blocks.push({ ...M().headingBlock(lines[i + 1].trim()[0] === '=' ? 1 : 2, content.text), marks: content.marks }); i += 2; continue; }
      if (/^(?:\*\s*){3,}$|^-{3,}$|^_{3,}$|^#\s*$|^⁂$/.test(trim)) { blocks.push({ ...paragraph(trim), importSceneBreak: true, align: 'center' }); i++; continue; }
      const image = /^!\[([^\]]*)\]\((.*)\)$/.exec(trim); if (image) { blocks.push(M().figureBlock(image[2], { alt: image[1], width: 420 })); i++; continue; }
      if (trim.includes('|') && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1])) { const rows = [tableCells(line)]; i += 2; while (i < lines.length && lines[i].includes('|') && lines[i].trim()) rows.push(tableCells(lines[i++])); const cols = Math.max(...rows.map(/** Select r.length. */ r => r.length)), table = M().tableBlock(rows.length, cols, { headerRow: true }); table.rows = rows.map(/** Compute concat. */ r => r.map(/** Build a result with text, marks. */ c => ({ text: c.text, marks: c.marks })).concat(Array.from({ length: cols - r.length }, /** Complete Array.from; build a result with text, marks. */ () => ({ text: '', marks: [] })))); blocks.push(table); continue; }
      const list = /^(\s*)([-+*]|\d+[.)])\s+(.+)$/.exec(line); if (list) { const content = inline(list[3]); blocks.push({ ...M().listItemBlock(/^\d/.test(list[2]), content.text), marks: content.marks, indent: Math.floor(list[1].replace(/\t/g, '  ').length / 2) }); i++; continue; }
      if (/^>/.test(trim)) { const content = []; while (i < lines.length && /^\s*>/.test(lines[i])) content.push(lines[i++].replace(/^\s*>\s?/, '')); push(content.join('\n'), { styleId: 'quote' }); continue; }
      const content = [line]; i++;
      while (i < lines.length && lines[i].trim() && !/^\s*(?:#{1,6}\s|>|[-+*]\s|\d+[.)]\s|`{3,}|~{3,}|(?:\*\s*){3,}$|-{3,}$|_{3,}$)/.test(lines[i]) && !(i + 1 < lines.length && /^\s*(?:={3,}|-{3,})\s*$/.test(lines[i + 1]))) content.push(lines[i++]);
      push(content.join('\n'));
    }
    doc.content = blocks.length ? blocks : [paragraph()]; return doc;
  }
  /** Compute rtf. Returns doc. */
  function rtf(bytes, warnings) {
    const header = new TextDecoder('windows-1252').decode(bytes.subarray(0, 2000)), codepage = Number(/\\ansicpg(\d+)/.exec(header)?.[1] || 1252);
    const encodings = { 65001: 'utf-8', 932: 'shift_jis', 936: 'gbk', 949: 'euc-kr', 950: 'big5', 10000: 'macintosh' };
    const encoding = encodings[codepage] || (codepage >= 1250 && codepage <= 1258 ? 'windows-' + codepage : 'windows-1252');
    const source = new TextDecoder(encoding).decode(bytes).replace(/^\uFEFF/, ''); if (!/^\s*{\\rtf\d/.test(source)) throw Error('This is not a supported RTF document.');
    const blocks = [], stack = []; let state = { bold: false, italic: false, underline: false, strike: false, skip: false, uc: 1, align: 'left' }, text = '', marks = [], tails = {}, fallback = 0;
    const emit = /** Emit chunk. */ chunk => { if (state.skip) return; const from = text.length; text += chunk; for (const name of ['bold', 'italic', 'underline', 'strike']) if (state[name]) { const tail = tails[name]; if (tail && tail.to === from) tail.to = text.length; else { const mark = { type: name, from, to: text.length }; marks.push(mark); tails[name] = mark; } } };
    const flush = /** Flush the supplied value. */ () => { blocks.push({ ...paragraph(text, marks), align: state.align }); text = ''; marks = []; tails = {}; };
    const ignored = new Set(['fonttbl','colortbl','stylesheet','info','pict','object','header','headerl','headerr','footer','footerl','footerr','footnote','annotation','fldinst','datastore','xmlnstbl','listtable','listoverridetable','generator','themedata','colorschememapping','latentstyles','rsidtbl']);
    for (let i = 0; i < source.length;) {
      let ch = source[i++]; if (ch === '{') { stack.push({ ...state }); continue; } if (ch === '}') { if (!stack.length) throw Error('Unbalanced RTF groups.'); state = stack.pop(); continue; }
      if (ch !== '\\') { if (ch === '\r' || ch === '\n') continue; if (fallback > 0) { fallback--; continue; } emit(ch); continue; }
      ch = source[i++]; if (['\\','{','}'].includes(ch)) { if (fallback) fallback--; else emit(ch); continue; }
      if (ch === '*') { state.skip = true; continue; } if (ch === '~') { emit('\u00a0'); continue; } if (ch === '-') { emit('\u00ad'); continue; } if (ch === '_') { emit('\u2011'); continue; }
      if (ch === "'") { const escaped = []; do { const hex = source.slice(i, i + 2); if (!/^[\da-f]{2}$/i.test(hex)) throw Error('Invalid RTF character escape.'); escaped.push(parseInt(hex, 16)); i += 2; if (source[i] !== '\\' || source[i + 1] !== "'") break; i += 2; } while (i < source.length); const chunk = new TextDecoder(encoding).decode(Uint8Array.from(escaped)); const skipped = Math.min(fallback, chunk.length); fallback -= skipped; emit(chunk.slice(skipped)); continue; }
      if (!/[a-z]/i.test(ch || '')) continue;
      const word = /^[a-z]+/i.exec(source.slice(i - 1))[0]; i += word.length - 1; const number = /^-?\d+/.exec(source.slice(i)); if (number) i += number[0].length; const value = number ? Number(number[0]) : 1; if (source[i] === ' ') i++;
      if (word === 'bin') { if (value < 0 || i + value > source.length) throw Error('Invalid RTF binary payload.'); i += value; warnings.push('Embedded RTF objects/images remain in the original source file.'); continue; }
      if (ignored.has(word)) { state.skip = true; if (['pict','object','footnote','annotation'].includes(word)) warnings.push('RTF images, objects, footnotes or annotations remain in the original source file.'); continue; }
      if (word === 'ansicpg' && value !== 1252 && !encodings[value] && !(value >= 1250 && value <= 1258)) warnings.push('RTF legacy encoding is approximated as Windows-1252; review non-Unicode characters.');
      if (state.skip) continue;
      if (word === 'uc') state.uc = Math.max(0, Math.min(16, value));
      else if (word === 'u') { emit(String.fromCharCode(value < 0 ? value + 65536 : value)); fallback = state.uc; }
      else if (word === 'par' || word === 'row') flush(); else if (word === 'cell') { emit('\t'); warnings.push('RTF tables are retained as tab-separated paragraphs; table layout remains in the source.'); } else if (word === 'line') emit('\n'); else if (word === 'tab') emit('\t');
      else if (word === 'page') { if (text) flush(); blocks.push(M().pageBreakBlock()); }
      else if (word === 'plain') { for (const key of ['bold','italic','underline','strike']) state[key] = false; }
      else if (word === 'pard') state.align = 'left';
      else if (['b','i','ul','strike'].includes(word)) state[{ b:'bold', i:'italic', ul:'underline', strike:'strike' }[word]] = value !== 0;
      else if (word === 'ulnone') state.underline = false;
      else if (['ql','qc','qr','qj'].includes(word)) state.align = { ql:'left',qc:'center',qr:'right',qj:'justify' }[word];
      else if (['emdash','endash','lquote','rquote','ldblquote','rdblquote','bullet'].includes(word)) emit({ emdash:'—',endash:'–',lquote:'‘',rquote:'’',ldblquote:'“',rdblquote:'”',bullet:'•' }[word]);
    }
    if (stack.length) throw Error('The RTF document is incomplete.'); if (text || !blocks.length) flush();
    const doc = P().documentFor('Imported text'); doc.content = blocks; return doc;
  }
  /** Sanitize doc and warnings. Returns doc. */
  function sanitize(doc, warnings) {
    doc = M().ensureDoc(doc);
    for (let i = 0; i < doc.content.length; i++) {
      const block = doc.content[i];
      for (const target of [block, ...(block.rows || []).flat()]) target.marks = (target.marks || []).filter(/** Report a negative match. */ mark => { if (mark.type !== 'link' || /^(https?:|mailto:|#)/i.test(mark.href || '')) return true; warnings.push('Unsafe or local link targets were removed; link text is retained.'); return false; });
      if (block.type === 'figure' && !/^data:image\/(?:png|jpeg|gif|webp);base64,[a-z\d+/=\s]+$/i.test(block.src || '')) { doc.content[i] = paragraph('[Image: ' + (block.alt || 'reference') + '] ' + (block.src || '')); warnings.push('External, local or unsupported images are retained as reference text; no image URLs were fetched.'); }
    }
    return doc;
  }
  /** Compute partition. Returns items. */
  function partition(doc, options, warnings) {
    const blocks = doc.content, mode = options.chapters || 'auto', headingLevels = [1,2,3].filter(/** Compute some. */ level => blocks.some(/** Check b.type against heading and match b.level to level. */ b => b.type === 'heading' && b.level === level));
    const chapterLabel = /** Compute chapter label. */ text => text.length <= 160 && !text.includes('\n') && /^chapter\s+\S/i.test(text), partLabel = /** Compute part label. */ text => text.length <= 160 && !text.includes('\n') && /^part\s+\S/i.test(text);
    const labeled = blocks.some(/** Complete blocks.some; run chapterLabel. */ b => typeof b.text === 'string' && chapterLabel(b.text.trim()));
    const level = mode === 'h1' ? 1 : mode === 'h2' ? 2 : headingLevels.find(/** Compute some. */ n => blocks.some(/** Check b.type against heading and match b.level to n and exclude part label. */ b => b.type === 'heading' && b.level === n && !partLabel(b.text))) || 1;
    const items = []; let part = null, chapter = null, scene = null, front = null, count = 0;
    const make = /** Create kind and title and input. Returns item. */ (kind, title, parentKey = null) => { const item = { key: 'item-' + items.length, kind, title, parentKey, preserveTitle: kind === 'chapter', doc: { ...P().clone(doc), content: [] } }; items.push(item); return item; };
    const place = /** Compute place. */ block => { if (part && !chapter) { part.doc.content.push(P().clone(block)); return; } if (chapter) { if (!scene) scene = make('scene', 'Scene ' + (++count), chapter.key); scene.doc.content.push(P().clone(block)); } else { if (!front) front = make('front', 'Opening pages'); front.doc.content.push(P().clone(block)); } };
    if (mode === 'none') chapter = make('chapter', doc.meta.title || 'Imported manuscript');
    for (const block of blocks) {
      const title = String(block.text || '').trim(), heading = block.type === 'heading';
      const boundary = mode !== 'none' && (mode === 'labels' || mode === 'auto' && labeled ? chapterLabel(title) : heading && block.level === level);
      if (mode !== 'none' && partLabel(title) && (heading || mode === 'auto' || mode === 'labels')) { part = make('part', title); chapter = null; scene = null; front = null; count = 0; continue; }
      if (boundary && !(heading && title.toLocaleLowerCase() === String(doc.meta.title).toLocaleLowerCase())) { chapter = make('chapter', title, part?.key || null); scene = null; front = null; count = 0; continue; }
      if (options.splitScenes !== false && (block.importSceneBreak || /^(?:\*\s*){3,}$|^⁂$|^#\s*$/.test(title)) && chapter && (scene?.doc.content.length)) { scene = make('scene', 'Scene ' + (++count), chapter.key); continue; }
      place(block);
    }
    if (!items.some(/** Check item.kind against chapter. */ item => item.kind === 'chapter')) {
      const contents = items.filter(/** Check i.kind against front. */ i => i.kind === 'front').flatMap(/** Complete items.filter.flatMap; select i.doc.content. */ i => i.doc.content);
      if (!items.some(/** Check i.kind against part. */ i => i.kind === 'part')) { items.length = 0; chapter = make('chapter', doc.meta.title || 'Imported manuscript'); const item = make('scene', 'Scene 1', chapter.key); item.doc.content = contents; }
      else warnings.push('No chapter headings were found. Text stays in opening-page items inside the imported structure.');
    }
    for (const item of items) if (!item.doc.content.length) item.doc.content.push(paragraph());
    return items;
  }
  /** Compute scrivener. Returns an object containing title, author, language, items, notes, attachments. */
  async function scrivener(files, file, warnings) {
    const manifests = [...files.keys()].filter(/** Test the text against this pattern and exclude name.starts with. */ name => /\.scrivx$/i.test(name) && !name.startsWith('__MACOSX/'));
    if (manifests.length !== 1) throw Error('Choose a ZIP containing exactly one complete Scrivener .scriv project, including its .scrivx file and Files folder.');
    const manifest = manifests[0], prefix = manifest.slice(0, manifest.lastIndexOf('/') + 1), source = xml(decode(await files.get(manifest).read()));
    const child = /** Compute child. Returns the result of find. */ (el, name) => [...(el?.children || [])].find(/** Match c.local name to name. */ c => c.localName === name);
    const value = /** Compute value. */ (el, name) => child(el, name)?.textContent?.trim() || '';
    const binders = [...source.getElementsByTagName('BinderItem')], draft = binders.find(/** Test the text against this pattern. */ b => /^(DraftFolder|ManuscriptFolder)$/i.test(b.getAttribute('Type') || ''));
    if (!draft) throw Error('The Scrivener manuscript binder was not found. Export the manuscript as DOCX if this project uses a different format.');
    const index = new Map(); for (const [name, entry] of files) { const key = name.toLowerCase(); if (index.has(key)) throw Error('The project has ambiguous file names.'); index.set(key, entry); }
    const find = /** Find name. Returns the result of index.get. */ name => index.get((prefix + name).toLowerCase());
    const used = new Set([manifest]), items = [], notes = [], attachments = [];
    const labels = new Map([...source.getElementsByTagName('Label')].map(/** Build a result tuple. */ n => [n.getAttribute('ID'), value(n, 'Title') || n.textContent.trim()]));
    const statuses = new Map([...source.getElementsByTagName('Status')].map(/** Build a result tuple. */ n => [n.getAttribute('ID'), value(n, 'Title') || n.textContent.trim()]));
    const children = /** Compute children. Returns the result of filter. */ binder => [...(child(binder, 'Children')?.children || [])].filter(/** Check n.local name against BinderItem. */ n => n.localName === 'BinderItem');
    const identity = /** Compute identity. */ binder => binder.getAttribute('UUID') || binder.getAttribute('ID');
    /** Compute contents. Returns an object containing doc, summary. */
    async function contents(binder, required) {
      const id = identity(binder); if (!id || /[\\/]|\.\./.test(id)) throw Error('A Scrivener binder item has an invalid identifier.');
      const content = find('Files/Data/' + id + '/content.rtf') || find('Files/Docs/' + id + '.rtf') || find('Files/Data/' + id + '/content.txt') || find('Files/Docs/' + id + '.txt');
      let doc = P().documentFor(value(binder, 'Title'));
      if (content) { const bytes = await content.read(); used.add(content.name); doc = /\.rtf$/i.test(content.name) ? rtf(bytes, warnings) : { ...doc, content: decode(bytes).replace(/\r\n?/g, '\n').split(/\n\s*\n/).map(/** Compute paragraph. */ t => paragraph(t)) }; }
      else if (required) throw Error('Manuscript text is missing for “' + (value(binder, 'Title') || id) + '”. Include the complete Files folder in the ZIP, or export DOCX from Scrivener.');
      const synopsis = find('Files/Data/' + id + '/synopsis.txt') || find('Files/Docs/' + id + '_synopsis.txt');
      let summary = value(child(binder, 'MetaData'), 'Synopsis');
      if (synopsis) { summary = decode(await synopsis.read()); used.add(synopsis.name); }
      const note = find('Files/Data/' + id + '/notes.rtf') || find('Files/Docs/' + id + '_notes.rtf');
      if (note) { used.add(note.name); notes.push({ title: 'Notes — ' + (value(binder, 'Title') || id), text: P().text(rtf(await note.read(), warnings)), sceneKeys: [id] }); }
      return { doc: sanitize(doc, warnings), summary };
    }
    /** Walk binder and input. */
    async function walk(binder, parentKey = null) {
      const type = binder.getAttribute('Type') || '', nested = children(binder), key = identity(binder), title = value(binder, 'Title') || 'Untitled';
      if (!/^(Text|Folder)$/i.test(type)) { warnings.push('Unsupported binder item “' + title + '” remains in the original project ZIP.'); return; }
      const kind = /^Folder$/i.test(type) ? nested.some(/** Test the text against this pattern. */ n => /Folder/i.test(n.getAttribute('Type'))) ? 'part' : 'chapter' : nested.length ? 'chapter' : 'scene';
      const content = await contents(binder, /^Text$/i.test(type)), meta = child(binder, 'MetaData');
      const item = { key, parentKey, kind, title, preserveTitle: kind === 'chapter', doc: content.doc, synopsis: content.summary, label: labels.get(value(meta, 'LabelID')) || '', status: statuses.get(value(meta, 'StatusID')) || 'Draft', include: !/^(No|False|0)$/i.test(value(meta, 'IncludeInCompile') || binder.getAttribute('IncludeInCompile') || 'Yes') };
      if (item.status === 'Cut' && item.include) { item.status = 'Cut (source status)'; warnings.push('The source status “Cut” was renamed to keep its explicitly included text in Writer exports.'); }
      if (items.some(/** Match i.key to key. */ i => i.key === key)) throw Error('Duplicate manuscript binder identifiers.'); items.push(item);
      for (const next of nested) await walk(next, key);
    }
    for (const binder of children(draft)) await walk(binder);
    if (!items.length) throw Error('The Scrivener manuscript has no supported text items.');
    for (const root of binders.filter(/** Test the text against this pattern. */ b => /^ResearchFolder$/i.test(b.getAttribute('Type') || ''))) {
      const pending = [...children(root)];
      while (pending.length) { const binder = pending.shift(); pending.push(...children(binder)); if (!/^Text$/i.test(binder.getAttribute('Type') || '')) continue; const content = await contents(binder, true); notes.push({ title: value(binder, 'Title') || 'Research note', text: P().text(content.doc), sceneKeys: [] }); }
    }
    for (const entry of files.values()) {
      if (used.has(entry.name) || entry.name.endsWith('/') || !entry.name.startsWith(prefix + 'Files/') || /\/(?:Snapshots|QuickLook|Indexes|search|ui)\//i.test(entry.name) || /\.(?:rtf|scrivx|xml|plist|index|lock|txt)$/i.test(entry.name)) continue;
      const bytes = await entry.read(); attachments.push({ name: entry.name.slice(prefix.length), blob: new Blob([bytes], { type: 'application/octet-stream' }) });
    }
    warnings.push('Scrivener binder order, manuscript text, basic RTF emphasis, synopses, labels, statuses and compile exclusions are imported. Source trash, snapshots, layout, comments and advanced RTF features remain in the original ZIP.');
    return { title: manifest.split('/').at(-1).replace(/\.scrivx$/i, ''), author: '', language: 'en', items, notes, attachments, format: 'Scrivener' };
  }
  /** Parse file and input. Returns prepared. */
  async function parse(file, options = {}) {
    if (!file || file.size > LIMIT) throw Error('Choose an import file under 25 MB.');
    const extension = (file.name.split('.').at(-1) || '').toLowerCase(), warnings = [], buffer = await file.arrayBuffer(), bytes = new Uint8Array(buffer);
    if (extension === 'scrivx') throw Error('The .scrivx file only holds structure. ZIP the entire .scriv project folder, including Files, then import that ZIP.');
    let prepared, doc, title = file.name.replace(/\.[^.]+$/, '') || 'Imported book';
    if (extension === 'zip') prepared = await scrivener(await checkedZip(buffer), file, warnings);
    else {
      if (extension === 'docx') {
        const files = await checkedZip(buffer); if (!files.has('word/document.xml')) throw Error('This file is not a Word DOCX document.');
        const result = await WriterDocxImport.fromArrayBuffer(buffer, { title, bookMode: true }); doc = result.doc; warnings.push(...result.warnings);
        if (files.has('docProps/core.xml')) { const core = xml(decode(await files.get('docProps/core.xml').read())); const prop = /** Compute prop. Returns the result of find.textContent.trim. */ name => [...core.getElementsByTagName('*')].find(/** Match n.local name to name. */ n => n.localName === name)?.textContent?.trim(); if (prop('title')) doc.meta.title = prop('title'); if (prop('creator')) doc.meta.author = prop('creator'); if (prop('language')) doc.meta.locale = prop('language'); }
        if (files.has('word/footnotes.xml') || files.has('word/endnotes.xml')) warnings.push('Word footnotes/endnotes are converted to ordinary reference text; verify their placement and numbering.');
        if (files.has('word/comments.xml')) warnings.push('Word comments remain in the original source DOCX and are not imported as Writer threads.');
        warnings.push('Word headings, basic emphasis, lists, tables, images and text are converted. Exact pagination, revision history, comments and advanced styles may differ; the original DOCX is retained.');
      } else if (['md','markdown'].includes(extension)) doc = markdown(decode(bytes), title, warnings);
      else if (extension === 'txt') { const text = decode(bytes).replace(/\r\n?/g, '\n'); doc = P().documentFor(title); doc.content = []; let pending = []; const flush = /** Flush the supplied value. */ () => { if (pending.length) doc.content.push(paragraph(pending.join('\n'))); pending = []; }; for (const line of text.split('\n')) { if (!line.trim()) flush(); else if (/^(?:chapter|part)\s+\S.{0,150}$/i.test(line.trim())) { flush(); doc.content.push(paragraph(line.trim())); } else if (line.includes('\f')) { flush(); const parts = line.split('\f'); parts.forEach(/** Apply M.pageBreakBlock and M to this entry. */ (part, i) => { if (i) doc.content.push(M().pageBreakBlock()); if (part) doc.content.push(paragraph(part)); }); } else pending.push(line); } flush(); if (!doc.content.length) doc.content.push(paragraph()); }
      else if (extension === 'rtf') { doc = rtf(bytes, warnings); doc.meta.title = title; warnings.push('Basic RTF emphasis, Unicode and paragraph alignment are converted. Advanced formatting remains in the source file.'); }
      else throw Error('Choose DOCX, Markdown, TXT, RTF, or a zipped Scrivener project. Older .doc files must be saved as .docx first.');
      doc = sanitize(doc, warnings); prepared = { title: doc.meta.title || title, author: doc.meta.author || '', language: doc.meta.locale || 'en', items: partition(doc, options, warnings), notes: [], attachments: [], format: extension.toUpperCase() };
    }
    prepared.warnings = [...new Set(warnings)]; prepared.sourceFile = file;
    prepared.summary = { chapters: prepared.items.filter(/** Check i.kind against chapter. */ i => i.kind === 'chapter').length, scenes: prepared.items.filter(/** Check i.kind against scene. */ i => i.kind === 'scene').length, items: prepared.items.length, words: prepared.items.reduce(/** Combine n and p.words. */ (n, i) => n + P().words(i.doc), 0) };
    prepared.options = { chapters: options.chapters || 'auto', splitScenes: options.splitScenes !== false }; return prepared;
  }
  /** Open api. Returns dialog. */
  function open(api) {
    const dialog = document.createElement('dialog'); dialog.className = 'project-dialog project-book-import';
    dialog.innerHTML = '<form method="dialog"><button class="book-dialog-close" aria-label="Close">×</button></form><h1>Import a book</h1><p class="project-hint">Review your manuscript before creating a new book. Your existing books stay intact, and the uploaded original is kept with the imported project.</p><label>Manuscript file<input id="book-import-file" type="file" accept=".docx,.md,.markdown,.txt,.rtf,.zip,.scrivx"></label><div class="project-import-options"><label>Chapter detection<select id="book-import-chapters"><option value="auto">Automatic</option><option value="h1">Heading 1</option><option value="h2">Heading 2</option><option value="labels">Chapter / Part labels</option><option value="none">Keep as one chapter</option></select></label><label class="project-check"><input id="book-import-scenes" type="checkbox" checked>Separate scenes at *** or # markers</label></div><p class="project-hint">For Scrivener, ZIP the complete .scriv project folder. Its binder supplies chapter and scene structure.</p><p id="book-import-status" role="status"></p><div id="book-import-preview"></div><label>Book title<input id="book-import-title" type="text" maxlength="160"></label><div class="project-view-toolbar"><button type="button" id="book-import-create" class="book-primary" disabled>Create imported book</button><button type="button" id="book-import-cancel">Cancel</button></div>';
    document.body.appendChild(dialog); let generation = 0, prepared = null, committing = false, titleEdited = false;
    const q = /** Find the DOM element matching the supplied selector. Returns the result of dialog.querySelector. */ id => dialog.querySelector('#' + id), status = q('book-import-status'), button = q('book-import-create');
    /** Compute preview. */
    async function preview() {
      const file = q('book-import-file').files[0], mine = ++generation; prepared = null; button.disabled = true; q('book-import-preview').replaceChildren(); if (!file) return;
      status.setAttribute('role', 'status');
      status.textContent = 'Reading and checking your manuscript…'; status.setAttribute('aria-live', 'polite');
      try {
        await new Promise(/** Connect completion and rejection for the preview promise. */ resolve => setTimeout(resolve, 0)); const result = await parse(file, { chapters: q('book-import-chapters').value, splitScenes: q('book-import-scenes').checked });
        if (mine !== generation || !dialog.isConnected) return; prepared = result;
        status.textContent = result.format + ' · ' + result.summary.chapters + ' chapters · ' + result.summary.scenes + ' scenes · ' + result.summary.words.toLocaleString() + ' words'; if (!titleEdited) q('book-import-title').value = result.title;
        const list = document.createElement('ol'); list.className = 'project-import-outline';
        const byKey = new Map(result.items.map(/** Build a result tuple. */ i => [i.key, i])), totals = new Map(result.items.map(/** Build a result tuple. */ i => [i.key, P().words(i.doc)]));
        for (const item of result.items.slice().reverse()) if (item.parentKey && totals.has(item.parentKey)) totals.set(item.parentKey, totals.get(item.parentKey) + totals.get(item.key));
        for (const item of result.items.slice(0, 100)) { const row = document.createElement('li'); let parent = item.parentKey, depth = 0; while (parent && depth < 12) { depth++; parent = byKey.get(parent)?.parentKey; } row.style.paddingLeft = depth * 14 + 'px'; row.textContent = item.title + ' · ' + item.kind + ' · ' + totals.get(item.key).toLocaleString() + ' words' + (item.include === false ? ' · excluded from compile' : ''); list.appendChild(row); }
        q('book-import-preview').appendChild(list);
        if (result.items.length > 100) { const p = document.createElement('p'); p.className = 'project-hint'; p.textContent = 'Showing the first 100 of ' + result.items.length + ' items. All will be imported.'; q('book-import-preview').appendChild(p); }
        if (result.warnings.length) { const h = document.createElement('h2'); h.textContent = 'Conversion notes'; const ul = document.createElement('ul'); ul.className = 'project-import-warnings'; for (const message of result.warnings) { const li = document.createElement('li'); li.textContent = message; ul.appendChild(li); } q('book-import-preview').append(h, ul); }
        button.disabled = false;
      } catch (error) { if (mine === generation) { status.textContent = error.message || 'This file could not be imported.'; status.setAttribute('role', 'alert'); } }
    }
    q('book-import-title').addEventListener('input', /** Handle input for q; update titleEdited. */ () => { titleEdited = true; });
    q('book-import-file').addEventListener('change', /** Handle change for q; update titleEdited. */ () => { titleEdited = false; });
    for (const id of ['book-import-file','book-import-chapters','book-import-scenes']) q(id).addEventListener('change', preview);
    q('book-import-cancel').onclick = /** Compute q.onclick. Returns the result of dialog.close. */ () => dialog.close(); dialog.addEventListener('close', /** Handle close for dialog; run dialog.remove. */ () => { generation++; dialog.remove(); });
    dialog.addEventListener('cancel', /** Handle cancel for dialog; run event.preventDefault. */ event => { if (committing) event.preventDefault(); });
    button.onclick = /** Compute button.onclick. May navigate the current page. */ async () => {
      if (!prepared || committing) return; committing = true; button.disabled = true; status.textContent = 'Creating your imported book…'; dialog.querySelectorAll('input,select,button').forEach(/** Update el.disabled from dialog.querySelectorAll. */ el => el.disabled = true);
      try { await api.flush(); prepared.title = q('book-import-title').value.trim() || prepared.title; const project = await P().importBook(prepared); location.hash = 'project=' + project.id; location.reload(); }
      catch (error) { committing = false; status.textContent = error.message || 'Import failed. Existing books have been kept.'; dialog.querySelectorAll('input,select,button').forEach(/** Update el.disabled from dialog.querySelectorAll. */ el => el.disabled = false); }
    };
    dialog.showModal(); return dialog;
  }
  return { parse, zip, markdown, rtf, partition, open };
})();
if (typeof globalThis !== 'undefined') globalThis.WriterBookImport = WriterBookImport;
