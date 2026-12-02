import { models } from './java-collections-models.mjs';

export function renderJavaCollections(block, { saved, update, serverPractice }, node, { element, button, code }) {
  const model = models[block.simulation];
  const form = element('form');
  const fields = model.fields.map(({ label, options, value }) => {
    const control = element('select');
    for (const [id, title] of options) {
      const option = element('option', title);
      option.value = id;
      control.append(option);
    }
    control.value = value;
    control.setAttribute("aria-label", label);
    const wrapper = element('label', label);
    wrapper.append(control);
    form.append(wrapper);
    return control;
  });
  const prediction = element('input');
  prediction.required = true;
  const label = element('label');
  const submit = element('button', 'Submit prediction');
  submit.type = 'submit';
  form.append(label, submit);
  const state = code('');
  const status = element('p');
  status.setAttribute('role', 'status');
  state.setAttribute('aria-live', 'polite');
  let current;
  let step;
  let revealed;
  let pending;
  let revision = 0;
  const previous = button('Previous', () => { step--; render(); });
  const next = button('Next', () => { step++; render(); });
  const reset = button('Reset', () => {
    fields.forEach((control, index) => { control.value = model.fields[index].value; });
    prepare();
  });

  function render() {
    state.textContent = revealed ? 'Step ' + (step + 1) + ' of ' + current.states.length + '\n' + current.states[step] : '';
    state.hidden = !revealed;
    previous.disabled = !revealed || step === 0;
    next.disabled = !revealed || step === current.states.length - 1;
  }
  function prepare() {
    revision++;
    pending = null;
    submit.disabled = false;
    current = model.run(fields.map(control => control.value));
    label.replaceChildren(document.createTextNode(current.prompt), prediction);
    prediction.value = '';
    step = 0;
    revealed = false;
    status.textContent = '';
    render();
  }
  for (const control of fields) control.addEventListener('change', prepare);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || !prediction.value.trim()) return;
    const values = fields.map(control => control.value);
    const response = JSON.stringify({ prediction: prediction.value, values });
    if (pending?.response !== response) pending = { response, submissionId: crypto.randomUUID().replaceAll('-', '') };
    const submittedRevision = revision;
    submit.disabled = true;
    try {
      const { submission } = await serverPractice('POST', pending);
      const passed = submission.feedback.status === 'Correct';
      update({ completedAt: passed ? submission.at : undefined });
      if (submittedRevision !== revision) return;
      pending = null;
      status.textContent = (passed ? 'Correct. Score: 1 / 1' : 'Try again. Score: 0 / 1. Expected: ' + submission.feedback.modelAnswer);
      revealed = true;
      step = 0;
      render();
    } catch (error) {
      if (submittedRevision === revision) status.textContent = error.message;
    } finally {
      if (submittedRevision === revision) submit.disabled = false;
    }
  });
  if (!saved.completedAt) {
    serverPractice('GET').then(({ masteredAt }) => {
      if (masteredAt) update({ completedAt: masteredAt });
    }).catch(() => {});
  }
  node.append(element('p', 'Predict the result, then step through the Java simulation.'), form, status, previous, next, reset, state);
  prepare();
}
