/**
 * keyboard-shortcuts.js — more Design Tool
 *
 * Full keyboard shortcuts reference panel.
 * Replaces the "coming soon" toast in ui.js (line ~891).
 *
 * Features:
 *  - All shortcuts grouped by category
 *  - Live search/filter
 *  - Inline demo: pressing a shortcut while modal is open highlights that row
 *  - Dark/light-mode aware via CSS variables
 *
 * Public API:
 *   KeyboardShortcuts.open()   — open the modal
 *   KeyboardShortcuts.close()  — close it
 *   KeyboardShortcuts.toggle() — toggle visibility
 *
 * Integration:
 *   1. Include this file in app.html before </body>
 *   2. Replace the "coming soon" handler:
 *        { label: 'Keyboard shortcuts', shortcut: '?', action: () => KeyboardShortcuts.open() }
 *   3. Add a document keydown listener for '?' key (done in init() below)
 */

const KeyboardShortcuts = (/** Initialize the keyboard shortcuts module in its private scope. */ () => {

  // ─────────────────────────────────────────────
  // Shortcut data — grouped by category
  // ─────────────────────────────────────────────

  const GROUPS = [
    {
      name: 'Canvas',
      icon: '🖼️',
      shortcuts: [
        { keys: ['V'],           desc: 'Select / Move tool'         },
        { keys: ['H'],           desc: 'Hand / Pan tool'            },
        { keys: ['R'],           desc: 'Rectangle tool'             },
        { keys: ['O'],           desc: 'Ellipse / Circle tool'      },
        { keys: ['T'],           desc: 'Text tool'                  },
        { keys: ['I'],           desc: 'Image tool'                 },
        { keys: ['F'],           desc: 'Frame / Artboard tool'      },
        { keys: ['P'],           desc: 'Pen / Path tool'            },
        { keys: ['L'],           desc: 'Line tool'                  },
        { keys: ['A'],           desc: 'Arrow tool'                 },
        { keys: ['S'],           desc: 'Slice tool'                 },
        { keys: ['Shift', 'S'],  desc: 'Star tool'                  },
        { keys: ['Shift', 'O'],  desc: 'Polygon tool'               },
        { keys: ['Escape'],      desc: 'Cancel / Deselect all'      },
      ],
    },
    {
      name: 'View',
      icon: '👁️',
      shortcuts: [
        { keys: ['Ctrl', '+'],        desc: 'Zoom in'                 },
        { keys: ['Ctrl', '-'],        desc: 'Zoom out'                },
        { keys: ['Ctrl', '0'],        desc: 'Reset zoom to 100%'      },
        { keys: ['Ctrl', 'Shift', 'H'], desc: 'Zoom to fit all'       },
        { keys: ['Ctrl', 'Shift', 'E'], desc: 'Zoom to selection'     },
        { keys: ["'"],                desc: 'Toggle grid'             },
        { keys: ['Ctrl', 'R'],        desc: 'Toggle rulers'           },
        { keys: ['Ctrl', '\\'],       desc: 'Toggle snap'             },
        { keys: ['Ctrl', 'Shift', 'M'], desc: 'Toggle minimap'        },
        { keys: ['Ctrl', 'Shift', 'I'], desc: 'Toggle inspect mode'   },
      ],
    },
    {
      name: 'Edit',
      icon: '✏️',
      shortcuts: [
        { keys: ['Ctrl', 'Z'],          desc: 'Undo'                    },
        { keys: ['Ctrl', 'Shift', 'Z'], desc: 'Redo'                    },
        { keys: ['Ctrl', 'C'],          desc: 'Copy'                    },
        { keys: ['Ctrl', 'X'],          desc: 'Cut'                     },
        { keys: ['Ctrl', 'V'],          desc: 'Paste'                   },
        { keys: ['Ctrl', 'D'],          desc: 'Duplicate selection'     },
        { keys: ['Delete'],             desc: 'Delete selected'         },
        { keys: ['Ctrl', 'A'],          desc: 'Select all elements'     },
        { keys: ['Ctrl', 'G'],          desc: 'Group selection'         },
        { keys: ['Ctrl', 'Shift', 'G'], desc: 'Ungroup'                 },
        { keys: ['Ctrl', 'F'],          desc: 'Find / search layers'    },
        { keys: ['Ctrl', 'H'],          desc: 'Find & replace text'     },
      ],
    },
    {
      name: 'Layers & Order',
      icon: '📚',
      shortcuts: [
        { keys: ['Ctrl', ']'],          desc: 'Bring forward one layer' },
        { keys: ['Ctrl', '['],          desc: 'Send backward one layer' },
        { keys: ['Ctrl', 'Shift', ']'], desc: 'Bring to front'          },
        { keys: ['Ctrl', 'Shift', '['], desc: 'Send to back'            },
        { keys: ['Ctrl', 'Alt', 'G'],   desc: 'Enter group edit'        },
        { keys: ['Escape'],             desc: 'Exit group edit'         },
      ],
    },
    {
      name: 'Alignment',
      icon: '⬛',
      shortcuts: [
        { keys: ['Alt', 'A'],   desc: 'Align left'          },
        { keys: ['Alt', 'D'],   desc: 'Align right'         },
        { keys: ['Alt', 'W'],   desc: 'Align top'           },
        { keys: ['Alt', 'S'],   desc: 'Align bottom'        },
        { keys: ['Alt', 'H'],   desc: 'Align center (H)'    },
        { keys: ['Alt', 'V'],   desc: 'Align middle (V)'    },
        { keys: ['Ctrl', 'E'],  desc: 'Distribute horizontally' },
        { keys: ['Ctrl', 'Shift', 'E'], desc: 'Distribute vertically' },
      ],
    },
    {
      name: 'Boolean Operations',
      icon: '🔵',
      shortcuts: [
        { keys: ['Ctrl', 'Alt', 'U'], desc: 'Union'      },
        { keys: ['Ctrl', 'Alt', 'S'], desc: 'Subtract'   },
        { keys: ['Ctrl', 'Alt', 'I'], desc: 'Intersect'  },
        { keys: ['Ctrl', 'Alt', 'X'], desc: 'Exclude'    },
      ],
    },
    {
      name: 'Element Nudge',
      icon: '↕️',
      shortcuts: [
        { keys: ['←', '→', '↑', '↓'],  desc: 'Nudge 1px'        },
        { keys: ['Shift', '↑↓←→'],      desc: 'Nudge 10px'       },
        { keys: ['Ctrl', '↑'],          desc: 'Lock width ratio'  },
      ],
    },
    {
      name: 'Text Editing',
      icon: '✍️',
      shortcuts: [
        { keys: ['Enter'],             desc: 'Enter text edit mode' },
        { keys: ['Escape'],            desc: 'Exit text edit mode'  },
        { keys: ['Ctrl', 'B'],         desc: 'Bold'                 },
        { keys: ['Ctrl', 'I'],         desc: 'Italic'               },
        { keys: ['Ctrl', 'U'],         desc: 'Underline'            },
        { keys: ['Ctrl', 'Shift', 'A'], desc: 'Select all text'     },
      ],
    },
    {
      name: 'Panels & Modes',
      icon: '🗂️',
      shortcuts: [
        { keys: ['P'],                  desc: 'Toggle prototype mode' },
        { keys: ['Ctrl', 'Shift', 'P'], desc: 'Open live preview'     },
        { keys: ['Ctrl', 'K'],          desc: 'Command palette'       },
        { keys: ['?'],                  desc: 'Keyboard shortcuts'    },
        { keys: ['Ctrl', 'N'],          desc: 'New file'              },
        { keys: ['Ctrl', 'O'],          desc: 'Open file'             },
        { keys: ['Ctrl', 'S'],          desc: 'Save'                  },
        { keys: ['Ctrl', 'Shift', 'S'], desc: 'Save as…'              },
      ],
    },
  ];

  // ─────────────────────────────────────────────
  // State
  // ─────────────────────────────────────────────

  let _overlay = null;
  let _searchQuery = '';
  let _lastMatchedRow = null;

  // ─────────────────────────────────────────────
  // Render helpers
  // ─────────────────────────────────────────────

  /** Compute kbd. */
  function _kbd(key) {
    return `<kbd style="
      display:inline-flex;align-items:center;justify-content:center;
      min-width:24px;height:20px;padding:0 5px;
      border:1px solid var(--color-border,#D1D5DB);
      border-bottom-width:2px;
      border-radius:5px;
      background:var(--color-surface-2,#F9FAFB);
      color:var(--color-text-secondary,#6B7280);
      font-size:11px;font-weight:600;font-family:inherit;
      line-height:1;white-space:nowrap;
    ">${key}</kbd>`;
  }

  /** Render shortcut keys. Returns the result of keys.map.join. */
  function _renderShortcutKeys(keys) {
    return keys.map(_kbd).join(`<span style="color:var(--color-text-tertiary,#9CA3AF);font-size:10px;margin:0 1px;">+</span>`);
  }

  /** Check whether search. */
  function _matchesSearch(shortcut, group, query) {
    if (!query) return true;
    const q = query.toLowerCase();
    return shortcut.desc.toLowerCase().includes(q)
      || group.name.toLowerCase().includes(q)
      || shortcut.keys.some(/** Check membership in k.to lower case. */ k => k.toLowerCase().includes(q));
  }

  /** Build content. Returns html. */
  function _buildContent(query) {
    let html = '';
    let totalVisible = 0;

    for (const group of GROUPS) {
      const visible = group.shortcuts.filter(/** Check whether search. */ s => _matchesSearch(s, group, query));
      if (!visible.length) continue;
      totalVisible += visible.length;

      html += `<div class="ks-group" style="margin-bottom:20px;">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;">
          <span style="font-size:14px;">${group.icon}</span>
          <span style="font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--color-text-tertiary,#9CA3AF);">${group.name}</span>
        </div>
        <div style="border-radius:8px;border:1px solid var(--color-border,#E5E7EB);overflow:hidden;">`;

      visible.forEach(/** Update html from visible. */ (s, i) => {
        const isLast = i === visible.length - 1;
        html += `
          <div class="ks-row" data-desc="${s.desc.toLowerCase()}" data-keys="${s.keys.join(',').toLowerCase()}"
            style="display:flex;align-items:center;justify-content:space-between;
              padding:8px 12px;gap:12px;
              ${isLast ? '' : 'border-bottom:1px solid var(--color-border,#E5E7EB);'}
              background:transparent;
              transition:background 120ms ease;">
            <span style="font-size:12px;color:var(--color-text-primary,#111827);">${s.desc}</span>
            <div style="display:flex;gap:4px;align-items:center;flex-shrink:0;">${_renderShortcutKeys(s.keys)}</div>
          </div>`;
      });

      html += `</div></div>`;
    }

    if (!totalVisible) {
      html = `<div style="text-align:center;padding:40px 20px;color:var(--color-text-secondary,#6B7280);font-size:13px;">
        No shortcuts match <strong>"${query}"</strong>
      </div>`;
    }

    return html;
  }

  // ─────────────────────────────────────────────
  // Open / close
  // ─────────────────────────────────────────────

  /** Open the supplied value. */
  function open() {
    if (_overlay) { close(); return; }

    _overlay = document.createElement('div');
    _overlay.id = 'ks-overlay';
    _overlay.style.cssText = `
      position:fixed;inset:0;z-index:99990;
      background:rgba(0,0,0,0.5);
      display:flex;align-items:center;justify-content:center;
      padding:20px;
      backdrop-filter:blur(2px);
    `;

    _overlay.innerHTML = `
      <div id="ks-modal" style="
        background:var(--color-surface,#fff);
        border-radius:14px;
        width:660px;max-width:100%;
        max-height:80vh;
        display:flex;flex-direction:column;
        box-shadow:0 20px 60px rgba(0,0,0,0.25);
        font-family:var(--font-sans,system-ui,sans-serif);
        overflow:hidden;
      ">
        <!-- Header -->
        <div style="
          display:flex;align-items:center;gap:12px;
          padding:16px 20px 14px;
          border-bottom:1px solid var(--color-border,#E5E7EB);
          flex-shrink:0;
        ">
          <div style="
            width:32px;height:32px;border-radius:8px;
            background:var(--color-accent-light,#EFF6FF);
            display:flex;align-items:center;justify-content:center;
            flex-shrink:0;
          ">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent,#1A56DB)" stroke-width="2">
              <rect x="2" y="6" width="20" height="14" rx="2"/>
              <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h.01M10 14h4M18 14h.01"/>
            </svg>
          </div>
          <div style="flex:1;">
            <h2 style="margin:0;font-size:15px;font-weight:700;color:var(--color-text-primary,#111827);">Keyboard Shortcuts</h2>
            <p style="margin:2px 0 0;font-size:11px;color:var(--color-text-secondary,#6B7280);">Press any shortcut to highlight it</p>
          </div>
          <button id="ks-close" style="
            background:none;border:none;cursor:pointer;
            color:var(--color-text-tertiary,#9CA3AF);
            padding:4px;border-radius:6px;
            display:flex;align-items:center;
            transition:color 120ms;
          " title="Close (Escape)">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <!-- Search bar -->
        <div style="padding:12px 20px 0;flex-shrink:0;position:relative;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-tertiary,#9CA3AF)" stroke-width="2"
            style="position:absolute;left:32px;top:50%;transform:translateY(-50%);pointer-events:none;">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input id="ks-search" type="text" placeholder="Search shortcuts…"
            value="${_searchQuery}"
            style="
              width:100%;box-sizing:border-box;
              padding:8px 12px 8px 34px;
              border:1px solid var(--color-border,#E5E7EB);
              border-radius:8px;
              font-size:13px;font-family:inherit;
              background:var(--color-surface-2,#F9FAFB);
              color:var(--color-text-primary,#111827);
              outline:none;
              transition:border-color 120ms;
            " />
        </div>

        <!-- Scrollable content -->
        <div id="ks-content" style="
          overflow-y:auto;
          padding:16px 20px 20px;
          flex:1;
        ">
          ${_buildContent(_searchQuery)}
        </div>

        <!-- Footer hint -->
        <div style="
          padding:10px 20px;
          border-top:1px solid var(--color-border,#E5E7EB);
          display:flex;align-items:center;justify-content:space-between;
          flex-shrink:0;
        ">
          <span style="font-size:11px;color:var(--color-text-tertiary,#9CA3AF);">
            ${GROUPS.reduce(/** Combine n and g.shortcuts.length. */ (n, g) => n + g.shortcuts.length, 0)} shortcuts total
          </span>
          <span style="font-size:11px;color:var(--color-text-tertiary,#9CA3AF);">
            Press ${_kbd('Escape')} or ${_kbd('?')} to close
          </span>
        </div>
      </div>
    `;

    document.body.appendChild(_overlay);

    // ── Wire events ──────────────────────────────
    document.getElementById('ks-close').addEventListener('click', close);
    _overlay.addEventListener('click', /** Handle click for _overlay; run close. */ e => { if (e.target === _overlay) close(); });

    const searchInput = document.getElementById('ks-search');
    searchInput.addEventListener('input', /** Handle input for searchInput; run document.getElementById and _buildContent. */ e => {
      _searchQuery = e.target.value;
      document.getElementById('ks-content').innerHTML = _buildContent(_searchQuery);
    });

    // Focus search immediately
    setTimeout(/** Defer searchInput.focus until this scheduled callback. */ () => searchInput.focus(), 80);

    // ── Live shortcut highlighting ────────────────
    _overlay._keyListener = /** Compute overlay. key listener. */ (e) => {
      // Allow typing in the search box
      if (document.activeElement === searchInput) return;

      if (e.key === 'Escape') { e.preventDefault(); close(); return; }

      // Build a normalized key string to match against rows
      const parts = [];
      if (e.ctrlKey  || e.metaKey)  parts.push('ctrl');
      if (e.shiftKey) parts.push('shift');
      if (e.altKey)   parts.push('alt');
      const k = e.key;
      if (k !== 'Control' && k !== 'Shift' && k !== 'Alt' && k !== 'Meta') {
        parts.push(k.toLowerCase());
      }
      const combo = parts.join(',');

      // Clear previous highlight
      if (_lastMatchedRow) {
        _lastMatchedRow.style.background = '';
        _lastMatchedRow = null;
      }

      // Find a matching row
      const rows = document.querySelectorAll('.ks-row');
      for (const row of rows) {
        const rowKeys = (row.dataset.keys || '').toLowerCase();
        // Simple partial match: if all pressed keys appear in the row's key list
        if (parts.every(/** Check membership in row keys. */ p => rowKeys.includes(p))) {
          row.style.background = 'var(--color-accent-light,#EFF6FF)';
          row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          _lastMatchedRow = row;
          setTimeout(/** Defer open work until this scheduled callback. */ () => {
            if (_lastMatchedRow === row) {
              row.style.background = '';
              _lastMatchedRow = null;
            }
          }, 1200);
          break;
        }
      }
    };

    document.addEventListener('keydown', _overlay._keyListener, true);
  }

  /** Close the supplied value. */
  function close() {
    if (!_overlay) return;
    if (_overlay._keyListener) {
      document.removeEventListener('keydown', _overlay._keyListener, true);
    }
    _overlay.remove();
    _overlay = null;
    _lastMatchedRow = null;
  }

  /** Toggle the supplied value. */
  function toggle() {
    if (_overlay) close(); else open();
  }

  // ─────────────────────────────────────────────
  // Init: register '?' global shortcut
  // ─────────────────────────────────────────────

  /** Initialize the supplied value. */
  function init() {
    document.addEventListener('keydown', /** Handle keydown for document; run e.preventDefault and toggle. */ e => {
      // Skip if typing in an input
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '?') {
        e.preventDefault();
        toggle();
      }
    });
  }

  // Auto-init
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { open, close, toggle, init };

})();