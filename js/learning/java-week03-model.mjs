const defaults = [
  { mark: 63 },
  { mark: 90, swapped: false },
  { choice: 2, stop: true },
  { item: 'Java' },
  {},
  { mode: 'while' },
  { shape: 'rectangle' },
  { eof: false },
  { fixed: false },
];
const snap = (note, out = [], extra = {}) => ({ note, out, ...extra });
export function trace(i, c) {
  let t = [],
    o = [];
  const add = (note, extra = {}) => t.push(snap(note, [...o], extra));
  if (i === 0) {
    let pass = c.mark >= 50;
    add('Ready: condition not tested');
    add('Evaluate mark >= 50: ' + pass, { condition: String(pass) });
    o.push(pass ? 'Pass' : 'Try again');
    add('Execute selected branch', { condition: String(pass), selected: o[0] });
    o.push('Finished');
    add('Continue after if/else', { condition: String(pass), selected: o[0] });
  }
  if (i === 1) {
    let checks = [
      ['mark < 0 || mark > 100', c.mark < 0 || c.mark > 100, 'Invalid'],
      ...(c.swapped
        ? [
            ['mark >= 50', c.mark >= 50, 'Pass'],
            ['mark >= 80', c.mark >= 80, 'Distinction'],
          ]
        : [
            ['mark >= 80', c.mark >= 80, 'Distinction'],
            ['mark >= 50', c.mark >= 50, 'Pass'],
          ]),
      ['else', true, 'Retry'],
    ];
    let states = checks.map(() => 'Untested');
    add('Ready', { checks, states: [...states] });
    for (let j = 0; j < checks.length; j++) {
      states[j] = checks[j][1] ? 'True' : 'False';
      add('Check ' + checks[j][0], { checks, states: [...states] });
      if (checks[j][1]) {
        states = states.map((v, k) => (k > j ? 'Skipped' : v));
        o.push(checks[j][2]);
        add('First match wins', { checks, states: [...states], selected: o[0] });
        break;
      }
    }
  }
  if (i === 2) {
    add('Evaluate selector: ' + c.choice);
    let label = c.choice === 1 ? 'Balance' : c.choice === 2 ? 'Deposit' : 'Unknown choice';
    add('Match ' + (c.choice === 9 ? 'default' : 'case ' + c.choice), {
      active: c.choice === 9 ? 'default' : String(c.choice),
    });
    o.push(label);
    add('Print ' + label, { active: c.choice === 9 ? 'default' : String(c.choice) });
    if (c.choice === 2 && !c.stop) {
      add('No break: fall through to default', { active: 'default' });
      o.push('Unknown choice');
      add('Print default', { active: 'default' });
    }
    add(c.choice === 1 || (c.choice === 2 && c.stop) ? 'break exits switch' : 'Switch ends');
  }
  if (i === 3) {
    let checks = [
      'case null',
      'case String s when s.isEmpty()',
      'case String s',
      'case Integer n',
      'default',
    ];
    let j =
      c.item === 'null'
        ? 0
        : c.item === 'empty String'
          ? 1
          : c.item === 'Java'
            ? 2
            : c.item === 'Integer 42'
              ? 3
              : 4;
    add('Ready: inspect selector');
    for (let k = 0; k <= j; k++) {
      add(checks[k] + (k === j ? ' matches' : ' does not match'), {
        active: k,
        bound:
          k === j && j === 1
            ? 's = ""'
            : k === j && j === 2
              ? 's = "Java"'
              : k === j && j === 3
                ? 'n = 42'
                : null,
      });
    }
    o.push(['Missing', 'Empty text', 'Text: Java', 'Integer: 42', 'Other'][j]);
    add('Return selected expression', { active: j });
  }
  if (i === 4) {
    add('Ready', { counter: '—', condition: 'Not evaluated', active: -1 });
    add('Initialize i', { counter: 1, condition: 'Not evaluated', active: 0 });
    for (let n = 1; n <= 4; n++) {
      add('Test i <= 3', { counter: n, condition: String(n <= 3), active: 1 });
      if (n === 4) break;
      o.push(String(n));
      add('Print i', { counter: n, condition: 'true', active: 2 });
      add('Increment i', { counter: n + 1, condition: 'Not evaluated', active: 3 });
    }
    add('Finished; counter left scope', { counter: 4, condition: 'false', active: -1 });
  }
  if (i === 5) {
    add('Ready', { counter: '—' });
    add('Initialize n=0', { counter: 0 });
    if (c.mode === 'do-while') {
      o.push('0');
      add('Execute body: print n', { counter: 0 });
      add('Increment n', { counter: 1 });
    }
    add('Test n < 0: false', { counter: c.mode === 'while' ? 0 : 1, condition: 'false' });
    add('Exit loop', { counter: c.mode === 'while' ? 0 : 1, condition: 'false' });
  }
  if (i === 6) {
    let rows = c.shape === 'rectangle' ? 3 : 4,
      cols = 4,
      visited = [];
    add('Ready', { visited: [], row: '—', col: '—' });
    for (let r = 1; r <= rows; r++) {
      let limit = c.shape === 'rectangle' ? 4 : r;
      for (let k = 1; k <= limit; k++) {
        visited.push([r, k]);
        if (k === 1) o.push('');
        o[o.length - 1] += '*';
        add(`Print star at row ${r}, column ${k}${k === limit ? '; end row with newline' : ''}`, {
          visited: visited.map((v) => [...v]),
          row: r,
          col: k,
        });
      }
    }
  }
  if (i === 7) {
    let tokens = c.eof ? ['hello'] : ['hello', '120', '75'];
    add('Ready', { cursor: 0, accepted: false });
    for (let j = 0; j < tokens.length; j++) {
      let v = tokens[j];
      add('Inspect token ' + v, { cursor: j, accepted: false });
      add('Consume ' + v, { cursor: j + 1, accepted: false });
      let ok = v === '75';
      add(v === 'hello' ? 'Not an integer' : ok ? 'Integer inside range' : 'Integer outside range', {
        cursor: j + 1,
        accepted: false,
      });
      o.push(v === 'hello' ? 'Enter an integer' : ok ? 'Accepted: 75' : 'Use 0 to 100');
      add('Display message', { cursor: j + 1, accepted: ok });
      if (ok) break;
    }
    add(c.eof ? 'End of input: exit without acceptance' : 'Accepted: exit loop', {
      cursor: tokens.length,
      accepted: !c.eof,
    });
  }
  if (i === 8) {
    let total = 0;
    add('Ready', { counter: '—', total: 0, active: 'init' });
    for (let n = 1; n <= (c.fixed ? 3 : 2); n++) {
      add('Paused before total += i', { counter: n, total, active: 'before' });
      total += n;
      add('Step over addition', { counter: n, total, active: 'after' });
    }
    o.push(String(total));
    add('Loop ended; print total', { counter: 'out of scope', total, active: 'print' });
  }
  return t;
}

