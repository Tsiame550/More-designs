const fs = require('node:fs');
const path = require('node:path');

const approved = require('../private/learning/java-week02-feedback.json');

const prefix = 'java21-w02-';
const labFiles = {
  [prefix + 'lab-a']: 'UnitConverter.java',
  [prefix + 'lab-b']: 'TipCalculator.java',
  [prefix + 'assignment-evidence']: 'CompoundInterest.java',
};
const criteria = {
  [prefix + 'lab-a']: ['Correct input and types', 'Correct constant and calculation', 'Output has two decimal places', 'Actual output recorded for the three test cases'],
  [prefix + 'lab-b']: ['Correct input and types', 'Correct tip and total calculations', 'Output has two decimal places', 'Actual output recorded for the three test cases'],
  [prefix + 'lab-evidence']: ['Both source files submitted', 'Predicted and observed outputs compared', 'Any discrepancy explained'],
  [prefix + 'assignment-evidence']: ['Correct input and types', 'Correct formula and units', 'Formatted output', 'Evidence for all four tests', 'Clear naming and README explanation'],
};

const aliases = new Map([
  [prefix + 'lab-evidence', prefix + 'lab-review'],
  [prefix + 'assignment-evidence', prefix + 'assignment'],
  [prefix + 'l03-s02-checkpoint', prefix + 'precision-prediction'],
]);
const extendedPractice = Array.from({ length: 10 }, (_, index) => prefix + [
  'l01-s01', 'l01-s02', 'l01-s03', 'l02-s01', 'l02-s02', 'l02-s03', 'l03-s01', 'l03-s02', 'l04-s01', 'l04-s02',
][index] + '-checkpoint').concat(['lab-a-prediction', 'precision-prediction', 'teach-back', 'review-program'].map(id => prefix + id));
const legacyPractice = new Set([...Object.keys(criteria), ...Array.from({ length: 9 }, (_, i) => prefix + 'p0' + (i + 1))]);

function isPractice(id) {
  return legacyPractice.has(id) || extendedPractice.includes(id);
}

function privateReader(directory) {
  const root = fs.realpathSync(directory);
  const repo = fs.realpathSync(path.join(__dirname, '../..'));
  const servedDirectories = [repo, fs.realpathSync(process.env.FRONTEND_DIR || repo)];
  return name => {
    const file = fs.realpathSync(path.join(root, name));
    const fromDirectory = path.relative(root, file);
    const outside = relative => relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative);
    if (outside(fromDirectory) || servedDirectories.some(dir => !outside(path.relative(dir, file)))) {
      throw new Error('Instructor material must be within the configured directory and outside served roots.');
    }
    return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  };
}

function addendumKey(read) {
  const data = JSON.parse(read('Java_Week02_Answer_Key.json'));
  if (data.courseId !== 'java21' || data.weekId !== 'java21-w02' || !((data.contentVersion === '1.0' && data.answerRevision === '1.1')
        || (data.contentVersion === '2.0' && data.answerRevision === '2.0')) || !Array.isArray(data.activities)) return null;
  const supplied = new Map(data.activities.map(item => [item.id, { ...item, feedback: approved.feedback[item.id] ?? item.feedback }]));
  if (supplied.size !== data.activities.length) return null;
  const entries = new Map();
  for (let number = 1; number <= 10; number++) {
    const id = prefix + 'q' + String(number).padStart(2, '0');
    const item = supplied.get(id);
    if (item?.mode !== 'single_choice' || !/^[abc]$/i.test(item.correct) || typeof item.feedback !== 'string') return null;
    entries.set(id, { modelAnswer: { optionId: item.correct }, feedback: item.feedback, answerRevision: approved.answerRevision });
  }
  for (const id of [...legacyPractice, ...extendedPractice]) {
    const sourceId = id.endsWith('l03-s02-checkpoint') ? id : aliases.get(id) || id;
    const item = supplied.get(sourceId);
    if (!item || item.modelAnswer == null || typeof item.feedback !== 'string'
        || !Array.isArray(item.criteria) || !item.criteria.length || !item.criteria.every(criterion => typeof criterion === 'string')) return null;
    const related = id.endsWith('l03-s02-checkpoint') ? supplied.get(aliases.get(id)) : null;
    const modelSource = item.reference ? read(item.reference) : null;
    entries.set(id, {
      mode: item.mode,
      modelAnswer: item.modelAnswer,
      modelSource,
      feedback: related ? item.feedback + ' ' + related.feedback : item.feedback,
      criteria: [...new Set([...item.criteria, ...(related?.criteria || [])])],
      answerRevision: approved.answerRevision,
    });
  }
  for (let number = 1; number <= 8; number++) {
    const id = prefix + 'i0' + number;
    const item = supplied.get(id);
    if (item) entries.set(id, { ...item, increment: item.incrementTrace?.join(',') });
  }
  return entries;
}

let cachedDirectory, cached;
function answerKey() {
  const addendum = process.env.JAVA21_WEEK02_FEEDBACK_DIR;
  const legacy = process.env.JAVA21_WEEK02_INSTRUCTOR_DIR;
  const configured = addendum || legacy;
  if (!configured) return null;
  const cacheKey = JSON.stringify([addendum, legacy]);
  if (cacheKey === cachedDirectory && cached) return cached;
  try {
    const read = privateReader(configured);
    if (addendum) {
      cached = addendumKey(read);
      cachedDirectory = cacheKey;
      return cached;
    }
    const quiz = JSON.parse(read('instructor_quiz.json'));
    const practice = JSON.parse(read('instructor_practice.json'));
    const entries = new Map();
    for (const item of quiz) {
      if (!/^java21-w02-q(?:0[1-9]|10)$/.test(item.id) || !/^[abc]$/i.test(item.correct)
          || typeof item.feedback !== 'string' || entries.has(item.id)) return null;
      entries.set(item.id, { modelAnswer: { optionId: item.correct }, feedback: item.feedback });
    }
    if (entries.size !== 10) return null;
    for (const item of practice) {
      if (!/^java21-w02-p0[1-9]$/.test(item.id) || typeof item.solution !== 'string' || entries.has(item.id)) return null;
      entries.set(item.id, {
        mode: 'rubric', modelAnswer: item.solution,
        criteria: ['Check the result against the model.', 'Explain how you got the result and meet all constraints in the prompt.'],
        feedback: 'Compare your result and reasoning with the model. Equivalent correct solutions are valid.',
      });
    }
    if (entries.size !== 19) return null;
    for (const [id, rubric] of Object.entries(criteria)) {
      entries.set(id, {
        mode: 'evidence',
        modelAnswer: labFiles[id] ? read(path.join('instructor_examples', labFiles[id]))
          : 'For each program, record the input, the predicted result, the actual result, and an explanation of any difference.',
        criteria: rubric,
        feedback: 'Review your actual Java 21 run evidence against the criteria. The example is one valid implementation.',
      });
    }
    for (const [id, item] of entries) {
      item.feedback = approved.feedback[aliases.get(id) || id] ?? item.feedback;
      item.answerRevision = approved.answerRevision;
    }
    cachedDirectory = cacheKey;
    cached = entries;
    return entries;
  } catch {
    return null;
  }
}

module.exports = { answerKey, isPractice, privateReader };
