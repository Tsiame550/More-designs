const express = require('express');
const db = require('../lib/db');
const { readiness } = require('../lib/javaAssessmentReadiness');
const { requireAuth, blockImpersonateWrites } = require('../middleware/auth');

const router = express.Router();

router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

async function sendStudent(req, res, next) {
  try {
    const student = await db.get(
      'SELECT student_number FROM course_students WHERE user_id = ?', [req.user.id]);
    const studentId = student ? 'MS-' + String(student.student_number).padStart(6, '0') : null;
    return res.json({ studentId });
  } catch (error) {
    next(error);
  }
}

router.get('/', requireAuth, sendStudent);
router.post('/', requireAuth, blockImpersonateWrites, async (req, res, next) => {
  try {
    const existing = await db.get('SELECT student_number FROM course_students WHERE user_id = ?', [req.user.id]);
    if (existing) return sendStudent(req, res, next);
    if (!(await readiness()).ready) {
      return res.status(503).json({ error: 'Enrollment is paused while course grading is being prepared.' });
    }
    await db.run('INSERT INTO course_students (user_id) VALUES (?) ON CONFLICT (user_id) DO NOTHING',
      [req.user.id]);
    return sendStudent(req, res, next);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
