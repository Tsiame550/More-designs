import { readFileSync, writeFileSync } from 'node:fs';
import { equivalentMath } from './equivalence.mjs';

const [source, rubricFile, destination] = process.argv.slice(2);
if (!source || !rubricFile || !destination) throw Error('Provide the private answers, rubric and a new output path');
const answers = new Map(JSON.parse(readFileSync(source, 'utf8')).map(record => [record.id, record]));
const rubric = readFileSync(rubricFile, 'utf8');
if (!rubric.includes('concept understood; method mathematically valid')) throw Error('Unexpected project rubric');
const { records } = JSON.parse(readFileSync(new URL('./questions.json', import.meta.url)));
for (const record of records) {
  if (record.id.endsWith('-project')) {
    record.requireEvidenceOutcomes = true;
    record.criteria = [
      'Concept understood', 'Method mathematically valid', 'Answer and units correct',
      'Reasoning communicated', 'Checked against the original question',
    ].map(label => ({ label, points: 1 }));
    continue;
  }
  const key = answers.get(record.id);
  if (!key) throw Error('Missing answer for ' + record.id);
  record.criteria = [{label: [key.answer, key.feedback, key.grading].filter(Boolean).join(' '), points: 1}];
  if (/-p\d+$/.test(record.id) && equivalentMath(key.answer, key.answer)
      && !/\b(?:explain|why|show|expanded|simplest|as a fraction|as a decimal|power|estimate)\b/i.test(record.question)) {
    record.mathAnswer = key.answer;
    record.explanation = key.feedback;
  }
}
writeFileSync(destination, JSON.stringify({records}), {flag:'wx',mode:0o600});
