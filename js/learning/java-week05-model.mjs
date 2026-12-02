export const defaults = [
  { index: 2 },
  {},
  {},
  { target: 3 },
  { target: 12 },
  { algo: 'bubble' },
  { mode: 'rectangular', row: 1, col: 2 },
  { list: ['A', 'B', 'C'], op: 'insert', index: 1, value: 'X' },
];
const array = [85, 72, 96, 64, 90],
  linear = [8, 3, 7, 3],
  binary = [2, 4, 6, 8, 10, 12, 14],
  matrices = {
    rectangular: [
      [2, 4, 6],
      [8, 10, 12],
    ],
    jagged: [[1, 2], [], [3, 4, 5]],
  };
const fmt = (a) => '[' + a.join(',') + ']';
const clone = (x) => JSON.parse(JSON.stringify(x));
const invalid = 'IndexOutOfBoundsException';
const arrayInvalid = 'ArrayIndexOutOfBoundsException';
export function listResult(c) {
  let a = [...c.list],
    i = c.op === 'add' ? a.length : c.index;
  if (c.op !== 'add' && (!Number.isInteger(i) || i < 0 || i > (c.op === 'insert' ? a.length : a.length - 1)))
    return null;
  if (c.op === 'insert' || c.op === 'add') a.splice(i, 0, c.value);
  else if (c.op === 'set') a[i] = c.value;
  else a.splice(i, 1);
  return a;
}

