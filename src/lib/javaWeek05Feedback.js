const { privateReader } = require('./javaWeek02Feedback');

const approvedFeedback = require('../private/learning/java-week05-feedback.json');

const prefix = 'java21-w05-';
const screens = ['l01-s01', 'l01-s02', 'l01-s03', 'l02-s01', 'l02-s02', 'l02-s03',
  'l03-s01', 'l03-s02', 'l04-s01', 'l04-s02', 'l04-s03'];
const records = new Map([
  ...screens.map((screen, index) => [prefix + screen + '-checkpoint', 'C' + String(index + 1).padStart(2, '0')]),
  ...Array.from({ length: 9 }, (_, index) => [prefix + 'p0' + (index + 1), 'P0' + (index + 1)]),
  [prefix + 'lab01', 'LAB01'], [prefix + 'lab02', 'LAB02'], [prefix + 'lab03', 'LAB03'],
  [prefix + 'assignment', 'A01'], [prefix + 'teachback', 'T01'],
]);
const referenceFiles = { LAB01: 'GradeStats.java', LAB02: 'MatrixAdd.java', LAB03: 'Board.java', A01: 'ContactBook.java' };
const isPractice = id => records.has(id);
const isCoding = id => /^java21-w05-(?:lab0[1-3]|assignment|p0[234789])$/.test(id);

let cachedRoot, cached;
function answerKey() {
  const root = process.env.JAVA21_WEEK05_INSTRUCTOR_DIR;
  if (!root) return null;
  if (root === cachedRoot && cached) return cached;
  try {
    const read = privateReader(root);
    const data = JSON.parse(read('private/answer_key.json'));
    const supplied = new Map(data.map(item => [item.id, { ...item, explanation: approvedFeedback[item.id] ?? item.explanation }]));
    if (supplied.size !== 73 || supplied.size !== data.length) return null;
    const entries = new Map();
    for (const [section, count] of [['Q', 10], ['E', 30]]) {
      for (let i = 1; i <= count; i++) {
        const alias = section + String(i).padStart(2, '0');
        const item = supplied.get(alias);
        if (item?.type !== 'choice' || !/^[A-D]$/.test(item.answer) || typeof item.explanation !== 'string') return null;
        entries.set(prefix + alias.toLowerCase(), { modelAnswer: { optionId: item.answer }, feedback: item.explanation, answerRevision: '2.0' });
      }
    }
    for (const [id, alias] of records) {
      const item = supplied.get(alias);
      if (typeof item?.answer !== 'string' || typeof item.explanation !== 'string') return null;
      const reference = referenceFiles[alias];
      entries.set(id, {
        mode: item.type === 'exact' ? 'week05-exact' : 'rubric',
        modelAnswer: item.answer,
        modelSource: reference ? read('private/' + reference) : undefined,
        feedback: item.explanation,
        criteria: item.criteria?.length ? item.criteria : ['Check the result against the specification and test the boundary cases in the prompt.'],
        criterionWeights: alias === 'A01' ? [50, 20, 15, 15] : undefined,
        masteryThreshold: alias.startsWith('C') || alias === 'A01' ? .8 : undefined,
        answerRevision: '2.0',
      });
    }
    for (let number = 1; number <= 8; number++) {
      const item = supplied.get('I0' + number);
      if (typeof item?.answer !== 'string' || typeof item.explanation !== 'string') return null;
      entries.set(prefix + 'i0' + number, { answer: item.answer, feedback: item.explanation });
    }
    cachedRoot = root;
    cached = entries;
    return entries;
  } catch {
    return null;
  }
}

function gradeExact(item, response) {
  const tokens = value => value.trim().replace(/\bjava\.lang\./g, '').replace(/\breturn(?:s|ed)?\s*:?\s*/gi, '')
    .replace(/[\[\]{}()]/g, '').split(/[,;\s]+/).filter(Boolean)
    .map(token => /^[+-]?\d+$/.test(token) ? String(Number(token)) : token);
  const expected = tokens(item.modelAnswer);
  const actual = tokens(response);
  const correct = actual.length === expected.length && expected.every((word, i) => word === actual[i]);
  return [{ label: 'Expected result', correct }];
}

module.exports = { answerKey, isPractice, isCoding, gradeExact };
