import { node } from './elements.mjs';

export function createAssessmentRenderer(records, { base = '/week01/', attachments = {}, rubrics = {}, archiveActivity, archiveActivities = archiveActivity ? [archiveActivity] : [] } = {}) {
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
    const criteria = rubrics[record.id];
    if (criteria?.length) {
      const section = node('section');
      const list = node('ul');
      for (const item of criteria) list.append(node('li', item.description + ' (' + item.points + ' points)'));
      section.append(node('h3', 'Review criteria'), list);
      fields.append(section);
    }
    let archiveInput;
    if (archiveActivities.includes(record.id)) {
      const label = node('label', 'Project ZIP');
      archiveInput = node('input');
      Object.assign(archiveInput, { type: 'file', accept: '.zip,application/zip', required: true });
      label.append(archiveInput);
      fields.append(label, node('p', 'Include your fictional website and local assets. In your response, include your test report and local Git commit or approved change log. ZIP limit: 8 MiB.'));
    }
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
        if (attempt.archive) row.append(node('p', 'Submitted project: ' + attempt.archive.name));
        if (attempt.criteria) {
          const feedback = node('ul');
          for (const [index, criterion] of attempt.criteria.entries()) {
            const heading = criteria?.[index]?.description;
            feedback.append(node('li', (heading ? heading + ' — ' : '') + criterion.feedback + ' (' + criterion.score + ' points)'));
          }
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
        let archive;
        if (archiveInput) {
          const file = archiveInput.files[0];
          if (!file || file.size > 8 * 1024 * 1024) throw new Error('Select a ZIP file up to 8 MiB.');
          const data = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.onerror = () => reject(new Error('Could not read the project ZIP.'));
            reader.readAsDataURL(file);
          });
          archive = { name: file.name, data };
        }
        const response = await fetch(endpoint, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer, files, archive }),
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
