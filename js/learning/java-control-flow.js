// These traces model fixed Java examples and never run learner source.
const after = output => 'Output: ' + (output || '(empty)');
const decision = mark => ['Condition untested', 'mark >= 50 → ' + (mark >= 50),
  after(mark >= 50 ? 'Pass' : 'Try again'), after((mark >= 50 ? 'Pass' : 'Try again') + '\nFinished')];

function ordered(mark, swapped) {
  const trace = ['Start with mark ' + mark];
  const tests = [
    ['Outside 0–100', mark < 0 || mark > 100, 'Invalid'],
    ...(swapped ? [['mark >= 50', mark >= 50, 'Pass'], ['mark >= 80', mark >= 80, 'Distinction']]
      : [['mark >= 80', mark >= 80, 'Distinction'], ['mark >= 50', mark >= 50, 'Pass']]),
  ];
  for (const [index, [label, matches, result]] of tests.entries()) {
    trace.push(label + ' → ' + matches);
    if (matches) return [...trace, after(result) + '\nRemaining branches skipped: ' + (tests.length - index - 1) + ' plus fallback.'];
  }
  return [...trace, after('Retry')];
}

function switchTrace(selection, noBreak) {
  const choice = Number(selection);
  const output = choice === 1 ? 'Balance' : choice === 2 ? 'Deposit' : 'Unknown choice';
  const steps = ['Selector: ' + choice, 'Matched ' + (choice === 9 ? 'default' : 'case ' + choice), after(output)];
  if (choice === 2 && noBreak) steps.push('No break. Continue into default.\n' + after('Deposit\nUnknown choice'));
  else steps.push('End of switch.\n' + after(output));
  return steps;
}

function pattern(value) {
  const table = {
    Java: ['case null: no match', 'String guard isEmpty(): false', 'String text: text = Java', 'Text: Java'],
    'Empty String': ['case null: no match', 'String guard isEmpty(): true', 'Empty text'],
    null: ['case null: match. String guard skipped.', 'Missing'],
    'Integer 42': ['case null: no match', 'String patterns: no match', 'Integer value: value = 42', 'Integer: 42'],
    'Double 2.5': ['case null: no match', 'String and Integer patterns: no match', 'Other'],
  };
  return ['Selector: ' + value, ...table[value]];
}

function forTrace() {
  const steps = ['i uninitialized\n' + after(''), 'Initialize i = 1\n' + after('')];
  const output = [];
  for (let i = 1; i <= 4; i++) {
    steps.push('Test: ' + i + ' <= 3 → ' + (i <= 3) + '\n' + after(output.join('\n')));
    if (i === 4) break;
    output.push(i);
    steps.push('Print ' + i + '\n' + after(output.join('\n')), 'Update i = ' + (i + 1) + '\n' + after(output.join('\n')));
  }
  return [...steps, 'Finish at i = 4\n' + after(output.join('\n'))];
}

function grid(triangle) {
  const rows = triangle ? 4 : 3;
  const printed = [];
  const steps = ['No cells visited.'];
  for (let row = 1; row <= rows; row++) {
    const width = triangle ? row : 4;
    for (let column = 1; column <= width; column++) {
      steps.push('Visit (' + row + ', ' + column + ') · cell ' + steps.length + '\n'
        + after([...printed, '*'.repeat(column)].join('\n') + (column === width ? '\n' : '')));
    }
    printed.push('*'.repeat(width));
  }
  return steps;
}

function validation(eof) {
  const stream = eof ? ['hello'] : ['hello', '120', '75'];
  const messages = ['Enter an integer', 'Use 0 to 100', 'Accepted: 75'];
  const steps = ['Cursor: 0 · Remaining: ' + stream.join(', ')];
  const output = [];
  stream.forEach((token, index) => {
    steps.push('Inspect token: ' + token, 'Consume: ' + token + ' · Cursor: ' + (index + 1));
    steps.push(index === 0 ? 'Not an integer.' : index === 1 ? 'Integer outside the range.' : 'Integer inside the range.');
    output.push(messages[index]);
    steps.push(after(output.join('\n')));
  });
  return [...steps, eof ? 'End of input. No value accepted.\n' + after(output.join('\n'))
    : 'Accepted. Stop reading.\n' + after(output.join('\n'))];
}

function debug(repaired) {
  const steps = ['Start · total = 0'];
  let total = 0;
  for (let i = 1; i <= (repaired ? 3 : 2); i++) {
    steps.push('Breakpoint · i = ' + i + ' · total before = ' + total);
    total += i;
    steps.push('After total += i · i = ' + i + ' · total = ' + total);
  }
  return [...steps, after(String(total))];
}

