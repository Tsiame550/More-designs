import { randomUUID, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { DatabaseSync } from 'node:sqlite';

export function createAssessmentRoute({ week, publicRecords, privatePath, database, reviewToken, attachments = {}, archiveActivity, archiveActivities = archiveActivity ? [archiveActivity] : [], verifyPractice }) {

  const privateRecords = privatePath ? JSON.parse(readFileSync(privatePath)).records : [];
  const keys = new Map(privateRecords.map(record => [record.qualifiedId, record]));
  if (privatePath && (keys.size !== publicRecords.length || publicRecords.some(record => {
    const key = keys.get(record.qualifiedId);
    return !key || key.kind !== record.kind || key.points !== record.points || key.question !== record.question;
  }))) throw new Error('Private assessment inventory does not match the public records');

  const storage = new DatabaseSync(database ?? ':memory:');
  const table = ({ week01: 'week01_attempts', week02: 'web_week02_attempts', week03: 'web_week03_attempts', week04: 'web_week04_attempts', week05: 'web_week05_attempts', week06: 'web_week06_attempts', week07: 'web_week07_attempts', week08: 'web_week08_attempts', week09: 'web_week09_attempts', week10: 'web_week10_attempts', week11: 'web_week11_attempts', week12: 'web_week12_attempts', week13: 'web_week13_attempts', week14: 'web_week14_attempts', week15: 'web_week15_attempts', week16: 'web_week16_attempts', week17: 'web_week17_attempts', week18: 'web_week18_attempts', week19: 'web_week19_attempts', week20: 'web_week20_attempts', week21: 'web_week21_attempts', week22: 'web_week22_attempts', week23: 'web_week23_attempts', week24: 'web_week24_attempts', bio8: 'bio8_attempts', bio9: 'bio9_attempts', bio10: 'bio10_attempts', bio11: 'bio11_attempts', math8: 'math8_attempts' })[week];
  storage.exec(`CREATE TABLE IF NOT EXISTS ${table} (id TEXT PRIMARY KEY, learner TEXT NOT NULL, activity TEXT NOT NULL, data TEXT NOT NULL)`);
  let storeArchive;
  let loadArchive;
  if (archiveActivities.length) {
    const archiveTable = week + '_project_archives';
    storage.exec(`CREATE TABLE IF NOT EXISTS ${archiveTable} (id TEXT PRIMARY KEY, body BLOB NOT NULL)`);
    storeArchive = storage.prepare(`INSERT INTO ${archiveTable} VALUES (?, ?)`);
    loadArchive = storage.prepare(`SELECT body FROM ${archiveTable} WHERE id = ?`);
  }
  const maxArchiveBytes = 8 * 1024 * 1024;
  const bodyLimit = archiveActivities.length ? Math.ceil(maxArchiveBytes / 3) * 4 + 96_000
    : week === 'week03' ? 240_000 : week === 'week02' ? 96_000 : 32_000;
  const list = storage.prepare(`SELECT data FROM ${table} WHERE learner = ? AND activity = ? ORDER BY rowid`);
  const add = storage.prepare(`INSERT INTO ${table} VALUES (?, ?, ?, ?)`);
  const find = storage.prepare(`SELECT data FROM ${table} WHERE id = ?`);
  const update = storage.prepare(`UPDATE ${table} SET data = ? WHERE id = ?`);

  function send(response, status, value) {
    response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    response.end(JSON.stringify(value));
  }

  async function input(request) {
    let body = '';
    for await (const chunk of request) {
      body += chunk;
      if (body.length > bodyLimit) throw new Error('Submission too large');
    }
    return JSON.parse(body);
  }

  function equivalent(value, expected) {
    const a = value.trim();
    const b = expected.trim();
    if (/[/:?#=]/.test(b)) return a === b;
    return a.toLowerCase() === b.toLowerCase();
  }

  function reviewer(request) {
    const token = reviewToken;
    if (!token) return false;
    const expected = Buffer.from('Bearer ' + token);
    const supplied = Buffer.from(request.headers.authorization ?? '');
    return expected.length === supplied.length && timingSafeEqual(expected, supplied);
  }

  return async function assessmentRoute(request, response, url, origin) {
    const activity = publicRecords.find(record => url.pathname === '/' + week + '/api/' + record.qualifiedId);
    const review = url.pathname === '/' + week + '/api/review';
    if (!activity && !review) return send(response, 404, { error: 'Unknown assessment.' });
    if (review && !reviewer(request)) return send(response, 403, { error: 'Instructor access required.' });
    if (!keys.size) return send(response, 503, { error: 'The local verifier needs the instructor answer bundle.' });
    try {
      if (review) {
        if (request.method === 'GET') {
          const row = find.get(url.searchParams.get('id') ?? '');
          if (!row) return send(response, 404, { error: 'Attempt not found.' });
          const attempt = JSON.parse(row.data);
          const key = keys.get(attempt.activity);
          if (key?.kind !== 'rubric') return send(response, 404, { error: 'Rubric attempt not found.' });
          if (url.searchParams.has('download')) {
            const archive = attempt.archive && loadArchive?.get(attempt.id);
            if (!archive) return send(response, 404, { error: 'Project archive not found.' });
            response.writeHead(200, {
              'Content-Type': 'application/zip', 'Content-Disposition': 'attachment; filename="project.zip"',
              'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
            });
            return response.end(archive.body);
          }
          return send(response, 200, { attempt, criteria: key.criteria });
        }
        if (request.method !== 'POST') return send(response, 405, { error: 'Submit a review.' });
        const { id, criteria } = await input(request);
        if (typeof id !== 'string') return send(response, 400, { error: 'An attempt ID is required.' });
        const row = find.get(id);
        const attempt = row && JSON.parse(row.data);
        if (!attempt || attempt.status !== 'pending') return send(response, 409, { error: 'No pending attempt for that ID.' });
        const key = keys.get(attempt.activity);
        if (!Array.isArray(criteria) || criteria.length !== key.criteria.length ||
          criteria.some((item, index) => !Number.isInteger(item?.score) || item.score < 0 ||
            item.score > key.criteria[index].points || typeof item.feedback !== 'string' || !item.feedback.trim())) {
          return send(response, 400, { error: 'Supply an allowed score and feedback for every criterion.' });
        }
        if (key.requireEvidenceOutcomes && criteria.some(({ score, feedback }) => {
          const outcome = /^(Demonstrated|Needs Revision|Not Assessed):\s*\S/i.exec(feedback.trim())?.[1].toLowerCase();
          return !outcome || score !== Number(outcome === 'demonstrated');
        })) {
          return send(response, 400, { error: 'Begin each criterion with Demonstrated, Needs Revision or Not Assessed, followed by a colon and feedback. Score 1 only for Demonstrated.' });
        }
        attempt.criteria = criteria.map(({ score, feedback }) => ({ score, feedback: feedback.trim() }));
        attempt.score = attempt.criteria.reduce((sum, item) => sum + item.score, 0);
        attempt.status = attempt.score === attempt.points ? 'correct' : attempt.score > 0 ? 'partial' : 'incorrect';
        attempt.explanation = attempt.status === 'correct' ? 'Instructor review complete.' : 'Use the feedback below to revise and resubmit.';
        update.run(JSON.stringify(attempt), id);
        return send(response, 200, attempt);
      }

      if (request.method !== 'GET' && request.method !== 'POST') {
        return send(response, 405, { error: 'Use GET or POST.' });
      }
      if (request.method === 'POST' && request.headers.origin !== origin) {
        return send(response, 403, { error: 'Submit from the local lesson page.' });
      }
      let learner = /(?:^|;\s*)webWeek01=([a-f0-9-]{36})(?:;|$)/.exec(request.headers.cookie ?? '')?.[1];
      if (!learner) {
        learner = randomUUID();
        response.setHeader('Set-Cookie', 'webWeek01=' + learner + '; HttpOnly; SameSite=Strict; Path=/' + week + '; Max-Age=86400');
      }
      if (request.method === 'GET') {
        return send(response, 200, list.all(learner, activity.qualifiedId).map(row => JSON.parse(row.data)));
      }
      const { answer, files = [], archive } = await input(request);
      let archiveBody;
      if (archiveActivities.includes(activity.id)) {
        if (typeof archive?.name !== 'string' || !/^[a-z\d_. -]{1,70}\.zip$/i.test(archive.name) ||
            typeof archive.data !== 'string' || !/^[a-z\d+/]+={0,2}$/i.test(archive.data) || archive.data.length % 4) {
          return send(response, 400, { error: 'Attach your fictional project as a ZIP file.' });
        }
        archiveBody = Buffer.from(archive.data, 'base64');
        if (archiveBody.length < 4 || archiveBody.length > maxArchiveBytes || archiveBody.readUInt32LE(0) !== 0x04034b50) {
          return send(response, 400, { error: 'Choose a non-empty ZIP file up to 8 MiB.' });
        }
      } else if (archive != null) {
        return send(response, 400, { error: 'This activity does not accept project archives.' });
      }
      const labels = attachments[activity.id] ?? [];
      if (!Array.isArray(files) || files.length !== labels.length || files.some((file, index) =>
        file?.label !== labels[index] ||
        typeof file?.name !== 'string' || !/^[a-z\d_. -]{1,70}\.html?$/i.test(file.name) ||
        typeof file.source !== 'string' || file.source.length > 12_000
      ) || (files.length && activity.kind !== 'rubric')) {
        return send(response, 400, { error: 'Attach the requested HTML files of at most 12,000 characters each.' });
      }
      if (typeof answer !== 'string' || !answer.trim() || answer.length > 5000 ||
        (activity.kind === 'choice' && !activity.options.includes(answer))) {
        return send(response, 400, { error: 'Enter or choose a valid response.' });
      }
      const key = keys.get(activity.qualifiedId);
      const verifiedPractice = key.mathAnswer && verifyPractice?.(answer, key.mathAnswer);
      const pending = key.kind === 'rubric' && !verifiedPractice;
      const correct = Boolean(verifiedPractice) || (!pending && [key.answer, ...(key.acceptedAlternatives ?? [])].some(expected => equivalent(answer, expected)));
      const attempt = {
        id: randomUUID(), activity: activity.qualifiedId, answer, points: key.points,
        status: pending ? 'pending' : correct ? 'correct' : 'incorrect',
        score: pending ? null : correct ? key.points : 0,
        explanation: pending ? 'Your response is saved for instructor review.' : key.explanation,
      };
      if (files.length) attempt.files = files.map(({ label, name, source }) => ({ label, name, source }));
      if (archiveBody) {
        attempt.archive = { name: archive.name, bytes: archiveBody.length };
        storage.exec('BEGIN');
        try {
          storeArchive.run(attempt.id, archiveBody);
          add.run(attempt.id, learner, activity.qualifiedId, JSON.stringify(attempt));
          storage.exec('COMMIT');
        } catch (error) {
          storage.exec('ROLLBACK');
          throw error;
        }
      } else {
        add.run(attempt.id, learner, activity.qualifiedId, JSON.stringify(attempt));
      }
      return send(response, 201, attempt);
    } catch (error) {
      if (error instanceof SyntaxError || error.message === 'Submission too large') {
        return send(response, 400, { error: 'Invalid submission.' });
      }
      console.error(error.message);
      return send(response, 500, { error: 'The local verifier could not save the request.' });
    }
  };
}
