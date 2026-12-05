import { element } from './blocks.js';

const labels = { important: 'Important', stuck: 'I’m stuck' };

export function createLessonHighlights(storage, learner) {
  const key = 'more.learning.highlights:' + JSON.stringify(learner);
  const status = element('p');
  status.setAttribute('role', 'status');
  function read() {
    try {
      const value = JSON.parse(storage.getItem(key));
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }
  function save(items, message, output = status) {
    try {
      storage.setItem(key, JSON.stringify(items));
      output.textContent = message;
      return true;
    } catch {
      output.textContent = 'Could not save changes in this browser.';
      return false;
    }
  }
  function button(text, action) {
    const control = element('button', text);
    control.type = 'button';
    control.addEventListener('click', action);
    return control;
  }

  function review(container, route) {
    const output = element('p');
    output.setAttribute('role', 'status');
    const list = element('ul');
    const draw = () => {
      const items = read().filter(item => route ? item.route === route : item.kind === 'stuck');
      list.replaceChildren();
      if (!items.length) list.append(element('li', route ? 'No saved highlights on this screen.' : 'No passages saved for review.'));
      for (const item of items) {
        const row = element('li');
        const passage = element('a', item.quote);
        passage.href = '/courses' + item.route + '?highlight=' + encodeURIComponent(item.id);
        row.append(element('strong', item.done ? 'Understood' : labels[item.kind]), element('p', item.title), passage);
        if (item.kind === 'stuck') {
          const label = element('label', 'Your question');
          const note = element('textarea');
          note.value = item.note ?? '';
          note.rows = 2;
          note.maxLength = 1000;
          label.append(note);
          row.append(label, button('Save question', () => save(read().map(entry =>
            entry.id === item.id ? { ...entry, note: note.value } : entry), 'Question saved.', output)));
          row.append(button(item.done ? 'Review again' : 'Mark understood', event => {
            if (save(read().map(entry => entry.id === item.id ? { ...entry, done: !entry.done } : entry), 'Review updated.', output)) {
              event.currentTarget.textContent = item.done ? 'Mark understood' : 'Review again';
              item.done = !item.done;
              row.firstChild.textContent = item.done ? 'Understood' : labels[item.kind];
            }
          }));
        }
        row.append(button(route ? 'Change to ' + labels[item.kind === 'important' ? 'stuck' : 'important'] : 'Remove highlight', event => {
          const next = route ? read().map(entry => entry.id === item.id
            ? { ...entry, kind: item.kind === 'important' ? 'stuck' : 'important', done: false } : entry)
            : read().filter(entry => entry.id !== item.id);
          if (save(next, route ? 'Highlight updated.' : 'Highlight removed.', output)) {
            draw();
            container.dispatchEvent(new Event('highlightschange'));
            container.focus();
          }
        }));
        if (route) row.append(button('Remove highlight', () => {
          if (save(read().filter(entry => entry.id !== item.id), 'Highlight removed.', output)) {
            draw();
            container.dispatchEvent(new Event('highlightschange'));
            container.focus();
          }
        }));
        list.append(row);
      }
    };
    container.tabIndex = -1;
    container.replaceChildren(output, list);
    draw();
    return draw;
  }

  function mount(content, route, title, target) {
    const blocks = [...content.querySelectorAll('p, li, pre, td, th, h1, h2, h3, h4, figcaption')]
      .filter(node => !node.closest('form, button, [role="status"], [data-activity]')
        && !node.querySelector('p, li, pre, input, select, textarea, button'));
    const tools = element('section');
    tools.className = 'lesson-highlight-tools';
    tools.setAttribute('aria-label', 'Lesson highlights');
    const choices = element('div');
    choices.className = 'lesson-highlight-actions';
    status.textContent = '';
    const instruction = element('p', 'Select text to highlight it.');
    choices.hidden = true;
    const details = element('details');
    details.append(element('summary', 'Saved highlights'));
    const saved = element('div');
    details.append(saved);
    tools.append(instruction, choices, status, details);

    function findRange(item) {
      const block = blocks[item.block];
      if (!block || block.textContent.slice(item.start, item.end) !== item.quote) return null;
      const range = document.createRange();
      const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
      let offset = 0;
      let started = false;
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const end = offset + node.length;
        if (!started && item.start < end) {
          range.setStart(node, item.start - offset);
          started = true;
        }
        if (started && item.end <= end) {
          range.setEnd(node, item.end - offset);
          return range;
        }
        offset = end;
      }
      return null;
    }
    function paint() {
      if (!globalThis.CSS?.highlights || typeof Highlight !== 'function') return;
      const items = read().filter(item => item.route === route);
      for (const kind of Object.keys(labels)) {
        const ranges = items.filter(item => item.kind === kind).map(findRange).filter(Boolean);
        CSS.highlights.set('lesson-' + kind, new Highlight(...ranges));
      }
    }

    function renderNotes(openId) {
      content.querySelectorAll('.highlight-note').forEach(note => note.remove());
      let opened;
      for (const item of read().filter(entry => entry.route === route)) {
        if (!findRange(item)) continue;
        const block = blocks[item.block];
        const note = element('details');
        note.className = 'highlight-note highlight-note-' + item.kind;
        const summary = element('summary', item.note?.trim() || 'Add note');
        summary.setAttribute('aria-label', (item.note?.trim() ? 'Edit note: ' : 'Add note for: ') + (item.note?.trim() || item.quote));
        const label = element('label', 'Note for this highlight');
        const input = element('textarea');
        input.rows = 2;
        input.maxLength = 1000;
        input.value = item.note ?? '';
        label.append(input);
        const output = element('span');
        output.setAttribute('role', 'status');
        note.append(summary, label, button('Save note', () => {
          if (save(read().map(entry => entry.id === item.id ? { ...entry, note: input.value } : entry), 'Note saved.', output)) {
            summary.textContent = input.value.trim() || 'Add note';
            summary.setAttribute('aria-label', input.value.trim() ? 'Edit note: ' + input.value.trim() : 'Add note for: ' + item.quote);
            refresh();
            note.open = false;
            summary.focus();
          }
        }), output);
        (block.closest('table, ol, ul') || block).after(note);
        if (item.id === openId) {
          note.open = true;
          opened = input;
        }
      }
      opened?.focus();
    }

    let selected;
    function capture() {
      const selection = document.getSelection();
      if (!selection?.rangeCount || selection.isCollapsed) return;
      const range = selection.getRangeAt(0);
      if (!content.contains(range.commonAncestorContainer) ||
          range.commonAncestorContainer.parentElement?.closest('.highlight-note')) return;
      const block = blocks.findIndex(node => node.contains(range.startContainer) && node.contains(range.endContainer));
      selected = null;
      choices.hidden = true;
      if (block === -1) return;
      const quote = range.toString();
      if (!quote.trim() || quote.length > 2000) return;
      const prefix = range.cloneRange();
      prefix.selectNodeContents(blocks[block]);
      prefix.setEnd(range.startContainer, range.startOffset);
      const start = prefix.toString().length;
      selected = { quote, block, start, end: start + quote.length };
      choices.hidden = false;
    }
    const refresh = review(saved, route);
    for (const [kind, label] of Object.entries(labels)) {
      const action = button(label, () => {
        if (!selected) return;
        const items = read();
        const existing = items.find(item => item.route === route && item.block === selected.block &&
          item.start === selected.start && item.end === selected.end && item.quote === selected.quote);
        const record = { ...existing, ...selected, route, title, kind, done: false,
          id: existing?.id ?? crypto.randomUUID() };
        if (save([...items.filter(item => item.id !== record.id), record], 'Highlight saved.')) {
          document.getSelection()?.removeAllRanges();
          selected = null;
          choices.hidden = true;
          details.querySelector('summary').focus();
          refresh();
          paint();
          renderNotes(existing ? undefined : record.id);
        }
      });
      action.className = 'highlight-' + kind;
      choices.append(action);
    }
    saved.addEventListener('highlightschange', () => { paint(); renderNotes(); });
    content.prepend(tools);
    document.addEventListener('selectionchange', capture);
    paint();
    renderNotes();
    if (target) requestAnimationFrame(() => {
      const item = read().find(entry => entry.route === route && entry.id === target);
      const range = item && findRange(item);
      if (range) {
        window.scrollBy(0, range.getBoundingClientRect().top - window.innerHeight / 3);
      } else if (item) {
        details.open = true;
        details.scrollIntoView();
      }
    });
    return () => {
      document.removeEventListener('selectionchange', capture);
      for (const kind of Object.keys(labels)) globalThis.CSS?.highlights?.delete('lesson-' + kind);
    };
  }
  return { mount, review };
}
