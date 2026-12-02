import { Experiment, binary, bool, bit, division, overflow } from './java-week02-model.mjs';

// Authored Java simulations. No eval or execution of learner code.
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const btn = (action, label, disabled = false) =>
  `<button data-action="${action}" ${disabled ? 'disabled' : ''}>${esc(label)}</button>`;
const select = (key, values, current) =>
  `<select aria-label="${key}" data-field="${key}">${values.map((x) => `<option ${String(x) === String(current) ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
const row = (label, v) => `<div class="cell"><small>${esc(label)}</small><strong>${esc(v)}</strong></div>`;
const code = (x) => `<pre>${esc(x)}</pre>`;
const titles = [
  'Assignment trace',
  'Binary explorer',
  'Integer overflow',
  'Expression grouping',
  'Boolean explorer',
  'Bitwise explorer',
  'Division conversion',
  'Scanner cursor',
];
const css = `:host{display:block;margin:20px 0;color:var(--learning-text,#172033);font:inherit}*{box-sizing:border-box}.card{background:var(--learning-panel,#fff);border:1px solid var(--learning-border,#cbd5e1);border-radius:14px;padding:clamp(12px,3vw,24px)}h2{margin:4px 0 12px;font-size:1.3rem}small{display:block;color:var(--learning-muted,#475569);font-size:.78rem}p{line-height:1.5}.controls,.cells,.bits{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0}.cell{flex:1;min-width:95px;padding:14px;border:1px solid #aab8cb;border-radius:8px;text-align:center}.cell strong{display:block;font-size:1.35rem;margin-top:6px;overflow-wrap:anywhere}button,select,input{font:inherit;padding:9px;border:1px solid #94a3b8;border-radius:7px;background:#fff;color:#172033;max-width:100%}button{cursor:pointer}button[data-action=next],button[data-action=check],button.on{background:#225ac7;color:white}button:disabled{opacity:.45;cursor:default}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #d97706;outline-offset:2px}pre{background:#eaf0f8;color:#172033;padding:14px;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere;font: .94rem/1.6 monospace}.console{background:#111827;color:#a7f3d0;padding:12px;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere}.bit{flex:1;min-width:30px;text-align:center}.bit button{width:100%;padding:8px 2px}.bit small{font-size:.7rem}.feedback{padding:12px;border-left:4px solid #15803d;background:#ecfdf5;color:#14532d;margin:12px 0}.bad{border-color:#b91c1c;background:#fef2f2;color:#7f1d1d}.warn{color:#9a3412}.active{background:#dbeafe;color:#1e40af;padding:8px;border-radius:5px}.trace{display:grid;gap:5px}.trace div{padding:6px}.muted{opacity:.65}.cursor{font-family:monospace;background:#eaf0f8;color:#172033;padding:12px;white-space:pre-wrap;overflow-wrap:anywhere}.cursor mark{background:#fbbf24;color:#172033}label{display:block;margin:8px 0}.question{border-top:1px solid #cbd5e1;margin-top:14px;padding-top:10px}.question input{width:100%;max-width:240px}.bits32{font:1rem monospace;letter-spacing:.08em;overflow-wrap:anywhere}.score{font-size:.85rem}.status{min-height:20px}
@media(prefers-color-scheme:dark){
 .card{--learning-panel:#172033;--learning-text:#e2e8f0;--learning-border:#596780;--learning-muted:#c0cce0;color:var(--learning-text)}
 pre,.cursor,button,select,input{background:#26334b;color:#f1f5f9}
 .warn{color:#ffcb9e}.muted{opacity:1}
}`;

class Week02 extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    this.i = Number(this.getAttribute('component')) - 1;
    if (this.i < 0 || this.i > 7) return;
    this.attachShadow({ mode: 'open' });
    this.restore(this.snapshot);
    this.shadowRoot.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]');
      if (!button || button.disabled) return;
      const action = button.dataset.action;
      const input = action === 'increment' ? '[data-increment]' : '[data-answer]';
      this.apply(
        action,
        ['increment', 'check'].includes(action) ? this.shadowRoot.querySelector(input).value : '',
      );
    });
    this.shadowRoot.addEventListener('change', (event) => {
      const field = event.target.dataset.field;
      if (field) this.apply('field:' + field, event.target.value);
    });
  }
  get s() {
    return this.model.s;
  }
  get passed() {
    return this.model.passed;
  }
  get feedback() {
    return this.model.feedback;
  }
  question() {
    return this.model.question();
  }
  complete() {
    return this.model.complete();
  }
  restore(snapshot) {
    this.model = new Experiment(this.i, undefined, snapshot);
    this.draw();
  }
  apply(action, value) {
    if (!this.model.apply(action, value)) return;
    this.draw();
    const selector = action.startsWith('field:')
      ? '[data-field="' + action.slice(6) + '"]'
      : '[data-action="' + action + '"]:not(:disabled)';
    (this.shadowRoot.querySelector(selector) || this.shadowRoot.querySelector('[data-action=reset]'))?.focus({
      preventScroll: true,
    });
    this.dispatchEvent(
      new CustomEvent('learning-experiment-state', {
        detail: { action, value },
        bubbles: true,
        composed: true,
      }),
    );
  }
  draw() {
    const s = this.s,
      i = this.i,
      q = this.question();
    let body = '',
      controls = '',
      prediction = '';
    const cells = (items) => `<div class="cells">${items.map((a) => row(...a)).join('')}</div>`;
    const nav = (max, gate = true) =>
      `<div class="controls">${btn('prev', 'Previous', s.step === 0)}${btn('next', 'Next step', s.step === max || !gate)}<small>Step ${s.step} / ${max}</small></div>`;
    if (i === 0) {
      const lines = [
        'int quantity = 3;',
        'int price = 20;',
        'int total = quantity * price;',
        'quantity = 5;',
        'System.out.println(total);',
      ];
      body = `<div class="trace">${lines.map((l, j) => `<div class="${s.step === j + 1 ? 'active' : ''}"><code>${esc(l)}</code></div>`).join('')}</div>${cells(
        [
          ['quantity', s.step === 0 ? '—' : s.step < 4 ? 3 : 5],
          ['price', s.step < 2 ? '—' : 20],
          ['total', s.step < 3 ? '—' : s.recalc ? 100 : 60],
        ],
      )}<div class="console" role="status">${s.step === 5 ? '60' : 'No output yet'}</div>`;
      controls =
        nav(5, s.step !== 4 || !!this.passed.total) +
        btn('recalc', 'Recalculate total', s.step !== 5 || s.recalc);
    }
    if (i === 1) {
      let w = [s.mode === 'signed' ? -128 : 128, 64, 32, 16, 8, 4, 2, 1];
      let b = binary(s.bits, 8).split('').map(Number);
      body = `<label>Interpretation ${select('mode', ['unsigned', 'signed'], s.mode)}</label><div class="bits">${b.map((v, j) => `<div class="bit"><small>${w[j]}</small><button data-action="bit${7 - j}" aria-label="Toggle bit ${7 - j}" aria-pressed="${!!v}" class="${v ? 'on' : ''}">${v}</button><small>${v * w[j]}</small></div>`).join('')}</div>${cells([['Decimal', b.reduce((a, v, j) => a + v * w[j], 0)]])}<p>${b.map((v, j) => `${v} × ${w[j]}`).join(' + ')}</p><p>Unsigned is a teaching comparison, not a Java byte type.</p>`;
      controls = btn('all', 'Set all bits to 1', !this.passed[s.mode]);
    }
    if (i === 2) {
      let a = overflow[s.type];
      body = `<label>Type ${select('type', ['byte', 'int'], s.type)}</label>${code(s.type + ' value = ' + a[0] + ';\nvalue++;')}${cells(
        [
          ['Minimum', a[2]],
          ['Current', a[s.step]],
          ['Maximum', a[1]],
        ],
      )}${s.step >= 2 ? '<p class="warn">Overflow: the value wrapped to the minimum.</p>' : ''}`;
      controls = nav(3, s.step !== 1 || !!this.passed[s.type]);
    }
    if (i === 3) {
      let par = s.expr.startsWith('('),
        trace = par ? [s.expr, '5 * 4', '20'] : [s.expr, '2 + 12', '14'];
      body = `<label>Expression ${select('expr', ['2+3*4', '(2+3)*4'], s.expr)}</label><div class="trace">${trace
        .slice(0, s.step + 1)
        .map((v, j) => `<div class="${j === s.step ? 'active' : ''}">${esc(v)}</div>`)
        .join(
          '',
        )}</div><p>${s.step === 0 ? 'Which operation is grouped first?' : s.step === 1 ? (par ? 'Evaluate the parentheses.' : 'Multiply first.') : 'Calculation complete.'}</p>`;
      controls = nav(2, s.step !== 1 || !!this.passed[s.expr]);
    }
    if (i === 4) {
      let b = bool(s.A, s.B, s.op);
      body = `<div class="controls"><label>A ${select('A', ['false', 'true'], s.A)}</label><label>Operator ${select('op', ['&&', '||', '^', '&', '|', '!'], s.op)}</label><label>B ${select('B', ['false', 'true'], s.B)}</label></div>${code(s.op === '!' ? '!' + s.A : `${s.A} ${s.op} ${s.B}`)}${
        this.feedback && this.feedback.answer === String(b.value)
          ? cells([
              ['A evaluated', 'yes'],
              ['B evaluated', b.right ? 'yes' : 'no'],
              ['Result', b.value],
            ])
          : '<p>Predict before revealing evaluation.</p>'
      }<div class="question"><p>Given int x = 5; predict the three printed values: x++, x, ++x.</p><label>Comma-separated output <input data-increment placeholder="e.g. 1, 2, 3"></label>${btn('increment', 'Check increment trace')}</div>`;
    }
    if (i === 5) {
      let r = bit(s),
        width = s.mode === '4-bit' ? 4 : 32;
      body = `<label>Mode ${select('mode', ['4-bit', '32-bit'], s.mode)}</label>${
        s.mode === '4-bit'
          ? `<div class="controls"><label>A ${select(
              'A',
              Array.from({ length: 16 }, (_, i) => i),
              s.A,
            )}</label><label>Operation ${select('op', ['&', '|', '^'], s.op)}</label><label>B ${select(
              'B',
              Array.from({ length: 16 }, (_, i) => i),
              s.B,
            )}</label></div>`
          : `<div class="controls"><label>Value ${select('value', [5, -8], s.value)}</label><label>Operation ${select('shift', ['~', '<<', '>>', '>>>'], s.shift)}</label><label>Distance ${select(
              'distance',
              Array.from({ length: 32 }, (_, i) => i),
              s.distance,
            )}</label></div>`
      }<div class="console bits32">${binary(s.mode === '4-bit' ? s.A : s.value, width)}\n${s.mode === '4-bit' ? esc(s.op) + ' ' + binary(s.B, width) : esc(s.shift) + ' ' + (s.shift === '~' ? '' : s.distance)}\n${'─'.repeat(width)}\n${binary(r, width)}</div>${cells([['Decimal result', r]])}<p>${s.mode === '4-bit' ? '& keeps shared ones; | keeps any one; ^ keeps differing bits.' : '32-bit Java int: >> preserves sign; >>> fills with zero; ~ flips every bit.'}</p>`;
      controls = btn('challenge', 'Switch prediction: AND / XOR');
    }
    if (i === 6) {
      body = `<label>Expression ${select('expr', Object.keys(division), s.expr)}</label><div class="trace">${division[
        s.expr
      ]
        .slice(0, s.step + 1)
        .map(
          (v, j) =>
            `<div class="${j === s.step ? 'active' : ''}">${esc(['Operand types', 'Division result', 'Final result'][j])}: ${esc(v)}</div>`,
        )
        .join('')}</div>`;
      controls = nav(2, s.step !== 0 || !!this.passed[s.expr]);
    }
    if (i === 7) {
      let offsets = s.consume ? [0, 2, 3, 10] : [0, 2, 3],
        offset = offsets[s.step],
        input = '18\nLerato\n';
      let ret = s.step === 0 ? '—' : s.step === 1 ? '18' : s.step === 2 ? '""' : '"Lerato"';
      body = `<p>Extra nextLine(): <strong>${s.consume ? 'enabled' : 'disabled'}</strong></p>${btn('consume', 'Toggle extra nextLine()')}<div class="cursor">${esc(input.slice(0, offset).replace(/\n/g, '↵'))}<mark>│</mark>${esc(input.slice(offset).replace(/\n/g, '↵'))}</div>${cells(
        [
          ['Cursor offset', offset],
          ['Returned value', ret],
          ['Name', s.step === (s.consume ? 3 : 2) ? ret : '—'],
        ],
      )}<p>Remaining input: <code>${esc(JSON.stringify(input.slice(offset)))}</code></p>`;
      controls = nav(s.consume ? 3 : 2);
    }
    const options =
      i === 7
        ? `<select data-answer maxlength="200" aria-label="Prediction"><option value="">Choose an answer</option><option value="newline">The current line remainder is empty</option><option value="lost">Scanner deletes the next name</option></select>`
        : `<input data-answer maxlength="200" aria-label="Prediction answer" autocomplete="off">`;
    prediction = `<div class="question"><label>${esc(q[1])}<br>${options}</label>${btn('check', 'Check prediction')}</div>`;
    this.shadowRoot.innerHTML = `<style>${css}</style><section class="card" aria-label="${titles[i]}"><small>WEEK 02 · INTERACTIVE LAB ${i + 1} · SIMULATION</small><h2>${titles[i]}</h2>${body}${controls}${prediction}<div role="status" aria-live="polite" class="status">${this.feedback ? `<div class="feedback ${this.feedback.ok ? '' : 'bad'}"><strong>${this.feedback.ok ? 'Correct' : 'Incorrect'}</strong><p>Your answer: ${esc(this.feedback.submitted)}</p><p>Correct answer: ${esc(this.feedback.answer)}</p><p>${esc(this.feedback.why)}</p></div>` : ''}<p class="score">${this.complete() ? 'Experiment checks complete' : 'Experiment in progress'}</p></div>${btn('reset', 'Reset experiment')}</section>`;
  }
}
if (!customElements.get('java-week02-lab')) customElements.define('java-week02-lab', Week02);