const choices = [
  { mark: Array.from({ length: 101 }, (_, i) => i) },
  { mark: [49, 50, 79, 80, 90, 101, -1], swapped: [true, false] },
  { choice: [1, 2, 9], stop: [true, false] },
  { item: ['Java', 'empty String', 'null', 'Integer 42', 'Double 2.5'] },
  {},
  { mode: ['while', 'do-while'] },
  { shape: ['rectangle', 'triangle'] },
  { eof: [true, false] },
  { fixed: [true, false] },
];
export class Experiment {
  constructor(i, key, snapshot) {
    this.i = i;
    this.key = key;
    this.s = snapshot?.state || { config: { ...defaults[i] }, step: 0 };
    this.passed = snapshot?.passed || false;
    this.feedback = snapshot?.feedback || null;
  }
  complete() {
    return this.passed;
  }
  apply(action, value) {
    if (typeof value !== 'string') return false;
    const { i, s } = this;
    if (action.startsWith('field:')) {
      const field = action.slice(6);
      if (!Object.hasOwn(choices[i], field)) return false;
      const next = choices[i][field].find((option) => String(option) === value);
      if (next === undefined) return false;
      s.config[field] = next;
      s.step = 0;
    } else if (action === 'check') {
      if (!this.key) return false;
      let answers;
      try {
        answers = JSON.parse(value);
      } catch {
        return false;
      }
      if (
        !Array.isArray(answers) ||
        answers.length !== this.key.expected.length ||
        !answers.every((answer) => typeof answer === 'string' && answer.trim().length > 0)
      )
        return false;
      const normalize = (answer) =>
        answer
          .trim()
          .replace(/\s*([,;])\s*/g, '$1')
          .toLowerCase();
      const results = this.key.expected.map(
        (expected, index) => normalize(answers[index]) === normalize(expected),
      );
      const earned = results.filter(Boolean).length;
      const possible = results.length;
      const ok = earned === possible;
      this.passed ||= ok;
      this.feedback = {
        ok,
        earned,
        possible,
        results,
        submitted: answers,
        expected: this.key.expected,
        why: this.key.feedback,
      };
    } else if (value) return false;
    else if (action === 'retry' || action === 'reset') {
      if (action === 'reset') s.config = { ...defaults[i] };
      s.step = 0;
      this.feedback = null;
    } else if (action === 'prev' && s.step > 0) s.step--;
    else if ((action === 'next' || (action === 'resume' && i === 8)) && this.passed) {
      const steps = trace(i, s.config);
      if (s.step >= steps.length - 1) return false;
      if (action === 'next') s.step++;
      else {
        const next = steps.findIndex(
          (snapshot, index) => index > s.step && ['before', 'print'].includes(snapshot.active),
        );
        s.step = next < 0 ? steps.length - 1 : next;
      }
    } else return false;
    return true;
  }
}
export { defaults };
