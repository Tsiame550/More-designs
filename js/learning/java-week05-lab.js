import { defaults, trace, listResult, fmt } from './java-week05-model.mjs';

const css = `:host{display:block;margin:20px 0;color:var(--learning-text,#172033);font:inherit}*{box-sizing:border-box}.card{background:var(--learning-panel,#fff);border:1px solid var(--learning-border,#cbd5e1);border-radius:14px;padding:clamp(12px,3vw,24px)}h2{margin:4px 0 12px;font-size:1.3rem}small{display:block;color:var(--learning-muted,#475569);font-size:.78rem}p{line-height:1.5}.controls,.cells,.bits{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0}.cell{flex:1;min-width:95px;padding:14px;border:1px solid #aab8cb;border-radius:8px;text-align:center}.cell strong{display:block;font-size:1.35rem;margin-top:6px;overflow-wrap:anywhere}button,select,input{font:inherit;padding:9px;border:1px solid #94a3b8;border-radius:7px;background:#fff;color:#172033;max-width:100%}button{cursor:pointer}button[data-action=next],button[data-action=check],button.on{background:#225ac7;color:white}button:disabled{opacity:.45;cursor:default}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #d97706;outline-offset:2px}pre{background:#eaf0f8;color:#172033;padding:14px;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere;font: .94rem/1.6 monospace}.console{background:#111827;color:#a7f3d0;padding:12px;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere}.bit{flex:1;min-width:30px;text-align:center}.bit button{width:100%;padding:8px 2px}.bit small{font-size:.7rem}.feedback{padding:12px;border-left:4px solid #15803d;background:#ecfdf5;color:#14532d;margin:12px 0}.bad{border-color:#b91c1c;background:#fef2f2;color:#7f1d1d}.warn{color:#9a3412}.active{background:#dbeafe;color:#1e40af;padding:8px;border-radius:5px}.trace{display:grid;gap:5px}.trace div{padding:6px}.muted{opacity:.65}.cursor{font-family:monospace;background:#eaf0f8;color:#172033;padding:12px;white-space:pre-wrap;overflow-wrap:anywhere}.cursor mark{background:#fbbf24;color:#172033}label{display:block;margin:8px 0}.question{border-top:1px solid #cbd5e1;margin-top:14px;padding-top:10px}.question input{width:100%;max-width:240px}.bits32{font:1rem monospace;letter-spacing:.08em;overflow-wrap:anywhere}.score{font-size:.85rem}.status{min-height:20px}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.square{padding:12px 4px;text-align:center;border:1px solid #94a3b8;border-radius:6px}.visited{background:#dbeafe;color:#1e40af}.current{outline:3px solid #2563eb}.skipped{opacity:.5}.branch{border:1px solid #94a3b8;padding:10px;border-radius:8px}.chosen{border:2px solid #15803d;background:#dcfce7;color:#14532d}.flow{display:flex;gap:8px;flex-wrap:wrap}.flow>*{flex:1}.flow svg{width:100%;max-height:180px}.token{padding:8px;border:1px solid #94a3b8;border-radius:6px}.used{text-decoration:line-through;opacity:.6}.feedback p{margin:5px 0}button,input,select{min-height:40px}.question select{width:100%}@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
.stack{display:flex;flex-direction:column;gap:6px;margin:12px 0}.frame{padding:12px;border:1px solid #94a3b8;border-radius:8px;background:var(--learning-panel,#fff)}.frame.top{border:2px solid #2563eb;background:#dbeafe;color:#1e40af}.letters{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0}.letters .cell{min-width:0;padding:10px 2px}.letters .selected{background:#dbeafe;border:2px solid #2563eb;color:#1e40af}.diagram{width:100%;height:auto;display:block;margin:12px 0}.controls label{flex:1;min-width:120px}.controls select,.controls input[type=range]{width:100%}.trace .active{border-left:3px solid #2563eb}.question select{display:block;margin:6px 0}.question button{margin-right:8px}.diagram text{font-family:system-ui,sans-serif}.note{font-size:.9rem}.code-row{font-family:monospace;white-space:pre-wrap;overflow-wrap:anywhere} `;
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const titles = [
  'Array index explorer',
  'Initialization and traversal',
  'Reference copying',
  'Linear search',
  'Binary search',
  'Sorting animator',
  'Matrix explorer',
  'List editor',
];
const btn = (a, l, d = false) =>
  `<button type="button" data-action="${a}" ${d ? 'disabled' : ''}>${l}</button>`;
