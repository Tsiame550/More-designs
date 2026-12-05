import { readFileSync } from 'node:fs';
import { createAssessmentRoute } from '../assessment-route.mjs';

export const assessmentRoute = createAssessmentRoute({
  week: 'week13',
  publicRecords: JSON.parse(readFileSync(new URL('./questions.json', import.meta.url))).records,
  privatePath: process.env.WEB_WEEK13_ANSWER_KEY,
  database: process.env.WEB_WEEK13_DATABASE,
  archiveActivities: ['LAB01', 'R01', 'T01', 'M01'],
  reviewToken: process.env.WEB_WEEK13_REVIEW_TOKEN,
});
