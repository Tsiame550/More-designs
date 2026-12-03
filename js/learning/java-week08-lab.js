const labs = [
  {
    id: 'I01',
    title: 'Interface contract explorer',
    question: 'Predict the output or enter compilation error.',
    options: ['Printable.print()', 'Identified.id()', 'Printable.id()'],
  },
  {
    id: 'I02',
    title: 'Default and static dispatch',
    question: 'What text is printed?',
    options: ['Inherited default', 'Overridden default', 'Interface static method'],
  },
  {
    id: 'I03',
    title: 'Sealed result switch',
    question: 'Predict the printed line or exception class.',
    options: ['Success(7)', 'Failure("Missing")', 'null'],
  },
  {
    id: 'I04',
    title: 'Enum rate explorer',
    question: 'What charge is printed in fictional units?',
    options: ['CAR, 2 hours', 'MOTORCYCLE, 3 hours', 'VAN, 2 hours'],
  },
  {
    id: 'I05',
    title: 'Composition and delegation',
    question: 'What exact text is printed (include brackets if present)?',
    options: ['Brackets formatter', 'Plain formatter'],
  },
  {
    id: 'I06',
    title: 'Nested-class explorer',
    question: 'What is printed?',
    options: ['Static nested', 'Inner', 'Local', 'Anonymous'],
  },
  {
    id: 'I07',
    title: 'Strategy and factory laboratory',
    question: 'Will the simulated checkout print true or false?',
    options: ['Voucher 50', 'Voucher 60', 'Credit 60', 'Credit 0'],
  },
  {
    id: 'I08',
    title: 'Observer subscription explorer',
    question: 'How many callbacks will occur?',
    options: ['Both subscribed', 'Unsubscribe B', 'Unsubscribe both'],
  },
];
const css = `
:root {
  font:
    16px/1.5 system-ui,
    sans-serif;
  color: #17263b;
  background: #edf2f8;
}
* {
  box-sizing: border-box;
}
body {
  margin: 0;
  padding: 24px;
}
main {
  max-width: 900px;
  margin: auto;
}
h1 {
  font-size: 2rem;
  margin: 0 0 8px;
}
h2 {
  font-size: 1.25rem;
  margin: 0 0 12px;
}
.w8-lab {
  background: white;
  border: 1px solid #cbd5e1;
  border-radius: 14px;
  padding: 20px;
  margin: 22px 0;
  min-width: 0;
}
.eyebrow {
  font-size: 0.75rem;
  letter-spacing: 0.08em;
  font-weight: 700;
  color: #526580;
  margin: 0 0 8px;
}
.control {
  display: block;
  margin-bottom: 12px;
  font-weight: 600;
}
select,
input,
button {
  font: inherit;
  border: 1px solid #9bacc3;
  border-radius: 7px;
  padding: 9px 12px;
  background: #fff;
  color: #17263b;
  max-width: 100%;
}
select {
  display: block;
  width: 100%;
  margin-top: 5px;
}
button {
  cursor: pointer;
  font-weight: 600;
}
button.primary {
  background: #2459ac;
  color: white;
  border-color: #2459ac;
}
button:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}
button:focus-visible,
input:focus-visible,
select:focus-visible {
  outline: 3px solid #a55b00;
  outline-offset: 2px;
}
.prediction {
  padding: 12px;
  background: #f1f5f9;
  border-radius: 8px;
  margin-bottom: 12px;
}
.prediction p {
  margin: 0 0 8px;
}
.prediction input {
  width: min(100%, 400px);
  margin: 0 8px 8px 0;
}
.good,
.bad {
  white-space: pre-wrap;
  padding: 10px;
  border-left: 4px solid;
  margin: 10px 0;
  color: #166534;
  background: #effcf2;
}
.bad {
  color: #9f1239;
  background: #fff1f2;
}
.code {
  font:
    14px/1.65 ui-monospace,
    Consolas,
    monospace;
  background: #f1f5f9;
  border-radius: 8px;
  padding: 10px;
  overflow: auto;
}
.code div {
  white-space: pre;
  min-width: max-content;
  padding: 2px 6px;
  border-left: 3px solid transparent;
}
.code .active {
  background: #dbeafe;
  border-color: #2563eb;
  color: #173c83;
}
.memory {
  margin: 12px 0;
  border: 1px solid #d2dce9;
  padding: 12px;
  border-radius: 8px;
}
.references,
.objects {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 8px 0;
}
.ref {
  border: 1px solid #93b4dd;
  background: #edf5ff;
  padding: 7px 10px;
  border-radius: 6px;
  font-family: monospace;
}
.object {
  flex: 1 1 160px;
  min-width: 0;
  border: 1px solid #92b2dd;
  border-top: 4px solid #2563eb;
  border-radius: 8px;
  background: #f8fbff;
  padding: 10px;
  overflow-wrap: anywhere;
}
.field {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  border-bottom: 1px solid #dce5ef;
  padding: 6px 0;
}
.console {
  padding: 12px;
  border-radius: 8px;
  background: #142238;
  color: #b6f4c8;
  margin: 12px 0;
}
.console .eyebrow {
  color: #b7c8dc;
}
.console pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  margin: 0;
}
.note {
  padding: 10px 12px;
  border-radius: 8px;
  background: #eef4fc;
}
.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.controls button {
  flex: 1;
}
.muted {
  font-size: 0.85rem;
  color: #526580;
  margin: 8px 0 0;
}
@media (max-width: 480px) {
  body {
    padding: 10px;
  }
  .w8-lab {
    padding: 12px;
  }
  .objects {
    display: block;
  }
  .object {
    margin: 8px 0;
  }
  .prediction input {
    width: 100%;
  }
  .controls button {
    flex: 1 1 90px;
  }
}
@media (prefers-reduced-motion: reduce) {
  * {
    animation: none !important;
    transition: none !important;
  }
}

.w8-lab .diagram {
  display: block;
  width: 100%;
  height: auto;
  max-height: 270px;
  margin: 16px auto;
  background: #fff;
  border: 1px solid #d2dce9;
  border-radius: 8px;
}
:host {
  display: block;
}
* {
  box-sizing: border-box;
}
@media (prefers-color-scheme: dark) {
  .w8-lab {
    background: #172033;
    color: #e2e8f0;
    border-color: #596780;
    --learning-muted: #c0cce0;
  }
  .w8-lab .eyebrow,
  .w8-lab .muted {
    color: #c0cce0;
  }
  .w8-lab .console .eyebrow {
    color: #b7c8dc;
  }
  .w8-lab .code .active {
    background: #dbeafe;
    color: #173c83;
  }
  .prediction,
  .code,
  .note,
  select,
  input,
  button {
    background: #26334b;
    color: #f1f5f9;
  }
  .ref,
  .object {
    background: #26334b;
    color: #f1f5f9;
  }
}
`;
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
function visual(host, id, m, s, scenario, step) {
  const ns = 'http://www.w3.org/2000/svg',
    svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 520 205');
  svg.setAttribute('role', 'img');
  svg.setAttribute(
    'aria-label',
    'Visual model: ' + s.graph.map((pair) => pair.join(', ')).join('. ') + '. ' + s.note,
  );
  svg.classList.add('diagram');
  const add = (tag, attrs, text) => {
    let n = document.createElementNS(ns, tag);
    for (let [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text !== undefined) n.textContent = text;
    svg.append(n);
    return n;
  };
  const box = (x, y, w, h, label, sub, active) => {
    add('rect', {
      x,
      y,
      width: w,
      height: h,
      rx: 8,
      stroke: active ? '#2563eb' : '#94a3b8',
      fill: active ? '#dbeafe' : '#f8fafc',
      'stroke-width': active ? 2 : 1,
    });
    add(
      'text',
      {
        x: x + w / 2,
        y: y + 23,
        'text-anchor': 'middle',
        'font-size': 14,
        'font-weight': 700,
        fill: '#17263b',
      },
      label,
    );
    add('text', { x: x + w / 2, y: y + 42, 'text-anchor': 'middle', 'font-size': 11, fill: '#526580' }, sub);
  };
  const g = s.graph || [];
  const split = ['I01', 'I03', 'I08'].includes(id);
  const link = (x1, y1, x2, y2, active) => {
    add('path', {
      d: `M${x1} ${y1} L${x2} ${y2}`,
      stroke: active ? '#2563eb' : '#94a3b8',
      'stroke-width': active ? 3 : 1.5,
      fill: 'none',
    });
  };
  if (split) {
    box(165, 10, 190, 60, ...g[0], step > 0);
    for (let i = 1; i < 3; i++) {
      const x = i === 1 ? 32 : 298;
      let active = step > 0;
      if (id === 'I08') {
        const registered = s.objects[0]?.fields.listeners || '';
        active = step > 0 && registered.split(', ').includes(i === 1 ? 'A' : 'B');
      }
      if (id === 'I03') active = step > 0 && scenario === i - 1;
      if (id === 'I01') active = step > 0 && (scenario === 1 ? i === 2 : i === 1);
      link(260, 70, x + 95, 128, active);
      box(x, 128, 190, 60, ...g[i], active);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const x = 8 + i * 173;
      if (i < 2) link(x + 158, 100, x + 173, 100, step > i);
      box(x, 70, 158, 60, ...g[i], step > 0 && i <= Math.min(2, step - 1));
    }
    add(
      'text',
      { x: 260, y: 160, 'text-anchor': 'middle', 'font-size': 12, fill: '#526580' },
      step === 0
        ? 'Predict the outcome'
        : step === m.lastStep
          ? 'Result available'
          : 'Follow the active responsibility',
    );
  }
  host.append(svg);
}
function mount(host, lab, opts) {
  const { scenario, step, feedback, view } = opts.snapshot;
  const id = lab.id;
  let response = feedback?.submitted || '';
  const submitAction = (action, value = '') => opts.action(action, value);
  const refresh = () => {
    host.replaceChildren();
    host.className = 'w8-lab';
    const s = view?.frame || { line: -1, refs: [], objects: [], out: '', note: 'Loading experiment…' };
    host.append(
      el('p', 'eyebrow', `INTERACTIVE LAB ${id.slice(1)} · SIMULATED JAVA`),
      el('h2', '', lab.title),
    );
    const label = el('label', 'control', 'Choose experiment');
    const select = el('select');
    select.setAttribute('aria-label', 'Choose experiment');
    lab.options.forEach((o, i) => {
      const v = el('option', '', o);
      v.value = i;
      select.append(v);
    });
    select.value = scenario;
    select.dataset.field = 'scenario';
    select.onchange = () => submitAction('field:scenario', select.value);
    label.append(select);
    host.append(label);
    const pred = el('div', 'prediction');
    pred.append(el('p', '', lab.question));
    let inp = el('input');
    inp.type = 'text';
    inp.maxLength = 200;
    inp.dataset.answer = '';
    inp.value = response;
    inp.setAttribute('aria-label', 'Your prediction');
    inp.placeholder = 'Enter prediction';
    inp.oninput = () => {
      response = inp.value;
      submit.disabled = !response.trim();
    };
    const submit = el('button', 'primary', 'Submit prediction');
    submit.disabled = !response.trim() || !!feedback;
    submit.dataset.action = 'check';
    submit.onclick = () => submitAction('check', response);
    inp.onkeydown = (event) => {
      if (event.key === 'Enter' && !submit.disabled) {
        event.preventDefault();
        submit.click();
      }
    };
    inp.disabled = !!feedback;
    pred.append(inp, submit);
    if (feedback) {
      const f = el(
        'div',
        feedback.ok ? 'good' : 'bad',
        `${feedback.ok ? 'Correct — 1/1' : 'Incorrect — 0/1'}\nYour answer: ${response}\nCorrect answer: ${feedback.expected}\n${feedback.why}`,
      );
      f.setAttribute('role', 'status');
      const retry = el('button', '', 'Try again');
      retry.dataset.action = 'retry';
      retry.onclick = () => submitAction('retry');
      pred.append(f, retry);
    }
    host.append(pred);
    const pre = el('div', 'code');
    (view?.code || []).forEach((line, i) => {
      const row = el('div', i === s.line ? 'active' : '', `${String(i + 1).padStart(2, '0')}  ${line}`);
      if (i === s.line) row.setAttribute('aria-current', 'step');
      pre.append(row);
    });
    host.append(pre);
    if (s.graph) visual(host, id, view, s, scenario, step);
    const canvas = el('div', 'memory');
    canvas.append(el('p', 'eyebrow', 'OBJECT MODEL · SYMBOLIC IDS'));
    const refs = el('div', 'references');
    s.refs.forEach(([name, ref]) => {
      const r = el('div', 'ref', `${name}  →  ${ref}`);
      refs.append(r);
    });
    canvas.append(refs);
    const objects = el('div', 'objects');
    s.objects.forEach((o) => {
      const card = el('section', 'object');
      card.append(el('strong', '', `${o.id} · ${o.title}`));
      for (const [key, val] of Object.entries(o.fields)) {
        const row = el('div', 'field');
        row.append(el('span', '', key), el('b', '', String(val)));
        card.append(row);
      }
      objects.append(card);
    });
    if (!s.objects.length) objects.append(el('p', 'muted', 'No active objects in this model.'));
    canvas.append(objects);
    host.append(canvas);
    if (s.extra) host.append(el('p', 'note', s.extra));
    const con = el('div', 'console');
    con.setAttribute('role', 'status');
    con.setAttribute('aria-live', 'polite');
    con.append(el('p', 'eyebrow', 'SIMULATED CONSOLE'), el('pre', '', s.out || 'No output yet'));
    host.append(con);
    const note = el('p', 'note', s.note);
    note.setAttribute('aria-live', 'polite');
    host.append(note);
    const controls = el('div', 'controls');
    function btn(text, action, disabled) {
      const button = el('button', action === 'next' ? 'primary' : '', text);
      button.dataset.action = action;
      button.disabled = disabled;
      button.onclick = () => submitAction(action);
      controls.append(button);
    }
    btn('Previous', 'prev', step === 0 || !feedback);
    btn('Next step', 'next', step === (view?.lastStep ?? 0) || !feedback);
    btn('Reset', 'reset', false);
    host.append(
      controls,
      el('p', 'muted', `Step ${step}/${view?.lastStep ?? 0}. Submit a prediction before stepping.`),
    );
  };
  refresh();
}

class Week08Lab extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    this.attachShadow({ mode: 'open' });
    this.restore(null);
  }
  restore(snapshot) {
    const lab = labs[Number(this.getAttribute('component')) - 1];
    if (!lab) return;
    const style = el('style', '', css);
    const host = el('article');
    this.shadowRoot.replaceChildren(style, host);
    const state = snapshot?.state || { scenario: 0, step: 0 };
    mount(host, lab, {
      snapshot: { ...state, feedback: snapshot?.feedback, view: snapshot?.view },
      action: (action, value) =>
        this.dispatchEvent(
          new CustomEvent('learning-experiment-state', {
            detail: { action, value },
            bubbles: true,
            composed: true,
          }),
        ),
    });
  }
}
customElements.define('java-week08-lab', Week08Lab);
