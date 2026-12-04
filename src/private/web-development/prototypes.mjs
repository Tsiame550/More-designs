import { bindControls, button, choice, code, field, node, status } from './framework.mjs';
import { previewFrame, previewMarkup, renderPreview } from './preview.mjs';

const stages = [
  ['Enter an address', 'The browser reads the hostname in the address.', 96],
  ['Resolve the domain', 'DNS looks up the hostname and returns an IP address.', 300],
  ['Establish a connection', 'For HTTPS, the browser establishes a secure connection to the server.', 502],
  ['Send the HTTP request', 'The browser asks the server for a resource.', 502],
  ['Receive the response', 'The server sends an HTTP status and the resource when available.', 96],
  ['Render the website', 'The browser parses the document, lays it out and paints the page.', 96],
];

function svg(tag, attributes, text) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  if (text) element.textContent = text;
  return element;
}

export function websiteRequest({ progress } = {}) {
  const root = node('div');
  const address = node('input');
  const scenarios = { HTTPS: 'https://example.org', HTTP: 'http://example.org' };
  const scenario = choice(Object.keys(scenarios));
  address.value = scenarios.HTTPS;
  const diagram = svg('svg', { viewBox: '0 0 600 135', class: 'diagram', role: 'img', 'aria-label': 'Browser, DNS resolver and web server' });
  diagram.append(svg('line', { x1: 96, x2: 502, y1: 91, y2: 91 }));
  const components = [['Browser', 96], ['DNS resolver', 300], ['Web server', 502]].map(([name, x]) => {
    const tile = svg('rect', { x: x - 75, y: 20, width: 150, height: 49, rx: 6 });
    diagram.append(tile, svg('text', { x, y: 51, 'text-anchor': 'middle', 'font-size': 20 }, name));
    return [tile, x];
  });
  const packet = svg('circle', { cx: 96, cy: 91, r: 8 });
  diagram.append(packet);
  const message = status();
  const prediction = choice(['Browser', 'DNS resolver', 'Web server']);
  const feedback = status();
  const savedStage = progress?.read();
  let index = Number.isInteger(savedStage) && savedStage >= 0 && savedStage < stages.length ? savedStage : 0;
  const previous = button('Previous', () => { index--; render(); });
  const next = button('Next', () => {
    try {
      const url = new URL(address.value);
      if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) throw new Error();
    } catch {
      message.textContent = 'Enter a complete HTTP or HTTPS address.';
      return;
    }
    index++;
    render();
  });
  const actions = node('div', undefined, 'actions');
  actions.append(previous, next, button('Reset', () => {
    scenario.selectedIndex = 0;
    address.value = scenarios.HTTPS;
    index = 0;
    prediction.selectedIndex = 0;
    feedback.textContent = '';
    render();
  }));
  scenario.addEventListener('change', () => {
    address.value = scenarios[scenario.value];
    index = 0;
    render();
  });
  root.append(field('Connection scenario', scenario), field('Website address', address), diagram, message, actions,
    field('Which component looks up the IP address?', prediction),
    button('Check prediction', () => {
      feedback.textContent = prediction.value === 'DNS resolver' ? 'Correct. DNS resolves the hostname.' : 'Try again. Look for the component that resolves names.';
    }), feedback);
  function render() {
    const [title, description, x] = stages[index];
    const explanation = index === 2 && address.value.startsWith('http:') ?
      'The browser opens a connection without HTTPS encryption.' : description;
    for (const [tile, position] of components) tile.classList.toggle('active', position === x);
    packet.setAttribute('cx', x);
    message.textContent = (index + 1) + ' of 6 · ' + title + '. ' + explanation;
    previous.disabled = index === 0;
    next.disabled = index === stages.length - 1;
    progress?.save(index);
  }
  render();
  return root;
}

const pixel = 'data:image/gif;base64,R0lGODlhAQABAIAAAFKnmP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const elements = { h1: 'Heading', p: 'Paragraph', img: 'Image', button: 'Button' };

