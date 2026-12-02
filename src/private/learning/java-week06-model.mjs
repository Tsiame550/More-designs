const snap = (line, note, refs = [], objects = [], out = '', extra = '') => ({
  line,
  note,
  refs,
  objects,
  out,
  extra,
});
const obj = (id, title, fields) => ({ id, title, fields });
const labs = [
  {
    id: 'I01',
    title: 'Object creation and independent state',
    options: ['Borrow from first', 'Borrow from second'],
    question: 'What are the final copy counts (first, second)?',
    build(k) {
      let first = k === 0;
      return {
        code: [
          'Book first = new Book();',
          'first.title = "Java"; first.copies = 3;',
          'Book second = new Book();',
          'second.title = "Math"; second.copies = 2;',
          `${first ? 'first' : 'second'}.borrow();`,
          'System.out.println(first.copies);',
          'System.out.println(second.copies);',
        ],
        steps: [
          snap(-1, 'No objects created.'),
          snap(
            0,
            'Create a Book with default fields.',
            [['first', 'B1']],
            [obj('B1', 'Book', { title: 'null', copies: 0 })],
          ),
          snap(
            1,
            'Initialize the first book.',
            [['first', 'B1']],
            [obj('B1', 'Book', { title: 'Java', copies: 3 })],
          ),
          snap(
            2,
            'Create a second, independent Book.',
            [
              ['first', 'B1'],
              ['second', 'B2'],
            ],
            [
              obj('B1', 'Book', { title: 'Java', copies: 3 }),
              obj('B2', 'Book', { title: 'null', copies: 0 }),
            ],
          ),
          snap(
            3,
            'Initialize the second book.',
            [
              ['first', 'B1'],
              ['second', 'B2'],
            ],
            [
              obj('B1', 'Book', { title: 'Java', copies: 3 }),
              obj('B2', 'Book', { title: 'Math', copies: 2 }),
            ],
          ),
          ...Array.from({ length: 3 }, (_, i) =>
            snap(
              4 + i,
              ['Only the selected object changes.', 'Print first.copies.', 'Print second.copies.'][i],
              [
                ['first', 'B1'],
                ['second', 'B2'],
              ],
              [
                obj('B1', 'Book', { title: 'Java', copies: first ? 2 : 3 }),
                obj('B2', 'Book', { title: 'Math', copies: first ? 2 : 1 }),
              ],
              i === 0 ? '' : i === 1 ? String(first ? 2 : 3) : `${first ? 2 : 3}\n${first ? 2 : 1}`,
            ),
          ),
        ],
      };
    },
  },
  {
    id: 'I02',
    title: 'Constructor chaining',
    options: ['new Student("Neo")', 'new Student("Ada", 82)'],
    question: 'How many objects are created, and what mark is stored? (count, mark)',
    build(k) {
      let name = k ? 'Ada' : 'Neo',
        mark = k ? 82 : 0,
        ref = [['s', 'S1']],
        empty = [obj('S1', 'Student', { name: 'null', mark: 0 })],
        full = [obj('S1', 'Student', { name, mark })];
      return {
        code: [
          `Student s = ${k ? 'new Student("Ada", 82)' : 'new Student("Neo")'};`,
          'Student(String name) {',
          '    this(name, 0);',
          '}',
          'Student(String name, int mark) {',
          '    this.name = name;',
          '    this.mark = mark;',
          '}',
        ],
        steps: [
          snap(-1, 'Ready.'),
          snap(0, 'Allocate one object; s is assigned only after construction.', [], empty),
          ...(k
            ? []
            : [
                snap(
                  1,
                  'Enter the one-argument constructor.',
                  [],
                  empty,
                  '',
                  'Active constructor: Student(String)',
                ),
                snap(
                  2,
                  'Delegate using this(name, 0).',
                  [],
                  empty,
                  '',
                  'Student(String) → Student(String,int)',
                ),
              ]),
          snap(4, 'Enter the two-argument constructor.', [], empty, '', `Parameters: ${name}, ${mark}`),
          snap(5, 'Assign the name field.', [], [obj('S1', 'Student', { name, mark: 0 })]),
          snap(6, 'Assign mark.', [], full),
          snap(0, 'Constructor returns; s receives the reference.', ref, full),
        ],
      };
    },
  },
  {
    id: 'I03',
    title: 'Reference aliasing and null',
    options: ['Alias, mutate, clear b', 'Separate objects, mutate, clear b'],
    question: 'What is a.mark after b = null?',
    build(k) {
      let refs = [['a', 'S1']],
        both = [...refs, ['b', k ? 'S2' : 'S1']],
        final = [...refs, ['b', 'null']],
        o = (a, b) => [
          obj('S1', 'Student', { name: 'Ada', mark: a }),
          ...(k ? [obj('S2', 'Student', { name: 'Ada', mark: b })] : []),
        ];
      return {
        code: [
          'Student a = new Student("Ada", 82);',
          `Student b = ${k ? 'new Student("Ada", 82)' : 'a'};`,
          'b.mark = 90;',
          'b = null;',
          'System.out.println(a.mark);',
        ],
        steps: [
          snap(-1, 'Ready.'),
          snap(0, 'Create a.', refs, [o(82, 82)[0]]),
          snap(1, k ? 'Create a separate Student.' : 'Copy the reference, not the object.', both, o(82, 82)),
          snap(2, 'Change the object identified by b.', both, o(k ? 82 : 90, 90)),
          snap(3, 'Clear only b. An unreachable S2 may become eligible for collection.', final, [
            o(k ? 82 : 90, 90)[0],
          ]),
          snap(4, 'Read a.mark.', final, [o(k ? 82 : 90, 90)[0]], k ? '82' : '90'),
        ],
      };
    },
  },
  {
    id: 'I04',
    title: 'Encapsulation gate',
    options: ['Withdraw 120', 'Withdraw 40', 'Deposit -5', 'Deposit 25', 'Deposit 2147483647'],
    question: 'Does the operation succeed, and what is the final balance? (true/false, balance)',
    build(k) {
      let deposit = k >= 2,
        amount = [120, 40, -5, 25, 2147483647][k],
        success = deposit ? amount > 0 && amount <= 2147483647 - 100 : amount > 0 && amount <= 100,
        bal = success ? 100 + (deposit ? amount : -amount) : 100,
        refs = [['account', 'A1']],
        o = (v) => [obj('A1', 'BankAccount (private)', { balance: v })];
      return {
        code: [
          'BankAccount account = new BankAccount(100);',
          `boolean ok = account.${deposit ? 'deposit' : 'withdraw'}(${amount});`,
          'System.out.println(ok);',
          'System.out.println(account.getBalance());',
        ],
        steps: [
          snap(-1, 'Ready.'),
          snap(0, 'Private balance begins at 100.', refs, o(100)),
          snap(
            1,
            'Public method checks amount before changing balance.',
            refs,
            o(100),
            '',
            `Validation: ${success ? 'accepted' : 'rejected'}`,
          ),
          snap(
            1,
            success ? 'Apply the update.' : 'Return false; do not modify state.',
            refs,
            o(bal),
            '',
            `Return value: ${success}`,
          ),
          snap(2, 'Print operation result.', refs, o(bal), String(success)),
          snap(3, 'Read through getter.', refs, o(bal), `${success}\n${bal}`),
        ],
      };
    },
  },
  {
    id: 'I05',
    title: 'Static counter and instance fields',
    options: ['Create 3 tickets', 'Create 2 tickets', 'Create 1 ticket'],
    question: 'What is the last ticket ID and shared created count? (id, count)',
    build(k) {
      let count = 3 - k,
        steps = [
          snap(
            -1,
            'No instances yet.',
            [],
            [obj('T0', 'Ticket class (shared)', { created: 0, MAX_TICKETS: 100 })],
          ),
        ],
        code = [];
      for (let i = 1; i <= count; i++) {
        code.push(`Ticket t${i} = new Ticket();`);
        steps.push(
          snap(
            i - 1,
            `Ticket ${i} receives its own id; the shared counter increases.`,
            Array.from({ length: i }, (_, j) => [`t${j + 1}`, `T${j + 1}`]),
            [
              obj('T0', 'Ticket class (shared)', { created: i, MAX_TICKETS: 100 }),
              ...Array.from({ length: i }, (_, j) => obj(`T${j + 1}`, 'Ticket instance', { id: j + 1 })),
            ],
          ),
        );
      }
      code.push('System.out.println(Ticket.getCreated());');
      steps.push({
        ...steps.at(-1),
        line: count,
        note: 'Read shared count using the class name.',
        out: String(count),
      });
      return { code, steps };
    },
  },
  {
    id: 'I06',
    title: 'Identity, equality and hash codes',
    options: ['Same object', 'Distinct, equal code', 'Distinct, different code', 'Second reference is null'],
    question: 'Predict a == b and a.equals(b). (true/false, true/false)',
    build(k) {
      let same = k === 0,
        eq = k < 2,
        refs = [
          ['a', 'C1'],
          ['b', same ? 'C1' : k === 3 ? 'null' : 'C2'],
        ],
        objects = [
          obj('C1', 'CourseCode', { code: 'JAVA' }),
          ...(k === 1 || k === 2 ? [obj('C2', 'CourseCode', { code: k === 1 ? 'JAVA' : 'SQL' })] : []),
        ];
      return {
        code: [
          'CourseCode a = new CourseCode("JAVA");',
          `CourseCode b = ${same ? 'a' : k === 3 ? 'null' : `new CourseCode("${k === 1 ? 'JAVA' : 'SQL'}")`};`,
          'System.out.println(a == b);',
          'System.out.println(a.equals(b));',
        ],
        steps: [
          snap(-1, 'Ready.'),
          snap(0, 'Create first value.', [['a', 'C1']], [objects[0]]),
          snap(1, 'Set b.', refs, objects),
          snap(2, 'Compare reference identity.', refs, objects, String(same)),
          snap(
            3,
            'Compare logical value.',
            refs,
            objects,
            `${same}\n${eq}`,
            eq
              ? 'Hash codes must match.'
              : k === 3
                ? 'Null has no object hash code.'
                : 'Hash codes may match or differ.',
          ),
        ],
      };
    },
  },
  {
    id: 'I07',
    title: 'Defensive copy experiment',
    options: ['Copy input and output', 'Keep input reference', 'Return internal array'],
    question: 'What are the stored values after both outside mutations? (two values)',
    build(k) {
      let a = k === 1 ? 99 : 7,
        b = k === 2 ? 88 : 9,
        refs = [
          ['input', 'A1'],
          ['scores', 'S1'],
        ],
        objects = (x, y, xx, yy, returned) => [
          obj('A1', 'Input array', { 0: x, 1: y }),
          obj('S1', 'Scores', { values: k === 1 ? 'A1' : 'A2' }),
          ...(k === 1 ? [] : [obj('A2', 'Internal array', { 0: xx, 1: yy })]),
          ...(returned && k !== 2 ? [obj('A3', 'Returned copy', { 0: xx, 1: 88 })] : []),
        ];
      return {
        code: [
          'int[] input = {7, 9};',
          'Scores scores = new Scores(input);',
          'input[0] = 99;',
          'int[] result = scores.getValues();',
          'result[1] = 88;',
          'System.out.println(Arrays.toString(scores.getValues()));',
        ],
        steps: [
          snap(-1, 'Ready.'),
          snap(0, 'Create input array.', [['input', 'A1']], [obj('A1', 'Input array', { 0: 7, 1: 9 })]),
          snap(
            1,
            k === 1 ? 'Store input reference (unsafe).' : 'Copy the input.',
            refs,
            objects(7, 9, 7, 9, false),
          ),
          snap(2, 'Change the input array outside Scores.', refs, objects(99, 9, a, 9, false)),
          snap(
            3,
            k === 2
              ? 'Getter returns the internal reference (unsafe).'
              : 'Getter creates an independent copy.',
            [...refs, ['result', k === 2 ? 'A2' : 'A3']],
            [
              ...objects(99, 9, a, 9, false),
              ...(k === 2 ? [] : [obj('A3', 'Returned copy', { 0: a, 1: 9 })]),
            ],
          ),
          snap(
            4,
            'Change the returned array.',
            [...refs, ['result', k === 2 ? 'A2' : 'A3']],
            objects(99, 9, a, b, true),
          ),
          snap(
            5,
            'Read stored values.',
            [...refs, ['result', k === 2 ? 'A2' : 'A3']],
            objects(99, 9, a, b, true),
            `[${a}, ${b}]`,
          ),
        ],
      };
    },
  },
  {
    id: 'I08',
    title: 'Record value explorer',
    options: ['Equal Point values', 'Different Point values', 'Valid Mark', 'Invalid Mark'],
    question: 'Predict the requested result shown in the code (two booleans, or score/error).',
    build(k) {
      if (k >= 2) {
        let ok = k === 2,
          score = ok ? 80 : 101;
        return {
          code: [
            'record Mark(String name, int score) {',
            '    Mark { if (name == null || name.isBlank() || score < 0 || score > 100) throw new IllegalArgumentException("Invalid mark"); }',
            '}',
            `Mark m = new Mark("Ada", ${score});`,
            'System.out.println(m.score());',
          ],
          steps: [
            snap(-1, 'Ready.'),
            snap(3, 'Validate component parameters.', [], [], '', `score = ${score}`),
            snap(
              3,
              ok
                ? 'Validation passes; assign final components.'
                : 'Validation throws; assignment does not complete.',
              ok ? [['m', 'M1']] : [],
              ok ? [obj('M1', 'Mark', { name: 'Ada', score })] : [],
              ok ? '' : 'IllegalArgumentException',
            ),
            ...(ok
              ? [
                  snap(
                    4,
                    'Call score().',
                    [['m', 'M1']],
                    [obj('M1', 'Mark', { name: 'Ada', score })],
                    String(score),
                  ),
                ]
              : []),
          ],
        };
      }
      let eq = k === 0,
        objects = [obj('P1', 'Point', { x: 2, y: 3 }), obj('P2', 'Point', { x: 2, y: eq ? 3 : 4 })],
        refs = [
          ['p', 'P1'],
          ['q', 'P2'],
        ];
      return {
        code: [
          'record Point(int x, int y) {}',
          'Point p = new Point(2, 3);',
          `Point q = new Point(2, ${eq ? 3 : 4});`,
          'System.out.println(p == q);',
          'System.out.println(p.equals(q));',
        ],
        steps: [
          snap(-1, 'Ready.'),
          snap(1, 'Create first record.', [['p', 'P1']], [objects[0]]),
          snap(2, 'Create second record.', refs, objects),
          snap(3, 'Compare identity.', refs, objects, 'false'),
          snap(4, 'Compare component values.', refs, objects, `false\n${eq}`),
        ],
      };
    },
  },
];

