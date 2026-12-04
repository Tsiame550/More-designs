import { readFileSync } from 'node:fs';
import { createAssessmentRoute } from '../assessment-route.mjs';

export const assessmentRoute = createAssessmentRoute({
  week: 'week01',
  publicRecords: JSON.parse(readFileSync(new URL('./questions.json', import.meta.url))).records,
  privatePath: process.env.WEB_WEEK01_ANSWER_KEY,
  database: process.env.WEB_WEEK01_DATABASE,
  reviewToken: process.env.WEB_WEEK01_REVIEW_TOKEN,
});
