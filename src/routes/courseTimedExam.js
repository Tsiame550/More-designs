const db = require('../lib/db');
const { answerKey } = require('../lib/javaWeek08Feedback');
const questions = require('../private/learning/java-week08-exam-questions.json');
const { requireAuth, blockImpersonateWrites } = require('../middleware/auth');

const path = '/java21/1.0/java21-w08-exam-assessment';
const durationMinutes = 90;
const gradeWeight = 10;
const fields = 'started_at, expires_at, revision, answers, submitted_at, result, clock_timestamp() AS server_now';
const ids = questions.map(question => question.id);
const read = userId => db.get(
  `SELECT ${fields} FROM course_midterm_attempts WHERE user_id = ?`, [userId]);

function score(answers, key) {
  const items = ids.map(id => {
    const entry = key.get('java21-w08-' + id);
    const expected = entry.modelAnswer.optionId.toLowerCase();
    const selected = answers[id] ?? null;
    return { id, selected, expected, correct: selected === expected, explanation: entry.feedback };
  });
  const earned = items.filter(item => item.correct).length;
  return {
    earned, possible: ids.length, items,
    weight: gradeWeight, contribution: earned / ids.length * gradeWeight,
  };
}

function send(res, row) {
  if (!row) return res.json({ durationMinutes, questionCount: ids.length, weight: gradeWeight });
  return res.json({
    startedAt: row.started_at,
    expiresAt: row.expires_at,
    serverNow: row.server_now,
    revision: row.revision,
    answers: row.answers,
    submittedAt: row.submitted_at,
    result: row.result,
    questions,
  });
}

async function finalize(userId, row, key) {
  while (!row.submitted_at) {
    const result = score(row.answers, key);
    const saved = await db.get(
      `UPDATE course_midterm_attempts
       SET submitted_at = clock_timestamp(), result = ?::jsonb
       WHERE user_id = ? AND revision = ? AND submitted_at IS NULL RETURNING ${fields}`,
      [JSON.stringify(result), userId, row.revision]);
    if (saved) return saved;
    row = await read(userId);
  }
  return row;
}

const expired = row => row && !row.submitted_at && new Date(row.server_now) >= new Date(row.expires_at);
const unavailable = res => res.status(503).json({ error: 'Exam grading is awaiting instructor setup.' });

function registerTimedExam(router) {
  router.get(path, requireAuth, async (req, res, next) => {
    try {
      const userId = req.user.id;
      const row = await read(userId);
      if (!expired(row)) return send(res, row);
      if (req.isImpersonating) return res.status(403).json({ error: 'Sign in as the learner to finalize the exam.' });
      const key = answerKey();
      return key ? send(res, await finalize(userId, row, key)) : unavailable(res);
    } catch (error) {
      next(error);
    }
  });

  router.post(path, requireAuth, blockImpersonateWrites, async (req, res, next) => {
    const { action, answers, revision } = req.body || {};
    if (!['start', 'save', 'submit'].includes(action)) return res.status(400).json({ error: 'Unknown exam action.' });
    if (action === 'save' && (!Number.isSafeInteger(revision) || revision < 0 || !answers
      || typeof answers !== 'object' || Array.isArray(answers)
      || Object.entries(answers).some(([id, option]) => !ids.includes(id) || !['a', 'b', 'c', 'd'].includes(option)))) {
      return res.status(400).json({ error: 'Invalid exam answers.' });
    }
    try {
      const userId = req.user.id;
      let row = await read(userId);
      if (row?.submitted_at && action !== 'save') return send(res, row);
      const key = answerKey();
      if (action === 'start') {
        if (!key) return unavailable(res);
        row ||= await db.get(
          `INSERT INTO course_midterm_attempts (user_id, expires_at)
           VALUES (?, statement_timestamp() + ? * INTERVAL '1 minute')
           ON CONFLICT DO NOTHING RETURNING ${fields}`, [userId, durationMinutes]) || await read(userId);
      }
      if (!row) return res.status(409).json({ error: 'Start the exam before submitting answers.' });
      if (action === 'submit' || expired(row)) return key ? send(res, await finalize(userId, row, key)) : unavailable(res);
      if (action !== 'save') return send(res, row);
      const saved = await db.get(
        `UPDATE course_midterm_attempts SET answers = answers || ?::jsonb, revision = revision + 1
         WHERE user_id = ? AND revision = ? AND submitted_at IS NULL AND expires_at > clock_timestamp()
         RETURNING ${fields}`, [JSON.stringify(answers), userId, revision]);
      if (saved) return send(res, saved);
      row = await read(userId);
      if (expired(row)) return key ? send(res, await finalize(userId, row, key)) : unavailable(res);
      return res.status(409).json({ error: 'This exam changed. Reload it to see the saved answers.' });
    } catch (error) {
      next(error);
    }
  });
}

module.exports = { registerTimedExam };
