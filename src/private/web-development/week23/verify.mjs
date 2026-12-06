import { readFileSync } from 'node:fs';
import { createAssessmentRoute } from '../assessment-route.mjs';

export const assessmentRoute = createAssessmentRoute({
  week: 'week23',
  publicRecords: JSON.parse(readFileSync(new URL('./questions.json', import.meta.url))).records,
  privatePath: process.env.WEB_WEEK23_ANSWER_KEY,
  database: process.env.WEB_WEEK23_DATABASE,
  archiveActivities: ['EVIDENCE'],
  reviewToken: process.env.WEB_WEEK23_REVIEW_TOKEN,
});
