import { equivalentMath } from './equivalence.mjs';
import { readFileSync } from 'node:fs';
import { createAssessmentRoute } from '../web-development/assessment-route.mjs';

export const assessmentRoute = createAssessmentRoute({
  week: 'math8',
  publicRecords: JSON.parse(readFileSync(new URL('./questions.json', import.meta.url))).records,
  privatePath: process.env.MATH8_ANSWER_KEY,
  database: process.env.MATH8_DATABASE,
  archiveActivities: [1, 2, 3, 4].map(quarter => `math8-q${quarter}-project`),
  reviewToken: process.env.MATH8_REVIEW_TOKEN,
  verifyPractice: equivalentMath,
});
