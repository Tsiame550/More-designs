(function () {
  'use strict';

  const base = new URL('.', document.currentScript.src);
  const activities = {
    I01: 'DOM tree and selection',
    I02: 'Event propagation trace',
    I03: 'State-to-view',
    I04: 'Interactive bug repair',
  };

  function shape(value, ...keys) {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
      && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
  }

  function boundedInteger(value, min, max) {
    return Number.isSafeInteger(value) && value >= min && value <= max;
  }

  function checkedState(id, value) {
    if (id === 'I01' && shape(value, 'selector', 'extra') &&
        ['li', '.open', '#tasks', '.missing'].includes(value.selector) && boundedInteger(value.extra, 0, 8)) {
      return { selector: value.selector, extra: value.extra };
    }
    if (id === 'I02' && shape(value, 'mode') && ['none', 'inner capture', 'target'].includes(value.mode)) {
      return { mode: value.mode };
    }
    if (id === 'I03' && shape(value, 'tasks', 'mode', 'next') &&
        ['all', 'open', 'done'].includes(value.mode) && boundedInteger(value.next, 1, 100000) &&
        Array.isArray(value.tasks) && value.tasks.length <= 30) {
      const ids = new Set();
      const tasks = [];
      for (const task of value.tasks) {
        if (!shape(task, 'id', 'title', 'done') || !boundedInteger(task.id, 1, value.next - 1) ||
            ids.has(task.id) || typeof task.title !== 'string' || task.title.length > 80 ||
            !task.title.trim() || typeof task.done !== 'boolean') return null;
        ids.add(task.id);
        tasks.push({ id: task.id, title: task.title, done: task.done });
      }
      return { tasks, mode: value.mode, next: value.next };
    }
    if (id === 'I04' && shape(value, 'scenario', 'fixed') && typeof value.fixed === 'boolean' &&
        ['stale state', 'duplicate listeners', 'markup parsing'].includes(value.scenario)) {
      return { scenario: value.scenario, fixed: value.fixed };
    }
    return null;
  }

  function mount(root, id, { initialState = {}, onState = () => {}, externalFrame = false } = {}) {
    if (!Object.hasOwn(activities, id)) throw new RangeError('Unknown activity');

    let state = {};
    let destroyed = false;
    const frame = document.createElement('iframe');
    frame.title = activities[id];
    frame.setAttribute('sandbox', 'allow-scripts allow-forms');
    frame.referrerPolicy = 'no-referrer';
    frame.className = 'wd11-frame';
    // Keep the viewport stable during pointer interactions. Tall content can scroll.
    frame.style.height = '760px';
    if (externalFrame) {
      frame.src = new URL('frame.html', base).href;
    } else {
      if (typeof window.WebWeek11Frame !== 'string') throw new Error('Load the generated frame bundle first');
      frame.srcdoc = window.WebWeek11Frame;
    }

    const init = value => {
      if (!destroyed) frame.contentWindow?.postMessage({ type: 'wd11-init', id, state: value }, '*');
    };
    const receive = event => {
      const data = event.data;
      if (destroyed || event.source !== frame.contentWindow || event.origin !== 'null' || data?.id !== id) return;
      if (data.type === 'wd11-state' && shape(data, 'type', 'id', 'state')) {
        const next = checkedState(id, data.state);
        if (!next) return;
        state = next;
        onState(structuredClone(state));
      }
    };
    window.addEventListener('message', receive);
    frame.addEventListener('load', () => init(checkedState(id, initialState) ?? {}), { once: true });
    root.replaceChildren(frame);

    return {
      getState: () => structuredClone(state),
      reset: () => init({}),
      destroy() {
        destroyed = true;
        window.removeEventListener('message', receive);
        frame.remove();
      },
    };
  }

  window.WebWeek11 = { mount };
})();