function access(i, c) {
  return String((i === 0 ? array[c.index] : matrices[c.mode][c.row][c.col]) ?? arrayInvalid);
}
export function trace(i, c) {
  let t = [],
    out = [];
  const snap = (note, s = {}) => t.push({ note, out: [...out], ...clone(s) });
  let a;
  if (i === 0) {
    snap('Predict the selected array access.', { a: array, selected: c.index });
    out.push(access(i, c));
    snap(
      c.index === 5 ? 'Index 5 is outside the array. No element was accessed.' : `Read index ${c.index}.`,
      { a: array, selected: c.index },
    );
  }
  if (i === 1) {
    a = [0, 0, 0, 0];
    snap('new int[4] initializes all four cells to zero.', { a });
    a[1] = 7;
    snap('Assign 7 to index 1.', { a, selected: 1, line: 1 });
    for (let j = 0; j < a.length; j++) {
      out.push(String(a[j]));
      snap(`Read index ${j} and print ${a[j]}.`, { a, selected: j, line: 2 });
    }
    snap('Stop: i equals length (4); never access index 4.', { a, line: 2 });
  }
  if (i === 2) {
    a = [3, 5];
    snap('a identifies Array 1.', { a, refs: ['a'], line: 0 });
    snap('b receives a copy of the reference to Array 1.', { a, refs: ['a', 'b'], line: 1 });
    a[0] = 9;
    snap('b[0] changes the shared array.', { a, refs: ['a', 'b'], line: 2 });
    let copy = [...a];
    snap('copyOf creates Array 2 with copied int values.', { a, copy, refs: ['a', 'b', 'c'], line: 3 });
    copy[0] = 2;
    snap('Change only Array 2 through c.', { a, copy, refs: ['a', 'b', 'c'], line: 4 });
    out.push('9', '2');
    snap('Print a[0] and c[0].', { a, copy, refs: ['a', 'b', 'c'], line: 5 });
  }
  if (i === 3) {
    snap(`Ready to search for ${c.target}.`, { a: linear, visited: [] });
    let visited = [];
    for (let j = 0; j < linear.length; j++) {
      visited.push(j);
      snap(
        `Compare index ${j}: ${linear[j]} ${linear[j] === c.target ? 'equals' : 'does not equal'} ${c.target}.`,
        { a: linear, selected: j, visited },
      );
      if (linear[j] === c.target) break;
    }
    let r = linear.indexOf(c.target);
    out.push(String(r));
    snap(r === -1 ? 'No match; return -1.' : `Return ${r}; stop at the first match.`, {
      a: linear,
      visited,
      selected: r,
    });
  }
  if (i === 4) {
    let low = 0,
      high = binary.length - 1,
      mid;
    const state = (extra = {}) => ({ a: binary, low, high, ...extra });
    snap('Start with the entire sorted array.', state());
    while (low <= high) {
      mid = low + Math.floor((high - low) / 2);
      snap(`mid = ${mid}; compare ${binary[mid]} with ${c.target}.`, state({ selected: mid }));
      if (binary[mid] === c.target) {
        out.push(String(mid));
        snap(`Match at index ${mid}; return ${mid}.`, state({ selected: mid }));
        break;
      }
      let old = [low, high];
      if (binary[mid] < c.target) low = mid + 1;
      else high = mid - 1;
      snap(
        `Discard indices ${binary[mid] < c.target ? old[0] + ' through ' + mid : mid + ' through ' + old[1]}.`,
        state({ discarded: old }),
      );
    }
    if (low > high) {
      out.push('-1');
      snap('low > high. Custom search returns -1; library returns -3 for target 5.', state());
    }
  }
  if (i === 5) {
    a = [5, 2, 4];
    const s = (note, highlight = [], extra = {}) => snap(note, { a, highlight, ...extra });
    s('Start with [5,2,4].');
    if (c.algo === 'bubble') {
      for (let end = a.length - 1; end > 0; end--) {
        for (let j = 0; j < end; j++) {
          s(`Compare indices ${j} and ${j + 1}.`, [j, j + 1]);
          if (a[j] > a[j + 1]) {
            [a[j], a[j + 1]] = [a[j + 1], a[j]];
            s('Swap the out-of-order pair.', [j, j + 1]);
          } else s('Already ordered; no swap.', [j, j + 1]);
        }
        s(`Pass complete; index ${end} is final.`, [], { pass: true, sortedFrom: end });
      }
    } else if (c.algo === 'selection') {
      for (let k = 0; k < a.length - 1; k++) {
        let min = k;
        s(`Start pass at index ${k}.`, [k], { min });
        for (let j = k + 1; j < a.length; j++) {
          s(`Compare current minimum ${a[min]} with ${a[j]}.`, [min, j], { min });
          if (a[j] < a[min]) {
            min = j;
            s(`New minimum index ${min}.`, [min], { min });
          }
        }
        [a[k], a[min]] = [a[min], a[k]];
        s('Swap minimum into its final position.', [k, min], { pass: true, sortedTo: k });
      }
    } else {
      for (let k = 1; k < a.length; k++) {
        let key = a[k],
          j = k - 1;
        s(`Save key ${key} separately.`, [k], { key });
        while (j >= 0 && a[j] > key) {
          s(`Compare ${a[j]} > saved key ${key}.`, [j], { key });
          a[j + 1] = a[j];
          s('Shift the larger value right; saved key is safe.', [j, j + 1], { key });
          j--;
        }
        if (j >= 0) s(`Compare ${a[j]} with key ${key}; stop shifting.`, [j], { key });
        a[j + 1] = key;
        s(`Insert key at index ${j + 1}.`, [j + 1], { key, pass: true, sortedTo: k });
      }
    }
    out.push(fmt(a));
    s('All passes complete; array sorted.');
  }
  if (i === 6) {
    let grid = matrices[c.mode];
    snap('Select a row and column, then predict the access.', { grid });
    out.push(access(i, c));
    snap(
      c.col === null
        ? 'The selected row is empty. Accessing column 0 throws an exception.'
        : `Read row ${c.row}, column ${c.col}.`,
      { grid },
    );
  }
  if (i === 7) {
    a = [...c.list];
    let r = listResult(c),
      j = c.op === 'add' ? a.length : c.index;
    snap('Start with the current list. Predict the operation result.', { a });
    if (r === null) {
      out.push(invalid);
      snap('Index is invalid. No mutation occurs.', { a });
    } else {
      if (c.op === 'insert' || c.op === 'add') {
        a.push('·');
        snap('Reserve the new logical position in this teaching diagram.', {
          a,
          selected: a.length - 1,
          transition: true,
        });
        for (let k = a.length - 1; k > j; k--) {
          a[k] = a[k - 1];
          snap(`Move element at ${k - 1} to ${k}.`, { a, selected: k, transition: true });
        }
        a[j] = c.value;
        snap(`Write ${c.value} at index ${j}.`, { a, selected: j });
      } else if (c.op === 'remove') {
        for (let k = j; k < a.length - 1; k++) {
          a[k] = a[k + 1];
          snap(`Shift element from ${k + 1} to ${k}.`, { a, selected: k, transition: true });
        }
        a.pop();
        snap('Remove the extra last position.', { a });
      } else {
        a[j] = c.value;
        snap('Replace element at selected index.', { a, selected: j });
      }
      out.push(fmt(r));
      snap('Operation complete.', { a: r });
    }
  }
  return t;
}

