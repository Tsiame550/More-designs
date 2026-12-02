import { mountFactorialVisual } from './factorial-visual.js';

// Bounded examples for teaching Java semantics. The browser never executes learner source.
function factorialTrace(n) {
  const steps = ['main prepares factorial(' + n + ')'];
  const snapshots = [];
  let frames = [];
  function capture(line, returnValue, finalResult) {
    snapshots.push({ n, frames: [...frames], line, returnValue, finalResult });
  }
  capture();
  for (let frame = n; frame >= 0; frame--) {
    frames.push(frame);
    capture(frame === 0 ? 1 : 4);
    steps.push(frame === 0 ? 'Push factorial(0) · base case returns 1'
      : 'Push factorial(' + frame + ') · waiting for ' + frame + ' × factorial(' + (frame - 1) + ')');
  }
  let result = 1;
  for (let frame = 0; frame <= n; frame++) {
    const child = result;
    if (frame) result *= frame;
    frames.pop();
    capture(frame === 0 ? 2 : 4, frame ? frame + ' × ' + child + ' = ' + result : '1',
      frame === n ? 'factorial(' + n + ') = ' + result : undefined);
    steps.push('Pop factorial(' + frame + ') · return ' + result);
  }
  return { expected: String(result), steps, snapshots, explanation: 'The base case returns 1. Each waiting frame multiplies by its own n.' };
}

function fibonacciTrace() {
  const steps = ['main prepares fib(4)'];
  let count = 0;
  function visit(n, depth) {
    count++;
    const indent = '  '.repeat(depth);
    steps.push(indent + 'Call fib(' + n + ')' + (n === 2 ? ' · repeated subproblem' : ''));
    const result = n < 2 ? n : visit(n - 1, depth + 1) + visit(n - 2, depth + 1);
    steps.push(indent + 'Return ' + result + ' from fib(' + n + ')');
    return result;
  }
  const result = visit(4, 0);
  steps.push(count + ' calls · result ' + result);
  return { expected: '2', steps, explanation: 'fib(2) runs once under fib(3) and once as the other child of fib(4).' };
}

const examples = {
  i01: {
    prompt: 'What does add(4, 6) return?',
    build: () => ({
      expected: '10', explanation: 'The copied parameter values are added and returned.',
      steps: ['main prepares the call', 'Evaluate arguments 4 and 6', 'Push add frame: a = 4, b = 6',
        'Compute a + b = 10', 'Return 10 and pop add frame', 'main assigns total = 10', 'Print 10'],
    }),
  },
  i02: {
    numbers: [['x', -100, 100, 7]], prompt: 'What is x after change(x)?',
    build: x => ({
      expected: String(x), explanation: 'n receives a copy. Changes to n do not change x.',
      steps: ['main: x = ' + x, 'Copy x to parameter n. x = ' + x + ' · n = ' + x,
        'Assign n = 99. x = ' + x, 'Print n: 99', 'Return. n is out of scope.', 'Print x: ' + x],
    }),
  },
  i03: { numbers: [['n', 0, 6, 3]], prompt: 'What does factorial(n) return?', build: factorialTrace },
  i04: { prompt: 'How many times is fib(2) called while computing fib(4)?', build: fibonacciTrace },
  i05: {
    numbers: [['Start', 0, 4, 1], ['End', 0, 4, 3]], prompt: 'What text is selected? Write empty if no characters are selected.',
    build: (start, end) => ({
      expected: 'JAVA'.slice(start, end) || 'empty', explanation: 'Start is included and end is excluded.',
      steps: ['0: J · 1: A · 2: V · 3: A', 'Include positions from ' + start + ' to ' + end + ' (exclusive)',
        'Result: ' + ('JAVA'.slice(start, end) || '(empty string)')],
    }),
  },
  i06: {
    selects: [['b', ['new String("Java")', 'same reference as a', 'new String("Python")']]],
    prompt: 'What do == and equals return, in that order? Separate them with a comma.',
    build: selected => {
      const same = selected === 'same reference as a';
      const equals = selected !== 'new String("Python")';
      return {
        expected: same + ', ' + equals,
        explanation: '== compares references. equals compares String contents.',
        steps: ['a points to a String containing Java. b uses ' + selected,
          'Compare references: ' + (same ? 'same object' : 'different objects'),
          'Compare contents: ' + (equals ? 'equal' : 'different'), '== → ' + same + ' · equals → ' + equals],
      };
    },
  },
  i07: {
    prompt: 'What text is in the snapshot after appending 1, 2 and 3?',
    build: () => ({
      expected: '123', explanation: 'Each append extends the builder. The String snapshot keeps its original text.',
      steps: ['Builder is empty', 'Builder: 1', 'Builder: 12', 'Builder: 123', 'Builder: 123 · String snapshot: 123',
        'Builder: 1234 · String snapshot: 123'],
    }),
  },
  i08: {
    selects: [['Pattern', ['[A-Z]{2}-[0-9]{3}', '[0-9]{3}']], ['Text', ['AB-123', '123', '12a', 'ab-123', 'AB-1234', '(empty)']]],
    prompt: 'Does the entire text match? Enter true or false.',
    build: (pattern, text) => {
      const matches = (pattern === '[0-9]{3}' ? /^[0-9]{3}$/ : /^[A-Z]{2}-[0-9]{3}$/).test(text === '(empty)' ? '' : text);
      return {
        expected: String(matches), explanation: 'The entire text must match the exact pattern and character count.',
        steps: ['Pattern: ' + pattern + ' · Text: ' + text, 'Whole-string match: ' + matches],
      };
    },
  },
};

