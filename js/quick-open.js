/* Project search shared by the dashboard and editors. */
(function () {
  'use strict';

  const apps = {
    design: { label: 'Webworks', page: 'app.html' },
    studio: { label: 'Studio', page: 'studio.html' },
    photolab: { label: 'Photolab', page: 'photolab.html' },
    writer: { label: 'Writer', page: 'writer.html' },
    codebridge: { label: 'Codebridge', page: 'codebridge.html' },
    formbuilder: { label: 'Forms', page: 'formbuilder.html' },
  };
  const kind = file => file.kind === 'flowmap' ? 'studio' : file.kind || 'design';
  const href = file => (apps[kind(file)]?.page || apps.design.page) + '#file=' + encodeURIComponent(file.id);
  const pinKey = userId => 'more_workspace_pins:' + userId;
  window.MoreProjects = { apps, kind, href, pinKey };

  let dialog, input, list, status;
  let files = [], active = 0, request, opener, failed = false;
  const inWriter = /\/writer(?:\.html)?$/.test(location.pathname);

  function render(reset = true) {
    const query = input.value.trim().toLowerCase();
    const matches = files.filter(file => file.name.toLowerCase().includes(query)).slice(0, 12);
    if (reset) active = 0;
    list.replaceChildren();
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-expanded', String(matches.length > 0));
    list.hidden = !matches.length;
    matches.forEach((file, index) => {
      const option = document.createElement('div');
      option.id = 'quick-open-option-' + index;
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', String(index === active));
      const title = document.createElement('span');
      title.textContent = file.name;
      const meta = document.createElement('small');
      meta.textContent = (apps[kind(file)]?.label || 'Project') + (file.pinned ? ' · Pinned' : '');
      option.append(title, meta);
      option.addEventListener('click', () => openFile(file));
      list.append(option);
      if (index === active) input.setAttribute('aria-activedescendant', option.id);
    });
    status.textContent = request ? 'Loading projects…'
      : failed ? 'Couldn’t load projects. Close Quick Open and try again.'
      : matches.length ? ''
      : query ? 'No matching projects.' : 'No projects yet.';
  }

  function openFile(file) {
    const url = new URL(href(file), location.href);
    const currentFile = new URLSearchParams(location.hash.slice(1)).get('file');
    if (url.pathname === location.pathname) {
      if (String(file.id) === currentFile) { dialog.close(); return; }
      // A different query forces a document navigation between same-app projects.
      url.searchParams.set('project', file.id);
    }
    location.assign(url);
  }

  function mount() {
    dialog = document.createElement('dialog');
    dialog.className = 'quick-open';
    dialog.setAttribute('aria-labelledby', 'quick-open-title');
    dialog.innerHTML = `
      <div class="quick-open-heading">
        <h2 id="quick-open-title">Quick Open</h2>
        <button type="button" aria-label="Close Quick Open">×</button>
      </div>
      <input type="search" role="combobox" aria-label="Search projects" aria-controls="quick-open-results" aria-expanded="false" aria-autocomplete="list" placeholder="Search projects…" autocomplete="off">
      <p class="quick-open-status" role="status"></p>
      <div id="quick-open-results" role="listbox" aria-label="Projects" hidden></div>`;
    document.body.append(dialog);
    input = dialog.querySelector('input');
    list = dialog.querySelector('[role=listbox]');
    status = dialog.querySelector('[role=status]');
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('keydown', event => {
      event.stopPropagation();
      if (event.key === 'Escape' && !event.isComposing) {
        event.preventDefault();
        dialog.close();
      }
    });
    dialog.addEventListener('close', () => {
      request?.abort();
      request = null;
      opener?.focus();
    });
    input.addEventListener('input', () => render());
    input.addEventListener('keydown', event => {
      if (event.isComposing || !list.children.length) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const options = list.children;
        options[active].setAttribute('aria-selected', 'false');
        const direction = event.key === 'ArrowDown' ? 1 : -1;
        active = (active + direction + options.length) % options.length;
        const option = options[active];
        option.setAttribute('aria-selected', 'true');
        input.setAttribute('aria-activedescendant', option.id);
        option.scrollIntoView({ block: 'nearest' });
      } else if (event.key === 'Enter') {
        event.preventDefault();
        list.children[active].click();
      }
    });
  }

  async function show() {
    if (dialog?.open) { input.focus(); return; }
    if (document.querySelector('dialog[open]')) return;
    if (!dialog) mount();
    opener = document.activeElement;
    input.value = '';
    files = [];
    failed = false;
    const controller = new AbortController();
    request = controller;
    dialog.showModal();
    input.focus();
    render();
    try {
      const base = window.moreApiBase?.() || location.origin;
      const token = localStorage.getItem('more_api_token');
      const options = { signal: controller.signal, credentials: 'include', headers: token ? { Authorization: 'Bearer ' + token } : {} };
      const [projects, account] = await Promise.all([
        fetch(base + '/files', options).then(response => {
          if (!response.ok) throw new Error('Could not load projects');
          return response.json();
        }),
        fetch(base + '/auth/me', options).then(response => response.ok ? response.json() : null).catch(() => null),
      ]);
      if (request !== controller || !dialog.open) return;
      let pins = [];
      try {
        if (account?.user?.id) pins = JSON.parse(localStorage.getItem(pinKey(account.user.id))) || [];
      } catch (_) {}
      const pinned = new Set(Array.isArray(pins) ? pins : []);
      files = (projects.files || []).map(file => ({ ...file, pinned: pinned.has(String(file.id)) }));
      files.sort((a, b) => Number(b.pinned) - Number(a.pinned) ||
        (Date.parse(b.updated_at || b.created_at) || 0) - (Date.parse(a.updated_at || a.created_at) || 0));
      request = null;
      render();
    } catch (_) {
      if (request !== controller || !dialog.open) return;
      request = null;
      failed = true;
      render();
    }
  }

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.repeat || event.altKey ||
        !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k' ||
        (inWriter && !event.shiftKey) || document.querySelector('dialog[open]:not(.quick-open)')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    show();
  }, true);
  document.addEventListener('click', event => {
    if (event.target.closest('[data-quick-open]')) show();
  });
})();
