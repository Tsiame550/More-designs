const { privateReader } = require('./javaWeek02Feedback');

const approvedFeedback = require('../private/learning/java-week04-feedback.json');

const prefix = 'java21-w04-';
const screens = [
  'l01-s01', 'l01-s02', 'l01-s03', 'l01-s04', 'l02-s01', 'l02-s02',
  'l03-s01', 'l03-s02', 'l03-s03', 'l04-s01', 'l04-s02',
];
const records = new Map([
  ...screens.map((id, index) => [prefix + id + '-checkpoint', 'C' + String(index + 1).padStart(2, '0')]),
  ...Array.from({ length: 9 }, (_, i) => [prefix + 'p0' + (i + 1), 'P0' + (i + 1)]),
  ...['lab01', 'lab02', 'lab03'].map(id => [prefix + id, id.toUpperCase()]),
  [prefix + 'assignment', 'A01'],
  [prefix + 'teachback', 'T01'],
]);
const exact = new Set(['C02', 'C03', 'C04', 'C06', 'C07', 'C10', 'C11', 'P02', 'P05']);
const isPractice = id => records.has(id);
const isCoding = id => /^java21-w04-(?:lab0[1-3]|assignment)$/.test(id);

let cachedRoot, cached;
function answerKey() {
  const root = process.env.JAVA21_WEEK04_INSTRUCTOR_DIR;
  if (!root) return null;
  if (root === cachedRoot && cached) return cached;
  try {
    const read = privateReader(root);
    const data = JSON.parse(read('private/answer_key.json'));
    if (data.course !== 'java21' || data.week !== 'java21-w04' || !['1.0', '2.0'].includes(data.contentVersion)
        || !Array.isArray(data.records)) return null;
    const supplied = new Map(data.records.map(item => [item.id, { ...item, explanation: approvedFeedback[item.id] ?? item.explanation }]));
    if (supplied.size !== 43 || supplied.size !== data.records.length) return null;
    const entries = new Map();
    for (let i = 1; i <= 10; i++) {
      const number = String(i).padStart(2, '0');
      const item = supplied.get('Q' + number);
      if (item?.type !== 'choice' || !/^[A-D]$/.test(item.answer) || typeof item.explanation !== 'string') return null;
      entries.set(prefix + 'q' + number, { modelAnswer: { optionId: item.answer }, feedback: item.explanation, answerRevision: '2.0' });
    }
    for (const [id, alias] of records) {
      const item = supplied.get(alias);
      if (!item || typeof item.answer !== 'string' || typeof item.explanation !== 'string') return null;
      const rubric = item.rubric?.length ? item.rubric : ['Meets the request and explains the relevant Java behavior.'];
      const weighted = alias === 'A01';
      const criteria = weighted ? rubric.map(item => item.criterion) : rubric;
      if (!criteria.every(value => typeof value === 'string')) return null;
      const criterionWeights = weighted ? rubric.map(item => item.points) : undefined;
      if (weighted && criterionWeights.some(points => !Number.isFinite(points) || points <= 0)) return null;
      entries.set(id, {
        mode: exact.has(alias) ? (alias === 'C11' ? 'yes-no' : 'week04-output') : 'rubric',
        modelAnswer: item.answer,
        modelSource: isCoding(id) ? read(item.referenceFile) : undefined,
        feedback: item.explanation,
        criteria,
        criterionWeights,
        masteryThreshold: alias.startsWith('C') || weighted ? .8 : undefined,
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

module.exports = { answerKey, isPractice, isCoding };
