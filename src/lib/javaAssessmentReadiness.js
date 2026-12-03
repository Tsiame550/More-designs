const bundle = require('./javaInstructorBundle');
const { lessons } = require('./javaCourseProgress');
const week01Labs = require('./javaWeek01Labs');
const midterm = require('../private/learning/java-week08-exam-questions.json');
const keys = Object.fromEntries(bundle.weeks.map(week => [week, require('./javaWeek' + week + 'Feedback')]));
const ids = (prefix, count) => Array.from({ length: count }, (_, i) => prefix + String(i + 1).padStart(2, '0'));

let checked;
async function inspect() {
  const configured = bundle.status();
  if (!configured.ready) return configured;
  const catalog = await lessons();
  const missing = [];
  for (const week of bundle.weeks) {
    const grader = keys[week];
    const key = grader.answerKey();
    if (!key) {
      missing.push('week-' + week + '-invalid');
      continue;
    }
    const prefix = 'java21-w' + week + '-';
    const required = new Set(ids('q', 10).map(id => prefix + id));
    if (week === '05') for (const id of ids('e', 30)) required.add(prefix + id);
    if (week === '08') for (const { id } of midterm) required.add(prefix + id);
    for (const lesson of catalog.filter(lesson => lesson.id.startsWith(prefix))) {
      for (const block of lesson.blocks) {
        const id = block.assessmentId || block.id;
        if (block.componentType === 'week' + week + '-lab' || week01Labs.isLab(id)) required.add(id);
        if (block.type === 'practice') {
          const gradingId = week === '01' ? grader.practiceKey(id) : id;
          if (gradingId) required.add(week === '01' ? prefix + gradingId : gradingId);
        }
      }
    }
    for (const id of required) if (!key.has(id)) missing.push(id);
  }
  return { ready: missing.length === 0, version: configured.version, missing };
}

module.exports = { readiness: () => { checked ??= inspect(); return checked; } };
