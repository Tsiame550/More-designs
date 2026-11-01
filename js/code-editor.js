/* code-editor.js — A dependency-free code editor surface.
 *
 * A textarea carries the text (so native undo, IME and selection keep working);
 * a synced highlight layer underneath paints syntax colours and error squiggles,
 * and a gutter paints line numbers and diagnostic markers.
 *
 * CodeEditor.create({ host, language, value, onChange, onCursor })
 */
(function (global) {
  'use strict';

  const INDENT = '  ';

  const JS_KEYWORDS = new Set(('await break case catch class const continue debugger default delete do else export ' +
    'extends finally for function if import in instanceof let new of return static switch throw try typeof var ' +
    'void while with yield async get set').split(' '));

  const JS_LITERALS = new Set(['true', 'false', 'null', 'undefined', 'NaN', 'Infinity', 'this', 'super', 'arguments']);

  const JS_GLOBALS = ('window document console Math JSON Object Array String Number Boolean Date Promise Map Set ' +
    'WeakMap Symbol RegExp Error fetch setTimeout setInterval clearTimeout clearInterval requestAnimationFrame ' +
    'localStorage sessionStorage location history navigator alert confirm prompt structuredClone queueMicrotask ' +
    'IntersectionObserver ResizeObserver MutationObserver AbortController URL URLSearchParams FormData Intl').split(' ');

  const JS_SNIPPETS = [
    { label: 'querySelector', insert: 'document.querySelector(\'\')', caret: -2, detail: 'first match' },
    { label: 'querySelectorAll', insert: 'document.querySelectorAll(\'\')', caret: -2, detail: 'NodeList' },
    { label: 'getElementById', insert: 'document.getElementById(\'\')', caret: -2, detail: 'by id' },
    { label: 'addEventListener', insert: 'addEventListener(\'click\', (e) => {\n  \n})', caret: -3, detail: 'event' },
    { label: 'console.log', insert: 'console.log()', caret: -1, detail: 'log' },
    { label: 'fetch', insert: 'fetch(\'\').then((r) => r.json()).then((data) => {\n  \n})', caret: -3, detail: 'request' },
    { label: 'forEach', insert: 'forEach((item) => {\n  \n})', caret: -3, detail: 'iterate' },
    { label: 'DOMContentLoaded', insert: 'document.addEventListener(\'DOMContentLoaded\', () => {\n  \n})', caret: -3, detail: 'on ready' },
    { label: 'classList.toggle', insert: 'classList.toggle(\'\')', caret: -2, detail: 'class' },
    { label: 'createElement', insert: 'document.createElement(\'div\')', detail: 'element' },
  ];

  const HTML_ATTRS = ('class id style src href alt title type name value placeholder disabled checked required ' +
    'target rel width height loading srcset sizes for action method data- aria-label aria-hidden role tabindex ' +
    'onclick oninput onsubmit onchange autocomplete maxlength min max step pattern colspan rowspan').split(' ');

  const CSS_VALUES = {
    display: ['block', 'flex', 'grid', 'inline', 'inline-block', 'inline-flex', 'none', 'contents'],
    position: ['static', 'relative', 'absolute', 'fixed', 'sticky'],
    'flex-direction': ['row', 'column', 'row-reverse', 'column-reverse'],
    'justify-content': ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'],
    'align-items': ['stretch', 'center', 'flex-start', 'flex-end', 'baseline'],
    'text-align': ['left', 'center', 'right', 'justify'],
    'font-weight': ['300', '400', '500', '600', '700', 'bold', 'normal'],
    overflow: ['visible', 'hidden', 'auto', 'scroll', 'clip'],
    cursor: ['pointer', 'default', 'text', 'grab', 'not-allowed', 'move'],
    'box-sizing': ['border-box', 'content-box'],
    'text-transform': ['none', 'uppercase', 'lowercase', 'capitalize'],
    'white-space': ['normal', 'nowrap', 'pre', 'pre-wrap', 'break-spaces'],
    'object-fit': ['cover', 'contain', 'fill', 'none', 'scale-down'],
    'pointer-events': ['auto', 'none'],
    'flex-wrap': ['nowrap', 'wrap', 'wrap-reverse'],
  };

  const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
    'param', 'source', 'track', 'wbr']);

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // ── Tokenizers ──────────────────────────────────────────────────────────────

  function tokenizeJs(src, out) {
    out = out || [];
    let i = 0;
    let prevSig = '';
    let prevWord = '';
    const regexPrev = '(,=:[!&|?{};+-*%~^<>';
    const regexWords = ['return', 'typeof', 'instanceof', 'case', 'in', 'of', 'new', 'delete', 'void', 'do',
      'else', 'yield', 'await', 'throw'];

    while (i < src.length) {
      const c = src[i];
      const c2 = src[i + 1];
      if (c === '/' && c2 === '/') {
        let j = src.indexOf('\n', i);
        if (j < 0) j = src.length;
        out.push(['cmt', src.slice(i, j)]);
        i = j;
        continue;
      }
      if (c === '/' && c2 === '*') {
        let j = src.indexOf('*/', i + 2);
        j = j < 0 ? src.length : j + 2;
        out.push(['cmt', src.slice(i, j)]);
        i = j;
        continue;
      }
      if (c === '"' || c === "'" || c === '`') {
        let j = i + 1;
        let braces = 0;
        while (j < src.length) {
          if (src[j] === '\\') { j += 2; continue; }
          if (c === '`' && src[j] === '$' && src[j + 1] === '{') { braces++; j += 2; continue; }
          if (braces > 0) {
            if (src[j] === '{') braces++;
            else if (src[j] === '}') braces--;
            j++;
            continue;
          }
          if (src[j] === c) { j++; break; }
          if (src[j] === '\n' && c !== '`') break;
          j++;
        }
        out.push(['str', src.slice(i, j)]);
        i = j;
        prevSig = 'x';
        continue;
      }
      if (/[A-Za-z_$]/.test(c)) {
        let j = i;
        while (j < src.length && /[A-Za-z0-9_$]/.test(src[j])) j++;
        const word = src.slice(i, j);
        let k = j;
        while (k < src.length && /[ \t]/.test(src[k])) k++;
        let type = 'id';
        if (JS_KEYWORDS.has(word)) type = 'kw';
        else if (JS_LITERALS.has(word)) type = 'lit';
        else if (src[k] === '(') type = 'fn';
        else if (/^[A-Z]/.test(word)) type = 'cls';
        out.push([type, word]);
        prevWord = word;
        prevSig = 'w';
        i = j;
        continue;
      }
      if (/[0-9]/.test(c)) {
        let j = i;
        while (j < src.length && /[0-9a-fA-FxXbBoO._eE+-]/.test(src[j]) && !(src[j] === '-' && !/[eE]/.test(src[j - 1]))) j++;
        out.push(['num', src.slice(i, j)]);
        i = j;
        prevSig = 'n';
        continue;
      }
      if (c === '/' && (prevSig === '' || regexPrev.indexOf(prevSig) >= 0 ||
        (prevSig === 'w' && regexWords.indexOf(prevWord) >= 0))) {
        let j = i + 1;
        let closed = false;
        let inClass = false;
        while (j < src.length) {
          const ch = src[j];
          if (ch === '\\') { j += 2; continue; }
          if (ch === '\n') break;
          if (ch === '[') inClass = true;
          else if (ch === ']') inClass = false;
          else if (ch === '/' && !inClass) { closed = true; j++; break; }
          j++;
        }
        if (closed) {
          while (j < src.length && /[dgimsuvy]/.test(src[j])) j++;
          out.push(['rx', src.slice(i, j)]);
          i = j;
          prevSig = 'x';
          continue;
        }
      }
      if (/[{}()[\];,.:?]/.test(c)) out.push(['punct', c]);
      else if (/[+\-*/%=<>!&|^~]/.test(c)) out.push(['op', c]);
      else out.push(['txt', c]);
      if (!/\s/.test(c)) { prevSig = c; prevWord = ''; }
      i++;
    }
    return out;
  }

  function tokenizeCss(src, out) {
    out = out || [];
    let i = 0;
    let depth = 0;
    let inValue = false;

    function pushValue(text) {
      const re = /(\/\*[\s\S]*?\*\/)|("[^"]*"|'[^']*')|(#[0-9a-fA-F]{3,8})|(-?\d*\.?\d+(?:px|rem|em|%|vh|vw|s|ms|deg|fr|ch|ex|pt|vmin|vmax)?)|([a-zA-Z-]+(?=\())|(!important)/g;
      let last = 0;
      let m;
      while ((m = re.exec(text))) {
        if (m.index > last) out.push(['val', text.slice(last, m.index)]);
        if (m[1]) out.push(['cmt', m[1]]);
        else if (m[2]) out.push(['str', m[2]]);
        else if (m[3]) out.push(['color', m[3]]);
        else if (m[4]) out.push(['num', m[4]]);
        else if (m[5]) out.push(['fn', m[5]]);
        else out.push(['kw', m[6]]);
        last = m.index + m[0].length;
      }
      if (last < text.length) out.push(['val', text.slice(last)]);
    }

    while (i < src.length) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '*') {
        let j = src.indexOf('*/', i + 2);
        j = j < 0 ? src.length : j + 2;
        out.push(['cmt', src.slice(i, j)]);
        i = j;
        continue;
      }
      if (c === '{') { out.push(['punct', c]); depth++; inValue = false; i++; continue; }
      if (c === '}') { out.push(['punct', c]); depth = Math.max(0, depth - 1); inValue = false; i++; continue; }
      if (c === ';') { out.push(['punct', c]); inValue = false; i++; continue; }
      if (c === ':' && depth > 0 && !inValue) { out.push(['punct', c]); inValue = true; i++; continue; }
      if (depth > 0 && inValue) {
        let j = i;
        while (j < src.length && src[j] !== ';' && src[j] !== '}' && src[j] !== '\n' && src[j] !== '\r') j++;
        if (j > i) {
          pushValue(src.slice(i, j));
          i = j;
          continue;
        }
        // A line break with no ";" ends the value. Staying here would spin forever
        // on "background-color:\n" and on backspace that removes the semicolon.
        inValue = false;
        out.push(['txt', c]);
        i++;
        continue;
      }
      if (depth > 0 && !inValue) {
        let j = i;
        while (j < src.length && !/[:;{}\n]/.test(src[j])) j++;
        if (j > i) {
          const text = src.slice(i, j);
          out.push([/^\s*[&.#:[]|^\s*[a-zA-Z]+\s*[>+~]/.test(text) && src[j] === '{' ? 'sel' : 'prop', text]);
          i = j;
          continue;
        }
      }
      if (depth === 0) {
        let j = i;
        while (j < src.length && !/[{};]/.test(src[j])) j++;
        if (j === i) {
          out.push(['txt', c]);
          i++;
          continue;
        }
        const text = src.slice(i, j);
        const cmt = text.indexOf('/*');
        if (cmt > 0) {
          out.push([text.charAt(0) === '@' ? 'at' : 'sel', text.slice(0, cmt)]);
          i += cmt;
          continue;
        }
        out.push([text.trim().charAt(0) === '@' ? 'at' : 'sel', text]);
        i = j;
        continue;
      }
      out.push(['txt', c]);
      i++;
    }
    return out;
  }

  function tokenizeHtml(src, out) {
    out = out || [];
    let i = 0;
    while (i < src.length) {
      const lt = src.indexOf('<', i);
      if (lt < 0) { out.push(['txt', src.slice(i)]); break; }
      if (lt > i) out.push(['txt', src.slice(i, lt)]);

      if (src.substr(lt, 4) === '<!--') {
        let end = src.indexOf('-->', lt + 4);
        end = end < 0 ? src.length : end + 3;
        out.push(['cmt', src.slice(lt, end)]);
        i = end;
        continue;
      }
      if (src.substr(lt, 2) === '<!') {
        let end = src.indexOf('>', lt);
        end = end < 0 ? src.length : end + 1;
        out.push(['at', src.slice(lt, end)]);
        i = end;
        continue;
      }
      const nameMatch = /^<\/?([A-Za-z][-A-Za-z0-9:]*)/.exec(src.slice(lt));
      if (!nameMatch) { out.push(['txt', '<']); i = lt + 1; continue; }

      let gt = lt;
      let quote = '';
      while (gt < src.length) {
        const ch = src[gt];
        if (quote) { if (ch === quote) quote = ''; }
        else if (ch === '"' || ch === "'") quote = ch;
        else if (ch === '>') break;
        gt++;
      }
      const end = gt < src.length ? gt + 1 : src.length;
      const raw = src.slice(lt, end);
      const openLen = nameMatch[0].length;
      out.push(['punct', raw.slice(0, raw.charAt(1) === '/' ? 2 : 1)]);
      out.push(['tag', nameMatch[1]]);
      const rest = raw.slice(openLen, raw.length - 1);
      const attrRe = /([A-Za-z_@:$][-A-Za-z0-9_:.@$]*)(\s*=\s*)("[^"]*"|'[^']*'|[^\s"'=<>`]+)?/g;
      let last = 0;
      let a;
      while ((a = attrRe.exec(rest))) {
        if (a.index > last) out.push(['txt', rest.slice(last, a.index)]);
        out.push(['attr', a[1]]);
        if (a[2]) out.push(['punct', a[2]]);
        if (a[3]) out.push(['str', a[3]]);
        last = a.index + a[0].length;
      }
      if (last < rest.length) out.push(['txt', rest.slice(last)]);
      if (end > lt) out.push(['punct', raw.slice(raw.length - 1)]);

      const tag = nameMatch[1].toLowerCase();
      if ((tag === 'script' || tag === 'style') && raw.charAt(1) !== '/') {
        const closeRe = new RegExp('</\\s*' + tag + '\\s*>', 'i');
        const after = src.slice(end);
        const m = closeRe.exec(after);
        const innerEnd = m ? end + m.index : src.length;
        const inner = src.slice(end, innerEnd);
        if (inner) (tag === 'script' ? tokenizeJs : tokenizeCss)(inner, out);
        i = innerEnd;
        continue;
      }
      i = end;
    }
    return out;
  }

  function tokenize(language, src) {
    if (language === 'css') return tokenizeCss(src);
    if (language === 'js') return tokenizeJs(src);
    return tokenizeHtml(src);
  }

  /** Turn a token stream into one HTML string per source line. */
  function renderLines(tokens) {
    const lines = [''];
    tokens.forEach(function (tok) {
      const parts = String(tok[1]).split('\n');
      for (let k = 0; k < parts.length; k++) {
        if (k > 0) lines.push('');
        if (!parts[k]) continue;
        lines[lines.length - 1] += tok[0] === 'txt'
          ? esc(parts[k])
          : '<span class="t-' + tok[0] + '">' + esc(parts[k]) + '</span>';
      }
    });
    return lines;
  }

  // ── Editor ──────────────────────────────────────────────────────────────────

  function create(options) {
    const host = options.host;
    let language = options.language || 'html';
    const onChange = options.onChange || function () {};
    const onCursor = options.onCursor || function () {};
    const onRun = options.onRun || function () {};

    const wrap = document.createElement('div');
    wrap.className = 'ce';
    wrap.innerHTML =
      '<div class="ce-gutter"><div class="ce-gutter-inner"></div></div>' +
      '<div class="ce-body">' +
      '<pre class="ce-highlight" aria-hidden="true"><code></code></pre>' +
      '<textarea class="ce-input" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off"></textarea>' +
      '<div class="ce-suggest cb-suggest" hidden></div>' +
      '</div>';
    host.appendChild(wrap);

    const gutter = wrap.querySelector('.ce-gutter-inner');
    const highlight = wrap.querySelector('.ce-highlight code');
    const ta = wrap.querySelector('.ce-input');
    const suggestBox = wrap.querySelector('.ce-suggest');

    let markers = [];
    let renderQueued = false;
    let suggestions = [];
    let suggestIndex = 0;
    let suggestFrom = 0;

    ta.value = options.value || '';

    // ── Rendering ──
    function render() {
      const value = ta.value;
      const lines = renderLines(tokenize(language, value));
      const byLine = {};
      markers.forEach(function (m) {
        const cur = byLine[m.line];
        if (!cur || (cur.severity !== 'error' && m.severity === 'error')) byLine[m.line] = m;
      });

      let code = '';
      let rail = '';
      for (let n = 0; n < lines.length; n++) {
        const marker = byLine[n + 1];
        const cls = 'ce-line' + (marker ? ' ce-line--' + marker.severity : '');
        code += '<div class="' + cls + '">' + (lines[n] || '\u200b') + '</div>';
        rail += '<div class="ce-num' + (marker ? ' ce-num--' + marker.severity : '') + '"' +
          (marker ? ' title="' + esc(marker.message).replace(/"/g, '&quot;') + '"' : '') + '>' + (n + 1) + '</div>';
      }
      highlight.innerHTML = code;
      gutter.innerHTML = rail;
      syncScroll();
    }

    function queueRender() {
      if (renderQueued) return;
      renderQueued = true;
      requestAnimationFrame(function () {
        renderQueued = false;
        render();
      });
    }

    function syncScroll() {
      highlight.parentNode.style.transform = 'translate(' + -ta.scrollLeft + 'px,' + -ta.scrollTop + 'px)';
      gutter.style.transform = 'translateY(' + -ta.scrollTop + 'px)';
    }

    // ── Text editing primitives (execCommand keeps the native undo stack) ──
    function replaceRange(start, end, text, selStart, selEnd) {
      ta.focus();
      ta.setSelectionRange(start, end);
      let inserted = false;
      try {
        inserted = document.execCommand('insertText', false, text);
      } catch (_) {
        inserted = false;
      }
      if (!inserted) {
        ta.value = ta.value.slice(0, start) + text + ta.value.slice(end);
      }
      const from = selStart == null ? start + text.length : selStart;
      ta.setSelectionRange(from, selEnd == null ? from : selEnd);
      changed();
    }

    function changed() {
      queueRender();
      onChange(ta.value);
      reportCursor();
    }

    function lineInfo(pos) {
      const value = ta.value;
      const start = value.lastIndexOf('\n', pos - 1) + 1;
      let end = value.indexOf('\n', pos);
      if (end < 0) end = value.length;
      return { start: start, end: end, text: value.slice(start, end) };
    }

    function cursorLine(pos) {
      let line = 1;
      for (let i = 0; i < pos; i++) if (ta.value.charCodeAt(i) === 10) line++;
      return line;
    }

    function reportCursor() {
      const pos = ta.selectionStart;
      const info = lineInfo(pos);
      onCursor({ line: cursorLine(pos), col: pos - info.start + 1, selection: ta.selectionEnd - ta.selectionStart });
    }

    function selectedLines() {
      const value = ta.value;
      const start = value.lastIndexOf('\n', ta.selectionStart - 1) + 1;
      let end = value.indexOf('\n', ta.selectionEnd);
      if (end < 0) end = value.length;
      return { start: start, end: end, text: value.slice(start, end) };
    }

    // ── Language helpers ──
    function commentTokens() {
      if (language === 'js') return { line: '//', open: '/*', close: '*/' };
      if (language === 'css') return { line: '', open: '/*', close: '*/' };
      return { line: '', open: '<!--', close: '-->' };
    }

    function toggleComment() {
      const block = selectedLines();
      const tokens = commentTokens();
      const lines = block.text.split('\n');
      let next;
      if (tokens.line) {
        const allCommented = lines.every(function (l) { return !l.trim() || l.trim().indexOf(tokens.line) === 0; });
        next = lines.map(function (l) {
          if (!l.trim()) return l;
          if (allCommented) return l.replace(new RegExp('^(\\s*)' + tokens.line + ' ?'), '$1');
          return l.replace(/^(\s*)/, '$1' + tokens.line + ' ');
        }).join('\n');
      } else {
        const trimmed = block.text.trim();
        const wrapped = trimmed.indexOf(tokens.open) === 0 && trimmed.lastIndexOf(tokens.close) === trimmed.length - tokens.close.length;
        next = wrapped
          ? block.text.replace(tokens.open, '').replace(new RegExp(tokens.close.replace(/[*/-]/g, '\\$&') + '\\s*$'), '').trim()
          : tokens.open + ' ' + block.text.trim() + ' ' + tokens.close;
      }
      replaceRange(block.start, block.end, next, block.start, block.start + next.length);
    }

    function indentSelection(outdent) {
      const block = selectedLines();
      const lines = block.text.split('\n');
      const next = lines.map(function (l) {
        if (outdent) return l.replace(new RegExp('^' + INDENT + '|^\\t| {1,' + INDENT.length + '}'), '');
        return l.trim() ? INDENT + l : l;
      }).join('\n');
      replaceRange(block.start, block.end, next, block.start, block.start + next.length);
    }

    function moveLines(dir) {
      const value = ta.value;
      const block = selectedLines();
      if (dir < 0 && block.start === 0) return;
      if (dir > 0 && block.end >= value.length) return;
      if (dir < 0) {
        const prevStart = value.lastIndexOf('\n', block.start - 2) + 1;
        const prev = value.slice(prevStart, block.start - 1);
        const next = block.text + '\n' + prev;
        replaceRange(prevStart, block.end, next, prevStart, prevStart + block.text.length);
      } else {
        let nextEnd = value.indexOf('\n', block.end + 1);
        if (nextEnd < 0) nextEnd = value.length;
        const following = value.slice(block.end + 1, nextEnd);
        const merged = following + '\n' + block.text;
        const newStart = block.start + following.length + 1;
        replaceRange(block.start, nextEnd, merged, newStart, newStart + block.text.length);
      }
    }

    function duplicateLines() {
      const block = selectedLines();
      replaceRange(block.end, block.end, '\n' + block.text, block.end + 1, block.end + 1 + block.text.length);
    }

    function deleteLines() {
      const value = ta.value;
      const block = selectedLines();
      const end = Math.min(value.length, block.end + 1);
      replaceRange(block.start, end, '', block.start, block.start);
    }

    function autoIndentOnEnter() {
      const pos = ta.selectionStart;
      const info = lineInfo(pos);
      const before = ta.value.slice(info.start, pos);
      const indent = (before.match(/^\s*/) || [''])[0];
      const prevChar = ta.value.slice(0, pos).replace(/[ \t]*$/, '').slice(-1);
      const nextChar = ta.value.slice(pos, pos + 1);
      const opensBlock = (prevChar && '{[('.indexOf(prevChar) >= 0) || (language === 'html' && prevChar === '>');
      const closesNext = (nextChar && '}])'.indexOf(nextChar) >= 0) || (language === 'html' && ta.value.slice(pos, pos + 2) === '</');
      if (opensBlock && closesNext) {
        const text = '\n' + indent + INDENT + '\n' + indent;
        replaceRange(pos, pos, text, pos + 1 + indent.length + INDENT.length);
        return true;
      }
      const text = '\n' + indent + (opensBlock ? INDENT : '');
      replaceRange(pos, pos, text);
      return true;
    }

    const OPENERS = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };

    function handleAutoPair(e) {
      const key = e.key;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const nextChar = ta.value.slice(end, end + 1);

      if (OPENERS[key]) {
        if (start !== end) {
          const inner = ta.value.slice(start, end);
          e.preventDefault();
          replaceRange(start, end, key + inner + OPENERS[key], start + 1, start + 1 + inner.length);
          return true;
        }
        if ((key === '"' || key === "'" || key === '`') && /[\w"'`]/.test(nextChar)) return false;
        e.preventDefault();
        replaceRange(start, end, key + OPENERS[key], start + 1);
        return true;
      }
      if ((key === ')' || key === ']' || key === '}' || key === '"' || key === "'" || key === '`') &&
        start === end && nextChar === key) {
        e.preventDefault();
        ta.setSelectionRange(start + 1, start + 1);
        reportCursor();
        return true;
      }
      if (key === 'Backspace' && start === end && start > 0) {
        const prev = ta.value[start - 1];
        if (OPENERS[prev] && ta.value[start] === OPENERS[prev]) {
          e.preventDefault();
          replaceRange(start - 1, start + 1, '', start - 1);
          return true;
        }
      }
      if (key === '>' && language === 'html' && start === end) {
        const before = ta.value.slice(0, start);
        const m = /<([A-Za-z][-A-Za-z0-9]*)((?:"[^"]*"|'[^']*'|[^<>])*)$/.exec(before);
        if (m && !/\/\s*$/.test(m[2]) && !VOID_TAGS.has(m[1].toLowerCase())) {
          e.preventDefault();
          const text = '></' + m[1] + '>';
          replaceRange(start, end, text, start + 1);
          return true;
        }
      }
      return false;
    }

    // ── Autocomplete ──
    function contextAt(pos) {
      const info = lineInfo(pos);
      const before = ta.value.slice(0, pos);
      const lineBefore = ta.value.slice(info.start, pos);
      const word = (/[A-Za-z_$@#-][\w$-]*$/.exec(lineBefore) || [''])[0];
      return { info: info, before: before, lineBefore: lineBefore, word: word };
    }

    function buildSuggestions() {
      const pos = ta.selectionStart;
      const ctx = contextAt(pos);
      const word = ctx.word;
      let items = [];

      if (language === 'html') {
        const openTag = /<([A-Za-z][-A-Za-z0-9]*)?$/.exec(ctx.lineBefore);
        const insideTag = /<[A-Za-z][-A-Za-z0-9]*(?:"[^"]*"|'[^']*'|[^<>])*$/.test(ctx.before);
        if (openTag) {
          const tags = (global.CodeLint && global.CodeLint.htmlTags) || ['div', 'span', 'p', 'a', 'button'];
          const prefix = openTag[1] || '';
          items = tags.filter(function (t) { return !prefix || t.indexOf(prefix) === 0; })
            .slice(0, 40)
            .map(function (t) {
              return VOID_TAGS.has(t)
                ? { label: t, insert: t + ' />', detail: 'void element', replace: prefix.length }
                : { label: t, insert: t + '></' + t + '>', caret: -(t.length + 3), detail: 'element', replace: prefix.length };
            });
        } else if (insideTag) {
          items = HTML_ATTRS.filter(function (a) { return !word || a.indexOf(word) === 0; })
            .map(function (a) {
              return a.slice(-1) === '-'
                ? { label: a, insert: a, detail: 'attribute prefix', replace: word.length }
                : { label: a, insert: a + '=""', caret: -1, detail: 'attribute', replace: word.length };
            });
        }
      } else if (language === 'css') {
        const decl = /:\s*[^;{}]*$/.test(ctx.lineBefore);
        if (decl) {
          const prop = (/([-a-zA-Z]+)\s*:[^;{}]*$/.exec(ctx.lineBefore) || [])[1];
          const values = (CSS_VALUES[prop] || []).concat(['inherit', 'initial', 'unset', 'var(--)']);
          items = values.filter(function (v) { return !word || v.indexOf(word) === 0; })
            .map(function (v) { return { label: v, insert: v, detail: prop || 'value', replace: word.length }; });
        } else {
          const props = (global.CodeLint && global.CodeLint.cssProperties) || [];
          items = props.filter(function (p) { return word && p.indexOf(word) === 0; })
            .slice(0, 40)
            .map(function (p) { return { label: p, insert: p + ': ;', caret: -1, detail: 'property', replace: word.length }; });
        }
      } else {
        if (!word) return [];
        const locals = harvestWords(word);
        const base = JS_SNIPPETS.filter(function (s) { return s.label.toLowerCase().indexOf(word.toLowerCase()) === 0; })
          .map(function (s) { return Object.assign({}, s, { replace: word.length }); });
        const globals = JS_GLOBALS.concat(Array.from(JS_KEYWORDS)).filter(function (g) { return g.indexOf(word) === 0 && g !== word; })
          .map(function (g) { return { label: g, insert: g, detail: 'global', replace: word.length }; });
        items = base.concat(globals, locals.map(function (w) {
          return { label: w, insert: w, detail: 'in file', replace: word.length };
        }));
      }
      const seen = Object.create(null);
      return items.filter(function (item) {
        if (seen[item.label]) return false;
        seen[item.label] = true;
        return true;
      }).slice(0, 30);
    }

    function harvestWords(prefix) {
      const found = [];
      const seen = Object.create(null);
      const re = /[A-Za-z_$][\w$]{2,}/g;
      let m;
      while ((m = re.exec(ta.value)) && found.length < 20) {
        const w = m[0];
        if (w === prefix || seen[w] || w.indexOf(prefix) !== 0) continue;
        seen[w] = true;
        found.push(w);
      }
      return found;
    }

    function charMetrics() {
      const probe = document.createElement('span');
      probe.textContent = 'M';
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
      highlight.appendChild(probe);
      const rect = probe.getBoundingClientRect();
      const lh = parseFloat(getComputedStyle(highlight.parentNode).lineHeight) || rect.height;
      probe.remove();
      return { w: rect.width || 7, h: lh };
    }

    function showSuggest() {
      suggestions = buildSuggestions();
      if (!suggestions.length) return hideSuggest();
      suggestIndex = 0;
      suggestFrom = ta.selectionStart;
      const metrics = charMetrics();
      const pos = ta.selectionStart;
      const info = lineInfo(pos);
      const line = cursorLine(pos);
      const padding = 10;
      const x = padding + (pos - info.start) * metrics.w - ta.scrollLeft;
      const y = padding + line * metrics.h - ta.scrollTop;
      suggestBox.style.left = Math.max(4, Math.min(x, wrap.clientWidth - 240)) + 'px';
      suggestBox.style.top = y + 'px';
      paintSuggest();
      suggestBox.hidden = false;
    }

    function paintSuggest() {
      suggestBox.innerHTML = suggestions.map(function (s, i) {
        return '<div class="ce-suggest-item' + (i === suggestIndex ? ' is-active' : '') + '" data-i="' + i + '">' +
          '<span class="ce-suggest-label">' + esc(s.label) + '</span>' +
          '<span class="ce-suggest-detail">' + esc(s.detail || '') + '</span></div>';
      }).join('');
      const active = suggestBox.querySelector('.is-active');
      if (active) {
        const top = active.offsetTop;
        const bottom = top + active.offsetHeight;
        if (top < suggestBox.scrollTop) suggestBox.scrollTop = top;
        else if (bottom > suggestBox.scrollTop + suggestBox.clientHeight) {
          suggestBox.scrollTop = bottom - suggestBox.clientHeight;
        }
      }
    }

    function hideSuggest() {
      suggestBox.hidden = true;
      suggestions = [];
    }

    function acceptSuggest() {
      const item = suggestions[suggestIndex];
      if (!item) return false;
      const pos = ta.selectionStart;
      const from = pos - (item.replace || 0);
      const caret = from + item.insert.length + (item.caret || 0);
      replaceRange(from, pos, item.insert, caret);
      hideSuggest();
      return true;
    }

    suggestBox.addEventListener('mousedown', function (e) {
      const row = e.target.closest('.ce-suggest-item');
      if (!row) return;
      e.preventDefault();
      suggestIndex = parseInt(row.dataset.i, 10) || 0;
      acceptSuggest();
    });

    // ── Events ──
    ta.addEventListener('input', function () {
      queueRender();
      onChange(ta.value);
      reportCursor();
      if (!suggestBox.hidden || /[\w$@#-]$/.test(ta.value.slice(0, ta.selectionStart).slice(-1))) {
        const ctx = contextAt(ta.selectionStart);
        if (ctx.word.length >= 2 || language !== 'js') showSuggest();
        else hideSuggest();
      }
    });

    ta.addEventListener('scroll', syncScroll);
    ta.addEventListener('blur', hideSuggest);
    ta.addEventListener('click', function () { hideSuggest(); reportCursor(); });
    ta.addEventListener('keyup', function (e) {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].indexOf(e.key) >= 0) reportCursor();
    });

    ta.addEventListener('keydown', function (e) {
      const mod = e.ctrlKey || e.metaKey;

      if (!suggestBox.hidden) {
        if (e.key === 'ArrowDown') { e.preventDefault(); suggestIndex = (suggestIndex + 1) % suggestions.length; return paintSuggest(); }
        if (e.key === 'ArrowUp') { e.preventDefault(); suggestIndex = (suggestIndex - 1 + suggestions.length) % suggestions.length; return paintSuggest(); }
        if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); return void acceptSuggest(); }
        if (e.key === 'Escape') { e.preventDefault(); return hideSuggest(); }
      }

      if (mod && e.key === ' ') { e.preventDefault(); return showSuggest(); }
      if (mod && e.key === 'Enter') { e.preventDefault(); return onRun(); }
      if (mod && (e.key === '/' || e.code === 'Slash')) { e.preventDefault(); return toggleComment(); }
      if (mod && e.shiftKey && (e.key === 'K' || e.key === 'k')) { e.preventDefault(); return deleteLines(); }
      if (e.altKey && e.shiftKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); return duplicateLines(); }
      if (e.altKey && e.key === 'ArrowUp') { e.preventDefault(); return moveLines(-1); }
      if (e.altKey && e.key === 'ArrowDown') { e.preventDefault(); return moveLines(1); }

      if (e.key === 'Tab') {
        e.preventDefault();
        if (ta.selectionStart !== ta.selectionEnd || e.shiftKey) return indentSelection(e.shiftKey);
        return replaceRange(ta.selectionStart, ta.selectionEnd, INDENT);
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        return void autoIndentOnEnter();
      }
      if (e.key === 'Home' && !e.shiftKey) {
        const info = lineInfo(ta.selectionStart);
        const firstText = info.start + (info.text.match(/^\s*/) || [''])[0].length;
        if (ta.selectionStart !== firstText) {
          e.preventDefault();
          ta.setSelectionRange(firstText, firstText);
          reportCursor();
        }
        return;
      }
      handleAutoPair(e);
    });

    // ── Find / replace ──
    function matcher(query, opts) {
      opts = opts || {};
      if (opts.regex) {
        try { return new RegExp(query, opts.caseSensitive ? 'g' : 'gi'); } catch (_) { return null; }
      }
      return new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), opts.caseSensitive ? 'g' : 'gi');
    }

    function find(query, opts) {
      if (!query) return 0;
      const re = matcher(query, opts);
      if (!re) return 0;
      const from = (opts && opts.fromStart) ? 0 : ta.selectionEnd;
      re.lastIndex = from;
      let m = re.exec(ta.value);
      if (!m) { re.lastIndex = 0; m = re.exec(ta.value); }
      if (!m) return 0;
      ta.focus();
      ta.setSelectionRange(m.index, m.index + m[0].length);
      scrollToPos(m.index);
      reportCursor();
      return countMatches(query, opts);
    }

    function countMatches(query, opts) {
      if (!query) return 0;
      const re = matcher(query, opts);
      if (!re) return 0;
      let n = 0;
      while (re.exec(ta.value)) { n++; if (re.lastIndex === 0) break; }
      return n;
    }

    function replaceCurrent(query, text, opts) {
      const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
      const re = matcher(query, opts);
      if (sel && re && new RegExp('^(?:' + re.source + ')$', re.flags.replace('g', '')).test(sel)) {
        replaceRange(ta.selectionStart, ta.selectionEnd, text);
      }
      return find(query, opts);
    }

    function replaceAll(query, text, opts) {
      const re = matcher(query, opts);
      if (!re) return 0;
      const before = ta.value;
      let count = 0;
      const next = before.replace(re, function (m) { count++; return text; });
      if (count) replaceRange(0, before.length, next, 0, 0);
      return count;
    }

    function scrollToPos(pos) {
      const metrics = charMetrics();
      const line = cursorLine(pos);
      const top = (line - 1) * metrics.h;
      if (top < ta.scrollTop || top > ta.scrollTop + ta.clientHeight - metrics.h * 2) {
        ta.scrollTop = Math.max(0, top - ta.clientHeight / 3);
      }
      syncScroll();
    }

    function revealLine(line, col) {
      const lines = ta.value.split('\n');
      const target = Math.max(1, Math.min(line, lines.length));
      let pos = 0;
      for (let i = 0; i < target - 1; i++) pos += lines[i].length + 1;
      const end = pos + lines[target - 1].length;
      ta.focus();
      ta.setSelectionRange(col ? Math.min(pos + col - 1, end) : pos, end);
      scrollToPos(pos);
      reportCursor();
    }

    render();

    return {
      el: wrap,
      textarea: ta,
      get language() { return language; },
      setLanguage: function (lang) { language = lang; render(); },
      getValue: function () { return ta.value; },
      setValue: function (v, silent) {
        if (ta.value === v) return;
        ta.value = v == null ? '' : v;
        render();
        if (!silent) onChange(ta.value);
      },
      setMarkers: function (list) { markers = list || []; queueRender(); },
      insert: function (text) {
        replaceRange(ta.selectionStart, ta.selectionEnd, text);
      },
      focus: function () { ta.focus(); },
      refresh: render,
      revealLine: revealLine,
      find: find,
      countMatches: countMatches,
      replaceCurrent: replaceCurrent,
      replaceAll: replaceAll,
      toggleComment: toggleComment,
      lineCount: function () { return ta.value.split('\n').length; },
    };
  }

  // ── Tidy (indentation-only formatting: never rewrites semantics) ────────────

  function tidyHtml(src) {
    const tokens = src.replace(/\r/g, '').replace(/>\s*</g, '>\n<').split('\n');
    let depth = 0;
    return tokens.map(function (raw) {
      const line = raw.trim();
      if (!line) return '';
      if (/^<\//.test(line)) depth = Math.max(0, depth - 1);
      const out = INDENT.repeat(depth) + line;
      const isVoid = /^<([A-Za-z][-A-Za-z0-9]*)/.test(line) && VOID_TAGS.has(RegExp.$1.toLowerCase());
      if (/^<[^/!]/.test(line) && !/\/>$/.test(line) && !isVoid && !/<\/[A-Za-z][-A-Za-z0-9]*>\s*$/.test(line)) depth++;
      return out;
    }).filter(function (l, i, arr) { return l !== '' || arr[i - 1] !== ''; }).join('\n');
  }

  function tidyCss(src) {
    const compact = src.replace(/\r/g, '')
      .replace(/\s*\{\s*/g, ' {\n')
      .replace(/\s*;\s*/g, ';\n')
      .replace(/\s*\}\s*/g, '\n}\n');
    let depth = 0;
    return compact.split('\n').map(function (raw) {
      const line = raw.trim();
      if (!line) return '';
      if (line.charAt(0) === '}') depth = Math.max(0, depth - 1);
      const out = INDENT.repeat(depth) + line;
      if (line.slice(-1) === '{') depth++;
      return out;
    }).filter(function (l, i, arr) { return l !== '' || (arr[i - 1] || '').slice(-1) === '}'; }).join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  function tidyJs(src) {
    let depth = 0;
    return src.replace(/\r/g, '').split('\n').map(function (raw) {
      const line = raw.trim();
      if (!line) return '';
      const closers = (line.match(/^[)\]}]+/) || [''])[0].length;
      depth = Math.max(0, depth - closers);
      const out = INDENT.repeat(depth) + line;
      const opens = (line.match(/[([{]/g) || []).length;
      const closes = (line.match(/[)\]}]/g) || []).length - closers;
      depth = Math.max(0, depth + opens - closes);
      return out;
    }).join('\n');
  }

  const CodeEditor = {
    create: create,
    tokenize: tokenize,
    tidy: function (language, src) {
      if (language === 'css') return tidyCss(src);
      if (language === 'js') return tidyJs(src);
      if (language === 'html' || language === 'head') return tidyHtml(src);
      return src;
    },
  };

  global.CodeEditor = CodeEditor;
  if (typeof module !== 'undefined' && module.exports) module.exports = CodeEditor;
})(typeof window !== 'undefined' ? window : globalThis);
