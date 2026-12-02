const asset = '/img/courses/java21/week04/factorial-stack.svg';
let artwork;

function loadArtwork() {
  artwork ||= fetch(asset).then(async response => {
    if (!response.ok) throw new Error('Factorial diagram unavailable');
    const document = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
    if (document.documentElement.localName !== 'svg') throw new Error('Invalid factorial diagram');
    return document.documentElement;
  }).catch(() => {
    artwork = null;
    return null;
  });
  return artwork;
}

export function mountFactorialVisual(element) {
  const root = element('div');
  root.className = 'factorial-visual';
  const source = element('pre');
  source.setAttribute('aria-label', 'Code for the factorial trace');
  const lines = [
    'static long factorial(int n) {',
    '    if (n == 0) {',
    '        return 1;',
    '    }',
    '    return n * factorial(n - 1);',
    '}',
  ].map(text => element('span', text));
  source.append(...lines);
  root.append(source);
  let view, frames, slots, lastDraw;

  function render(snapshot) {
    lastDraw = snapshot;
    lines.forEach((line, index) => {
      if (index === snapshot.line) line.setAttribute('aria-current', 'step');
      else line.removeAttribute('aria-current');
    });
    if (!view) return;

    const rows = Math.max(4, snapshot.n + 1);
    const extension = (rows - 4) * 72;
    view.setAttribute('viewBox', '0 0 480 ' + (360 + extension));
    view.querySelector('#background').setAttribute('height', 360 + extension);
    for (const id of ['stack-floor', 'stack-caption']) {
      view.querySelector('#' + id).setAttribute('transform', 'translate(0 ' + extension + ')');
    }
    slots.forEach((slot, index) => {
      slot.setAttribute('display', index < rows ? 'inline' : 'none');
      slot.setAttribute('y', 44 + 72 * index);
    });
    frames.forEach(({ group, marker }, n) => {
      const visible = snapshot.frames.includes(n);
      group.classList.toggle('is-present', visible);
      // The artwork already positions each frame according to its number.
      group.setAttribute('transform', 'translate(0 ' + (72 * (rows - 1 - snapshot.n + n - Math.min(n, 3))) + ')');
      marker.setAttribute('display', visible && snapshot.frames.at(-1) === n ? 'inline' : 'none');
    });
    const returning = view.querySelector('#return-value');
    returning.textContent = snapshot.returnValue || '—';
    returning.setAttribute('font-size', returning.textContent.length > 10 ? '17' : '24');
    view.querySelector('#final-result').textContent = snapshot.finalResult || '—';
    view.querySelector('#return-arrows').setAttribute('display', snapshot.returnValue ? 'inline' : 'none');
  }

  loadArtwork().then(template => {
    if (!template || !root.isConnected) return;
    view = document.importNode(template, true);
    view.removeAttribute('width');
    view.removeAttribute('height');
    view.setAttribute('aria-hidden', 'true');
    view.removeAttribute('aria-labelledby');
    view.classList.add('factorial-stack');
    const slotGroup = view.querySelector('#stack-slots');
    slots = [...slotGroup.children];
    while (slots.length < 7) {
      const slot = slots[0].cloneNode();
      slotGroup.append(slot);
      slots.push(slot);
    }
    frames = Array.from({ length: 7 }, (_, n) => {
      const templateIndex = Math.min(n, 3);
      const original = view.querySelector('#frame-' + templateIndex);
      const group = n <= 3 ? original : original.cloneNode(true);
      const marker = group.querySelector('.active-marker');
      if (n > 3) {
        group.id = 'frame-' + n;
        marker.id = 'active-' + n;
        group.querySelector('.frame-title').textContent = 'factorial(' + n + ')';
        group.querySelector('.frame-status').textContent = 'Waiting for ' + n + ' × factorial(' + (n - 1) + ')';
        view.append(group);
      }
      group.classList.add('factorial-frame');
      return { group, marker };
    });
    if (lastDraw) render(lastDraw);
    root.append(view);
  });
  return { root, render };
}
