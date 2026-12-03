export function renderInlineJava(starter, learner, element, button, { id = "week01-main", exercise = "week01-main" } = {}) {
  const panel = element('details');
  panel.className = 'inline-java';
  const summary = element('summary', 'Open in editor');
  const label = element('label', 'Main.java');
  const source = element('textarea');
  source.id = id + '-source';
  source.rows = 8;
  source.spellcheck = false;
  label.htmlFor = source.id;
  const status = element('p');
  status.setAttribute('role', 'status');
  const output = element('pre');
  output.hidden = true;
  output.dataset.javaOutput = '';
  output.setAttribute('aria-label', 'Java console output');
  const diagnostics = element('div');
  const account = globalThis.AccountPages;
  const key = 'more.courses.editor.' + learner + '.java/' + id;
  let editor;
  let busy = false;
  let enabled = false;

  source.value = starter;
  try {
    if (learner) source.value = localStorage.getItem(key) ?? starter;
  } catch {
    // Keep the editor usable in private browsing.
  }

  function save() {
    try {
      if (learner) localStorage.setItem(key, source.value);
    } catch {
      // The current draft stays editable if storage is unavailable.
    }
  }

  function jump(number) {
    if (editor) {
      const doc = editor.state.doc;
      editor.dispatch({ selection: { anchor: doc.line(Math.min(number, doc.lines)).from }, scrollIntoView: true });
      editor.focus();
      return;
    }
    const offset = source.value.split('\n').slice(0, number - 1).reduce((sum, line) => sum + line.length + 1, 0);
    source.focus();
    source.setSelectionRange(offset, offset);
  }

  async function execute(checkAnswer) {
    if (!enabled || busy) return;
    busy = true;
    run.disabled = check.disabled = true;
    status.textContent = checkAnswer ? 'Checking your program…' : 'Running Java…';
    output.hidden = true;
    diagnostics.replaceChildren();
    const submitted = source.value;
    try {
      const result = await account.api('/api/course-java', 'POST', {
        source: submitted,
        ...(checkAnswer ? { exercise } : {}),
      });
      if (source.value !== submitted) {
        status.textContent = 'Code changed during the run. Run again to check your latest edits.';
        return;
      }
      output.textContent = result.output || 'No console output.';
      output.hidden = false;
      status.textContent = result.check
        ? (result.check.passed ? 'Passed. ' : 'Try again. Expected output: ' + result.check.expected + ' ') + result.check.hint
        : result.status;
      const lines = new Set(Array.from(result.output.matchAll(/Main\.java:([1-9]\d*)/g), match => Number(match[1])));
      for (const line of lines) diagnostics.append(button('Go to line ' + line, () => jump(line)));
    } catch (error) {
      status.textContent = error.message;
    } finally {
      busy = false;
      run.disabled = check.disabled = !enabled;
    }
  }

  const run = button('Run Java', () => execute(false));
  const check = button('Check my work', () => execute(true));
  run.disabled = check.disabled = true;
  const actions = element('div');
  actions.className = 'course-editor-actions';
  actions.append(run);
  if (exercise) actions.append(check);
  panel.append(summary, element('p', exercise ? 'Print Hello, Java! on one line. Use Check my work to compare your output.' : 'Edit the example and run it with Java 21.'),
    label, source, actions, status, output, diagnostics);
  source.addEventListener('input', save);
  panel.addEventListener('toggle', () => {
    if (!panel.open) return;
    import('./editor-view.bundle.js').then(({ mountEditor }) => {
      if (panel.isConnected && panel.open && !editor) editor = mountEditor(source, 'java', 'Main.java', save);
    }).catch(() => {});
    if (!account.token()) {
      status.textContent = 'Sign in to run your program.';
      return;
    }
    if (enabled || busy) return;
    status.textContent = 'Checking runner availability…';
    account.api('/api/course-java').then(result => {
      enabled = result.enabled === true;
      run.disabled = check.disabled = !enabled || busy;
      status.textContent = enabled ? '' : 'Java runner unavailable. You can still edit and run the example locally with Java 21.';
    }).catch(error => { status.textContent = error.message; });
  });
  return panel;
}
