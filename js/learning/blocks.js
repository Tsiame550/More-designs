import { renderTimedExam } from './course-timed-exam.js';
import { renderInlineJava } from './inline-java.js';
import { renderCourseExperiment } from './course-experiment.js';
import { renderWeek01Lab } from './week01-retrofit.js';
import { renderMethodsStrings } from './java-methods-strings.js';
import { renderControlFlow } from './java-control-flow.js';
import { gradeCheckpoint } from './model.js';
import { renderJavaSemantics } from './java-semantics.js';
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

function table(caption, headers, rows, markdown = false) {
  const node = element('table');
  if (caption) node.createCaption().textContent = caption;
  const heading = node.createTHead().insertRow();
  for (const header of headers) {
    const cell = element('th');
    if (markdown) appendLessonInline(cell, header);
    else cell.textContent = header;
    cell.scope = 'col';
    heading.append(cell);
  }
  const body = node.createTBody();
  for (const row of rows) {
    const line = body.insertRow();
    for (const text of row) {
      const cell = line.insertCell();
      if (markdown) appendLessonInline(cell, text);
      else cell.textContent = text;
    }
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
  if (block.fallbackSrc) {
    image.addEventListener('error', () => { image.src = block.fallbackSrc; }, { once: true });
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = false;
  const play = button('Play animation', () => {
    playing = !playing;
    image.src = playing ? block.animation : block.src;
    play.textContent = playing ? 'Show still image' : 'Play animation';
  });
  play.hidden = !block.animation || motion.matches;
  const viewport = element('div');
  viewport.className = 'learning-figure-viewport';
  viewport.append(image);
  node.append(viewport, element('figcaption', block.caption));
  if (block.showEquivalent !== false) node.append(element('p', block.equivalent));
  node.append(play);
  const zoom = button('Enlarge figure', () => {
    const enlarged = node.classList.toggle('learning-figure-large');
    zoom.textContent = enlarged ? 'Fit figure' : 'Enlarge figure';
    if (enlarged) {
      viewport.tabIndex = 0;
      viewport.setAttribute('role', 'region');
      viewport.setAttribute('aria-label', 'Enlarged figure. Scroll sideways to see the full image.');
      scrollHint.hidden = false;
    } else {
      viewport.removeAttribute('tabindex');
      viewport.removeAttribute('role');
      viewport.removeAttribute('aria-label');
      viewport.scrollLeft = 0;
      scrollHint.hidden = true;
    }
  });
  const scrollHint = element('span', ' Scroll sideways to see the full figure.');
  scrollHint.hidden = true;
  node.append(zoom, scrollHint);
  return node;
}

function interaction(block, context, node) {
  const { saved, update } = context;
  if (block.componentType === 'methods-strings') {
    renderMethodsStrings(block, context, node, { element, button, code });
    return;
  }
  if (block.componentType === 'control-flow') {
    renderControlFlow(block, context, node, { element, button, code });
    return;
  }
  if (block.componentType === 'java-semantics') {
    renderJavaSemantics(block, context, node, { element, button, code });
    return;
  }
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
    const comparison = element('div');
    comparison.hidden = true;
    prediction.append(label, element('button', 'Check prediction'), result, comparison);
    if (predictionChecked && block.prediction.review) node.append(element('p', block.prediction.review));
    prediction.addEventListener('submit', event => {
      event.preventDefault();
      predictionChecked = true;
      const normalized = input.value.replace(/\r\n/g, '\n').replace(/\n$/, '');
      const correct = normalized !== '' && normalized === block.prediction.answer.replace(/\n$/, '');
      update({ predictionChecked, prediction: input.value, completedAt: correct ? new Date().toISOString() : undefined },
        attempt({ passed: correct }));
      result.textContent = correct ? 'Correct.' : 'Incorrect.';
      comparison.replaceChildren(
        element('p', 'Your prediction'), code(input.value),
        element('p', 'Expected output'), code(block.prediction.answer),
        element('p', block.prediction.feedback));
      if (block.prediction.review) comparison.append(element('p', block.prediction.review));
      comparison.hidden = false;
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

function assessment(block, { saved, update, serverGrade, serverHistory }, node) {
  const server = block.grading === 'server';
  const individual = !server && block.feedbackPerQuestion;
  const questionPasses = new Set(saved.questionPasses || []);
  let pending = saved.pendingQuiz;
  const form = element('form');
  const status = element('p');
  status.setAttribute('role', 'status');
  const restored = server ? null : saved.attempts?.at(-1);
  if (restored) status.textContent = restored.earned + ' of ' + restored.possible + ' points. ' + (restored.passed ? 'Mastered.' : 'Try again.');
  for (const question of block.questions) {
    const group = element('fieldset');
    const legend = element('legend');
    if (block.format === 'lesson-markdown') appendLessonInline(legend, question.prompt);
    else legend.textContent = question.prompt;
    group.append(legend);
    if (question.example) group.append(code(question.example));
    if (question.type === 'short-answer') {
      const input = element('input');
      input.name = question.id;
      input.required = true;
      input.maxLength = 500;
      input.setAttribute('aria-label', question.prompt);
      input.value = pending?.answers?.[question.id] || '';
      group.append(input);
    }
    for (const option of question.options || []) {
      const label = element('label');
      const input = element('input');
      input.type = 'radio';
      input.required = true;
      input.name = question.id;
      input.value = option.id;
      input.checked = (server ? pending?.answers : saved.answers)?.[question.id] === option.id;
      label.append(input);
      if (block.format === 'lesson-markdown') {
        const wording = element('span');
        appendLessonInline(wording, option.text);
        label.append(wording);
      } else label.append(option.text);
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
    if (individual) {
      const feedback = element('div');
      feedback.setAttribute('role', 'status');
      group.append(button('Check this answer', () => {
        const selected = group.querySelector('input:checked');
        if (!selected) {
          feedback.textContent = 'Choose an answer first.';
          return;
        }
        const chosen = question.options.find(option => option.id === selected.value);
        const correct = question.options.find(option => option.id === question.correctOptionId);
        const passed = chosen === correct;
        if (passed) questionPasses.add(question.id);
        feedback.replaceChildren(element('strong', passed ? 'Correct' : 'Incorrect'),
          element('p', 'Your answer: ' + chosen.text),
          element('p', 'Correct answer: ' + correct.text),
          element('p', correct.feedback));
        const mastered = questionPasses.size === block.questions.length;
        update({ questionPasses: [...questionPasses], completedAt: mastered ? new Date().toISOString() : undefined },
          attempt({ questionId: question.id, selectedOptionId: chosen.id, passed }));
      }), feedback);
    }
    form.append(group);
  }
  const submit = element('button', 'Check answers');
  submit.type = 'submit';
  if (!individual) form.append(submit);
  const feedback = element('ol');
  if (saved.answers && block.grading === 'formative') {
    feedback.replaceChildren(...block.questions.map(question => {
      const choice = question.options.find(option => option.id === saved.answers[question.id]);
      return element('li', choice?.feedback || '');
    }));
  }
  const history = element('details');
  const rows = element('ol');
  let nextOffset = 0;
  const showMore = button('Load attempts', () => loadHistory(nextOffset));
  const historyStatus = element('p');
  historyStatus.setAttribute('role', 'status');
  history.append(element('summary', 'Saved attempts'), rows, historyStatus, showMore);

  const timed = Boolean(block.durationMinutes);
  const timer = element('p');
  let examStartedAt = saved.examStartedAt;
  let activeExam = timed && Boolean(examStartedAt);
  let timerHandle;
  function syncExam() {
    form.hidden = timed && !activeExam;
    history.hidden = activeExam;
    feedback.hidden = activeExam;
    startExam.hidden = !timed || activeExam;
    timer.hidden = !activeExam;
    clearTimeout(timerHandle);
    if (activeExam) tick();
  }

  function tick() {
    const remaining = Math.max(0, Math.ceil((examStartedAt + block.durationMinutes * 60000 - Date.now()) / 1000));
    timer.textContent = remaining
      ? 'Time remaining: ' + Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0')
      : 'Suggested time has elapsed. You can still finish and submit.';
    if (remaining) timerHandle = setTimeout(() => { if (node.isConnected) tick(); }, 1000);
  }

  const startExam = button('Start exam', () => {
    activeExam = true;
    examStartedAt = Date.now();
    form.reset();
    for (const input of form.querySelectorAll('input[type=radio]')) input.checked = false;
    feedback.replaceChildren();
    status.textContent = '';
    update({ examStartedAt, examDraft: {} });
    syncExam();
    form.querySelector('input')?.focus();
  });

  if (timed) {
    form.addEventListener('change', () => update({ examDraft: Object.fromEntries(new FormData(form)) }));
    for (const input of form.querySelectorAll('input[type=radio]')) {
      input.checked = (pending?.answers || saved.examDraft)?.[input.name] === input.value;
    }
  }

  function showResult(score) {
    status.textContent = score.earned + ' of ' + score.possible + ' points. ' + (score.passed ? 'Mastered.' : 'Review the feedback and try again.');
    feedback.replaceChildren(...feedbackRows(score));
  }

  function feedbackRows(score) {
    return block.questions.map((question, index) => {
      const result = score.questionResults?.[index];
      if (question.type === 'short-answer' && result) {
        const row = element('li');
        row.append(element('strong', result.correct ? 'Correct' : 'Incorrect'),
          element('p', 'Your answer: ' + result.submittedAnswer),
          element('p', 'Correct answer: ' + result.correctAnswer), element('p', result.explanation));
        return row;
      }
      const submitted = question.options.find(option => option.id === (result?.submittedOptionId || score.answers?.[question.id]));
      const correct = question.options.find(option => option.id === (result?.correctOptionId || question.correctOptionId));
      const explanation = score.feedback?.[index] || '';
      const row = element('li');
      if (submitted && correct) {
        row.append(element('strong', submitted.id === correct.id ? 'Correct' : 'Incorrect'),
          element('p', 'Your answer: ' + submitted.text),
          element('p', 'Correct answer: ' + correct.text));
      }
      row.append(element('p', explanation));
      return row;
    });
  }

  async function loadHistory(offset) {
    showMore.disabled = true;
    try {
      const result = await serverHistory(offset);
      if (offset === 0) {
        rows.replaceChildren();
        if (result.attempts.length && !pending && !activeExam) {
          const latest = result.attempts[0];
          showResult(latest);
          for (const input of form.querySelectorAll('input')) {
            if (input.type === 'radio') input.checked = latest.answers[input.name] === input.value;
            else input.value = latest.answers[input.name] ?? '';
          }
        }
      }
      for (const item of result.attempts) {
        const row = element('li');
        const details = element('details');
        const score = item.earned + ' of ' + item.possible + ' points';
        details.append(element('summary', score + ' · ' + new Date(item.at).toLocaleString()));
        const answers = element('ol');
        answers.append(...feedbackRows(item));
        details.append(answers);
        row.append(details);
        rows.append(row);
      }
      historyStatus.textContent = rows.children.length ? '' : 'No saved attempts.';
      nextOffset = result.nextOffset;
      showMore.hidden = nextOffset == null;
      showMore.textContent = 'Load older attempts';
    } catch (error) {
      historyStatus.textContent = error.message;
      showMore.hidden = false;
      showMore.textContent = 'Retry loading attempts';
    } finally {
      showMore.disabled = false;
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (individual || submit.disabled || (timed && !activeExam)) return;
    const answers = Object.fromEntries(new FormData(form));
    submit.disabled = true;
    try {
      if (server) {
        if (!pending || block.questions.some(question => pending.answers[question.id] !== answers[question.id])) {
          pending = { id: attempt({}).id, answers };
          update({ pendingQuiz: pending });
        }
        const score = await serverGrade(answers, pending.id);
        pending = null;
        if (timed) {
          activeExam = false;
          startExam.textContent = 'Retry exam';
          update({ pendingQuiz: null, examStartedAt: null, examDraft: null });
          syncExam();
        } else {
          update({ pendingQuiz: null });
        }
        showResult(score);
        await loadHistory(0);
      } else {
        const score = gradeCheckpoint(block, answers);
        const { feedback: _messages, ...record } = score;
        update({ answers, completedAt: score.passed ? new Date().toISOString() : undefined }, attempt(record));
        showResult({ ...score, answers });
      }
    } catch (error) {
      status.textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  });
  if (timed) {
    node.append(startExam, timer);
    syncExam();
  }
  node.append(form, status, feedback);
  if (server) {
    node.append(history);
    submit.disabled = true;
    loadHistory(0).finally(() => { submit.disabled = false; });
  }
}

function practice(block, { saved, update, serverPractice }, node) {
  let editor, evidence;
  let pending = saved.pendingPractice;
  const coding = block.componentType === 'coding';
  if (block.showPrompt !== false) {
    const prompt = element('p');
    if (block.format === 'lesson-markdown') appendLessonInline(prompt, block.prompt);
    else prompt.textContent = block.prompt;
    node.append(prompt);
  }
  if (coding) {
    const label = element('label', block.language + ' source');
    editor = element('textarea');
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
    if (block.runInSandbox) {
      const output = element('pre');
      output.hidden = true;
      output.setAttribute('aria-label', 'Java console output');
      const runStatus = element('p');
      runStatus.setAttribute('role', 'status');
      const run = button('Run Java', async () => {
        run.disabled = true;
        output.hidden = true;
        runStatus.textContent = 'Running Java…';
        try {
          const result = await globalThis.AccountPages.api('/api/course-java', 'POST', {
            source: editor.value, className: block.filename.slice(0, -5),
          });
          output.textContent = result.output || 'No console output.';
          output.hidden = false;
          runStatus.textContent = result.status;
        } catch (error) {
          runStatus.textContent = error.message;
        } finally {
          run.disabled = false;
        }
      });
      node.append(element('p', 'Add a main method to run your tests here.'), run, runStatus, output);
    }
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
  const capstoneFields = new Map();
  if (block.capstoneEvidence) {
    for (const [key, title] of Object.entries(block.capstoneEvidence)) {
      const label = element('label', title);
      const input = element('textarea');
      input.required = true;
      input.maxLength = 2400;
      input.rows = 2;
      input.value = saved.capstoneFields?.[key] || '';
      capstoneFields.set(key, input);
      input.oninput = () => update({ capstoneFields: Object.fromEntries([...capstoneFields].map(([id, field]) => [id, field.value])) });
      label.append(input);
      form.append(label);
    }
  }
  if (block.evidence && !block.capstoneEvidence) {
    const label = element('label', 'Evidence or response');
    evidence = element('textarea');
    evidence.maxLength = 20000;
    evidence.rows = 4;
    evidence.required = true;
    evidence.value = saved.evidence || '';
    evidence.addEventListener('input', () => {
      evidence.setCustomValidity(evidence.value.trim() ? '' : 'Enter your response or evidence.');
      update({ evidence: evidence.value });
    });
    label.append(evidence);
    form.append(label, element('p', 'Drafts stay in this browser. Submitting saves a copy to your More account.'));
  }
  const submit = element('button', block.evidence ? 'Submit response' : 'Submit self-review');
  const responseFeedback = element('div');
  responseFeedback.hidden = true;
  const previous = element('details');
  previous.hidden = true;
  previous.append(element('summary', 'Last submitted response'));
  function showSubmission(record) {
    previous.hidden = false;
    previous.replaceChildren(element('summary', 'Last submitted response'), code(record.response));
    if (record.source != null) previous.append(element('h3', 'Submitted source'), code(record.source));
    if (!record.feedback) return;
    status.textContent = record.feedback.status;
    const feedback = element('section');
    feedback.setAttribute('aria-label', 'Response feedback');
    const model = record.feedback.modelAnswer;
    const example = Array.isArray(model) ? model.join('\n')
      : typeof model === 'object' ? Object.entries(model).map(([label, value]) =>
        label + ': ' + (Array.isArray(value) ? value.join(', ') : value)).join('\n') : model;
    feedback.append(element('h3', record.feedback.status), element('h3', 'Your response'), code(record.response));
    const coverage = record.feedback.coverage;
    if (coverage && !coverage.passed) {
      feedback.append(element('p', 'Score: 0 of ' + record.feedback.maxPoints));
    }
    if (coverage?.covered != null) {
      feedback.append(element('p', coverage.covered + ' covered lines, ' + coverage.missed
        + ' missed lines, ' + coverage.tests + ' tests run.'));
    }
    if (record.feedback.explanation) feedback.append(element('p', record.feedback.explanation));
    if (model != null) feedback.append(element('h3', 'Model answer'), code(example));
    if (record.feedback.modelSource) {
      feedback.append(element('h3', 'Reference implementation'), code(record.feedback.modelSource));
    }
    const criteria = element('ul');
    criteria.append(...record.feedback.criteria.map(item => element('li', item)));
    if (criteria.children.length) feedback.append(element('h3', 'Review criteria'), criteria);
    const { results } = record.feedback;
    if (results?.length) {
      feedback.append(element('p', results.filter(result => result.correct).length + ' / ' + results.length + ' checks correct'));
      for (const result of results) {
        feedback.append(element('p', result.label + ': ' + (result.correct ? 'Satisfied' : 'Needs review')));
      }
    } else if (record.feedback.status === 'Pending review' && record.feedback.criteria.length && !block.reviewRequired) {
      const rubric = element('fieldset');
      rubric.append(element('legend', 'Score your submission against the rubric'));
      const score = element('p');
      score.setAttribute('role', 'status');
      const prior = (saved.selfReview?.submissionId === record.id ? saved.selfReview : null);
      const checks = record.feedback.criteria.map((criterion, index) => {
        const label = element('label');
        const input = element('input');
        input.type = 'checkbox';
        input.checked = Boolean(prior?.checks[index]);
        label.append(input, criterion);
        rubric.append(label);
        return input;
      });
      const weights = record.feedback.criterionWeights || checks.map(() => 1);
      const possible = weights.reduce((sum, points) => sum + points, 0);
      const required = Math.ceil(possible * (record.feedback.masteryThreshold ?? 1));
      if (prior) showSelfReview(prior.earned);
      function showSelfReview(earned) {
        score.textContent = 'Self-review score: ' + earned + ' / ' + possible
          + (earned >= required ? '. Complete.' : '. Reach ' + required + ' to complete this self-review.');
      }
      rubric.append(button('Save self-review score', () => {
        const selected = checks.map(input => input.checked);
        const earned = weights.reduce((sum, points, index) => sum + (selected[index] ? points : 0), 0);
        const complete = earned >= required;
        const selfReview = { submissionId: record.id, checks: selected, earned, possible };
        update({ selfReview, completedAt: complete ? new Date().toISOString() : undefined },
          attempt({ ...selfReview, passed: complete, method: 'self-review' }));
        showSelfReview(earned);
      }), score);
      feedback.append(element('p', 'Compare your work with the model and mark the criteria it meets. This score is your own review.'), rubric);
    }
    if (record.feedback.courseGradeWeight != null) {
      feedback.append(element('p', 'Course grade contribution: ' + record.feedback.courseGradeContribution
        + ' of ' + record.feedback.courseGradeWeight + ' percentage points'));
    }
    if (record.feedback.reviewedAt) feedback.append(element('p', 'Instructor score: ' + record.feedback.earned + ' / ' + record.feedback.maxPoints),
      element('p', record.feedback.reviewNote));
    if (record.feedback.hint) {
      feedback.append(element('p', 'Score: ' + record.feedback.earned + ' of ' + record.feedback.maxPoints));
      const hint = element('details');
      hint.append(element('summary', 'Show optional hint'), element('p', record.feedback.hint));
      feedback.append(hint);
    }
    responseFeedback.replaceChildren(feedback);
    responseFeedback.hidden = false;
  }
  if (!block.evidence) form.append(criteria);
  form.append(submit);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      if (block.evidence) {
        const response = block.capstoneEvidence ? JSON.stringify(Object.fromEntries([...capstoneFields].map(([key, input]) => [key, input.value.trim()]))) : evidence.value;
        const source = editor?.value ?? null;
        if (!pending || pending.response !== response || pending.source !== source) {
          pending = { submissionId: attempt({}).id, response, source };
          update({ pendingPractice: pending });
        }
        const { submission } = await serverPractice('POST', pending);
        pending = null;
        const grade = submission.feedback?.status;
        update({ pendingPractice: null, submittedAt: submission.at, completedAt: grade === 'Correct' ? submission.at : undefined },
          { id: submission.id, at: submission.at, passed: grade === 'Correct', status: grade });
        showSubmission(submission);
        if (!submission.feedback) status.textContent = 'Response submitted.';
      } else {
        update({ completedAt: new Date().toISOString() }, attempt({ passed: true, method: 'self-review' }));
        status.textContent = 'Self-review complete.';
      }
    } catch (error) {
      status.textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  });
  node.append(form, status);
  if (block.evidence) {
    node.append(responseFeedback, previous);
    submit.disabled = true;
    serverPractice('GET').then(({ submission }) => {
      if (!submission) return;
      showSubmission(submission);
      if (!saved.submittedAt || (!saved.completedAt && submission.feedback?.status === 'Correct')) {
        update({ submittedAt: submission.at, completedAt: submission.feedback?.status === 'Correct' ? submission.at : undefined });
      }
    }).catch(error => {
      status.textContent = error.message;
    }).finally(() => { submit.disabled = false; });
  }
}

function appendLessonInline(node, text) {
  for (const part of text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*|\[[^\]\n]+\]\(https:\/\/[^)\s]+\))/)) {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      node.append(element('code', part.slice(1, -1)));
    } else if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      node.append(element('strong', part.slice(2, -2)));
    } else {
      const link = /^\[([^\]]+)\]\((https:\/\/[^)]+)\)$/.exec(part);
      if (link) {
        const anchor = element('a', link[1]);
        anchor.href = link[2];
        node.append(anchor);
      } else node.append(part);
    }
  }
}

