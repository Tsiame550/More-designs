'use strict';
// Grade 9 formative self-review: never award marks for comparing free text.
// Instructor material is supplied privately on the server, not committed to Git.
const { requireAuth, blockImpersonateWrites } = require('../middleware/auth');
let cached;
function feedbackKey() {
  if (cached) return cached;
  try {
    const raw = process.env.MATH9_FEEDBACK_JSON;
    if (!raw || raw.length > 100000) return null;
    const records = JSON.parse(raw).records;
    if (!Array.isArray(records) || records.length !== 102) return null;
    const map = new Map();
    for (const item of records) {
      if (!/^math9-l(?:0[1-9]|[12][0-9]|3[0-4])-p0[1-3]$/.test(item.id) ||
          map.has(item.id) || typeof item.answer !== 'string' || typeof item.feedback !== 'string' ||
          !item.answer.trim() || item.answer.length > 2000 || item.feedback.length > 2000) return null;
      map.set(item.id, item);
    }
    cached = map;
    return cached;
  } catch { return null; }
}
function register(router) {
  router.post('/math9/1.0/:activityId/review', requireAuth, blockImpersonateWrites, (req,res) => {
    const id = req.params.activityId;
    if (!/^math9-l(?:0[1-9]|[12][0-9]|3[0-4])-p0[1-3]$/.test(id)) return res.sendStatus(404);
    const answer = req.body?.answer;
    if (typeof answer !== 'string' || !answer.trim() || answer.length > 2000) {
      return res.status(400).json({error:'Write your answer and working first (up to 2000 characters).'});
    }
    const item = feedbackKey()?.get(id);
    if (!item) return res.status(503).json({error:'Model-answer feedback is awaiting instructor setup. Your draft is still available.'});
    return res.json({mode:'self-review',modelAnswer:item.answer,feedback:item.feedback});
  });
}
module.exports = {register};
