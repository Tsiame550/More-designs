// Fixed teaching examples. These widgets never execute learner code.
const traces = {
  i01: [{ label: 'Assignment', prompt: 'What will be printed?', choices: ['60', '100', '5'], answer: 0, steps: [
    'quantity, price and total are undefined. Output is empty.', 'quantity = 3',
    'quantity = 3 · price = 20', 'quantity = 3 · price = 20 · total = 60',
    'quantity = 5 · price = 20 · total = 60', 'quantity = 5 · total = 60 · Output: 60',
  ], explanation: 'Changing quantity does not automatically recompute total.' }],
  i03: [
    { label: 'byte', prompt: 'What follows 127?', choices: ['128', '−128'], answer: 1,
      steps: ['126 (range −128 to 127)', '127', '−128 · wrapped', '−127'], explanation: 'The signed byte wraps at its upper bound.' },
    { label: 'int', prompt: 'What follows 2147483647?', choices: ['−2147483648', '2147483648'], answer: 0,
      steps: ['2147483646 (range −2147483648 to 2147483647)', '2147483647', '−2147483648 · wrapped', '−2147483647'], explanation: 'The signed int wraps at its upper bound.' },
  ],
  i04: [
    { label: '2 + 3 * 4', prompt: 'What is the result?', choices: ['14', '20'], answer: 0, steps: ['2 + 3 * 4', '2 + 12', '14'], explanation: 'Multiplication groups first.' },
    { label: '(2 + 3) * 4', prompt: 'What is the result?', choices: ['14', '20'], answer: 1, steps: ['(2 + 3) * 4', '5 * 4', '20'], explanation: 'Parentheses group addition first.' },
  ],
  i07: [
    { label: '7 / 2', prompt: 'What is the result?', choices: ['3 int', '3.5 double', '3.0 double'], answer: 0, steps: ['int / int', 'Integer division discards the fraction', '3 int'], explanation: 'Both operands are ints.' },
    { label: '(double) 7 / 2', prompt: 'What is the result?', choices: ['3 int', '3.5 double', '3.0 double'], answer: 1, steps: ['double / int', 'Floating-point division', '3.5 double'], explanation: 'The cast acts before division.' },
    { label: '(double) (7 / 2)', prompt: 'What is the result?', choices: ['3 int', '3.5 double', '3.0 double'], answer: 2, steps: ['int / int', '3 int', '3.0 double'], explanation: 'Casting afterward cannot restore the fraction.' },
  ],
  i08: [
    { label: 'Consume remainder', prompt: 'What does the name read return?', choices: ['Lerato', 'Empty line'], answer: 0,
      steps: ['Remaining: 18\\nLerato\\n', 'nextInt → 18 · Remaining: \\nLerato\\n', 'nextLine → empty · Remaining: Lerato\\n', 'nextLine → Lerato · No remaining input'], explanation: 'The first nextLine consumes the remainder of the age line.' },
    { label: 'Skip remainder', prompt: 'What does the name read return?', choices: ['Lerato', 'Empty line'], answer: 1,
      steps: ['Remaining: 18\\nLerato\\n', 'nextInt → 18 · Remaining: \\nLerato\\n', 'nextLine → empty · Remaining: Lerato\\n'], explanation: 'The name read consumes the rest of the age line.' },
  ],
};

