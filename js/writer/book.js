/* Book structure stored in the existing Writer document, not a second editor. */
const WriterBook = (/** Initialize the book module in its private scope. */ () => {
  'use strict';
  const MATTER = {
    cover: ['Cover', 'front'], title: ['Title page', 'front'], copyright: ['Copyright', 'front'],
    dedication: ['Dedication', 'front'], contents: ['Contents', 'front'], preface: ['Preface', 'front'],
    acknowledgments: ['Acknowledgments', 'back'], appendix: ['Appendix', 'back'], biography: ['About the author', 'back'],
  };
  const PRESETS = {
    manuscript: { label: 'Submission · Letter', width: 816, height: 1056, margin: 96 },
    trade: { label: 'Trade paperback · 6 × 9 in', width: 576, height: 864, margin: 60 },
    a5: { label: 'A5 · 148 × 210 mm', width: 559, height: 794, margin: 56 },
    textbook: { label: 'Textbook · 8.5 × 11 in', width: 816, height: 1056, margin: 72 },
  };
  const STARTERS = {
    novel: ['Novel', 'A chapter-based manuscript for fiction.'],
    nonfiction: ['Nonfiction', 'An introduction and chapters for ideas and practical books.'],
    memoir: ['Memoir', 'A dedication and chapters for a personal story.'],
    textbook: ['Textbook', 'A larger page format with chapters and an appendix.'],
    poetry: ['Poetry collection', 'A collection organized into individually titled pieces.'],
    anthology: ['Anthology', 'A preface and sections for a multi-work collection.'],
  };
  /** Compute model. Returns the value selected by the condition. */
  function model() { return typeof WriterModel !== 'undefined' ? WriterModel : require('./model'); }
  /** Copy doc. Returns the parsed JSON value. */
  function copy(doc) { return JSON.parse(JSON.stringify(doc)); }
  /** Compute parts. Returns a derived array. */
  function parts(doc) {
    const content = doc.content || [];
    return content.map(/** Build a result with b, index. */ (b, index) => ({ b, index })).filter(/** Complete content.map.filter. */ row => row.b.type === 'heading' && (row.b.level || 1) === 1).map(/** Build a result with id, title, kind, group, start, end. */ (row, n, headings) => {
      const end = headings[n + 1] ? headings[n + 1].index : content.length;
      return { id: row.b.id, title: ['cover', 'title'].includes(row.b.bookMatter) ? MATTER[row.b.bookMatter][0] : (row.b.text || 'Untitled chapter'), kind: MATTER[row.b.bookMatter] ? row.b.bookMatter : 'chapter', group: MATTER[row.b.bookMatter] ? MATTER[row.b.bookMatter][1] : 'body', start: row.index, end,
        words: model().wordCount({ content: content.slice(row.index + 1, end) }) };
    });
  }
  // Explicit choices win; ordinary headings never imply a book.
  function workspaceMode(doc, project) {
    if(project)return 'book';
    const explicit=doc?.meta?.writerMode;
    if(explicit==='document'||explicit==='book')return explicit;
    const book=doc?.meta?.book;
    if(book&&typeof book==='object'&&Object.values(book).some(value=>value!==null&&value!==undefined&&value!==''&&value!==0&&value!==false))return 'book';
    if((doc?.content||[]).some(block=>block.bookMatter||block.bookContents||block.bookCover||block.bookAuthor))return 'book';
    return 'document';
  }
  function withWorkspaceMode(doc, mode) {
    if(!doc||!['document','book'].includes(mode))throw new Error('Choose Document or Book mode.');
    const next=copy(doc);next.meta={...next.meta,writerMode:mode};return next;
  }

  /** Refresh contents. Returns doc. */
  function refreshContents(doc) {
    const entries = parts(doc).filter(/** Exclude p.group against front. */ p => p.group !== 'front').map(/** Build a result with headingId, text, level. */ p => ({ headingId: p.id, text: p.title, level: 1 }));
    (doc.content || []).forEach(/** Update b.entries from the current entry. */ b => { if (b.type === 'toc' && b.bookContents) b.entries = entries; });
    return doc;
  }
  /** Add doc and kind and title and focused id. Returns an object containing doc, id. */
  function add(doc, kind, title, focusedId) {
    const next = withWorkspaceMode(doc,'book'), m = model();
    if (next.content.length === 1 && next.content[0].type === 'paragraph' && !next.content[0].text && !(kind === 'chapter' && next.content[0].id === focusedId)) next.content = [];
    if (kind !== 'chapter' && !MATTER[kind]) throw Error('Unknown book section');
    const existing = parts(next).find(/** Match p.kind to kind. */ p => p.kind === kind);
    if (kind !== 'chapter' && existing) return { doc: next, id: existing.id };
    const heading = m.headingBlock(1, title || (MATTER[kind] || ['Chapter ' + (parts(next).filter(/** Check p.kind against chapter. */ p => p.kind === 'chapter').length + 1)])[0]);
    if (kind !== 'chapter') heading.bookMatter = kind;
    const blocks = [heading];
    const book = (next.meta && next.meta.book) || {};
    if (kind === 'cover' || kind === 'title') {
      heading.text = (next.meta && next.meta.title) || 'Untitled book';
      heading.align = 'center'; heading.fontSize = 32;
      blocks.push(Object.assign(m.emptyParagraph(), { text: book.author || 'Author name', align: 'center', bookAuthor: true }));
    } else if (kind === 'copyright') blocks.push(Object.assign(m.emptyParagraph(), { text: '© ' + new Date().getFullYear() + ' ' + (book.author || 'Author name') + '. All rights reserved.' }));
    else if (kind === 'contents') blocks.push({ id: m.uid('toc'), type: 'toc', title: 'Contents', maxLevel: 1, entries: [], bookContents: true });
    else blocks.push(m.emptyParagraph());
    let index = next.content.length;
    if (kind !== 'chapter' && MATTER[kind][1] === 'front') {
      const order = Object.keys(MATTER);
      const following = parts(next).find(/** Complete parts.find; run order.indexOf. */ p => p.group !== 'front' || order.indexOf(p.kind) > order.indexOf(kind));
      if (following) index = following.start;
    } else if (kind === 'chapter') {
      const back = parts(next).find(/** Check p.group against back. */ p => p.group === 'back');
      if (back) index = back.start;
    }
    // Reuse the blank paragraph the author chose, rather than appending on another sheet.
    const anchor = kind === 'chapter' ? next.content.findIndex(/** Match b.id to focused id and check b.type against paragraph and exclude string.trim. */ b => b.id === focusedId && b.type === 'paragraph' && !String(b.text || '').trim()) : -1;
    if (anchor >= 0) {
      const section = parts(next).find(/** Complete parts.find. */ p => anchor >= p.start && anchor < p.end);
      if (!section || section.group === 'body') { index = anchor; blocks[1] = next.content.splice(anchor, 1)[0]; }
    }
    const previous = next.content[index - 1], following = next.content[index];
    if (previous && !['pageBreak', 'sectionBreak'].includes(previous.type)) blocks.unshift(m.pageBreakBlock());
    // Keep the trailing separator with the chapter so reorder cannot merge two sheets.
    // Reuse an existing boundary instead of creating a duplicate blank page.
    if (!following || !['pageBreak', 'sectionBreak'].includes(following.type)) blocks.push(m.pageBreakBlock());
    next.content.splice(index, 0, ...blocks);
    refreshContents(next);
    return { doc: next, id: heading.id };
  }
  /** Compute rename. Returns the result of refreshContents. */
  function rename(doc, id, title) {
    const next = copy(doc), block = next.content.find(/** Match b.id to id. */ b => b.id === id);
    if (block && String(title || '').trim()) block.text = String(title).trim().slice(0, 160);
    return refreshContents(next);
  }
  /** Move doc and id and direction. Returns the result of refreshContents. */
  function move(doc, id, direction) {
    const next = copy(doc), list = parts(next), index = list.findIndex(/** Match p.id to id. */ p => p.id === id);
    const a = list[index], b = list[index + (direction < 0 ? -1 : 1)];
    if (!a || !b || a.group !== b.group) return next;
    const first = a.start < b.start ? a : b, last = first === a ? b : a;
    next.content.splice(first.start, last.end - first.start,
      ...next.content.slice(last.start, last.end), ...next.content.slice(first.start, first.end));
    return refreshContents(next);
  }
  /** Remove doc and id. Returns the result of refreshContents. */
  function remove(doc, id) {
    const next = copy(doc), part = parts(next).find(/** Match p.id to id. */ p => p.id === id);
    if (!part) return next;
    const removed = new Set(next.content.splice(part.start, part.end - part.start).map(/** Select b.id. */ b => b.id));
    if (Array.isArray(next.objects)) next.objects = next.objects.filter(/** Exclude removed.has. */ o => !removed.has(o.blockId));
    if (!next.content.length) next.content.push(model().emptyParagraph());
    return refreshContents(next);
  }
  /** Compute settings. Returns next. */
  function settings(doc, values) {
    const next = copy(doc); next.meta = next.meta || {};
    next.meta.book = Object.assign({}, next.meta.book, values);
    next.meta.book.targetWords = Math.max(0, Math.min(10000000, Number(next.meta.book.targetWords) || 0));
    if (Object.prototype.hasOwnProperty.call(values, 'author')) next.content.forEach(/** Update block.text from next.content. */ block => { if (block.bookAuthor) block.text = values.author || 'Author name'; });
    return next;
  }
  /** Format doc and preset. Returns next. */
  function format(doc, preset) {
    const p = PRESETS[preset]; if (!p) throw Error('Unknown book format');
    const next = settings(doc, { format: preset });
    next.pageSetup = Object.assign({}, next.pageSetup, { size: preset === 'manuscript' || preset === 'textbook' ? 'letter' : 'custom', width: p.width, height: p.height, orientation: 'portrait', columns: 1,
      margins: { top: p.margin, bottom: p.margin, left: p.margin, right: p.margin } });
    return next;
  }
  /** Compute starter. Returns the result of refreshContents. */
  function starter(kind, title) {
    if (!STARTERS[kind]) throw Error('Unknown book starter');
    let doc = model().ensureDoc({ product: 'writer', schemaVersion: 1, content: [], meta: { title: title || 'Untitled book', locale: 'en', book: { author: '', targetWords: 0, kind } } });
    doc = format(doc, kind === 'textbook' ? 'textbook' : 'trade');
    doc.styles.forEach(/** Update style.fontFamily, style.fontSize, style.lineHeight from doc.styles. */ style => { style.fontFamily = 'Georgia, serif'; if (style.id === 'normal') { style.fontSize = 12; style.lineHeight = 1.65; } });
    for (const part of ['cover', 'title', 'copyright', 'contents']) doc = add(doc, part).doc;
    if (kind === 'memoir') doc = add(doc, 'dedication').doc;
    if (kind === 'anthology') doc = add(doc, 'preface').doc;
    doc = add(doc, 'chapter', kind === 'poetry' ? 'First poem' : kind === 'nonfiction' ? 'Introduction' : 'Chapter 1').doc;
    if (kind === 'textbook') doc = add(doc, 'appendix').doc;
    return refreshContents(doc);
  }
  /** Mount host and api. Returns an object containing refresh. */
  function mount(host, api) {
    let active = '';
    const matterOpen=new Map();
    const escape = /** Escape text before inserting it into generated markup. Returns the transformed text. */ text => String(text || '').replace(/[&<>"']/g, /** Complete String.replace; select c. */ c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    host.innerHTML = '<header><button type="button" id="book-close" aria-label="Close manuscript navigation">×</button><span class="book-eyebrow">MORE WRITER</span><h2>Manuscript</h2></header>' +
      '<div class="book-tools"><button type="button" data-book-add="chapter" class="book-primary">＋ Add chapter</button><button type="button" id="book-starters">Book starters</button></div>' +
      '<div class="book-structure" id="book-structure" aria-label="Book sections"></div>' +
      '<details class="book-settings"><summary>Book details & format</summary><label>Author<input id="book-author" placeholder="Author or pen name" maxlength="160"></label>' +
      '<label>Word target<input id="book-target" type="number" min="0" max="10000000" step="1000" placeholder="80000"></label>' +
      '<label>Cover artwork<input id="book-cover" type="file" accept="image/png,image/jpeg,image/webp"></label>' +
      '<label>Page format<select id="book-format"><option value="">Current page settings</option>' + Object.keys(PRESETS).map(/** Complete Object.keys.map. */ key => '<option value="' + key + '">' + PRESETS[key].label + '</option>').join('') + '</select></label>' +
      '<p>Page sizes apply to the manuscript. Use Layout for margins, headers and page numbers.</p></details>' +
      '<footer class="book-progress"><span id="book-progress-text">Your first chapter starts here.</span><progress id="book-progress" value="0" max="100" aria-label="Manuscript word target"></progress></footer>';
    /** Refresh the supplied value. */
    function refresh() {
      const doc = api.getDoc(); if (!doc) return;
      const list = parts(doc), book = (doc.meta && doc.meta.book) || {};
      const focused = api.focusedId && api.focusedId();
      const index = (doc.content || []).findIndex(/** Match b.id to focused. */ b => b.id === focused);
      const current = list.find(/** Complete list.find. */ p => index >= p.start && index < p.end);
      if (current) active = current.id;
      host.querySelectorAll('[data-book-group]').forEach(details=>matterOpen.set(details.dataset.bookGroup,details.open));
      host.querySelector('#book-structure').innerHTML = [['front', 'Front matter'], ['body', 'Chapters'], ['back', 'Back matter']].map(/** Complete map; run label.toLowerCase. */ ([group, label]) => {
        const members = list.filter(/** Match p.group to group. */ p => p.group === group);
        const fold=group!=='body';
        return (fold?'<details class="book-matter-section" data-book-group="'+group+'"'+((matterOpen.has(group)?matterOpen.get(group):members.length>0)?' open':'')+'><summary>'+label+'<span>'+members.length+'</span></summary>':'<section><h3>'+label+'<span>'+members.length+'</span></h3>') + members.map(/** Complete members.map; run escape and p.words.toLocaleString. */ (p, i) =>
          '<div class="book-part' + (active === p.id ? ' is-active' : '') + '"><button type="button" data-book-focus="' + escape(p.id) + '"' + (active === p.id ? ' aria-current="true"' : '') + '><span>' + escape(p.title) + '</span><small>' + p.words.toLocaleString() + ' words</small></button>' +
          '<div class="book-part-actions"><button type="button" data-book-rename="' + escape(p.id) + '" aria-label="Rename ' + escape(p.title) + '">✎</button>' +
          '<button type="button" data-book-move="' + escape(p.id) + '" data-dir="-1" aria-label="Move ' + escape(p.title) + ' up"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
          '<button type="button" data-book-move="' + escape(p.id) + '" data-dir="1" aria-label="Move ' + escape(p.title) + ' down"' + (i === members.length - 1 ? ' disabled' : '') + '>↓</button>' +
          '<button type="button" data-book-remove="' + escape(p.id) + '" aria-label="Delete ' + escape(p.title) + '">×</button></div></div>').join('') +
          (!members.length ? '<p class="book-empty">' + (group === 'body' ? 'Add a chapter, or use Heading 1 in your manuscript.' : 'Optional pages for your book.') + '</p>' : '') +
          (group === 'body' ? '' : '<select aria-label="Add ' + label.toLowerCase() + '" data-book-matter><option value="">＋ Add ' + label.toLowerCase() + '</option>' + Object.keys(MATTER).filter(/** Match matter.k to group and exclude list.some. */ k => MATTER[k][1] === group && !list.some(/** Match p.kind to k. */ p => p.kind === k)).map(/** Complete Object.keys.filter.map. */ k => '<option value="' + k + '">' + MATTER[k][0] + '</option>').join('') + '</select>') + (fold?'</details>':'</section>');
      }).join('');
      for (const [id, value] of [['book-author', book.author || ''], ['book-target', book.targetWords || ''], ['book-format', book.format || '']]) {
        const input = host.querySelector('#' + id); if (document.activeElement !== input) input.value = value;
      }
      const words = model().wordCount(doc), target = Number(book.targetWords) || 0;
      host.querySelector('#book-progress-text').textContent = words.toLocaleString() + (target ? ' / ' + target.toLocaleString() : '') + ' words · ' + list.filter(/** Check p.kind against chapter. */ p => p.kind === 'chapter').length + ' chapters';
      host.querySelector('#book-progress').value = target ? Math.min(100, words / target * 100) : 0;
    }
    /** Commit next and id. */
    function commit(next, id) { api.commit(next); if (id) { active = id; api.focus(id); } refresh(); }
    /** Add part. */
    async function addPart(kind) {
      const focusedId = api.focusedId && api.focusedId();
      let title;
      if (kind === 'chapter') { title = await MoreDialog.prompt('Chapter title', 'Chapter ' + (parts(api.getDoc()).filter(/** Check p.kind against chapter. */ p => p.kind === 'chapter').length + 1)); if (!title || !title.trim()) return; }
      const result = add(api.getDoc(), kind, title, focusedId); commit(result.doc, result.id);
    }
    host.addEventListener('click', /** Handle click for host; run event.target.closest and api.getDoc. */ async event => {
      const button = event.target.closest('button'); if (!button || button.disabled || !api.getDoc()) return;
      if(button.id==='book-close'){document.getElementById('book-toggle')?.click();document.getElementById('book-toggle')?.focus();}
      else if (button.dataset.bookAdd) await addPart(button.dataset.bookAdd);
      else if (button.dataset.bookFocus) { active = button.dataset.bookFocus; api.focus(active); refresh(); }
      else if (button.dataset.bookRename) {
        const part = parts(api.getDoc()).find(/** Match p.id to button.dataset.book rename. */ p => p.id === button.dataset.bookRename); if (!part) return;
        const title = await MoreDialog.prompt('Section title', part.title); if (title && title.trim()) commit(rename(api.getDoc(), part.id, title), part.id);
      } else if (button.dataset.bookMove) commit(move(api.getDoc(), button.dataset.bookMove, Number(button.dataset.dir)), button.dataset.bookMove);
      else if (button.dataset.bookRemove) {
        const part = parts(api.getDoc()).find(/** Match p.id to button.dataset.book remove. */ p => p.id === button.dataset.bookRemove); if (!part) return;
        if (await MoreDialog.confirm('Delete “' + part.title + '” and its ' + part.words + ' words? You can undo this change.')) commit(remove(api.getDoc(), part.id));
      }
      else if (button.id === 'book-starters') {
        const dialog = document.createElement('dialog'); dialog.className = 'book-starter-dialog';
        dialog.innerHTML = '<form method="dialog"><button class="book-dialog-close" aria-label="Close">×</button></form><span class="book-eyebrow">A NEW BEGINNING</span><h2>What kind of book?</h2><p>Start with editable front matter and your first chapter.</p><div class="book-starter-grid">' + Object.keys(STARTERS).map(/** Complete Object.keys.map. */ key => '<button type="button" data-starter="' + key + '"><strong>' + STARTERS[key][0] + '</strong><span>' + STARTERS[key][1] + '</span></button>').join('') + '</div>';
        document.body.appendChild(dialog); dialog.addEventListener('close', /** Handle close for dialog; run dialog.remove. */ () => dialog.remove());
        dialog.addEventListener('click', /** Handle click for dialog; run e.target.closest and model.wordCount. */ async e => {
          const choice = e.target.closest('[data-starter]'); if (!choice) return;
          if (model().wordCount(api.getDoc()) && !await MoreDialog.confirm('Replace the current manuscript with this book starter? You can undo this change.')) return;
          commit(starter(choice.dataset.starter, api.getDoc().meta && api.getDoc().meta.title)); dialog.close();
        });
        dialog.showModal();
      }
    });
    host.addEventListener('change', /** Handle change for host; run api.getDoc and event.target.matches. */ async event => {
      if (!api.getDoc()) return;
      if (event.target.matches('[data-book-matter]') && event.target.value) addPart(event.target.value);
      if (event.target.id === 'book-author') commit(settings(api.getDoc(), { author: event.target.value }));
      if (event.target.id === 'book-target') commit(settings(api.getDoc(), { targetWords: event.target.value }));
      if (event.target.id === 'book-format' && event.target.value) commit(format(api.getDoc(), event.target.value));
      if (event.target.id === 'book-cover' && event.target.files[0]) {
        const file = event.target.files[0];
        if (file.size > 3 * 1024 * 1024 || !/^image\/(png|jpeg|webp)$/.test(file.type)) { await MoreDialog.alert('Choose a PNG, JPEG or WebP cover smaller than 3 MB.'); return; }
        try {
          const src = await new Promise(/** Connect completion and rejection for the mount promise. */ (resolve, reject) => { const reader = new FileReader(); reader.onload = /** Compute reader.onload. Returns the result of resolve. */ () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
          const image = new Image(); image.src = src; await image.decode();
          const result = add(api.getDoc(), 'cover'), next = result.doc;
          next.content = next.content.filter(/** Exclude block.book cover. */ block => !block.bookCover);
          const setup = next.pageSetup, width = setup.width - setup.margins.left - setup.margins.right;
          const height = Math.min(setup.height - setup.margins.top - setup.margins.bottom - 140, width * image.naturalHeight / image.naturalWidth);
          const figure = model().figureBlock(src, { width: height * image.naturalWidth / image.naturalHeight, height, alt: 'Book cover' }); figure.bookCover = true;
          next.content.splice(next.content.findIndex(/** Match b.id to result.id. */ b => b.id === result.id) + 1, 0, figure);
          commit(next, result.id);
        } catch (_) { await MoreDialog.alert('Could not read this cover image. Please try another file.'); }
      }
    });
    refresh();
    return { refresh };
  }
  return { workspaceMode, withWorkspaceMode, MATTER, PRESETS, STARTERS, parts, add, rename, move, remove, settings, format, starter, refreshContents, mount };
})();
if (typeof globalThis !== 'undefined') globalThis.WriterBook = WriterBook;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterBook;
