// Run offline with the original package's private answers. Write outside served roots.
import { readFileSync, writeFileSync } from 'node:fs';

const [answersPath, output] = process.argv.slice(2);
if (!answersPath || !output) throw Error('Supply the private answers path and a new output path');
const answers = JSON.parse(readFileSync(answersPath, 'utf8'));
const { records } = JSON.parse(readFileSync(new URL('./questions.json', import.meta.url)));
for (const record of records) {
  if (record.id === 'EVIDENCE') {
    record.requireEvidenceOutcomes = true;
    record.criteria = [
      { label: 'Original contribution and scope', points: 1 },
      { label: 'Full-stack correctness', points: 1 },
      { label: 'Quality and repair', points: 1 },
      { label: 'Reproducibility and operations', points: 1 },
      { label: 'Communication and reflection', points: 1 },
    ];
  } else {
    const expected = answers[record.qualifiedId];
    if (typeof expected !== 'string' || !expected.trim()) throw Error('Missing concept answer');
    record.criteria = [{ label: expected + ' Accept equivalent explanations.', points: 1 }];
  }
}
writeFileSync(output, JSON.stringify({ records }), { flag: 'wx', mode: 0o600 });
