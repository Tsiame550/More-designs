/* Canvas-first Webworks shell. Relocate live controls; keep editor IDs and handlers. */
(/** Initialize the webworks shell module in its private scope. */ function () {
  'use strict';
  const $ = /** Find the DOM element matching the supplied selector. Returns the result of document.getElementById. */ id => document.getElementById(id);
  /** Compute icon. */
  function icon(name) {
    const paths = {
      navigation: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
      home: '<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/>',
      focus: '<path d="M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5"/>',
      settings: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="white"/><circle cx="15" cy="17" r="3" fill="white"/>',
    };
    return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">' + paths[name] + '</svg>';
  }
  /** Create tag and class name and html. Returns node. */
  function make(tag, className, html) {
    const node = document.createElement(tag); node.className = className;
    if (html) node.innerHTML = html;
    return node;
  }
  /** Move id and parent. Returns node. */
  function move(id, parent) { const node = $(id); if (node) parent.appendChild(node); return node; }
  /** Compute disclosure. Returns node. */
  function disclosure(label, id) {
    const node = make('details', 'ww-disclosure', '<summary>' + label + '</summary><div class="ww-popover"></div>');
    node.id = id; return node;
  }
  /** Mount the supplied value. */
  function mount() {
    if (!$('topbar') || document.body.classList.contains('webworks-shell')) return;
    document.body.classList.add('webworks-shell');
    const header = $('topbar'), workspace = $('canvas-wrapper');
    const bar = make('div', 'ww-canvas-bar'); bar.id = 'ww-canvas-bar'; bar.setAttribute('aria-label', 'Workspace tools');
    workspace.prepend(bar);
    const left = document.querySelector('.tb-left'); bar.appendChild(left);
    const draw = left.querySelector('[aria-label="Draw tools"]');
    const insert = disclosure('+ Insert', 'ww-insert');
    left.insertBefore(insert, draw); move('tool-select', left); insert.lastElementChild.appendChild(draw);
    left.querySelectorAll('button[data-tool]').forEach(/** Apply draw.contains and draw.appendChild to this entry. */ button => {
      if (button.id !== 'tool-select' && !draw.contains(button)) draw.appendChild(button);
    });
    draw.querySelectorAll('button[data-tool]').forEach(/** Apply button.closest and replace to this entry. */ button => {
      if (button.closest('#tb-pen-dropdown')) return;
      const label = (button.title || button.dataset.tool).replace(/\s*\([^)]*\)/g, '');
      button.setAttribute('aria-label', label);
      button.appendChild(make('span', 'ww-tool-label', label));
    });
    draw.addEventListener('click', /** Handle click for draw; run event.target.closest. */ event => { if (event.target.closest('button[data-tool]')) insert.open = false; });
    left.insertBefore($('tool-select'), insert);

    const identity = make('div', 'ww-identity');
    const brand = make('a', 'ww-brand', '<img src="/img/more-logo.svg?v=cube-1" alt="More"><span>Webworks</span>');
    brand.href = 'dashboard.html#design'; brand.setAttribute('aria-label', 'More dashboard');
    identity.appendChild(brand);
    const home = move('tb-dashboard', identity);
    if (home) home.innerHTML = icon('home');
    move('ww-quick-open', identity);
    move('tb-center', identity);
    const sync = document.querySelector('.status-sync');
    if (sync) {
      const footer = sync.parentElement;
      const compact = matchMedia('(max-width: 1200px)');
      const placeSync = () => compact.matches ? footer.prepend(sync) : identity.appendChild(sync);
      placeSync();
      compact.addEventListener('change', placeSync);
    }
    const devices = make('div', 'ww-device-slot'); devices.id = 'ww-device-slot';
    const actions = make('div', 'ww-header-actions');
    header.prepend(identity, devices, actions);
    const aiNotice = make('div', 'wa-coming-soon');
    const aiButton = make('button', 'wa-header-trigger wa-coming-soon-trigger', 'Webworks AI');
    aiButton.type = 'button';
    aiButton.disabled = true;
    aiButton.setAttribute('aria-describedby', 'wa-coming-soon-label');
    const aiLabel = make('small', 'wa-coming-soon-label', 'Coming soon');
    aiLabel.id = 'wa-coming-soon-label';
    aiNotice.append(aiButton, aiLabel);
    actions.append(aiNotice);
    move('preview-btn-group', actions);
    // Keep export options attached to their original group.
    const exportGroup = document.querySelector('.btn-export-group');
    if (exportGroup) { exportGroup.prepend($('btn-export')); actions.appendChild(exportGroup); }
    const avatar = $('rail-avatar-btn'); if (avatar) actions.appendChild(avatar.parentElement);

    const modes = document.querySelector('.view-mode-group'); actions.prepend(modes);
    const history = make('div', 'ww-history'); history.id = 'ww-history'; move('btn-undo', history); move('btn-redo', history); bar.appendChild(history);
    const responsive = disclosure('Check layout', 'ww-responsive-options'); bar.appendChild(responsive);
    const checkOverflow=make('button','ww-text-action','Recheck tablet and phone');checkOverflow.id='ww-check-overflow';checkOverflow.type='button';responsive.lastElementChild.appendChild(checkOverflow);
    const overflowStatus=make('p','ww-overflow-status');overflowStatus.id='ww-overflow-status';overflowStatus.setAttribute('role','status');overflowStatus.hidden=true;
    const overflowResults=make('div','ww-overflow-results');overflowResults.id='ww-overflow-results';responsive.lastElementChild.append(overflowStatus,overflowResults);
    function reviewLayout(){
      const report=CanvasFeatures.checkResponsiveOverflow();overflowStatus.hidden=false;overflowResults.replaceChildren();
      overflowStatus.textContent=report.unsupported?'Use the tablet and phone previews to check this HTML design.':report.truncated?'Showing the first 100 layers that extend past a tablet or phone edge.':report.results.length?'Select a layer below to see where it extends past a tablet or phone edge.':'No top-level layers extend past the tablet or phone edges.';
      report.results.forEach(/** Render each out-of-bounds layer as a plain text navigation action. */ issue=>{
        const button=make('button','ww-text-action');button.type='button';button.dataset.overflowId=issue.id;button.dataset.overflowBreakpoint=issue.breakpoint;
        button.textContent=issue.device+' · '+issue.label+' · '+[issue.left?issue.left+'px left':'',issue.right?issue.right+'px right':''].filter(Boolean).join(', ');
        button.addEventListener('click',/** Revalidate old results before selecting the layer on its affected device. */ ()=>{
          const current=CanvasFeatures.checkResponsiveOverflow().results.find(/** Locate the same layer and device in current geometry. */ item=>item.id===issue.id&&item.breakpoint===issue.breakpoint);
          if(!current){overflowStatus.textContent='This result changed. Run the check again.';return;}
          CanvasFeatures.setActiveBreakpoint(issue.breakpoint);Canvas.selectElement(issue.id);responsive.open=false;
        });overflowResults.appendChild(button);
        if(CanvasFeatures.getResponsiveWidthFit(issue.id,issue.breakpoint)){
          const fit=make('button','ww-text-action ww-overflow-fit','Fit width on '+issue.device);fit.type='button';fit.dataset.overflowFit=issue.id;fit.dataset.fitBreakpoint=issue.breakpoint;fit.title='Adjust horizontal position and width only on this device. Stack children may reflow.';
          fit.addEventListener('click',/** Apply a current fit plan as one undoable device edit, then refresh review results. */ ()=>{
            const changed=CanvasFeatures.fitResponsiveWidth(issue.id,issue.breakpoint);reviewLayout();checkOverflow.focus();
            if(changed&&typeof UI!=='undefined')UI.showToast?.('Width fitted on '+issue.device);
          });overflowResults.appendChild(fit);
        }
      });
    }
    checkOverflow.addEventListener('click', reviewLayout);
    responsive.firstElementChild.addEventListener('click', () => { if (!responsive.open) reviewLayout(); });
    const project = disclosure('Project tools', 'ww-project-options'); bar.appendChild(project);
    const alignMenu=make('details','ww-align-menu');alignMenu.id='ww-alignment';
    alignMenu.innerHTML='<summary>Align layers</summary><div class="ww-align-actions"><label for="ww-align-reference">Relative to</label><select id="ww-align-reference" aria-label="Alignment reference"><option value="auto">Automatic</option><option value="selection">Selection</option><option value="artboard">Artboard</option></select></div>';
    project.lastElementChild.appendChild(alignMenu);const alignActions=alignMenu.lastElementChild;
    [['left','Align left'],['center-h','Center horizontally'],['right','Align right'],['top','Align top'],['center-v','Center vertically'],['bottom','Align bottom']].forEach(/** Add readable alignment commands as a vertical list. */ ([direction,label])=>{
      const button=make('button','',label);button.type='button';button.dataset.wwAlign=direction;button.addEventListener('click',/** Align against the explicitly chosen reference on the active device. */ ()=>Canvas.align(direction,$('ww-align-reference').value));alignActions.appendChild(button);
    });
    [['h','Distribute horizontally'],['v','Distribute vertically']].forEach(/** Keep gap distribution near alignment without adding outlined buttons. */ ([axis,label])=>{
      const button=make('button','',label);button.type='button';button.dataset.wwDistribute=axis;button.addEventListener('click',/** Distribute only the editable selected layers. */ ()=>Canvas.distribute(axis));alignActions.appendChild(button);
    });
    /** Keep precision commands available only for selections they can safely edit. */
    function syncAlignmentActions(){
      const count=State.getSelectedIds().filter(/** Exclude locked layers and nested edit proxies. */ id=>{const el=State.getElement(id);return el&&!el.locked&&!el._groupChild;}).length;
      alignActions.querySelectorAll('[data-ww-align]').forEach(/** Selection-relative alignment needs at least two editable layers. */ button=>button.disabled=count<($('ww-align-reference').value==='selection'?2:1));
      alignActions.querySelectorAll('[data-ww-distribute]').forEach(/** Distribution requires three editable layers. */ button=>button.disabled=count<3);
    }
    $('ww-align-reference').addEventListener('change',syncAlignmentActions);State.on('selectedElementId',syncAlignmentActions);State.on('elements',syncAlignmentActions);syncAlignmentActions();
    ['btn-share','btn-add-library','btn-browse-library','view-proto','view-split','btn-grid','btn-rulers','btn-snap','btn-group','btn-ungroup','stb-frame-preset'].forEach(/** Apply move to this entry. */ id => move(id, project.lastElementChild));
    const focus = make('button', 'ww-icon', icon('focus')); focus.id = 'ww-focus'; focus.title = 'Focus mode'; focus.setAttribute('aria-label', 'Enter focus mode'); focus.setAttribute('aria-pressed', 'false');
    focus.onclick = /** Compute focus.onclick. */ () => { const active = document.body.classList.toggle('ww-focus'); focus.setAttribute('aria-pressed', String(active)); focus.setAttribute('aria-label', active ? 'Exit focus mode' : 'Enter focus mode'); window.dispatchEvent(new Event('resize')); };
    const inspector = make('button', 'ww-icon', icon('settings')); inspector.id = 'ww-inspector-toggle'; inspector.setAttribute('aria-label', 'Toggle inspector'); inspector.title = 'Layer settings';
    inspector.onclick = /** Compute inspector.onclick. */ () => {
      const visible = $('panel-right').getBoundingClientRect().width > 0;
      document.body.classList.toggle('ww-inspector-hidden', visible);
      document.body.classList.toggle('ww-manual-inspector', !visible);
      if (!visible) { document.body.classList.remove('panel-right-collapsed'); $('panel-right').classList.remove('collapsed'); }
      syncSelection(); window.dispatchEvent(new Event('resize'));
    };
    bar.append(inspector, focus);
    const zoom = make('div', 'ww-zoom'); zoom.setAttribute('aria-label', 'Canvas zoom');
    ['btn-zoom-out','zoom-display','btn-zoom-in'].forEach(/** Apply move to this entry. */ id => move(id, zoom));
    $('statusbar').appendChild(zoom);

    // A single responsive switch uses the actual breakpoint chips and listeners.
    /** Attach breakpoints. */
    function attachBreakpoints() {
      const bp = $('breakpoint-bar'); if (!bp) return false;
      if (bp.parentElement !== devices) devices.appendChild(bp);
      const tools = bp.querySelector('.bp-tools'); if (tools) responsive.lastElementChild.appendChild(tools);
      bp.querySelectorAll('.bp-chip').forEach(/** Apply chip.setAttribute and name.charAt.toUpperCase to this entry. */ chip => {
        const name = chip.dataset.bp;
        chip.setAttribute('aria-label', name.charAt(0).toUpperCase() + name.slice(1) + ' breakpoint');
        chip.setAttribute('aria-pressed', String(chip.classList.contains('active')));
      });
      return !!$('bp-auto-fit');
    }
    const bpObserver = new MutationObserver(/** Complete MutationObserver; run attachBreakpoints and bpObserver.disconnect. */ () => { if (attachBreakpoints()) bpObserver.disconnect(); });
    if (!attachBreakpoints()) bpObserver.observe(document.body, { childList: true, subtree: true });

    const tabs = make('div', 'ww-inspector-tabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Inspector settings');
    ['Layout','Style','Interact','Advanced'].forEach(/** Update button.type, button.dataset.inspectorGroup, button.onclick from the current entry. */ (name, index) => {
      const button = make('button', '', name); button.type = 'button'; button.dataset.inspectorGroup = name.toLowerCase(); button.setAttribute('aria-pressed', String(index === 0));
      button.onclick = /** Compute button.onclick. */ () => { document.body.dataset.inspectorGroup = button.dataset.inspectorGroup; tabs.querySelectorAll('button').forEach(/** Apply b.setAttribute and String to this entry. */ b => b.setAttribute('aria-pressed', String(b === button))); };
      tabs.appendChild(button);
    });
    document.body.dataset.inspectorGroup = 'layout';
    document.querySelector('.prop-element-header').after(tabs);
    const scaleSection = make('div', 'prop-section');
    scaleSection.id = 'ww-selection-scale'; scaleSection.dataset.wwGroup = 'layout';
    scaleSection.innerHTML = '<div style="font-size:12px;font-weight:600;margin-bottom:8px;">Scale selection</div><div style="display:flex;align-items:center;gap:6px;"><input id="ww-scale-percent" class="prop-input" aria-label="Selection scale percent" type="number" min="1" max="1000" required value="100" style="width:76px;"><span style="font-size:12px;">%</span><button id="ww-scale-apply" class="prop-input" type="button">Apply scale</button></div><label style="display:flex;gap:6px;font-size:11px;margin-top:8px;"><input id="ww-scale-appearance" type="checkbox" checked>Scale text and appearance</label><p style="font-size:11px;line-height:1.5;margin-top:6px;">From unlocked layers’ top-left. Locked layers stay fixed.</p>';
    tabs.after(scaleSection);
    /** Synchronize scale selection. */
    function syncScaleSelection() {
      const count = State.getSelectedIds().filter(/** Reuse el and exclude el.locked and exclude el. group child. */ id => { const el = State.getElement(id); return el && !el.locked && !el._groupChild; }).length;
      scaleSection.hidden = count < 2;
      scaleSection.style.display = count < 2 ? 'none' : '';
    }
    $('ww-scale-apply').onclick = /** Compute $.onclick. */ () => {
      const input = $('ww-scale-percent');
      if (!input.reportValidity()) return;
      if (Canvas.scaleSelection(input.value, $('ww-scale-appearance').checked)) input.value = '100';
    };
    State.on('selectedElementId', syncScaleSelection); State.on('elements', syncScaleSelection); syncScaleSelection();
    const styleSections = new Set(['fill','border','shadow','typography','motion']);
    const advancedSections = new Set(['component','interactions','codegen','quickcode','pen','constraints']);
    document.querySelectorAll('#panel-properties > .prop-section').forEach(/** Update section.dataset.wwGroup from document.querySelectorAll. */ section => {
      const key = section.id.replace('prop-section-', '');
      section.dataset.wwGroup = key === 'interactions' ? 'interact' : styleSections.has(key) ? 'style' : advancedSections.has(key) ? 'advanced' : 'layout';
    });
    // Live HTML has its own contextual inspector; preserve all of its controls.
    /** Synchronize selection. */
    function syncSelection() {
      const selected = State.get('selectedElementId') || (typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.getSelection());
      document.body.classList.toggle('ww-no-selection', !selected);
      document.body.classList.toggle('ww-code-view', ['code','split'].includes(State.get('viewMode')) || State.get('panelTab') === 'code');
      document.body.classList.toggle('ww-live-html', typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.isPassthrough());
      inspector.setAttribute('aria-expanded', String(!document.body.classList.contains('ww-inspector-hidden') && (!!selected || document.body.classList.contains('ww-code-view') || document.body.classList.contains('ww-manual-inspector'))));
      $('breakpoint-bar')?.querySelectorAll('.bp-chip').forEach(/** Apply chip.setAttribute and String to this entry. */ chip => chip.setAttribute('aria-pressed', String(chip.classList.contains('active'))));
    }
    State.on('selectedElementId', /** Handle selectedElementId for State; run document.body.classList.remove and syncSelection. */ () => { document.body.classList.remove('ww-inspector-hidden'); syncSelection(); });
    State.on('activeBreakpointId', /** Handle activeBreakpointId for State; run requestAnimationFrame. */ () => requestAnimationFrame(syncSelection));
    State.on('rawPageHtml', syncSelection);
    State.on('panelTab', syncSelection);
    State.on('viewMode', /** Handle viewMode for State; run document.body.classList.remove and focus.setAttribute. */ () => { document.body.classList.remove('ww-focus'); focus.setAttribute('aria-pressed', 'false'); focus.setAttribute('aria-label', 'Enter focus mode'); syncSelection(); });
    window.addEventListener('message', /** Handle message for window; run requestAnimationFrame. */ () => requestAnimationFrame(syncSelection));
    const nameObserver = new MutationObserver(syncSelection);
    nameObserver.observe($('prop-el-name'), { childList: true, characterData: true, subtree: true });
    syncSelection();
    // Essential shell icons remain visible if the optional icon CDN is unavailable.
    if (typeof lucide === 'undefined') {
      const paths = {
        'files':'M7 3h10v14H7zM3 7v14h10',
        'panel-top':'M3 4h18v16H3zM3 9h18',
        'images':'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4',
        'layers-2':'m12 3 10 6-10 6L2 9zM2 14l10 6 10-6',
        'boxes':'m12 3 8 5-8 5-8-5zM4 8v9l8 5 8-5V8M12 13v9',
        'swatch-book':'M4 3h7v18H4zM11 7h6v14h-6M17 12h4v9h-4',
        'wand-2':'m4 20 13-13 3 3L7 23zM5 3v5M2 6h6M17 1v4M15 3h4',
        'puzzle':'M3 3h6a3 3 0 0 1 6 0h6v6a3 3 0 0 0 0 6v6h-6a3 3 0 0 0-6 0H3v-6a3 3 0 0 0 0-6z',
        'settings':'M4 7h16M4 17h16M9 4v6M15 14v6',
        'circle-help':'M9 8a3 3 0 1 1 4 3v3M12 17h.01M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20',
        'mouse-pointer-2':'m4 3 6 17 3-7 7-3z',
        'square-dashed':'M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5',
        'square':'M4 4h16v16H4z', 'circle':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18',
        'type':'M4 5h16M12 5v15M8 20h8',
        'pen-tool':'m4 3 14 5 3 10-5 3-9-5zM4 3l9 10M10 16l6-6',
        'image':'M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5',
        'sparkles':'m12 3 3 6 6 3-6 3-3 6-3-6-6-3 6-3z',
        'component':'m12 2 5 5-5 5-5-5zM2 12l5-5 5 5-5 5zM12 12l5-5 5 5-5 5zM7 17l5-5 5 5-5 5z',
        'search':'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14M15 15l6 6',
        'layout-panel-left':'M3 4h18v16H3zM9 4v16', 'code-2':'m8 6-6 6 6 6M16 6l6 6-6 6M14 3l-4 18',
        'undo-2':'M3 5v6h6M3 11a8 8 0 1 1 4 9', 'redo-2':'M21 5v6h-6M21 11a8 8 0 1 0-4 9',
        'minus':'M4 12h16', 'plus':'M4 12h16M12 4v16',
      };
      /** Refresh shell icons. */
      function refreshShellIcons() {
        document.querySelectorAll('i[data-lucide]').forEach(/** Update svg.innerHTML from document.querySelectorAll. */ node => {
          const d = paths[node.dataset.lucide]; if (!d) return;
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          for (const attr of node.attributes) svg.setAttribute(attr.name, attr.value);
          svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor');
          svg.setAttribute('stroke-width', '1.6'); svg.setAttribute('aria-hidden', 'true');
          svg.innerHTML = '<path d="' + d + '"/>'; node.replaceWith(svg);
        });
      }
      if (!window.Icons) window.Icons = { refresh: refreshShellIcons };
      refreshShellIcons();
    }
    const navigation = make('button', 'ww-icon', icon('navigation'));
    navigation.id = 'ww-navigation-toggle';
    navigation.type = 'button';
    navigation.setAttribute('aria-controls', 'sidebar-panels');
    navigation.onclick = () => {
      if (document.body.classList.contains('ww-focus')) {
        focus.click();
        if (document.body.classList.contains('sidebar-panels-open')) return;
      }
      window.moreToggleRailPanel?.();
    };
    bar.prepend(navigation);
    $('sidebar-rail').addEventListener('click', event => {
      if (document.body.classList.contains('ww-focus') &&
          event.target.closest('[data-rail-tab][aria-controls]')) {
        const tab = event.target.closest('[data-rail-tab]').dataset.railTab;
        focus.click();
        window.moreSwitchRailTab?.(tab);
      }
    });
    const syncNavigation = () => {
      const open = $('sidebar-panels').getClientRects().length > 0;
      const label = open ? 'Hide navigation panel' : 'Show navigation panel';
      navigation.setAttribute('aria-expanded', String(open));
      navigation.setAttribute('aria-label', label);
      navigation.title = label;
    };
    new MutationObserver(syncNavigation).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    syncNavigation();
    document.querySelectorAll('.sidebar-panel-header').forEach(/** Update close.onclick from document.querySelectorAll. */ heading => {
      const close = make('button', 'ww-panel-close', '×'); close.setAttribute('aria-label', 'Close navigation panel');
      close.onclick = /** Compute close.onclick. */ () => { const active = document.querySelector('.rail-btn.active'); if (active) { active.click(); active.focus(); } };
      heading.appendChild(close);
    });
    // Prefer Pages, Insert, Assets, then advanced navigation, without duplicating buttons.
    const rail = document.querySelector('.rail-top');
    ['pages','templates','assets','layers','components','styles','plugins'].forEach(/** Apply rail.querySelector and rail.appendChild to this entry. */ tab => { const button = rail.querySelector('[data-rail-tab="' + tab + '"]'); if (button) rail.appendChild(button); });
    document.addEventListener('click', /** Handle click for document; run document.querySelectorAll. */ event => {
      document.querySelectorAll('.ww-disclosure[open]').forEach(/** Update menu.open from document.querySelectorAll. */ menu => { if (!menu.contains(event.target)) menu.open = false; });
    });
    document.addEventListener('keydown', /** Consume menu dismissal before canvas shortcuts can clear the user's selection. */ event => {
      if(event.key!=='Escape'||event.target.closest?.('[role="dialog"],[role="alertdialog"],dialog'))return;
      const menu=document.querySelector('.ww-disclosure[open]');if(!menu)return;
      event.preventDefault();event.stopImmediatePropagation();menu.open=false;menu.querySelector('summary').focus();
    },true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
