import { readFileSync } from 'node:fs';
import { createAssessmentRoute } from '../assessment-route.mjs';

export const assessmentRoute = createAssessmentRoute({
  week: 'week24',
  publicRecords: JSON.parse(readFileSync(new URL('./questions.json', import.meta.url))).records,
  privatePath: process.env.WEB_WEEK24_ANSWER_KEY,
  database: process.env.WEB_WEEK24_DATABASE,
  archiveActivities: ['EVIDENCE'],
  reviewToken: process.env.WEB_WEEK24_REVIEW_TOKEN,
});
