const express = require('express');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const quizId = 'java21-w01-weekly-quiz';

router.post('/java21/1.0/:activityId', requireAuth, (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (req.params.activityId !== quizId) return res.sendStatus(404);

  // Instructor-only grading material belongs in deployment configuration.
  const answerKey = (process.env.JAVA21_WEEK01_QUIZ_KEY || '').trim().toLowerCase();
  if (!/^[abc]{10}$/.test(answerKey)) {
    return res.status(503).json({ error: 'This quiz is awaiting instructor setup.' });
  }
  const answers = req.body?.answers;
  const ids = Array.from({ length: 10 }, (_, index) => 'q' + String(index + 1).padStart(2, '0'));
  if (!answers || Object.keys(answers).length !== ids.length || ids.some(id => !['a', 'b', 'c'].includes(answers[id]))) {
    return res.status(400).json({ error: 'Choose one answer for each question.' });
  }
  const earned = ids.filter((id, index) => answers[id] === answerKey[index]).length;
  const reviewTopics = [
    'Source code and bytecode', 'Compilation and launch commands', 'The role of the JVM',
    'Tools and runtime in a JDK', 'Class names and filenames', 'The Java entry point',
    'Line endings in console output', 'Comment syntax', 'When syntax is checked',
    'Expected and actual output',
  ];
  return res.json({
    earned,
    possible: ids.length,
    passed: earned >= 8,
    feedback: ids.map((id, index) => answers[id] === answerKey[index] ? 'Correct.' : 'Review ' + reviewTopics[index] + '.'),
  });
});

module.exports = router;
