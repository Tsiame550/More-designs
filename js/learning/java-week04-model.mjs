export const defaults = [
  {},
  { x: 7 },
  { n: 3 },
  {},
  { start: 1, end: 3 },
  { mode: 'equal' },
  {},
  { pattern: '[A-Z]{2}-[0-9]{3}', text: 'AB-123' },
];

export const patterns = ['[0-9]{3}', '[A-Z]{2}-[0-9]{3}'];
export const samples = ['123', '12a', 'AB-123', 'ab-123', 'AB-1234', ''];
const regexResult = ({ pattern, text }) =>
  String(pattern === patterns[0] ? /^[0-9]{3}$/.test(text) : /^[A-Z]{2}-[0-9]{3}$/.test(text));
// Pure bounded snapshots: no JVM, eval, or arbitrary regex input.
export function trace(i, c) {
  let t = [],
    out = [];
  const add = (note, extra = {}) => t.push({ note, out: [...out], ...extra });
  if (i === 0) {
    add('Ready in main; total has not been assigned.', { line: 0 });
    add('Evaluate arguments 4 and 6.', { line: 0, args: '4, 6' });
    add('Create the add frame with copied parameters.', { line: 2, args: '4, 6', frame: true });
    add('Compute a + b = 10.', { line: 2, frame: true, result: 10 });
    add('Return 10 and remove the add frame.', { line: 2, result: 10 });
    add('Assign the returned value to total.', { line: 0, result: 10, total: 10 });
    out.push('10');
    add('Print total.', { line: 1, total: 10, result: 10 });
  }
  if (i === 1) {
    add('main has x; change has not been called.', { line: 0, x: c.x });
    add('Copy x into a new parameter n.', { line: 1, x: c.x, n: c.x });
    add('Assign 99 to n, not x.', { line: 3, x: c.x, n: 99 });
    out.push('99');
    add('Print n in change.', { line: 4, x: c.x, n: 99 });
    add('Return from change; n is no longer active.', { line: 1, x: c.x });
    out.push(String(c.x));
    add('Print the original x.', { line: 2, x: c.x });
  }
  if (i === 2) {
    let stack = [],
      value;
    add('Ready to call factorial(' + c.n + ').', { stack: [] });
    for (let n = c.n; n >= 0; n--) {
      stack.push(n);
      add(n === 0 ? 'Base case: return 1.' : `Call factorial(${n}); wait for factorial(${n - 1}).`, {
        stack: [...stack],
        line: n === 0 ? 0 : 1,
      });
    }
    while (stack.length) {
      let n = stack.pop();
      value = n === 0 ? 1 : n * value;
      add(`factorial(${n}) returns ${value}; remove its frame.`, {
        stack: [...stack],
        returned: value,
        line: n === 0 ? 0 : 1,
      });
    }
    out.push(String(value));
    add('Caller prints ' + value + '.', { stack: [], returned: value });
  }
  if (i === 3) {
    let nodes = [],
      active = null;
    const snap = (note) =>
      add(note, {
        nodes: nodes.map((n) => ({ ...n })),
        active,
        calls: nodes.length,
        twos: nodes.filter((n) => n.n === 2).length,
      });
    snap('Ready to call fib(4).');
    function visit(n, id, parent, depth) {
      nodes.push({ n, id, parent, depth });
      active = id;
      snap('Call fib(' + n + ').');
      let result = n <= 1 ? n : visit(n - 1, id + 'L', id, depth + 1) + visit(n - 2, id + 'R', id, depth + 1);
      nodes.find((x) => x.id === id).result = result;
      active = id;
      snap(`Return ${result} from fib(${n}).`);
      return result;
    }
    let result = visit(4, 'root', null, 0);
    active = null;
    out.push(String(result));
    snap('Finished: 9 calls, including two calls to fib(2).');
  }
  if (i === 4) {
    add('Choose valid start and end boundaries. Predict the returned text.', { revealed: false });
    let result = 'JAVA'.substring(c.start, c.end);
    out.push(result || '(empty String)');
    add(`Return ${JSON.stringify(result)}; length ${result.length}.`, { revealed: true, result });
  }
  if (i === 5) {
    add('Observe the two reference variables. Predict both comparisons.', { revealed: false });
    out.push(String(c.mode === 'same'), String(c.mode !== 'other'));
    add('Compare identity first, then text contents.', {
      revealed: true,
      identity: c.mode === 'same',
      equal: c.mode !== 'other',
    });
  }
  if (i === 6) {
    add('Create an empty mutable builder.', { builder: '', line: 0 });
    for (let n = 1; n <= 3; n++)
      add('Append ' + n + ' to the same builder.', { builder: '123'.slice(0, n), line: n });
    add('Create a separate immutable String snapshot.', { builder: '123', snapshot: '123', line: 4 });
    add('Append 4; snapshot does not change.', { builder: '1234', snapshot: '123', line: 5 });
    out.push('123', '1234');
    add('Print snapshot, then builder.', { builder: '1234', snapshot: '123', line: 6 });
  }
  if (i === 7) {
    add('Predict whether the entire input matches the selected pattern.', { revealed: false });
    let result = regexResult(c);
    out.push(result);
    add('matches() checks the whole text: ' + result + '.', { revealed: true, result });
  }
  return t;
}

