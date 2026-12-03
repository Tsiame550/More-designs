const express = require('express');
const { createHash } = require('node:crypto');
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
const week16 = require('../lib/javaWeek16Feedback');
const week07 = require('../lib/javaWeek07Feedback');

const router = express.Router();
const pending = `course_id = 'java21' AND content_version = '1.0' AND (activity_id LIKE 'java21-w05-%' OR activity_id LIKE 'java21-w06-%' OR activity_id LIKE 'java21-w07-%' OR activity_id LIKE 'java21-w08-%' OR activity_id LIKE 'java21-w09-%' OR activity_id LIKE 'java21-w10-%' OR activity_id LIKE 'java21-w11-%' OR activity_id LIKE 'java21-w12-%' OR activity_id LIKE 'java21-w13-%' OR activity_id LIKE 'java21-w14-%' OR activity_id LIKE 'java21-w15-%' OR activity_id LIKE 'java21-w16-%')
  AND feedback->>'status' = 'Pending review' AND instructor_review IS NULL`;

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (req.sessionKind !== 'admin' || !['owner', 'admin'].includes(req.user?.role)
      || req.isImpersonating || req.authBypass) {
    return res.status(403).json({ error: 'Sign in to the admin console to review submissions.' });
  }
  next();
});

router.get('/assessment-readiness', async (_req, res, next) => {
  try {
    const { readiness } = require('../lib/javaAssessmentReadiness');
    res.json(await readiness());
  } catch (error) {
    next(error);
  }
});

router.post('/java21-lab-grade', async (req, res, next) => {
  const { userId, percent, evidence } = req.body || {};
  if (typeof userId !== 'string' || !Number.isFinite(percent) || percent < 0 || percent > 100
      || typeof evidence !== 'string' || !evidence.trim() || evidence.length > 4000) {
    return res.status(400).json({ error: 'Enter a verified lab and assignment percentage with supporting evidence.' });
  }
  try {
    await db.get(`INSERT INTO java21_lab_grade_reviews (user_id,percent,evidence,reviewer_id)
      VALUES (?,?,?,?) ON CONFLICT (user_id) DO UPDATE SET percent=excluded.percent,evidence=excluded.evidence,
      reviewer_id=excluded.reviewer_id,reviewed_at=now() RETURNING user_id`, [userId,percent,evidence.trim(),req.user.id]);
    res.json({ saved:true });
  } catch (error) {next(error);}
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
  const { userId, activityId, submissionId, checks, note = '', capstoneVerification, coverageVerification } = req.body || {};
  if (typeof userId !== 'string' || !(week.isPractice(activityId) || week06.isPractice(activityId) || week07.isPractice(activityId) || week08.isPractice(activityId) || week09.isPractice(activityId) || week10.isPractice(activityId) || week11.isPractice(activityId) || week12.isPractice(activityId) || week13.isPractice(activityId) || week14.isPractice(activityId) || week15.isPractice(activityId) || week16.isReview(activityId)) || typeof submissionId !== 'string'
      || !/^[a-f0-9]{32}$/.test(submissionId) || !Array.isArray(checks)
      || !checks.every(check => typeof check === 'boolean') || typeof note !== 'string' || note.length > 4000) {
    return res.status(400).json({ error: 'Enter a valid submission review.' });
  }
  const identity = [userId, activityId, submissionId];
  const target = pending + ' AND user_id = ? AND activity_id = ? AND submission_id = ?';
  try {
    const submission = await db.get(
      `SELECT feedback, source FROM course_practice_submissions WHERE ${target}`, identity);
    if (!submission) return res.status(409).json({ error: 'This submission is no longer awaiting review.' });
    const { feedback } = submission;
    if (checks.length !== feedback.criteria.length) {
      return res.status(400).json({ error: 'Score each criterion in the submission rubric.' });
    }
    const weights = feedback.criterionWeights || feedback.criteria.map(() => 1);
    const maxPoints = weights.reduce((sum, weight) => sum + weight, 0);
    const earned = weights.reduce((sum, weight, index) => sum + (checks[index] ? weight : 0), 0);
    const coverage = activityId === 'java21-w13-a01';
    let verifiedCoverage;
    if (coverage) {
      const { covered, missed, tests, evidence, canonicalBuild } = coverageVerification || {};
      const counts = [covered, missed, tests];
      if (canonicalBuild !== true || !counts.every(value => Number.isSafeInteger(value) && value >= 0)
          || !Number.isSafeInteger(covered + missed) || covered + missed <= 0 || tests < 1
          || typeof evidence !== 'string' || !evidence.trim() || evidence.length > 4000
          || typeof submission.source !== 'string' || !checks[0] || !checks[1]
          || BigInt(covered) * 5n < BigInt(covered + missed) * 4n) {
        return res.status(400).json({ error: 'Record an independent canonical run with meaningful passing tests and at least 80% line coverage.' });
      }
      verifiedCoverage = { covered, missed, tests, evidence: evidence.trim(), method: 'instructor-independent',
        sourceSha256: createHash('sha256').update(submission.source).digest('hex') };
    }
    if (activityId === 'java21-w16-capstone') {
      const { covered, missed, application, database, api, tests, documentation, peerReview, demo } = capstoneVerification || {};
      if (![covered, missed].every(n=>Number.isSafeInteger(n) && n >= 0) || covered + missed === 0
        || covered / (covered + missed) < .7 || ![application,database,api,tests,documentation,peerReview,demo].every(value=>value===true)) {
        return res.status(400).json({ error:'Verify all capstone artifacts and at least 70% measured line coverage before approval.' });
      }
    }
    const passed = (!coverage || checks[0]) && earned + Number.EPSILON >= maxPoints * (feedback.masteryThreshold ?? 1);
    const review = {
      status: passed ? 'Correct' : earned ? 'Partially correct' : 'Incorrect',
      earned: Number(earned.toFixed(6)), maxPoints: Number(maxPoints.toFixed(6)), reviewNote: note.trim(), reviewedAt: new Date().toISOString(),
      reviewerId: req.user.id, checks,
      ...(verifiedCoverage ? { coverageVerification: verifiedCoverage } : {}),
      ...(activityId === "java21-w16-capstone" ? { capstoneVerification } : {}),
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
