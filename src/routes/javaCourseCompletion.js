const express = require('express');
const { randomUUID } = require('node:crypto');
const db = require('../lib/db');
const { labIds, projectIds, capstoneId, verifiedCapstone } = require('../lib/javaCourseGrades');
const { requireAuth, blockImpersonateWrites } = require('../middleware/auth');

const router = express.Router();
const score = (value, possible) =>
  Number.isFinite(value) &&
  Number.isFinite(possible) &&
  possible > 0 &&
  value >= 0 &&
  value <= possible
    ? value / possible
    : null;

async function status(user) {
  const [quiz, submissions, exam, labs] = await Promise.all([
    db.all(
      `SELECT activity_id, result FROM course_quiz_attempts
      WHERE user_id = ? AND course_id = 'java21' AND content_version = '1.0'`,
      [user],
    ),
    db.all(
      `SELECT activity_id, instructor_review, feedback FROM course_practice_submissions
      WHERE user_id = ? AND course_id = 'java21' AND content_version = '1.0'
        AND (instructor_review IS NOT NULL OR feedback IS NOT NULL)`,
      [user],
    ),
    db.get(
      'SELECT result FROM course_midterm_attempts WHERE user_id = ? AND submitted_at IS NOT NULL',
      [user],
    ),
    labIds(),
  ]);
  const best = (rows, activity, result, possible) => {
    const values = rows
      .filter((row) => row.activity_id === activity)
      .map((row) => score(row[result]?.earned, row[result]?.[possible]))
      .filter((value) => value !== null);
    return values.length ? Math.max(...values) : null;
  };
  const quizzes = Array.from({ length: 16 }, (_, i) =>
    best(
      quiz,
      'java21-w' + String(i + 1).padStart(2, '0') + '-weekly-quiz',
      'result',
      'possible',
    ),
  );
  const projects = projectIds.map(id => best(submissions, id, 'instructor_review', 'maxPoints'));
  const capstone = best(submissions.filter(row => row.instructor_review?.reviewerId
    && verifiedCapstone(row.instructor_review.capstoneVerification)), capstoneId, 'instructor_review', 'maxPoints');
  const capstoneSubmitted = submissions.some(row => row.activity_id === capstoneId);
  const labScores = labs.map(id => {
    const rows = submissions.filter(row => row.activity_id === id);
    const reviewed = best(id === 'java21-w13-a01'
      ? rows.filter(row => row.instructor_review?.coverageVerification?.method === 'instructor-independent')
      : rows, id, 'instructor_review', 'maxPoints');
    const automaticRows = rows.filter(row => Array.isArray(row.feedback?.results)
      && row.feedback.status !== 'Pending review').map(row => ({
      ...row, feedback: { earned: row.feedback.results.filter(item => item.correct === true).length,
        maxPoints: row.feedback.results.length },
    }));
    const automatic = id === 'java21-w13-a01' ? null : best(automaticRows, id, 'feedback', 'maxPoints');
    if (reviewed === null) return automatic;
    return automatic === null ? reviewed : Math.max(reviewed, automatic);
  });
  const midterm = score(exam?.result?.earned, exam?.result?.possible);
  const values = {
    quizzes: quizzes.includes(null)
      ? null
      : (quizzes.reduce((a, b) => a + b, 0) * 15) / 16,
    labs: labScores.includes(null) ? null : labScores.reduce((sum, value) => sum + value, 0) * 20 / labs.length,
    projects: projects.includes(null)
      ? null
      : projects.reduce((a, b) => a + b, 0) * 10,
    midterm: midterm === null ? null : midterm * 10,
    capstone: capstone === null ? null : capstone * 25,
  };
  const complete = Object.values(values).every((x) => x !== null);
  const grade = complete
    ? Object.values(values).reduce((a, b) => a + b, 0)
    : null;
  return {
    components: values,
    grade,
    capstoneSubmitted,
    capstoneVerified: capstone !== null,
    weeklyMastery: { passed: quizzes.filter(value => value !== null && value >= .8).length, total: quizzes.length },
    labGrades: { recorded: labScores.filter(value => value !== null).length, total: labs.length },
    eligible: capstoneSubmitted && grade !== null && grade + 1e-9 >= 70,
  };
}

router.get('/verify/:id', async (req, res, next) => {
  if (!/^[a-f0-9-]{36}$/.test(req.params.id)) return res.sendStatus(404);
  try {
    const record = await db.get(
      'SELECT id, issued_at FROM java21_certificates WHERE id = ?',
      [req.params.id],
    );
    if (!record) return res.sendStatus(404);
    return res.json({ ...record, course: 'Java 21', valid: true });
  } catch (error) {
    next(error);
  }
});
router.get('/', requireAuth, async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');
    return res.json({
      ...(await status(req.user.id)),
      certificate: await db.get(
        'SELECT id, issued_at FROM java21_certificates WHERE user_id = ?',
        [req.user.id],
      ),
    });
  } catch (error) {
    next(error);
  }
});
router.post(
  '/',
  requireAuth,
  blockImpersonateWrites,
  async (req, res, next) => {
  if (req.authBypass) return res.status(403).json({ error: 'Sign in to issue a certificate.' });
    try {
      res.set('Cache-Control', 'no-store');
      const result = await status(req.user.id);
      if (!result.eligible)
        return res
          .status(409)
          .json({
            error: 'A final grade of at least 70% and a verified capstone are required.',
          });
      await db.get(
        'INSERT INTO java21_certificates (user_id,id) VALUES (?,?) ON CONFLICT (user_id) DO NOTHING RETURNING id',
        [req.user.id, randomUUID()],
      );
      return res.json(
        await db.get(
          'SELECT id, issued_at FROM java21_certificates WHERE user_id = ?',
          [req.user.id],
        ),
      );
    } catch (error) {
      next(error);
    }
  },
);
module.exports = router;
