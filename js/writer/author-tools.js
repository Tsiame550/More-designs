/* Offline writing reports and reversible punctuation edits. No provider calls. */
const WriterWriting = (/** Initialize the author tools module in its private scope. */ () => {
  'use strict';
  const DEFAULTS = { smartPunctuation: false, nativeSpelling: true, paragraphFocus: false, typewriter: false, focus: false, dictionary: [] };
  const normalize = /** Normalize word. Returns the result of String.normalize.replace.toLocaleLowerCase. */ word => String(word || '').normalize('NFC').replace(/’/g, "'").toLocaleLowerCase('en-US');
  let lexiconPromise;
  const preferences = /** Compute preferences. Returns an object containing dictionary, language. */ project => ({ ...DEFAULTS, ...(project.writing || {}), dictionary: Array.isArray(project.writing?.dictionary) ? project.writing.dictionary : [], language: project.language || 'en' });
  /** Compute lexicon. Returns lexicon promise. Performs a network request. */
  async function lexicon() {
    if (!lexiconPromise) lexiconPromise = fetch('/dictionaries/en-US/words.txt').then(/** Create a new Set. */ async response => { if (!response.ok) throw Error('The English vocabulary could not be loaded. Go online once and try again.'); return new Set((await response.text()).trim().split('\n')); }).catch(/** Handle a rejected lexicon operation. */ error => { lexiconPromise = null; throw error; });
    return lexiconPromise;
  }
  /** Compute dictionary. Returns the result of words.sort. */
  function dictionary(source) {
    const words = [...new Map(String(source || '').split(/\r?\n/).map(/** Normalize the supplied value. */ w => w.trim().normalize('NFC')).filter(Boolean).map(/** Build a result tuple. */ w => [normalize(w), w])).values()];
    if (words.length > 2000 || words.some(/** Exclude test. */ w => !/^[\p{L}\p{M}][\p{L}\p{M}'’-]{0,60}$/u.test(w))) throw Error('Use up to 2,000 words, one per line, containing letters, apostrophes or hyphens.');
    return words.sort(/** Compute locale compare. */ (a, b) => a.localeCompare(b));
  }
  /** Compute replacements. Returns changes. */
  function replacements(block) {
    if (block.type === 'heading' || /^(?:\s*[-*#]\s*){3,}$/.test(block.text || '')) return [];
    const source = block.text || '', changes = [], blocked = /** Compute blocked. Returns the result of some. */ (from, to) => (block.marks || []).some(/** Complete some; run includes. */ m => ['code','link'].includes(m.type) && m.from < to && m.to > from);
    const candidates = /\.\.\.|--|["']/g; let match;
    while ((match = candidates.exec(source))) {
      const from = match.index, text = match[0]; if (blocked(from, from + text.length) || source[from - 1] === '\\') continue;
      const before = source[from - 1] || '', after = source[from + text.length] || '';
      let replacement = text === '...' ? '…' : text === '--' ? /\d/.test(before) && /\d/.test(after) ? '–' : '—' : text === "'" && /[\p{L}\p{N}]/u.test(before) ? '’' : text === "'" && /\d/.test(after) ? '’' : !before || /[\s([{—–]/u.test(before) ? text === "'" ? '‘' : '“' : text === "'" ? '’' : '”';
      changes.push({ from, to: from + text.length, replacement });
    }
    return changes;
  }
  /** Compute typing. */
  function typing(block, offset, input) {
    if (!block || !['paragraph','listItem'].includes(block.type) || (block.marks || []).some(/** Complete some; run includes. */ m => ['code','link'].includes(m.type) && m.from <= offset && m.to >= offset)) return null;
    const text = block.text || '', before = text[offset - 1] || '';
    if (before === '\\') return null;
    if (input === '"' || input === "'") { const opening = !before || /[\s([{—–]/u.test(before); return { from: offset, to: offset, replacement: input === '"' ? opening ? '“' : '”' : opening ? '‘' : '’' }; }
    if (input === '.' && text.slice(Math.max(0, offset - 2), offset) === '..') return { from: offset - 2, to: offset, replacement: '…' };
    if (input === '-' && before === '-' && offset > 1 && text[offset - 2] !== '-') return { from: offset - 1, to: offset, replacement: /\d/.test(text[offset - 2]) ? '–' : '—' };
    return null;
  }
  /** Replace doc and block and from and to and replacement. Returns block. */
  function replace(doc, block, from, to, replacement) {
    const attrs = (block.marks || []).filter(/** Complete filter; run includes. */ m => m.from <= from && m.to >= to && !['proofHit','findHit'].includes(m.type));
    WriterModel.deleteText(block, from, to); WriterModel.insertText(block, from, replacement);
    for (const mark of attrs) block.marks = WriterModel.addMark(block.marks, from, from + replacement.length, mark.type, mark);
    const delta = replacement.length - (to - from), position = /** Position x. Returns the value selected by the condition. */ x => x <= from ? x : x >= to ? x + delta : from + Math.min(replacement.length, x - from);
    for (const comment of doc.bookComments || []) if (comment.node_id === block.id && Number.isFinite(comment.pin_x) && Number.isFinite(comment.pin_y)) { comment.pin_x = position(comment.pin_x); comment.pin_y = position(comment.pin_y); if (comment.quote) comment.quote = block.text.slice(comment.pin_x, comment.pin_y); }
    return block;
  }
  /** Compute smart copy. Returns an object containing doc, count. */
  function smartCopy(doc) {
    const copy = JSON.parse(JSON.stringify(doc)); let count = 0;
    for (const block of copy.content || []) { if (typeof block.text !== 'string') continue; const edits = replacements(block); count += edits.length; for (const edit of edits.reverse()) replace(copy, block, edit.from, edit.to, edit.replacement); }
    return { doc: copy, count };
  }
  /** Compute suggestions. Returns a derived array. */
  function suggestions(word, known) {
    if (word.length > 32) return [];
    const matches = new Map(), add = /** Add candidate and rank. */ (candidate, rank) => { if (known.has(candidate)) matches.set(candidate, Math.min(rank, matches.get(candidate) ?? Infinity)); }, alphabet = 'abcdefghijklmnopqrstuvwxyz';
    for (let i = 0; i <= word.length; i++) {
      if (i < word.length) { add(word.slice(0, i) + word.slice(i + 1), 2); for (const ch of alphabet) add(word.slice(0, i) + ch + word.slice(i + 1), 3); }
      if (i + 1 < word.length) add(word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2), 0);
      for (const ch of alphabet) add(word.slice(0, i) + ch + word.slice(i), 4);
    }
    return [...matches].sort(/** Compare a with b or compute locale compare. */ (a,b) => a[1]-b[1] || a[0].localeCompare(b[0])).slice(0,5).map(/** Reuse word. */ ([word])=>word);
  }
  /** Compute scan. Returns an object containing hits, limited, english. */
  async function scan(doc, project, options = {}) {
    const english = /^en(?:-|$)/i.test(project.language || 'en'), known = options.spelling !== false && english ? await lexicon() : null;
    const custom = new Set((preferences(project).dictionary || []).map(normalize));
    for (const entry of project.bible || []) for (const token of (entry.name + ' ' + (entry.fields?.Aliases || '')).match(/[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*/gu) || []) custom.add(normalize(token));
    const hits = [], limit = options.limit || 200;
    for (const block of doc.content || []) {
      if (!['paragraph','heading','listItem'].includes(block.type)) continue;
      const text = block.text || '', protectedAt = /** Compute protected at. Returns the result of some. */ (from, to) => (block.marks || []).some(/** Complete some; run includes. */ m => ['code','link'].includes(m.type) && m.from < to && m.to > from);
      const add = /** Add rule and from and to and message and replacement and input. */ (rule, from, to, message, replacement, extra = {}) => { if (hits.length >= limit || protectedAt(from, to)) return; hits.push({ rule, blockId: block.id, from, to, text: text.slice(from, to), expectedText: text, message, replacement, context: text.slice(Math.max(0, from - 45), Math.min(text.length, to + 65)), ...extra }); };
      let match;
      for (const [pattern, rule, message, fix] of [[/\b([a-z]+)[ \t]+\1\b/gi,'repeat','Possible repeated word',/** Select m. */ m => m[1]],[/(?<=\S)[ \t]{2,}(?=\S)/g,'spacing','Extra internal spacing',/** Build the formatted text. */ () => ' '],[/[ \t]+([,.!?;:])/g,'punctuation','Space before punctuation',/** Select m. */ m => m[1]],[/\b(could|would|should|must) of\b/gi,'grammar','Consider “have” instead of “of”',/** Complete the local scan callback. */ m => m[1] + ' have']]) {
        if (!english && ['repeat','grammar'].includes(rule)) continue;
        while ((match = pattern.exec(text))) add(rule, match.index, match.index + match[0].length, message, fix(match));
      }
      if (english) { const lower = /(?:^|[.!?]["”’']?\s+)([a-z])/g; while ((match = lower.exec(text))) { const start = match.index + match[0].length - 1; add('capitalization', start, start + 1, 'Possible sentence-start capitalization', match[1].toUpperCase()); } }
      if (known) { const tokens = /[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*/gu; while ((match = tokens.exec(text))) { const word = normalize(match[0]); if (word.length < 2 || word.length > 40 || known.has(word) || custom.has(word) || word.endsWith("'s") && (known.has(word.slice(0,-2)) || custom.has(word.slice(0,-2))) || word.includes('-') && word.split('-').every(/** Check membership in known or check membership in custom. */ part => known.has(part) || custom.has(part))) continue; add('spelling', match.index, match.index + match[0].length, 'Not found in the English (US) vocabulary', undefined, { word: match[0], suggestions: suggestions(word, known).map(/** Convert to upper case or combine candidate.to upper case and candidate.slice or reuse candidate. */ candidate => match[0] === match[0].toUpperCase() ? candidate.toUpperCase() : /^[\p{Lu}]/u.test(match[0]) ? candidate[0].toUpperCase() + candidate.slice(1) : candidate) }); if (hits.length >= limit) break; } }
      if (options.style !== false && english && typeof WriterCoach !== 'undefined') for (const issue of WriterCoach.scan({ ...doc, content: [block] })) if (['passive','long','adverb','filler'].includes(issue.kind)) add('style', issue.from || 0, issue.to || text.length, issue.message || issue.title || 'Review this passage', undefined);
      if (hits.length >= limit) break;
    }
    return { hits, limited: hits.length >= limit, english };
  }
  /** Apply view. */
  function applyView(host, prefs, focusId, center = false) {
    if (!focusId) focusId = host.querySelector('[data-block][contenteditable=true]')?.dataset.block;
    document.body.dataset.bookParagraphFocus = String(!!prefs.paragraphFocus);
    for (const element of host.querySelectorAll('[data-block][contenteditable=true]')) { element.spellcheck = prefs.nativeSpelling !== false; element.lang = prefs.language || 'en'; element.classList.toggle('is-author-focus', element.dataset.block === focusId); }
    if (center && prefs.typewriter) requestAnimationFrame(/** Defer window.getSelection and host.contains until this scheduled callback. */ () => { const selection = window.getSelection(); if (!selection?.rangeCount || !host.contains(selection.anchorNode)) return; const rect = selection.getRangeAt(0).getBoundingClientRect(); let scroll = document.activeElement; while (scroll && scroll !== host && scroll.scrollHeight <= scroll.clientHeight + 2) scroll = scroll.parentElement; if (!scroll || scroll === host || !rect.height) return; const box = scroll.getBoundingClientRect(); scroll.scrollTop += rect.top - box.top - scroll.clientHeight * .45; });
  }
  return { DEFAULTS, preferences, dictionary, scan, typing, replacements, replace, smartCopy, applyView, normalize };
})();
if (typeof globalThis !== 'undefined') globalThis.WriterWriting = WriterWriting;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterWriting;
