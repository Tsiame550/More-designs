const initial = [
  { step: 0, recalc: false },
  { bits: 5, mode: 'unsigned' },
  { type: 'byte', step: 0 },
  { expr: '2+3*4', step: 0 },
  { A: false, B: false, op: '&&' },
  { mode: '4-bit', A: 5, B: 3, op: '&', value: 5, distance: 1, shift: '>>>' },
  { expr: '7/2', step: 0 },
  { consume: true, step: 0, seen: [] },
];
const clone = (x) => JSON.parse(JSON.stringify(x));
const division = {
  '7/2': ['int / int', '3 (int)', '3 (int)'],
  '(double)7/2': ['double / int', '3.5 (double)', '3.5 (double)'],
  '(double)(7/2)': ['int / int', '3 (int)', '3.0 (double)'],
};
const overflow = { byte: [126, 127, -128, -127], int: [2147483646, 2147483647, -2147483648, -2147483647] };
const binary = (v, n) => (v >>> 0).toString(2).padStart(n, '0').slice(-n);
export function bool(A, B, op) {
  return {
    value:
      op === '!' ? !A : op === '&&' || op === '&' ? A && B : op === '||' || op === '|' ? A || B : A !== B,
    right: op !== '!' && !(op === '&&' && !A) && !(op === '||' && A),
  };
}
export function bit(s) {
  if (s.mode === '4-bit') return s.op === '&' ? s.A & s.B : s.op === '|' ? s.A | s.B : s.A ^ s.B;
  return s.shift === '~'
    ? ~s.value
    : s.shift === '<<'
      ? s.value << s.distance
      : s.shift === '>>'
        ? s.value >> s.distance
        : (s.value >>> s.distance) | 0;
}

