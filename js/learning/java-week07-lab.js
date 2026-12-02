const labs = [
  {
    id: 'I01',
    title: 'Inheritance hierarchy',
    question: 'Can p.getNumber() compile? Enter yes or no.',
    options: ['Student', 'Teacher', 'Person'],
  },
  {
    id: 'I02',
    title: 'Constructor chain',
    question: 'Which constructor bodies print, in order? Enter parent, child or child, parent.',
    options: ['new Child()', 'new Child("Neo")'],
  },
  {
    id: 'I03',
    title: 'Override or superclass call',
    question: 'What string is printed?',
    options: ['speak()', 'parentSound()'],
  },
  {
    id: 'I04',
    title: 'Dynamic dispatch through an array',
    question: 'Predict all three output words, separated by commas.',
    options: ['Dog, Cat, Animal', 'Cat, Dog, Dog', 'Animal, Animal, Cat'],
  },
  {
    id: 'I05',
    title: 'Cast compatibility',
    question: 'Predict Dog, null or ClassCastException.',
    options: ['Dog', 'Cat', 'null'],
  },
  {
    id: 'I06',
    title: 'Pattern matching',
    question: 'Predict the output (woof or Not a dog).',
    options: ['Dog', 'Cat', 'null'],
  },
  {
    id: 'I07',
    title: 'Abstract Shape explorer',
    question: 'Predict area and perimeter rounded to two decimals, separated by a comma.',
    options: ['Rectangle', 'Circle', 'Triangle'],
  },
  {
    id: 'I08',
    title: 'Is-a or has-a design',
    question: 'Choose inheritance or composition.',
    options: ['Student and Person', 'Library and Book', 'Report and Printer'],
  },
];

