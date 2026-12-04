import { readFileSync } from 'node:fs';
import { createAssessmentRoute } from '../assessment-route.mjs';

export const assessmentRoute = createAssessmentRoute({
  week: 'week03',
  publicRecords: JSON.parse(readFileSync(new URL('./questions.json', import.meta.url))).records,
  privatePath: process.env.WEB_WEEK03_ANSWER_KEY,
  database: process.env.WEB_WEEK03_DATABASE,
  attachments: JSON.parse(readFileSync(new URL('./practical-files.json', import.meta.url))),
  reviewToken: process.env.WEB_WEEK03_REVIEW_TOKEN,
});
