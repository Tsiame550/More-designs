import { readFileSync, writeFileSync } from 'node:fs';

const [source, rubricFile, destination] = process.argv.slice(2);
if (!source || !rubricFile || !destination) throw Error('Provide the private answers, private project rubric and new output path');
const answers = new Map(JSON.parse(readFileSync(source)).map(record => [record.id, record]));
const rubric = readFileSync(rubricFile, 'utf8');
const { records } = JSON.parse(readFileSync(new URL('./questions.json', import.meta.url)));
for (const record of records) {
  const key = answers.get(record.id);
  if (record.kind === 'choice') {
    record.answer = record.options[key.correctIndex];
    record.explanation = key.feedback;
  } else if (record.id.endsWith('-project')) {
    if (!rubric.includes('scientific accuracy, correct labels, evidence, explanation and model limitations')) {
      throw Error('Unexpected project rubric');
    }
    record.requireEvidenceOutcomes = true;
    record.criteria = ['Scientific accuracy', 'Correct labels', 'Evidence', 'Explanation', 'Model limitations']
      .map(label => ({ label, points: 1 }));
  } else {
    record.criteria = [{ label: key.acceptedConcepts + ' Accept equivalent wording.', points: 1 }];
  }
}
writeFileSync(destination, JSON.stringify({ records }), { flag: 'wx', mode: 0o600 });