const css = `.w6-lab .diagram{display:block;width:100%;height:auto;max-height:270px;margin:16px auto;background:#fff;border:1px solid #d2dce9;border-radius:8px;}
.w6-lab{background:var(--learning-panel,#fff);color:var(--learning-text,#17263b);border:1px solid var(--learning-border,#cbd5e1);border-radius:14px;padding:20px;margin:22px 0;min-width:0}.eyebrow{font-size:.75rem;letter-spacing:.08em;font-weight:700;color:var(--learning-muted,#526580);margin:0 0 8px}.control{display:block;margin-bottom:12px;font-weight:600}select,input,button{font:inherit;border:1px solid #9bacc3;border-radius:7px;padding:9px 12px;background:#fff;color:#17263b;max-width:100%}select{display:block;width:100%;margin-top:5px}button{cursor:pointer;font-weight:600}button.primary{background:#2459ac;color:white;border-color:#2459ac}button:disabled{opacity:.48;cursor:not-allowed}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #a55b00;outline-offset:2px}.prediction{padding:12px;background:#f1f5f9;border-radius:8px;margin-bottom:12px}.prediction p{margin:0 0 8px}.prediction input{width:min(100%,400px);margin:0 8px 8px 0}.good,.bad{white-space:pre-wrap;padding:10px;border-left:4px solid;margin:10px 0;color:#166534;background:#effcf2}.bad{color:#9f1239;background:#fff1f2}.code{font:14px/1.65 ui-monospace,Consolas,monospace;background:#f1f5f9;border-radius:8px;padding:10px;overflow:auto}.code div{white-space:pre;min-width:max-content;padding:2px 6px;border-left:3px solid transparent}.code .active{background:#dbeafe;border-color:#2563eb;color:#173c83}.memory{margin:12px 0;border:1px solid #d2dce9;padding:12px;border-radius:8px}.references,.objects{display:flex;flex-wrap:wrap;gap:10px;margin:8px 0}.ref{border:1px solid #93b4dd;background:#edf5ff;padding:7px 10px;border-radius:6px;font-family:monospace}.object{flex:1 1 160px;min-width:0;border:1px solid #92b2dd;border-top:4px solid #2563eb;border-radius:8px;background:#f8fbff;padding:10px;overflow-wrap:anywhere}.field{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid #dce5ef;padding:6px 0}.console{padding:12px;border-radius:8px;background:#142238;color:#b6f4c8;margin:12px 0}.console .eyebrow{color:#b7c8dc}.console pre{white-space:pre-wrap;overflow-wrap:anywhere;margin:0}.note{padding:10px 12px;border-radius:8px;background:#eef4fc}.controls{display:flex;flex-wrap:wrap;gap:8px}.controls button{flex:1}.muted{font-size:.85rem;color:var(--learning-muted,#526580);margin:8px 0 0}@media(max-width:480px){.w6-lab{padding:12px}.objects{display:block}.object{margin:8px 0}.prediction input{width:100%}.controls button{flex:1 1 90px}}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}

:host{display:block}*{box-sizing:border-box}
@media(prefers-color-scheme:dark){
 .w6-lab{--learning-panel:#172033;--learning-text:#e2e8f0;--learning-border:#596780;--learning-muted:#c0cce0}
 .prediction,.code,.note,select,input,button{background:#26334b;color:#f1f5f9}
 .ref,.object{background:#26334b;color:#f1f5f9}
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
  svg.setAttribute('viewBox', '0 0 520 210');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Visual model: ' + s.note);
  svg.classList.add('diagram');
  const add = (tag, attrs, txt) => {
    let n = document.createElementNS(ns, tag);
    for (let [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (txt !== undefined) n.textContent = txt;
    svg.append(n);
    return n;
  };
  const line = (x1, y1, x2, y2, active) =>
    add('path', {
      d: `M${x1} ${y1} L${x2} ${y2}`,
      stroke: active ? '#2563eb' : '#94a3b8',
      'stroke-width': active ? 3 : 1.6,
      fill: 'none',
    });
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
        y: y + 22,
        'text-anchor': 'middle',
        'font-size': 14,
        'font-weight': 700,
        fill: '#17263b',
      },
      label,
    );
    if (sub)
      add(
        'text',
        { x: x + w / 2, y: y + 40, 'text-anchor': 'middle', 'font-size': 11, fill: '#526580' },
        sub,
      );
  };
  if (id === 'I01') {
    line(260, 55, 260, 76, false);
    line(260, 126, 123, 151, step > 0 && scenario === 0);
    line(260, 126, 397, 151, step > 0 && scenario === 1);
    box(190, 5, 140, 50, 'Object', 'root class', false);
    box(190, 76, 140, 50, 'Person', 'getName()', step > 0);
    box(50, 151, 146, 50, 'Student', 'getNumber()', step > 0 && scenario === 0);
    box(324, 151, 146, 50, 'Teacher', 'inherits getName()', step > 0 && scenario === 1);
  } else if (id === 'I02') {
    let labels =
      scenario === 0
        ? ['Child()', 'Child(String)', 'Parent(String)', 'Return to Child']
        : ['new Child', 'Child(String)', 'Parent(String)', 'Return to Child'];
    let active =
      s.line === 7 || s.line === 3
        ? 2
        : s.line === 4 || step === m.steps.length - 1
          ? 3
          : s.line === 2
            ? 1
            : 0;
    for (let i = 0; i < 4; i++) {
      let x = 12 + i * 127;
      if (i < 3) line(x + 115, 94, x + 127, 94, i < active);
      box(
        x,
        65,
        115,
        59,
        labels[i],
        i === 2 ? 'super(name)' : i === 3 ? 'same object' : '',
        step > 0 && i === active,
      );
    }
    add(
      'text',
      { x: 260, y: 163, 'text-anchor': 'middle', fill: '#526580', 'font-size': 13 },
      step > 0 ? 'One allocation throughout the constructor chain' : 'No object allocated yet',
    );
  } else if (id === 'I03' || id === 'I04') {
    let t =
      s.objects.find((o) => o.id === s.refs.find((r) => r[0] === 'a' || r[0] === 'd')?.[1])?.title || '—';
    line(260, 57, 260, 78, step > 0);
    line(260, 127, 260, 150, step > 0);
    box(155, 6, 210, 51, 'Declared type', id === 'I04' ? 'Animal' : 'Dog', step > 0);
    box(
      155,
      78,
      210,
      49,
      'Selected signature',
      id === 'I03' && scenario === 1 ? 'parentSound()' : 'speak()',
      step > 0,
    );
    box(
      155,
      150,
      210,
      51,
      'Implementation',
      id === 'I03' && scenario === 1 && s.line === 4 ? 'Animal.speak()' : t,
      step > 0 && s.out !== '',
    );
  } else if (id === 'I05' || id === 'I06') {
    let actual = scenario === 0 ? 'Dog' : scenario === 1 ? 'Cat' : 'null';
    line(145, 78, 375, 78, step > 0);
    box(12, 50, 132, 56, 'Animal a', 'reference', step > 0);
    box(375, 50, 132, 56, actual, 'runtime value', step > 0);
    box(
      175,
      133,
      170,
      55,
      id === 'I05' ? 'Cast to Dog' : 'instanceof Dog',
      step < 2
        ? 'Awaiting check'
        : actual === 'Dog'
          ? 'Compatible'
          : actual === 'null' && id === 'I05'
            ? 'Null cast succeeds'
            : 'Not a match',
      step >= 2,
    );
    line(260, 78, 260, 133, step >= 2);
  } else if (id === 'I07') {
    box(165, 4, 190, 51, 'abstract Shape', 'area() · perimeter()', step > 0);
    line(260, 55, 260, 75, step > 0);
    if (scenario === 0) {
      add('rect', {
        x: 190,
        y: 78,
        width: 120,
        height: 90,
        rx: 2,
        fill: '#dbeafe',
        stroke: '#2563eb',
        'stroke-width': 2,
      });
      add(
        'text',
        { x: 250, y: 186, 'text-anchor': 'middle', fill: '#17263b', 'font-size': 13 },
        'width 3 × height 4 (schematic)',
      );
    } else if (scenario === 1) {
      add('circle', { cx: 260, cy: 122, r: 48, fill: '#dbeafe', stroke: '#2563eb', 'stroke-width': 2 });
      line(260, 122, 308, 122, true);
      add('text', { x: 260, y: 190, 'text-anchor': 'middle', fill: '#17263b', 'font-size': 13 }, 'radius 2');
    } else {
      add('polygon', {
        points: '210,168 210,80 327,168',
        fill: '#dbeafe',
        stroke: '#2563eb',
        'stroke-width': 2,
      });
      add(
        'text',
        { x: 268, y: 190, 'text-anchor': 'middle', fill: '#17263b', 'font-size': 13 },
        'sides 3, 4, 5',
      );
    }
  } else {
    let names = [
      ['Student', 'Person'],
      ['Library', 'Book'],
      ['Report', 'Printer'],
    ][scenario];
    box(35, 70, 170, 60, names[0], '', step > 0);
    box(315, 70, 170, 60, names[1], '', step > 0);
    line(205, 100, 315, 100, step > 0);
    add(
      'text',
      { x: 260, y: 88, 'text-anchor': 'middle', fill: '#17263b', 'font-size': 12 },
      step === 0 ? '?' : scenario === 0 ? 'is-a' : 'has-a',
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
    host.className = 'w6-lab';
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
    visual(host, id, { steps: { length: (view?.lastStep ?? 0) + 1 } }, s, scenario, step);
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

class Week07Lab extends HTMLElement {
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
customElements.define('java-week07-lab', Week07Lab);
