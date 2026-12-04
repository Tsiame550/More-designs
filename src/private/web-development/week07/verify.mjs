import { readFileSync } from 'node:fs';
import { createAssessmentRoute } from '../assessment-route.mjs';

export const assessmentRoute = createAssessmentRoute({
  week: 'week07',
  publicRecords: JSON.parse(readFileSync(new URL('./questions.json', import.meta.url))).records,
  privatePath: process.env.WEB_WEEK07_ANSWER_KEY,
  database: process.env.WEB_WEEK07_DATABASE,
  archiveActivities: ['L01', 'R01', 'T01', 'M01'],
  reviewToken: process.env.WEB_WEEK07_REVIEW_TOKEN,
});
