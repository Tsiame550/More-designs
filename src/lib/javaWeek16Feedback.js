const { privateReader } = require('./javaWeek02Feedback');
const { matches } = require('./javaWeek10Feedback');
const prefix = 'java21-w16-';
const isCoding = (id) => /^java21-w16-p(?:0[1-9]|[12]\d|30)$/.test(id);
const isReview = (id) =>
  /^java21-w16-(?:lab01|capstone|tb01|proposal)$/.test(id);
const isPractice = (id) =>
  isCoding(id) || isReview(id) || /^java21-w16-c(?:0[1-9]|10)$/.test(id);
const rubrics = {
  lab01: [
    ['Compile, package and run evidence', 50],
    ['Explanation', 30],
    ['Reproducibility', 20],
  ],
  capstone: [
    ['Features and rules', 30],
    ['Layered design and database', 20],
    ['Passing tests and measured coverage', 20],
    ['REST API and permissions', 15],
    ['Documentation and Git', 10],
    ['Demonstration', 5],
  ],
  tb01: [
    ['Request and layers', 30],
    ['Rules and persistence', 30],
    ['Failure and test evidence', 30],
    ['Improvement', 10],
  ],
  proposal: [['Scope and acceptance criteria approved', 100]],
};
let cachedRoot, cached;
function answerKey() {
  const root = process.env.JAVA21_WEEK16_INSTRUCTOR_DIR;
  if (root === cachedRoot && cached) return cached;
  try {
    const read = privateReader(root);
    const { records } = JSON.parse(read('private/answer_key.json'));
    const labs = JSON.parse(read('private/experiment_scenarios.json'));
    const publicQuestions = JSON.parse(read('questions.json')).records;
    if (records.length !== 62 || labs.length !== 9) return null;
    const entries = new Map();
    const addRubric = (id) => {
      const rubric = rubrics[id];
      entries.set(prefix + id, {
        mode: 'rubric',
        criteria: rubric.map((r) => r[0]),
        criterionWeights: rubric.map((r) => r[1]),
        masteryThreshold: 0.8,
      });
    };
    addRubric('proposal');
    for (const item of records) {
      const id = item.id.toLowerCase();
      if (item.qualifiedId !== prefix + id || entries.has(item.qualifiedId))
        return null;
      if (rubrics[id]) addRubric(id);
      else if (item.kind === 'scenario') {
        const lab = labs.find((l) => l.id === item.id);
        if (lab?.scenarios.length !== 3) return null;
        entries.set(item.qualifiedId, { scenarios: lab.scenarios });
      } else if (item.kind === 'choice') {
        const index = publicQuestions
          .find((q) => q.id === item.id)
          .options.indexOf(item.answer);
        if (index < 0) return null;
        entries.set(item.qualifiedId, {
          modelAnswer: { optionId: String.fromCharCode(97 + index) },
          feedback: item.explanation,
        });
      } else {
        entries.set(item.qualifiedId, {
          mode: 'week16-exact',
          modelAnswer: item.answer,
          feedback: item.explanation,
          alternatives: item.acceptedAlternatives || [],
          criteria: ['Expected result'],
          points: item.points,
        });
      }
    }
    cachedRoot = root;
    cached = entries;
    return entries;
  } catch {
    return null;
  }
}
function gradeExact(item, response) {
  return [
    {
      label: 'Expected result',
      correct: matches(
        response,
        item.modelAnswer,
        item.alternatives,
        !/^(?:yes|no|true|false)$/i.test(item.modelAnswer),
      ),
    },
  ];
}
module.exports = { answerKey, isCoding, isReview, isPractice, gradeExact };
