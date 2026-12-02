const list = values => '[' + values.join(', ') + ']';
const numbers = (values, label = String) => values.map(value => [String(value), label(value)]);
const field = (label, options, value) => ({ label, options, value: String(value) });
const scenario = (prompt, answer, states) => ({ prompt, answer: String(answer), states });

export const models = {
  i01: {
    fields: [field('Index', numbers([0, 1, 2, 3, 4, 5]), 2)],
    run([index]) {
      const marks = [85, 72, 96, 64, 90];
      const answer = marks[index] ?? 'ArrayIndexOutOfBoundsException';
      return scenario('Predict the value or exception name.', answer, [
        'marks = ' + list(marks) + '. Length 5. Last valid index 4.',
        'Read marks[' + index + ']: ' + answer,
      ]);
    },
  },
  i02: {
    fields: [],
    run() {
      const values = [0, 7, 0, 0];
      return scenario('Predict the four printed values in order.', list(values), [
        'new int[4] -> [0, 0, 0, 0]',
        'Assign index 1 = 7 -> ' + list(values),
        ...values.map((value, index) => 'Index ' + index + ' prints ' + value + '. Output: ' + list(values.slice(0, index + 1))),
        'Index 4 equals the length. The loop stops before reading it.',
      ]);
    },
  },
  i03: {
    fields: [],
    run: () => scenario('Predict the final a[0] and c[0], in that order.', '9, 2', [
      'a → Array 1 [3, 5].',
      'b = a. a and b → Array 1 [3, 5].',
      'b[0] = 9. a and b → Array 1 [9, 5].',
      'Copy into c. a and b → Array 1 [9, 5]. c → Array 2 [9, 5].',
      'c[0] = 2. a and b → Array 1 [9, 5]. c → Array 2 [2, 5].',
    ]),
  },
  i04: {
    fields: [field('Target', numbers([3, 7, 8, 99]), 3)],
    run([target]) {
      const values = [8, 3, 7, 3];
      const answer = values.indexOf(Number(target));
      return scenario('Predict the returned index, or -1 if absent.', answer, [
        'Search ' + list(values) + ' for ' + target + '.',
        ...values.slice(0, answer < 0 ? values.length : answer + 1).map((value, i) =>
          'Index ' + i + ': ' + value + (i === answer ? ' matches.' : ' does not match.')),
        'Return ' + answer + '.',
      ]);
    },
  },
  i05: {
    fields: [field('Target', numbers([2, 12, 14, 5]), 12)],
    run([selected]) {
      const target = Number(selected);
      const values = [2, 4, 6, 8, 10, 12, 14];
      const states = ['Search ' + list(values) + ' for ' + target + '.'];
      let low = 0;
      let high = values.length - 1;
      while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        const value = values[mid];
        states.push('low=' + low + ', high=' + high + ', mid=' + mid + '. Compare ' + value + ' with ' + target + '.');
        if (value === target) return scenario('Predict the returned index, or -1 if absent.', mid, [...states, 'Match. Return ' + mid + '.']);
        if (value < target) {
          states.push('Eliminate indices ' + low + ' through ' + mid + '.');
          low = mid + 1;
        } else {
          states.push('Eliminate indices ' + mid + ' through ' + high + '.');
          high = mid - 1;
        }
      }
      states.push('Range is empty. This search returns -1. Arrays.binarySearch encodes the insertion point as -(insertion point) - 1.');
      return scenario('Predict the returned index, or -1 if absent.', -1, states);
    },
  },
  i06: {
    fields: [field('Sorting algorithm', [['bubble', 'Bubble'], ['selection', 'Selection'], ['insertion', 'Insertion']], 'bubble')],
    run([algorithm]) {
      const traces = {
        bubble: ['Compare indices 0 and 1 (5 and 2).', 'Swap -> [2, 5, 4].', 'Compare indices 1 and 2 (5 and 4).',
          'Swap -> [2, 4, 5]. End of first pass.', 'Compare indices 0 and 1. No swap -> [2, 4, 5].'],
        selection: ['Inspect indices 0, 1, and 2. Minimum is 2 at index 1.', 'Swap indices 0 and 1 -> [2, 5, 4]. End of first pass.',
          'Inspect indices 1 and 2. Minimum is 4 at index 2.', 'Swap indices 1 and 2 -> [2, 4, 5].'],
        insertion: ['Save key 2 from index 1.', 'Shift 5 right -> [5, 5, 4]. Saved key: 2.',
          'Insert 2 at index 0 -> [2, 5, 4]. End of first pass.', 'Save key 4 from index 2.',
          'Shift 5 right -> [2, 5, 5]. Saved key: 4.', 'Insert 4 at index 1 -> [2, 4, 5].'],
      };
      return scenario('Predict the array after the first full pass.', algorithm === 'bubble' ? '[2, 4, 5]' : '[2, 5, 4]',
        ['Start: [5, 2, 4].', ...traces[algorithm]]);
    },
  },
  i07: {
    fields: [field('Row', numbers([0, 1]), 1), field('Column', numbers([0, 1, 2]), 2)],
    run([row, column]) {
      const grid = [[2, 4, 6], [8, 10, 12]];
      return scenario('Predict the value of the selected cell.', grid[row][column], [
        'Grid has 2 rows, each with length 3.',
        'Select row ' + row + ': ' + list(grid[row]) + '.',
        'Read grid[' + row + '][' + column + '] = ' + grid[row][column] + '.',
      ]);
    },
  },
  i08: {
    fields: [field('Starting list', [['abc', '[A, B, C]'], ['empty', 'Empty']], 'abc'),
      field('Operation', [['add', 'Add X'], ['insert', 'Insert X'], ['set', 'Set to X'], ['remove', 'Remove']], 'insert'),
      field('Index (ignored by Add)', numbers([0, 1, 2, 3, 4]), 1)],
    run([start, operation, selected]) {
      const values = start === 'empty' ? [] : ['A', 'B', 'C'];
      const index = operation === 'add' ? values.length : Number(selected);
      const states = ['Start: ' + list(values) + '. Size ' + values.length + '.'];
      const prompt = 'Predict the resulting list, or enter Invalid index.';
      if (index > values.length || (index === values.length && ['set', 'remove'].includes(operation))) {
        return scenario(prompt, 'Invalid index', [...states, 'Invalid index for this operation. List stays ' + list(values) + '.']);
      }
      const adding = operation === 'add' || operation === 'insert';
      if (adding || operation === 'remove') {
        const shifted = values.slice(index + Number(operation === 'remove'));
        if (shifted.length) states.push('Shift ' + list(shifted) + (adding ? ' one position right.' : ' one position left.'));
      }
      values.splice(index, adding ? 0 : 1, ...(operation === 'remove' ? [] : ['X']));
      return scenario(prompt, list(values), [...states, 'Result: ' + list(values) + '. Size ' + values.length + '.']);
    },
  },
};

export function normalizePrediction(value) {
  return value.trim() === '[]' ? '[]' : value.trim().replace(/^java\.lang\./, '')
    .replace(/[\[\]]/g, '').trim().replace(/[\s,;]+/g, ',');
}