const ranges = (max) => Array.from({ length: max + 1 }, (_, index) => index);
const choices = [
  {},
  { mode: ['unsigned', 'signed'] },
  { type: ['byte', 'int'] },
  { expr: ['2+3*4', '(2+3)*4'] },
  { A: ['true', 'false'], B: ['true', 'false'], op: ['&&', '||', '^', '&', '|', '!'] },
  {
    mode: ['4-bit', '32-bit'],
    A: ranges(15),
    B: ranges(15),
    op: ['&', '|', '^'],
    value: [5, -8],
    distance: ranges(31),
    shift: ['~', '<<', '>>', '>>>'],
  },
  { expr: Object.keys(division) },
  {},
];
const controls = [
  ['next', 'prev', 'recalc'],
  ['all', ...ranges(7).map((i) => 'bit' + i)],
  ['next', 'prev'],
  ['next', 'prev'],
  ['increment'],
  ['challenge'],
  ['next', 'prev'],
  ['next', 'prev', 'consume'],
];
function matches(actual, expected) {
  const number = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  if (number.test(expected)) return number.test(actual) && Number(actual) === Number(expected);
  const typed = (value) => /^(.+?)\s*(?:\(\s*(int|double)\s*\)|(int|double))$/i.exec(value);
  const a = typed(actual);
  const b = typed(expected);
  if (b)
    return Boolean(
      a &&
        number.test(a[1]) &&
        Number(a[1]) === Number(b[1]) &&
        (a[2] || a[3]).toLowerCase() === (b[2] || b[3]).toLowerCase(),
    );
  return actual.toLowerCase() === expected.toLowerCase();
}
export { binary, division, overflow };
export class Experiment {
  constructor(i, key, snapshot) {
    this.i = i;
    this.key = key;
    this.s = snapshot?.state || clone(initial[i]);
    this.passed = snapshot?.passed || {};
    this.feedback = snapshot?.feedback || null;
  }
  max() {
    return [5, 0, 3, 2, 0, 0, 2, this.s.consume ? 3 : 2][this.i];
  }
  canAdvance() {
    const { i, s, passed } = this;
    if (i === 0 && s.step === 4) return Boolean(passed.total);
    if (i === 2 && s.step === 1) return Boolean(passed[s.type]);
    if ((i === 3 && s.step === 1) || (i === 6 && s.step === 0)) return Boolean(passed[s.expr]);
    return true;
  }
  apply(action, value) {
    if (typeof action !== 'string' || typeof value !== 'string' || value.length > 200) return false;
    const { i, s } = this;
    if (action.startsWith('field:')) {
      const field = action.slice(6);
      const choice =
        Object.hasOwn(choices[i], field) && choices[i][field].find((option) => String(option) === value);
      if (choice === undefined || choice === false) return false;
      if (
        i === 5 &&
        ((s.mode === '4-bit' && ['shift', 'value', 'distance'].includes(field)) ||
          (s.mode === '32-bit' && ['A', 'B', 'op'].includes(field)))
      )
        return false;
      s[field] = i === 4 && ['A', 'B'].includes(field) ? choice === 'true' : choice;
      if ('step' in s) s.step = 0;
      this.feedback = null;
      return true;
    }
    if (
      !['check', 'reset', ...controls[i]].includes(action) ||
      (!['check', 'increment'].includes(action) && value)
    )
      return false;
    if (['check', 'increment'].includes(action) && !value.trim()) return false;
    return this.action(action, value);
  }
  question() {
    const result = this.publicQuestion();
    if (!this.key) return result;
    const { modelAnswer, feedback, truthTable } = this.key;
    const [id] = result;
    if ([0, 1, 2, 3].includes(this.i)) result[2] = String(this.i === 0 ? modelAnswer : modelAnswer[id]);
    if (this.i === 4 && truthTable) {
      const options = truthTable.find((row) => row.A === this.s.A && row.B === this.s.B)?.results;
      if (options) result[2] = String(options[this.s.op]);
    }
    if (this.i === 5) result[2] = String(modelAnswer[id === 'xor' ? '6^3' : '6&3']);
    if (this.i === 6) result[2] = modelAnswer[id].value + ' (' + modelAnswer[id].type + ')';
    if (this.i === 7) result[2] = modelAnswer.skipRemainder.name === '' ? 'newline' : 'lost';
    result[3] = feedback;
    return result;
  }
  complete() {
    const p = this.passed,
      s = this.s;
    switch (this.i) {
      case 0:
        return !!p.total && !!p.finished;
      case 1:
        return !!p.signed && !!p.unsigned;
      case 2:
        return !!p.byte && !!p.int;
      case 3:
        return !!p['2+3*4'] && !!p['(2+3)*4'];
      case 4:
        return (
          !!p.and && !!p.or && ((p.and | p.or) & ((p.and | p.or) - 1)) !== 0 && !!p.skipped && !!p.increment
        );
      case 5:
        return !!p.and && !!p.xor;
      case 6:
        return Object.keys(division).every((k) => p[k]);
      case 7:
        return !!p.with && !!p.without && !!p.reason;
    }
  }
  publicQuestion() {
    let s = this.s;
    switch (this.i) {
      case 0:
        return [
          'total',
          'Predict the printed total:',
          '60',
          'total holds the earlier product; assignment does not create a live formula.',
        ];
      case 1:
        return [
          s.mode,
          'Predict 11111111 in ' + s.mode + ' mode:',
          s.mode === 'signed' ? '-1' : '255',
          'The highest bit has a negative weight only in signed interpretation.',
        ];
      case 2:
        return [
          s.type,
          'Predict the third value, after crossing the maximum:',
          String(overflow[s.type][2]),
          'Increment wraps to the minimum representable value.',
        ];
      case 3:
        return [
          s.expr,
          'Predict the final result:',
          s.expr === '2+3*4' ? '14' : '20',
          'Parentheses group addition first; otherwise multiplication binds before addition.',
        ];
      case 4:
        return [
          'boolean',
          'Predict the result for the selected expression:',
          String(bool(s.A, s.B, s.op).value),
          'AND requires both true; OR requires at least one; XOR requires different values; NOT reverses A.',
        ];
      case 5:
        return [
          s.challenge === 'xor' ? 'xor' : 'and',
          s.challenge === 'xor' ? 'Predict 6 ^ 3:' : 'Predict 6 & 3:',
          s.challenge === 'xor' ? '5' : '2',
          'AND preserves shared ones; XOR preserves differing bits.',
        ];
      case 6:
        return [
          s.expr,
          'Predict final value AND type (example format: 2 (int)):',
          division[s.expr][2],
          'Casting before division changes operand types; casting afterward cannot recover the discarded fraction.',
        ];
      case 7:
        return [
          'reason',
          'Why can the name be empty?',
          'newline',
          'nextLine consumes the remainder of the current line, which can be empty.',
        ];
    }
  }
  action(a, submitted) {
    let s = this.s;
    const q = this.question();
    const max = this.max();
    if (a === 'next' && (s.step === max || !this.canAdvance())) return false;
    if (a === 'prev' && !s.step) return false;
    if (a === 'recalc' && (s.step !== 5 || s.recalc)) return false;
    if (a === 'all' && !this.passed[s.mode]) return false;
    if (a === 'reset') {
      this.s = clone(initial[this.i]);
      this.feedback = null;
      this.passed = {};
    } else if (a === 'check') {
      submitted = submitted.trim();
      if (!submitted) return;
      let ok = matches(submitted, q[2]);
      this.feedback = { ok, submitted, answer: q[2], why: q[3] };
      if (ok) {
        if (this.i === 4) {
          if (s.op === '&&')
            this.passed.and = (this.passed.and || 0) | (1 << (Number(s.A) * 2 + Number(s.B)));
          if (s.op === '||') this.passed.or = (this.passed.or || 0) | (1 << (Number(s.A) * 2 + Number(s.B)));
          if ((s.op === '&&' || s.op === '||') && !bool(s.A, s.B, s.op).right) this.passed.skipped = true;
        } else this.passed[q[0]] = true;
      }
    } else if (a === 'increment') {
      const val = submitted.trim().replace(/\s+/g, '');
      const ok = val === (this.key?.increment || '5,6,7');
      this.passed.increment = !!this.passed.increment || ok;
      this.feedback = {
        ok,
        submitted: val,
        answer: '5, 6, 7',
        why: 'Postfix returns the old value, then increments; prefix increments first.',
      };
    } else if (a === 'next') {
      if (this.i === 0) s.step = Math.min(5, s.step + 1);
      if (this.i === 2) s.step = Math.min(3, s.step + 1);
      if (this.i === 3 || this.i === 6) s.step = Math.min(2, s.step + 1);
      if (this.i === 7) s.step = Math.min(s.consume ? 3 : 2, s.step + 1);
      if (this.i === 0 && s.step === 5) this.passed.finished = true;
      if (this.i === 7 && s.step === (s.consume ? 3 : 2)) this.passed[s.consume ? 'with' : 'without'] = true;
    } else if (a === 'prev') {
      s.step = Math.max(0, s.step - 1);
      s.recalc = false;
    } else if (a === 'recalc') {
      s.recalc = true;
    } else if (a.startsWith('bit')) {
      s.bits ^= 1 << Number(a.slice(3));
    } else if (a === 'all') {
      s.bits = 255;
    } else if (a === 'consume') {
      s.consume = !s.consume;
      s.step = 0;
    } else if (a === 'challenge') {
      s.challenge = s.challenge === 'xor' ? 'and' : 'xor';
      this.feedback = null;
    }
    return true;
  }
}
