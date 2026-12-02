import { mountFactorialVisual } from './factorial-visual.js';
import { defaults, trace } from './java-week04-model.mjs';

const css = `:host{display:block;margin:20px 0;color:var(--learning-text,#172033);font:inherit}*{box-sizing:border-box}.card{background:var(--learning-panel,#fff);border:1px solid var(--learning-border,#cbd5e1);border-radius:14px;padding:clamp(12px,3vw,24px)}h2{margin:4px 0 12px;font-size:1.3rem}small{display:block;color:var(--learning-muted,#475569);font-size:.78rem}p{line-height:1.5}.controls,.cells,.bits{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0}.cell{flex:1;min-width:95px;padding:14px;border:1px solid #aab8cb;border-radius:8px;text-align:center}.cell strong{display:block;font-size:1.35rem;margin-top:6px;overflow-wrap:anywhere}button,select,input{font:inherit;padding:9px;border:1px solid #94a3b8;border-radius:7px;background:#fff;color:#172033;max-width:100%}button{cursor:pointer}button[data-action=next],button[data-action=check],button.on{background:#225ac7;color:white}button:disabled{opacity:.45;cursor:default}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #d97706;outline-offset:2px}pre{background:#eaf0f8;color:#172033;padding:14px;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere;font: .94rem/1.6 monospace}.console{background:#111827;color:#a7f3d0;padding:12px;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere}.bit{flex:1;min-width:30px;text-align:center}.bit button{width:100%;padding:8px 2px}.bit small{font-size:.7rem}.feedback{padding:12px;border-left:4px solid #15803d;background:#ecfdf5;color:#14532d;margin:12px 0}.bad{border-color:#b91c1c;background:#fef2f2;color:#7f1d1d}.warn{color:#9a3412}.active{background:#dbeafe;color:#1e40af;padding:8px;border-radius:5px}.trace{display:grid;gap:5px}.trace div{padding:6px}.muted{opacity:.65}.cursor{font-family:monospace;background:#eaf0f8;color:#172033;padding:12px;white-space:pre-wrap;overflow-wrap:anywhere}.cursor mark{background:#fbbf24;color:#172033}label{display:block;margin:8px 0}.question{border-top:1px solid #cbd5e1;margin-top:14px;padding-top:10px}.question input{width:100%;max-width:240px}.bits32{font:1rem monospace;letter-spacing:.08em;overflow-wrap:anywhere}.score{font-size:.85rem}.status{min-height:20px}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.square{padding:12px 4px;text-align:center;border:1px solid #94a3b8;border-radius:6px}.visited{background:#dbeafe;color:#1e40af}.current{outline:3px solid #2563eb}.skipped{opacity:.5}.branch{border:1px solid #94a3b8;padding:10px;border-radius:8px}.chosen{border:2px solid #15803d;background:#dcfce7;color:#14532d}.flow{display:flex;gap:8px;flex-wrap:wrap}.flow>*{flex:1}.flow svg{width:100%;max-height:180px}.token{padding:8px;border:1px solid #94a3b8;border-radius:6px}.used{text-decoration:line-through;opacity:.6}.feedback p{margin:5px 0}button,input,select{min-height:40px}.question select{width:100%}@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
.stack{display:flex;flex-direction:column;gap:6px;margin:12px 0}.frame{padding:12px;border:1px solid #94a3b8;border-radius:8px;background:var(--learning-panel,#fff)}.frame.top{border:2px solid #2563eb;background:#dbeafe;color:#1e40af}.letters{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0}.letters .cell{min-width:0;padding:10px 2px}.letters .selected{background:#dbeafe;border:2px solid #2563eb;color:#1e40af}.diagram{width:100%;height:auto;display:block;margin:12px 0}.controls label{flex:1;min-width:120px}.controls select,.controls input[type=range]{width:100%}.trace .active{border-left:3px solid #2563eb}.question select{display:block;margin:6px 0}.question button{margin-right:8px}.diagram text{font-family:system-ui,sans-serif}.note{font-size:.9rem}.code-row{font-family:monospace;white-space:pre-wrap;overflow-wrap:anywhere} `;
const stackArtwork = `.factorial-stack{display:block;width:100%;height:auto;margin-block:12px;border-radius:8px}
.factorial-frame{opacity:0;transition:opacity 140ms ease}.factorial-frame.is-present{opacity:1}
@media(prefers-reduced-motion:reduce){.factorial-frame{transition:none}}`;
const dark = `@media(prefers-color-scheme:dark){
 .card{--learning-panel:#172033;--learning-text:#e2e8f0;--learning-border:#596780;--learning-muted:#c0cce0;color:var(--learning-text)}
 pre,select,input,button{background:#26334b;color:#f1f5f9}
 }`;
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const titles = [
  'Method call trace',
  'Pass-by-value copy',
  'Factorial stack',
  'Fibonacci call tree',
  'Substring explorer',
  'String comparison',
  'StringBuilder trace',
  'Regex matcher',
];

