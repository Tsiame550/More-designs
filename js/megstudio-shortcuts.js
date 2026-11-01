/* megstudio-shortcuts.js — Keyboard shortcuts panel for Megstudio */
(function (global) {
  'use strict';

  const GROUPS = [
    { name: 'General', items: [
      { keys: 'Ctrl+Z', label: 'Undo' },
      { keys: 'Ctrl+Y', label: 'Redo' },
      { keys: 'Ctrl+S', label: 'Save (auto)' },
      { keys: '?', label: 'Show shortcuts' },
    ]},
    { name: 'Selection', items: [
      { keys: 'Ctrl+C', label: 'Copy block' },
      { keys: 'Ctrl+V', label: 'Paste block' },
      { keys: 'Ctrl+D', label: 'Duplicate block' },
      { keys: 'Delete', label: 'Delete block' },
      { keys: 'Arrow keys', label: 'Nudge block' },
      { keys: 'Shift+Arrow', label: 'Nudge 32px' },
    ]},
    { name: 'Tools', items: [
      { keys: 'V', label: 'Select' },
      { keys: 'H', label: 'Hand / pan' },
      { keys: 'R', label: 'Rectangle' },
      { keys: 'E', label: 'Ellipse' },
      { keys: 'L', label: 'Line' },
      { keys: 'P', label: 'Pen' },
      { keys: 'Esc', label: 'Cancel place / draw' },
    ]},
    { name: 'View', items: [
      { keys: 'G', label: 'Toggle grid' },
      { keys: 'M', label: 'Toggle margins' },
      { keys: 'S', label: 'Toggle spread view' },
      { keys: 'Shift+P', label: 'Toggle proofing mode' },
      { keys: 'T', label: 'Open Tools panel' },
    ]},
    { name: 'Export', items: [
      { keys: 'Ctrl+P', label: 'Print' },
      { keys: 'Ctrl+Shift+E', label: 'Export EPUB' },
    ]},
  ];

  function open(onAction) {
    let overlay = document.getElementById('meg-shortcuts-overlay');
    if (overlay) { overlay.classList.add('open'); return; }
    overlay = document.createElement('div');
    overlay.id = 'meg-shortcuts-overlay';
    overlay.className = 'meg-shortcuts-overlay';
    let html = '<div class="meg-shortcuts-modal"><div class="meg-shortcuts-head"><h2>Keyboard shortcuts</h2><button type="button" class="meg-shortcuts-close" aria-label="Close">×</button></div><div class="meg-shortcuts-body">';
    GROUPS.forEach(function (g) {
      html += '<div class="meg-shortcuts-group"><div class="meg-shortcuts-group-name">' + g.name + '</div>';
      g.items.forEach(function (it) {
        html += '<div class="meg-shortcuts-row"><span>' + it.label + '</span><kbd>' + it.keys + '</kbd></div>';
      });
      html += '</div>';
    });
    html += '</div></div>';
    overlay.innerHTML = html;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.classList.contains('meg-shortcuts-close')) overlay.classList.remove('open');
    });
    requestAnimationFrame(function () { overlay.classList.add('open'); });
  }

  function bind(handlers) {
    document.addEventListener('keydown', function (e) {
      if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        open();
        return;
      }
      if (handlers && typeof handlers.onKey === 'function') handlers.onKey(e);
    });
  }

  global.MegstudioShortcuts = { open: open, bind: bind, GROUPS: GROUPS };
})(typeof window !== 'undefined' ? window : globalThis);
