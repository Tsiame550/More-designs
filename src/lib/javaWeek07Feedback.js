const { privateReader } = require('./javaWeek02Feedback');

const approvedFeedback = require('../private/learning/java-week07-feedback.json');

const prefix = 'java21-w07-';
const isPractice = id => /^java21-w07-(?:c(?:0[1-9]|10)|p0[1-9]|lab01|a01|t01)$/.test(id);
const isCoding = id => /^java21-w07-(?:lab01|a01)$/.test(id);

let cachedRoot, cached;
function answerKey() {
  const root = process.env.JAVA21_WEEK07_INSTRUCTOR_DIR;
  if (!root) return null;
  if (root === cachedRoot && cached) return cached;
  try {
    const read = privateReader(root);
    const data = JSON.parse(read('private/answer_key.json'));
    if (data.week !== 'java21-w07' || data.records.length !== 40) return null;
    const entries = new Map();
    let scenarios = 0;
    for (const item of data.records) {
      const feedback = approvedFeedback[item.id];
      const id = prefix + item.id.toLowerCase();
      if (id !== item.qualifiedId || typeof item.answer !== 'string' || typeof item.explanation !== 'string'
          || entries.has(id)) return null;
      if (item.kind === 'scenario' && /^java21-w07-i0[1-8]$/.test(id)) {
        if (!item.scenarios?.length || !item.scenarios.every((scenario, index) => scenario.index === index
          && typeof scenario.answer === 'string' && typeof scenario.explanation === 'string')) return null;
        scenarios += item.scenarios.length;
        entries.set(id, { scenarios: item.scenarios.map((scenario, index) => ({
          ...scenario, explanation: feedback?.[index] ?? scenario.explanation,
        })), shape: item.id === 'I07' });
      } else if (item.kind === 'mcq' && /^java21-w07-q(?:0[1-9]|10)$/.test(id) && /^[A-D]$/.test(item.answer)) {
        entries.set(id, { modelAnswer: { optionId: item.answer }, feedback: feedback ?? item.explanation, answerRevision: '2.0' });
      } else if (isPractice(id)) {
        const references = [].concat(item.solutionFile || []);
        const criteria = (item.criteria?.length
          ? item.criteria : isCoding(id) ? ['Correct behavior and invariants', 'Required design and test evidence'] : ['Matches the expected result']);
        entries.set(id, {
          mode: item.kind === 'exact' ? 'week07-exact' : 'rubric',
          id,
          modelAnswer: item.answer,
          alternatives: item.acceptedAlternatives || [],
          feedback: feedback ?? item.explanation,
          criteria,
          criterionWeights: item.id === 'A01' ? [40, 25, 20, 15] : undefined,
          masteryThreshold: .8,
          modelSource: references.length ? references.map(file => '// ' + file.split('/').at(-1) + '\n' + read(file)).join('\n\n') : undefined,
          answerRevision: '2.0',
        });
      } else return null;
    }
    if (scenarios !== 22) return null;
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
    if (item.id.endsWith('-c02')) return text.replace(/\s*([();])\s*/g, '$1');
    if (item.id.endsWith('-p06') && /^[+-]?\d+(?:\.\d+)?$/.test(text)) return String(Number(text));
    return text.replace(/\s*(?:,|\r?\n)\s*/g, ',').replace(/[^\S\r\n]+/g, ' ');
  }
  const correct = [item.modelAnswer, ...item.alternatives].some(answer => normalize(answer) === normalize(response));
  return [{ label: 'Expected result', correct }];
}

module.exports = { answerKey, isPractice, isCoding, gradeExact };
