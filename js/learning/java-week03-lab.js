import { defaults, trace } from './java-week03-model.mjs';

const css = `:host{display:block;margin:20px 0;color:var(--learning-text,#172033);font:inherit}*{box-sizing:border-box}.card{background:var(--learning-panel,#fff);border:1px solid var(--learning-border,#cbd5e1);border-radius:14px;padding:clamp(12px,3vw,24px)}h2{margin:4px 0 12px;font-size:1.3rem}small{display:block;color:var(--learning-muted,#475569);font-size:.78rem}p{line-height:1.5}.controls,.cells,.bits{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0}.cell{flex:1;min-width:95px;padding:14px;border:1px solid #aab8cb;border-radius:8px;text-align:center}.cell strong{display:block;font-size:1.35rem;margin-top:6px;overflow-wrap:anywhere}button,select,input{font:inherit;padding:9px;border:1px solid #94a3b8;border-radius:7px;background:#fff;color:#172033;max-width:100%}button{cursor:pointer}button[data-action=next],button[data-action=check],button.on{background:#225ac7;color:white}button:disabled{opacity:.45;cursor:default}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #d97706;outline-offset:2px}pre{background:#eaf0f8;color:#172033;padding:14px;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere;font: .94rem/1.6 monospace}.console{background:#111827;color:#a7f3d0;padding:12px;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere}.bit{flex:1;min-width:30px;text-align:center}.bit button{width:100%;padding:8px 2px}.bit small{font-size:.7rem}.feedback{padding:12px;border-left:4px solid #15803d;background:#ecfdf5;color:#14532d;margin:12px 0}.bad{border-color:#b91c1c;background:#fef2f2;color:#7f1d1d}.warn{color:#9a3412}.active{background:#dbeafe;color:#1e40af;padding:8px;border-radius:5px}.trace{display:grid;gap:5px}.trace div{padding:6px}.muted{opacity:.65}.cursor{font-family:monospace;background:#eaf0f8;color:#172033;padding:12px;white-space:pre-wrap;overflow-wrap:anywhere}.cursor mark{background:#fbbf24;color:#172033}label{display:block;margin:8px 0}.question{border-top:1px solid #cbd5e1;margin-top:14px;padding-top:10px}.question input{width:100%;max-width:240px}.bits32{font:1rem monospace;letter-spacing:.08em;overflow-wrap:anywhere}.score{font-size:.85rem}.status{min-height:20px}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.square{padding:12px 4px;text-align:center;border:1px solid #94a3b8;border-radius:6px}.visited{background:#dbeafe;color:#1e40af}.current{outline:3px solid #2563eb}.skipped{opacity:.5}.branch{border:1px solid #94a3b8;padding:10px;border-radius:8px}.chosen{border:2px solid #15803d;background:#dcfce7;color:#14532d}.flow{display:flex;gap:8px;flex-wrap:wrap}.flow>*{flex:1}.flow svg{width:100%;max-height:180px}.token{padding:8px;border:1px solid #94a3b8;border-radius:6px}.used{text-decoration:line-through;opacity:.6}.feedback p{margin:5px 0}button,input,select{min-height:40px}.question select{width:100%}
@media(prefers-color-scheme:dark){
  .card{--learning-panel:#172033;--learning-text:#e2e8f0;--learning-border:#596780;--learning-muted:#c0cce0;color:var(--learning-text)}
  pre,button,select,input{background:#26334b;color:#f1f5f9}
}@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}`;
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const titles = [
  'Decision tree',
  'Ordered conditions',
  'Switch fall-through',
  'Pattern switch',
  'For loop trace',
  'Pre/post test',
  'Nested loop grid',
  'Validation stream',
  'Debug trace',
];
const questions = [
  [
    ['Mark 49: output before Finished?', ['Pass', 'Try again']],
    ['Mark 50: output before Finished?', ['Pass', 'Try again']],
  ],
  [
    ['Normal ordering: mark 90?', ['Distinction', 'Pass', 'Retry', 'Invalid']],
    ['Normal ordering: mark 101?', ['Distinction', 'Pass', 'Retry', 'Invalid']],
  ],
  [['Choice 2 without break: output?', ['Deposit', 'Unknown choice', 'Deposit then Unknown choice']]],
  [
    ['Empty String result?', ['Empty text', 'Text:', 'Missing', 'Other']],
    ['null result?', ['Empty text', 'Missing', 'Other']],
  ],
  [
    ['Printed sequence?', ['1,2', '1,2,3', '1,2,3,4']],
    ['First failed counter?', ['3', '4', '5']],
  ],
  [
    ['while output with n=0?', ['No output', '0', '1']],
    ['do-while output with n=0?', ['No output', '0', '1']],
  ],
  [
    ['Rectangle total visits?', ['7', '10', '12']],
    ['Triangle row 3 stars?', ['2', '3', '4']],
  ],
  [
    [
      'Output for hello, 120, 75?',
      ['Enter an integer; Use 0 to 100; Accepted: 75', 'Accepted: 120', 'Enter an integer; Accepted: 75'],
    ],
  ],
  [
    ['Original total?', ['3', '6', '9']],
    ['Repaired total?', ['3', '6', '9']],
  ],
];
const button = (a, label, disabled = false) =>
  `<button type="button" data-action="${a}" ${disabled ? 'disabled' : ''}>${esc(label)}</button>`;
