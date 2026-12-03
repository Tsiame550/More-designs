const { lessons } = require('./javaCourseProgress');

const projectIds = ['java21-w05-assignment', 'java21-w09-project02', 'java21-w14-project03'];
const capstoneId = 'java21-w16-capstone';

async function labIds() {
  const blocks = (await lessons()).flatMap(lesson => lesson.blocks);
  return [...new Set(blocks.filter(block => block.type === 'practice')
    .map(block => block.assessmentId || block.id)
    .filter(id => /-w\d{2}-(?:lab(?:-\d+|-[ab]|0[1-9])|assignment(?:-evidence)?|a01)$/.test(id)
      && !projectIds.includes(id)))];
}

function verifiedCapstone(evidence) {
  const { covered, missed, runReference, independentlyRun } = evidence || {};
  const total = covered + missed;
  return [covered, missed].every(value => Number.isSafeInteger(value) && value >= 0)
    && Number.isSafeInteger(total) && total > 0 && BigInt(covered) * 10n >= BigInt(total) * 7n
    && independentlyRun === true && typeof runReference === 'string' && Boolean(runReference.trim())
    && runReference.length <= 4000
    && ['application', 'database', 'api', 'tests', 'documentation', 'peerReview', 'demo']
      .every(key => evidence[key] === true);
}

module.exports = { labIds, projectIds, capstoneId, verifiedCapstone };
