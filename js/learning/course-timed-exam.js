function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

export function renderTimedExam(node, { serverExam }) {
  node.classList.add('course-timed-exam');
  const status = element('p');
  status.setAttribute('role', 'status');
  const clock = element('p');
  clock.setAttribute('role', 'timer');
  const surface = element('div');
  node.append(status, clock, surface);

  let exam;
  let busy = false;
  let tick;
  let retry;

  function button(text, run) {
    const control = element('button', text);
    control.type = 'button';
    control.addEventListener('click', run);
    return control;
  }

  async function request(action, answers, after = render) {
    if (busy || !node.isConnected) return;
    busy = true;
    retry?.remove();
    retry = null;
    surface.setAttribute('aria-busy', 'true');
    surface.inert = true;
    status.textContent = action === 'save' ? 'Saving answer…' : 'Loading exam…';
    try {
      exam = await serverExam(action ? 'POST' : 'GET', action ? { action, answers, revision: exam?.revision } : undefined);
      if (!node.isConnected) return;
      status.textContent = action === 'save' && !exam.result ? 'Answer saved to your account.' : '';
      if (exam.result) render();
      else after();
    } catch (error) {
      status.textContent = error.message;
      retry = button('Reload saved exam', () => request());
      status.after(retry);
    } finally {
      busy = false;
      surface.removeAttribute('aria-busy');
      surface.inert = Boolean(retry);
    }
  }

  function render() {
    clearInterval(tick);
    surface.replaceChildren();
    clock.textContent = '';
    if (!exam.startedAt) {
      surface.append(element('p', `Starting begins a ${exam.durationMinutes}-minute timer that continues when you leave the page. You have one graded attempt.`),
        button('Start exam', () => request('start')));
      return;
    }

    if (exam.result) {
      const { earned, possible, contribution, weight, items } = exam.result;
      const score = element('h3', `Exam score: ${earned} of ${possible}`);
      score.tabIndex = -1;
      surface.append(score, element('p', `Course grade contribution: ${contribution.toFixed(2)} of ${weight} percentage points.`));
      for (const [index, question] of exam.questions.entries()) {
        const item = items[index];
        const label = id => question.options.find(option => option.id === id)?.text ?? 'Unanswered';
        surface.append(element('h4', `${index + 1}. ${question.prompt}`),
          element('p', `${item.correct ? 'Correct' : item.selected ? 'Incorrect' : 'Unanswered'}. Your answer: ${label(item.selected)}.`),
          element('p', 'Correct answer: ' + label(item.expected)),
          element('p', item.explanation));
      }
      score.focus({ preventScroll: true });
      return;
    }

    const tally = element('p');
    const fields = element('ol');
    fields.className = 'course-exam-questions';
    function showTally() {
      tally.textContent = `${Object.keys(exam.answers).length} of ${exam.questions.length} answers saved.`;
    }
    showTally();
    for (const question of exam.questions) {
      const row = element('li');
      const group = element('fieldset');
      group.append(element('legend', question.prompt));
      for (const option of question.options) {
        const label = element('label');
        const input = element('input');
        input.type = 'radio';
        input.name = question.id;
        input.value = option.id;
        input.checked = exam.answers[question.id] === option.id;
        input.addEventListener('change', () => request('save', { [question.id]: option.id }, () => {
          showTally();
          queueMicrotask(() => input.focus({ preventScroll: true }));
        }));
        label.append(input, ' ' + option.text);
        group.append(label);
      }
      row.append(group);
      fields.append(row);
    }
    const confirm = element('div');
    const submit = button('Submit exam', () => {
      confirm.hidden = false;
      confirmation.focus();
    });
    const confirmation = button('Confirm final submission', () => request('submit'));
    confirm.hidden = true;
    confirm.append(element('p', 'Submit all saved answers for grading? Unanswered questions receive zero points.'),
      confirmation, button('Keep working', () => {
        confirm.hidden = true;
        submit.focus();
      }));
    surface.append(tally, fields, submit, confirm);

    const deadline = performance.now() + (new Date(exam.expiresAt) - new Date(exam.serverNow));
    function updateClock() {
      if (!node.isConnected) return clearInterval(tick);
      const seconds = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
      clock.textContent = 'Time remaining ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
      if (!seconds && !busy) {
        clearInterval(tick);
        void request();
      }
    }
    tick = setInterval(updateClock, 500);
    updateClock();
  }

  if (globalThis.AccountPages.token()) queueMicrotask(() => request());
  else status.textContent = 'Sign in to take the mid-course examination.';
}