export function renderJavaSemantics(block, { saved, update }, node, { element, button, code }) {
  const kind = block.simulation;
  const initial = { variant: 0, step: 0, bits: 5, signed: false, a: false, b: false, operator: '&&', left: 5, right: 3, wide: false, bitOperator: '&', shiftOperator: '~', distance: 0, passed: [], revealed: [], activePrediction: null };
  let state = { ...initial, ...saved.simulation };
  const controls = element('div');
  const display = code('');
  const status = element('p');
  status.setAttribute('role', 'status');
  let message = '';

  function change(patch, text = '', result) {
    state = { ...state, ...patch };
    message = text;
    const done = traces[kind]
      ? state.passed.length === traces[kind].length && (kind !== 'i01' && kind !== 'i08' || state.revealed.length === traces[kind].length)
      : kind === 'i05' ? state.passed.includes('skip') && state.passed.some(id => id.startsWith('&&')
          && state.passed.some(other => other.startsWith('||') && other.slice(2) !== id.slice(2)))
        : state.passed.length === 2;
    update({ simulation: state, completedAt: done ? new Date().toISOString() : undefined },
      result && { ...result, id: Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join(''), at: new Date().toISOString() });
    draw();
  }
  function predict(answer, expected, key, explanation, extra = []) {
    const passed = answer === expected;
    change({ activePrediction: passed ? key : null, passed: passed ? [...new Set([...state.passed, key, ...extra])] : state.passed },
      (passed ? 'Correct.' : 'Incorrect.') + ' Expected: ' + expected + '. ' + explanation,
      { selected: answer, passed });
  }
  function select(label, values, selected, onChange) {
    const wrapper = element('label', label);
    const field = element('select');
    values.forEach(value => field.add(new Option(value)));
    field.value = selected;
    field.addEventListener('change', () => onChange(field.value));
    wrapper.append(field);
    controls.append(wrapper);
  }
  function choices(prompt, options, action) {
    const question = element('fieldset');
    question.append(element('legend', prompt), ...options.map(option => button(option, () => action(option))));
    controls.append(question);
  }
  function choiceInput(prompt, expected, key, explanation) {
    const form = element('form');
    const label = element('label', prompt);
    const input = element('input');
    input.type = 'number';
    input.required = true;
    label.append(input);
    const submit = element('button', 'Check prediction');
    form.append(label, submit);
    form.addEventListener('submit', event => {
      event.preventDefault();
      predict(String(input.valueAsNumber), String(expected), key, explanation);
      form.querySelector('input')?.focus();
    });
    controls.append(form);
  }
  function draw() {
    const focused = document.activeElement;
    const focusIndex = [...controls.querySelectorAll('button, input, select')].indexOf(focused);
    controls.replaceChildren();
    let output;
    if (traces[kind]) {
      const variants = traces[kind];
      const trace = variants[state.variant];
      if (variants.length > 1) select('Example', variants.map(item => item.label), trace.label,
        value => change({ variant: variants.findIndex(item => item.label === value), step: 0, activePrediction: null }));
      choices(trace.prompt, trace.choices, value => predict(value, trace.choices[trace.answer], state.variant, trace.explanation));
      const previous = button('Previous', () => change({ step: state.step - 1 }));
      previous.disabled = state.step === 0;
      const next = button('Step', () => {
        const step = state.step + 1;
        change({ step, revealed: step === trace.steps.length - 1 ? [...new Set([...state.revealed, state.variant])] : state.revealed });
      });
      const revealAt = kind === 'i03' ? 2 : trace.steps.length - 1;
      next.disabled = state.step === trace.steps.length - 1 || (state.step + 1 >= revealAt && state.activePrediction !== state.variant && !(state.activePrediction === null && state.step >= revealAt));
      controls.append(previous, next);
      if (kind === 'i01' && state.step === 5) controls.append(button('Recalculate total', () => change({ recalculated: true })));
      output = 'Step ' + state.step + '\n' + trace.steps[state.step]
        + (kind === 'i01' && state.recalculated ? '\nRecalculated total: 100. Existing output: 60.' : '');
    } else if (kind === 'i02') {
      select('Interpretation', ['Unsigned', 'Signed'], state.signed ? 'Signed' : 'Unsigned', value => change({ signed: value === 'Signed' }));
      const terms = [];
      let total = 0;
      for (let bit = 7; bit >= 0; bit--) {
        const on = Boolean(state.bits & (1 << bit));
        const toggle = button('Bit ' + bit + ': ' + Number(on), () => change({ bits: state.bits ^ (1 << bit) }));
        toggle.setAttribute('aria-pressed', String(on));
        controls.append(toggle);
        const weight = bit === 7 && state.signed ? -128 : 2 ** bit;
        terms.push(bit + ' | ' + weight + ' | ' + Number(on) + ' | ' + (on ? weight : 0));
        total += on ? weight : 0;
      }
      choiceInput('Predict 11111111 as signed', -1, 'signed', 'The leftmost bit contributes −128.');
      choiceInput('Predict 11111111 as unsigned', 255, 'unsigned', 'All bit weights are positive.');
      output = 'Position | Weight | Bit | Contribution\n' + terms.join('\n') + '\nSum: ' + total;
    } else if (kind === 'i05') {
      controls.append(button('A: ' + state.a, () => change({ a: !state.a })), button('B: ' + state.b, () => change({ b: !state.b })));
      select('Operator', ['&&', '||', '^', '&', '|', '!'], state.operator, operator => change({ operator }));
      const { a, b, operator } = state;
      const value = ({ '&&': a && b, '||': a || b, '^': a !== b, '&': a && b, '|': a || b, '!': !a })[operator];
      const skipped = operator === '&&' && !a || operator === '||' && a;
      const explanation = operator === '!' ? 'Only A is used.' : skipped ? 'B is skipped by short-circuit evaluation.' : 'Both operands are evaluated.';
      choices('Predict the result', ['true', 'false'], predicted => predict(predicted, String(value), operator + (operator === '&&' || operator === '||' ? Number(a) + ':' + Number(b) : ''), explanation, skipped ? ['skip'] : []));
      output = (operator === '!' ? '!' + a : a + ' ' + operator + ' ' + b) + (message ? '\n' + message : '');
    } else {
      select('Width', ['Four bits', '32-bit signed'], state.wide ? '32-bit signed' : 'Four bits', value => change({ wide: value === '32-bit signed' }));
      if (state.wide) {
        select('Value', ['5', '-8'], String(state.wideValue ?? 5), value => change({ wideValue: Number(value) }));
        select('Operator', ['~', '<<', '>>', '>>>'], state.shiftOperator, shiftOperator => change({ shiftOperator }));
        select('Shift distance', Array.from({ length: 32 }, (_, i) => String(i)), String(state.distance), value => change({ distance: Number(value) }));
        const value = state.wideValue ?? 5;
        const { distance } = state;
        const result = ({ '~': ~value, '<<': value << distance, '>>': value >> distance, '>>>': value >>> distance })[state.shiftOperator] | 0;
        const bits = number => (number >>> 0).toString(2).padStart(32, '0');
        output = 'Input:  ' + bits(value) + '\nResult: ' + bits(result) + '\nSigned decimal: ' + result;
      } else {
        const values = Array.from({ length: 16 }, (_, i) => String(i));
        select('A', values, String(state.left), value => change({ left: Number(value) }));
        select('B', values, String(state.right), value => change({ right: Number(value) }));
        select('Operator', ['&', '|', '^'], state.bitOperator, bitOperator => change({ bitOperator }));
        const { left, right } = state;
        const result = ({ '&': left & right, '|': left | right, '^': left ^ right })[state.bitOperator];
        const bits = value => value.toString(2).padStart(4, '0');
        const rule = ({ '&': 'Both bits must be 1.', '|': 'At least one bit must be 1.', '^': 'The bits must differ.' })[state.bitOperator];
        output = 'A: ' + bits(left) + '\nB: ' + bits(right) + '\nResult: ' + bits(result) + ' (' + result + ')\n' + rule;
      }
      choiceInput('Predict 6 & 3', 2, 'and', 'AND keeps shared set bits.');
      choiceInput('Predict 6 ^ 3', 5, 'xor', 'XOR keeps differing bits.');
    }
    controls.append(button('Reset', () => change({ ...initial, recalculated: false, wideValue: 5 })));
    display.firstChild.textContent = output;
    status.textContent = message || output;
    const target = controls.querySelectorAll('button, input, select')[focusIndex];
    if (target) (target.disabled ? controls.querySelector('button:not(:disabled)') : target)?.focus();
  }
  node.append(element('p', block.instructions), element('p', 'Teaching simulation'), display, controls, status);
  draw();
}
