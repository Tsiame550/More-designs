/* code-lint.js — Static diagnostics for HTML, CSS and JavaScript.
 *
 * No dependencies: every language is masked (strings/comments blanked out while
 * keeping byte offsets) and then structurally walked, so every diagnostic can
 * report a real line and column.
 *
 * CodeLint.js(src, opts)   -> [diagnostic]
 * CodeLint.css(src, opts)  -> [diagnostic]
 * CodeLint.html(src, opts) -> [diagnostic]   (also lints inline <script>/<style>)
 *
 * diagnostic = { line, col, severity: 'error'|'warning'|'info', message, rule, source }
 */
(/** Initialize the code lint module in its private scope. */ function (global) {
  'use strict';

  // ── Position helpers ────────────────────────────────────────────────────────

  /**
   * Index newline offsets once so diagnostics can convert source positions into human readable coordinates
   * efficiently.
   */
  function lineStarts(src) {
    const starts = [0];
    for (let i = 0; i < src.length; i++) if (src[i] === '\n') starts.push(i + 1);
    return starts;
  }

  /**
   * Use binary search over line starts to convert a zero based character offset into one based line and
   * column coordinates.
   */
  function locAt(starts, index) {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= index) lo = mid;
      else hi = mid - 1;
    }
    return { line: lo + 1, col: index - starts[lo] + 1 };
  }

  /**
   * Create a diagnostic collector tied to one source and optional line offset, exposing position lookup and
   * normalized diagnostic insertion.
   */
  function makeReporter(src, source, opts) {
    const starts = lineStarts(src);
    const offset = (opts && opts.lineOffset) || 0;
    const out = [];
    return {
      list: out,
      at: /** Compute at. Returns the result of locAt. */ function (index) { return locAt(starts, Math.max(0, Math.min(index, src.length))); },
      push: /** Push severity and index and message and rule. */ function (severity, index, message, rule) {
        const loc = locAt(starts, Math.max(0, Math.min(index, src.length)));
        out.push({
          line: loc.line + offset,
          col: loc.col,
          severity: severity,
          message: message,
          rule: rule || '',
          source: source,
        });
      },
    };
  }

  /**
   * Order diagnostics by error/warning/info severity, then by their source line and column.
   */
  function bySeverityThenLine(a, b) {
    const rank = { error: 0, warning: 1, info: 2 };
    if (rank[a.severity] !== rank[b.severity]) return rank[a.severity] - rank[b.severity];
    if (a.line !== b.line) return a.line - b.line;
    return a.col - b.col;
  }

  /** Cheap "did you mean" for property/attribute typos. */
  function closest(word, candidates) {
    let best = '';
    let bestScore = 3;
    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i];
      if (Math.abs(cand.length - word.length) > 2) continue;
      const d = distance(word, cand, bestScore);
      if (d < bestScore) { bestScore = d; best = cand; }
    }
    return best;
  }

  /**
   * Compute bounded Levenshtein distance, stopping once the current row cannot improve the supplied limit.
   */
  function distance(a, b, limit) {
    const row = new Array(b.length + 1);
    for (let j = 0; j <= b.length; j++) row[j] = j;
    for (let i = 1; i <= a.length; i++) {
      let prev = row[0];
      row[0] = i;
      let min = row[0];
      for (let j = 1; j <= b.length; j++) {
        const tmp = row[j];
        row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = tmp;
        if (row[j] < min) min = row[j];
      }
      if (min >= limit) return limit;
    }
    return row[b.length];
  }

  // ── JavaScript ──────────────────────────────────────────────────────────────

  const JS_REGEX_PREV = '(,=:[!&|?{};+-*%~^<>';
  const JS_REGEX_WORDS = ['return', 'typeof', 'instanceof', 'case', 'in', 'of', 'new', 'delete',
    'void', 'do', 'else', 'yield', 'await', 'throw'];
  const PAIRS = { '(': ')', '[': ']', '{': '}' };
  const CLOSERS = { ')': '(', ']': '[', '}': '{' };

  const JS_TYPOS = [
    ['getElementByID', 'getElementById'],
    ['getElementsById', 'getElementById'],
    ['getElementByClassName', 'getElementsByClassName'],
    ['getElementsByClassname', 'getElementsByClassName'],
    ['querySelectorAl', 'querySelectorAll'],
    ['addEventListner', 'addEventListener'],
    ['addEventLisener', 'addEventListener'],
    ['innerHtml', 'innerHTML'],
    ['textcontent', 'textContent'],
    ['appendchild', 'appendChild'],
    ['classlist', 'classList'],
    ['JSON.stringfy', 'JSON.stringify'],
    ['preventdefault', 'preventDefault'],
  ];

  /**
   * Blank out strings, template literals, comments and regex literals while
   * preserving offsets, and report structural problems (unterminated literals,
   * unbalanced brackets) along the way.
   */
  function maskJs(src, report) {
    const out = new Array(src.length);
    const stack = [];
    let i = 0;
    let prevSig = '';
    let prevWord = '';

    /**
     * Replace a scanned non-code range with whitespace while preserving newline positions for later
     * diagnostics.
     */
    function blank(from, to) {
      for (let k = from; k < to && k < src.length; k++) out[k] = src[k] === '\n' ? '\n' : ' ';
    }
    /**
     * Preserve a scanned JavaScript source range in the mask so later structural rules can inspect it.
     */
    function keep(from, to) {
      for (let k = from; k < to && k < src.length; k++) out[k] = src[k];
    }

    while (i < src.length) {
      const c = src[i];
      const c2 = src[i + 1];

      if (c === '/' && c2 === '/') {
        let j = src.indexOf('\n', i);
        if (j < 0) j = src.length;
        blank(i, j);
        i = j;
        continue;
      }
      if (c === '/' && c2 === '*') {
        const j = src.indexOf('*/', i + 2);
        if (j < 0) {
          report.push('error', i, 'Unterminated block comment — add */', 'js/unterminated-comment');
          blank(i, src.length);
          i = src.length;
        } else {
          blank(i, j + 2);
          i = j + 2;
        }
        continue;
      }
      if (c === '"' || c === "'") {
        let j = i + 1;
        let closed = false;
        while (j < src.length) {
          if (src[j] === '\\') { j += 2; continue; }
          if (src[j] === '\n') break;
          if (src[j] === c) { closed = true; j++; break; }
          j++;
        }
        if (!closed) report.push('error', i, 'Unterminated string literal', 'js/unterminated-string');
        blank(i, j);
        i = j;
        prevSig = 'x';
        prevWord = '';
        continue;
      }
      if (c === '`') {
        let j = i + 1;
        let closed = false;
        let braces = 0;
        while (j < src.length) {
          if (src[j] === '\\') { j += 2; continue; }
          if (src[j] === '$' && src[j + 1] === '{') { braces++; j += 2; continue; }
          if (braces > 0) {
            if (src[j] === '{') braces++;
            else if (src[j] === '}') braces--;
            j++;
            continue;
          }
          if (src[j] === '`') { closed = true; j++; break; }
          j++;
        }
        if (!closed) report.push('error', i, 'Unterminated template literal — add a closing `', 'js/unterminated-template');
        blank(i, j);
        i = j;
        prevSig = 'x';
        prevWord = '';
        continue;
      }
      if (/[A-Za-z_$]/.test(c)) {
        let j = i;
        while (j < src.length && /[A-Za-z0-9_$]/.test(src[j])) j++;
        keep(i, j);
        prevWord = src.slice(i, j);
        prevSig = 'w';
        i = j;
        continue;
      }
      if (c === '/' && (prevSig === '' || JS_REGEX_PREV.indexOf(prevSig) >= 0 ||
        (prevSig === 'w' && JS_REGEX_WORDS.indexOf(prevWord) >= 0))) {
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
          blank(i, j);
          i = j;
          prevSig = 'x';
          prevWord = '';
          continue;
        }
        // Not a regex after all — fall through and treat as division.
      }
      if (PAIRS[c]) {
        stack.push({ char: c, index: i });
      } else if (CLOSERS[c]) {
        const top = stack[stack.length - 1];
        if (!top) {
          report.push('error', i, 'Unexpected "' + c + '" — no matching "' + CLOSERS[c] + '"', 'js/unmatched-bracket');
        } else if (top.char !== CLOSERS[c]) {
          const want = PAIRS[top.char];
          const openedAt = report.at(top.index);
          report.push('error', i, 'Expected "' + want + '" to close "' + top.char +
            '" from line ' + openedAt.line + ', found "' + c + '"', 'js/mismatched-bracket');
          stack.pop();
        } else {
          stack.pop();
        }
      }
      out[i] = c;
      if (!/\s/.test(c)) { prevSig = c; prevWord = ''; }
      i++;
    }

    for (let s = 0; s < stack.length; s++) {
      const open = stack[s];
      report.push('error', open.index, 'Unclosed "' + open.char + '" — add "' + PAIRS[open.char] + '"', 'js/unclosed-bracket');
    }

    for (let k = 0; k < src.length; k++) if (out[k] === undefined) out[k] = src[k];
    return out.join('');
  }

  /**
   * Run lightweight JavaScript structure and common-mistake checks and return source-positioned diagnostics;
   * this is not code execution or a full language parser.
   *
   * @param {string} src JavaScript source; never evaluated.
   * @param {Object} opts Optional diagnostic line offset.
   * @returns {Array<Object>} Severity, message, rule and one based source coordinates.
   */
  function lintJs(src, opts) {
    src = String(src == null ? '' : src);
    const report = makeReporter(src, 'js', opts);
    if (!src.trim()) return [];
    const masked = maskJs(src, report);

    let m;
    const loose = /(?:[^=!<>])(==|!=)(?!=)/g;
    while ((m = loose.exec(masked))) {
      const at = m.index + m[0].indexOf(m[1]);
      report.push('warning', at, 'Loose "' + m[1] + '" comparison — prefer "' + m[1][0] + '==" to avoid type coercion', 'js/eqeqeq');
    }

    const cond = /\b(if|while)\s*\(([^()]*)\)/g;
    while ((m = cond.exec(masked))) {
      const inner = m[2];
      const assign = /[^=!<>+\-*/%&|^]=[^=]/.exec(inner);
      if (assign) {
        report.push('warning', m.index + m[0].indexOf(inner) + assign.index + 1,
          'Assignment inside a ' + m[1] + ' condition — did you mean "==="?', 'js/cond-assign');
      }
    }

    const vars = /\bvar\s+[A-Za-z_$]/g;
    while ((m = vars.exec(masked))) {
      report.push('info', m.index, 'Prefer "const" or "let" over "var"', 'js/no-var');
    }

    JS_TYPOS.forEach(/** Update hit from JS_TYPOS. */ function (pair) {
      const re = new RegExp('\\b' + pair[0].replace(/\./g, '\\.') + '\\b', 'g');
      let hit;
      while ((hit = re.exec(masked))) {
        report.push('error', hit.index, '"' + pair[0] + '" is not a DOM API — did you mean "' + pair[1] + '"?', 'js/api-typo');
      }
    });

    const semiRisk = /\)\s*\n\s*\(/g;
    while ((m = semiRisk.exec(masked))) {
      report.push('info', m.index, 'Line starts with "(" — add a semicolon to the previous line to avoid an accidental call', 'js/asi');
    }

    return report.list.sort(bySeverityThenLine);
  }

  // ── CSS ─────────────────────────────────────────────────────────────────────

  const CSS_PROPS = ('accent-color align-content align-items align-self all animation animation-delay ' +
    'animation-direction animation-duration animation-fill-mode animation-iteration-count animation-name ' +
    'animation-play-state animation-timing-function appearance aspect-ratio backdrop-filter backface-visibility ' +
    'background background-attachment background-blend-mode background-clip background-color background-image ' +
    'background-origin background-position background-position-x background-position-y background-repeat ' +
    'background-size block-size border border-block border-bottom border-bottom-color border-bottom-left-radius ' +
    'border-bottom-right-radius border-bottom-style border-bottom-width border-collapse border-color border-image ' +
    'border-inline border-left border-left-color border-left-style border-left-width border-radius border-right ' +
    'border-right-color border-right-style border-right-width border-spacing border-style border-top ' +
    'border-top-color border-top-left-radius border-top-right-radius border-top-style border-top-width border-width ' +
    'bottom box-decoration-break box-shadow box-sizing break-after break-before break-inside caption-side ' +
    'caret-color clear clip clip-path color color-scheme column-count column-fill column-gap column-rule ' +
    'column-rule-color column-rule-style column-rule-width column-span column-width columns contain container ' +
    'container-name container-type content counter-increment counter-reset cursor direction display empty-cells ' +
    'filter flex flex-basis flex-direction flex-flow flex-grow flex-shrink flex-wrap float font font-family ' +
    'font-feature-settings font-kerning font-optical-sizing font-size font-size-adjust font-stretch font-style ' +
    'font-synthesis font-variant font-variant-numeric font-variation-settings font-weight forced-color-adjust gap ' +
    'grid grid-area grid-auto-columns grid-auto-flow grid-auto-rows grid-column grid-column-end grid-column-gap ' +
    'grid-column-start grid-gap grid-row grid-row-end grid-row-gap grid-row-start grid-template ' +
    'grid-template-areas grid-template-columns grid-template-rows hanging-punctuation height hyphens image-rendering ' +
    'inline-size inset inset-block inset-inline isolation justify-content justify-items justify-self left ' +
    'letter-spacing line-break line-height list-style list-style-image list-style-position list-style-type margin ' +
    'margin-block margin-bottom margin-inline margin-left margin-right margin-top mask mask-image mask-position ' +
    'mask-repeat mask-size max-block-size max-height max-inline-size max-width min-block-size min-height ' +
    'min-inline-size min-width mix-blend-mode object-fit object-position offset opacity order orphans outline ' +
    'outline-color outline-offset outline-style outline-width overflow overflow-anchor overflow-wrap overflow-x ' +
    'overflow-y overscroll-behavior overscroll-behavior-x overscroll-behavior-y padding padding-block padding-bottom ' +
    'padding-inline padding-left padding-right padding-top page-break-after page-break-before page-break-inside ' +
    'paint-order perspective perspective-origin place-content place-items place-self pointer-events position quotes ' +
    'resize right rotate row-gap scale scroll-behavior scroll-margin scroll-padding scroll-padding-top scroll-snap-align scroll-snap-type ' +
    'scrollbar-color scrollbar-gutter scrollbar-width shape-outside tab-size table-layout text-align text-align-last ' +
    'text-decoration text-decoration-color text-decoration-line text-decoration-style text-decoration-thickness ' +
    'text-emphasis text-indent text-justify text-orientation text-overflow text-rendering text-shadow text-transform ' +
    'text-underline-offset text-wrap top touch-action transform transform-box transform-origin transform-style ' +
    'transition transition-delay transition-duration transition-property transition-timing-function translate ' +
    'unicode-bidi user-select vertical-align view-transition-name visibility white-space widows width will-change ' +
    'word-break word-spacing word-wrap writing-mode z-index zoom ' +
    'src font-display unicode-range stroke stroke-width fill fill-opacity stroke-opacity stroke-linecap ' +
    'stroke-linejoin stroke-dasharray stroke-dashoffset r cx cy x y rx ry d').split(/\s+/);

  const CSS_PROP_SET = new Set(CSS_PROPS);

  const CSS_LENGTH_PROPS = new Set(('width height top right bottom left margin margin-top margin-right ' +
    'margin-bottom margin-left padding padding-top padding-right padding-bottom padding-left font-size ' +
    'border-radius border-width gap row-gap column-gap letter-spacing text-indent min-width max-width ' +
    'min-height max-height outline-offset inset').split(/\s+/));

  const CSS_AT_RULES = new Set(['media', 'supports', 'keyframes', 'font-face', 'import', 'charset', 'layer',
    'container', 'property', 'page', 'namespace', 'scope', 'starting-style', 'counter-style', 'font-feature-values',
    'view-transition']);

  /**
   * Mask CSS strings/comments while retaining locations for syntax and declaration checks.
   */
  function maskCss(src, report) {
    const out = new Array(src.length);
    let i = 0;
    /**
     * Replace a scanned non-code range with whitespace while preserving newline positions for later
     * diagnostics.
     */
    function blank(from, to) {
      for (let k = from; k < to && k < src.length; k++) out[k] = src[k] === '\n' ? '\n' : ' ';
    }
    while (i < src.length) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '*') {
        const j = src.indexOf('*/', i + 2);
        if (j < 0) {
          report.push('error', i, 'Unterminated comment — add */', 'css/unterminated-comment');
          blank(i, src.length);
          i = src.length;
        } else {
          blank(i, j + 2);
          i = j + 2;
        }
        continue;
      }
      if (c === '"' || c === "'") {
        let j = i + 1;
        let closed = false;
        while (j < src.length) {
          if (src[j] === '\\') { j += 2; continue; }
          if (src[j] === '\n') break;
          if (src[j] === c) { closed = true; j++; break; }
          j++;
        }
        if (!closed) report.push('error', i, 'Unterminated string', 'css/unterminated-string');
        // Keep quotes so values still read as non-empty, blank the contents.
        out[i] = c;
        blank(i + 1, closed ? j - 1 : j);
        if (closed) out[j - 1] = c;
        i = j;
        continue;
      }
      out[i] = c;
      i++;
    }
    for (let k = 0; k < src.length; k++) if (out[k] === undefined) out[k] = src[k];
    return out.join('');
  }

  /**
   * Check CSS structure, declarations, selectors and likely typos, returning diagnostics with original source
   * coordinates.
   *
   * @param {string} src CSS source to analyze.
   * @param {Object} opts Optional diagnostic line offset.
   * @returns {Array<Object>} Source-positioned stylesheet diagnostics.
   */
  function lintCss(src, opts) {
    src = String(src == null ? '' : src);
    const report = makeReporter(src, 'css', opts);
    if (!src.trim()) return [];
    const masked = maskCss(src, report);

    const openers = [];
    let buf = '';
    let bufStart = 0;
    let paren = 0;

    /**
     * Validate one CSS declaration or at-rule and append findings at its original source offset.
     */
    function checkDeclaration(text, startIndex) {
      const trimmed = text.trim();
      if (!trimmed) return;
      const lead = startIndex + text.indexOf(trimmed.charAt(0));

      if (trimmed.charAt(0) === '@') {
        const name = (trimmed.slice(1).match(/^[-a-zA-Z]+/) || [''])[0];
        if (!CSS_AT_RULES.has(name)) {
          report.push('warning', lead, 'Unknown at-rule "@' + name + '"', 'css/unknown-at-rule');
        }
        return;
      }
      const colon = trimmed.indexOf(':');
      if (colon < 0) {
        report.push('error', lead, 'Missing ":" — expected "property: value"', 'css/missing-colon');
        return;
      }
      const prop = trimmed.slice(0, colon).trim();
      const value = trimmed.slice(colon + 1).trim();

      if (/\n\s*[-a-zA-Z]+\s*:/.test(value)) {
        report.push('error', lead, 'Missing ";" — two declarations ran together', 'css/missing-semicolon');
      }

      if (!value) {
        report.push('error', lead, 'Missing value for "' + prop + '"', 'css/missing-value');
        return;
      }
      if (prop.slice(0, 2) === '--' || prop.charAt(0) === '-' || prop.charAt(0) === '*') return;
      if (!/^[a-zA-Z][-a-zA-Z0-9]*$/.test(prop)) {
        report.push('error', lead, 'Invalid property name "' + prop + '"', 'css/invalid-property');
        return;
      }
      const key = prop.toLowerCase();
      if (!CSS_PROP_SET.has(key)) {
        const hint = closest(key, CSS_PROPS);
        report.push('warning', lead, 'Unknown property "' + prop + '"' + (hint ? ' — did you mean "' + hint + '"?' : ''),
          'css/unknown-property');
      }
      const hex = value.match(/#[0-9a-zA-Z]+/g) || [];
      hex.forEach(/** Apply test and indexOf to this entry. */ function (h) {
        const digits = h.slice(1);
        if (!/^[0-9a-fA-F]+$/.test(digits) || [3, 4, 6, 8].indexOf(digits.length) < 0) {
          report.push('error', lead + trimmed.indexOf(h), 'Invalid hex color "' + h + '"', 'css/bad-hex');
        }
      });
      if (CSS_LENGTH_PROPS.has(key) && /^-?\d*\.?\d+$/.test(value) && parseFloat(value) !== 0) {
        report.push('warning', lead, '"' + prop + ': ' + value + '" has no unit — use px, rem, % …', 'css/missing-unit');
      }
      if (/!\s*(?!important\b)[a-zA-Z]/.test(value)) {
        report.push('warning', lead, 'Unknown "!" flag — the only valid one is "!important"', 'css/bad-bang');
      }
    }

    /**
     * Check a selector fragment for supported spelling/structure warnings without treating declaration values
     * as selectors.
     */
    function checkSelector(text, startIndex) {
      const trimmed = text.trim();
      const lead = startIndex + Math.max(0, text.indexOf(trimmed.charAt(0)));
      if (!trimmed) {
        report.push('error', startIndex, 'Empty selector before "{"', 'css/empty-selector');
        return;
      }
      if (trimmed.charAt(0) === '@') {
        const name = (trimmed.slice(1).match(/^[-a-zA-Z]+/) || [''])[0];
        if (!CSS_AT_RULES.has(name)) {
          report.push('warning', lead, 'Unknown at-rule "@' + name + '"', 'css/unknown-at-rule');
        }
        return;
      }
      if (/[;]/.test(trimmed)) {
        report.push('error', lead, 'Unexpected ";" inside a selector — a "}" may be missing above', 'css/selector-semicolon');
      }
      const colon = trimmed.indexOf(':');
      if (colon > 0 && CSS_PROP_SET.has(trimmed.slice(0, colon).trim().toLowerCase())) {
        report.push('warning', lead, 'This looks like a declaration, not a selector — a "}" or ";" may be missing above',
          'css/suspicious-selector');
      }
    }

    for (let i = 0; i < masked.length; i++) {
      const c = masked[i];
      if (c === '(') paren++;
      else if (c === ')') paren = Math.max(0, paren - 1);

      if (paren > 0) { buf += c; continue; }

      if (c === '{') {
        checkSelector(buf, bufStart);
        openers.push({ index: i });
        buf = '';
        bufStart = i + 1;
      } else if (c === '}') {
        if (!openers.length) {
          report.push('error', i, 'Unexpected "}" — no matching "{"', 'css/unmatched-brace');
        } else {
          checkDeclaration(buf, bufStart);
          openers.pop();
        }
        buf = '';
        bufStart = i + 1;
      } else if (c === ';') {
        checkDeclaration(buf, bufStart);
        buf = '';
        bufStart = i + 1;
      } else {
        buf += c;
      }
    }

    if (buf.trim() && openers.length) checkDeclaration(buf, bufStart);
    else if (buf.trim() && buf.indexOf(':') >= 0 && buf.trim().charAt(0) !== '@') {
      report.push('warning', bufStart, 'Declaration outside of a rule — wrap it in a selector block', 'css/orphan-declaration');
    }
    openers.forEach(/** Collect this entry in report. */ function (open) {
      report.push('error', open.index, 'Unclosed "{" — add a matching "}"', 'css/unclosed-brace');
    });

    return report.list.sort(bySeverityThenLine);
  }

  // ── HTML ────────────────────────────────────────────────────────────────────

  const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
    'param', 'source', 'track', 'wbr']);

  const OPTIONAL_CLOSE = new Set(['li', 'p', 'dt', 'dd', 'option', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th',
    'rt', 'rp', 'optgroup', 'colgroup', 'caption']);

  const RAW_TEXT = new Set(['script', 'style', 'textarea', 'title']);

  const KNOWN_TAGS = new Set(('a abbr address area article aside audio b base bdi bdo blockquote body br button ' +
    'canvas caption cite code col colgroup data datalist dd del details dfn dialog div dl dt em embed fieldset ' +
    'figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hgroup hr html i iframe img input ins kbd label ' +
    'legend li link main map mark menu meta meter nav noscript object ol optgroup option output p param picture pre ' +
    'progress q rp rt ruby s samp script search section select slot small source span strong style sub summary sup ' +
    'table tbody td template textarea tfoot th thead time title tr track u ul var video wbr ' +
    'svg path circle rect line polyline polygon ellipse g defs use text tspan linearGradient radialGradient stop ' +
    'clipPath mask pattern filter feGaussianBlur symbol marker foreignObject ' +
    'math mrow mi mn mo msup msub mfrac').split(/\s+/));

  const OBSOLETE_TAGS = { center: 'CSS text-align', font: 'CSS font properties', marquee: 'CSS animations', big: 'CSS font-size', strike: '<del> or CSS', tt: '<code>', frame: '<iframe>', frameset: '<iframe>', acronym: '<abbr>', blink: 'CSS animations' };

  /**
   * Check tag nesting and attributes, account for common implicit closes, and merge diagnostics from embedded
   * CSS/JavaScript.
   *
   * @param {string} src HTML source to analyze.
   * @param {Object} opts Optional diagnostic line offset.
   * @returns {Array<Object>} HTML and embedded-language diagnostics.
   */
  function lintHtml(src, opts) {
    src = String(src == null ? '' : src);
    const report = makeReporter(src, 'html', opts);
    if (!src.trim()) return [];
    const starts = lineStarts(src);
    const lineOffset = (opts && opts.lineOffset) || 0;
    const stack = [];
    const ids = Object.create(null);
    const nested = [];
    let i = 0;

    /**
     * Pop optional-close HTML tags when the incoming tag legally closes them, avoiding false mismatched-tag
     * reports.
     */
    function implicitClose(tag) {
      const top = stack[stack.length - 1];
      if (!top) return;
      const closesPrev = {
        li: ['li'], dt: ['dt', 'dd'], dd: ['dt', 'dd'], option: ['option'],
        tr: ['td', 'th', 'tr'], td: ['td', 'th'], th: ['td', 'th'], p: ['p'],
        thead: ['td', 'th', 'tr'], tbody: ['td', 'th', 'tr', 'thead'], tfoot: ['td', 'th', 'tr', 'tbody'],
      }[tag];
      if (!closesPrev) return;
      while (stack.length && closesPrev.indexOf(stack[stack.length - 1].tag) >= 0) stack.pop();
    }

    while (i < src.length) {
      const lt = src.indexOf('<', i);
      if (lt < 0) break;

      if (src.substr(lt, 4) === '<!--') {
        const end = src.indexOf('-->', lt + 4);
        if (end < 0) {
          report.push('error', lt, 'Unterminated comment — add -->', 'html/unterminated-comment');
          break;
        }
        i = end + 3;
        continue;
      }
      if (src.substr(lt, 2) === '<!' || src.substr(lt, 2) === '<?') {
        const end = src.indexOf('>', lt);
        i = end < 0 ? src.length : end + 1;
        continue;
      }

      const closing = src[lt + 1] === '/';
      const nameMatch = /^[A-Za-z][-A-Za-z0-9:]*/.exec(src.slice(lt + (closing ? 2 : 1)));
      if (!nameMatch) {
        i = lt + 1;
        continue;
      }
      const tag = nameMatch[0];
      const lower = tag.toLowerCase();

      let gt = lt;
      let quote = '';
      while (gt < src.length) {
        const ch = src[gt];
        if (quote) { if (ch === quote) quote = ''; }
        else if (ch === '"' || ch === "'") quote = ch;
        else if (ch === '>') break;
        gt++;
      }
      if (gt >= src.length) {
        report.push('error', lt, 'Unclosed tag — "<' + tag + '" has no ">"', 'html/unclosed-angle');
        break;
      }

      if (closing) {
        const idx = findLast(stack, lower);
        if (idx < 0) {
          report.push('error', lt, 'Stray closing tag "</' + tag + '>" — nothing to close', 'html/stray-close');
        } else {
          for (let k = stack.length - 1; k > idx; k--) {
            const unclosed = stack[k];
            if (!OPTIONAL_CLOSE.has(unclosed.tag)) {
              report.push('error', unclosed.index, 'Unclosed "<' + unclosed.tag + '>" — closed by "</' + tag +
                '>" on line ' + (locAt(starts, lt).line + lineOffset), 'html/mismatched-close');
            }
          }
          stack.length = idx;
        }
        i = gt + 1;
        continue;
      }

      const body = src.slice(lt + 1 + tag.length, gt);
      const selfClosing = /\/\s*$/.test(body);
      checkAttributes(body, lt + 1 + tag.length, lower);

      if (!KNOWN_TAGS.has(lower) && lower.indexOf('-') < 0) {
        report.push('warning', lt, 'Unknown element "<' + tag + '>"', 'html/unknown-element');
      }
      if (OBSOLETE_TAGS[lower]) {
        report.push('warning', lt, '"<' + tag + '>" is obsolete — use ' + OBSOLETE_TAGS[lower], 'html/obsolete-element');
      }

      if (RAW_TEXT.has(lower) && !selfClosing) {
        const closeAt = indexOfClose(src, lower, gt + 1);
        const inner = src.slice(gt + 1, closeAt < 0 ? src.length : closeAt);
        if (closeAt < 0) {
          report.push('error', lt, 'Unclosed "<' + tag + '>" — add "</' + tag + '>"', 'html/unclosed-raw');
        }
        if (inner.trim() && (lower === 'script' || lower === 'style')) {
          const isModuleOrData = /type\s*=\s*["']?(?!text\/javascript|module|application\/javascript)/i.test(body);
          const innerLine = locAt(starts, gt + 1).line + lineOffset - 1;
          if (lower === 'style') {
            nested.push(lintCss(inner, { lineOffset: innerLine }));
          } else if (!/\bsrc\s*=/i.test(body) && !isModuleOrData) {
            nested.push(lintJs(inner, { lineOffset: innerLine }));
          }
        }
        i = closeAt < 0 ? src.length : indexOfCloseEnd(src, lower, closeAt);
        continue;
      }

      if (!selfClosing && !VOID_TAGS.has(lower)) {
        implicitClose(lower);
        stack.push({ tag: lower, index: lt });
      } else if (selfClosing && !VOID_TAGS.has(lower) && lower.indexOf('-') < 0 && !isSvgish(lower)) {
        report.push('warning', lt, '"<' + tag + ' />" self-closing syntax is ignored for HTML elements — write "</' + tag + '>"',
          'html/bogus-self-close');
      }
      i = gt + 1;
    }

    stack.forEach(/** Collect this entry in report. */ function (open) {
      if (OPTIONAL_CLOSE.has(open.tag)) return;
      report.push('error', open.index, 'Unclosed "<' + open.tag + '>" — add "</' + open.tag + '>"', 'html/unclosed-element');
    });

    /**
     * Inspect one opening tag's attribute text for duplicates, missing accessibility hints and likely mistakes
     * using original offsets.
     */
    function checkAttributes(body, bodyStart, tagName) {
      const seen = Object.create(null);
      const attr = /([A-Za-z_@:$][-A-Za-z0-9_:.@$]*)(\s*=\s*("[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g;
      let a;
      let hasAlt = false;
      let hasHref = false;
      let hasType = false;
      let hasSrc = false;
      while ((a = attr.exec(body))) {
        const name = a[1].toLowerCase();
        if (name === '/') continue;
        if (seen[name]) {
          report.push('error', bodyStart + a.index, 'Duplicate attribute "' + a[1] + '"', 'html/duplicate-attribute');
        }
        seen[name] = true;
        if (name === 'alt') hasAlt = true;
        if (name === 'href') hasHref = true;
        if (name === 'type') hasType = true;
        if (name === 'src') hasSrc = true;
        const raw = a[3];
        if (a[2] && raw && raw.charAt(0) !== '"' && raw.charAt(0) !== "'" && /[^\w\-./#:?&=%]/.test(raw)) {
          report.push('warning', bodyStart + a.index, 'Quote the value of "' + a[1] + '"', 'html/unquoted-attribute');
        }
        if (name === 'id' && raw) {
          const value = raw.replace(/^["']|["']$/g, '');
          if (value) {
            if (ids[value]) {
              report.push('error', bodyStart + a.index, 'Duplicate id "' + value + '" (first used on line ' + ids[value] + ')',
                'html/duplicate-id');
            } else {
              ids[value] = locAt(starts, bodyStart + a.index).line + lineOffset;
            }
          }
        }
      }
      if (tagName === 'img' && !hasAlt) {
        report.push('warning', bodyStart, '<img> is missing an "alt" attribute (screen readers need it)', 'html/img-alt');
      }
      if (tagName === 'img' && !hasSrc) {
        report.push('info', bodyStart, '<img> has no "src" — set one here or assign it in JavaScript', 'html/img-src');
      }
      if (tagName === 'a' && !hasHref) {
        report.push('info', bodyStart, '<a> without "href" is not keyboard focusable — use <button> instead', 'html/anchor-href');
      }
      if (tagName === 'button' && !hasType) {
        report.push('info', bodyStart, '<button> inside a form submits by default — set type="button" if that is not wanted',
          'html/button-type');
      }
      if (tagName === 'input' && !hasType) {
        report.push('info', bodyStart, '<input> without "type" defaults to text', 'html/input-type');
      }
    }

    /**
     * Identify SVG-related tag names so HTML validation does not incorrectly treat supported vector elements as
     * unknown HTML.
     */
    function isSvgish(tag) {
      return ['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse', 'use', 'stop', 'image',
        'feGaussianBlur', 'animate'].indexOf(tag) >= 0;
    }

    const all = report.list.concat.apply(report.list, nested);
    return all.sort(bySeverityThenLine);
  }

  /**
   * Find the most recent matching open tag in the nesting stack, returning its index or the missing sentinel.
   */
  function findLast(stack, tag) {
    for (let i = stack.length - 1; i >= 0; i--) if (stack[i].tag === tag) return i;
    return -1;
  }

  /**
   * Locate a raw-text element's closing tag from a supplied source offset.
   */
  function indexOfClose(src, tag, from) {
    const re = new RegExp('</\\s*' + tag + '\\s*>', 'i');
    const rest = src.slice(from);
    const m = re.exec(rest);
    return m ? from + m.index : -1;
  }

  /**
   * Find the end of a closing tag so embedded-language scanning can resume at the correct HTML offset.
   */
  function indexOfCloseEnd(src, tag, closeAt) {
    const gt = src.indexOf('>', closeAt);
    return gt < 0 ? src.length : gt + 1;
  }

  // ── Public API ──────────────────────────────────────────────────────────────

  function lintJson(src) {
    try {
      JSON.parse(src);
      return [];
    } catch (error) {
      const offset = Number(/\bposition (\d+)/i.exec(error.message)?.[1]);
      const before = src.slice(0, Number.isFinite(offset) ? offset : src.length).split('\n');
      return [{ line: before.length, col: before.at(-1).length + 1, severity: 'error',
        message: 'Invalid JSON. Check quotes, commas, and matching brackets.', rule: 'json-syntax', source: 'json' }];
    }
  }

  const CodeLint = {
    js: lintJs,
    json: lintJson,
    css: lintCss,
    html: lintHtml,
    run: /** Compute run. Returns an array. */ function (language, src, opts) {
      if (language === 'css') return lintCss(src, opts);
      if (language === 'json') return lintJson(src);
      if (language === 'js' || language === 'javascript') return lintJs(src, opts);
      if (language === 'html') return lintHtml(src, opts);
      return [];
    },
    cssProperties: CSS_PROPS,
    htmlTags: Array.from(KNOWN_TAGS),
    voidTags: Array.from(VOID_TAGS),
  };

  global.CodeLint = CodeLint;
  if (typeof module !== 'undefined' && module.exports) module.exports = CodeLint;
})(typeof window !== 'undefined' ? window : globalThis);