const definitions = {
  i01: { number: true, initial: 63, trace: decision, checks: [
    ['Label for 49?', ['Pass', 'Try again'], 1], ['Label for 50?', ['Pass', 'Try again'], 0],
  ], reason: 'The test includes equality.' },
  i02: { inputs: ['90', '49', '50', '79', '80', '101', '-1'], toggle: 'Check >= 50 first',
    trace: ordered, checks: [['Normal label for 90?', ['Distinction', 'Pass'], 0], ['Normal label for 101?', ['Invalid', 'Distinction'], 0]],
    reason: 'The first true branch wins. The range check comes first.' },
  i03: { inputs: ['2', '1', '9'], toggle: 'Remove break after case 2', trace: switchTrace,
    checks: [['Output for 2 without break?', ['Deposit only', 'Deposit then Unknown choice'], 1]],
    reason: 'Without break, execution continues into default.' },
  i04: { inputs: ['Java', 'Empty String', 'null', 'Integer 42', 'Double 2.5'], trace: pattern,
    checks: [['Empty String gives?', ['Empty text', 'Missing'], 0], ['null gives?', ['Empty text', 'Missing'], 1]],
    reason: 'The guard handles the empty string. The null case handles null before any string guard.' },
  i05: { trace: forTrace, checks: [['Printed sequence?', ['1, 2, 3', '1, 2, 3, 4'], 0], ['First failed counter?', ['3', '4'], 1]],
    reason: 'The loop tests the condition before executing its body.' },
  i06: { toggle: 'Use do-while', trace: (_, post) => post
    ? ['Initialize n = 0', after('0'), 'Increment n to 1', '1 < 0 → false', 'Exit.\n' + after('0')]
    : ['Initialize n = 0', '0 < 0 → false', 'Exit.\n' + after('')],
    checks: [['Output from while?', ['No output', '0'], 0], ['Output from do-while?', ['No output', '0'], 1]],
    reason: 'A do-while tests after its body.' },
  i07: { toggle: 'Use a four-row triangle', trace: (_, triangle) => grid(triangle),
    checks: [['Visits in a 3 × 4 rectangle?', ['12', '10'], 0], ['Stars in triangle row 3?', ['3', '4'], 0]],
    reason: 'The inner loop runs once per cell. Its limit is the row number in the triangle.' },
  i08: { toggle: 'Finish input after hello', trace: (_, eof) => validation(eof),
    checks: [['What does the full stream print?', ['Enter an integer → Use 0 to 100 → Accepted: 75', 'Accepted: 120'], 0]],
    reason: 'Consume invalid tokens, reject out-of-range values, and stop on a valid value or end of input.' },
  i09: { toggle: 'Use repaired condition i <= 3', trace: (_, repaired) => debug(repaired),
    checks: [['Original total?', ['3', '6'], 0], ['Repaired total?', ['3', '6'], 1]],
    reason: 'The repaired bound includes the iteration at i = 3.' },
};

export function renderControlFlow(block, { saved, update }, node, { element, button, code }) {
  const definition = definitions[block.simulation];
  const initial = { input: definition.initial ?? definition.inputs?.[0], alternate: false, step: 0, passed: [] };
  let state = { ...initial, ...saved.simulation };
  const status = element('p');
  status.setAttribute('role', 'status');
  const output = code('');
  const controls = element('div');
  controls.className = 'learning-controls';
  let steps;
  const previous = button('Previous', () => change({ step: state.step - 1 }));
  const next = button('Next step', () => change({ step: state.step + 1 }));
  const resume = button('Resume', () => {
    const next = steps.findIndex((line, index) => index > state.step && (line.startsWith('Breakpoint') || line.startsWith('Output')));
    if (next >= 0) change({ step: next });
  });
  function change(patch, message, attempt) {
    state = { ...state, ...patch };
    update({ simulation: state, completedAt: state.passed.length === definition.checks.length ? new Date().toISOString() : undefined }, attempt);
    draw(message);
  }
  function draw(message) {
    steps = definition.trace(state.input, state.alternate);
    previous.disabled = state.step <= 0;
    const answerNeeded = state.passed.length < definition.checks.length;
    next.disabled = state.step >= steps.length - 1 || answerNeeded;
    resume.disabled = next.disabled;
    output.firstChild.textContent = steps[state.step];
    status.textContent = message ? message + ' Predictions correct: ' + state.passed.length + ' / ' + definition.checks.length + '.' : (answerNeeded ? 'Answer each prediction correctly to start the trace.' : 'Step ' + state.step + ' of ' + (steps.length - 1) + '. ' + steps[state.step]);
  }
  const label = element('label', 'Example value');
  let input;
  if (definition.number) {
    input = element('input');
    input.type = 'number';
    input.min = 0;
    input.max = 100;
    input.required = true;
    input.value = state.input;
    input.addEventListener('change', () => {
      if (!input.reportValidity()) return;
      change({ input: input.valueAsNumber, step: 0 });
    });
  } else if (definition.inputs) {
    input = element('select');
    for (const value of definition.inputs) input.add(new Option(value));
    input.value = state.input;
    input.addEventListener('change', () => change({ input: input.value, step: 0 }));
  }
  if (input) {
    label.append(input);
    controls.append(label);
  }
  let toggle;
  if (definition.toggle) {
    const label = element('label', definition.toggle);
    toggle = element('input');
    toggle.type = 'checkbox';
    toggle.checked = state.alternate;
    toggle.addEventListener('change', () => change({ alternate: toggle.checked, step: 0 }));
    label.prepend(toggle);
    controls.append(label);
  }
  controls.append(previous, next);
  if (block.simulation === 'i09') controls.append(resume);
  controls.append(button('Reset', () => {
    if (input) input.value = initial.input;
    if (toggle) toggle.checked = false;
    change(initial);
  }));

  node.append(element('p', block.instructions), element('p', 'Teaching simulation'));
  for (const [index, [prompt, options, correct]] of definition.checks.entries()) {
    const group = element('fieldset');
    group.append(element('legend', prompt));
    for (const [option, value] of options.entries()) {
      group.append(button(value, () => {
        const passed = option === correct;
        const correctAnswer = options[correct];
        const id = Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('');
        change({ passed: passed ? [...new Set([...state.passed, index])] : state.passed },
          (passed ? 'Correct.' : 'Incorrect.') + ' You chose ' + value + '. Expected: ' + correctAnswer + '. ' + definition.reason,
          { id, selected: value, passed, at: new Date().toISOString() });
      }));
    }
    node.append(group);
  }
  node.append(controls, output, status);
  draw();
}
