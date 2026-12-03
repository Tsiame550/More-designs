const { privateReader } = require('./javaWeek02Feedback');

const prefix = 'java21-w15-';
const isPractice = id => /^java21-w15-(?:c(?:0[1-9]|10)|p0[1-9]|lab01|a01|t01)$/.test(id);
const isCoding = id => /^java21-w15-(?:lab01|a01)$/.test(id);
const counts = [3, 3, 3, 3, 3, 3, 3, 3, 3];
let cachedRoot, cached;

function answerKey() {
  const root = process.env.JAVA21_WEEK15_INSTRUCTOR_DIR;
  if (!root) return null;
  if (root === cachedRoot && cached) return cached;
  try {
    const read = privateReader(root);
    const { records } = JSON.parse(read('private/answer_key.json'));
    const experiments = JSON.parse(read('private/experiment_scenarios.json'));
    const entries = new Map();
    if (records.length !== 41 || experiments.length !== 9) return null;
    for (const item of records) {
      const key = item.id.toLowerCase();
      const id = prefix + key;
      if (id !== item.qualifiedId || entries.has(id)) return null;
      if (/^i0[1-9]$/.test(key) && item.kind === 'scenario') {
        const index = Number(key.at(-1)) - 1;
        const model = experiments.find(lab => lab.id === item.id);
        if (model?.scenarios.length !== counts[index]) return null;
        entries.set(id, { scenarios: model.scenarios.map(({ id, answer, explanation, acceptedAlternatives }) =>
          ({ id, answer, explanation, acceptedAlternatives })) });
        continue;
      }
      const quiz = /^q(?:0[1-9]|10)$/.test(key);
      if (!(isPractice(id) || quiz) || (quiz && item.kind !== 'exact') || !['exact', 'rubric', 'code'].includes(item.kind)
          || typeof item.answer !== 'string' || typeof item.explanation !== 'string') return null;
      const criteria = item.criteria.length ? item.criteria.map(row => row.replace(/ \d+$/, "")) : ['Matches the expected result'];
      const criterionWeights = item.criteria.length ? item.criteria.map(row => Number(row.match(/ \(?(\d+)\)?$/)?.[1] ?? item.points)) : [item.points];
      if (criterionWeights.reduce((sum, value) => sum + value, 0) !== item.points) return null;
      entries.set(id, {
        id, mode: item.kind === 'exact' ? 'week15-exact' : 'rubric',
        modelAnswer: item.answer.startsWith('See the private') ? undefined : item.answer,
        alternatives: item.acceptedAlternatives, feedback: item.explanation, criteria, criterionWeights,
        masteryThreshold: .8, answerRevision: '1.0',
      });
    }
    cachedRoot = root;
    cached = entries;
    return entries;
  } catch {
    return null;
  }
}

const { matches } = require('./javaWeek10Feedback');

function gradeExact(item, response) {
  const insensitive = /^(?:yes|no|true|false)$/i.test(item.modelAnswer);
  return [{ label: 'Expected result', correct: matches(response, item.modelAnswer, item.alternatives, !insensitive) }];
}

module.exports = { answerKey, isPractice, isCoding, gradeExact, matches };