export { labs };
export class Experiment {
  constructor(i, key, snapshot) {
    this.lab = labs[i];
    this.key = key;
    this.s = snapshot?.state || { scenario: 0, step: 0 };
    this.passed = Boolean(snapshot?.passed);
    this.feedback = snapshot?.feedback || null;
  }
  complete() {
    return this.passed;
  }
  apply(action, value) {
    const state = this.s;
    if (action === 'field:scenario') {
      const index = this.lab.options.findIndex((_, i) => String(i) === value);
      if (index < 0) return false;
      state.scenario = index;
    } else if (action === 'check') {
      if (!value.trim() || this.feedback) return false;
      const { answer: expected, explanation: why } = this.key.scenarios[state.scenario];
      const normalize = (text) =>
        text
          .trim()
          .replace(/^\[(.*)\]$/, '$1')
          .replace(/^\((.*)\)$/, '$1')
          .replace(/\s*[,;]\s*/g, ',')
          .replace(/^java\.lang\./, '')
          .toLowerCase();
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
    else if (
      action === 'next' &&
      this.feedback &&
      state.step < this.lab.build(state.scenario).steps.length - 1
    ) {
      state.step++;
      return true;
    } else if (action === 'prev' && state.step > 0) {
      state.step--;
      return true;
    } else if (action === 'reset') state.scenario = 0;
    else if (action !== 'retry') return false;
    state.step = 0;
    this.passed = false;
    this.feedback = null;
    return true;
  }
}
