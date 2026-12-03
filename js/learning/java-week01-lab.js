// Week 01 reference: authored simulations, NOT a Java execution service.
const base = 'java21-w01-';
const main = (m) =>
  `public class Main {\n    public static void main(String[] args) {\n        System.out.println("${m}");\n    }\n}`;
const normalize = (s) => s.replace(/\r\n/g, '\n').replace(/\n$/, '');
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const btn = (a, label, disabled = false) =>
  `<button data-action="${a}" ${disabled ? 'disabled' : ''}>${label}</button>`;
const sequence = (variant, rev) => {
  const pair = variant === 'prose' ? ['Ready', 'Start'] : ['Welcome', 'Java learner'];
  return rev ? pair.reverse() : pair;
};
const pre = (s) => `<pre>${esc(s)}</pre>`;
const consoleBox = (s) =>
  `<div class="console" role="status" aria-live="polite"><small>SIMULATED CONSOLE</small><pre>${esc(s || 'No output yet')}</pre></div>`;
const select = (id, options) =>
  `<select id="${id}" aria-label="${id}"><option value="">Choose an answer</option>${options.map((v) => `<option>${esc(v)}</option>`).join('')}</select>`;
const results = (ok, answer, why, submitted = '') =>
  `<div class="feedback ${ok ? 'good' : 'bad'}" role="status"><strong>${ok ? 'Correct' : 'Incorrect'}</strong><p>Your answer: ${esc(submitted)}</p><p>Correct answer: ${esc(answer)}</p><p>${esc(why)}</p></div>`;
