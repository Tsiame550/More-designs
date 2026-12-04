export function node(tag, content, className) {
  const element = document.createElement(tag);
  if (content !== undefined) element.textContent = content;
  if (className) element.className = className;
  return element;
}

export function button(label, action) {
  const control = node('button', label);
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}

export function field(label, input) {
  const wrapper = node('label', label);
  wrapper.append(input);
  return wrapper;
}

export function choice(values) {
  const select = node('select');
  for (const value of values) select.append(new Option(value, value));
  return select;
}

export function status() {
  const message = node('p');
  message.setAttribute('role', 'status');
  return message;
}

export function code() {
  const output = node('pre');
  output.tabIndex = 0;
  return output;
}

export function experimentRenderer(registry) {
  return block => {
    const definition = registry.get(block.experiment);
    if (!definition) throw new Error('Unregistered experiment: ' + block.experiment);
    const section = node('section', undefined, 'experiment');
    section.id = block.id;
    section.append(node('h2', block.title), node('p', definition.mode, 'execution-mode'));
    section.append(definition.mount(block.options ?? {}));
    return section;
  };
}

export function bindControls(container, definitions, update) {
  const controls = node('div', undefined, 'controls');
  const inputs = new Map();
  const defaults = {};
  for (const [name, { label, values, initial, max }] of Object.entries(definitions)) {
    const input = values ? choice(values) : node('input');
    if (!values) Object.assign(input, { type: 'range', min: 0, max });
    input.value = initial;
    inputs.set(name, input);
    defaults[name] = initial;
    controls.append(field(label, input));
  }
  function render() {
    update(Object.fromEntries([...inputs].map(([key, input]) => [key, input.type === 'range' ? input.valueAsNumber : input.value])));
  }
  controls.addEventListener('input', render);
  controls.append(button('Reset', () => {
    for (const [key, input] of inputs) input.value = defaults[key];
    render();
  }));
  container.prepend(controls);
  render();
}
