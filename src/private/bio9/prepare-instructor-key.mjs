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
    const quarter = record.id.match(/q([1-4])/)[1];
    const criteria = rubric.match(new RegExp('^## Quarter ' + quarter + ':[^\\n]*\\n([^\\n]+)', 'm'))?.[1];
    if (!criteria) throw Error('Project rubric missing quarter ' + quarter);
    record.requireEvidenceOutcomes = true;
    record.criteria = criteria.replace(/\.$/, '').split(';').map(label => ({label: label.trim(), points: 1}));
    if (record.criteria.length !== record.points) throw Error('Project criterion count mismatch');
  } else {
    record.criteria = [{ label: key.sampleAnswer + ' ' + key.feedback, points: 1 }];
  }
}
writeFileSync(destination, JSON.stringify({ records }), { flag: 'wx', mode: 0o600 });
