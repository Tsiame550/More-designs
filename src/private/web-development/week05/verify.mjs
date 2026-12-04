import { readFileSync } from 'node:fs';
import { createAssessmentRoute } from '../assessment-route.mjs';

export const assessmentRoute = createAssessmentRoute({
  week: 'week05',
  publicRecords: JSON.parse(readFileSync(new URL('./questions.json', import.meta.url))).records,
  privatePath: process.env.WEB_WEEK05_ANSWER_KEY,
  database: process.env.WEB_WEEK05_DATABASE,
  archiveActivities: ['L01', 'R01', 'T01', 'M01'],
  reviewToken: process.env.WEB_WEEK05_REVIEW_TOKEN,
});
