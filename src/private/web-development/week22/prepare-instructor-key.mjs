// Run offline with the original package's private answers. Write outside served roots.
import { readFileSync, writeFileSync } from 'node:fs';

const [answersPath, output] = process.argv.slice(2);
if (!answersPath || !output) throw Error('Supply the private answers path and a new output path');
const answers = JSON.parse(readFileSync(answersPath, 'utf8'));
const { records } = JSON.parse(readFileSync(new URL('./questions.json', import.meta.url)));
for (const record of records) {
  if (record.id === 'EVIDENCE') {
    record.criteria = [
      { label: 'Reproducible test suite and disposable fixture evidence', points: 8 },
      { label: 'Successful and failure journeys with server permission checks', points: 8 },
      { label: 'Manual accessibility review and repair', points: 8 },
      { label: 'Five real measurements and dependency review', points: 6 },
      { label: 'Regression reproduction, repair and retest', points: 4 },
    ];
  } else {
    const expected = answers[record.id];
    if (typeof expected !== 'string' || !expected.trim()) throw Error('Missing concept answer');
    record.criteria = [{ label: expected + ' Accept equivalent explanations.', points: 1 }];
  }
}
writeFileSync(output, JSON.stringify({ records }), { flag: 'wx', mode: 0o600 });
