import { timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';

export async function specimenFeedback(request, response, grade, id) {
  const token = process.env['BIO' + grade + '_REVIEW_TOKEN'];
  const expected = Buffer.from('Bearer ' + token);
  const supplied = Buffer.from(request.headers.authorization ?? '');
  const send = (status, payload) => {
    response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return response.end(JSON.stringify(payload));
  };
  if (!token || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return send(403, { error: 'Instructor access required.' });
  }
  if (request.method !== 'GET') return send(405, { error: 'Use GET.' });
  if (!id || !/^[a-z-]+$/.test(id)) return send(400, { error: 'Provide a specimen ID.' });
  try {
    const answers = JSON.parse(await readFile(process.env['BIO' + grade + '_SPECIMEN_ANSWERS'], 'utf8'));
    if (!Object.hasOwn(answers, id) || typeof answers[id] !== 'string') {
      return send(404, { error: 'Unknown specimen.' });
    }
    return send(200, { id, feedback: answers[id] });
  } catch {
    return send(503, { error: 'The local instructor specimen key is unavailable.' });
  }
}
