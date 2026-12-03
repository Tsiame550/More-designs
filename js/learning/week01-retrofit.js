import './java-week01-lab.js';

export function renderWeek01Lab(block, { saved, update, serverPractice }) {
  const lab = document.createElement('java-week01-lab');
  lab.setAttribute('activity', block.simulation);
  lab.setAttribute('variant', saved.experimentVariant || block.variant);
  if (block.simulation === 'i01') lab.setAttribute('allow-variants', '');
  lab.explanation = block.revealedExplanation;
  lab.journal = saved.experimentJournal;
  lab.draft = saved.experimentDraft;

  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.className = 'learning-prose';
  const announcement = document.createElement('span');
  announcement.className = 'week01-lab-announcement';
  announcement.setAttribute('aria-live', 'polite');
  announcement.setAttribute('aria-atomic', 'true');
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.textContent = 'Retry saving result';
  retry.hidden = true;

  let revision = 0;
  let queue = Promise.resolve();
  let retrySubmission;
  let latestAttempt;

  function showResult(feedback) {
    const display = value => typeof value === 'object' ? Object.values(value).join(' · ') : value;
    const parts = feedback.results?.length > 1
      ? ' ' + feedback.results.map(result => result.label + ': ' + (result.correct ? 'correct' : 'needs review')).join('. ') + '.'
      : '';
    status.textContent = 'Saved result: ' + feedback.status + ' (' + feedback.earned + '/' + feedback.maxPoints + '). '
      + 'Your answer: ' + display(feedback.submittedAnswer) + '. Expected: ' + display(feedback.modelAnswer) + '. '
      + feedback.explanation + parts + ' ' + feedback.completedChecks + '/' + feedback.requiredChecks + ' activity checks complete.';
  }

  function saveResult({ submissionId, response }, current) {
    queue = queue.then(async () => {
      try {
        const { submission } = await serverPractice('POST', { submissionId, response });
        const { feedback, at, id } = submission;
        update({ completedAt: feedback.mastered ? at : undefined }, {
          id, at, passed: feedback.mastered, earned: feedback.earned, possible: feedback.maxPoints,
        });
        if (current !== revision) return;
        showResult(feedback);
        retry.hidden = true;
        retrySubmission = null;
      } catch (error) {
        if (current !== revision) return;
        status.textContent = error.message;
        retrySubmission = { submissionId, response };
        retry.hidden = false;
      }
    });
  }

  retry.addEventListener('click', () => {
    if (!retrySubmission) return;
    retry.hidden = true;
    saveResult(retrySubmission, revision);
  });
  lab.addEventListener('learning-draft', event => update({ experimentDraft: event.detail }));
  lab.addEventListener('learning-attempt', () => { latestAttempt = true; });
  lab.addEventListener('learning-state', event => {
    const { variant, journal, action } = event.detail;
    const consoleOutput = lab.shadowRoot.querySelector('.console pre');
    if (consoleOutput) announcement.textContent = 'Step ' + lab.s.step + '. Console: ' + consoleOutput.textContent;
    if (block.simulation === 'i03' && action?.startsWith('pick-')) {
      announcement.textContent = lab.shadowRoot.querySelector('p[role="status"]').textContent;
    }
    update({ experimentJournal: journal, experimentVariant: variant, experimentDraft: null });
    if (!action) {
      revision++;
      status.textContent = '';
      retry.hidden = true;
      return;
    }
    const sequenceComplete = block.simulation === 'i01' && action === 'step' && lab.s.step === 2;
    if (!latestAttempt && !sequenceComplete && action !== 'run') return;
    latestAttempt = false;
    revision++;
    retry.hidden = true;
    const submissionId = crypto.randomUUID().replaceAll('-', '');
    saveResult({ submissionId, response: JSON.stringify({ journal, variant }) }, revision);
  });

  serverPractice('GET').then(({ masteredAt, submission }) => {
    if (masteredAt) update({ completedAt: masteredAt });
    if (!revision && submission?.feedback && saved.experimentJournal?.length) {
      const savedResponse = JSON.parse(submission.response);
      const journal = saved.experimentJournal.slice(0, savedResponse.journal.length);
      if (savedResponse.variant === (saved.experimentVariant || block.variant)
          && JSON.stringify(journal) === JSON.stringify(savedResponse.journal)) showResult(submission.feedback);
    }
  }).catch(() => {});

  const wrapper = document.createElement('div');
  wrapper.className = 'week01-retrofit';
  if (block.instructions && block.showInstructions !== false) {
    const instructions = document.createElement('p');
    instructions.textContent = block.instructions;
    wrapper.append(instructions);
  }
  wrapper.append(lab, status, retry, announcement);
  return wrapper;
}
