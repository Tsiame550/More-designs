import { gradeCheckpoint } from './model.js';
import { renderSimulation } from './simulations.js';

export function element(tag, text) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  return node;
}

function button(label, action) {
  const control = element('button', label);
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}

function code(text) {
  const pre = element('pre');
  pre.append(element('code', text));
  return pre;
}

function table(caption, headers, rows) {
  const node = element('table');
  node.createCaption().textContent = caption;
  const heading = node.createTHead().insertRow();
  for (const header of headers) {
    const cell = element('th', header);
    cell.scope = 'col';
    heading.append(cell);
  }
  const body = node.createTBody();
  for (const row of rows) {
    const line = body.insertRow();
    for (const cell of row) line.insertCell().textContent = cell;
  }
  const wrapper = element('div');
  wrapper.className = 'learning-table';
  wrapper.append(node);
  return wrapper;
}

function figure(block) {
  const node = element('figure');
  const image = element('img');
  image.src = block.src;
  image.alt = block.alt;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = false;
  const play = button('Play animation', () => {
    playing = !playing;
    image.src = playing ? block.animation : block.src;
    play.textContent = playing ? 'Show still image' : 'Play animation';
  });
  play.hidden = !block.animation || motion.matches;
  node.append(image, element('figcaption', block.caption), element('p', block.equivalent), play);
  const zoom = button('Enlarge figure', () => {
    const enlarged = node.classList.toggle('learning-figure-large');
    zoom.textContent = enlarged ? 'Fit figure' : 'Enlarge figure';
  });
  node.append(zoom);
  return node;
}

function interaction(block, context, node) {
  const { saved, update } = context;
  if (['sequence', 'pipeline'].includes(block.componentType)) {
    renderSimulation(block, context, node, { element, button, code });
    return;
  }
  let predictionChecked = Boolean(saved.predictionChecked);
  let index = Number.isInteger(saved.step) && block.states[saved.step] ? saved.step : block.initialState;
  const codeView = element('pre');
  const condition = element('p');
  const output = code('');
  const trace = element('div');
  const status = element('p');
  status.setAttribute('role', 'status');
  const move = next => {
    index = next;
    const completedAt = block.completionCondition === 'last-state' && index === block.states.length - 1
      ? new Date().toISOString() : undefined;
    update({ step: index, completedAt });
    render();
  };
  const previous = button('Previous', () => move(index - 1));
  const next = button('Next step', () => move(index + 1));
  const reset = button('Reset', () => {
    index = block.initialState;
    update({ step: index });
    render();
  });
  const indices = (block.indices || []).map((label, i) => button(label, () => move(i)));
  function render() {
    const state = block.states[index];
    previous.disabled = index === 0;
    next.disabled = index === block.states.length - 1 || Boolean(block.prediction && !predictionChecked);
    indices.forEach((control, i) => control.setAttribute('aria-pressed', String(i === index)));
    if (block.code) {
      const lines = block.code.split('\n');
      codeView.replaceChildren(...lines.map((line, i) => {
        const lineNode = element(i + 1 === state.line ? 'mark' : 'span', line + (i < lines.length - 1 ? '\n' : ''));
        if (i + 1 === state.line) lineNode.setAttribute('aria-current', 'step');
        return lineNode;
      }));
    }
    trace.replaceChildren();
    if (state.values?.length) trace.append(table('Current values', ['Name', 'Value'], state.values));
    condition.textContent = state.condition || '';
    output.hidden = state.output == null;
    output.firstChild.textContent = state.output ?? '';
    const pointer = state.line ? 'Line ' + state.line + '. ' : '';
    status.textContent = 'Step ' + (index + 1) + ' of ' + block.states.length + '. ' + pointer + state.feedback;
  }
  const controls = element('div');
  controls.className = 'learning-controls';
  controls.append(...(block.componentType === 'array' ? indices : [previous, next]), reset);
  node.append(element('p', block.instructions), element('p', block.goal), element('p', 'Teaching simulation'),
    element('p', block.accessibilityText));
  if (block.code) node.append(codeView);
  if (block.prediction) {
    const prediction = element('form');
    const label = element('label', 'Predict the exact output');
    const input = element('textarea');
    input.name = 'prediction';
    input.required = true;
    input.rows = 3;
    input.value = saved.prediction || '';
    label.append(input);
    const result = element('p');
    result.setAttribute('role', 'status');
    prediction.append(label, element('button', 'Check prediction'), result);
    prediction.addEventListener('submit', event => {
      event.preventDefault();
      predictionChecked = true;
      const correct = input.value.replace(/\n$/, '') === block.prediction.answer;
      update({ predictionChecked, prediction: input.value, completedAt: correct ? new Date().toISOString() : undefined },
        attempt({ passed: correct }));
      result.textContent = correct ? 'Correct.' : block.prediction.feedback;
      render();
    });
    node.append(prediction);
  }
  node.append(controls, status, condition, trace, output);
  if (block.completionCondition === 'review' || block.states.length === 1) {
    node.append(button('Mark reviewed', () => {
      update({ step: index, completedAt: new Date().toISOString() });
      status.textContent = 'Demonstration reviewed.';
    }));
  }
  render();
}

