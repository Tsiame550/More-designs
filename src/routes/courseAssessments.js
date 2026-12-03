const express = require('express');
const db = require('../lib/db');
const week01 = require('../lib/javaWeek01Feedback');
const week02 = require('../lib/javaWeek02Feedback');
const week03 = require('../lib/javaWeek03Feedback');
const week04 = require('../lib/javaWeek04Feedback');
const courseExperiments = require('./courseExperiments');
const week01Labs = require('../lib/javaWeek01Labs');
const week05 = require('../lib/javaWeek05Feedback');
const week06 = require('../lib/javaWeek06Feedback');
const week08 = require('../lib/javaWeek08Feedback');
const week09 = require('../lib/javaWeek09Feedback');
const week10 = require('../lib/javaWeek10Feedback');
const week11 = require('../lib/javaWeek11Feedback');
const week12 = require('../lib/javaWeek12Feedback');
const coverage = require('../lib/javaWeek13Coverage');
const week13 = require('../lib/javaWeek13Feedback');
const week14 = require('../lib/javaWeek14Feedback');
const week15 = require('../lib/javaWeek15Feedback');
const week16Hints = require('../private/learning/java-week16-hints.json');
const interview = require('../lib/javaWeek16Interview');
const week16 = require('../lib/javaWeek16Feedback');
const week07 = require('../lib/javaWeek07Feedback');
const { gradePractice } = week01;
const { requireAuth, blockImpersonateWrites } = require('../middleware/auth');

const router = express.Router();
const quiz = '/java21/1.0/:activityId';
const isExam = id => id === 'java21-w05-exam-assessment';
const quizWeek = id => isExam(id) ? '05' : /^java21-w(01|02|03|04|05|06|07|08|09|10|11|12|13|14|15|16)-weekly-quiz$/.exec(id)?.[1];
const practiceWeek = id => (week01Labs.isLab(id) || week01.practiceKey(id)) ? '01' : week02.isPractice(id) ? '02' : week03.isPractice(id) ? '03' : week04.isPractice(id) ? '04' : week05.isPractice(id) ? '05' : week06.isPractice(id) ? '06' : week07.isPractice(id) ? '07' : week08.isPractice(id) ? '08' : week09.isPractice(id) ? '09' : week10.isPractice(id) ? '10' : week11.isPractice(id) ? '11' : week12.isPractice(id) ? '12' : week13.isPractice(id) ? '13' : week14.isPractice(id) ? '14' : week15.isPractice(id) ? '15' : week16.isPractice(id) ? '16' : null;
const answerKey = week => ({ '01': week01, '02': week02, '03': week03, '04': week04, '05': week05, '06': week06, '07': week07, '08': week08, '09': week09, '10': week10, '11': week11, '12': week12, '13': week13, '14': week14, '15': week15, '16': week16 })[week].answerKey();
const questionIds = exam => Array.from({ length: exam ? 30 : 10 }, (_, index) =>
  (exam ? 'e' : 'q') + String(index + 1).padStart(2, '0'));
const scope = req => [req.user.id, 'java21', '1.0', req.params.activityId];
const predicate = 'user_id = ? AND course_id = ? AND content_version = ? AND activity_id = ?';
const fields = 'submission_id AS id, submitted_at AS at, answers, result';
const publicAttempt = row => ({ id: row.id, at: row.at, answers: row.answers, ...row.result });

router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

require('./courseTimedExam').registerTimedExam(router);

