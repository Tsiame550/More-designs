const { answerKey, gradePractice } = require('./javaWeek01Feedback');

const ids = ['i01-predict', 'i02-predict', 'i03-recognition', 'i04-predict', 'i05-classify']
  .map(id => 'java21-w01-' + id);
const isLab = id => ids.includes(id);
const messages = ['Hello, Java!', 'Welcome to my course'];
const categories = ['Compilation', 'Runtime', 'Logic'];
const anatomy = ['class', 'method', 'statement'];
const actions = [
  ['reverse', 'check', 'step'],
  ['compile', 'edit', 'check', 'run'],
  [...['class', 'method', 'statement', 'braces', 'semicolon'].map(part => 'pick-' + part), 'check'],
  ['check', 'step', 'prev'],
  ['check', 'next', 'prev', 'retry'],
];

function gradeLab(id, response) {
  const item = answerKey()?.get(id);
  if (!item) return { unavailable: true };
  let input;
  try { input = JSON.parse(response); } catch { return null; }
  const kind = ids.indexOf(id) + 1;
  const { journal, variant } = input || {};
  if (!['default', 'prose'].includes(variant) || (kind !== 1 && variant !== 'default')
      || !Array.isArray(journal) || !journal.length || journal.length > 512) return null;

  const checks = new Set();
  const model = item.modelAnswer;
  const categoriesByCase = kind === 5 ? Object.keys(model) : [];
  let step = 0;
  let reversed = false;
  let message = 0;
  let artifact = null;
  let selectedCase = 0;
  let prediction = null;
  let feedback = null;
  const grade = (submitted, expected, details) => {
    const results = details || [{ label: 'Prediction', correct: submitted === expected }];
    const earned = results.filter(result => result.correct).length;
    feedback = {
      status: earned === results.length ? 'Correct' : earned ? 'Partially correct' : 'Incorrect',
      submittedAnswer: submitted, modelAnswer: expected, results, earned, maxPoints: results.length,
      explanation: item.feedback, criteria: item.criteria, answerRevision: item.answerRevision || '1.1',
    };
    prediction = feedback.status === 'Correct';
  };

  for (const record of journal) {
    if (!Array.isArray(record) || record.length !== 2) return null;
    const [action, fields] = record;
    if (!actions[kind - 1]?.includes(action) || !fields || typeof fields !== 'object' || Array.isArray(fields)
        || Object.values(fields).some(value => typeof value !== 'string' || value.length > 1000)) return null;
    if (action === 'check') {
      if (kind === 1) {
        const key = variant === 'prose' ? (reversed ? 'proseReversed' : 'proseDefault') : (reversed ? 'reversed' : 'default');
        const expected = model[key];
        if (![model.default, model.reversed, model.proseDefault, model.proseReversed].includes(fields.prediction)) return null;
        grade(fields.prediction, expected);
      } else if (kind === 2) {
        if (artifact === null || !messages.includes(fields.prediction)) return null;
        const expected = model[artifact === 0 ? 'beforeRecompile' : 'afterRecompile'];
        grade(fields.prediction, expected);
      } else if (kind === 3) {
        const submitted = Object.fromEntries(anatomy.map(part => [part, fields[part] || '']));
        grade(submitted, model, anatomy.map(part => ({ label: part, correct: submitted[part] === model[part] })));
        if (prediction) checks.add('recognition');
      } else if (kind === 4) {
        if (!fields.prediction) return null;
        grade(fields.prediction, model, gradePractice(item, fields.prediction).results);
        if (prediction) checks.add('output');
      } else {
        if (!categories.includes(fields.category)) return null;
        grade(fields.category, model[categoriesByCase[selectedCase]]);
        if (prediction) checks.add(selectedCase);
      }
    } else if (action === 'reverse') {
      reversed = !reversed;
      step = 0;
      prediction = null;
    } else if (action === 'step') {
      if (prediction === null || step >= (kind === 1 ? 2 : 4)) return null;
      step++;
      if (kind === 1 && step === 2 && prediction) checks.add(reversed);
    } else if (action === 'compile') {
      artifact = message;
      prediction = null;
    } else if (action === 'edit') {
      message = 1 - message;
      prediction = null;
    } else if (action === 'run') {
      if (artifact === null || prediction === null) return null;
      if (artifact === 0 && message === 1) {
        if (prediction) checks.add('stale');
      }
      if (checks.has('stale') && prediction && artifact === 1 && message === 1) checks.add('fresh');
    } else if (kind === 4 && action === 'prev') {
      if (step === 0) return null;
      step--;
    } else if (kind === 5) {
      if (action === 'next') {
        if (selectedCase === 2 || prediction === null) return null;
        selectedCase++;
      }
      if (action === 'prev') {
        if (selectedCase === 0) return null;
        selectedCase--;
      }
      prediction = null;
    }
  }
  if (!feedback) return null;
  const needed = [2, 2, 1, 1, 3][kind - 1];
  return { ...feedback, mastered: checks.size === needed, completedChecks: checks.size, requiredChecks: needed };
}

module.exports = { isLab, gradeLab };
