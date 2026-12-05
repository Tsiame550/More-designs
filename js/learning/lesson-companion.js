import { element } from './blocks.js';

export function renderLessonCompanion(content, { summary, terms }) {
  const panel = element('aside');
  panel.className = 'lesson-companion';
  panel.setAttribute('aria-label', 'Lesson companion');
  panel.append(element('h2', 'This screen in simple words'), element('p', summary));

  const label = element('label', 'Look up a term');
  const select = element('select');
  const placeholder = element('option', 'Choose a term');
  placeholder.value = '';
  select.append(placeholder);
  for (const [name] of terms) select.append(element('option', name));
  label.append(select);
  const result = element('div');
  result.className = 'lesson-term-result';
  result.setAttribute('aria-live', 'polite');
  panel.append(label, result);

  function show(term, reveal = false) {
    select.value = term?.[0] ?? '';
    result.replaceChildren();
    if (!term) return;
    const [name, meaning, context] = term;
    result.append(element('h3', name), element('p', meaning), element('h4', 'Why it matters here'), element('p', context));
    if (reveal && !matchMedia('(min-width: 1100px)').matches) panel.scrollIntoView({ block: 'nearest' });
  }

  const normalize = text => text.trim().toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  select.addEventListener('change', () => show(terms.find(([name]) => name === select.value)));

  function lookUpSelection() {
    const selection = document.getSelection();
    if (!selection?.anchorNode || !content.contains(selection.anchorNode) || !content.contains(selection.focusNode)) return;
    const word = normalize(selection.toString());
    const term = terms.find(([name]) => {
      const key = normalize(name);
      return word === key || word === key + 's';
    });
    if (term) show(term, true);
  }
  content.addEventListener('dblclick', lookUpSelection);
  // A touch word selection also works on browsers that reserve double-tap for zoom.
  content.addEventListener('touchend', () => setTimeout(lookUpSelection, 0), { passive: true });
  return panel;
}
