import { mountEditor } from '/shared/editor-view.bundle.js';
import { button, choice, code, field, node, status } from './framework.mjs';
import { previewFrame, previewMarkup, renderPreview, runJavaScript } from './preview.mjs';

const names = { html: 'HTML', css: 'CSS', javascript: 'JavaScript' };
const widths = { Desktop: 1024, Tablet: 768, Mobile: 375 };

export function studio({ id, languages, starter, instructions, expected, hint, validate }) {
  const root = node('div');
  root.append(node('p', instructions), node('p', expected));
  if (hint) {
    const disclosure = node('details');
    disclosure.append(node('summary', 'Hint'), node('p', hint));
    root.append(disclosure);
  }
  const actions = node('div', undefined, 'actions');
  const layout = node('div', undefined, 'columns');
  const editors = node('div');
  const results = node('div');
  const viewport = node('div', undefined, 'viewport');
  const output = code();
  output.setAttribute('aria-label', 'Console output');
  const frame = previewFrame('Studio HTML and CSS preview');
  const notice = status();
  const size = choice(Object.keys(widths));
  const auto = node('input');
  auto.type = 'checkbox';
  const source = { ...starter };
  const views = new Map();
  const draft = 'more.web-development.prep.' + id;
  let stop = () => {};
  let update;
  try {
    const saved = JSON.parse(localStorage.getItem(draft));
    for (const key of languages) if (typeof saved?.[key] === 'string') source[key] = saved[key];
  } catch {
    // A browser can disable local storage.
  }

  function preview() {
    renderPreview(frame, previewMarkup(source.html ?? ''), source.css);
  }
  function change(key, value) {
    source[key] = value;
    try {
      localStorage.setItem(draft, JSON.stringify(source));
      notice.textContent = 'Draft saved in this browser.';
    } catch {
      notice.textContent = 'Draft kept for this session.';
    }
    clearTimeout(update);
    if (auto.checked) update = setTimeout(preview, 200);
  }
  function run() {
    stop();
    preview();
    output.textContent = '';
    if (languages.includes('javascript') && source.javascript?.trim()) {
      stop = runJavaScript(source.javascript, line => { output.textContent += line + '\n'; });
    }
  }
  for (const key of languages) {
    const title = names[key];
    const editor = node('div', undefined, 'editor');
    const text = node('textarea');
    text.setAttribute('aria-label', title);
    text.value = source[key] ?? '';
    editor.append(node('h3', title), text);
    editors.append(editor);
    views.set(key, mountEditor(text, key, title, () => change(key, text.value)));
  }
  size.addEventListener('change', () => { frame.style.width = widths[size.value] + 'px'; });
  size.dispatchEvent(new Event('change'));
  auto.addEventListener('change', () => { if (auto.checked) preview(); });
  actions.append(button('Run', run));
  if (languages.includes('javascript')) {
    actions.append(button('Stop JavaScript', () => {
      stop();
      output.textContent += 'Run stopped.\n';
    }));
  }
  actions.append(button('Reset starter code', () => {
    for (const [key, view] of views) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: starter[key] ?? '' } });
    }
    run();
  }), field('Preview width', size), field('Auto-update HTML/CSS', auto));
  if (validate) actions.append(button('Submit practice', () => {
    notice.textContent = validate(previewMarkup(source.html ?? '').content, source);
  }));
  viewport.append(frame);
  results.append(viewport);
  if (languages.includes('javascript')) results.append(node('h3', 'Console'), output);
  layout.append(editors, results);
  root.append(actions, notice, layout);
  preview();
  return root;
}
