const express = require('express');
const db = require('../lib/db');
const { requireAuth, blockImpersonateWrites } = require('../middleware/auth');
const { lessons, verifiedActivities, formativeKeys } = require('../lib/javaCourseProgress');

const router = express.Router();
router.use(requireAuth, (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

router.get('/', async (req, res, next) => {
  try {
    const [saved, verified] = await Promise.all([
      db.get('SELECT last_lesson_id, formative FROM java21_learner_progress WHERE user_id = ?', [req.user.id]),
      verifiedActivities(req.user.id),
    ]);
    res.json({ lastVisited: saved?.last_lesson_id ?? null, formative: Object.keys(saved?.formative ?? {}), verified });
  } catch (error) {
    next(error);
  }
});

router.post('/', blockImpersonateWrites, async (req, res, next) => {
  if (req.authBypass) return res.sendStatus(403);
  const { lessonId = null, migrate = false, formative = [] } = req.body || {};
  try {
    const allowed = await formativeKeys();
    if (typeof migrate !== 'boolean' || !Array.isArray(formative) || formative.length > allowed.size
        || formative.some(key => !allowed.has(key))
        || (lessonId !== null && !(await lessons()).some(lesson => lesson.id === lessonId))) {
      return res.sendStatus(400);
    }
    const saved = await db.get(`
      INSERT INTO java21_learner_progress (user_id, last_lesson_id, formative)
      VALUES (?, ?, ?::jsonb)
      ON CONFLICT (user_id) DO UPDATE SET
        last_lesson_id = CASE WHEN ? THEN coalesce(java21_learner_progress.last_lesson_id, excluded.last_lesson_id)
          ELSE coalesce(excluded.last_lesson_id, java21_learner_progress.last_lesson_id) END,
        formative = java21_learner_progress.formative || excluded.formative
      RETURNING last_lesson_id
    `, [req.user.id, lessonId, JSON.stringify(Object.fromEntries(formative.map(key => [key, true]))), migrate]);
    res.json({ lastVisited: saved.last_lesson_id });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
