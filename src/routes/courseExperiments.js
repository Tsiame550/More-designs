const db = require('../lib/db');
const week02 = require('../lib/javaWeek02Feedback');
const week03 = require('../lib/javaWeek03Feedback');

const week04 = require('../lib/javaWeek04Feedback');
const week05 = require('../lib/javaWeek05Feedback');
const week06 = require('../lib/javaWeek06Feedback');
const week07 = require('../lib/javaWeek07Feedback');
const week08 = require('../lib/javaWeek08Feedback');
const week09 = require('../lib/javaWeek09Feedback');
const week10 = require('../lib/javaWeek10Feedback');
const week11 = require('../lib/javaWeek11Feedback');
const week12 = require('../lib/javaWeek12Feedback');
const week13 = require('../lib/javaWeek13Feedback');
const week14 = require('../lib/javaWeek14Feedback');
const week15 = require('../lib/javaWeek15Feedback');
const week16 = require('../lib/javaWeek16Feedback');
const weeks = { '02': week02, '03': week03, '04': week04, '05': week05, '06': week06, '07': week07, '08': week08, '09': week09, '10': week10, '11': week11, '12': week12, '13': week13, '14': week14, '15': week15, '16': week16 };
const models = {
  '16': () => import('../private/learning/java-week16-model.mjs'),
  '15': () => import('../private/learning/java-week15-model.mjs'),
  '14': () => import('../private/learning/java-week14-model.mjs'),
  '13': () => import('../private/learning/java-week13-model.mjs'),
  '12': () => import('../private/learning/java-week12-model.mjs'),
  '11': () => import('../private/learning/java-week11-model.mjs'),
  '10': () => import('../private/learning/java-week10-model.mjs'),
  '09': () => import('../private/learning/java-week09-model.mjs'),
  '02': () => import('../../js/learning/java-week02-model.mjs'),
  '03': () => import('../../js/learning/java-week03-model.mjs'),
  '04': () => import('../../js/learning/java-week04-model.mjs'),
  '08': () => import('../private/learning/java-week08-model.mjs'),
  '07': () => import('../private/learning/java-week07-model.mjs'),
  '06': () => import('../private/learning/java-week06-model.mjs'),
  '05': () => import('../../js/learning/java-week05-model.mjs'),
};

const isExperiment = id => /^java21-w(?:02-i0[1-8]|03-i0[1-9]|04-i0[1-8]|05-i0[1-8]|06-i0[1-8]|07-i0[1-8]|08-i0[1-8]|09-i0[1-8]|10-i0[1-8]|11-i0[1-8]|12-i0[1-9]|13-i0[1-9]|14-i0[1-9]|15-i0[1-9]|16-i0[1-9])$/.test(id);
const scoped = "user_id = ? AND course_id = 'java21' AND content_version = '1.0' AND activity_id = ?";
const columns = 'revision, action, value, snapshot, mastered_at';
const scope = req => [req.user.id, req.params.activityId];
const current = req => db.get(
  `SELECT ${columns} FROM course_experiment_events WHERE ${scoped} ORDER BY revision DESC LIMIT 1`, scope(req));
const publicState = row => ({
  revision: row?.revision || 0, snapshot: row?.snapshot || null, masteredAt: row?.mastered_at || null,
});

async function legacyMastery(req) {
  if (!req.params.activityId.startsWith('java21-w05-')) return null;
  const result = await db.get(
    `SELECT MIN(submitted_at) AS mastered_at FROM course_practice_submissions
     WHERE ${scoped} AND feedback->>'status' = 'Correct'`, scope(req));
  return result.mastered_at;
}

async function experimentState(req, row) {
  const result = publicState(row);
  const week = req.params.activityId.slice(8, 10);
  if (['10', '11', '12', '13', '14', '15', '16'].includes(week)) {
    const { view } = await models[week]();
    const snapshot = result.snapshot || { state: { scenario: 0, step: 0 }, passed: false, feedback: null };
    return { ...result, snapshot: { ...snapshot, view: view(Number(req.params.activityId.at(-1)) - 1, snapshot.state) } };
  }
  if (!['06', '07', '08', '09'].includes(week)) return result;
  const { labs } = await models[week]();
  const snapshot = result.snapshot || { state: { scenario: 0, step: 0 }, passed: false, feedback: null };
  const { scenario, step } = snapshot.state;
  const model = labs[Number(req.params.activityId.at(-1)) - 1].build(scenario);
  const lastStep = model.steps.length - 1;
  return { ...result, snapshot: { ...snapshot, view: { code: model.code, frame: model.steps[Math.min(step, lastStep)], lastStep, labels: model.labels } } };
}

async function read(req, res) {
  const row = await current(req);
  const result = await experimentState(req, row);
  if (!row) result.masteredAt = await legacyMastery(req);
  return res.json(result);
}

async function save(req, res) {
  const { submissionId, revision, action, value } = req.body || {};
  if (!/^[a-f0-9]{32}$/.test(submissionId ?? '') || !Number.isInteger(revision)
      || revision < 0 || revision >= 2147483647 || typeof action !== 'string'
      || action.length > 24 || typeof value !== 'string' || value.length > 500) {
    return res.status(400).json({ error: 'Invalid experiment action.' });
  }
  const findEvent = () => db.get(
    `SELECT ${columns} FROM course_experiment_events WHERE ${scoped} AND event_id = ?`, [...scope(req), submissionId]);
  async function repeat(row) {
    if (row.action !== action || row.value !== value || row.revision !== revision + 1) {
      return res.status(409).json({ error: 'This action ID is already in use.' });
    }
    return res.json(await experimentState(req, row));
  }
  const existing = await findEvent();
  if (existing) return repeat(existing);
  const row = await current(req);
  if ((row?.revision || 0) !== revision) return res.status(409).json({ error: 'Experiment changed in another tab. Reload to continue.' });

  const week = req.params.activityId.slice(8, 10);
  const key = weeks[week].answerKey()?.get(req.params.activityId);
  if (!key && (!['10', '11', '12', '13', '14', '15', '16'].includes(week) || action === 'check')) return res.status(503).json({ error: 'Experiment grading is awaiting instructor setup.' });
  const { Experiment } = await models[week]();
  const model = new Experiment(Number(req.params.activityId.at(-1)) - 1, key, row?.snapshot);
  if (!model.apply(action, value)) return res.status(400).json({ error: 'That action is unavailable in the current experiment.' });

  const snapshot = { state: model.s, passed: model.passed, feedback: model.feedback };
  const masteredAt = row?.mastered_at || (!row && await legacyMastery(req)) || (model.complete() ? new Date().toISOString() : null);
  const saved = await db.get(
    `INSERT INTO course_experiment_events
      (user_id, course_id, content_version, activity_id, revision, event_id, action, value, snapshot, mastered_at)
     VALUES (?, 'java21', '1.0', ?, ?, ?, ?, ?, ?::jsonb, ?)
     ON CONFLICT DO NOTHING RETURNING ${columns}`,
    [...scope(req), revision + 1, submissionId, action, value, JSON.stringify(snapshot), masteredAt]);
  if (saved) return res.json(await experimentState(req, saved));
  const retried = await findEvent();
  if (retried) return repeat(retried);
  return res.status(409).json({ error: 'Experiment changed in another tab. Reload to continue.' });
}

module.exports = { isExperiment, read, save };