function javaLessonCode(block) {
  const pre = element('pre');
  const source = element('code');
  for (const part of block.text.split(/("(?:\\.|[^"\\])*"|\b(?:public|static|class|void|return|new)\b)/)) {
    if (part.startsWith('"')) source.append(element('span', part));
    else if (/^(public|static|class|void|return|new)$/.test(part)) source.append(element('b', part));
    else source.append(part);
  }
  pre.className = 'guided-java-code';
  pre.tabIndex = 0;
  pre.append(source);
  return pre;
}

export function renderBlock(block, context) {
  const extension = context?.blockRenderers?.get(block.type);
  if (extension) return extension(block, context);
  if (['week02-lab', 'week03-lab', 'week04-lab', 'week05-lab', 'week06-lab', 'week07-lab', 'week08-lab', 'week09-lab', 'week10-lab', 'week11-lab', 'week12-lab', 'week13-lab', 'week14-lab', 'week15-lab', 'week16-lab'].includes(block.componentType)) return renderCourseExperiment(block, context);
  if (block.componentType === 'week01-lab') return renderWeek01Lab(block, context);
  if (block.type === 'figure') return figure(block);
  if (block.type === 'table') return table(block.caption, block.headers, block.rows);
  if (block.type === 'resource') {
    const anchor = element('a', block.text);
    anchor.href = block.href;
    anchor.download = '';
    const paragraph = element('p');
    paragraph.append(anchor);
    return paragraph;
  }
  if (block.type === 'code') {
    if (block.language !== 'Java') return code(block.text);
    const snippet = element('div');
    const status = element('span');
    status.setAttribute('role', 'status');
    snippet.append(block.highlight ? javaLessonCode(block) : code(block.text), button('Copy Java code', async () => {
      try {
        await navigator.clipboard.writeText(block.text);
        status.textContent = ' Copied.';
      } catch {
        status.textContent = ' Clipboard unavailable. Select and copy the code.';
      }
    }), status);
    if (block.id === 'java21-w01-p-62') snippet.append(renderInlineJava(block.text, context.learner, element, button));
    if (block.runnableJava) snippet.append(renderInlineJava(block.text, context.learner, element, button, { id: block.id, exercise: null }));
    return snippet;
  }
  if (block.type === 'heading') {
    const heading = element(block.level === 3 ? 'h3' : 'h2');
    if (block.format === 'lesson-markdown') appendLessonInline(heading, block.text);
    else heading.textContent = block.text;
    return heading;
  }
  if (block.type === 'prose' || block.type === 'callout') {
    if (block.format === 'lesson-markdown') {
      const lines = block.text.split('\n');
      if (lines.every(line => line.startsWith('- ') || /^\d+\. /.test(line))) {
        const list = element(lines[0].startsWith('- ') ? 'ul' : 'ol');
        for (const line of lines) {
          const item = element('li');
          appendLessonInline(item, line.replace(/^(?:-|\d+\.) /, ''));
          list.append(item);
        }
        return list;
      }
      if (lines.length > 2 && lines.every(line => line.startsWith('|'))) {
        const cells = line => line.split(/(?<!\\)\|/).slice(1, -1).map(cell => cell.trim().replace(/\\\|/g, '|'));
        return table(null, cells(lines[0]), lines.slice(2).map(cells), true);
      }
      const paragraph = element('p');
      paragraph.className = 'learning-prose';
      appendLessonInline(paragraph, block.text);
      return paragraph;
    }
    const node = element(block.type === 'callout' ? 'aside' : 'p', block.text);
    node.className = 'learning-' + block.type;
    return node;
  }
  const node = element('section');
  node.className = 'practice-panel learning-activity';
  node.append(element('h2', block.title));
  if (block.type === 'interaction') interaction(block, context, node);
  else if (block.type === 'practice' && ['coding', 'rubric'].includes(block.componentType)) practice(block, context, node);
  else if (block.componentType === 'timed-exam') renderTimedExam(node, context);
  else assessment(block, context, node);
  return node;
}
