const db = require('./db');

const catalog = import('../../js/learning/catalog.js').then(({ publishedCourses }) =>
  publishedCourses.find(course => course.id === 'java21'));

async function lessons() {
  const course = await catalog;
  return course.volumes.flatMap(volume => volume.weeks.flatMap(week => week.lessons));
}

async function verifiedActivities(userId) {
  const rows = await db.all(`
    SELECT activity_id FROM course_quiz_attempts
      WHERE user_id = ? AND course_id = 'java21' AND content_version = '1.0'
        AND result @> '{"passed":true}'
    UNION SELECT activity_id FROM course_experiment_events
      WHERE user_id = ? AND course_id = 'java21' AND content_version = '1.0'
        AND mastered_at IS NOT NULL
    UNION SELECT activity_id FROM course_practice_submissions
      WHERE user_id = ? AND course_id = 'java21' AND content_version = '1.0'
        AND (feedback @> '{"mastered":true}' OR (activity_id !~ '^java21-w01-i0[1-5]-' AND feedback->>'status' = 'Correct')
          OR instructor_review->>'status' = 'Correct')
    UNION SELECT 'java21-w08-exam-assessment' FROM course_midterm_attempts
      WHERE user_id = ? AND submitted_at IS NOT NULL AND (result->>'earned')::numeric * 5 >= (result->>'possible')::numeric * 4
  `, [userId, userId, userId, userId]);
  return rows.map(row => row.activity_id);
}

function formativeKey(lesson, block) {
  return JSON.stringify([lesson.id, block.id]);
}

async function formativeKeys() {
  return new Set((await lessons()).flatMap(lesson => {
    if (!lesson.requiredActivityIds.length) return [formativeKey(lesson, lesson)];
    return lesson.blocks.filter(block => lesson.requiredActivityIds.includes(block.id)
      && block.grading === 'formative')
      .map(block => formativeKey(lesson, block));
  }));
}

module.exports = { lessons, verifiedActivities, formativeKeys };
