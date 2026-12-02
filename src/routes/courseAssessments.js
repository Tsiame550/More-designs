const express = require('express');
const db = require('../lib/db');
const { requireAuth, blockImpersonateWrites } = require('../middleware/auth');

const router = express.Router();
const quiz = '/java21/1.0/java21-w01-weekly-quiz';
const ids = Array.from({ length: 10 }, (_, index) => 'q' + String(index + 1).padStart(2, '0'));
const reviewTopics = [
  'Source code and bytecode', 'Compilation and launch commands', 'The role of the JVM',
  'Tools and runtime in a JDK', 'Class names and filenames', 'The Java entry point',
  'Line endings in console output', 'Comment syntax', 'When syntax is checked',
  'Expected and actual output',
];
const scope = req => [req.user.id, 'java21', '1.0', 'java21-w01-weekly-quiz'];
const predicate = 'user_id = ? AND course_id = ? AND content_version = ? AND activity_id = ?';
const fields = 'submission_id AS id, submitted_at AS at, answers, result';
const publicAttempt = row => ({ id: row.id, at: row.at, answers: row.answers, ...row.result });

router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

router.get(quiz, requireAuth, async (req, res, next) => {
  try {
    const rawOffset = req.query.offset;
    const offset = rawOffset === undefined ? 0 : Number(rawOffset);
    if (!Number.isSafeInteger(offset) || offset < 0 || offset > 100000) {
      return res.status(400).json({ error: 'Invalid attempt history offset.' });
    }
    const rows = await db.all(
      `SELECT ${fields} FROM course_quiz_attempts WHERE ${predicate}
       ORDER BY submitted_at DESC, submission_id DESC LIMIT 21 OFFSET ?`, [...scope(req), offset]);
    const mastery = await db.get(
      `SELECT MIN(submitted_at) AS mastered_at FROM course_quiz_attempts
       WHERE ${predicate} AND result @> '{"passed": true}'::jsonb`, scope(req));
    return res.json({
      attempts: rows.slice(0, 20).map(publicAttempt),
      nextOffset: rows.length > 20 ? offset + 20 : null,
      masteredAt: mastery.mastered_at,
    });
  } catch (error) {
    next(error);
  }
});

router.post(quiz, requireAuth, blockImpersonateWrites, async (req, res, next) => {
  const { answers, submissionId } = req.body || {};
  if (typeof submissionId !== 'string' || !/^[a-f0-9]{32}$/.test(submissionId)) {
    return res.status(400).json({ error: 'Invalid submission ID.' });
  }
  if (!answers || Object.keys(answers).length !== ids.length || ids.some(id => !['a', 'b', 'c'].includes(answers[id]))) {
    return res.status(400).json({ error: 'Choose one answer for each question.' });
  }
  const key = [...scope(req), submissionId];
  const readAttempt = () => db.get(
    `SELECT ${fields} FROM course_quiz_attempts WHERE ${predicate} AND submission_id = ?`, key);
  function sendAttempt(row) {
    if (ids.some(id => row.answers[id] !== answers[id])) {
      return res.status(409).json({ error: 'This submission ID is already used for different answers.' });
    }
    return res.json(publicAttempt(row));
  }
  try {
    const existing = await readAttempt();
    if (existing) return sendAttempt(existing);

    // Instructor-only grading material belongs in deployment configuration.
    const answerKey = (process.env.JAVA21_WEEK01_QUIZ_KEY || '').trim().toLowerCase();
    if (!/^[abc]{10}$/.test(answerKey)) {
      return res.status(503).json({ error: 'This quiz is awaiting instructor setup.' });
    }
    const earned = ids.filter((id, index) => answers[id] === answerKey[index]).length;
    const result = {
      earned,
      possible: ids.length,
      passed: earned >= 8,
      feedback: ids.map((id, index) => answers[id] === answerKey[index] ? 'Correct.' : 'Review ' + reviewTopics[index] + '.'),
    };
    const inserted = await db.get(
      `INSERT INTO course_quiz_attempts
       (user_id, course_id, content_version, activity_id, submission_id, answers, result)
       VALUES (?, ?, ?, ?, ?, ?::jsonb, ?::jsonb)
       ON CONFLICT DO NOTHING RETURNING ${fields}`, [...key, JSON.stringify(answers), JSON.stringify(result)]);
    // A concurrent retry may have inserted the row first.
    return sendAttempt(inserted || await readAttempt());
  } catch (error) {
    next(error);
  }
});

const practice = '/java21/1.0/:activityId/responses';
const practiceIds = /^java21-w01-(?:check-(?:31|43|57|86|101|118|131|159)|lab-(?:167|171|174)|practice-(?:180|182|184|186|188|190|192|194|196)|assignment-evidence)$/;
const practiceFields = 'submission_id AS id, submitted_at AS at, response, source';
const practiceScope = req => [req.user.id, 'java21', '1.0', req.params.activityId];

router.get(practice, requireAuth, async (req, res, next) => {
  if (!practiceIds.test(req.params.activityId)) return res.sendStatus(404);
  try {
    const submission = await db.get(
      `SELECT ${practiceFields} FROM course_practice_submissions WHERE ${predicate}
       ORDER BY submitted_at DESC, submission_id DESC LIMIT 1`, practiceScope(req));
    return res.json({ submission });
  } catch (error) {
    next(error);
  }
});

router.post(practice, requireAuth, blockImpersonateWrites, async (req, res, next) => {
  if (!practiceIds.test(req.params.activityId)) return res.sendStatus(404);
  const { submissionId, response, source = null } = req.body || {};
  if (typeof submissionId !== 'string' || !/^[a-f0-9]{32}$/.test(submissionId)) {
    return res.status(400).json({ error: 'Invalid submission ID.' });
  }
  const coding = req.params.activityId.startsWith('java21-w01-lab-');
  if (typeof response !== 'string' || !response.trim() || response.length > 20000
      || (coding ? typeof source !== 'string' || source.length > 100000 : source !== null)) {
    return res.status(400).json({ error: 'Enter a response of at most 20,000 characters and, for a lab, source of at most 100,000 characters.' });
  }
  const key = [...practiceScope(req), submissionId];
  try {
    const inserted = await db.get(
      `INSERT INTO course_practice_submissions
       (user_id, course_id, content_version, activity_id, submission_id, response, source)
       VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING ${practiceFields}`, [...key, response, source]);
    const saved = inserted || await db.get(
      `SELECT ${practiceFields} FROM course_practice_submissions WHERE ${predicate} AND submission_id = ?`, key);
    if (saved.response !== response || saved.source !== source) {
      return res.status(409).json({ error: 'This submission ID is already used for a different response.' });
    }
    return res.json({ submission: saved });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
