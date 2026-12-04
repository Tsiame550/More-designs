import { readFileSync } from 'node:fs';
import { createAssessmentRoute } from '../assessment-route.mjs';

export const assessmentRoute = createAssessmentRoute({
  week: 'week04',
  publicRecords: JSON.parse(readFileSync(new URL('./questions.json', import.meta.url))).records,
  privatePath: process.env.WEB_WEEK04_ANSWER_KEY,
  database: process.env.WEB_WEEK04_DATABASE,
  attachments: JSON.parse(readFileSync(new URL('./practical-files.json', import.meta.url))),
  archiveActivity: "M01",
  reviewToken: process.env.WEB_WEEK04_REVIEW_TOKEN,
});