const css = `:host{display:block;font:inherit;color:var(--learning-text,#172033);margin:1.25rem 0}*{box-sizing:border-box} .card{border:1px solid var(--learning-border,#ccd5e1);background:var(--learning-panel,#fff);border-radius:14px;padding:clamp(12px,3vw,24px)} h3{margin:4px 0 12px;font-size:1.25rem} small{color:var(--learning-muted,#475569);font-weight:600;letter-spacing:.06em} p{line-height:1.55;margin:10px 0} .controls,.flow{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0;align-items:center} button,select,textarea{font:inherit;border:1px solid #a7b5c7;border-radius:7px;padding:10px;max-width:100%}button{background:#fff;color:#172033;cursor:pointer}button[data-action=step],button[data-action=compile],button[data-action=check],button[data-action=run]{background:#225ac7;color:#fff;border-color:#225ac7}button:disabled{opacity:.45;cursor:not-allowed}button:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid #d97706;outline-offset:2px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font: .92rem/1.6 ui-monospace,Consolas,monospace;background:#edf2f8;color:#18233a;border-radius:8px;padding:14px;margin:8px 0;tab-size:4}.console{background:#101b2e;color:#e2e8f0;border-radius:9px;padding:12px}.console pre{background:transparent;color:#d1fae5;padding:0;min-height:2.5rem}.console small{color:#b9c8df}.tile{border:1px solid #94a3b8;border-radius:8px;padding:12px;flex:1;min-width:100px;text-align:center}.active{border:2px solid #225ac7;background:#eaf1ff;color:#173c82}.done{border-color:#16804a;background:#e8f7ed;color:#14532d}.feedback p{white-space:pre-wrap}.feedback{padding:12px;border-left:4px solid #225ac7;background:#edf2f8;color:#18233a;margin-top:12px}.good{border-color:#16804a}.bad{border-color:#b91c1c}label{display:block;margin:10px 0}textarea{display:block;width:100%;min-height:80px}mark{background:#bcd4ff;color:#173c82;border-radius:3px} .warning{color:#92400e;background:#fff4db;padding:8px;border-radius:6px}.muted{color:var(--learning-muted,#475569)}
@media(prefers-color-scheme:dark){
  .card{--learning-panel:#172033;--learning-text:#e2e8f0;--learning-border:#56647b;--learning-muted:#c0cce0;color:var(--learning-text)}
  pre,.feedback{background:#26334b;color:#f1f5f9}
  button,select,textarea{background:#26334b;color:#f1f5f9}
  button[data-action=step],button[data-action=compile],button[data-action=check],button[data-action=run]{background:#225ac7;color:white}
  .active{background:#203a67;color:#dbeafe;border-color:#81b0ff}
  .done{background:#124234;color:#d1fae5;border-color:#72cea3}
  mark{background:#bcd4ff;color:#173c82}
  .warning{background:#492f15;color:#ffdc98}
  .good{border-color:#72cea3}.bad{border-color:#ff9a9a}
}@media(prefers-reduced-motion:no-preference){.active,.done{transition:background .18s,border-color .18s}}`;
class Week01Lab extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    this.attachShadow({ mode: 'open' });
    this.kind = this.getAttribute('activity');
    this.variant = this.getAttribute('variant') || 'default';
    const journal = this.journal || [];
    this.reset();
    this.restore(journal);
    for (const input of this.shadowRoot.querySelectorAll('select,textarea'))
      if (this.draft?.[input.id] != null) input.value = this.draft[input.id];
    this.shadowRoot.addEventListener('input', () =>
      this.dispatchEvent(
        new CustomEvent('learning-draft', {
          detail: Object.fromEntries(
            [...this.shadowRoot.querySelectorAll('select,textarea')].map((input) => [input.id, input.value]),
          ),
        }),
      ),
    );
    this.shadowRoot.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      this.act(b.dataset.action);
    });
  }
  restore(journal) {
    this.journal = [];
    for (const [action, fields] of journal) this.act(action, fields);
    this.render();
  }
  reset() {
    this.journal = [];
    this.s = {
      step: 0,
      rev: false,
      compiled: null,
      message: 'Hello, Java!',
      out: '',
      selection: '',
      feedback: '',
      correct: false,
      seen: {},
      category: 0,
      answers: {},
      prediction: '',
      checked: false,
    };
    this.render();
  }
  report(id, answer, context = {}) {
    if (this.replaying) return;
    this.dispatchEvent(
      new CustomEvent('learning-attempt', {
        bubbles: true,
        composed: true,
        detail: { activityId: base + id, answer, context, contentVersion: '1.0', simulation: true },
      }),
    );
  }
  act(a, restored) {
    const s = this.s,
      r = this.shadowRoot;
    this.replaying = Boolean(restored);
    const fields =
      restored ||
      Object.fromEntries([...r.querySelectorAll('select,textarea')].map((input) => [input.id, input.value]));
    const value = (id) => fields[id] ?? '';
    if (a === 'check') {
      const required =
        this.kind === 'i03'
          ? ['class', 'method', 'statement']
          : this.kind === 'i05'
            ? ['category']
            : ['prediction'];
      if (!required.some((key) => fields[key])) return;
    }
    if (a !== 'reset') this.journal.push([a, a === 'check' ? fields : {}]);
    if (a === 'variant') {
      const variant = this.variant === 'prose' ? 'default' : 'prose';
      this.reset();
      this.variant = variant;
      this.render(a);
      this.emitState();
      return;
    }
    if (a === 'reset') {
      this.reset();
      this.render(a);
      this.emitState();
      return;
    }
    if (this.kind === 'i01') {
      let order = sequence(this.variant, s.rev);
      if (a === 'reverse') {
        s.rev = !s.rev;
        s.step = 0;
        s.feedback = '';
        s.checked = false;
      }
      if (a === 'check') {
        let v = value('prediction');
        if (!v) return;
        s.prediction = v;
        s.correct = v === order[0];
        s.checked = true;
        s.feedback = results(
          s.correct,
          order[0],
          'Instructions execute in order. Reversing the order reverses the output.',
          v,
        );
        this.report('i01-predict', v, {
          order:
            this.variant === 'prose'
              ? s.rev
                ? 'proseReversed'
                : 'proseDefault'
              : s.rev
                ? 'reversed'
                : 'default',
        });
      }
      if (a === 'step' && s.checked && s.step < 2) {
        s.step++;
        if (s.step === 2 && s.correct) s.seen[s.rev ? 'reverse' : 'default'] = true;
      }
    }
    if (this.kind === 'i02') {
      if (a === 'compile') {
        s.compiled = s.message;
        s.out = '';
        s.feedback = '';
        s.checked = false;
      }
      if (a === 'edit') {
        s.message = s.message === 'Hello, Java!' ? 'Welcome to my course' : 'Hello, Java!';
        s.feedback = '';
        s.checked = false;
        s.out = '';
      }
      if (a === 'check') {
        if (!s.compiled) return;
        let v = value('prediction');
        if (!v) return;
        s.correct = v === s.compiled;
        s.checked = true;
        s.feedback = results(
          s.correct,
          s.compiled,
          'The JVM uses the compiled artifact, not the edited source. Recompile to update it.',
          v,
        );
        this.report('i02-predict', v, {
          phase: s.compiled !== s.message ? 'beforeRecompile' : 'afterRecompile',
          source: s.message,
          compiled: s.compiled,
        });
      }
      if (a === 'run' && s.compiled && s.checked) {
        s.out = s.compiled + '\n';
        if (s.compiled !== s.message) s.seen.stale = true;
        else if (s.seen.stale) s.seen.fresh = true;
      }
    }
    if (this.kind === 'i03') {
      if (a.startsWith('pick-')) s.selection = a.slice(5);
      if (a === 'check') {
        const ans = { class: value('class'), method: value('method'), statement: value('statement') };
        s.correct =
          ans.class === 'Main' &&
          ans.method === 'main' &&
          ans.statement === 'System.out.println("Hello, Java!");';
        s.feedback = results(
          s.correct,
          'Main; main; System.out.println("Hello, Java!");',
          'A class contains a method; a method contains instructions.',
          Object.values(ans).join('; '),
        );
        this.report('i03-recognition', ans);
      }
    }
    if (this.kind === 'i04') {
      if (a === 'check') {
        let v = value('prediction');
        if (!v) return;
        s.prediction = v;
        s.checked = true;
        s.correct = normalize(v) === 'AB\nCD';
        s.feedback = results(
          s.correct,
          'AB\nCD',
          'print leaves the current line open; println ends it. No spaces are inserted.',
          v,
        );
        this.report('i04-predict', v);
      }
      if (a === 'step' && s.checked) s.step = Math.min(4, s.step + 1);
      if (a === 'prev') s.step = Math.max(0, s.step - 1);
    }
    if (this.kind === 'i05') {
      if (a === 'check') {
        const v = value('category');
        if (!v) return;
        const item = errors[s.category];
        s.correct = v === item.type;
        s.answers[s.category] = s.answers[s.category] || s.correct;
        s.checked = true;
        s.feedback =
          results(s.correct, item.type, item.why, v) + `<p><strong>Repair:</strong></p>${pre(item.fix)}`;
        this.report('i05-classify', { [item.key]: v }, { card: s.category });
      }
      if (a === 'retry') {
        s.checked = false;
        s.feedback = '';
      }
      if (a === 'next' && s.checked) {
        s.category = Math.min(2, s.category + 1);
        s.checked = false;
        s.feedback = '';
      }
      if (a === 'prev') {
        s.category = Math.max(0, s.category - 1);
        s.checked = false;
        s.feedback = '';
      }
    }
    if (a === 'check') s.values = fields;
    if (['reverse', 'compile', 'edit', 'retry', 'next', 'prev'].includes(a) && this.kind !== 'i04')
      s.values = {};
    if (!restored) this.render(a);
    this.emitState(a);
  }
  emitState(action) {
    if (this.replaying) return;
    this.dispatchEvent(
      new CustomEvent('learning-state', {
        bubbles: true,
        composed: true,
        detail: {
          activity: this.kind,
          variant: this.variant,
          action,
          journal: structuredClone(this.journal),
          simulation: true,
        },
      }),
    );
  }
  render(focus) {
    const s = this.s;
    let body = '',
      title = '';
    if (this.kind === 'i01') {
      title = 'Sequence explorer';
      const order = sequence(this.variant, s.rev);
      body = `<p>Predict which instruction runs first, then step through the sequence.</p><div class="flow">${order.map((v, i) => `<div ${i === s.step ? 'aria-current="step"' : ''} class="tile ${i < s.step ? 'done' : i === s.step ? 'active' : ''}">${i + 1}. Display ${v}${i < s.step ? ' ✓' : ''}</div>`).join(' <span aria-hidden="true">→</span> ')}</div><label>Which line appears first? ${select('prediction', sequence(this.variant, false))}</label>${btn('check', 'Check answer')}${s.feedback}${consoleBox(order.slice(0, s.step).join('\n'))}<div class="controls">${btn('step', 'Step', !s.checked || s.step === 2)}${btn('reverse', 'Reverse')}${this.hasAttribute('allow-variants') ? btn('variant', 'Switch example') : ''}${btn('reset', 'Reset')}</div><p class="muted">Step ${s.step}/2 · Correct predictions in both orders: ${Number(!!s.seen.default) + Number(!!s.seen.reverse)}/2</p>`;
    }
    if (this.kind === 'i02') {
      title = 'Compilation pipeline';
      const stale = s.compiled && s.compiled !== s.message;
      body = `<p>Change the source, compile, and run. Observe which version the JVM executes.</p>${pre(main(s.message))}<div class="flow"><div class="tile active">Main.java<br>Source</div><span>→</span><div class="tile ${s.compiled ? 'done' : ''}">javac<br>${s.compiled ? 'Compilation succeeded' : 'Not compiled'}</div><span>→</span><div class="tile ${s.compiled ? 'done' : ''}">Main.class<br>${s.compiled ? (stale ? 'Old compiled file' : 'Ready') : 'Not created'}</div><span>→</span><div class="tile ${s.out ? 'done' : ''}">JVM<br>${s.out ? 'Executed' : 'Waiting'}</div></div>${stale ? '<p class="warning">You edited the source. Run still uses the old compiled file.</p>' : ''}<div class="controls">${btn('compile', 'Compile')}${btn('edit', 'Edit message')}${btn('reset', 'Reset')}</div><label>Predict the next output ${select('prediction', ['Hello, Java!', 'Welcome to my course'])}</label>${btn('check', 'Check answer', !s.compiled)}${s.feedback}<div class="controls">${btn('run', 'Run', !s.compiled || !s.checked)}</div>${consoleBox(s.out)}<p class="muted">Saw output from the old file: ${s.seen.stale ? 'yes' : 'no'} · Observed recompiled output: ${s.seen.fresh ? 'yes' : 'no'}</p>`;
    }
    if (this.kind === 'i03') {
      title = 'Code anatomy';
      const parts = {
        class: [
          'public class Main',
          'Declares the class named Main. The public class and filename must match.',
        ],
        method: [
          'public static void main(String[] args)',
          'The conventional starting method. static needs no object; void returns no value.',
        ],
        statement: [
          'System.out.println("Hello, Java!");',
          'A request to print text and end the current line.',
        ],
        braces: ['', 'Braces mark the boundaries of the class and method.'],
        semicolon: [';', 'The semicolon ends the printing statement.'],
      };
      let code = esc(main('Hello, Java!'));
      if (s.selection === 'braces') code = code.replace(/[{}]/g, (m) => `<mark>${m}</mark>`);
      else if (parts[s.selection])
        code = code.replace(esc(parts[s.selection][0]), () => `<mark>${esc(parts[s.selection][0])}</mark>`);
      body = `<pre>${code}</pre><div class="controls">${Object.keys(parts)
        .map((k) =>
          btn(
            'pick-' + k,
            k === 'method'
              ? 'main method'
              : k === 'statement'
                ? 'Print statement'
                : k[0].toUpperCase() + k.slice(1),
          ),
        )
        .join(
          '',
        )}${btn('reset', 'Reset')}</div><p role="status"><strong>${s.selection || 'Select a code part'}</strong> ${parts[s.selection]?.[1] || ''}</p><h4>Identify the parts</h4><label>Class name ${select('class', ['Main', 'main', 'String'])}</label><label>Method name ${select('method', ['Main', 'main', 'args'])}</label><label>Print statement ${select('statement', ['public class Main', 'System.out.println("Hello, Java!");', 'String[] args'])}</label>${btn('check', 'Check answer')}${s.feedback}`;
    }
    if (this.kind === 'i04') {
      title = 'Output walkthrough';
      const lines = [
        'System.out.print("A");',
        'System.out.println("B");',
        'System.out.print("C");',
        'System.out.println("D");',
      ];
      const outputs = ['', 'A', 'AB\n', 'AB\nC', 'AB\nCD\n'];
      body = `<pre>${lines.map((l, i) => (i === s.step - 1 ? `<mark>${esc(l)}</mark>` : esc(l))).join('\n')}</pre><label>Predict the exact output (including line breaks)<textarea id="prediction" maxlength="1000" spellcheck="false">${esc(s.prediction)}</textarea></label>${btn('check', 'Check answer')}${s.feedback}${s.checked && this.explanation ? '<p>' + esc(this.explanation) + '</p>' : ''}${consoleBox(outputs[s.step])}<p role="status">Step ${s.step}/4 · ${['Ready', 'print leaves cursor after A', 'println writes B and ends line', 'print writes C on new line', 'println writes D and ends line'][s.step]}</p><div class="controls">${btn('prev', 'Previous', s.step === 0)}${btn('step', 'Next instruction', !s.checked || s.step === 4)}${btn('reset', 'Reset')}</div>`;
    }
    if (this.kind === 'i05') {
      title = 'Error classifier';
      const item = errors[s.category];
      body = `<p>Case ${s.category + 1} of 3: ${esc(item.goal)}</p>${pre(item.code)}<label>Error category ${select('category', ['Compilation', 'Runtime', 'Logic'])}</label>${btn('check', 'Check answer')}${s.feedback}<div class="controls">${btn('prev', 'Previous case', s.category === 0)}${btn('next', 'Next case', !s.checked || s.category === 2)}${btn('retry', 'Retry', !s.checked)}${btn('reset', 'Reset all')}</div><p role="status">Correct classifications: ${Object.values(s.answers).filter(Boolean).length}/3</p>`;
    }
    this.shadowRoot.innerHTML = `<style>${css}</style><section class="card"><small>INTERACTIVE LAB · SIMULATION</small><h3>${title}</h3>${body}</section>`;
    for (const select of this.shadowRoot.querySelectorAll('select'))
      select.value = s.values?.[select.id] || '';
    if (focus) {
      const same = this.shadowRoot.querySelector(`button[data-action="${focus}"]:not(:disabled)`);
      (same || this.shadowRoot.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true });
    }
  }
}
const errors = [
  {
    key: 'missing semicolon',
    goal: 'Display Hello.',
    code: 'System.out.println("Hello")',
    type: 'Compilation',
    why: 'The missing semicolon violates syntax; javac rejects the source before launch.',
    fix: 'System.out.println("Hello");',
  },
  {
    key: 'Integer.parseInt("abc")',
    goal: 'Convert text into a whole number.',
    code: 'System.out.println(Integer.parseInt("abc"));',
    type: 'Runtime',
    why: 'The program starts but conversion throws NumberFormatException.',
    fix: 'System.out.println(Integer.parseInt("12"));',
  },
  {
    key: 'reversed Open/Close',
    goal: 'Display Open, then Close.',
    code: 'System.out.println("Close");\nSystem.out.println("Open");',
    type: 'Logic',
    why: 'The program runs but the displayed order violates the intended result.',
    fix: 'System.out.println("Open");\nSystem.out.println("Close");',
  },
];
if (!customElements.get('java-week01-lab')) customElements.define('java-week01-lab', Week01Lab);