router.get(quiz, requireAuth, async (req, res, next) => {
  if (!quizWeek(req.params.activityId)) return res.sendStatus(404);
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
  const week = quizWeek(req.params.activityId);
  if (!week) return res.sendStatus(404);
  const ids = questionIds(isExam(req.params.activityId));
  const { answers, submissionId } = req.body || {};
  if (typeof submissionId !== 'string' || !/^[a-f0-9]{32}$/.test(submissionId)) {
    return res.status(400).json({ error: 'Invalid submission ID.' });
  }
  const optionIds = ['01', '02'].includes(week) ? ['a', 'b', 'c'] : ['a', 'b', 'c', 'd'];
  const shortAnswer = ['10', '11', '12', '13', '14', '15'].includes(week);
  const validAnswer = value => shortAnswer
    ? typeof value === 'string' && Boolean(value.trim()) && value.length <= 500
    : optionIds.includes(value);
  if (!answers || Object.keys(answers).length !== ids.length || ids.some(id => !validAnswer(answers[id]))) {
    return res.status(400).json({ error: shortAnswer ? 'Enter an answer for every question.' : 'Choose one answer for each question.' });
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

    const keyData = answerKey(week);
    if (!keyData) return res.status(503).json({ error: 'This quiz is awaiting instructor setup.' });
    const questionResults = ids.map(id => {
      const item = keyData.get('java21-w' + week + '-' + id);
      if (shortAnswer) return { id, submittedAnswer: answers[id], correctAnswer: item.modelAnswer,
        correct: ({ '10': week10, '11': week11, '12': week12, '13': week13, '14': week14, '15': week15 })[week].gradeExact(item, answers[id])[0].correct, explanation: item.feedback };
      const correctOptionId = item.modelAnswer.optionId.toLowerCase();
      return {
        id,
        submittedOptionId: answers[id],
        correctOptionId,
        correct: answers[id] === correctOptionId,
        explanation: item.feedback,
      };
    });
    const earned = questionResults.filter(question => question.correct).length;
    const result = {
      earned,
      possible: ids.length,
      passed: earned >= Math.ceil(ids.length * .8),
      feedback: questionResults.map(question => question.explanation),
      questionResults,
      answerRevision: keyData.get('java21-w' + week + '-' + ids[0]).answerRevision || '1.0',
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
const practiceFields = `submission_id AS id, submitted_at AS at, response, source,
  CASE WHEN instructor_review IS NULL THEN feedback ELSE feedback || (instructor_review - 'reviewerId') END AS feedback`;

function learnerSubmission(activityId, submission) {
  if (['java21-w09-project02', 'java21-w14-project03', 'java21-w16-capstone'].includes(activityId) && submission?.feedback?.reviewedAt) {
    const { earned, maxPoints } = submission.feedback;
    const courseGradeWeight = activityId === 'java21-w16-capstone' ? 25 : 10;
    return { ...submission, feedback: { ...submission.feedback, courseGradeWeight, courseGradeContribution: earned / maxPoints * courseGradeWeight } };
  }
  if (!/^java21-w(?:08|09|10|11|12|13|14|15|16)-/.test(activityId) || submission?.feedback?.status !== 'Pending review') return submission;
  const { modelAnswer, modelSource, explanation, ...feedback } = submission.feedback;
  return { ...submission, feedback: activityId.startsWith('java21-w09-') ? { ...feedback, criteria: [] } : feedback };
}

router.get(practice, requireAuth, async (req, res, next) => {
  if (courseExperiments.isExperiment(req.params.activityId)) {
    try { return await courseExperiments.read(req, res); } catch (error) { return next(error); }
  }
  if (!practiceWeek(req.params.activityId)) return res.sendStatus(404);
  try {
    const submission = await db.get(
      `SELECT ${practiceFields} FROM course_practice_submissions WHERE ${predicate}
       ORDER BY submitted_at DESC, submission_id DESC LIMIT 1`, scope(req));
    if (week01Labs.isLab(req.params.activityId)) {
      const mastery = await db.get(
        `SELECT MIN(submitted_at) AS mastered_at FROM course_practice_submissions WHERE ${predicate}
         AND feedback @> '{"mastered":true}'::jsonb`, scope(req));
      return res.json({ submission, masteredAt: mastery.mastered_at });
    }
    return res.json({ submission: learnerSubmission(req.params.activityId, submission) });
  } catch (error) {
    next(error);
  }
});

router.post(practice, requireAuth, blockImpersonateWrites, async (req, res, next) => {
  if (courseExperiments.isExperiment(req.params.activityId)) {
    try { return await courseExperiments.save(req, res); } catch (error) { return next(error); }
  }
  const week = practiceWeek(req.params.activityId);
  if (!week) return res.sendStatus(404);
  const { submissionId, response, source = null } = req.body || {};
  if (typeof submissionId !== 'string' || !/^[a-f0-9]{32}$/.test(submissionId)) {
    return res.status(400).json({ error: 'Invalid submission ID.' });
  }
  const coding = week16.isCoding(req.params.activityId) || week15.isCoding(req.params.activityId) || week14.isCoding(req.params.activityId) || week13.isCoding(req.params.activityId) || week12.isCoding(req.params.activityId) || week11.isCoding(req.params.activityId) || week10.isCoding(req.params.activityId) || week09.isCoding(req.params.activityId) || week08.isCoding(req.params.activityId) || week07.isCoding(req.params.activityId) || week06.isCoding(req.params.activityId) || week05.isCoding(req.params.activityId) || week04.isCoding(req.params.activityId) || week03.isCoding(req.params.activityId) || /^java21-w(?:01-lab-\d+|02-(?:lab-[ab]|assignment-evidence|review-program))$/.test(req.params.activityId);
  if (typeof response !== 'string' || !response.trim() || response.length > 20000
      || (coding ? typeof source !== 'string' || source.length > 100000 : source !== null)) {
    return res.status(400).json({ error: 'Enter a response of at most 20,000 characters and, for a lab, source of at most 100,000 characters.' });
  }
  if (['java21-w16-capstone','java21-w16-proposal'].includes(req.params.activityId)) {
    const fields = req.params.activityId.endsWith('proposal') ? ['option','plan']
      : ['repository','database','api','tests','build','peerReview','demo'];
    let evidence;
    try { evidence = JSON.parse(response); } catch {}
    if (!evidence || (req.params.activityId.endsWith('proposal') && !/^[A-D]$/i.test(evidence.option)) || fields.some(field => typeof evidence[field] !== 'string' || !evidence[field].trim())) {
      return res.status(400).json({ error:'Complete every evidence field before submission.' });
    }
  }
  const key = [...scope(req), submissionId];
  try {
    const readSubmission = () => db.get(
      `SELECT ${practiceFields} FROM course_practice_submissions WHERE ${predicate} AND submission_id = ?`, key);
    let saved = await readSubmission();
    if (!saved) {
      const keyId = week === '01' ? 'java21-w01-' + week01.practiceKey(req.params.activityId) : req.params.activityId;
      let feedback;
      if (week01Labs.isLab(req.params.activityId)) {
        feedback = week01Labs.gradeLab(req.params.activityId, response);
        if (feedback?.unavailable) return res.status(503).json({ error: 'Grading is awaiting instructor setup.' });
        if (!feedback) return res.status(400).json({ error: 'This experiment contains an invalid action or prediction.' });
      } else {
        const item = answerKey(week)?.get(keyId);
        if (!item) return res.status(503).json({ error: 'Feedback is awaiting instructor setup. Your draft is still available.' });
        feedback = gradePractice(item, response);
        if (['05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16'].includes(week)) {
          feedback.earned = feedback.results?.filter(result => result.correct).length ?? null;
          feedback.maxPoints = feedback.results?.length ?? (feedback.criterionWeights || feedback.criteria.map(() => 1))
            .reduce((sum, points) => sum + points, 0);
        }
      }
      if (week16.isCoding(req.params.activityId)) {
        const result = await interview.grade(req.params.activityId, source, req.user.id);
        if (result.error) return res.status(result.status).json({ error: result.error });
        const item = answerKey('16')?.get(req.params.activityId);
        feedback = { status: result.passed ? 'Correct' : 'Incorrect', earned: result.passed ? item.points : 0,
          maxPoints: item.points, explanation: result.feedback, hint: week16Hints[req.params.activityId], criteria: ['Behavioral checks'] };
      }
      if (req.params.activityId === 'java21-w16-capstone') {
        const approved = await db.get(`SELECT 1 FROM course_practice_submissions WHERE user_id = ?
          AND course_id = 'java21' AND content_version = '1.0' AND activity_id = 'java21-w16-proposal'
          AND instructor_review->>'status' = 'Correct'`, [req.user.id]);
        if (!approved) return res.status(409).json({ error: 'Your proposal needs instructor approval before capstone submission.' });
      }
      if (req.params.activityId === coverage.activityId) {
        const verification = await coverage.verify(source, req.user.id);
        if (verification.unavailable) return res.status(503).json({ error: 'The Maven verifier is unavailable. Your draft is still saved.' });
        if (verification.busy) return res.status(429).json({ error: 'The Maven verifier is busy. Try again shortly.' });
        feedback.coverage = verification;
        if (!verification.passed) {
          feedback.status = 'Incorrect';
          feedback.earned = 0;
          feedback.modelAnswer = undefined;
          feedback.explanation = verification.timedOut ? 'The Maven verification exceeded its resource limits.'
            : 'Run a successful test suite with at least 80% measured line coverage and submit again.';
        }
      }
      saved = await db.get(
        `INSERT INTO course_practice_submissions
         (user_id, course_id, content_version, activity_id, submission_id, response, source, feedback)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?::jsonb) ON CONFLICT DO NOTHING RETURNING ${practiceFields}`,
        [...key, response, source, JSON.stringify(feedback)]) || await readSubmission();
    }
    if (saved.response !== response || saved.source !== source) {
      return res.status(409).json({ error: 'This submission ID is already used for a different response.' });
    }
    return res.json({ submission: learnerSubmission(req.params.activityId, saved) });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
