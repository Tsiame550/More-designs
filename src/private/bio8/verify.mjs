import { readFileSync } from 'node:fs';
import { createAssessmentRoute } from '../web-development/assessment-route.mjs';

export const assessmentRoute = createAssessmentRoute({
  week: 'bio8',
  publicRecords: JSON.parse(readFileSync(new URL('./questions.json', import.meta.url))).records,
  privatePath: process.env.BIO8_ANSWER_KEY,
  database: process.env.BIO8_DATABASE,
  archiveActivities: [1, 2, 3, 4].map(quarter => `bio8-q${quarter}-project`),
  reviewToken: process.env.BIO8_REVIEW_TOKEN,
});
