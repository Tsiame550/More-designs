import { node } from './elements.mjs';

export function createAssessmentRenderer(records, { base = '/week01/', attachments = {} } = {}) {
  const byId = new Map(records.map(record => [record.id, record]));
  let session;
  const cookieReady = () => session ??= fetch(base + 'api/' + records[0].qualifiedId);

  return function renderAssessment(marker) {
    const record = byId.get(marker.dataset.assessment);
    const form = node('form', undefined, 'week-assessment');
    form.id = record.qualifiedId;
    const fields = node('fieldset');
    fields.append(node('legend', record.question));
    if (record.options) {
      for (const option of record.options) {
        const label = node('label');
        const radio = node('input');
        Object.assign(radio, { type: 'radio', name: 'answer', value: option, required: true });
        label.append(radio, document.createTextNode(option));
        fields.append(label);
      }
    } else {
      const label = node('label', 'Your response');
      const response = node(record.kind === 'rubric' ? 'textarea' : 'input');
      Object.assign(response, { name: 'answer', required: true, maxLength: 5000 });
      label.append(response);
      fields.append(label);
    }
    const sourceInputs = (attachments[record.id] ?? []).map(name => {
      const label = node('label', name);
      const input = node('input');
      Object.assign(input, { type: 'file', accept: '.html,.htm,text/html', required: true });
      label.append(input);
      fields.append(label);
      return { name, input };
    });
    const submit = node('button', 'Submit response');
    submit.disabled = true;
    const status = node('p');
    status.setAttribute('role', 'status');
    const details = node('details');
    details.append(node('summary', 'Attempt history'));
    const history = node('ol');
    details.append(history);
    form.append(fields, submit, status, details);
    marker.replaceWith(form);
    const endpoint = base + 'api/' + record.qualifiedId;

    function describe(attempt) {
      const label = { correct: 'Correct', incorrect: 'Incorrect', partial: 'Partially correct', pending: 'Pending review' }[attempt.status];
      return label + (attempt.score === null ? '' : ' · ' + attempt.score + '/' + attempt.points) + '. ' + attempt.explanation;
    }
    function show(attempts) {
      history.replaceChildren();
      for (const attempt of attempts) {
        const row = node('li', attempt.answer + ' — ' + describe(attempt));
        if (attempt.files?.length) {
          const submitted = node('details');
          submitted.append(node('summary', 'Submitted HTML files'));
          for (const file of attempt.files) submitted.append(node('p', file.label + ' · ' + file.name), node('pre', file.source));
          row.append(submitted);
        }
        if (attempt.criteria) {
          const feedback = node('ul');
          for (const criterion of attempt.criteria) feedback.append(node('li', criterion.feedback + ' (' + criterion.score + ' points)'));
          row.append(feedback);
        }
        history.append(row);
      }
      details.hidden = !attempts.length;
    }
    let attempts = [];
    cookieReady().then(async () => {
      const response = await fetch(endpoint);
      if (!response.ok) throw new Error((await response.json()).error);
      attempts = await response.json();
      show(attempts);
      submit.disabled = false;
    }).catch(error => { status.textContent = error.message; });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      submit.disabled = true;
      try {
        await cookieReady();
        const answer = new FormData(form).get('answer');
        const files = await Promise.all(sourceInputs.map(async ({ name: label, input }) => {
          const file = input.files[0];
          if (!file || file.size > 48_000) throw new Error('Select an HTML file within the size limit.');
          const source = await file.text();
          if (source.length > 12_000) throw new Error('Each HTML file must be at most 12,000 characters.');
          return { label, name: file.name, source };
        }));
        const response = await fetch(endpoint, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer, files }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        attempts.push(data);
        show(attempts);
        status.textContent = describe(data);
      } catch (error) {
        status.textContent = error.message;
      } finally {
        submit.disabled = false;
      }
    });
  };
}
