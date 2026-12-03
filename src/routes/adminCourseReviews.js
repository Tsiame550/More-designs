const express = require('express');
const db = require('../lib/db');
const week = require('../lib/javaWeek05Feedback');
const week06 = require('../lib/javaWeek06Feedback');

const week08 = require('../lib/javaWeek08Feedback');
const week09 = require('../lib/javaWeek09Feedback');
const week10 = require('../lib/javaWeek10Feedback');
const week11 = require('../lib/javaWeek11Feedback');
const week12 = require('../lib/javaWeek12Feedback');
const week13 = require('../lib/javaWeek13Feedback');
const week14 = require('../lib/javaWeek14Feedback');
const week15 = require('../lib/javaWeek15Feedback');
const week07 = require('../lib/javaWeek07Feedback');

const router = express.Router();
const pending = `course_id = 'java21' AND content_version = '1.0' AND (activity_id LIKE 'java21-w05-%' OR activity_id LIKE 'java21-w06-%' OR activity_id LIKE 'java21-w07-%' OR activity_id LIKE 'java21-w08-%' OR activity_id LIKE 'java21-w09-%' OR activity_id LIKE 'java21-w10-%' OR activity_id LIKE 'java21-w11-%' OR activity_id LIKE 'java21-w12-%' OR activity_id LIKE 'java21-w13-%' OR activity_id LIKE 'java21-w14-%' OR activity_id LIKE 'java21-w15-%')
  AND feedback->>'status' = 'Pending review' AND instructor_review IS NULL`;

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (req.sessionKind !== 'admin' || !['owner', 'admin'].includes(req.user?.role)
      || req.isImpersonating || req.authBypass) {
    return res.status(403).json({ error: 'Sign in to the admin console to review submissions.' });
  }
  next();
});

router.get('/', async (_req, res, next) => {
  try {
    const submissions = await db.all(
      `SELECT user_id, activity_id, submission_id, response, source, feedback
       FROM course_practice_submissions WHERE ${pending}
       ORDER BY submitted_at, submission_id LIMIT 20`);
    res.json({ submissions });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  const { userId, activityId, submissionId, checks, note = '' } = req.body || {};
  if (typeof userId !== 'string' || !(week.isPractice(activityId) || week06.isPractice(activityId) || week07.isPractice(activityId) || week08.isPractice(activityId) || week09.isPractice(activityId) || week10.isPractice(activityId) || week11.isPractice(activityId) || week12.isPractice(activityId) || week13.isPractice(activityId) || week14.isPractice(activityId) || week15.isPractice(activityId)) || typeof submissionId !== 'string'
      || !/^[a-f0-9]{32}$/.test(submissionId) || !Array.isArray(checks)
      || !checks.every(check => typeof check === 'boolean') || typeof note !== 'string' || note.length > 4000) {
    return res.status(400).json({ error: 'Enter a valid submission review.' });
  }
  const identity = [userId, activityId, submissionId];
  const target = pending + ' AND user_id = ? AND activity_id = ? AND submission_id = ?';
  try {
    const submission = await db.get(
      `SELECT feedback FROM course_practice_submissions WHERE ${target}`, identity);
    if (!submission) return res.status(409).json({ error: 'This submission is no longer awaiting review.' });
    const { feedback } = submission;
    if (checks.length !== feedback.criteria.length) {
      return res.status(400).json({ error: 'Score each criterion in the submission rubric.' });
    }
    const weights = feedback.criterionWeights || feedback.criteria.map(() => 1);
    const maxPoints = weights.reduce((sum, weight) => sum + weight, 0);
    const earned = weights.reduce((sum, weight, index) => sum + (checks[index] ? weight : 0), 0);
    const coverage = activityId === 'java21-w13-a01';
    if (coverage && (!feedback.coverage?.passed || !checks[1])) {
      return res.status(400).json({ error: 'Verify passing tests and the measured coverage criterion first.' });
    }
    const passed = (!coverage || checks[0]) && earned + Number.EPSILON >= maxPoints * (feedback.masteryThreshold ?? 1);
    const review = {
      status: passed ? 'Correct' : earned ? 'Partially correct' : 'Incorrect',
      earned: Number(earned.toFixed(6)), maxPoints: Number(maxPoints.toFixed(6)), reviewNote: note.trim(), reviewedAt: new Date().toISOString(),
      reviewerId: req.user.id, checks,
    };
    const saved = await db.get(
      `UPDATE course_practice_submissions SET instructor_review = ?::jsonb
       WHERE ${target} RETURNING submission_id`, [JSON.stringify(review), ...identity]);
    if (!saved) return res.status(409).json({ error: 'This submission has already been reviewed.' });
    res.json({ reviewed: true });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