const bounds = (min, max) => Array.from({ length: max - min + 1 }, (_, i) => i + min);
const choices = [
  {},
  { x: bounds(-100, 100) },
  { n: bounds(0, 6) },
  {},
  { start: bounds(0, 4), end: bounds(0, 4) },
  { mode: ['same', 'equal', 'other'] },
  {},
  { pattern: patterns, text: samples },
];

export class Experiment {
  constructor(i, key, snapshot) {
    this.i = i;
    this.key = key;
    this.s = snapshot?.state || { config: { ...defaults[i] }, step: 0 };
    this.passed = Boolean(snapshot?.passed);
    this.feedback = snapshot?.feedback || null;
  }
  complete() {
    return this.passed;
  }
  apply(action, value) {
    const { i, s } = this;
    if (action.startsWith('field:')) {
      const field = action.slice(6);
      if (!Object.hasOwn(choices[i], field)) return false;
      const selected = choices[i][field].find((option) => String(option) === value);
      if (selected === undefined) return false;
      s.config[field] = selected;
      if (field === 'start') s.config.end = Math.max(s.config.end, selected);
      if (field === 'end') s.config.start = Math.min(s.config.start, selected);
    } else if (action === 'check') {
      let answers;
      try {
        answers = JSON.parse(value);
      } catch {
        return false;
      }
      if (
        !Array.isArray(answers) ||
        answers.length !== 1 ||
        typeof answers[0] !== 'string' ||
        (!answers[0] && i !== 4) ||
        this.feedback
      )
        return false;
      const submitted = answers[0];
      const canonical = Object.entries(defaults[i]).every(([field, initial]) => s.config[field] === initial);
      let expected = this.key.answer;
      let why = this.key.feedback;
      if (!canonical) {
        const output = trace(i, s.config).at(-1).out;
        expected =
          i === 4
            ? 'JAVA'.substring(s.config.start, s.config.end)
            : i === 5
              ? output.join(', ')
              : output.at(-1);
        why = {
          1: 'The method changes its own copy. The caller keeps the original x.',
          2: 'The base case returns 1. Each waiting call multiplies by its returned child value.',
          4: 'Start is included and end is excluded. Equal bounds return the empty String.',
          5: 'Identity compares references. equals compares the text contents.',
          7: 'The entire sample must match the selected pattern.',
        }[i];
      }
      const normalize = (string) =>
        string
          .trim()
          .replace(/\s*,\s*/g, ',')
          .toLowerCase();
      this.passed = i === 4 ? submitted === expected : normalize(submitted) === normalize(expected);
      this.feedback = { ok: this.passed, earned: Number(this.passed), possible: 1, submitted, expected, why };
      return true;
    } else if (value) return false;
    else if (action === 'next' && this.passed && s.step < trace(i, s.config).length - 1) {
      s.step++;
      return true;
    } else if (action === 'prev' && s.step > 0) {
      s.step--;
      return true;
    } else if (action === 'reset') s.config = { ...defaults[i] };
    else if (action !== 'retry') return false;
    s.step = 0;
    this.passed = false;
    this.feedback = null;
    return true;
  }
}
