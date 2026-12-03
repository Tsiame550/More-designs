const { privateReader } = require('./javaWeek02Feedback');

const prefix = 'java21-w09-';
const isPractice = id => /^java21-w09-(?:c(?:0[1-9]|10)|p0[1-9]|lab01|project02|t01)$/.test(id);
const isCoding = id => /^java21-w09-(?:p0[4-6]|lab01|project02)$/.test(id);
const scenarioCounts = [3, 3, 4, 4, 5, 4, 5, 4];
const rubricWeights = { LAB01: [40, 25, 20, 15], PROJECT02: [35, 25, 25, 15] };
let cachedRoot, cached;

function answerKey() {
  const root = process.env.JAVA21_WEEK09_INSTRUCTOR_DIR;
  if (!root) return null;
  if (root === cachedRoot && cached) return cached;
  try {
    const data = JSON.parse(privateReader(root)('private/answer_key.json'));
    if (data.records.length !== 40) return null;
    const entries = new Map();
    for (const item of data.records) {
      const id = prefix + item.id.toLowerCase();
      if (id !== item.qualifiedId || entries.has(id) || item.points !== 1
          || typeof item.answer !== 'string' || typeof item.explanation !== 'string') return null;
      if (item.kind === 'interactive' && /^I0[1-8]$/.test(item.id)) {
        if (item.scenarios?.length !== scenarioCounts[Number(item.id.at(-1)) - 1]
            || !item.scenarios.every((s, i) => s.id === String(i) && typeof s.answer === 'string'
              && typeof s.explanation === 'string')) return null;
        entries.set(id, { scenarios: item.scenarios });
      } else if (item.kind === 'mcq' && /^Q(?:0[1-9]|10)$/.test(item.id) && /^[A-D]$/.test(item.answer)) {
        entries.set(id, { modelAnswer: { optionId: item.answer }, feedback: item.explanation, answerRevision: '2.0' });
      } else if (isPractice(id) && ['exact', 'rubric', 'code'].includes(item.kind)) {
        const criteria = item.criteria?.length ? item.criteria : ['Matches the expected result'];
        entries.set(id, {
          mode: item.kind === 'exact' ? 'week09-exact' : 'rubric',
          modelAnswer: item.answer.startsWith('See private/') ? undefined : item.answer.replaceAll('\\n', '\n'),
          alternatives: item.acceptedAlternatives || [],
          feedback: item.explanation,
          criteria,
          criterionWeights: rubricWeights[item.id] || criteria.map(() => 1 / criteria.length),
          masteryThreshold: .8,
          answerRevision: '2.0',
        });
      } else return null;
    }
    cachedRoot = root;
    cached = entries;
    return entries;
  } catch {
    return null;
  }
}

function gradeExact(item, response) {
  const normalize = value => value.replaceAll('\\n', '\n').replaceAll('\r\n', '\n').trim().toLowerCase();
  return [{ label: 'Expected result', correct: [item.modelAnswer, ...item.alternatives]
    .some(answer => normalize(answer) === normalize(response)) }];
}

module.exports = { answerKey, isPractice, isCoding, gradeExact };