export { fmt, matrices };
const choices = [
  { index: [0, 1, 2, 3, 4, 5] },
  {},
  {},
  { target: [3, 7, 8, 99] },
  { target: [2, 12, 14, 5] },
  { algo: ['bubble', 'selection', 'insertion'] },
  { mode: Object.keys(matrices), row: [0, 1, 2], col: [0, 1, 2] },
  { op: ['add', 'insert', 'set', 'remove'], value: ['A', 'B', 'C', 'X', 'Y', 'Z'] },
];
function grade(i, c, key) {
  if (JSON.stringify(c) === JSON.stringify(defaults[i])) return [key.answer, key.feedback];
  const last = trace(i, c).at(-1);
  if (i === 5)
    return [
      fmt(trace(i, c).find((step) => step.pass).a),
      'The first pass ends after the highlighted swaps or insertion.',
    ];
  const explanations = {
    0:
      c.index === 5
        ? 'Index 5 equals the length, so the access throws an exception.'
        : 'Indices start at zero.',
    3: 'Search from index 0 and stop at the first match. Return -1 when absent.',
    4:
      c.target === 5
        ? 'Our search returns -1. Arrays.binarySearch returns -3 because insertion point is 2.'
        : 'Discard the half that cannot contain the target.',
    6:
      c.col === null
        ? 'This row is empty, so no column is valid.'
        : 'The row index selects an inner array. The column index selects its element.',
    7:
      last.out[0] === invalid
        ? 'An invalid index leaves the list unchanged.'
        : {
            add: 'Add appends at the end.',
            insert: 'Insertion shifts elements right.',
            remove: 'Removal shifts elements left.',
            set: 'Set replaces an element without changing size.',
          }[c.op],
  };
  return [last.out[0], explanations[i]];
}
export class Experiment {
  constructor(i, key, snapshot) {
    this.i = i;
    this.key = key;
    this.s = snapshot?.state || { config: clone(defaults[i]), step: 0 };
    this.passed = Boolean(snapshot?.passed);
    this.feedback = snapshot?.feedback || null;
  }
  complete() {
    return this.passed;
  }
  apply(action, value) {
    const { i, s } = this;
    const c = s.config;
    if (action.startsWith('field:') || (i === 0 && /^index-[0-4]$/.test(action) && value === '')) {
      const cell = action.startsWith('index-');
      const field = cell ? 'index' : action.slice(6);
      const options =
        i === 7 && field === 'index'
          ? Array.from({ length: c.list.length + 2 }, (_, j) => j - 1)
          : choices[i][field];
      if (!Array.isArray(options)) return false;
      const selected = options.find((option) => String(option) === (cell ? action.slice(6) : value));
      if (selected === undefined) return false;
      if (
        i === 6 &&
        ((field === 'row' && !matrices[c.mode][selected]) ||
          (field === 'col' && selected >= matrices[c.mode][c.row].length))
      )
        return false;
      if (i === 7 && ((field === 'index' && c.op === 'add') || (field === 'value' && c.op === 'remove')))
        return false;
      c[field] = selected;
      if (i === 6) {
        const grid = matrices[c.mode];
        c.row = Math.min(c.row, grid.length - 1);
        const length = grid[c.row].length;
        c.col = length ? Math.min(c.col ?? 0, length - 1) : null;
      }
    } else if (action === 'check') {
      if (!value.trim() || this.feedback) return false;
      const [expected, why] = grade(i, c, this.key);
      const normalize = (text) =>
        text
          .trim()
          .replace(/\bjava\.(?:lang|util)\./g, '')
          .replace(/[\[\]]/g, '')
          .split(/[,;\s]+/)
          .filter(Boolean)
          .join(',');
      this.passed = normalize(value) === normalize(expected);
      this.feedback = {
        ok: this.passed,
        earned: Number(this.passed),
        possible: 1,
        submitted: value,
        expected,
        why,
      };
      return true;
    } else if (value) return false;
    else if (action === 'next' && this.passed && s.step < trace(i, c).length - 1) {
      s.step++;
      return true;
    } else if (action === 'prev' && s.step > 0) {
      s.step--;
      return true;
    } else if (action === 'again' && i === 7 && this.passed && s.step === trace(i, c).length - 1) {
      const list = listResult(c);
      if (!list || list.length > 12) return false;
      c.list = list;
      c.index = Math.min(c.index, list.length);
    } else if (action === 'reset') s.config = clone(defaults[i]);
    else if (action !== 'retry') return false;
    s.step = 0;
    this.passed = false;
    this.feedback = null;
    return true;
  }
}
