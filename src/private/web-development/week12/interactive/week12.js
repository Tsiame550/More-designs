(function () {
  'use strict';

  const names = {
    I01: 'Promise timeline', I02: 'Fixture API explorer',
    I03: 'Async state machine', I04: 'Storage lifecycle',
  };
  const fixtures = ['success', 'empty', '404', '500', 'network', 'invalid-json', 'invalid-shape'];
  const allowed = {
    I01: { delay: ['0', '150', '600'] },
    I02: { scenario: fixtures },
    I03: { scenario: fixtures, guard: ['on', 'off'] },
    I04: { filter: ['all', 'open', 'done'] },
  };

  function clean(id, value) {
    const state = {};
    for (const [key, values] of Object.entries(allowed[id])) {
      if (values.includes(value?.[key])) state[key] = value[key];
    }
    return state;
  }

  function mount(root, id, { initialState = {}, onState = () => {} } = {}) {
    if (!Object.hasOwn(names, id)) throw new RangeError('Unknown activity');
    if (typeof window.WebWeek12Frame !== 'string') throw new Error('Load fixed frame bundle first');
    let state = {};
    let destroyed = false;

    const frame = document.createElement('iframe');
    frame.title = names[id];
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.referrerPolicy = 'no-referrer';
    frame.srcdoc = window.WebWeek12Frame;
    frame.className = 'wd12-frame';
    frame.height = '760';

    const init = value => {
      if (!destroyed) frame.contentWindow?.postMessage({ type: 'wd12-init', id, state: clean(id, value) }, '*');
    };
    const receive = event => {
      if (destroyed || event.source !== frame.contentWindow || event.origin !== 'null') return;
      const message = event.data;
      if (!message || message.id !== id || message.type !== 'wd12-state' || Object.keys(message).length !== 3) return;
      const candidate = message.state;
      if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return;
      const next = clean(id, candidate);
      const count = Object.keys(allowed[id]).length;
      if (Object.keys(candidate).length !== count || Object.keys(next).length !== count) return;
      state = next;
      onState({ ...state });
    };

    window.addEventListener('message', receive);
    frame.addEventListener('load', () => init(initialState), { once: true });
    root.replaceChildren(frame);
    return {
      getState: () => ({ ...state }),
      reset: () => init({}),
      destroy() {
        destroyed = true;
        window.removeEventListener('message', receive);
        frame.remove();
      },
    };
  }

  window.WebWeek12 = { mount };
})();
