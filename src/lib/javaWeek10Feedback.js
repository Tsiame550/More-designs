const { privateReader } = require('./javaWeek02Feedback');

const prefix = 'java21-w10-';
const isPractice = id => /^java21-w10-(?:c(?:0[1-9]|10)|p0[1-9]|lab0[12]|a01|t01)$/.test(id);
const isCoding = id => /^java21-w10-(?:p0[36]|lab0[12]|a01)$/.test(id);
const counts = [3, 6, 3, 3, 4, 3, 2, 2];
const teachBack = ['List: suitable example and reason', 'Set: suitable example and reason',
  'Map: suitable example and reason', 'Queue: suitable example and reason'];
const caseSensitive = new Set(['c02', 'p02', 'p04']);
let cachedRoot, cached;

function answerKey() {
  const root = process.env.JAVA21_WEEK10_INSTRUCTOR_DIR;
  if (!root) return null;
  if (root === cachedRoot && cached) return cached;
  try {
    const read = privateReader(root);
    const { records } = JSON.parse(read('private/answer_key.json'));
    const experiments = JSON.parse(read('private/experiment_scenarios.json'));
    const entries = new Map();
    if (records.length !== 41 || experiments.length !== 8) return null;
    for (const item of records) {
      const key = item.id.toLowerCase();
      const id = prefix + key;
      if (id !== item.qualifiedId || entries.has(id)) return null;
      if (/^i0[1-8]$/.test(key) && item.kind === 'scenario') {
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
      let criteria = item.criteria.length ? item.criteria : ['Matches the expected result'];
      let criterionWeights = criteria.map(() => item.points / criteria.length);
      if (['lab01', 'lab02', 'a01'].includes(key)) {
        const rubric = item.criteria[0].split('; ').map(text => /^(\d+): (.+)$/.exec(text));
        criterionWeights = rubric.map(row => Number(row[1]));
        criteria = rubric.map(row => row[2].replace(/\.$/, ''));
      } else if (key === 't01') {
        criteria = teachBack;
        criterionWeights = [1, 1, 1, 1];
      }
      if (criterionWeights.reduce((sum, value) => sum + value, 0) !== item.points) return null;
      entries.set(id, {
        id, mode: item.kind === 'exact' ? 'week10-exact' : 'rubric',
        modelAnswer: item.answer.startsWith('See private/') ? undefined : item.answer,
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

function matches(response, expected, alternatives, sensitive = false) {
  const normalize = value => {
    const text = value.trim().replace(/^\[\s*(.*)\s*\]$/, '$1').trim().replace(/\s*,\s*/g, ',').replace(/\s+/g, ' ');
    return sensitive ? text : text.toLowerCase();
  };
  return [expected, ...alternatives].some(value => normalize(value) === normalize(response));
}

function gradeExact(item, response) {
  return [{ label: 'Expected result', correct: matches(response, item.modelAnswer, item.alternatives,
    caseSensitive.has(item.id.slice(prefix.length))) }];
}

module.exports = { answerKey, isPractice, isCoding, gradeExact, matches };