const select = (k, label, vals, v) =>
  `<label>${esc(label)}<select data-field="${k}">${vals.map((x) => `<option value="${esc(x)}" ${String(x) === String(v) ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
const cells = (a, s = {}, pick = false) =>
  `<div class="cells" role="group" aria-label="Indexed elements">${a.map((v, j) => `<div class="cell ${s.selected === j || s.highlight?.includes(j) ? 'selected' : ''} ${s.low !== undefined && (j < s.low || j > s.high) ? 'muted' : ''}"><small>Index ${j}${s.visited?.includes(j) ? ' · examined' : ''}</small>${pick ? `<button type="button" data-action="index-${j}" aria-pressed="${s.selected === j}">${esc(v)}</button>` : `<strong>${esc(v)}</strong>`}</div>`).join('') || '<p>Empty list or row</p>'}</div>`;
const code = (lines, s) =>
  `<div class="trace">${lines.map((x, j) => `<div class="code-row ${s.line === j ? 'active' : ''}">${esc(x)}</div>`).join('')}</div>`;
function refs(s) {
  let text = `a → Array 1${s.refs.includes('b') ? '; b → Array 1' : ''}${s.copy ? '; c → Array 2' : ''}`;
  return `<svg class="diagram" viewBox="0 0 340 175" role="img" aria-label="${text}"><defs><marker id="head" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="#2563eb"/></marker></defs>${s.refs.map((r, j) => `<rect x="8" y="${12 + j * 55}" width="58" height="34" rx="5" fill="#eaf0f8" stroke="#64748b"/><text x="37" y="${34 + j * 55}" text-anchor="middle" fill="#172033">${r}</text><path d="M66 ${29 + j * 55} H125 V${r === 'c' ? 132 : 40 + j * 8} H188" stroke="#2563eb" fill="none" marker-end="url(#head)"/>`).join('')}<rect x="190" y="8" width="140" height="67" rx="7" fill="#dbeafe" stroke="#2563eb"/><text x="260" y="30" text-anchor="middle" fill="#172033">Array 1</text><text x="260" y="55" text-anchor="middle" fill="#172033">${fmt(s.a)}</text>${s.copy ? `<rect x="190" y="99" width="140" height="67" rx="7" fill="#ccfbf1" stroke="#0d9488"/><text x="260" y="121" text-anchor="middle" fill="#172033">Array 2</text><text x="260" y="146" text-anchor="middle" fill="#172033">${fmt(s.copy)}</text>` : ''}</svg><p>${text}. Conceptual references, not physical addresses.</p>`;
}
function view(i, c, s) {
  let v = '';
  if (i === 0)
    v = `<pre>int[] scores = {85, 72, 96, 64, 90};\nscores[${c.index}]</pre>${select('index', 'Select index', [0, 1, 2, 3, 4, 5], c.index)}${cells(s.a, s, true)}<p>Length: 5 · Last valid index: 4${c.index === 5 ? ' · Outside array' : ''}</p>`;
  if (i === 1)
    v =
      code(
        [
          'int[] a = new int[4];',
          'a[1] = 7;',
          'for (int i = 0; i < a.length; i++) System.out.println(a[i]);',
        ],
        s,
      ) + cells(s.a, s);
  if (i === 2)
    v =
      code(
        [
          'int[] a = {3, 5};',
          'int[] b = a;',
          'b[0] = 9;',
          'int[] c = java.util.Arrays.copyOf(a, a.length);',
          'c[0] = 2;',
          'System.out.println(a[0]); System.out.println(c[0]);',
        ],
        s,
      ) + refs(s);
  if (i === 3 || i === 4)
    v = `<pre>${i === 3 ? 'for (int i = 0; i < a.length; i++) {\n    if (a[i] == target) return i;\n}\nreturn -1;' : 'while (low <= high) {\n    int mid = low + (high - low) / 2;\n    if (a[mid] == target) return mid;\n    if (a[mid] < target) low = mid + 1;\n    else high = mid - 1;\n}\nreturn -1;'}</pre>${select('target', 'Search target', i === 3 ? [3, 7, 8, 99] : [2, 12, 14, 5], c.target)}${cells(s.a, s)}${i === 4 ? `<p>Low: ${s.low} · Mid: ${s.selected ?? '—'} · High: ${s.high} (inclusive)</p>` : `<p>Examined indices: ${s.visited.join(', ') || 'none'}</p>`}`;
  if (i === 5)
    v = `${select('algo', 'Sorting algorithm', ['bubble', 'selection', 'insertion'], c.algo)}<svg class="diagram" viewBox="0 0 340 185" role="img" aria-label="Array ${fmt(s.a)}; highlighted indices ${s.highlight.join(', ')}"><path d="M18 155 H322" stroke="#94a3b8"/>${s.a.map((n, j) => `<rect x="${35 + j * 105}" y="${155 - n * 25}" width="65" height="${n * 25}" rx="5" fill="${s.highlight.includes(j) ? '#d97706' : '#2563eb'}"/><text x="${67 + j * 105}" y="${145 - n * 25}" font-size="16" text-anchor="middle" fill="currentColor">${n}</text><text x="${67 + j * 105}" y="173" font-size="12" text-anchor="middle" fill="currentColor">Index ${j}</text>`).join('')}</svg><p>Array: ${fmt(s.a)} · Active indices: ${s.highlight.join(', ') || 'none'}${s.key !== undefined ? ' · Saved key: ' + s.key : ''}${s.min !== undefined ? ' · Minimum index: ' + s.min : ''}</p>${s.pass ? '<p class="active">Pass complete</p>' : ''}`;
  if (i === 6) {
    let g = s.grid;
    v = `<pre>int[][] grid = {${g.map((r) => '{' + r.join(', ') + '}').join(', ')}};\ngrid[${c.row}][${c.col ?? 0}]</pre><div class="controls">${select('mode', 'Shape', ['rectangular', 'jagged'], c.mode)}${select(
      'row',
      'Row',
      g.map((_, j) => j),
      c.row,
    )}${
      g[c.row].length
        ? select(
            'col',
            'Column',
            g[c.row].map((_, j) => j),
            c.col,
          )
        : '<label>Column unavailable: empty row</label>'
    }</div>${g.map((r, j) => `<div class="${j === c.row ? 'active' : ''}"><small>Row ${j} · length ${r.length}</small>${cells(r, { selected: j === c.row ? c.col : -1 })}</div>`).join('')}<p>Outer length: ${g.length} · Selected row length: ${g[c.row].length}</p>`;
  }
  if (i === 7)
    v = `<p>Operation input: ${fmt(c.list)} (size ${c.list.length})</p><div class="controls">${select('op', 'Operation', ['add', 'insert', 'set', 'remove'], c.op)}${
      c.op !== 'add'
        ? select(
            'index',
            'Index',
            Array.from({ length: c.list.length + 2 }, (_, j) => j - 1),
            c.index,
          )
        : ''
    }${c.op !== 'remove' ? select('value', 'Value', ['A', 'B', 'C', 'X', 'Y', 'Z'], c.value) : ''}</div><pre>list.${c.op === 'insert' ? `add(${c.index}, "${c.value}")` : c.op === 'add' ? `add("${c.value}")` : c.op === 'set' ? `set(${c.index}, "${c.value}")` : `remove(${c.index})`};</pre>${cells(s.a, s)}<p>${s.transition ? 'Illustrated shift in progress; not an observable intermediate Java list.' : 'Displayed size: ' + s.a.length} · No fictional capacity is shown.</p>`;
  return v;
}
const extraCSS = `.cell{min-width:40px;padding:8px 3px}.cell.selected{outline:3px solid #2563eb;background:#dbeafe;color:#1e40af}.cell button{min-width:0;width:100%;border:0;background:transparent;color:inherit;font-weight:700}.cell small{font-size:.7rem}.cell strong{font-size:1.2rem}.diagram{max-height:230px}.controls select{min-width:0}.controls label{min-width:100px}.question select{max-width:100%}`;

const dark = `@media(prefers-color-scheme:dark){
 .card{--learning-panel:#172033;--learning-text:#e2e8f0;--learning-border:#596780;--learning-muted:#c0cce0;color:var(--learning-text)}
 pre,select,input,button{background:#26334b;color:#f1f5f9}
}`;
function prompt(i, c) {
  return [
    [`What is scores[${c.index}]?`, ['85', '96', '90', '72', '64', 'ArrayIndexOutOfBoundsException']],
    ['What four values will be printed in order?', ['0,0,0,0', '7,0,0,0', '0,7,0,0', '0,0,7,0']],
    ['What are the final values of a[0] and c[0], respectively?', ['3; 2', '9; 9', '9; 2', '2; 2']],
    [`What index does linearSearch return for ${c.target}?`, ['-1', '0', '1', '2', '3']],
    [`What index does our binarySearch return for ${c.target}?`, ['-1', '0', '2', '3', '5', '6']],
    [`After the first full ${c.algo} pass, what is the array?`, ['[5,2,4]', '[2,4,5]', '[2,5,4]', '[4,2,5]']],
    [
      `What happens when reading grid[${c.row}][${c.col ?? 0}]?`,
      ['1', '2', '3', '4', '5', '6', '8', '10', '12', 'ArrayIndexOutOfBoundsException'],
    ],
    ['What is the list after this operation?', null],
  ][i];
}
class Lab extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    this.i = Number(this.getAttribute('component')) - 1;
    if (!defaults[this.i]) return;
    this.attachShadow({ mode: 'open' });
    this.restore(null);
    this.shadowRoot.addEventListener('change', (event) => {
      const field = event.target.dataset.field;
      if (field) this.emit('field:' + field, event.target.value);
    });
    this.shadowRoot.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]');
      if (!button || button.disabled) return;
      const action = button.dataset.action;
      const answer = this.shadowRoot.querySelector('[data-answer]').value;
      if (action === 'check' && !answer.trim()) {
        this.feedback = { missing: true };
        this.draw('[data-answer]');
        return;
      }
      this.emit(action, action === 'check' ? answer : '');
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
    this.c = snapshot?.state.config || structuredClone(defaults[this.i]);
    this.step = Math.min(snapshot?.state.step || 0, trace(this.i, this.c).length - 1);
    this.passed = Boolean(snapshot?.passed);
    this.feedback = snapshot?.feedback || null;
    this.answer = this.feedback?.submitted || '';
    this.draw();
  }
  draw(focus) {
    let t = trace(this.i, this.c),
      s = t[this.step],
      q = prompt(this.i, this.c),
      f = this.feedback;
    this.shadowRoot.innerHTML = `<style>${css}${extraCSS}${dark}</style><section class="card" aria-label="${titles[this.i]}"><small>WEEK 05 · INTERACTIVE LAB 0${this.i + 1} · SIMULATION</small><h2>${titles[this.i]}</h2>${view(this.i, this.c, s)}<div class="question"><strong>${esc(q[0])}</strong><label>Prediction ${q[1] ? `<select data-answer="0" ${f && !f.missing ? 'disabled' : ''}><option value="">Choose an answer</option>${q[1].map((x) => `<option value="${esc(x)}" ${this.answer === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>` : `<input data-answer="0" maxlength="100" placeholder="e.g. [A,B] or IndexOutOfBoundsException" value="${esc(this.answer)}" ${f && !f.missing ? 'disabled' : ''}>`}</label>${btn('check', 'Submit prediction', !!f && !f.missing)}${btn('retry', 'Try again', !f || f.missing)}<div role="status" aria-live="polite">${f ? (f.missing ? '<p>Choose an answer first.</p>' : `<div class="feedback ${f.ok ? '' : 'bad'}"><strong>${f.ok ? 'Correct — 1/1' : 'Incorrect — 0/1'}</strong><p>Your answer: ${esc(f.submitted)}</p><p>Correct answer: ${esc(f.expected)}</p><p>${esc(f.why)}</p></div>`) : ''}</div></div><p role="status" class="status">${esc(s.note)}</p><div class="console" role="status" aria-live="polite"><small style="color:#cbd5e1">SIMULATED CONSOLE</small>${esc(s.out.join('\n') || 'No output yet')}</div><div class="controls">${btn('prev', 'Previous', this.step === 0)}${btn('next', 'Next step', !this.passed || this.step === t.length - 1)}${btn('reset', 'Reset')}${this.i === 7 ? btn('again', 'Use result for next operation', !this.passed || this.step !== t.length - 1 || listResult(this.c) === null || listResult(this.c).length > 12) : ''}</div><small>Step ${this.step}/${t.length - 1}</small></section>`;
    if (focus) {
      let e = this.shadowRoot.querySelector(focus);
      if (e && !e.disabled) e.focus();
      else
        this.shadowRoot
          .querySelector(
            '[data-action="retry"]:not(:disabled),[data-action="next"]:not(:disabled),[data-action="reset"]',
          )
          .focus();
    }
  }
}
if (!customElements.get('java-week05-lab')) customElements.define('java-week05-lab', Lab);
