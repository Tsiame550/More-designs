import { readFileSync } from 'node:fs';
import { createAssessmentRoute } from '../assessment-route.mjs';

export const assessmentRoute = createAssessmentRoute({
  week: 'week14',
  publicRecords: JSON.parse(readFileSync(new URL('./questions.json', import.meta.url))).records,
  privatePath: process.env.WEB_WEEK14_ANSWER_KEY,
  database: process.env.WEB_WEEK14_DATABASE,
  archiveActivities: ['LAB01', 'R01', 'T01', 'M01'],
  reviewToken: process.env.WEB_WEEK14_REVIEW_TOKEN,
});
