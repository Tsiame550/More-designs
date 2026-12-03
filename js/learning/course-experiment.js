import './java-week02-lab.js';
import './java-week03-lab.js';
import './java-week04-lab.js';
import './java-week05-lab.js';
import './java-week06-lab.js';
import './java-week07-lab.js';
import './java-week08-lab.js';
import './java-week09-lab.js';
import './java-week10-lab.js';

export function renderCourseExperiment(block, { update, serverPractice }) {
  const lab = document.createElement('java-' + block.componentType);
  lab.setAttribute('component', Number(block.simulation.slice(1)));
  lab.setAttribute('instance', block.id);

  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.textContent = 'Retry saving';
  retry.hidden = true;

  let revision = 0;
  let pending;
  let busy = false;
  let focus;
  const signedIn = Boolean(globalThis.AccountPages.token());

  function accept(result) {
    revision = result.revision;
    lab.restore(result.snapshot);
    if (result.masteredAt) update({ completedAt: result.masteredAt });
    const grade = result.snapshot?.feedback;
    status.textContent = [
      grade && (grade.ok ? 'Correct. ' : grade.earned ? 'Partially correct. ' : 'Incorrect. ') + grade.why,
      result.masteredAt ? 'Activity mastered. Your progress is saved.' : 'Experiment saved.',
    ].filter(Boolean).join(' ');
  }

  async function save() {
    if (busy || !pending) return;
    busy = true;
    lab.inert = true;
    retry.hidden = true;
    try {
      accept(await serverPractice('POST', pending));
      pending = null;
    } catch (error) {
      status.textContent = error.message;
      if (error.message.includes('another tab') || error.message.includes('unavailable in the current experiment')) {
        pending = null;
        retry.textContent = 'Reload saved experiment';
      }
      retry.hidden = false;
      retry.focus({ preventScroll: true });
    } finally {
      busy = false;
      if (retry.hidden) {
        lab.inert = false;
        (lab.shadowRoot.querySelector(focus + ':not(:disabled)')
          || lab.shadowRoot.querySelector('[data-action="next"]:not(:disabled)')
          || lab.shadowRoot.querySelector('[data-action="retry"]:not(:disabled), [data-action="check"]:not(:disabled)'))
          ?.focus({ preventScroll: true });
      }
    }
  }

  lab.addEventListener('learning-experiment-state', ({ detail }) => {
    if (!signedIn || busy || pending) return;
    focus = detail.action === 'retry' && ['week10-lab', 'week11-lab', 'week12-lab', 'week13-lab', 'week14-lab', 'week15-lab', 'week16-lab'].includes(block.componentType)
      ? '[data-experiment-prediction]'
      : detail.action.startsWith('field:')
      ? '[data-field="' + detail.action.slice(6) + '"]'
      : '[data-action="' + detail.action + '"]';
    retry.textContent = 'Retry saving';
    pending = { ...detail, revision, submissionId: crypto.randomUUID().replaceAll('-', '') };
    void save();
  });
  retry.addEventListener('click', () => pending ? save() : load());

  async function load() {
    try {
      accept(await serverPractice('GET'));
      lab.inert = false;
      retry.hidden = true;
    } catch (error) {
      status.textContent = error.message;
      retry.hidden = false;
    }
  }

  const wrapper = document.createElement('div');
  wrapper.className = 'week01-retrofit';
  wrapper.append(lab, status, retry);
  if (signedIn) {
    lab.inert = true;
    queueMicrotask(load);
  } else if (block.componentType !== 'week02-lab') {
    lab.inert = true;
    status.textContent = 'Sign in to submit predictions and unlock the trace.';
  } else {
    status.textContent = 'Sign in to save your experiment and earn mastery.';
  }
  return wrapper;
}
