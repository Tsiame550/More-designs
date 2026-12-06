import { readFileSync } from 'node:fs';
import { createAssessmentRoute } from '../assessment-route.mjs';

export const assessmentRoute = createAssessmentRoute({
  week: 'week22',
  publicRecords: JSON.parse(readFileSync(new URL('./questions.json', import.meta.url))).records,
  privatePath: process.env.WEB_WEEK22_ANSWER_KEY,
  database: process.env.WEB_WEEK22_DATABASE,
  archiveActivities: ['EVIDENCE'],
  reviewToken: process.env.WEB_WEEK22_REVIEW_TOKEN,
});
