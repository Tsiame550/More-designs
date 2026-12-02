const fs = require('node:fs');
const path = require('node:path');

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

function isPractice(id) {
  return /^java21-w02-(?:p0[1-9]|lab-[ab]|lab-evidence|assignment-evidence)$/.test(id);
}

let cachedDirectory, cached;
function answerKey() {
  const configured = process.env.JAVA21_WEEK02_INSTRUCTOR_DIR;
  if (!configured) return null;
  if (configured === cachedDirectory && cached) return cached;
  try {
    const directory = fs.realpathSync(configured);
    const repo = fs.realpathSync(path.join(__dirname, '../..'));
    const servedDirectories = [repo, fs.realpathSync(process.env.FRONTEND_DIR || repo)];
    const read = name => {
      const file = fs.realpathSync(path.join(directory, name));
      if (servedDirectories.some(root => {
        const relative = path.relative(root, file);
        return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
      })) throw new Error('Instructor material must be outside served roots.');
      return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
    };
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
    cachedDirectory = configured;
    cached = entries;
    return entries;
  } catch {
    return null;
  }
}

module.exports = { answerKey, isPractice };
