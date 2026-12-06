import { readFileSync } from 'node:fs';
import { createAssessmentRoute } from '../web-development/assessment-route.mjs';

export const assessmentRoute = createAssessmentRoute({
  week: 'bio9',
  publicRecords: JSON.parse(readFileSync(new URL('./questions.json', import.meta.url))).records,
  privatePath: process.env.BIO9_ANSWER_KEY,
  database: process.env.BIO9_DATABASE,
  archiveActivities: [1, 2, 3, 4].map(quarter => `bio9-q${quarter}-project`),
  reviewToken: process.env.BIO9_REVIEW_TOKEN,
});
