import { labs } from './java-week09-lab-data.js';

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

class Week09Lab extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    this.attachShadow({ mode: 'open' });
    this.restore(null);
  }

  restore(snapshot) {
    const lab = labs[Number(this.getAttribute('component')) - 1];
    if (!lab) return;
    const { scenario, step } = snapshot?.state || { scenario: 0, step: 0 };
    const { feedback, view } = snapshot || {};
    const root = element('article', null, 'w9-lab');
    const send = (action, value = '') => this.dispatchEvent(new CustomEvent('learning-experiment-state', {
      detail: { action, value }, bubbles: true, composed: true,
    }));
    const button = (label, action, disabled = false) => {
      const node = element('button', label, action === 'next' ? 'primary' : '');
      node.type = 'button';
      node.dataset.action = action;
      node.disabled = disabled;
      node.onclick = () => send(action);
      return node;
    };
    const scenarioLabel = element('label', 'Scenario', 'control');
    const select = element('select');
    select.dataset.field = 'scenario';
    lab.options.forEach((label, index) => {
      const option = element('option', label);
      option.value = index;
      select.append(option);
    });
    select.value = scenario;
    select.onchange = () => send('field:scenario', select.value);
    scenarioLabel.append(select);
    root.append(element('p', lab.id + ' · SIMULATION', 'eyebrow'), element('h2', lab.title), scenarioLabel);
    if (view) root.append(element('pre', view.code.join('\n'), 'code'));

    const form = element('form', null, 'prediction');
    const label = element('label', 'Prediction ');
    const input = element('input');
    input.required = true;
    input.maxLength = 500;
    input.disabled = Boolean(feedback);
    input.value = feedback?.submitted || '';
    label.append(input);
    const submit = element('button', 'Submit prediction');
    submit.type = 'submit';
    submit.dataset.action = 'check';
    submit.disabled = true;
    input.oninput = () => { submit.disabled = !input.value.trim(); };
    form.onsubmit = event => {
      event.preventDefault();
      if (input.value.trim() && !feedback) send('check', input.value);
    };
    form.append(element('p', lab.prompt), label, submit);
    if (feedback) {
      const result = element('p', [
        feedback.ok ? 'Correct — 1/1' : 'Incorrect — 0/1',
        'Your answer: ' + feedback.submitted,
        'Correct result: ' + feedback.expected,
        feedback.why,
      ].join('\n'), feedback.ok ? 'good' : 'bad');
      result.setAttribute('role', 'status');
      form.append(result);
    }
    root.append(form);

    const memory = element('section', null, 'memory');
    memory.setAttribute('aria-live', 'polite');
    memory.append(element('p', 'Execution state ' + step + '/' + (view?.lastStep ?? 0), 'eyebrow'));
    const cards = element('div', null, 'objects');
    view?.labels.forEach((name, index) => {
      const card = element('div', name, 'object');
      if (index + 1 === step) {
        card.setAttribute('aria-current', 'step');
        card.append(element('br'), element('strong', 'Current step'));
      } else if (index + 1 < step) card.style.borderTopColor = '#16a34a';
      else {
        card.style.borderTopColor = '#94a3b8';
        card.style.opacity = '.65';
      }
      cards.append(card);
    });
    memory.append(cards, element('p', view?.frame.visual || 'Predict, submit, then step through the simulation.'));
    const consolePanel = element('section', null, 'console');
    consolePanel.setAttribute('aria-live', 'polite');
    consolePanel.append(element('p', 'Simulated console', 'eyebrow'),
      element('pre', view?.frame.output || (step ? 'No output at this step' : 'No output yet')));
    const controls = element('div', null, 'controls');
    controls.append(button('Previous', 'prev', step === 0), button('Next step', 'next', !feedback || step >= view.lastStep),
      button('Retry', 'retry', !feedback), button('Reset', 'reset'));
    root.append(memory, consolePanel, controls);
    const stylesheet = this.shadowRoot.querySelector('link') || element('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL('./java-week09-lab.css', import.meta.url).href;
    if (!stylesheet.isConnected) this.shadowRoot.append(stylesheet);
    this.shadowRoot.querySelector('article')?.remove();
    this.shadowRoot.append(root);
  }
}

customElements.define('java-week09-lab', Week09Lab);
