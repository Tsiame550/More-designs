import { readFileSync } from 'node:fs';
import { createAssessmentRoute } from '../assessment-route.mjs';

export const assessmentRoute = createAssessmentRoute({
  week: 'week02',
  publicRecords: JSON.parse(readFileSync(new URL('./questions.json', import.meta.url))).records,
  privatePath: process.env.WEB_WEEK02_ANSWER_KEY,
  database: process.env.WEB_WEEK02_DATABASE,
  attachments: JSON.parse(readFileSync(new URL('./practical-files.json', import.meta.url))),
  reviewToken: process.env.WEB_WEEK02_REVIEW_TOKEN,
});
