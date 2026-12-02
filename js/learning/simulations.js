// These simulations compare authored strings and never execute learner source.
export function renderSimulation(block, { saved, update }, node, ui) {
  const { element, button, code } = ui;
  const output = code('');
  const stateView = code('');
  const status = element('p');
  status.setAttribute('role', 'status');
  const controls = element('div');
  controls.className = 'learning-controls';
  const sequence = block.componentType === 'sequence';
  const initial = sequence
    ? { reversed: false, step: 0, observed: [], predicted: [] }
    : { edited: false, compiled: null, observedStale: false, observedUpdated: false, output: '' };
  let state = { ...initial, ...saved.simulation };
  let message = '';

  function change(patch, feedback) {
    state = { ...state, ...patch };
    message = feedback;
    const complete = sequence
      ? state.observed.length === 2 && state.predicted.length === 2
      : state.observedStale && state.observedUpdated;
    update({ simulation: state, completedAt: complete ? new Date().toISOString() : undefined });
    draw();
  }

  const order = () => state.reversed ? [...block.items].reverse() : block.items;
  const unique = (values, value) => [...new Set([...values, value])];
  let step, run, edit;
  if (sequence) {
    const prediction = element('fieldset');
    prediction.append(element('legend', 'Which line appears first?'));
    for (const item of block.items) {
      prediction.append(button(item, () => {
        const correct = item === order()[0];
        change({ predicted: correct ? unique(state.predicted, state.reversed) : state.predicted },
          (correct ? 'Correct.' : 'Incorrect.') + ' You chose ' + item + '. Expected: ' + order()[0] + '. The first instruction runs first.');
      }));
    }
    node.append(prediction);
    step = button('Step', () => {
      const next = state.step + 1;
      change({ step: next, observed: next === 2 ? unique(state.observed, state.reversed) : state.observed }, 'Displayed ' + order()[state.step] + '.');
    });
    controls.append(step, button('Reverse', () => change({ reversed: !state.reversed, step: 0 }, 'Order reversed. Output cleared.')));
  } else {
    const messageText = () => block.messages[Number(state.edited)];
    const compile = button('Compile', () => change({ compiled: messageText() }, 'Compilation succeeded. Main.class is available.'));
    run = button('Run', () => {
      const stale = state.compiled !== messageText();
      change({
        output: state.compiled,
        observedStale: state.observedStale || stale,
        observedUpdated: state.observedUpdated || (state.edited && !stale),
      }, stale ? 'Stale bytecode. This is the previous compiled output.' : 'Program finished.');
    });
    edit = button('Edit message', () => change({ edited: !state.edited },
      state.compiled === null ? 'Source updated. Compile to create bytecode.' : 'Source updated. The compiled artifact is unchanged.'));
    const prediction = element('fieldset');
    prediction.append(element('legend', 'Predict what the compiled program will print'));
    for (const item of block.messages) {
      prediction.append(button(item, () => {
        if (state.compiled === null) {
          change({}, 'Compile first so there is an artifact to run.');
          return;
        }
        change({}, (item === state.compiled ? 'Correct.' : 'Incorrect.') + ' You chose ' + item
          + ' Expected: ' + state.compiled + ' Editing source does not change existing bytecode. Recompilation updates it.');
      }));
    }
    node.append(prediction);
    controls.append(compile, run, edit);
  }
  controls.append(button('Reset', () => change(initial, 'Simulation reset.')));
  node.append(element('p', block.instructions), element('p', 'Teaching simulation'), stateView, controls,
    element('h3', 'Output'), output, status);
  function draw() {
    if (sequence) {
      step.disabled = state.step >= block.items.length;
      stateView.firstChild.textContent = order().map((item, i) => (i + 1) + '. Display ' + item).join('\n');
      output.firstChild.textContent = order().slice(0, state.step).join('\n');
    } else {
      const stale = state.compiled !== null && state.compiled !== block.messages[Number(state.edited)];
      run.disabled = state.compiled === null;
      run.textContent = stale ? 'Run stale bytecode' : 'Run';
      edit.textContent = state.edited ? 'Restore original message' : 'Edit message';
      stateView.firstChild.textContent = block.code.replace(JSON.stringify(block.messages[0]), () => JSON.stringify(block.messages[Number(state.edited)]))
        + '\n\n' + (state.compiled === null ? 'No compiled artifact' : 'Main.class' + (stale ? ' (stale)' : ''));
      output.firstChild.textContent = state.output;
    }
    status.textContent = [message, output.firstChild.textContent && 'Output: ' + output.firstChild.textContent].filter(Boolean).join(' ');
  }
  draw();
}