const numbers = (min, max) => Array.from({ length: max - min + 1 }, (_, i) => String(min + i));
const substrings = [
  ...new Set([
    '',
    ...Array.from('JAVA', (_, i) => numbers(i + 1, 4).map((end) => 'JAVA'.slice(i, Number(end)))).flat(),
  ]),
].sort();
function prompt(i, c) {
  return [
    ['What is returned by add(4,6)?', ['4', '6', '10', '46']],
    ['After change(x), what is x?', numbers(-100, 100)],
    [`What does factorial(${c.n}) return?`, ['0', '1', '2', '3', '6', '24', '120', '720']],
    ['How many times is fib(2) invoked while computing fib(4)?', ['1', '2', '3', '9']],
    [`What is "JAVA".substring(${c.start},${c.end})?`, substrings],
    [
      'For the selected references, what do == and equals return?',
      ['true, true', 'false, true', 'false, false', 'true, false'],
    ],
    ['After appending 1, 2, 3 without spaces, what is the resulting text?', ['6', '123', '1 2 3', '321']],
    [`Does ${c.text || '(empty text)'} match ${c.pattern}?`, ['true', 'false']],
  ][i];
}
const code = (lines) =>
  `<div class="trace">${lines.map(([s, a]) => `<div class="code-row ${a ? 'active' : ''}">${esc(s)}</div>`).join('')}</div>`;
const cells = (...pairs) =>
  `<div class="cells">${pairs.map(([k, v]) => `<div class="cell"><small>${esc(k)}</small><strong>${esc(v === undefined ? '—' : v === '' ? '""' : v)}</strong></div>`).join('')}</div>`;
