const { privateReader } = require('./javaWeek02Feedback');

const approvedFeedback = require('../private/learning/java-week03-feedback.json');

const prefix = 'java21-w03-';
const checkpoints = ['l01-s01', 'l01-s02', 'l01-s03', 'l02-s01', 'l02-s02',
  'l03-s01', 'l03-s02', 'l03-s03', 'l03-s04', 'l04-s01', 'l04-s02'];
const practiceIds = new Set([
  ...checkpoints.map(id => prefix + id + '-checkpoint'),
  ...Array.from({ length: 9 }, (_, i) => prefix + 'p0' + (i + 1)),
  ...['lab01', 'lab02', 'lab03', 'assignment', 'teachback'].map(id => prefix + id),
]);
const isPractice = id => practiceIds.has(id);
const isCoding = id => /^java21-w03-(?:lab0[1-3]|assignment)$/.test(id);

let cachedRoot, cached;
function answerKey() {
  const root = process.env.JAVA21_WEEK03_INSTRUCTOR_DIR;
  if (!root) return null;
  if (root === cachedRoot && cached) return cached;
  try {
    const read = privateReader(root);
    const data = JSON.parse(read('private/answer_key.json'));
    if (data.courseId !== 'java21' || data.weekId !== 'java21-w03' || !['1.0', '2.0'].includes(data.contentVersion)
        || !Array.isArray(data.activities)) return null;
    const supplied = new Map(data.activities.map(item => [item.id, { ...item, feedback: approvedFeedback[item.id] ?? item.feedback }]));
    if (supplied.size !== 44 || supplied.size !== data.activities.length) return null;
    const entries = new Map();
    for (let i = 1; i <= 10; i++) {
      const id = prefix + 'q' + String(i).padStart(2, '0');
      const item = supplied.get(id);
      if (item?.mode !== 'choice' || !/^[a-d]$/i.test(item.correctOptionId) || typeof item.feedback !== 'string') return null;
      entries.set(id, { modelAnswer: { optionId: item.correctOptionId }, feedback: item.feedback, answerRevision: '2.0' });
    }
    for (const id of practiceIds) {
      const item = supplied.get(id);
      if (!item || typeof item.modelAnswer !== 'string' || typeof item.feedback !== 'string'
          || !Array.isArray(item.criteria) || !item.criteria.length || !item.criteria.every(value => typeof value === 'string')) return null;
      const assignment = id === prefix + 'assignment';
      entries.set(id, {
        mode: item.mode === 'exact' ? 'week03-output' : item.mode,
        modelAnswer: item.modelAnswer,
        modelSource: isCoding(id) ? read(item.solution) : undefined,
        feedback: item.feedback,
        criteria: item.criteria,
        criterionWeights: assignment ? [4, 4, 4, 4, 2, 2] : undefined,
        masteryThreshold: assignment || id.endsWith('-checkpoint') ? .8 : undefined,
        answerRevision: '2.0',
      });
    }
    const readPredictions = [
      answer => answer.split('; ').map(field => field.split(': ')[1]),
      answer => answer.split('; ').map(field => field.split(': ')[1]),
      answer => [answer],
      answer => answer.split('; '),
      answer => /^(.+); stop at (\d+)$/.exec(answer)?.slice(1),
      answer => answer.split('; ').map(field => field.split(': ')[1]),
      answer => /^(\d+) visits; triangle row 3 has (\d+) stars$/.exec(answer)?.slice(1),
      answer => [answer],
      answer => /^Actual (\d+); repaired (\d+)$/.exec(answer)?.slice(1),
    ];
    for (const [index, parse] of readPredictions.entries()) {
      const id = prefix + 'i0' + (index + 1);
      const item = supplied.get(id);
      if (typeof item?.modelAnswer !== 'string' || typeof item.feedback !== 'string') return null;
      const expected = parse(item.modelAnswer);
      if (!expected?.length || !expected.every(Boolean)) return null;
      entries.set(id, { expected, feedback: item.feedback });
    }
    cachedRoot = root;
    cached = entries;
    return entries;
  } catch {
    return null;
  }
}

module.exports = { answerKey, isPractice, isCoding };
