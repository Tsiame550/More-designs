// Run offline with the original package's private answers. Write outside served roots.
import { readFileSync, writeFileSync } from 'node:fs';

const [answersPath, output] = process.argv.slice(2);
if (!answersPath || !output) throw Error('Supply the private answers path and a new output path');
const answers = JSON.parse(readFileSync(answersPath, 'utf8'));
const { records } = JSON.parse(readFileSync(new URL('./questions.json', import.meta.url)));
for (const record of records) {
  if (record.id === 'EVIDENCE') {
    record.criteria = [
      { label: 'Meaningful Git history and review', points: 1 },
      { label: 'Actual repeatable build and non-root runtime evidence', points: 1 },
      { label: 'Actual local release checks and restore rehearsal', points: 1 },
      { label: 'Health, log and metric diagnosis and recovery', points: 1 },
      { label: 'Accurate disclosure of gaps', points: 1 },
    ];
  } else {
    const expected = answers[record.qualifiedId];
    if (typeof expected !== 'string' || !expected.trim()) throw Error('Missing concept answer');
    record.criteria = [{ label: expected + ' Accept equivalent explanations.', points: 1 }];
  }
}
writeFileSync(output, JSON.stringify({ records }), { flag: 'wx', mode: 0o600 });
