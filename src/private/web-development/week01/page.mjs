import { renderBlock } from '/shared/blocks.js';
import { node } from '/framework.mjs';

const main = document.querySelector('main');
const navigation = node('nav', undefined, 'week-navigation');
navigation.setAttribute('aria-label', 'Week 01 teaching screens');
for (const heading of main.querySelectorAll('h3[id], h2[id]')) {
  const link = node('a', heading.textContent);
  link.href = '#' + heading.id;
  navigation.append(link);
}
main.querySelector('h2').before(navigation);
const guided = [...main.querySelectorAll('h4')].find(heading => heading.textContent.startsWith('Guided laboratory'));
const download = node('a', 'Download the local laboratory files');
download.href = 'lab-files.zip';
download.download = '';
guided.after(download);

const context = { blockRenderers: new Map([['web-week01-experiment', ({ id }) => {
  const root = node('section');
  globalThis.WebWeek01.mount(root, id, { fixtureBase: '/week01/lab/' });
  return root;
}]]) };
for (const marker of main.querySelectorAll('[data-activity]')) {
  marker.append(renderBlock({ type: 'web-week01-experiment', id: marker.dataset.activity }, context));
}

const { records } = await fetch('questions.json').then(response => response.json());
const byId = new Map(records.map(record => [record.id, record]));
const cookieReady = fetch('api/' + records[0].qualifiedId);

for (const marker of main.querySelectorAll('[data-assessment]')) {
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
  const endpoint = 'api/' + record.qualifiedId;

  function describe(attempt) {
    const label = { correct: 'Correct', incorrect: 'Incorrect', partial: 'Partially correct', pending: 'Pending review' }[attempt.status];
    return label + (attempt.score === null ? '' : ' · ' + attempt.score + '/' + attempt.points) + '. ' + attempt.explanation;
  }
  function show(attempts) {
    history.replaceChildren();
    for (const attempt of attempts) {
      const row = node('li', attempt.answer + ' — ' + describe(attempt));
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
  cookieReady.then(async () => {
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
      await cookieReady;
      const answer = new FormData(form).get('answer');
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer }),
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
}
