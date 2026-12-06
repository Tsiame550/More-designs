import { readFileSync, writeFileSync } from 'node:fs';

const [source, rubricFile, destination] = process.argv.slice(2);
if (!source || !rubricFile || !destination) throw Error('Provide the private answers, private project rubric and new output path');
const answers = new Map(JSON.parse(readFileSync(source)).map(record => [record.id, record]));
const rubric = readFileSync(rubricFile, 'utf8');
const { records } = JSON.parse(readFileSync(new URL('./questions.json', import.meta.url)));
for (const record of records) {
  const key = answers.get(record.id);
  if (record.kind === 'choice') {
    record.answer = record.options[key.correct];
    record.explanation = key.feedback;
  } else if (record.id.endsWith('-project')) {
    const quarter = record.id.match(/q([1-4])/)[1];
    const quarterCriteria = rubric.split('\n').find(line => line.startsWith('- Q' + quarter + ':'));
    if (!quarterCriteria) throw Error('Project rubric missing quarter ' + quarter);
    record.requireEvidenceOutcomes = true;
    record.criteria = [
      'Scientific accuracy: ' + quarterCriteria.slice(6), 'Labelled diagram or equivalent evidence',
      'Explanation in the learner’s own words', 'Apply the idea in a new example', 'Corrections after feedback',
    ].map(label => ({ label, points: 1 }));
  } else {
    record.criteria = [{ label: key.model_answer + ' ' + key.grading, points: 1 }];
  }
}
writeFileSync(destination, JSON.stringify({ records }), { flag: 'wx', mode: 0o600 });
