/**
 * Variables.js — Typed design variables: color/number/string/boolean
 * Collections, modes (themes), and property binding.
 */
const VariablesPanel = (/** Initialize the variables module in its private scope. */ () => {

  let _currentCollection = 'Default Collection';
  let _currentMode       = 'Default';

  // ── Render the Variables panel ────────────────

  /** Render the supplied value. */
  function render() {
    const panel = document.getElementById('panel-variables');
    if (!panel) return;

    const vars        = State.getVariables();
    const collections = State.getVariableCollections();

    panel.innerHTML = `
      <div style="padding:12px 12px 0;">
        <!-- Collection selector + add -->
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:10px;">
          <select id="var-collection-sel" style="flex:1;padding:5px 8px;border-radius:6px;border:1px solid var(--color-border);background:var(--color-surface);font-size:12px;color:var(--color-text-primary);">
            ${collections.map(/** Build the formatted text. */ c=>`<option value="${_esc(c)}" ${c===_currentCollection?'selected':''}>${_esc(c)}</option>`).join('')}
          </select>
          <button id="var-add-collection" title="New collection"
            style="width:28px;height:28px;border-radius:6px;border:1px solid var(--color-border);background:var(--color-surface);cursor:pointer;font-size:16px;display:flex;align-items:center;justify-content:center;">+</button>
        </div>

        <!-- Mode tabs -->
        <div id="var-modes" style="display:flex;gap:4px;margin-bottom:10px;flex-wrap:wrap;"></div>

        <!-- Add variable button -->
        <div style="display:flex;gap:6px;margin-bottom:10px;">
          <button class="var-type-btn" data-type="color"   style="flex:1;padding:5px;border-radius:5px;border:1px solid var(--color-border);background:var(--color-surface);font-size:11px;cursor:pointer;">🎨 Color</button>
          <button class="var-type-btn" data-type="number"  style="flex:1;padding:5px;border-radius:5px;border:1px solid var(--color-border);background:var(--color-surface);font-size:11px;cursor:pointer;"># Number</button>
          <button class="var-type-btn" data-type="string"  style="flex:1;padding:5px;border-radius:5px;border:1px solid var(--color-border);background:var(--color-surface);font-size:11px;cursor:pointer;">T String</button>
          <button class="var-type-btn" data-type="boolean" style="flex:1;padding:5px;border-radius:5px;border:1px solid var(--color-border);background:var(--color-surface);font-size:11px;cursor:pointer;">◎ Bool</button>
        </div>
      </div>

      <!-- Variable list -->
      <div id="var-list" style="padding:0 12px 12px;"></div>
    `;

    _renderModes();
    _renderVarList();
    _bindEvents();
  }

  /** Render modes. */
  function _renderModes() {
    const vars = State.getVariables();
    const colVars = vars.filter(/** Match v.collection to current collection. */ v => v.collection === _currentCollection);
    // Collect all mode names from this collection
    const modeSet = new Set(['Default']);
    colVars.forEach(/** Visit each entry while preparing render modes. */ v => Object.keys(v.modes || {}).forEach(/** Apply modeSet.add to this entry. */ m => modeSet.add(m)));
    const modes = [...modeSet];

    const el = document.getElementById('var-modes');
    if (!el) return;
    el.innerHTML = modes.map(/** Build the formatted text. */ m => `
      <button class="var-mode-btn" data-mode="${_esc(m)}"
        style="padding:4px 10px;border-radius:4px;font-size:11px;cursor:pointer;border:1px solid ${m===_currentMode?'#6366f1':'var(--color-border)'};background:${m===_currentMode?'#EEF2FF':'var(--color-surface)'};color:${m===_currentMode?'#4f46e5':'var(--color-text-primary)'};">
        ${_esc(m)}
      </button>`).join('') +
      `<button id="var-add-mode" style="padding:4px 8px;border-radius:4px;font-size:11px;cursor:pointer;border:1px dashed var(--color-border);background:none;color:var(--color-text-secondary);">+ mode</button>`;
  }

  /** Render var list. */
  function _renderVarList() {
    const el = document.getElementById('var-list');
    if (!el) return;
    const vars = State.getVariables().filter(/** Match v.collection to current collection. */ v => v.collection === _currentCollection);

    if (!vars.length) {
      el.innerHTML = '<div style="text-align:center;color:var(--color-text-secondary);font-size:12px;padding:20px 0;">No variables yet.<br>Click a type above to add one.</div>';
      return;
    }

    el.innerHTML = vars.map(/** Build the formatted text. */ v => {
      const val = (v.modes || {})[_currentMode] ?? (v.modes || {})['Default'] ?? '';
      const isColor = v.type === 'color';
      const swatch  = isColor ? `<div onclick="event.stopPropagation();_varPickColor('${v.id}')" style="width:20px;height:20px;border-radius:4px;background:${_esc(val)};border:1px solid rgba(0,0,0,0.1);cursor:pointer;flex-shrink:0;"></div>` : '';

      return `<div class="var-row" data-id="${v.id}" style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:6px;border:1px solid var(--color-border);margin-bottom:4px;background:var(--color-surface);">
        <span style="font-size:10px;color:var(--color-text-secondary);width:14px;text-align:center;flex-shrink:0;">${_typeIcon(v.type)}</span>
        <input class="var-name-input" data-id="${v.id}" value="${_esc(v.name)}"
          style="flex:1;border:none;background:transparent;font-size:12px;color:var(--color-text-primary);outline:none;min-width:0;"
          placeholder="name" />
        ${swatch}
        <input class="var-val-input" data-id="${v.id}" type="${v.type==='number'?'number':'text'}"
          value="${_esc(String(val))}"
          style="width:${isColor?'70px':'90px'};border:1px solid var(--color-border);border-radius:4px;padding:3px 6px;font-size:11px;background:var(--color-surface);color:var(--color-text-primary);"
          placeholder="${v.type==='color'?'#000000':v.type==='number'?'0':'value'}" />
        <button class="var-bind-btn" data-id="${v.id}" title="Bind to selected element"
          style="width:22px;height:22px;border-radius:4px;border:1px solid var(--color-border);background:none;cursor:pointer;font-size:12px;display:flex;align-items:center;justify-content:center;color:var(--color-text-secondary);">⊕</button>
        <button class="var-del-btn" data-id="${v.id}" title="Delete variable"
          style="width:22px;height:22px;border-radius:4px;border:none;background:none;cursor:pointer;font-size:14px;color:#9ca3af;">×</button>
      </div>`;
    }).join('');
  }

  /** Compute type icon. */
  function _typeIcon(type) {
    return { color:'🎨', number:'#', string:'T', boolean:'◎' }[type] || '?';
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function _esc(s) { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  // ── Binding: apply variable value to element property ──

  /** Bind to selection. */
  function _bindToSelection(varId) {
    const v    = State.getVariables().find(/** Match v.id to var id. */ v => v.id === varId);
    const selId = State.get('selectedElementId');
    const el   = selId && State.getElement(selId);
    if (!v || !el) {
      if (typeof UI !== 'undefined') UI.showToast('Select an element first');
      return;
    }

    const val = (v.modes || {})[_currentMode] ?? (v.modes || {})['Default'] ?? '';

    if (v.type === 'color') {
      // Bind to fill or textColor
      if (el.type === 'text') {
        State.updateElement(selId, { textColor: val, _varBindings: { ...el._varBindings, textColor: varId } });
      } else {
        State.updateElement(selId, { fill: val, _varBindings: { ...el._varBindings, fill: varId } });
      }
      if (typeof Canvas !== 'undefined') Canvas.renderAll();
      if (typeof UI !== 'undefined') UI.showToast(`Bound "${v.name}" → ${el.type==='text'?'text color':'fill'}`);
    } else if (v.type === 'number') {
      // Show a quick picker: width / height / borderRadius / opacity / fontSize
      const prop = el.type === 'text' ? 'fontSize' : 'width';
      State.updateElement(selId, { [prop]: Number(val), _varBindings: { ...(el._varBindings||{}), [prop]: varId } });
      if (typeof Canvas !== 'undefined') Canvas.renderAll();
      if (typeof UI !== 'undefined') UI.showToast(`Bound "${v.name}" → ${prop}`);
    } else if (v.type === 'boolean') {
      State.updateElement(selId, { visible: val === 'true' || val === true, _varBindings: { ...(el._varBindings||{}), visible: varId } });
      if (typeof Canvas !== 'undefined') Canvas.renderAll();
      if (typeof UI !== 'undefined') UI.showToast(`Bound "${v.name}" → visibility`);
    } else {
      // string → text content
      State.updateElement(selId, { text: String(val), _varBindings: { ...(el._varBindings||{}), text: varId } });
      if (typeof Canvas !== 'undefined') Canvas.renderAll();
      if (typeof UI !== 'undefined') UI.showToast(`Bound "${v.name}" → text`);
    }
  }

  // Switch mode and re-apply all variable bindings to elements
  /** Apply mode. */
  function applyMode(modeName) {
    _currentMode = modeName;
    const vars = State.getVariables();
    const elements = State.peekElements();

    Object.entries(elements).forEach(/** Apply State.updateElementSilent to this entry. */ ([elId, el]) => {
      if (!el._varBindings) return;
      const patch = {};
      Object.entries(el._varBindings).forEach(/** Update patch.prop from Object.entries. */ async ([prop, varId]) => {
        const v = vars.find(/** Match v.id to var id. */ v => v.id === varId);
        if (!v) return;
        const val = (v.modes || {})[modeName] ?? (v.modes || {})['Default'] ?? '';
        patch[prop] = v.type === 'number' ? Number(val)
                    : v.type === 'boolean' ? (val === 'true' || val === true)
                    : val;
      });
      if (Object.keys(patch).length) State.updateElementSilent(elId, patch);
    });
    if (typeof Canvas !== 'undefined') Canvas.renderAll();
    render(); // re-render panel with new mode active
  }

  // ── Events ────────────────────────────────────

  /** Bind events. */
  function _bindEvents() {
    // Collection selector
    const colSel = document.getElementById('var-collection-sel');
    if (colSel) colSel.addEventListener('change', /** Handle change for colSel; run render. */ e => {
      _currentCollection = e.target.value;
      render();
    });

    // Add collection
    document.getElementById('var-add-collection')?.addEventListener('click', /** Handle click for document.getElementById; run MoreDialog.prompt and State.addVariableCollection. */ async () => {
      const name = await MoreDialog.prompt('Collection name:');
      if (name && name.trim()) {
        State.addVariableCollection(name.trim());
        _currentCollection = name.trim();
        render();
      }
    });

    // Add variable by type
    document.querySelectorAll('.var-type-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run State.addVariable and type.charAt.toUpperCase. */ async () => {
        const type = btn.dataset.type;
        const defaults = { color: '#6366f1', number: '16', string: 'value', boolean: 'true' };
        State.addVariable({
          type, collection: _currentCollection,
          name: type.charAt(0).toUpperCase() + type.slice(1),
          modes: { Default: defaults[type] }
        });
        render();
      });
    });

    // Mode buttons
    document.querySelectorAll('.var-mode-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run applyMode. */ () => applyMode(btn.dataset.mode));
    });

    // Add mode
    document.getElementById('var-add-mode')?.addEventListener('click', /** Handle click for document.getElementById; run MoreDialog.prompt and State.getVariables. */ async () => {
      const name = await MoreDialog.prompt('Mode name (e.g. Dark, Mobile):');
      if (!name?.trim()) return;
      // Add mode key to all vars in this collection
      State.getVariables()
        .filter(/** Match v.collection to current collection. */ v => v.collection === _currentCollection)
        .forEach(/** Apply State.updateVariable to this entry. */ v => {
          const modes = { ...v.modes, [name.trim()]: (v.modes||{}).Default ?? '' };
          State.updateVariable(v.id, { modes });
        });
      _currentMode = name.trim();
      render();
    });

    // Name edits
    document.querySelectorAll('.var-name-input').forEach(/** Apply inp.addEventListener to this entry. */ inp => {
      inp.addEventListener('change', /** Handle change for inp; run State.updateVariable. */ () => State.updateVariable(inp.dataset.id, { name: inp.value }));
    });

    // Value edits
    document.querySelectorAll('.var-val-input').forEach(/** Apply inp.addEventListener to this entry. */ inp => {
      inp.addEventListener('change', /** Handle change for inp; run State.getVariables.find and State.getVariables. */ () => {
        const v = State.getVariables().find(/** Match v.id to inp.dataset.id. */ v => v.id === inp.dataset.id);
        if (!v) return;
        const modes = { ...v.modes, [_currentMode]: inp.value };
        State.updateVariable(inp.dataset.id, { modes });
        _renderVarList(); // refresh swatches
      });
    });

    // Bind to selection
    document.querySelectorAll('.var-bind-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run _bindToSelection. */ () => _bindToSelection(btn.dataset.id));
    });

    // Delete
    document.querySelectorAll('.var-del-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run State.deleteVariable and render. */ () => {
        State.deleteVariable(btn.dataset.id);
        render();
      });
    });
  }

  // Expose _varPickColor for inline swatch click
  window._varPickColor = /** Compute window. var pick color. */ function(id) {
    const v = State.getVariables().find(/** Match v.id to id. */ v => v.id === id);
    if (!v) return;
    const cur = (v.modes || {})[_currentMode] ?? '#000000';
    const inp = document.createElement('input');
    inp.type  = 'color';
    inp.value = cur.startsWith('#') ? cur : '#000000';
    inp.style.position = 'fixed'; inp.style.opacity = '0';
    document.body.appendChild(inp);
    inp.click();
    inp.addEventListener('input', /** Handle input for inp; run State.updateVariable and _renderVarList. */ e => {
      const modes = { ...(v.modes||{}), [_currentMode]: e.target.value };
      State.updateVariable(id, { modes });
      _renderVarList();
    });
    inp.addEventListener('change', /** Handle change for inp; run inp.remove. */ () => inp.remove());
  };

  // ── Init ─────────────────────────────────────

  /** Initialize the supplied value. */
  function init() {
    State.on('variables', render);
    // Render when panel tab is switched to variables
    State.on('panelTab', /** Handle panelTab for State; run render. */ tab => { if (tab === 'variables') render(); });
  }

  return { init, render, applyMode };

})();