export function renderMethodsStrings(block, { saved, update }, node, { element, button, code }) {
  const example = examples[block.simulation];
  const initial = [...(example.numbers || []).map(([, , , value]) => value),
    ...(example.selects || []).map(([, values]) => values[0])];
  let state = { values: initial, index: 0, passed: false, ...saved.simulation };
  const options = element('div');
  options.className = 'learning-controls';
  const output = code('');
  const visual = block.simulation === 'i03' ? mountFactorialVisual(element) : null;
  const status = element('p');
  status.setAttribute('role', 'status');
  const form = element('form');
  const label = element('label', example.prompt);
  const input = element('input');
  input.type = 'text';
  input.required = true;
  label.append(input);
  const check = element('button', 'Check prediction');
  form.append(label, check);
  const previous = button('Previous', () => save({ index: state.index - 1 }));
  const next = button('Next step', () => save({ index: state.index + 1 }));
  let trace;
  const fields = [];

  function save(patch, attempt, feedback, complete = false) {
    state = { ...state, ...patch };
    update({ simulation: state, completedAt: complete ? new Date().toISOString() : undefined }, attempt);
    draw(feedback);
  }
  function draw(feedback) {
    trace = example.build(...state.values);
    previous.disabled = state.index === 0;
    next.disabled = !state.passed || state.index >= trace.steps.length - 1;
    output.firstChild.textContent = trace.steps[state.index];
    if (visual) visual.render(trace.snapshots[state.index]);
    status.textContent = feedback || 'Step ' + state.index + ' of ' + (trace.steps.length - 1) + '. ' + trace.steps[state.index];
  }
  function resetTrace(values) {
    input.value = '';
    save({ values, index: 0, passed: false });
  }
  function addField(name, field, index, convert) {
    const label = element('label', name);
    field.value = state.values[index];
    field.addEventListener('change', () => {
      if (!field.reportValidity()) return;
      const values = [...state.values];
      values[index] = convert(field);
      if (block.simulation === 'i05' && values[0] > values[1]) {
        values[1 - index] = values[index];
        fields[1 - index].value = values[index];
      }
      resetTrace(values);
    });
    label.append(field);
    options.append(label);
    fields.push(field);
  }
  for (const [name, min, max] of example.numbers || []) {
    const field = element('input');
    field.type = 'number';
    field.min = min;
    field.max = max;
    field.required = true;
    addField(name, field, fields.length, field => field.valueAsNumber);
  }
  for (const [name, choices] of example.selects || []) {
    const field = element('select');
    choices.forEach(value => field.add(new Option(value)));
    addField(name, field, fields.length, field => field.value);
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const normalize = value => value.trim().replace(/\s*,\s*/g, ',');
    const selected = input.value;
    const passed = normalize(selected) === normalize(trace.expected);
    const id = Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('');
    save({ passed, index: 0 }, { id, selected, passed, at: new Date().toISOString() },
      (passed ? 'Correct.' : 'Incorrect.') + ' You entered ' + selected + '. Expected: ' + trace.expected + '. '
      + trace.explanation + ' Score: ' + Number(passed) + ' / 1.', passed);
  });
  node.append(element('p', block.instructions), element('p', 'Teaching simulation'), options, form, ...(visual ? [visual.root] : []), output,
    previous, next, button('Reset', () => {
      fields.forEach((field, index) => { field.value = initial[index]; });
      resetTrace(initial);
    }), status);
  draw();
}