function attempt(result) {
  return { id: Array.from(crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16).padStart(8, '0')).join(''), at: new Date().toISOString(), ...result };
}

function assessment(block, { saved, update, serverGrade }, node) {
  const form = element('form');
  const status = element('p');
  status.setAttribute('role', 'status');
  const restored = saved.attempts?.at(-1);
  if (restored) status.textContent = restored.earned + ' of ' + restored.possible + ' points. ' + (restored.passed ? 'Mastered.' : 'Try again.');
  for (const question of block.questions) {
    const group = element('fieldset');
    group.append(element('legend', question.prompt));
    for (const option of question.options) {
      const label = element('label');
      const input = element('input');
      input.type = 'radio';
      input.required = true;
      input.name = question.id;
      input.value = option.id;
      input.checked = saved.answers?.[question.id] === option.id;
      label.append(input, option.text);
      group.append(label);
    }
    if (question.hints?.length) {
      let index = 0;
      const hint = element('p');
      hint.setAttribute('role', 'status');
      const reveal = button('Show hint', () => {
        hint.textContent = question.hints[index++];
        reveal.disabled = index >= question.hints.length;
      });
      group.append(reveal, hint);
    }
    form.append(group);
  }
  const submit = element('button', 'Check answers');
  submit.type = 'submit';
  form.append(submit);
  const feedback = element('ol');
  if (saved.answers && block.grading === 'formative') {
    feedback.replaceChildren(...block.questions.map(question => {
      const choice = question.options.find(option => option.id === saved.answers[question.id]);
      return element('li', choice?.feedback || '');
    }));
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const answers = Object.fromEntries(new FormData(form));
    submit.disabled = true;
    try {
      const { feedback: messages, ...score } = block.grading === 'server'
        ? await serverGrade(answers) : gradeCheckpoint(block, answers);
      update({ answers, completedAt: score.passed ? new Date().toISOString() : undefined }, attempt(score));
      status.textContent = score.earned + ' of ' + score.possible + ' points. ' + (score.passed ? 'Mastered.' : 'Review the feedback and try again.');
      feedback.replaceChildren(...messages.map(message => element('li', message)));
    } catch (error) {
      status.textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  });
  node.append(form, status, feedback);
}

function practice(block, { saved, update }, node) {
  const coding = block.componentType === 'coding';
  node.append(element('p', block.prompt));
  if (coding) {
    const label = element('label', block.language + ' source');
    const editor = element('textarea');
    editor.rows = 10;
    editor.spellcheck = false;
    editor.value = saved.draft ?? block.starter;
    label.append(editor);
    editor.addEventListener('input', () => update({ draft: editor.value }));
    node.append(label, element('p', block.runInstructions), button('Download source', () => {
      const url = URL.createObjectURL(new Blob([editor.value], { type: 'text/plain' }));
      const link = element('a');
      link.href = url;
      link.download = block.filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }));
    if (typeof block.expectedOutput === 'string') {
      node.append(element('h3', 'Expected output'), code(block.expectedOutput));
    }
  }
  const form = element('form');
  const criteria = element('fieldset');
  criteria.append(element('legend', 'Self-review'));
  const status = element('p', saved.completedAt ? 'Self-review complete.' : '');
  status.setAttribute('role', 'status');
  for (const criterion of block.rubric) {
    const input = element('input');
    input.type = 'checkbox';
    input.required = true;
    input.checked = Boolean(saved.completedAt);
    const label = element('label');
    label.append(input, criterion);
    criteria.append(label);
  }
  if (block.evidence) {
    const label = element('label', 'Evidence or response (saved in this browser)');
    const evidence = element('textarea');
    evidence.rows = 4;
    evidence.required = true;
    evidence.value = saved.evidence || '';
    evidence.addEventListener('input', () => {
      evidence.setCustomValidity(evidence.value.trim() ? '' : 'Enter your response or evidence.');
      update({ evidence: evidence.value });
    });
    label.append(evidence);
    form.append(label);
  }
  form.append(criteria, element('button', 'Submit self-review'));
  form.addEventListener('submit', event => {
    event.preventDefault();
    update({ completedAt: new Date().toISOString() }, attempt({ passed: true, method: 'self-review' }));
    status.textContent = 'Self-review complete.';
  });
  node.append(form, status);
}

export function renderBlock(block, context) {
  if (block.type === 'figure') return figure(block);
  if (block.type === 'table') return table(block.caption, block.headers, block.rows);
  if (block.type === 'code') return code(block.text);
  if (block.type === 'heading') return element('h2', block.text);
  if (block.type === 'prose' || block.type === 'callout') {
    const node = element(block.type === 'callout' ? 'aside' : 'p', block.text);
    node.className = 'learning-' + block.type;
    return node;
  }
  const node = element('section');
  node.className = 'practice-panel learning-activity';
  node.append(element('h2', block.title));
  if (block.type === 'interaction') interaction(block, context, node);
  else if (block.type === 'practice' && ['coding', 'rubric'].includes(block.componentType)) practice(block, context, node);
  else assessment(block, context, node);
  return node;
}
