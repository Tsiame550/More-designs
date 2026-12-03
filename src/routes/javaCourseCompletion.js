const express = require('express');
const { randomUUID } = require('node:crypto');
const db = require('../lib/db');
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
  const [quiz, project, exam, lab] = await Promise.all([
    db.all(
      `SELECT activity_id, result FROM course_quiz_attempts
      WHERE user_id = ? AND course_id = 'java21' AND content_version = '1.0'`,
      [user],
    ),
    db.all(
      `SELECT activity_id, instructor_review FROM course_practice_submissions
      WHERE user_id = ? AND course_id = 'java21' AND content_version = '1.0'
        AND activity_id IN ('java21-w05-assignment','java21-w09-project02','java21-w14-project03','java21-w16-capstone')`,
      [user],
    ),
    db.get(
      'SELECT result FROM course_midterm_attempts WHERE user_id = ? AND submitted_at IS NOT NULL',
      [user],
    ),
    db.get('SELECT percent FROM java21_lab_grade_reviews WHERE user_id = ?', [
      user,
    ]),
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
  const projects = [
    'java21-w05-assignment',
    'java21-w09-project02',
    'java21-w14-project03',
  ].map((id) => best(project, id, 'instructor_review', 'maxPoints'));
  const capstone = best(
    project,
    'java21-w16-capstone',
    'instructor_review',
    'maxPoints',
  );
  const capstoneSubmitted = project.some(
    (row) => row.activity_id === 'java21-w16-capstone',
  );
  const midterm = score(exam?.result?.earned, exam?.result?.possible);
  const values = {
    quizzes: quizzes.includes(null)
      ? null
      : (quizzes.reduce((a, b) => a + b, 0) * 15) / 16,
    labs: lab ? Number(lab.percent) * 0.2 : null,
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
            error: 'Verified grades and a submitted capstone are required.',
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
