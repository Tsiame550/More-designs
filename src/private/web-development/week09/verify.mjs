import { readFileSync } from 'node:fs';
import { createAssessmentRoute } from '../assessment-route.mjs';

export const assessmentRoute = createAssessmentRoute({
  week: 'week09',
  publicRecords: JSON.parse(readFileSync(new URL('./questions.json', import.meta.url))).records,
  privatePath: process.env.WEB_WEEK09_ANSWER_KEY,
  database: process.env.WEB_WEEK09_DATABASE,
  archiveActivities: ['L01', 'R01', 'T01', 'M01'],
  reviewToken: process.env.WEB_WEEK09_REVIEW_TOKEN,
});