const select = (k, opts, v) =>
  `<label>${esc(k)} <select data-field="${k}">${opts.map((x) => `<option value="${esc(x)}" ${String(x) === String(v) ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
const cell = (k, v) => `<div class="cell"><small>${esc(k)}</small><strong>${esc(v)}</strong></div>`;
const cells = (...pairs) => `<div class="cells">${pairs.map((x) => cell(...x)).join('')}</div>`;
const code = (v) => `<pre>${esc(v)}</pre>`;
const toggle = (key, label, v) =>
  `<label><input type="checkbox" data-field="${key}" ${v ? 'checked' : ''}> ${esc(label)}</label>`;

class Lab extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    this.i = Number(this.getAttribute('component')) - 1;
    this.attachShadow({ mode: 'open' });
    this.restore(null);
    this.shadowRoot.addEventListener('change', (event) => {
      const field = event.target.dataset.field;
      if (field)
        this.emit(
          'field:' + field,
          String(event.target.type === 'checkbox' ? event.target.checked : event.target.value),
        );
      else if (event.target.dataset.answer !== undefined)
        this.answers[Number(event.target.dataset.answer)] = event.target.value;
    });
    this.shadowRoot.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]');
      if (!button || button.disabled) return;
      const action = button.dataset.action;
      if (action === 'check' && this.answers.some((answer) => !answer)) {
        this.feedback = { missing: true };
        this.draw(null, action);
        return;
      }
      this.emit(action, action === 'check' ? JSON.stringify(this.answers) : '');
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
    this.answers = this.feedback?.submitted || questions[this.i].map(() => '');
    this.draw();
  }
  draw(focusField, focusAction) {
    let i = this.i,
      c = this.c,
      t = trace(i, c),
      s = t[this.step],
      body = '',
      config = '';
    if (i === 0) {
      config = select('mark', [...Array(101).keys()], c.mark);
      body =
        code(
          `int mark = ${c.mark};\nif (mark >= 50) {\n    System.out.println("Pass");\n} else {\n    System.out.println("Try again");\n}\nSystem.out.println("Finished");`,
        ) +
        `<svg viewBox="0 0 340 180" width="100%" aria-label="Decision branches"><path d="M170 5 L250 45 L170 85 L90 45 Z" fill="#eaf0f8" stroke="#64748b"/><text x="170" y="40" text-anchor="middle" font-size="13">mark ≥ 50?</text><text x="170" y="57" text-anchor="middle" font-size="11">${s.condition || 'Untested'}</text><path d="M90 45 H65 V110 M250 45 H275 V110" fill="none" stroke="#64748b"/><text x="38" y="34" font-size="11" fill="currentColor">True</text><text x="260" y="34" font-size="11" fill="currentColor">False</text><rect x="10" y="110" width="110" height="36" rx="6" fill="${s.selected === 'Pass' ? '#bbf7d0' : '#eaf0f8'}" stroke="#64748b"/><rect x="220" y="110" width="110" height="36" rx="6" fill="${s.selected === 'Try again' ? '#bbf7d0' : '#eaf0f8'}" stroke="#64748b"/><text x="65" y="132" text-anchor="middle" font-size="12">Pass</text><text x="275" y="132" text-anchor="middle" font-size="12">Try again</text></svg>`;
    }
    if (i === 1) {
      config =
        select('mark', [49, 50, 79, 80, 90, 101, -1], c.mark) +
        toggle('swapped', 'Check >=50 before >=80', c.swapped);
      body = `<div class="trace">${s.checks.map((v, j) => `<div class="${s.states[j] === 'True' ? 'active' : s.states[j] === 'Skipped' ? 'skipped' : ''}">${esc(v[0])} → ${esc(v[2])} <strong>· ${s.states[j]}</strong></div>`).join('')}</div>`;
    }
    if (i === 2) {
      config = select('choice', [1, 2, 9], c.choice) + toggle('stop', 'Include break after case 2', c.stop);
      body = `<div class="trace">${[
        ['1', 'case 1: print Balance; break;'],
        ['2', 'case 2: print Deposit; ' + (c.stop ? 'break;' : '/* no break */')],
        ['default', 'default: print Unknown choice;'],
      ]
        .map(
          (v) =>
            `<div class="${s.active === v[0] ? 'active' : ''}"><code>${esc(v[1])}</code></div>`,
        )
        .join('')}</div>`;
    }
    if (i === 3) {
      config = select('item', ['Java', 'empty String', 'null', 'Integer 42', 'Double 2.5'], c.item);
      body =
        `<div class="trace">${['case null -> "Missing"', 'case String s when s.isEmpty() -> "Empty text"', 'case String s -> "Text: " + s', 'case Integer n -> "Integer: " + n', 'default -> "Other"'].map((v, j) => `<div class="${s.active === j ? 'active' : ''}"><code>${esc(v)}</code></div>`).join('')}</div>` +
        cells(['Bound name', s.bound || 'None in scope']);
    }
    if (i === 4) {
      body =
        `<div class="trace">${['int i = 1', 'i <= 3', 'System.out.println(i);', 'i++'].map((v, j) => `<div class="${s.active === j ? 'active' : ''}"><code>${esc(v)}</code></div>`).join('')}</div>` +
        cells(['Counter i', s.counter], ['Condition', s.condition]);
    }
    if (i === 5) {
      config = select('mode', ['while', 'do-while'], c.mode);
      body =
        code(
          c.mode === 'while'
            ? 'int n = 0;\nwhile (n < 0) {\n    System.out.println(n);\n    n++;\n}'
            : 'int n = 0;\ndo {\n    System.out.println(n);\n    n++;\n} while (n < 0);',
        ) + cells(['Counter n', s.counter], ['Condition', s.condition || 'Not evaluated']);
    }
    if (i === 6) {
      config = select('shape', ['rectangle', 'triangle'], c.shape);
      let rows = c.shape === 'rectangle' ? 3 : 4;
      body =
        code(
          `for (int row = 1; row <= ${rows}; row++) {\n    for (int col = 1; col <= ${c.shape === 'rectangle' ? 4 : 'row'}; col++) {\n        System.out.print("*");\n    }\n    System.out.println();\n}`,
        ) +
        `<div class="grid" aria-label="Visited cells">${Array.from({ length: rows * 4 }, (_, k) => {
          let r = Math.floor(k / 4) + 1,
            col = (k % 4) + 1,
            valid = c.shape === 'rectangle' || col <= r,
            visited = s.visited.some((v) => v[0] === r && v[1] === col);
          return `<div class="square ${visited ? 'visited' : ''} ${s.row === r && s.col === col ? 'current' : ''} ${valid ? '' : 'skipped'}" aria-label="Row ${r}, column ${col}, ${visited ? 'visited' : valid ? 'not visited' : 'not in triangle'}">${valid ? (visited ? '★' : '·') : '—'}<small>${r},${col}</small></div>`;
        }).join('')}</div>` +
        cells(['Visits', s.visited.length], ['Row', s.row], ['Column', s.col]);
    }
    if (i === 7) {
      config = toggle('eof', 'End of input after hello', c.eof);
      body =
        `<div class="controls">${(c.eof ? ['hello'] : ['hello', '120', '75']).map((v, j) => `<span class="token ${j < s.cursor ? 'used' : j === s.cursor ? 'active' : ''}">${esc(v)}</span>`).join('')}<span>EOF</span></div>` +
        cells(['Consumed tokens', s.cursor], ['Accepted', s.accepted ? 'Yes' : 'No']);
    }
    if (i === 8) {
      config = toggle('fixed', 'Repair condition to i <= 3', c.fixed);
      body =
        `<div class="trace"><div>int total = 0;</div><div>for (int i = 1; i ${c.fixed ? '&lt;=' : '&lt;'} 3; i++) {</div><div class="${['before', 'after'].includes(s.active) ? 'active' : ''}">● total += i; &nbsp; <small>Breakpoint</small></div><div>}</div><div class="${s.active === 'print' ? 'active' : ''}">System.out.println(total);</div></div>` +
        cells(['Watch i', s.counter], ['Watch total', s.total]);
    }
    let q = questions[i],
      feedback = this.feedback;
    this.shadowRoot.innerHTML = `<style>${css}</style><section class="card"><small>WEEK 03 · INTERACTIVE LAB ${i + 1} · SIMULATION</small><h2>${titles[i]}</h2><div class="question"><strong>Predict before observing</strong>${q.map((v, j) => `<label>${esc(v[0])}<select data-answer="${j}"><option value="">Choose an answer</option>${v[1].map((x) => `<option ${this.answers[j] === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`).join('')}${button('check', 'Submit prediction')}${button('retry', 'Try again')}<div role="status">${feedback ? (feedback.missing ? '<p>Answer every field first.</p>' : `<div class="feedback ${feedback.ok ? '' : 'bad'}"><strong>${(feedback.ok ? 'Correct' : feedback.earned ? 'Partially correct' : 'Incorrect') + ' — ' + feedback.earned + '/' + feedback.possible}</strong>${q.map((v, j) => `<p>${esc(v[0])}<br>Your answer: ${esc(feedback.submitted[j])}<br>Correct answer: ${esc(feedback.expected[j])}<br>${feedback.results[j] ? "Correct" : "Needs review"}</p>`).join('')}<p>${esc(feedback.why)}</p></div>`) : ''}</div></div><div class="controls">${config}</div>${body}<div class="console" role="status" aria-live="polite"><small style="color:#a7f3d0">SIMULATED CONSOLE</small>${esc(s.out.join('\n') || 'No output yet')}</div><p class="active" aria-live="polite">${esc(s.note)}</p><div class="controls">${button('prev', 'Previous', this.step === 0)}${button('next', 'Next step', this.step === t.length - 1 || !this.passed)}${i === 8 ? button('resume', 'Resume', this.step === t.length - 1 || !this.passed) : ''}${button('reset', 'Reset experiment')}<small>Step ${this.step}/${t.length - 1}</small></div><p>${this.passed ? 'Prediction mastered' : 'Submit a correct prediction to unlock the trace.'}</p></section>`;
    let f = focusField
      ? this.shadowRoot.querySelector(`[data-field="${focusField}"]`)
      : focusAction
        ? this.shadowRoot.querySelector(`[data-action="${focusAction}"]`)
        : null;
    if (f && !f.disabled) f.focus({ preventScroll: true });
  }
}
if (!customElements.get('java-week03-lab')) customElements.define('java-week03-lab', Lab);