const select = (key, label, values, value) =>
  `<label>${esc(label)}<select data-field="${key}">${values.map((v) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(v === '' ? '(empty text)' : v)}</option>`).join('')}</select></label>`;
const range = (key, label, min, max, v) =>
  `<label>${esc(label)}: ${v}<input type="range" data-field="${key}" min="${min}" max="${max}" step="1" value="${v}"></label>`;
const btn = (a, label, disabled = false) =>
  `<button type="button" data-action="${a}" ${disabled ? 'disabled' : ''}>${label}</button>`;
function fibTree(s) {
  const xy = {
    root: [200, 25],
    rootL: [100, 90],
    rootR: [300, 90],
    rootLL: [50, 155],
    rootLR: [150, 155],
    rootRL: [250, 155],
    rootRR: [350, 155],
    rootLLL: [23, 220],
    rootLLR: [77, 220],
  };
  return `<svg class="diagram" viewBox="0 0 400 248" role="img" aria-label="Fibonacci tree; call count ${s.calls}">${s.nodes
    .filter((n) => n.parent)
    .map(
      (n) =>
        `<line x1="${xy[n.parent][0]}" y1="${xy[n.parent][1] + 20}" x2="${xy[n.id][0]}" y2="${xy[n.id][1] - 20}" stroke="#64748b"/>`,
    )
    .join('')}${s.nodes
    .map((n) => {
      let [x, y] = xy[n.id];
      return `<rect x="${x - 23}" y="${y - 20}" width="46" height="40" rx="6" fill="${n.id === s.active ? '#bfdbfe' : n.n === 2 ? '#fef3c7' : '#eaf0f8'}" stroke="${n.id === s.active ? '#2563eb' : '#64748b'}" stroke-width="${n.id === s.active ? 2 : 1}"/><text x="${x}" y="${y - 2}" font-size="12" text-anchor="middle" fill="#172033">fib(${n.n})</text><text x="${x}" y="${y + 12}" font-size="10" text-anchor="middle" fill="#172033">${n.result === undefined ? 'call' : '→ ' + n.result}</text>`;
    })
    .join(
      '',
    )}</svg><p class="note">${s.nodes.length ? s.nodes.map((n) => `${n.id}: fib(${n.n})${n.result === undefined ? ' active or waiting' : ' returned ' + n.result}`).join('; ') : 'No calls yet.'}</p>`;
}
function refs(c) {
  let same = c.mode === 'same';
  return `<svg class="diagram" viewBox="0 0 340 160" role="img" aria-label="a and b point to ${same ? 'the same String object' : 'different String objects'}"><defs><marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="#2563eb"/></marker></defs><g stroke="#64748b" fill="#eaf0f8"><rect x="8" y="20" width="64" height="34" rx="6"/><rect x="8" y="106" width="64" height="34" rx="6"/><rect x="205" y="10" width="126" height="56" rx="6"/>${same ? '' : '<rect x="205" y="96" width="126" height="56" rx="6"/>'}</g><g fill="#172033" font-size="13" text-anchor="middle"><text x="40" y="42">a</text><text x="40" y="128">b</text><text x="268" y="35">"Java"</text><text x="268" y="51" font-size="10">Object 1</text>${same ? '' : `<text x="268" y="121">"${c.mode === 'equal' ? 'Java' : 'Python'}"</text><text x="268" y="137" font-size="10">Object 2</text>`}</g><path d="M72 37 H202 M72 123 ${same ? 'H135 V49 H202' : 'H202'}" stroke="#2563eb" stroke-width="2" fill="none" marker-end="url(#arr)"/></svg><p class="note">a → object 1; b → ${same ? 'object 1' : 'object 2'}. Conceptual references, not physical addresses.</p>`;
}

class Lab extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    this.i = Number(this.getAttribute('component')) - 1;
    if (!defaults[this.i]) return;
    this.attachShadow({ mode: 'open' });
    if (this.i === 2) {
      this.artwork = mountFactorialVisual((tag) => document.createElement(tag));
      this.artwork.root.querySelector('pre').remove();
    }
    this.restore(null);
    this.shadowRoot.addEventListener('change', (event) => {
      const field = event.target.dataset.field;
      if (field) this.emit('field:' + field, event.target.value);
      else if (event.target.dataset.answer !== undefined) this.answer = event.target.value;
    });
    this.shadowRoot.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]');
      if (!button || button.disabled) return;
      const action = button.dataset.action;
      if (action === 'check' && this.answer === '') {
        this.feedback = { missing: true };
        this.draw('[data-answer]');
        return;
      }
      this.emit(
        action,
        action === 'check' ? JSON.stringify([this.answer === '(empty)' ? '' : this.answer]) : '',
      );
    });
  }
  emit(action, value) {
    this.dispatchEvent(
      new CustomEvent('learning-experiment-state', {
        detail: { action, value },
        bubbles: true,
        composed: true,
      }),
    );
  }
  restore(snapshot) {
    this.c = snapshot?.state.config || { ...defaults[this.i] };
    this.step = Math.min(snapshot?.state.step || 0, trace(this.i, this.c).length - 1);
    this.passed = Boolean(snapshot?.passed);
    this.feedback = snapshot?.feedback || null;
    this.answer = this.feedback ? this.feedback.submitted || '(empty)' : '';
    this.draw();
  }
  draw(focus) {
    let i = this.i,
      c = this.c,
      t = trace(i, c),
      s = t[this.step],
      body = '',
      config = '';
    if (i === 0) {
      body =
        code(
          ['int total = add(4, 6);', 'System.out.println(total);', 'return a + b;'].map((x, j) => [
            x,
            j === s.line,
          ]),
        ) +
        `<div class="stack"><div class="frame ${s.frame ? 'top' : ''}">${s.frame ? 'add frame: a = 4, b = 6' : 'No active add frame'}</div><div class="frame">main frame: total = ${s.total ?? 'unassigned'}</div></div>` +
        cells(['Arguments', s.args], ['Returned / computed value', s.result], ['total', s.total]);
    }
    if (i === 1) {
      config = range('x', 'Starting x', -100, 100, c.x);
      body =
        code(
          [
            `int x = ${c.x};`,
            'change(x);',
            'System.out.println(x);',
            'n = 99;',
            'System.out.println(n);',
          ].map((x, j) => [x, j === s.line]),
        ) + cells(['main: x', s.x], ['change: n', s.n === undefined ? 'Not active' : s.n]);
    }
    if (i === 2) {
      config = range('n', 'Factorial input', 0, 6, c.n);
      body =
        code([
          ['if (n == 0) return 1;', s.line === 0],
          ['return n * factorial(n - 1);', s.line === 1],
        ]) +
        `<small>ACTIVE STACK — TOP FIRST</small><div class="stack">${
          s.stack.length
            ? [...s.stack]
                .reverse()
                .map(
                  (n, j) =>
                    `<div class="frame ${j === 0 ? 'top' : ''}"><strong>factorial(${n})</strong> · ${n === 0 ? 'base case' : `waiting for ${n} × factorial(${n - 1})`}</div>`,
                )
                .join('')
            : '<div class="frame">No active factorial frames</div>'
        }</div>` +
        cells(['Most recent return', s.returned]);
    }
    if (i === 3) {
      body =
        code([
          ['if (n <= 1) return n;', false],
          ['return fib(n - 1) + fib(n - 2);', false],
        ]) +
        fibTree(s) +
        cells(['Calls made', s.calls], ['fib(2) calls', s.twos]);
    }
    if (i === 4) {
      config =
        range('start', 'Start (inclusive)', 0, 4, c.start) + range('end', 'End (exclusive)', 0, 4, c.end);
      body =
        code([[`"JAVA".substring(${c.start}, ${c.end})`, s.revealed]]) +
        `<div class="letters">${'JAVA'
          .split('')
          .map(
            (v, j) =>
              `<div class="cell ${j >= c.start && j < c.end ? 'selected' : ''}"><small>Index ${j}</small><strong>${v}</strong><small>${j >= c.start && j < c.end ? 'Included' : 'Excluded'}</small></div>`,
          )
          .join('')}</div>` +
        cells(['Returned text', s.result], ['Length', s.revealed ? s.result.length : undefined]);
    }
    if (i === 5) {
      config = select('mode', 'Reference configuration', ['same', 'equal', 'other'], c.mode);
      body =
        code([
          ['String a = "Java";', false],
          [
            `String b = ${c.mode === 'same' ? 'a' : `new String("${c.mode === 'equal' ? 'Java' : 'Python'}")`};`,
            false,
          ],
          ['a == b', s.revealed],
          ['a.equals(b)', s.revealed],
        ]) +
        refs(c) +
        cells(['a == b', s.identity], ['a.equals(b)', s.equal]);
    }
    if (i === 6) {
      body =
        code(
          [
            'StringBuilder b = new StringBuilder();',
            'b.append(1);',
            'b.append(2);',
            'b.append(3);',
            'String snapshot = b.toString();',
            'b.append(4);',
            'Print snapshot and builder',
          ].map((x, j) => [x, j === s.line]),
        ) + cells(['Mutable builder', s.builder], ['Immutable snapshot', s.snapshot]);
    }
    if (i === 7) {
      config =
        select('pattern', 'Pattern', ['[0-9]{3}', '[A-Z]{2}-[0-9]{3}'], c.pattern) +
        select('text', 'Sample text', ['123', '12a', 'AB-123', 'ab-123', 'AB-1234', ''], c.text);
      body =
        code([[`"${c.text}".matches("${c.pattern}")`, s.revealed]]) +
        `<div class="cells">${(c.pattern === '[0-9]{3}' ? ['3 digits'] : ['2 uppercase letters', 'Hyphen', '3 digits']).map((x) => `<div class="cell">${x}</div>`).join('')}</div>` +
        cells(['Whole-text match', s.result]);
    }
    let q = prompt(i, c),
      f = this.feedback;
    this.shadowRoot.innerHTML = `<style>${css}${dark}${stackArtwork}</style><section class="card"><small>WEEK 04 · INTERACTIVE LAB ${i + 1} · SIMULATION</small><h2>${titles[i]}</h2><div class="controls">${config}</div><div class="question"><strong>Predict before observing</strong><label>${esc(q[0])}<select data-answer="0" ${f && !f.missing ? 'disabled' : ''}><option value="">Choose an answer</option>${q[1].map((x) => `<option value="${esc(x || '(empty)')}" ${this.answer === (x || '(empty)') ? 'selected' : ''}>${esc(x || '(empty)')}</option>`).join('')}</select></label>${btn('check', 'Submit prediction', f && !f.missing)}${btn('retry', 'Try again', !f)}<div role="status">${f ? (f.missing ? '<p>Choose an answer first.</p>' : `<div class="feedback ${f.ok ? '' : 'bad'}"><strong>${f.ok ? 'Correct — 1/1' : 'Incorrect — 0/1'}</strong><p>Your answer: ${esc(f.submitted || '(empty String)')}<br>Correct answer: ${esc(f.expected || '(empty String)')}</p><p>${esc(f.why)}</p></div>`) : ''}</div></div>${body}<div class="console" role="status" aria-live="polite"><small style="color:#a7f3d0">SIMULATED CONSOLE</small>${esc(s.out.join('\n') || 'No output yet')}</div><p class="active" aria-live="polite">${esc(s.note)}</p><div class="controls">${btn('prev', 'Previous', this.step === 0)}${btn('next', i === 7 ? 'Check match' : i === 4 || i === 5 ? 'Reveal result' : 'Next step', !this.passed || this.step === t.length - 1)}${btn('reset', 'Reset experiment')}<small>Step ${this.step}/${t.length - 1}</small></div><p>${this.passed ? 'Prediction mastered' : 'Submit a correct prediction to unlock the trace.'}</p></section>`;
    let target = focus && this.shadowRoot.querySelector(focus);
    if (target?.disabled)
      target = this.shadowRoot.querySelector(
        focus.includes('check')
          ? this.passed
            ? '[data-action="next"]'
            : '[data-action="retry"]'
          : '[data-action="reset"]',
      );
    target?.focus({ preventScroll: true });
    if (this.artwork) {
      this.shadowRoot.querySelector('.stack').after(this.artwork.root);
      this.artwork.render({
        n: c.n,
        frames: s.stack,
        returnValue: s.returned === undefined ? '' : String(s.returned),
        finalResult: s.out[0],
      });
    }
  }
}
if (!customElements.get('java-week04-lab')) customElements.define('java-week04-lab', Lab);
