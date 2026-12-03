// The instructor package is supplied through server configuration.
const approved = require('../private/learning/java-week01-feedback.json');
const prefix = 'java21-w01-';
const checkpointKeys = ['l01-a', 'l01-b', 'l02-a', 'l02-b', 'l03-a', 'l03-b', 'l03-c', 'l04'];
const activityKeys = new Map([
  ...[31, 43, 57, 86, 101, 118, 131, 159].map((number, index) => ['check-' + number, checkpointKeys[index]]),
  ...Array.from({ length: 9 }, (_, index) => ['practice-' + (180 + index * 2), 'p0' + (index + 1)]),
  ...[167, 171, 174].map((number, index) => ['lab-' + number, 'lab-0' + (index + 1)]),
  ['assignment-evidence', 'assignment'],
  ['lab-evidence', 'lab-evidence'],
  ['teach-back', 'teach-back'],
]);

let previousConfig, cached;
function answerKey() {
  const config = process.env.JAVA21_WEEK01_FEEDBACK_BASE64 || '';
  if (config === previousConfig) return cached;
  previousConfig = config;
  cached = null;
  try {
    if (!config) return null;
    const { courseId, weekId, contentVersion, answerRevision, activities } = JSON.parse(Buffer.from(config, 'base64').toString('utf8'));
    if (courseId !== 'java21' || weekId !== 'java21-w01' || !((contentVersion === '1.0' && answerRevision === '1.1') || (contentVersion === '2.0' && answerRevision === '2.0-clarity'))) return null;
    const entries = new Map(activities.map(item => [item.id, item]));
    const required = [...activityKeys.values(), ...Array.from({ length: 10 }, (_, i) => 'q' + String(i + 1).padStart(2, '0'))];
    if (entries.size !== activities.length || required.some(id => {
      const item = entries.get(prefix + id);
      return !item || item.modelAnswer == null || typeof item.feedback !== 'string'
        || !Array.isArray(item.criteria) || !item.criteria.every(criterion => typeof criterion === 'string')
        || (id.startsWith('q') && (item.mode !== 'single_choice' || !/^[abc]$/i.test(item.modelAnswer.optionId)));
    })) return null;
    for (const item of approved.activities) {
      const entry = entries.get(item.id);
      if (!entry) return null;
      entries.set(item.id, { ...entry, feedback: item.feedback, answerRevision: approved.answerRevision });
    }
    cached = entries;
  } catch {
    // Treat malformed configuration as unavailable without logging instructor material.
  }
  return cached;
}

function practiceKey(activityId) {
  return activityId.startsWith(prefix) && activityKeys.get(activityId.slice(prefix.length));
}

function gradePractice(item, response) {
  const normalizeOutput = value => value.replace(/\r\n/g, '\n').replace(/\n$/, '');
  let results = null;

  if (item.mode === 'week16-exact') {
    results = require('./javaWeek16Feedback').gradeExact(item, response);
  } else if (item.mode === 'week15-exact') {
    results = require('./javaWeek15Feedback').gradeExact(item, response);
  } else if (item.mode === 'week14-exact') {
    results = require('./javaWeek14Feedback').gradeExact(item, response);
  } else if (item.mode === 'week13-exact') {
    results = require('./javaWeek13Feedback').gradeExact(item, response);
  } else if (item.mode === 'week12-exact') {
    results = require('./javaWeek12Feedback').gradeExact(item, response);
  } else if (item.mode === 'week11-exact') {
    results = require('./javaWeek11Feedback').gradeExact(item, response);
  } else if (item.mode === 'week10-exact') {
    results = require('./javaWeek10Feedback').gradeExact(item, response);
  } else if (item.mode === 'week09-exact') {
    results = require('./javaWeek09Feedback').gradeExact(item, response);
  } else if (item.mode === 'week08-exact') {
    results = require('./javaWeek08Feedback').gradeExact(item, response);
  } else if (item.mode === 'week07-exact') {
    results = require('./javaWeek07Feedback').gradeExact(item, response);
  } else if (item.mode === 'week06-exact') {
    results = require('./javaWeek06Feedback').gradeExact(item, response);
  } else if (item.mode === 'week05-exact') {
    results = require('./javaWeek05Feedback').gradeExact(item, response);
  } else if (item.mode === 'week04-output' || item.mode === 'yes-no') {
    const normalize = value => value.replace(/\r\n/g, '\n').trim();
    const canonical = value => {
      const result = normalize(value);
      if (item.mode === 'yes-no') return ({ no: 'false', yes: 'true' })[result.toLowerCase()] || result.toLowerCase();
      if (['Yes', 'No'].includes(item.modelAnswer)) return result.toLowerCase().replace(/[.!]$/, '');
      if (item.modelAnswer.includes(',')) return result.split(',').map(part => part.trim()).join(',');
      return result;
    };
    const actual = canonical(response);
    results = [{ label: 'Expected result', correct: Boolean(actual) && actual === canonical(item.modelAnswer) }];
  } else if (item.mode === 'week03-output') {
    const normalize = value => value.replace(/\r\n/g, '\n').trim().split(/ *[,\n] */).join('\n');
    const actual = normalize(response);
    results = [{ label: 'Expected output', correct: Boolean(actual) && actual === normalize(item.modelAnswer) }];
  } else if (item.mode === 'exact_output') {
    const actual = normalizeOutput(response);
    results = [{ label: 'Exact output', correct: actual.length > 0 && actual === normalizeOutput(item.modelAnswer) }];
  } else if (item.mode === 'numeric_tuple') {
    const actual = response.trim().split(/[,\s]+/);
    const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
    results = item.modelAnswer.map((expected, index) => ({
      label: 'Prediction ' + (index + 1),
      correct: numeric.test(actual[index] ?? '') && Number(actual[index]) === expected,
    }));
    if (actual.length > results.length) results.push({ label: 'No extra entries', correct: false });
  } else if (item.mode === 'commands' || item.mode === 'sequence') {
    const actual = response.split(item.mode === 'commands' ? /[;\n]/ : /[→,\n]/).map(part => part.trim()).filter(Boolean);
    results = item.modelAnswer.map((expected, index) => ({
      label: (item.mode === 'commands' ? 'Command ' : 'Position ') + (index + 1),
      correct: (item.mode === 'sequence' ? actual[index]?.toLowerCase() : actual[index])
        === (item.mode === 'sequence' ? expected.toLowerCase() : expected),
    }));
    if (actual.length > results.length) results.push({ label: 'No extra entries', correct: false });
  }

  const status = !results ? 'Pending review' : results.every(result => result.correct) ? 'Correct'
    : results.some(result => result.correct) ? 'Partially correct' : 'Incorrect';
  return { status, modelAnswer: item.modelAnswer, modelSource: item.modelSource, explanation: item.feedback, criteria: item.criteria, criterionWeights: item.criterionWeights, masteryThreshold: item.masteryThreshold, results, answerRevision: item.answerRevision };
}

module.exports = { answerKey, practiceKey, gradePractice };