export function htmlConstruction() {
  const root = node('div');
  const type = choice(Object.keys(elements));
  for (const option of type.options) option.textContent = elements[option.value];
  const selection = node('select');
  const text = node('input');
  const preview = previewFrame('Constructed HTML preview');
  const generated = code();
  const explanation = status();
  const columns = node('div', undefined, 'columns');
  const defaults = () => [{ tag: 'h1', value: 'A sample page' }, { tag: 'p', value: 'Select any element to edit it.' }];
  let items = defaults();
  const add = button('Add element', () => {
    items.push({ tag: type.value, value: elements[type.value] });
    select(items.length - 1);
  });
  const remove = button('Remove selected', () => {
    const index = selection.selectedIndex;
    items.splice(index, 1);
    select(Math.min(index, items.length - 1));
  });
  const reset = button('Reset', () => { items = defaults(); type.selectedIndex = 0; select(0); });
  const controls = node('div', undefined, 'controls');
  controls.append(field('Element to add', type), add, field('Selected element', selection), remove, reset);
  text.maxLength = 200;
  selection.addEventListener('change', sync);
  text.addEventListener('input', () => {
    items[selection.selectedIndex].value = text.value;
    draw();
  });
  root.append(controls, field('Element text or image description', text), explanation, columns);
  columns.append(generated, preview);
  function select(index) {
    selection.replaceChildren(...items.map(({ tag }, i) => new Option((i + 1) + '. ' + elements[tag])));
    selection.selectedIndex = index;
    sync();
  }
  function sync() {
    const current = items[selection.selectedIndex];
    text.disabled = remove.disabled = !current;
    text.value = current?.value ?? '';
    explanation.textContent = current ? {
      h1: 'A heading names the main topic of the page.',
      p: 'A paragraph groups sentences.',
      img: 'An image uses alternative text to describe its content.',
      button: 'A button identifies a control that can be activated.',
    }[current.tag] : 'Add an element to start.';
    draw();
  }
  function draw() {
    const template = node('template');
    for (const item of items) {
      const element = node(item.tag, item.tag === 'img' ? undefined : item.value);
      if (item.tag === 'button') element.type = 'button';
      if (item.tag === 'img') {
        element.src = pixel;
        element.alt = item.value;
        element.width = 96;
        element.height = 48;
      }
      template.content.append(element);
    }
    generated.textContent = [...template.content.children].map(element => element.outerHTML).join('\n');
    renderPreview(preview, previewMarkup(generated.textContent), 'body { font-family: system-ui; margin: 1rem; }');
  }
  select(0);
  return root;
}

const px = (label, initial, max) => ({ label, initial, max });

export function boxModel() {
  const root = node('div');
  const stage = node('div', undefined, 'box-stage');
  const box = node('div', undefined, 'box-subject');
  box.setAttribute('aria-label', 'Rendered box');
  stage.append(box);
  const measurements = status();
  const generated = code();
  root.append(node('p', 'Green shows padding, blue shows content, and the surrounding space shows margin.'), stage, measurements, generated);
  bindControls(root, {
    width: px('Width', 140, 360), height: px('Height', 65, 200),
    padding: px('Padding', 16, 50), border: px('Border', 4, 20), margin: px('Margin', 12, 45),
    sizing: { label: 'Box sizing', values: ['content-box', 'border-box'], initial: 'content-box' },
  }, ({ width, height, padding, border, margin, sizing }) => {
    const declarations = {
      width: width + 'px', height: height + 'px', padding: padding + 'px',
      border: border + 'px solid #246282', margin: margin + 'px', 'box-sizing': sizing,
    };
    for (const [property, value] of Object.entries(declarations)) box.style.setProperty(property, value);
    requestAnimationFrame(() => {
      const rect = box.getBoundingClientRect();
      const edges = 2 * (padding + border);
      const expected = sizing === 'content-box' ? [width + edges, height + edges] : [Math.max(width, edges), Math.max(height, edges)];
      measurements.textContent = 'Measured border box ' + rect.width + ' × ' + rect.height + ' px. ' +
        'Calculated ' + expected.join(' × ') + ' px. With margins ' + (rect.width + 2 * margin) + ' × ' + (rect.height + 2 * margin) + ' px.';
    });
    generated.textContent = '.box {\n' + Object.entries(declarations).map(([key, value]) => '  ' + key + ': ' + value + ';').join('\n') + '\n}';
  });
  return root;
}

export function flexbox() {
  const root = node('div');
  const stage = node('div', undefined, 'flex-stage');
  for (const item of ['One', 'Two', 'Three', 'Four']) stage.append(node('span', item));
  const generated = code();
  const explanation = status();
  root.append(stage, explanation, generated);
  bindControls(root, {
    direction: { label: 'Flex direction', values: ['row', 'row-reverse', 'column', 'column-reverse'], initial: 'row' },
    justify: { label: 'Justify content', values: ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'], initial: 'flex-start' },
    align: { label: 'Align items', values: ['stretch', 'flex-start', 'center', 'flex-end', 'baseline'], initial: 'center' },
    gap: px('Gap', 12, 55),
    wrap: { label: 'Flex wrap', values: ['nowrap', 'wrap', 'wrap-reverse'], initial: 'wrap' },
  }, ({ direction, justify, align, gap, wrap }) => {
    const rules = { display: 'flex', 'flex-direction': direction, 'justify-content': justify, 'align-items': align, gap: gap + 'px', 'flex-wrap': wrap };
    for (const [property, value] of Object.entries(rules)) stage.style.setProperty(property, value);
    const axis = direction.startsWith('column') ? 'vertically' : 'horizontally';
    explanation.textContent = 'Items run ' + axis + (direction.endsWith('reverse') ? ' in reverse order. ' : '. ') +
      justify + ' distributes leftover space along that direction. ' + align + ' aligns items across it. ' +
      gap + ' px separates items. ' + (wrap === 'nowrap' ? 'Items stay on one line.' : 'Items can continue on another line.');
    generated.textContent = '.layout {\n' + Object.entries(rules).map(([key, value]) => '  ' + key + ': ' + value + ';').join('\n') + '\n}';
  });
  return root;
}
