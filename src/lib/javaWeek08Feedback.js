const { privateReader } = require('./javaWeek02Feedback');

const approvedFeedback = require('../private/learning/java-week08-feedback.json');

const prefix = 'java21-w08-';
const isPractice = id => /^java21-w08-(?:c(?:0[1-9]|10)|p0[1-9]|lab01|a01|t01)$/.test(id);
const isCoding = id => /^java21-w08-(?:p0[1-689]|lab01|a01)$/.test(id);
const rubricWeights = { LAB01: [50, 25, 15, 10], A01: [40, 25, 20, 15] };

let cachedRoot, cached;
function answerKey() {
  const root = process.env.JAVA21_WEEK08_INSTRUCTOR_DIR;
  if (!root) return null;
  if (root === cachedRoot && cached) return cached;
  try {
    const read = privateReader(root);
    const data = JSON.parse(read('private/answer_key.json'));
    if (data.week !== 'java21-w08' || data.records.length !== 70) return null;
    const entries = new Map();
    let scenarios = 0;
    for (const item of data.records) {
      const id = prefix + item.id.toLowerCase();
      const feedback = approvedFeedback[id];
      if (id !== item.qualifiedId || typeof item.answer !== 'string' || typeof item.explanation !== 'string'
          || entries.has(id)) return null;
      if (item.kind === 'scenario' && /^I0[1-8]$/.test(item.id)) {
        if (!item.scenarios?.length || !item.scenarios.every((scenario, index) => scenario.index === index
          && typeof scenario.answer === 'string' && typeof scenario.explanation === 'string')) return null;
        scenarios += item.scenarios.length;
        entries.set(id, {
          scenarios: item.scenarios.map(scenario => ({
            ...scenario, explanation: feedback?.[scenario.index] ?? scenario.explanation,
          })),
          numeric: ['I04', 'I08'].includes(item.id),
          insensitive: ['I03', 'I07'].includes(item.id),
        });
      } else if (item.kind === 'mcq' && /^(?:Q(?:0[1-9]|10)|E(?:0[1-9]|[12]\d|30))$/.test(item.id) && /^[A-D]$/.test(item.answer)) {
        entries.set(id, { modelAnswer: { optionId: item.answer }, feedback: feedback ?? item.explanation, answerRevision: '2.0' });
      } else if (isPractice(id) && ['exact', 'rubric', 'code'].includes(item.kind)) {
        const criteria = item.criteria?.length ? item.criteria : ['Matches the expected result'];
        entries.set(id, {
          mode: item.kind === 'exact' ? 'week08-exact' : 'rubric',
          id,
          modelAnswer: item.answer,
          alternatives: item.acceptedAlternatives || [],
          feedback: feedback ?? item.explanation,
          criteria,
          criterionWeights: rubricWeights[item.id] || criteria.map(() => 1 / criteria.length),
          masteryThreshold: .8,
          answerRevision: '2.0',
        });
      } else return null;
    }
    if (scenarios !== 25 || [...Array(30)].some((_, i) => !entries.has(prefix + 'e' + String(i + 1).padStart(2, '0')))) return null;
    cachedRoot = root;
    cached = entries;
    return entries;
  } catch {
    return null;
  }
}

function gradeExact(item, response) {
  function normalize(value) {
    const text = value.trim();
    if (item.id.endsWith('-c04') && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?: units)?$/.test(text)) return String(parseFloat(text));
    if (item.id.endsWith('-c02')) return text.replace(/\s*([().;])\s*/g, '$1');
    return text;
  }
  const correct = [item.modelAnswer, ...item.alternatives].some(answer => normalize(answer) === normalize(response));
  return [{ label: 'Expected result', correct }];
}

module.exports = { answerKey, isPractice, isCoding, gradeExact };
