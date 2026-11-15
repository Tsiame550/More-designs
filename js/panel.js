/**
 * panel.js — more Design Tool
 * Right panel: properties, code, tokens.
 * Left sidebar: layers (live), components, assets.
 * Tools, view modes, property inputs all wired to State.
 *
 * FIX (Issue 1 — properties don't apply visually):
 *   Property inputs wrote to State via updateElement() which notified
 *   'elements', which triggered Canvas.renderAll(). This chain IS correct,
 *   BUT it only works when State.elements[id] exists. Before app.js seeded
 *   State with the hero-card, id was null or missing — silent fail.
 *   Now that State is seeded in app.js, the chain works. We also call
 *   Canvas.renderAll() explicitly after each property change as a safety net
 *   so live updates are instant regardless of notification timing.
 */

const Panel = (/** Initialize the panel module in its private scope. */ function () {

  let _layerRebuildPending = false;

  // ── Right panel tabs ──────────────────────────
  /** Set panel tab. */
  function setPanelTab(tab) {
    document.querySelectorAll('.panel-tab').forEach(/** Apply btn.classList.toggle to this entry. */ btn => {
      btn.classList.toggle('active', btn.dataset.panel === tab);
    });
    document.querySelectorAll('.panel-more-item').forEach(/** Apply item.classList.toggle to this entry. */ item => {
      item.classList.toggle('active', item.dataset.panel === tab);
    });
    document.querySelectorAll('.panel-body').forEach(/** Apply body.classList.toggle to this entry. */ body => {
      body.classList.toggle('hidden', body.id !== 'panel-' + tab);
    });
    State.set('panelTab', tab);
    if (tab === 'code')      refreshCode();
    if (tab === 'variables' && window.VariablesPanel) VariablesPanel.render();
    if (tab === 'textstyles') { if (typeof TextStyles !== 'undefined') TextStyles.render(); }
    if (tab === 'proto') {
      const selId = State.get('selectedElementId');
      if (selId && window.Proto) Proto.refreshPanel(selId);
    }
    // Pill is redundant when Code tab is already open
    requestAnimationFrame(_updateCodePill);
  }


  // ── Smart update — routes to group child if inside group edit ──────────
  /** Compute resolved el. Returns raw. */
  function _resolvedEl(id) {
    const raw = id ? State.getElement(id) : null;
    if (!raw) return null;
    if (typeof CanvasFeatures !== 'undefined' && CanvasFeatures.resolveElement) {
      return CanvasFeatures.resolveElement(raw);
    }
    return raw;
  }

  /** Compute selected resolved. Returns the result of _resolvedEl. */
  function _selectedResolved() {
    return _resolvedEl(State.get('selectedElementId'));
  }

  /** Show the active device and expose individual override resets without adding boxed controls. */
  function _updateBreakpointEditBanner(el) {
    let banner=document.getElementById('prop-bp-edit-banner');
    const host=document.getElementById('panel-properties');if(!host)return;
    if(!el){banner?.remove();return;}
    const features=typeof CanvasFeatures!=='undefined'?CanvasFeatures:null,bpId=features?.getActiveBreakpointId()||'desktop';
    const bp=features?.getBreakpoints().find(/** Find the current device's display name. */ item=>item.id===bpId);
    const manual=bpId==='desktop'?{}:el.responsive?.[bpId]||{};
    const signature=JSON.stringify([el.id,bpId,el.responsive,el.visible,el.locked,el._groupChild,features?.isAutoFitEnabled()]);
    if(banner?.dataset.signature===signature)return;
    const expanded=banner?.querySelector('[data-device-changes]')?.open||false,visibilityExpanded=banner?.querySelector('#ww-device-visibility')?.open||false,visibilityFocus=banner?.querySelector('#ww-device-visibility')?.contains(document.activeElement),hadFocus=banner?.contains(document.activeElement);
    if(!banner){banner=document.createElement('section');banner.id='prop-bp-edit-banner';host.prepend(banner);}
    banner.dataset.signature=signature;banner.replaceChildren();
    const heading=document.createElement('strong');heading.textContent=(bp?.name||bpId)+' · '+(bpId==='desktop'?'Base layout':Object.keys(manual).length?'Custom values':'Inherited layout');banner.appendChild(heading);
    const note=document.createElement('p');note.textContent=bpId==='desktop'?'Base values are used on other devices unless overridden.':'Position, size, rotation and supported appearance edits apply to this device. Other settings remain shared.';banner.appendChild(note);
    const visibility=document.createElement('details');visibility.id='ww-device-visibility';visibility.open=visibilityExpanded;
    const visibilitySummary=document.createElement('summary');visibilitySummary.textContent='Device visibility';visibility.appendChild(visibilitySummary);
    ['tablet','mobile'].forEach(/** Offer independent visibility changes and a return to base inheritance. */ device=>{
      const deviceName=device==='mobile'?'Mobile':'Tablet',override=el.responsive?.[device]?.visible,shown=override===undefined?el.visible!==false:override!==false;
      const row=document.createElement('div');row.className='ww-responsive-change';
      const label=document.createElement('span');label.textContent=deviceName+' · '+(shown?'Visible':'Hidden')+(override===undefined?' (base)':'');
      const toggle=document.createElement('button');toggle.type='button';toggle.textContent=shown?'Hide':'Show';toggle.dataset.visibilityDevice=device;toggle.setAttribute('aria-label',(shown?'Hide':'Show')+' on '+deviceName);toggle.disabled=!!(el.locked||el._groupChild);
      toggle.addEventListener('click',/** Apply only this layer's target-device visibility. */ ()=>features.setDeviceVisibility(el.id,device,!shown));row.append(label,toggle);
      if(override!==undefined){const inherit=document.createElement('button');inherit.type='button';inherit.textContent='Use base';inherit.setAttribute('aria-label','Use base visibility on '+deviceName);inherit.disabled=toggle.disabled;inherit.addEventListener('click',/** Remove just the visibility override while retaining other target edits. */ ()=>features.setDeviceVisibility(el.id,device,null));row.appendChild(inherit);}
      visibility.appendChild(row);
    });banner.appendChild(visibility);
    if(bpId==='desktop'||!Object.keys(manual).length){if(hadFocus){if(visibilityFocus)visibilitySummary.focus();else{heading.tabIndex=-1;heading.focus();}}return;}
    const details=document.createElement('details');details.dataset.deviceChanges='';details.open=expanded;
    const summary=document.createElement('summary');summary.textContent='Device changes ('+Object.keys(manual).length+')';details.appendChild(summary);
    const names={x:'Horizontal position',y:'Vertical position',width:'Width',height:'Height',fontSize:'Font size',fill:'Fill',textColor:'Text color',visible:'Visibility',opacity:'Opacity',text:'Text',fontWeight:'Font weight',autoLayout:'Stack layout',textWrap:'Text wrap',rotation:'Rotation'};
    Object.entries(manual).forEach(/** Render safe text values and a property-specific reset action. */ ([key,value])=>{
      const row=document.createElement('div');row.className='ww-responsive-change';
      const label=document.createElement('span');label.textContent=(names[key]||key)+': '+(key==='autoLayout'?Object.entries(value||{}).map(/** Describe overridden layout settings without displaying raw object text. */ ([setting,chosen])=>setting+': '+(typeof chosen==='object'?'custom':chosen)).join(', '):String(value));label.title=label.textContent;
      const button=document.createElement('button');button.type='button';button.textContent='Reset';button.dataset.responsiveReset=key;button.setAttribute('aria-label','Reset '+(names[key]||key)+' on '+(bp?.name||bpId));button.disabled=!!(el.locked||el._groupChild);
      button.addEventListener('click',/** Reset this property only and refresh both resolved fields and canvas. */ ()=>features.resetResponsiveProperties([el.id],[key]));row.append(label,button);details.appendChild(row);
    });
    const reset=document.createElement('button');reset.type='button';reset.textContent='Reset all device changes';reset.id='ww-reset-device-changes';reset.disabled=!!(el.locked||el._groupChild);
    reset.addEventListener('click',/** Restore inherited values only for this selected layer and device. */ ()=>features.resetResponsiveProperties([el.id]));details.appendChild(reset);
    const target=bpId==='mobile'?'tablet':'mobile',targetName=target==='mobile'?'Mobile':'Tablet';
    const copy=document.createElement('button');copy.type='button';copy.id='ww-copy-device-changes';copy.textContent='Copy changes to '+targetName;copy.disabled=!!(el.locked||el._groupChild);
    copy.addEventListener('click',/** Copy this layer's manual values to the other small-screen device, keeping unmatched overrides. */ ()=>{
      const count=features.copyResponsiveProperties([el.id],bpId,target);
      if(typeof UI!=='undefined')UI.showToast?.(count?'Changes copied to '+targetName:'No editable changes to copy');
    });details.appendChild(copy);
    const hint=document.createElement('p');hint.className='ww-responsive-copy-hint';hint.textContent='Copy replaces matching values on the other device. Other changes stay.';details.appendChild(hint);banner.appendChild(details);
    if(hadFocus)(visibilityFocus?visibilitySummary:summary).focus();
  }

  // Icons expose fill, text color, border, and font size. Those write the
  // stroke color and the box size the canvas actually paints.
  /** Compute expand icon props. Returns next. */
  function _expandIconProps(el, props) {
    if (!el || el.type !== 'svg' || !props) return props;
    const next = Object.assign({}, props);
    const chosen = [next.strokeColor, next.textColor, next.borderColor, next.fill]
      .find(/** Reuse c and exclude c against none and exclude c against transparent. */ function (c) { return c && c !== 'none' && c !== 'transparent'; });
    if (chosen) {
      next.strokeColor = chosen;
      if (!next.fill || next.fill === 'none' || next.fill === 'transparent') next.fill = chosen;
    }
    if (next.borderWidth > 0) next.strokeWidth = next.borderWidth;
    if (next.fontSize != null && next.width == null && next.height == null) {
      next.width = next.fontSize;
      next.height = next.fontSize;
    }
    return next;
  }

  /** Update el. Marks the document as changed. */
  function _updateEl(id, props, silent) {
    const el = State.getElement(id);
    if (!el) return;
    props = _expandIconProps(el, props);
    if (el._groupChild) {
      if (silent) {
        State.updateGroupChildSilent(id, props);
        if (window.Canvas && Canvas.markDirty) Canvas.markDirty(id);
      } else State.updateGroupChild(id, props);
    } else {
      if (silent) {
        State.updateElementSilent(id, props);
        if (window.Canvas && Canvas.markDirty) Canvas.markDirty(id);
      } else State.updateElement(id, props);
    }
  }

  // ── Left sidebar tabs ─────────────────────────
  /** Set sidebar tab. */
  function setSidebarTab(tab) {
    document.querySelectorAll('.sidebar-tab').forEach(/** Apply btn.classList.toggle to this entry. */ btn => {
      btn.classList.toggle('active', btn.dataset.sidebarTab === tab);
    });
    document.querySelectorAll('.sidebar-panel').forEach(/** Apply p.classList.toggle to this entry. */ p => {
      p.classList.toggle('active', p.id === 'panel-' + tab);
    });
    State.set('sidebarTab', tab);
  }

  // ── View mode ─────────────────────────────────
  /** Set view mode. */
  function setViewMode(mode) {
    document.querySelectorAll('[data-view]').forEach(/** Apply btn.classList.toggle to this entry. */ btn => {
      btn.classList.toggle('active', btn.dataset.view === mode);
    });
    State.set('viewMode', mode);

    const sidebar    = document.getElementById('sidebar-left');
    const panelRight = document.getElementById('panel-right');

    // Remove all view-mode body classes
    document.body.classList.remove('view-mode-design', 'view-mode-proto', 'view-mode-code', 'view-mode-split');
    document.body.classList.add('view-mode-' + mode);

    if (mode === 'design') {
      if (sidebar)    { sidebar.classList.remove('collapsed'); }
      if (panelRight) { panelRight.classList.remove('collapsed'); }
      document.body.classList.remove('sidebar-collapsed', 'panel-right-collapsed');
      setPanelTab('properties');
      if (window.Proto && Proto.isProto()) Proto.setMode('design');
      if (typeof Canvas !== 'undefined' && Canvas.renderAll) Canvas.renderAll();

    } else if (mode === 'proto') {
      if (sidebar)    { sidebar.classList.remove('collapsed'); }
      if (panelRight) { panelRight.classList.remove('collapsed'); }
      document.body.classList.remove('sidebar-collapsed', 'panel-right-collapsed');
      setPanelTab('properties');
      if (window.Proto) {
        Proto.setMode('proto');
        if (typeof UI !== 'undefined') UI.showToast('Prototype mode — drag the → handle to link frames');
      }
      if (typeof Canvas !== 'undefined' && Canvas.renderAll) Canvas.renderAll();

    } else if (mode === 'code') {
      if (sidebar)    { sidebar.classList.add('collapsed'); document.body.classList.add('sidebar-collapsed'); }
      if (panelRight) { panelRight.classList.remove('collapsed'); }
      document.body.classList.remove('panel-right-collapsed');
      setPanelTab('code');
      if (window.Proto && Proto.isProto()) Proto.setMode('design');

    } else if (mode === 'split') {
      if (sidebar)    { sidebar.classList.add('collapsed'); document.body.classList.add('sidebar-collapsed'); }
      if (panelRight) { panelRight.classList.remove('collapsed'); }
      document.body.classList.remove('panel-right-collapsed');
      setPanelTab('code');
      if (window.Proto && Proto.isProto()) Proto.setMode('design');
    }

    if (window.Icons) Icons.refresh();
  }

  // ── Tool ──────────────────────────────────────
  /** Set tool. */
  function setTool(tool) {
    if (typeof SiteTruth !== 'undefined' && SiteTruth.gateTool) {
      tool = SiteTruth.gateTool(tool);
    }
    document.querySelectorAll('[data-tool]').forEach(/** Apply btn.classList.toggle and btn.setAttribute to this entry. */ btn => {
      if (btn.disabled && btn.dataset.tool !== 'select') return;
      btn.classList.toggle('active', btn.dataset.tool === tool);
      btn.setAttribute('aria-pressed', String(btn.dataset.tool === tool));
    });
    const surface = document.getElementById('canvas-surface');
    if (surface) {
      const cursorMap = {
        select: 'default', rect: 'crosshair', ellipse: 'crosshair',
        text: 'text', frame: 'crosshair', pen: 'crosshair',
        'pen-edit': 'crosshair', pencil: 'crosshair',
        image: 'crosshair', component: 'crosshair',
      };
      surface.style.cursor = cursorMap[tool] || 'default';
    }
    State.set('tool', tool);
  }

  // ── Code panel ───────────────────────────────
  let currentLang  = 'html';
  let _codeScope   = 'element'; // 'element' | 'page'
  let _quickcodeLang = 'html';  // tracks the quickcode bar's selected language

  /** Set code scope. */
  function _setCodeScope(scope) {
    _codeScope = scope;
    document.querySelectorAll('.code-scope-btn').forEach(/** Update btn.style.background, btn.style.color from document.querySelectorAll. */ btn => {
      const active = btn.dataset.scope === scope;
      btn.classList.toggle('active', active);
      btn.style.background = active ? 'var(--color-background-secondary)' : 'none';
      btn.style.color      = active ? 'var(--color-text-primary)' : 'var(--color-text-secondary)';
    });
    refreshCode();
  }

  /** Read raw code. */
  function _getRawCode() {
    if (_codeScope === 'page') {
      return CodeGen.generatePage(currentLang) || '';
    }
    return CodeGen.getRaw(currentLang, State.get('selectedElementId')) || '';
  }

  /** Set code lang. */
  function setCodeLang(lang) {
    currentLang = lang;
    State.set('codeLang', lang);
    document.querySelectorAll('.code-lang-btn').forEach(/** Apply btn.classList.toggle to this entry. */ btn => {
      btn.classList.toggle('active', btn.dataset.lang === lang);
    });
    refreshCode();
  }

  // ── Two-way code editor state ─────────────────
  let _codeEditing      = false;   // true while textarea is open
  let _codeEditTimer    = null;    // debounce handle for parse-and-apply
  let _exitCodeEditMode = null;    // set by _initCodeEditor, called on selection change

  /** Check whether code editing. Returns code editing. */
  function _isCodeEditing() { return _codeEditing; }

  // ══════════════════════════════════════════════════
  // STREAMING ENGINE + DOPAMINE
  // Typewriter-streams generated code into the panel.
  // _fireDopamine() fires after each stream: flashes the panel,
  // scatters sparks, and pulses the source canvas element to
  // reinforce the design → code transformation visually.
  // ══════════════════════════════════════════════════
  let _streamTimer   = null;
  let _dopamineTimer = null;
  let _lastStreamId  = 0;

  /** Cancel stream. */
  function _cancelStream() {
    if (_streamTimer)   { cancelAnimationFrame(_streamTimer); clearTimeout(_streamTimer); _streamTimer = null; }
    if (_dopamineTimer) { clearTimeout(_dopamineTimer); _dopamineTimer = null; }
    _lastStreamId++;
  }

  /** Compute fire dopamine. */
  function _fireDopamine(lineCount, elapsedMs) {
    const overlay   = document.getElementById('code-dopamine-overlay');
    const particles = document.getElementById('dopamine-particles');
    if (!overlay) return;

    // Rebuild flash element to re-trigger its CSS animation
    const oldFlash = overlay.querySelector('.dopamine-flash');
    if (oldFlash) oldFlash.remove();
    const flash = document.createElement('div');
    flash.className = 'dopamine-flash';
    overlay.insertBefore(flash, overlay.firstChild);

    // Scatter particle sparks across the panel
    if (particles) {
      particles.innerHTML = '';
      const count = Math.min(8 + Math.floor(lineCount / 20), 18);
      for (let i = 0; i < count; i++) {
        const p = document.createElement('span');
        p.className = 'dopamine-spark';
        p.style.setProperty('--x',     (10 + Math.random() * 80) + '%');
        p.style.setProperty('--y',     (5  + Math.random() * 70) + '%');
        p.style.setProperty('--dx',    (Math.random() * 60 - 30) + 'px');
        p.style.setProperty('--dy',    (-(20 + Math.random() * 50)) + 'px');
        p.style.setProperty('--delay', (Math.random() * 180) + 'ms');
        p.style.setProperty('--size',  (2 + Math.random() * 3) + 'px');
        particles.appendChild(p);
      }
    }

    // Pulse the selected canvas element — reinforces the design→code link
    const selectedId = State.get('selectedElementId');
    if (selectedId) {
      const elDom = document.querySelector(`[data-element-id="${selectedId}"]`);
      if (elDom) {
        elDom.classList.remove('code-generated');
        void elDom.offsetWidth;
        elDom.classList.add('code-generated');
        setTimeout(/** Defer elDom.classList.remove until this scheduled callback. */ () => elDom.classList.remove('code-generated'), 700);
      }
    }

    overlay.classList.remove('firing');
    void overlay.offsetWidth;
    overlay.classList.add('firing');

    _dopamineTimer = setTimeout(/** Defer overlay.classList.remove until this scheduled callback. */ () => { overlay.classList.remove('firing'); }, 900);
  }

  /** Compute stream code. */
  function _streamCode(highlighted, raw, onDone) {
    const pre    = document.getElementById('code-pre');
    const lineEl = document.getElementById('code-line-count');
    const block  = document.getElementById('code-block');
    if (!pre) { onDone && onDone(); return; }

    const lines      = highlighted.split('\n');
    const totalLines = lines.length;
    const streamId   = ++_lastStreamId;

    // Typewriter speed: 1 line per tick, delay eases down for longer files
    // so a 10-line snippet feels hand-typed and a 200-line file still finishes
    // in a few seconds rather than dragging on forever.
    const DELAY_MS = totalLines <= 20  ? 38
                   : totalLines <= 50  ? 28
                   : totalLines <= 120 ? 18
                   : 10;

    pre.innerHTML = '';
    pre.classList.add('streaming');
    if (block) block.classList.remove('code-updated');

    let lineIdx = 0;
    let built   = '';
    const startTs = performance.now();

    /** Compute step. */
    function step() {
      if (_lastStreamId !== streamId) return; // cancelled by newer call
      built += (lineIdx > 0 ? '\n' : '') + lines[lineIdx];
      lineIdx++;
      pre.innerHTML = built;

      if (lineEl) {
        lineEl.textContent = lineIdx + ' lines';
        lineEl.classList.toggle('counting', lineIdx < totalLines);
      }

      if (lineIdx < totalLines) {
        _streamTimer = setTimeout(step, DELAY_MS);
      } else {
        // ── Stream complete ──
        pre.classList.remove('streaming');
        if (lineEl) { lineEl.textContent = totalLines + ' lines'; lineEl.classList.remove('counting'); }
        if (block)  { block.classList.remove('code-updated'); void block.offsetWidth; block.classList.add('code-updated'); }
        _fireDopamine(raw.split('\n').length, performance.now() - startTs);
        if (window.Icons) Icons.refresh();
        onDone && onDone();
      }
    }

    _streamTimer = setTimeout(step, DELAY_MS);
  }

  // ── Quickcode bar (inline in properties panel) ────────────────────────
  // Shows a mini syntax-highlighted preview + one-click copy without leaving
  // the Design tab. Lang tabs are independent from the main Code tab.

  /** Refresh quickcode. */
  function _refreshQuickcode() {
    const pre = document.getElementById('quickcode-pre');
    if (!pre) return;
    const id = State.get('selectedElementId');
    if (!id) { pre.innerHTML = '<span style="color:var(--color-text-tertiary);font-size:10px;">Select an element</span>'; return; }
    const highlighted = CodeGen.generate(_quickcodeLang, id);
    pre.innerHTML = highlighted || '';
  }

  /** Initialize quickcode. */
  function _initQuickcode() {
    // Lang tab switching
    document.querySelectorAll('.quickcode-lang-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run document.querySelectorAll and document.getElementById. */ () => {
        _quickcodeLang = btn.dataset.lang;
        document.querySelectorAll('.quickcode-lang-btn').forEach(/** Apply b.classList.toggle to this entry. */ b =>
          b.classList.toggle('active', b.dataset.lang === _quickcodeLang)
        );
        // Keep pill label in sync
        const pillLabel = document.getElementById('code-pill-label');
        if (pillLabel) pillLabel.textContent = _quickcodeLang.toUpperCase();
        _refreshQuickcode();
      });
    });

    // Copy button
    const copyBtn = document.getElementById('btn-quickcode-copy');
    if (copyBtn) {
      copyBtn.addEventListener('click', /** Handle click for copyBtn; run CodeGen.getRaw and UI.showToast. */ () => {
        const id  = State.get('selectedElementId');
        const raw = id ? CodeGen.getRaw(_quickcodeLang, id) : '';
        if (!raw) return;
        navigator.clipboard?.writeText(raw).then(/** Continue the init quickcode workflow after completion. */ () => {
          copyBtn.innerHTML = '<i data-lucide="check" style="width:12px;height:12px;pointer-events:none;color:#4ade80;"></i>';
          if (window.Icons) Icons.refresh();
          setTimeout(/** Defer Icons.refresh until this scheduled callback. */ () => {
            copyBtn.innerHTML = '<i data-lucide="copy" style="width:12px;height:12px;pointer-events:none;"></i>';
            if (window.Icons) Icons.refresh();
          }, 1400);
        });
        if (typeof UI !== 'undefined') UI.showToast(`${_quickcodeLang.toUpperCase()} copied`);
      });
    }

    // "Full editor" button → switch to Code tab
    const openBtn = document.getElementById('btn-open-code-tab');
    if (openBtn) {
      openBtn.addEventListener('click', /** Handle click for openBtn; run setPanelTab and setCodeLang. */ () => {
        setPanelTab('code');
        // Sync the main code tab to the same language
        setCodeLang(_quickcodeLang);
      });
    }
  }

  // ── Floating canvas code pill ──────────────────────────────────────────
  // Positioned just above the selected element's bounding box on the canvas.
  // Stays hidden when nothing is selected or the Code tab is already open.

  /** Update code pill. */
  function _updateCodePill() { /* pill removed */ }

  /** Initialize code pill. */
  function _initCodePill() { /* pill removed */ }

  /** Refresh code. */
  function refreshCode() {
    const pre = document.getElementById('code-pre');
    if (!pre) return;
    if (_codeEditing) return;

    _cancelStream();

    const id      = State.get('selectedElementId');
    const el      = State.getElement(id);
    const labelEl = document.getElementById('code-el-label');
    const iconEl  = document.getElementById('code-el-icon');
    const iconMap = { rect: 'square', ellipse: 'circle', text: 'type', frame: 'layout-template', image: 'image', video: 'video', lottie: 'sparkles', pen: 'pen-tool', pencil: 'pencil', component: 'component', group: 'layers-2', svg: 'code-xml' };

    if (_codeScope === 'page') {
      const pg = State.getActivePage();
      if (labelEl) labelEl.textContent = pg ? pg.name : 'Page';
      if (iconEl)  iconEl.setAttribute('data-lucide', 'layout-template');
    } else {
      if (labelEl) labelEl.textContent = el ? el.label : (id ? 'Element' : 'Nothing selected');
      if (iconEl && el) iconEl.setAttribute('data-lucide', iconMap[el.type] || 'square');
    }

    const highlighted = _codeScope === 'page'
      ? CodeGen.generatePageHighlighted(currentLang)
      : CodeGen.generate(currentLang, id);
    const raw = _getRawCode();

    const statusEl = document.getElementById('status-code-info');
    if (statusEl) statusEl.textContent = `… · ${currentLang.toUpperCase()}`;

    const previousRaw = _lastRawCode;
    _lastRawCode = raw;

    _streamCodeWithDiff(highlighted, raw, previousRaw, /** Complete _streamCodeWithDiff; run currentLang.toUpperCase. */ () => {
      const count = raw.split('\n').length;
      if (statusEl) statusEl.textContent = `${count} lines · ${currentLang.toUpperCase()}`;
    });
  }

  // ══════════════════════════════════════════════
  // ══════════════════════════════════════════════════
  // AI ENHANCEMENT ENGINE
  // Sends element + component tree context to Claude
  // and streams back production-quality rewritten code.
  // ══════════════════════════════════════════════════
  // ══════════════════════════════════════════════

  let _lastRawCode    = '';   // for diff tracking
  let _isAIEnhancing  = false;

  // Build rich context about the element and its relationships
  /** Build element context. Returns ctx. */
  function _buildElementContext(el) {
    if (!el) return null;
    const elements   = State.peekElements();
    const layerOrder = State.getLayerOrder();

    // Full page structure — every element summarised for layout awareness
    const pageStructure = layerOrder
      .map(/** Select elements.id. */ id => elements[id])
      .filter(/** Reuse e and exclude e. group child. */ e => e && !e._groupChild)
      .map(/** Build a result with id, label, type, x, y, w. */ e => ({
        id:       e.id,
        label:    e.label,
        type:     e.type,
        x: e.x, y: e.y,
        w: e.width, h: e.height,
        text:     e.text || undefined,
        isTarget: e.id === el.id,
      }));

    // Spatial neighbours — elements within 300px of the target
    const neighbours = pageStructure
      .filter(/** Exclude e.is target. */ e => !e.isTarget)
      .filter(/** Check math.abs against 300 and check math.abs against 300. */ e => Math.abs((e.x + e.w / 2) - (el.x + el.width / 2)) < 300 &&
                   Math.abs((e.y + e.h / 2) - (el.y + el.height / 2)) < 300)
      .slice(0, 6)
      .map(/** Build a result with label, type, w, h, text. */ ({ label, type, w, h, text }) => ({ label, type, w, h, text }));

    // Design tokens currently in use
    const tokens = State.get('tokens') || {};

    // Build rich element summary
    const ctx = {
      // Target element
      label:        el.label,
      type:         el.type,
      dimensions:   `${el.width}×${el.height}px`,
      position:     `x:${el.x} y:${el.y}`,
      fill:         el.fill || 'transparent',
      fillType:     el.fillType || 'solid',
      gradient:     el.gradient || undefined,
      borderRadius: el.borderRadius || 0,
      borderWidth:  el.borderWidth  || 0,
      borderColor:  el.borderColor  || undefined,
      shadow:       el.shadow       || undefined,
      opacity:      el.opacity !== 100 ? el.opacity : undefined,
      fontSize:     el.fontSize,
      fontWeight:   el.fontWeight,
      fontFamily:   el.fontFamily   || undefined,
      textAlign:    el.textAlign    || undefined,
      textColor:    el.textColor    || undefined,
      text:         el.text         || null,
      autoLayout:   el.autoLayout?.enabled ? el.autoLayout : undefined,
      children:     (el.children || []).map(/** Build a result with type, label, text, fill, w, h. */ c => ({
        type: c.type, label: c.label,
        text: c.text || undefined,
        fill: c.fill, w: c.width, h: c.height,
      })),
      // Relationships
      neighbours,
      protoLinks: State.getProtoLinksFrom(el.id).map(/** Build a result with trigger, action. */ l => ({ trigger: l.trigger, action: l.action })),
      isComponent: el._isMain || !!el.mainId,
      // Page-wide context
      frameSize:   `${State.get('frameWidth')}×${State.get('frameHeight')}`,
      totalElements: pageStructure.length,
      pageStructure: pageStructure.slice(0, 20), // cap to avoid huge prompts
      designTokens: Object.keys(tokens).length ? tokens : undefined,
    };
    return ctx;
  }

  // AI prompt builder — different per language for best results
  /** Build ai prompt. */
  function _buildAIPrompt(lang, rawCode, elContext) {
    const ctx = elContext ? JSON.stringify(elContext, null, 2) : 'No context';

    const langGuide = {
      html:     'Semantic HTML5 + companion CSS. Use meaningful class names, proper aria attributes, real comments that explain purpose not just structure.',
      css:      'Production CSS. Group related properties, add a clear comment header, use custom properties for repeated values, add transition for interactive states.',
      react:    'React functional component with TypeScript. Use descriptive prop names, add JSDoc comments, handle edge cases, make it actually reusable.',
      tailwind: 'Tailwind utility classes. Prefer semantic groupings, add responsive variants where sensible, use arbitrary values sparingly.',
      js:       'Vanilla JS. Use const/let correctly, add error handling, descriptive variable names, comments explaining WHY not just what.',
      modules:  'CSS Modules. Clean class names in camelCase, group by concern, add responsive variants.',
    };

    return `You are a senior frontend developer reviewing auto-generated code from a design tool.
The context below includes the full page structure so you can infer purpose from layout relationships.

ELEMENT CONTEXT:
${ctx}

LANGUAGE TARGET: ${lang.toUpperCase()}
GUIDE: ${langGuide[lang] || langGuide.html}

AUTO-GENERATED CODE (rewrite this):
\`\`\`
${rawCode}
\`\`\`

REWRITE RULES:
1. Keep ALL the same visual properties — same dimensions, colors, spacing, typography
2. Use the pageStructure and neighbours to infer the element's real purpose (e.g. if it sits above a list of cards it's likely a page header)
3. Replace generic class names with names that reflect inferred real purpose
4. Add 2–4 inline comments explaining intent, not syntax
5. If there are children or neighbours, structure the code to reflect that relationship
6. Add interaction states (hover, focus, active) appropriate for the element type and purpose
7. If designTokens are present, reference them as CSS custom properties
8. Make it look like a senior dev wrote it from scratch — not generated
9. Output ONLY the code, no explanation, no markdown fences`;
  }

  /** Compute stream ai enhancement. Performs a network request. */
  async function _streamAIEnhancement(lang, rawCode, elContext) {
    const btn      = document.getElementById('btn-ai-enhance');
    const aiBar    = document.getElementById('code-ai-bar');
    const aiLabel  = document.getElementById('code-ai-label');
    const aiDot    = document.getElementById('code-ai-dot');
    const aiBadge  = document.getElementById('code-ai-badge');
    const pre      = document.getElementById('code-pre');
    const block    = document.getElementById('code-block');

    if (_isAIEnhancing || !pre) return;
    _isAIEnhancing = true;
    _cancelStream();

    // UI: loading state
    if (btn)    { btn.classList.add('loading'); btn.title = 'AI enhancing…'; }
    if (aiBar)  { aiBar.classList.remove('done'); aiBar.classList.add('visible'); }
    if (aiLabel) aiLabel.textContent = 'Enhancing with AI…';

    const prompt = _buildAIPrompt(lang, rawCode, elContext);

    try {
      const apiBase = window._more_API_BASE || 'http://localhost:3001';
      const headers = { 'Content-Type': 'application/json' };
      const token = localStorage.getItem('more_api_token');
      if (token) headers.Authorization = `Bearer ${token}`;

      const response = await fetch(`${apiBase}/ai/messages`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          max_tokens: 1000,
          messages: [{ role: 'user', content: prompt }],
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(/** Handle a rejected stream ai enhancement operation. */ () => ({}));
        throw new Error(err.error || `API error ${response.status}`);
      }

      const data = await response.json();
      const aiRaw = data.text || '';

      // Clean and highlight the result
      const cleaned     = _stripCodeFences(aiRaw).trim();
      const highlighted = _highlightCode(lang, cleaned);

      // Show diff vs previous code then stream in
      _streamCodeWithDiff(highlighted, cleaned, _lastRawCode, /** Complete _streamCodeWithDiff; run aiBar.classList.add and block.classList.remove. */ () => {
        _lastRawCode = cleaned;
        if (aiBar)  { aiBar.classList.add('done'); }
        if (aiLabel) aiLabel.textContent = `AI enhanced — ${cleaned.split('\n').length} lines, production ready`;
        if (block)  { block.classList.remove('ai-enhanced'); void block.offsetWidth; block.classList.add('ai-enhanced'); }
        setTimeout(/** Defer aiBar.classList.remove until this scheduled callback. */ () => { if (aiBar) aiBar.classList.remove('visible', 'done'); }, 4000);
      });

    } catch (err) {
      console.error('AI enhance error:', err);
      if (aiLabel) aiLabel.textContent = `Enhancement failed — ${err.message}`;
      if (aiBar)   { aiBar.style.background = '#fef2f2'; aiBar.style.color = '#991b1b'; aiBar.style.borderBottomColor = '#fca5a5'; }
      setTimeout(/** Defer aiBar.classList.remove until this scheduled callback. */ () => { if (aiBar) { aiBar.classList.remove('visible'); aiBar.style.cssText = ''; } }, 3000);
    } finally {
      _isAIEnhancing = false;
      if (btn) { btn.classList.remove('loading', 'enhanced'); btn.title = 'Enhance with AI'; }
    }
  }

  /** Compute strip code fences. Returns the result of text.replace.replace.trim. */
  function _stripCodeFences(text) {
    return text
      .replace(/^```[\w]*\n?/m, '')
      .replace(/\n?```$/m, '')
      .trim();
  }

  // Route to the right syntax highlighter
  /** Compute highlight code. Returns raw. */
  function _highlightCode(lang, raw) {
    if (!raw) return '';
    switch (lang) {
      case 'html': case 'tailwind': return CodeGen.generate ? _rehighlight('html', raw) : raw;
      case 'css':  case 'modules':  return _rehighlight('css', raw);
      case 'react':                 return _rehighlight('react', raw);
      case 'js':                    return _rehighlight('js', raw);
      default: return raw;
    }
  }

  /** Compute rehighlight. Returns the transformed text. */
  function _rehighlight(type, raw) {
    // Access CodeGen's internal Highlight — it's exposed via generate() which
    // returns highlighted HTML. We replicate by calling the public API with a
    // fake element, but it's cleaner to just call the highlighter directly.
    // Since Highlight is private inside CodeGen's IIFE, we create a temp element
    // and let generate() handle it, or fall back to plain text.
    try {
      // Use a hidden textarea trick: inject raw into a temp pre to get back highlighted
      const tmp = document.createElement('pre');
      tmp.style.display = 'none';
      document.body.appendChild(tmp);
      // Generate highlighted by telling CodeGen to highlight raw directly
      // CodeGen.generate returns highlighted HTML — we pass raw through its highlighter
      // via the getRaw + re-highlight path (CodeGen exposes this indirectly)
      document.body.removeChild(tmp);
    } catch (_) {}
    // Fallback: escape and return — streaming will show plain but functional code
    return raw.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  // ══════════════════════════════════════════════
  // LIVE DIFF ENGINE
  // Compares old vs new code lines, marks new/changed
  // lines with a green flash when code updates
  // ══════════════════════════════════════════════

  /** Compute diff. Returns new idx. */
  function _computeDiff(oldRaw, newRaw) {
    const oldLines = oldRaw ? oldRaw.split('\n') : [];
    const newLines = newRaw ? newRaw.split('\n') : [];
    const oldSet   = new Set(oldLines);
    // Returns set of line indices (in newLines) that are new or changed
    const newIdx   = new Set();
    newLines.forEach(/** Apply newIdx.add to this entry. */ (line, i) => {
      if (!oldSet.has(line)) newIdx.add(i);
    });
    return newIdx;
  }

  /** Compute stream code with diff. */
  function _streamCodeWithDiff(highlighted, raw, previousRaw, onDone) {
    const pre    = document.getElementById('code-pre');
    const lineEl = document.getElementById('code-line-count');
    const block  = document.getElementById('code-block');
    if (!pre) { onDone && onDone(); return; }

    const newLineIndices = _computeDiff(previousRaw, raw);
    const lines          = highlighted.split('\n');
    const totalLines     = lines.length;
    const streamId       = ++_lastStreamId;

    const DELAY_MS = totalLines <= 20  ? 38
                   : totalLines <= 50  ? 28
                   : totalLines <= 120 ? 18
                   : 10;

    pre.innerHTML = '';
    pre.classList.add('streaming');
    if (block) block.classList.remove('code-updated', 'ai-enhanced');

    let lineIdx = 0;
    const startTs = performance.now();

    /** Compute step. */
    function step() {
      if (_lastStreamId !== streamId) return;

      const span = document.createElement('span');
      span.style.display = 'block';
      if (newLineIndices.has(lineIdx)) {
        span.className = 'code-line-new';
      }
      span.innerHTML = lines[lineIdx];
      pre.appendChild(span);
      if (lineIdx < totalLines - 1) pre.appendChild(document.createTextNode('\n'));
      lineIdx++;

      if (lineEl) {
        lineEl.textContent = lineIdx + ' lines';
        lineEl.classList.toggle('counting', lineIdx < totalLines);
      }

      if (lineIdx < totalLines) {
        _streamTimer = setTimeout(step, DELAY_MS);
      } else {
        pre.classList.remove('streaming');
        if (lineEl) { lineEl.textContent = totalLines + ' lines'; lineEl.classList.remove('counting'); }
        if (block)  { block.classList.remove('code-updated'); void block.offsetWidth; block.classList.add('code-updated'); }
        const elapsed = performance.now() - startTs;
        _fireDopamine(raw.split('\n').length, elapsed);
        if (window.Icons) Icons.refresh();
        onDone && onDone();
      }
    }

    _streamTimer = setTimeout(step, DELAY_MS);
  }

  /** Copy code. */
  function copyCode() {
    const raw = _getRawCode();
    navigator.clipboard.writeText(raw).then(/** Continue the copy code workflow after completion. */ () => {
      const btn = document.getElementById('btn-copy-code');
      if (btn) btn.classList.add('copied');
      setTimeout(/** Defer document.getElementById and b.classList.remove until this scheduled callback. */ () => {
        const b = document.getElementById('btn-copy-code');
        if (b) b.classList.remove('copied');
      }, 1800);
      UI.showToast('Code copied to clipboard');
    }).catch(/** Handle a rejected copy code operation; run UI.showToast. */ () => UI.showToast('Copy failed'));
  }

  /** Download code. */
  function downloadCode() {
    const raw    = _getRawCode();
    const extMap = { html: 'html', css: 'css', modules: 'module.css', js: 'js', react: 'jsx', tailwind: 'html' };
    const ext    = extMap[currentLang] || 'txt';
    let name;
    if (_codeScope === 'page') {
      const pg = State.getActivePage();
      name = (pg ? pg.name : 'page').toLowerCase().replace(/\s+/g, '-');
    } else {
      const el = State.getSelectedElement();
      name = el ? el.label.toLowerCase().replace(/\s+/g, '-') : 'component';
    }
    const blob = new Blob([raw], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href: url, download: `${name}.${ext}` });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    UI.showToast(`Downloaded ${name}.${ext}`);
  }

  // ── Code formatter ────────────────────────────
  // Lightweight indent formatter — no external dep required.
  // Handles HTML/CSS/JS/JSX well enough to clean up generated code.
  /** Format code. */
  function formatCode() {
    const raw  = _getRawCode();
    const lang = currentLang;
    let formatted;
    try {
      if (lang === 'css' || lang === 'modules') {
        formatted = _formatCSS(raw);
      } else if (lang === 'js' || lang === 'react') {
        formatted = _formatJS(raw);
      } else {
        // html / tailwind
        formatted = _formatHTML(raw);
      }
    } catch (e) {
      formatted = raw; // fall back silently
    }
    // Write the formatted code back into the pre and exit edit mode
    const pre = document.getElementById('code-pre');
    if (pre) {
      const highlighted = CodeGen.highlight ? CodeGen.highlight(formatted, lang)
        : (formatted || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      pre.innerHTML = highlighted;
    }
    _codeEditing = false;
    UI.showToast('Code formatted');
  }

  /** Format html. Returns the result of lines.map.join. */
  function _formatHTML(code) {
    const lines = code.split('\n');
    let indent = 0;
    const INDENT = '  ';
    const voidTags = new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
    return lines.map(/** Reuse out. */ raw => {
      const line = raw.trim();
      if (!line) return '';
      const closeMatch = line.match(/^<\/([a-zA-Z0-9-]+)/);
      const openMatch  = line.match(/^<([a-zA-Z0-9-]+)/);
      const isSelfClose = line.endsWith('/>') || (openMatch && voidTags.has((openMatch[1] || '').toLowerCase()));
      const isClose = !!closeMatch;
      const isOpen  = !!openMatch && !isClose && !isSelfClose;
      const hasBoth = openMatch && line.includes(`</${openMatch[1]}`);
      if (isClose && !hasBoth) indent = Math.max(0, indent - 1);
      const out = INDENT.repeat(indent) + line;
      if (isOpen && !hasBoth) indent++;
      return out;
    }).join('\n');
  }

  /** Format css. Returns the result of code.replace.replace.replace.replace.replace.trim. */
  function _formatCSS(code) {
    // Normalize: one rule per line, braces on same line, properties indented
    return code
      .replace(/\s*\{\s*/g, ' {\n  ')
      .replace(/;\s*/g, ';\n  ')
      .replace(/\s*\}\s*/g, '\n}\n')
      .replace(/  \n\}/g, '\n}')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  /** Format js. Returns the result of lines.map.join. */
  function _formatJS(code) {
    const lines = code.split('\n');
    let indent = 0;
    const INDENT = '  ';
    return lines.map(/** Reuse out. */ raw => {
      const line = raw.trim();
      if (!line) return '';
      const closes = (line.match(/[}\])](?!=>)/g) || []).length;
      const opens  = (line.match(/[{[(]/g) || []).length;
      const netClose = Math.max(0, closes - opens);
      indent = Math.max(0, indent - netClose);
      const out = INDENT.repeat(indent) + line;
      indent += Math.max(0, opens - closes);
      return out;
    }).join('\n');
  }



  // ── Two-way code editor ───────────────────────
  // Textarea overlay sits on top of the syntax-highlighted <pre>.
  // Key design decisions that fix the "canvas jump" and disappearing element:
  //
  //  1. DEBOUNCE IS 600ms — enough time to finish typing a number.
  //  2. INCOMPLETE VALUE GUARD — parser returns null for partial values like
  //     "" or "4" while typing "420"; we simply skip the update.
  //  3. SILENT PREVIEW — during edit we call State.updateElementSilent()
  //     so the canvas updates visually without pushing history or re-running
  //     refreshCode() (which would overwrite the textarea).
  //  4. COMMIT ON EXIT — full State.updateElement() (with history) fires only
  //     when the user blurs or presses Enter, not on every keystroke.
  //  5. REVERT ON ESCAPE — restores the element to its state before editing began.
  /** Initialize code editor. */
  function _initCodeEditor() {
    const codeBlock = document.getElementById('code-block');
    const pre       = document.getElementById('code-pre');
    const editBar   = document.getElementById('code-edit-bar');
    const revertBtn = document.getElementById('btn-revert-code');
    if (!codeBlock || !pre) return;

    // Textarea overlay
    const ta = document.createElement('textarea');
    ta.id = 'code-editor-textarea';
    ta.setAttribute('spellcheck', 'false');
    ta.setAttribute('autocorrect', 'off');
    ta.setAttribute('autocapitalize', 'off');
    ta.style.cssText = [
      'display:none',
      'position:absolute',
      'inset:0',
      'width:100%',
      'height:100%',
      'padding:var(--space-3, 12px)',
      'font-family:var(--font-code, monospace)',
      'font-size:11.5px',
      'line-height:1.75',
      'color:var(--code-text, #e2e8f0)',
      'background:var(--code-bg, #1e293b)',
      'border:none',
      'outline:none',
      'resize:none',
      'box-sizing:border-box',
      'tab-size:2',
      'white-space:pre',
      'overflow:auto',
      'z-index:2',
      'caret-color:#60a5fa',
    ].join(';');
    codeBlock.style.position = 'relative';
    codeBlock.appendChild(ta);

    // Snapshot of element state at the moment editing begins — used by revert
    let _preEditSnapshot = null;

    /** Enter edit mode. */
    function _enterEditMode() {
      if (_codeEditing) return;
      _codeEditing = true;

      const id = State.get('selectedElementId');
      // Save snapshot for revert
      _preEditSnapshot = id ? JSON.parse(JSON.stringify(State.getElement(id))) : null;

      const raw = CodeGen.getRaw(currentLang, id);
      ta.value = raw;
      ta.style.display = 'block';
      pre.style.visibility = 'hidden';
      codeBlock.classList.add('editing');
      editBar && editBar.classList.add('visible');

      // Update edit bar label and run button visibility based on language
      const editLabel = document.getElementById('code-edit-label');
      const runBtn    = document.getElementById('btn-run-code');
      if (editLabel) {
        editLabel.textContent = currentLang === 'js'
          ? 'JS mode — Ctrl+Enter or ▶ Run to apply'
          : 'Editing — changes apply to canvas';
      }
      if (runBtn) runBtn.style.display = currentLang === 'js' ? 'inline-flex' : 'none';

      ta.focus();
      ta.setSelectionRange(0, 0);
    }

    /** Exit edit mode. */
    function _exitEditMode(applyFinal) {
      if (!_codeEditing) return;
      clearTimeout(_codeEditTimer);

      const id = State.get('selectedElementId');

      if (applyFinal && id) {
        // Final commit: parse + push to history
        const props = CodeParser.parse(currentLang, ta.value, id);
        if (props && CodeParser.hasMeaningfulChanges(props, id)) {
          _updateEl(id, props);
        }
      } else if (!applyFinal && id && _preEditSnapshot) {
        // Revert: restore snapshot silently then force one updateElement to push correct state
        State.updateElementSilent(id, _preEditSnapshot);
        Canvas.renderAll();
      }

      _preEditSnapshot = null;
      _codeEditing = false;
      ta.style.display = 'none';
      pre.style.visibility = '';
      codeBlock.classList.remove('editing');
      editBar && editBar.classList.remove('visible');
      refreshCode();
    }

    // ── JS run mode: execute code against canvas API ──────────────────────────
    /** Compute run js code. */
    function _runJSCode() {
      const id = State.get('selectedElementId');
      const code = ta.value;
      if (!code.trim()) return;

      // Build a sandboxed canvas API exposed to the script
      const canvasAPI = {
        /** Add a new element. Returns the created element. */
        add(props) {
          const el = State.addElement(props);
          Canvas.renderAll();
          return el;
        },
        /** Update the currently selected element (or pass an id). */
        update(propsOrId, maybeProps) {
          const targetId = (typeof propsOrId === 'string') ? propsOrId : id;
          const props    = (typeof propsOrId === 'string') ? maybeProps : propsOrId;
          if (!targetId || !props) return;
          State.updateElement(targetId, props);
          Canvas.renderAll();
        },
        /** Remove an element by id (defaults to selected). */
        remove(removeId) {
          const tid = removeId || id;
          if (tid) State.deleteElement(tid);
          Canvas.renderAll();
        },
        /** Get an element by id (defaults to selected). */
        get(getId) {
          return State.getElement(getId || id);
        },
        /** Get all elements as an array. */
        getAll() {
          return State.getLayerOrder().map(/** Read element. */ lid => State.getElement(lid)).filter(Boolean);
        },
        /** Select an element by id. */
        select(selId) {
          State.selectElement(selId);
        },
      };

      try {
        // eslint-disable-next-line no-new-func
        const fn = new Function('canvas', 'element', code);
        fn(canvasAPI, id ? State.getElement(id) : null);
        codeBlock.classList.add('parse-ok');
        setTimeout(/** Defer codeBlock.classList.remove until this scheduled callback. */ () => codeBlock.classList.remove('parse-ok'), 400);
        UI.showToast('Code executed ✓');
        // Exit edit mode and refresh
        _codeEditing = false;
        ta.style.display = 'none';
        pre.style.visibility = '';
        codeBlock.classList.remove('editing');
        editBar && editBar.classList.remove('visible');
        refreshCode();
      } catch (err) {
        codeBlock.classList.add('parse-error');
        setTimeout(/** Defer codeBlock.classList.remove until this scheduled callback. */ () => codeBlock.classList.remove('parse-error'), 400);
        UI.showToast('JS error: ' + err.message);
        console.error('[Code Runner]', err);
      }
    }

    // Click anywhere in the code block to start editing
    codeBlock.addEventListener('click', /** Handle click for codeBlock; run _enterEditMode. */ (e) => {
      if (e.target === revertBtn) return;
      _enterEditMode();
    });

    // Typing → debounced SILENT preview (canvas updates without history)
    // In JS mode, skip live preview — changes apply only on explicit Run / Ctrl+Enter
    ta.addEventListener('input', /** Handle input for ta; run clearTimeout and setTimeout. */ () => {
      if (currentLang === 'js') return;
      clearTimeout(_codeEditTimer);
      _codeEditTimer = setTimeout(/** Defer CodeParser.parse and CodeParser.hasMeaningfulChanges until this scheduled callback. */ () => {
        const id = State.get('selectedElementId');
        if (!id) return;
        let props;
        try {
          props = CodeParser.parse(currentLang, ta.value, id);
        } catch (err) {
          return; // silently ignore parse errors mid-edit
        }
        // Guard: only apply if parse returned a complete, valid set of props
        if (!props || !CodeParser.hasMeaningfulChanges(props, id)) return;
        // Silent update — no history push, no refreshCode() — just move the canvas
        const el = State.getElement(id);
        if (el && el._groupChild) {
          State.updateGroupChildSilent(id, props);
        } else {
          State.updateElementSilent(id, props);
        }
        Canvas.renderAll();
        // Show a subtle pulse on the code block to confirm sync
        codeBlock.classList.add('parse-ok');
        setTimeout(/** Defer codeBlock.classList.remove until this scheduled callback. */ () => codeBlock.classList.remove('parse-ok'), 300);
      }, 600); // 600ms — long enough to finish typing a 3-digit number
    });

    // Tab key → insert 2 spaces
    ta.addEventListener('keydown', /** Handle keydown for ta; run e.preventDefault and _exitEditMode. */ e => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = ta.selectionStart, end = ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(end);
        ta.selectionStart = ta.selectionEnd = s + 2;
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        _exitEditMode(false); // revert
        return;
      }
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        if (currentLang === 'js') {
          _runJSCode();
        } else {
          _exitEditMode(true); // commit
        }
        return;
      }
    });

    // Blur → commit (with small delay so revert button can fire first)
    ta.addEventListener('blur', /** Handle blur for ta; run setTimeout. */ () => {
      setTimeout(/** Defer _exitEditMode until this scheduled callback. */ () => {
        if (_codeEditing && document.activeElement !== ta) {
          _exitEditMode(true);
        }
      }, 150);
    });

    revertBtn && revertBtn.addEventListener('click', /** Handle click for revertBtn; run e.stopPropagation and _exitEditMode. */ (e) => {
      e.stopPropagation();
      _exitEditMode(false);
    });

    // Lang switch → commit current edit first
    document.querySelectorAll('.code-lang-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run _exitEditMode. */ () => {
        if (_codeEditing) _exitEditMode(true);
      });
    });

    _exitCodeEditMode = _exitEditMode;

    // Expose run for the external run-button wiring
    Panel._runJS = _runJSCode;

    // Wire Run button here (inside _initCodeEditor so _runJSCode is in scope)
    const runBtnEl = document.getElementById('btn-run-code');
    if (runBtnEl) {
      runBtnEl.addEventListener('click', /** Handle click for runBtnEl; run e.stopPropagation and _runJSCode. */ (e) => {
        e.stopPropagation();
        _runJSCode();
      });
    }
  }

  // ── Panel section contextual visibility ──────
  /** Update panel sections. */
  function _updatePanelSections(el) {
    // HTML passthrough: only the Web inspector — hide canvas-layer noise
    if (typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.isPassthrough && HtmlWebEdit.isPassthrough()) {
      if (el && HtmlWebEdit.onLayerSelected) HtmlWebEdit.onLayerSelected();
      [
        'prop-section-content', 'prop-section-form', 'prop-section-motion',
        'prop-section-layout', 'prop-section-frame-clip', 'prop-section-autolayout',
        'prop-section-constraints', 'prop-section-component', 'prop-section-interactions',
        'prop-section-pen', 'prop-section-fill', 'prop-section-border',
        'prop-section-shadow', 'prop-section-typography', 'prop-section-codegen',
        'prop-section-quickcode',
      ].forEach(/** Apply _showSection to this entry. */ function (id) { _showSection(id, false); });
      if (HtmlWebEdit.renderPanel) HtmlWebEdit.renderPanel();
      return;
    }

    const type    = el ? el.type : null;
    const isGroup = type === 'group';

    const webSec = document.getElementById('prop-section-web');
    if (webSec) webSec.style.display = 'none';

    // Sections always visible when something is selected
    _showSection('prop-section-layout',   !!el);
    _showSection('prop-section-codegen',  !!el && !isGroup);
    _showSection('prop-section-quickcode', !!el && !isGroup);

    // Fill: hidden for pen and group
    _showSection('prop-section-fill',   !!el && type !== 'text' && type !== 'pen' && !isGroup);

    // Pen path section — only for pen elements
    _showSection('prop-section-pen', !!el && type === 'pen');
    if (el && type === 'pen') _populatePenSection(el);

    // Border: not relevant for text, pen, or group
    _showSection('prop-section-border', !!el && type !== 'text' && type !== 'pen' && !isGroup);

    // Shadow: not for pen or group
    _showSection('prop-section-shadow', !!el && type !== 'pen' && !isGroup);

    // Typography: not for group
    _showSection('prop-section-typography', !!el && !isGroup && (type === 'text' || !!el.text || !!el.textSpans?.length));

    // Content textarea: not for group or form controls (use Form panel)
    _showSection('prop-section-content', !!el && !isGroup && !(window.Forms && Forms.isFormType(type)));

    // Form fields panel
    _showSection('prop-section-form', !!el && window.Forms && Forms.isFormType(type));
    if (el && window.Forms && Forms.isFormType(type)) Forms.populatePanel(el);

    // Image source hint inside content section
    const imgHint = document.getElementById('image-src-hint');
    if (imgHint) imgHint.style.display = (el && (type === 'image' || type === 'video')) ? '' : 'none';
    const pickImg = document.getElementById('btn-pick-image');
    if (pickImg) pickImg.style.display = (el && type === 'video') ? 'none' : '';

    const imageFitCtrl = document.getElementById('image-fit-controls');
    if (imageFitCtrl) imageFitCtrl.style.display = (el && (type === 'image' || type === 'video') && el.src) ? '' : 'none';

    const videoCtrl = document.getElementById('video-playback-controls');
    if (videoCtrl) videoCtrl.style.display = (el && type === 'video') ? '' : 'none';

    const lottieHint = document.getElementById('lottie-src-hint');
    if (lottieHint) lottieHint.style.display = (el && type === 'lottie') ? '' : 'none';
    const lottieCtrl = document.getElementById('lottie-controls');
    if (lottieCtrl) lottieCtrl.style.display = (el && type === 'lottie') ? '' : 'none';

    _showSection('prop-section-motion', !!el && !isGroup && type !== 'pen');
    if (el && typeof MotionPresets !== 'undefined') {
      MotionPresets.renderPanel(document.getElementById('motion-preset-panel'), el.id);
    }

    // Clip mask — show for all except pen/group/text
    const clipField = document.getElementById('clip-mask-field');
    if (clipField) clipField.style.display = (!!el && type !== 'pen' && !isGroup && type !== 'text') ? '' : 'none';

    // Clip content toggle — only frames
    _showSection('prop-section-frame-clip', !!el && type === 'frame');

    // Auto layout: show for rect, frame, group (any container-like element)
    _showSection('prop-section-autolayout', !!el && (type === 'frame' || type === 'rect' || type === 'group' || type === 'component'));

    // Constraints — show for all elements
    _showSection('prop-section-constraints', !!el);
    if (el) _populateConstraints(el);

    // Component panel — show for components and instances
    _showSection('prop-section-component', !!el && (el._isMain || !!el.mainId || type === 'component'));
    if (el && (el._isMain || el.mainId || type === 'component')) _populateComponentPanel(el);

    // Interactions — show for every selected element
    _showSection('prop-section-interactions', !!el);
    if (el) _renderInteractions(el.id);

    // Show group info banner when group selected
    _showGroupBanner(isGroup ? el : null);
  }

  // ══════════════════════════════════════════════
  // ── INTERACTIONS PANEL ────────────────────────
  // ══════════════════════════════════════════════

  // ── Interaction trigger / action / animation options (extended) ──

  const _TRIGGERS = [
    { value: 'click',       label: 'On Click' },
    { value: 'hover',       label: 'On Hover' },
    { value: 'mouseenter',  label: 'Mouse Enter' },
    { value: 'mouseleave',  label: 'Mouse Leave' },
    { value: 'dblclick',    label: 'Double Click' },
    { value: 'keypress',    label: 'Key / Gamepad' },
    { value: 'after_delay', label: 'After Delay' },
    { value: 'load',        label: 'On Load' },
    { value: 'submit',      label: 'On Submit' },
    { value: 'change',      label: 'On Change' },
    { value: 'invalid',     label: 'On Invalid' },
  ];

  const _ACTIONS = [
    { value: 'navigate',       label: 'Navigate to Frame' },
    { value: 'overlay',        label: 'Open Overlay' },
    { value: 'navigate_page',  label: 'Navigate to Page' },
    { value: 'url',            label: 'Open URL' },
    { value: 'scroll',         label: 'Scroll to Element' },
    { value: 'swap_component', label: 'Swap Component' },
    { value: 'back',           label: 'Go Back' },
    { value: 'show_validation', label: 'Show Validation' },
    { value: 'hide_validation', label: 'Hide Validation' },
    { value: 'set_variable',   label: 'Save to Variable' },
  ];

  const _ANIMATIONS = [
    { value: 'none',           label: 'Instant' },
    { value: 'fade',           label: 'Dissolve' },
    { value: 'slide-left',     label: 'Slide Left' },
    { value: 'slide-right',    label: 'Slide Right' },
    { value: 'slide-up',       label: 'Slide Up' },
    { value: 'slide-down',     label: 'Slide Down' },
    { value: 'spring',         label: 'Spring' },
    { value: 'spring-gentle',  label: 'Spring (Gentle)' },
    { value: 'spring-bouncy',  label: 'Spring (Bouncy)' },
    { value: 'ease-in',        label: 'Ease In' },
    { value: 'ease-out',       label: 'Ease Out' },
    { value: 'ease-in-out',    label: 'Ease In–Out' },
  ];

  // ── Trigger colors (mirrors proto.js) ─────────────────────────────
  const _TRIGGER_COLORS = {
    click: '#7c3aed', hover: '#0ea5e9', mouseenter: '#06b6d4',
    mouseleave: '#64748b', dblclick: '#ec4899',
    keypress: '#f59e0b', after_delay: '#10b981', load: '#3b82f6',
    submit: '#dc2626', change: '#0d9488', invalid: '#b91c1c',
  };

  /** Compute triggers for element. Returns a derived array. */
  function _triggersForElement(elementId) {
    const el = State.getElement ? State.getElement(elementId) : null;
    const isForm = el && window.Forms && Forms.isFormType(el.type);
    const isField = el && ['form-input', 'form-textarea', 'form-select', 'form-db', 'form-checkbox'].includes(el.type);
    return _TRIGGERS.filter(/** Report success. */ function (t) {
      if (t.value === 'submit') return isForm && (el.type === 'form-container' || el.type === 'form-button');
      if (t.value === 'change' || t.value === 'invalid') return !!isField;
      if (t.value === 'submit' || t.value === 'change' || t.value === 'invalid') return false;
      if (isForm && ['hover', 'mouseenter', 'mouseleave', 'dblclick', 'keypress', 'after_delay'].includes(t.value)) {
        return el.type === 'form-button';
      }
      return true;
    });
  }

  /** Create select. Returns s. */
  function _makeSelect(opts, selected, onChange, style = '') {
    const s = document.createElement('select');
    s.style.cssText = `width:100%;background:var(--surface,#fff);border:1px solid var(--border);border-radius:var(--radius-sm,5px);padding:5px 8px;font-size:11px;color:var(--text-primary);cursor:pointer;outline:none;appearance:none;-webkit-appearance:none;${style}`;
    opts.forEach(/** Update op.value, op.textContent, op.selected from opts. */ o => {
      const op = document.createElement('option');
      op.value = o.value; op.textContent = o.label;
      if (o.value === selected) op.selected = true;
      s.appendChild(op);
    });
    s.addEventListener('change', /** Handle change for s; run onChange. */ () => onChange(s.value));
    return s;
  }

  // ── Helpers ────────────────────────────────────────────────────────
  /** Compute row. Returns row. */
  function _row(labelText, control, minLabelWidth = '56px') {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;gap:6px;';
    if (labelText) {
      const lbl = document.createElement('span');
      lbl.textContent = labelText;
      lbl.style.cssText = `font-size:10px;color:var(--text-secondary);min-width:${minLabelWidth};flex-shrink:0;letter-spacing:0.01em;`;
      row.appendChild(lbl);
    }
    row.appendChild(control);
    return row;
  }

  /** Compute input text. Returns inp. */
  function _inputText(placeholder, value, onSave, width = '100%') {
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.placeholder = placeholder;
    inp.value = value || '';
    inp.style.cssText = `width:${width};background:var(--surface,#fff);border:1px solid var(--border);border-radius:var(--radius-sm,5px);padding:5px 8px;font-size:11px;color:var(--text-primary);outline:none;box-sizing:border-box;transition:border-color 0.12s;font-family:var(--font-ui);`;
    inp.addEventListener('focus', /** Handle focus for inp; update inp.style.borderColor. */ () => inp.style.borderColor = 'rgba(124,58,237,0.5)');
    inp.addEventListener('blur',  /** Handle blur for inp; run onSave. */ () => { inp.style.borderColor = ''; onSave(inp.value); });
    inp.addEventListener('change', /** Handle change for inp; run onSave. */ () => onSave(inp.value));
    inp.addEventListener('keydown', /** Handle keydown for inp; run onSave and inp.blur. */ e => { if (e.key === 'Enter') { onSave(inp.value); inp.blur(); } });
    return inp;
  }

  // ── Build card ─────────────────────────────────────────────────────
  /** Build interaction card. Returns card. */
  function _buildInteractionCard(elementId, link) {
    const linkId = link.id;
    const triggerColor = _TRIGGER_COLORS[link.trigger] || '#7c3aed';

    const card = document.createElement('div');
    card.style.cssText = `
      background: var(--surface, #fff);
      border: 1px solid var(--border);
      border-left: 3px solid ${triggerColor};
      border-radius: var(--radius-md, 8px);
      padding: 10px 11px 10px 11px;
      position: relative;
      transition: border-color 0.15s, box-shadow 0.15s;
      margin-bottom: 5px;
    `;
    card.dataset.linkId = linkId;

    // ── Trigger row ──
    const triggerRow = document.createElement('div');
    triggerRow.style.cssText = 'display:flex;align-items:center;gap:6px;margin-bottom:7px;';

    const triggerIcon = document.createElement('span');
    triggerIcon.style.cssText = `width:6px;height:6px;border-radius:50%;background:${triggerColor};flex-shrink:0;display:inline-block;`;

    const trigLabel = document.createElement('span');
    trigLabel.style.cssText = 'font-size:9.5px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:var(--text-tertiary);flex-shrink:0;';
    trigLabel.textContent = 'Trigger';

    const triggerSel = _makeSelect(_triggersForElement(elementId), link.trigger, /** Complete _makeSelect; run State.updateProtoLink and _refreshTriggerExtras. */ val => {
      State.updateProtoLink(linkId, { trigger: val });
      // Update card accent color
      const newColor = _TRIGGER_COLORS[val] || '#7c3aed';
      card.style.borderLeftColor = newColor;
      triggerIcon.style.background = newColor;
      // Show/hide delay/key fields
      _refreshTriggerExtras(val);
    }, 'flex:1;');

    const delBtn = document.createElement('button');
    delBtn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
    delBtn.style.cssText = 'background:none;border:none;cursor:pointer;color:var(--text-tertiary);padding:3px;border-radius:4px;display:flex;align-items:center;flex-shrink:0;transition:color 0.1s,background 0.1s;';
    delBtn.title = 'Remove interaction';
    delBtn.addEventListener('mouseenter', /** Handle mouseenter for delBtn; update delBtn.style.color and delBtn.style.background. */ () => { delBtn.style.color = '#ef4444'; delBtn.style.background = '#fee2e2'; });
    delBtn.addEventListener('mouseleave', /** Handle mouseleave for delBtn; update delBtn.style.color and delBtn.style.background. */ () => { delBtn.style.color = ''; delBtn.style.background = ''; });
    delBtn.addEventListener('click', /** Handle click for delBtn; run State.removeProtoLinkById and _renderInteractions. */ () => {
      State.removeProtoLinkById(linkId);
      _renderInteractions(elementId);
      if (window.Proto) Proto.refreshPanel(elementId);
    });

    triggerRow.append(triggerIcon, trigLabel, triggerSel, delBtn);
    card.appendChild(triggerRow);

    // ── Trigger-extra fields (key / delay) ──
    const triggerExtras = document.createElement('div');
    triggerExtras.style.cssText = 'margin-bottom:7px;display:none;';

    /** Refresh trigger extras. */
    function _refreshTriggerExtras(trigger) {
      triggerExtras.innerHTML = '';
      if (trigger === 'keypress') {
        const keyInp = _inputText('e.g. Space, Enter, k, Ctrl+k', link.key || '', /** Complete _inputText; run State.updateProtoLink. */ val => {
          State.updateProtoLink(linkId, { key: val });
        });
        triggerExtras.appendChild(_row('Key', keyInp));
        triggerExtras.style.display = 'block';
      } else if (trigger === 'after_delay') {
        const delayWrap = document.createElement('div');
        delayWrap.style.cssText = 'display:flex;align-items:center;gap:4px;width:100%;';
        const delayInp = _inputText('milliseconds', String(link.delay || 1000), /** Complete _inputText; run State.updateProtoLink and parseInt. */ val => {
          State.updateProtoLink(linkId, { delay: parseInt(val) || 1000 });
        }, '100%');
        delayInp.type = 'number';
        delayInp.min = '0';
        delayInp.step = '100';
        const msLabel = document.createElement('span');
        msLabel.textContent = 'ms';
        msLabel.style.cssText = 'font-size:10px;color:var(--text-tertiary);flex-shrink:0;';
        delayWrap.append(delayInp, msLabel);
        triggerExtras.appendChild(_row('Delay', delayWrap));
        triggerExtras.style.display = 'block';
      } else {
        triggerExtras.style.display = 'none';
      }
    }

    _refreshTriggerExtras(link.trigger);
    card.appendChild(triggerExtras);

    // ── Divider ──
    const divider = document.createElement('div');
    divider.style.cssText = 'height:1px;background:var(--border);margin:0 -11px 7px;';
    card.appendChild(divider);

    // ── Action section label ──
    const actionLabel = document.createElement('span');
    actionLabel.style.cssText = 'font-size:9.5px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:var(--text-tertiary);display:block;margin-bottom:5px;';
    actionLabel.textContent = 'Action';
    card.appendChild(actionLabel);

    // ── Action select ──
    const detailsContainer = document.createElement('div');
    detailsContainer.style.cssText = 'display:flex;flex-direction:column;gap:5px;';

    // Animation row — hoisted
    const animDivider = document.createElement('div');
    animDivider.style.cssText = 'height:1px;background:var(--border);margin:4px -11px 6px;';

    const animLabel2 = document.createElement('span');
    animLabel2.style.cssText = 'font-size:9.5px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:var(--text-tertiary);display:block;margin-bottom:5px;';
    animLabel2.textContent = 'Transition';

    const animSel = _makeSelect(_ANIMATIONS, link.animation || 'none', /** Complete _makeSelect; run State.updateProtoLink and _refreshDurationRow. */ val => {
      State.updateProtoLink(linkId, { animation: val });
      _refreshDurationRow(val);
    });

    // Duration input (shown only for non-instant)
    const durationRow = document.createElement('div');
    durationRow.style.cssText = 'display:none;';

    /** Refresh duration row. */
    function _refreshDurationRow(anim) {
      durationRow.innerHTML = '';
      if (!anim || anim === 'none') { durationRow.style.display = 'none'; return; }
      const durWrap = document.createElement('div');
      durWrap.style.cssText = 'display:flex;align-items:center;gap:4px;width:100%;';
      const durInp = _inputText('', String(link.duration || 300), /** Complete _inputText; run State.updateProtoLink and parseInt. */ val => {
        State.updateProtoLink(linkId, { duration: parseInt(val) || 300 });
      }, '100%');
      durInp.type = 'number';
      durInp.min = '50';
      durInp.step = '50';
      const msLbl = document.createElement('span');
      msLbl.textContent = 'ms';
      msLbl.style.cssText = 'font-size:10px;color:var(--text-tertiary);flex-shrink:0;';
      durWrap.append(durInp, msLbl);
      durationRow.appendChild(_row('Duration', durWrap));
      durationRow.style.display = 'block';
    }

    const _refreshAnimSection = /** Refresh anim section. */ (action) => {
      const show = ['navigate','overlay','navigate_page','url','swap_component'].includes(action);
      animDivider.style.display  = show ? '' : 'none';
      animLabel2.style.display   = show ? '' : 'none';
      animSel.parentElement && (animSel.parentElement.style.display = show ? '' : 'none');
      durationRow.style.display  = (show && (link.animation || 'none') !== 'none') ? '' : 'none';
    };

    const actionSel = _makeSelect(_ACTIONS, link.action, /** Complete _makeSelect; run State.updateProtoLink and State.getProtoLinksFrom.find. */ val => {
      State.updateProtoLink(linkId, { action: val });
      const updated = State.getProtoLinksFrom(elementId).find(/** Match l.id to link id. */ l => l.id === linkId);
      _renderActionDetails(detailsContainer, linkId, updated || { ...link, action: val });
      _refreshAnimSection(val);
    });

    card.appendChild(_row('', actionSel));
    card.appendChild(detailsContainer);
    _renderActionDetails(detailsContainer, linkId, link);

    // ── Animation section ──
    card.appendChild(animDivider);
    card.appendChild(animLabel2);

    const animSelRow = document.createElement('div');
    animSelRow.appendChild(_row('', animSel));
    card.appendChild(animSelRow);
    card.appendChild(durationRow);

    _refreshAnimSection(link.action);
    _refreshDurationRow(link.animation || 'none');

    return card;
  }

  /** Render action details. */
  function _renderActionDetails(container, linkId, link) {
    container.innerHTML = '';

    if (link.action === 'navigate' || link.action === 'overlay') {
      const frames = _getFrameOptions();
      if (!frames.length) {
        const hint = document.createElement('div');
        hint.style.cssText = 'font-size:10px;color:var(--text-secondary);padding:2px 0;';
        hint.textContent = link.action === 'overlay'
          ? 'No frames found. Create a Frame to use as overlay.'
          : 'No frames found. Add a Frame element first.';
        container.appendChild(hint);
        return;
      }

      const frameOptions = frames.map(/** Build a result with value, label. */ f => ({ value: f.id, label: f.label || f.id }));
      frameOptions.unshift({ value: '', label: link.action === 'overlay' ? '— choose overlay frame —' : '— choose frame —' });
      const frameSel = _makeSelect(frameOptions, link.targetFrameId || '', /** Complete _makeSelect; run State.updateProtoLink and Proto.refreshPanel. */ val => {
        State.updateProtoLink(linkId, { targetFrameId: val });
        if (window.Proto) Proto.refreshPanel(link.sourceId);
      });
      container.appendChild(_row('To', frameSel));

      // Overlay-specific options
      if (link.action === 'overlay') {
        const posOptions = [
          { value: 'center', label: 'Center' }, { value: 'top', label: 'Top' },
          { value: 'bottom', label: 'Bottom (Sheet)' }, { value: 'left', label: 'Left' },
          { value: 'right', label: 'Right' },
        ];
        const posSel = _makeSelect(posOptions, link.overlayPosition || 'center', /** Complete _makeSelect; run State.updateProtoLink. */ val => {
          State.updateProtoLink(linkId, { overlayPosition: val });
        });
        container.appendChild(_row('Position', posSel));

        const bgInp = _inputText('rgba(0,0,0,0.4)', link.overlayBackground || 'rgba(0,0,0,0.4)', /** Complete _inputText; run State.updateProtoLink. */ val => {
          State.updateProtoLink(linkId, { overlayBackground: val });
        });
        container.appendChild(_row('Backdrop', bgInp));
      }

    } else if (link.action === 'navigate_page') {
      const pages = State.getPages ? State.getPages() : [];
      const activePgId = State.getActivePageId ? State.getActivePageId() : null;
      const otherPages = pages.filter(/** Exclude matching p.id and active pg id. */ p => p.id !== activePgId);

      if (!otherPages.length) {
        const hint = document.createElement('div');
        hint.style.cssText = 'font-size:10px;color:var(--text-secondary);padding:2px 0;';
        hint.textContent = 'No other pages found. Add a page first.';
        container.appendChild(hint);
        return;
      }

      const pageOptions = otherPages.map(/** Build a result with value, label. */ p => ({ value: p.id, label: p.name || p.id }));
      pageOptions.unshift({ value: '', label: '— choose page —' });
      const pageSel = _makeSelect(pageOptions, link.targetPageId || '', /** Complete _makeSelect; run State.updateProtoLink and Proto.refreshPanel. */ val => {
        State.updateProtoLink(linkId, { targetPageId: val });
        if (window.Proto) Proto.refreshPanel(link.sourceId);
      });
      container.appendChild(_row('To', pageSel));

    } else if (link.action === 'url') {
      const urlInp = _inputText('https://example.com', link.url || '', /** Complete _inputText; run CodeGen.safeLinkHref and urlInp.setCustomValidity. */ val => {
        if(val && typeof CodeGen!=='undefined' && CodeGen.safeLinkHref && !CodeGen.safeLinkHref(val)){urlInp.setCustomValidity('Use an http, https, mailto, tel or relative URL');urlInp.reportValidity();return;}
        urlInp.setCustomValidity('');
        State.updateProtoLink(linkId, { url: val });
      });
      container.appendChild(urlInp);

      const targetSel = _makeSelect(
        [{ value: '_blank', label: 'New tab' }, { value: '_self', label: 'Same tab' }],
        link.externalTarget || '_blank',
        /** Complete _makeSelect; update proto link. */ val => State.updateProtoLink(linkId, { externalTarget: val })
      );
      container.appendChild(_row('Open in', targetSel));

    } else if (link.action === 'scroll') {
      const allElements = State.peekElements ? State.peekElements() : {};
      const elements    = allElements && allElements.elements ? allElements.elements : allElements;
      const layerOrder  = State.getLayerOrder ? State.getLayerOrder() : [];
      const allEls      = layerOrder.map(/** Select elements.id. */ id => elements[id]).filter(/** Reuse el and exclude el.visible against false. */ el => el && el.visible !== false);
      const elOptions   = allEls.map(/** Build a result with value, label. */ el => ({ value: el.id, label: el.label || el.type || el.id }));
      elOptions.unshift({ value: '', label: '— choose element —' });

      const elSel = _makeSelect(elOptions, link.scrollTargetId || '', /** Complete _makeSelect; run State.updateProtoLink and Proto.refreshPanel. */ val => {
        State.updateProtoLink(linkId, { scrollTargetId: val });
        if (window.Proto) Proto.refreshPanel(link.sourceId);
      });
      container.appendChild(_row('To', elSel));

      const speedSel = _makeSelect(
        [{ value: 'smooth', label: 'Smooth' }, { value: 'instant', label: 'Instant' }],
        link.scrollBehavior || 'smooth',
        /** Complete _makeSelect; update proto link. */ val => State.updateProtoLink(linkId, { scrollBehavior: val })
      );
      container.appendChild(_row('Scroll', speedSel));

    } else if (link.action === 'swap_component') {
      const propInp = _inputText('Property name', link.variantProp || '', /** Complete _inputText; run State.updateProtoLink. */ val => {
        State.updateProtoLink(linkId, { variantProp: val });
      });
      container.appendChild(_row('Prop', propInp));

      const valInp = _inputText('Value', link.variantVal || '', /** Complete _inputText; run State.updateProtoLink. */ val => {
        State.updateProtoLink(linkId, { variantVal: val });
      });
      container.appendChild(_row('Value', valInp));

      const hint = document.createElement('div');
      hint.style.cssText = 'font-size:10px;color:var(--text-tertiary);padding:3px 0 0;line-height:1.5;';
      hint.textContent = 'Swaps to the named variant on click. Leave blank to toggle a class.';
      container.appendChild(hint);

    } else if (link.action === 'back') {
      const hint = document.createElement('div');
      hint.style.cssText = 'font-size:10px;color:var(--text-secondary);padding:2px 0;';
      hint.textContent = 'Returns to the previous screen in the navigation history.';
      container.appendChild(hint);

    } else if (link.action === 'show_validation' || link.action === 'hide_validation') {
      const allElements = State.peekElements ? State.peekElements() : {};
      const elements    = allElements && allElements.elements ? allElements.elements : allElements;
      const layerOrder  = State.getLayerOrder ? State.getLayerOrder() : [];
      const valEls = layerOrder
        .map(/** Select elements.id. */ id => elements[id])
        .filter(/** Reuse el and check el.type against form-validation. */ el => el && el.type === 'form-validation');
      const valOptions = valEls.map(/** Build a result with value, label. */ el => ({ value: el.id, label: el.label || el.message || el.id }));
      valOptions.unshift({ value: '', label: '— choose message —' });
      const valSel = _makeSelect(valOptions, link.validationTargetId || '', /** Complete _makeSelect; run State.updateProtoLink. */ val => {
        State.updateProtoLink(linkId, { validationTargetId: val });
      });
      container.appendChild(_row('Message', valSel));

    } else if (link.action === 'set_variable') {
      const varInp = _inputText('Variable name', link.variableName || '', /** Complete _inputText; run State.updateProtoLink. */ val => {
        State.updateProtoLink(linkId, { variableName: val });
      });
      container.appendChild(_row('Variable', varInp));
      const hint = document.createElement('div');
      hint.style.cssText = 'font-size:10px;color:var(--text-tertiary);padding:3px 0 0;line-height:1.5;';
      hint.textContent = 'Saves the field value to a design variable / local store on trigger.';
      container.appendChild(hint);
    }

    if (link.trigger === 'submit') {
      const validateRow = document.createElement('label');
      validateRow.style.cssText = 'font-size:11px;display:flex;align-items:center;gap:6px;margin-top:4px;';
      validateRow.innerHTML = '<input type="checkbox" id="link-validate-' + linkId + '"' + (link.validate !== false ? ' checked' : '') + ' /> Validate fields before action';
      const chk = validateRow.querySelector('input');
      chk.addEventListener('change', /** Handle change for chk; run State.updateProtoLink. */ () => State.updateProtoLink(linkId, { validate: chk.checked }));
      container.appendChild(validateRow);
    }
  }

  /**
   * _renderInteractions(elementId)
   * Populates #interactions-list with interaction cards for the given element.
   * Called by populateProperties() and by Proto.refreshPanel() via Panel.renderInteractions.
   */
  function _renderInteractions(elementId) {
    const list    = document.getElementById('interactions-list');
    const empty   = document.getElementById('interactions-empty');
    const addBtn  = document.getElementById('btn-add-interaction');
    if (!list) return;

    list.innerHTML = '';

    const links = (State.getProtoLinksFrom ? State.getProtoLinksFrom(elementId) : []) || [];

    if (empty)  empty.style.display  = links.length ? 'none' : '';
    if (addBtn) {
      // Wire add button once
      if (!addBtn._interactionWired) {
        addBtn._interactionWired = true;
        addBtn.addEventListener('click', /** Handle click for addBtn; run State.getElement and Forms.isFormType. */ () => {
          const id = State.get('selectedElementId');
          if (!id) return;
          const el = State.getElement ? State.getElement(id) : null;
          const isForm = el && window.Forms && Forms.isFormType(el.type);
          const used = new Set((State.getProtoLinksFrom?.(id) || []).map(/** Select l.trigger. */ l => l.trigger));
          const triggerPool = isForm
            ? _triggersForElement(id).map(/** Select t.value. */ t => t.value)
            : ['click','hover','mouseenter','mouseleave','dblclick','keypress','after_delay','load'];
          const trigger = triggerPool.find(/** Exclude used.has. */ t => !used.has(t)) || (isForm ? 'submit' : 'click');
          const defaultAction = (trigger === 'submit' && isForm) ? 'navigate_page' : 'navigate';
          State.addProtoLink?.({ sourceId: id, targetFrameId: null, trigger, action: defaultAction, animation: 'none', validate: true });
          _renderInteractions(id);
          if (window.Proto) Proto._renderAllWires?.();
        });
      }
    }

    links.forEach(/** Apply _buildInteractionCard and list.appendChild to this entry. */ link => {
      const card = _buildInteractionCard(elementId, link);
      if (card) list.appendChild(card);
    });
  }

  /** Read frame options. Returns a derived array. */
  function _getFrameOptions() {
    const allElements = State.peekElements ? State.peekElements() : {};
    const elements    = allElements && allElements.elements ? allElements.elements : allElements;
    const layerOrder  = State.getLayerOrder ? State.getLayerOrder() : [];
    if (!elements || !layerOrder) return [];
    return layerOrder
      .map(/** Select elements.id. */ id => elements[id])
      .filter(/** Reuse el and check el.type against frame or check el.type against rect or check el.type against group. */ el => el && (el.type === 'frame' || el.type === 'rect' || el.type === 'group'));
  }

  // ── Pen / Path properties section ────────────
  /** Compute populate pen section. */
  function _populatePenSection(el) {
    const strokeSwatch = document.getElementById('pen-stroke-swatch');
    const strokeInput  = document.getElementById('pen-stroke-input');
    const strokeWidth  = document.getElementById('pen-stroke-width');
    const fillRow      = document.getElementById('pen-fill-row');
    const fillSwatch   = document.getElementById('pen-fill-swatch');
    const fillInput    = document.getElementById('pen-fill-input');

    const stroke = el.fill || '#111827';
    if (strokeSwatch) strokeSwatch.style.setProperty('--swatch-color', stroke);
    if (strokeInput)  strokeInput.value = stroke;
    if (strokeWidth)  strokeWidth.value = el.borderWidth ?? 2;

    const closed = !!el.penClosed;
    if (fillRow) fillRow.style.display = closed ? '' : 'none';
    if (closed) {
      const pf = el.penFill || 'none';
      if (fillSwatch) fillSwatch.style.setProperty('--swatch-color', pf === 'none' ? 'transparent' : pf);
      if (fillInput)  fillInput.value = pf;
    }
  }

  let _penSectionBound = false;
  /** Bind pen section. */
  function _bindPenSection() {
    if (_penSectionBound) return;
    _penSectionBound = true;

    // Stroke color swatch
    const strokeSwatch = document.getElementById('pen-stroke-swatch');
    if (strokeSwatch) {
      strokeSwatch.addEventListener('click', /** Handle click for strokeSwatch; run State.getElement and ColorPicker.open. */ function () {
        const id = State.get('selectedElementId');
        const el = id && State.getElement(id);
        if (!el || el.type !== 'pen') return;
        ColorPicker.open(this, el.fill || '#111827',
          /** Complete ColorPicker.open; run this.style.setProperty and document.getElementById. */ hex => {
            this.style.setProperty('--swatch-color', hex);
            const si = document.getElementById('pen-stroke-input');
            if (si) si.value = hex;
            _updateEl(id, { fill: hex }, true);
          },
          /** Complete ColorPicker.open; update el. */ hex => _updateEl(id, { fill: hex })
        );
      });
    }

    // Stroke color input
    const strokeInput = document.getElementById('pen-stroke-input');
    if (strokeInput) {
      strokeInput.addEventListener('change', /** Handle change for strokeInput; run _updateEl and document.getElementById. */ function () {
        const id = State.get('selectedElementId');
        if (!id) return;
        const hex = this.value.trim();
        _updateEl(id, { fill: hex });
        const sw = document.getElementById('pen-stroke-swatch');
        if (sw) sw.style.setProperty('--swatch-color', hex);
        _spineRecordColor(hex);
      });
    }

    // Stroke width
    const strokeWidth = document.getElementById('pen-stroke-width');
    if (strokeWidth) {
      strokeWidth.addEventListener('change', /** Handle change for strokeWidth; run _updateEl and parseFloat. */ function () {
        const id = State.get('selectedElementId');
        if (!id) return;
        _updateEl(id, { borderWidth: parseFloat(this.value) || 2 });
      });
    }

    // Close path button
    const closeBtn = document.getElementById('pen-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', /** Handle click for closeBtn; run State.getElement and _updateEl. */ () => {
        const id = State.get('selectedElementId');
        const el = id && State.getElement(id);
        if (!el || el.type !== 'pen' || el.penClosed) return;
        _updateEl(id, { penClosed: true, penFill: 'none' });
        _populatePenSection(State.getElement(id));
        UI.showToast('Path closed');
      });
    }

    // Open path button
    const openBtn = document.getElementById('pen-open-btn');
    if (openBtn) {
      openBtn.addEventListener('click', /** Handle click for openBtn; run State.getElement and _updateEl. */ () => {
        const id = State.get('selectedElementId');
        const el = id && State.getElement(id);
        if (!el || el.type !== 'pen' || !el.penClosed) return;
        _updateEl(id, { penClosed: false });
        _populatePenSection(State.getElement(id));
        UI.showToast('Path opened');
      });
    }

    // Fill color swatch (closed path)
    const fillSwatch = document.getElementById('pen-fill-swatch');
    if (fillSwatch) {
      fillSwatch.addEventListener('click', /** Handle click for fillSwatch; run State.getElement and ColorPicker.open. */ function () {
        const id = State.get('selectedElementId');
        const el = id && State.getElement(id);
        if (!el || el.type !== 'pen') return;
        const init = (el.penFill && el.penFill !== 'none') ? el.penFill : '#ffffff';
        ColorPicker.open(this, init,
          /** Complete ColorPicker.open; run this.style.setProperty and document.getElementById. */ hex => {
            this.style.setProperty('--swatch-color', hex);
            const fi = document.getElementById('pen-fill-input');
            if (fi) fi.value = hex;
            _updateEl(id, { penFill: hex }, true);
            if (window.Canvas) Canvas.renderElement(State.getElement(id));
          },
          /** Complete ColorPicker.open; update el. */ hex => _updateEl(id, { penFill: hex })
        );
      });
    }

    // Fill color input (closed path)
    const fillInput = document.getElementById('pen-fill-input');
    if (fillInput) {
      fillInput.addEventListener('change', /** Handle change for fillInput; run _updateEl and document.getElementById. */ function () {
        const id = State.get('selectedElementId');
        if (!id) return;
        _updateEl(id, { penFill: this.value.trim() });
        const sw = document.getElementById('pen-fill-swatch');
        if (sw) sw.style.setProperty('--swatch-color', this.value.trim());
      });
    }
  }

  /** Show group banner. */
  function _showGroupBanner(group) {
    let banner = document.getElementById('group-info-banner');
    if (!group) { if (banner) banner.style.display = 'none'; return; }

    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'group-info-banner';
      banner.style.cssText = `
        margin: 8px 12px 0;
        padding: 10px 12px;
        background: #F5F3FF;
        border: 1px solid #DDD6FE;
        border-radius: 8px;
        font-size: 12px;
        color: #000000;
        display: flex;
        flex-direction: column;
        gap: 6px;
      `;
      // Insert at top of the properties panel body
      const propBody = document.getElementById('panel-properties');
      if (propBody) propBody.insertBefore(banner, propBody.firstChild);
    }

    const count = (group.children || []).length;
    banner.style.display = '';
    banner.innerHTML = `
      <span style="font-weight:600;">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align:-1px;margin-right:4px;"><rect x="2" y="7" width="9" height="9" rx="1"/><rect x="13" y="7" width="9" height="9" rx="1"/><rect x="7" y="2" width="10" height="5" rx="1"/></svg>
        Group — ${count} element${count !== 1 ? 's' : ''}
      </span>
      <span style="color:#7C3AED;font-size:11px;">
        Double-click to enter · Ctrl+Shift+G to ungroup
      </span>
    `;
  }

  /** Show section. */
  function _showSection(id, show) {
    const el = document.getElementById(id);
    if (el) el.style.display = show ? '' : 'none';
  }

  // ── Collapsible section toggles ───────────────
  // Tracks which sections the user has collapsed (survives re-renders within a session).
  const _collapsedSections = new Set(['prop-section-motion', 'prop-section-border', 'prop-section-shadow']);

  /** Read section body. Returns body. */
  function _getSectionBody(section) {
    let body = section.querySelector('.prop-section-body');
    if (!body) {
      // Wrap all children after the label into a body div.
      const labelEl = section.querySelector('.prop-section-label, .prop-section-label-row');
      if (!labelEl) return null;
      body = document.createElement('div');
      body.className = 'prop-section-body';
      const children = [...section.children].filter(/** Exclude matching c and label el. */ c => c !== labelEl);
      children.forEach(/** Apply body.appendChild to this entry. */ c => body.appendChild(c));
      section.appendChild(body);
    }
    return body;
  }

  /** Initialize section toggles. */
  function _initSectionToggles() {
    if (!document.getElementById('section-toggle-styles')) {
      const s = document.createElement('style');
      s.id = 'section-toggle-styles';
      s.textContent = `
        .prop-section-label, .prop-section-label-row {
          display: flex !important;
          align-items: center;
          cursor: pointer;
          user-select: none;
        }
        .section-chevron {
          margin-left: auto;
          display: flex;
          align-items: center;
          transition: transform 0.15s;
          color: var(--color-text-secondary, #6B7280);
          pointer-events: none;
          flex-shrink: 0;
        }
        .prop-section.collapsed .section-chevron {
          transform: rotate(-90deg);
        }
      `;
      document.head.appendChild(s);
    }

    document.querySelectorAll('.prop-section').forEach(/** Update chevron.className, chevron.innerHTML, body.style.display from document.querySelectorAll. */ section => {
      const labelEl = section.querySelector('.prop-section-label, .prop-section-label-row');
      if (!labelEl) return;

      // Only add chevron once
      if (!labelEl.querySelector('.section-chevron')) {
        const chevron = document.createElement('span');
        chevron.className = 'section-chevron';
        chevron.setAttribute('aria-hidden', 'true');
        chevron.innerHTML = `<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4.5l3 3 3-3"/></svg>`;
        labelEl.appendChild(chevron);
      }

      const sectionId = section.id;
      const body = _getSectionBody(section);

      // Restore persisted collapsed state from this session
      if (sectionId && _collapsedSections.has(sectionId)) {
        section.classList.add('collapsed');
        if (body) body.style.display = 'none';
      }

      // Replace the label node to clear any previously-bound click handlers
      const newLabel = labelEl.cloneNode(true);
      labelEl.parentNode.replaceChild(newLabel, labelEl);

      if (body) {
        body.id = sectionId + '-body';
        newLabel.setAttribute('role', 'button');
        newLabel.tabIndex = 0;
        newLabel.setAttribute('aria-controls', body.id);
        newLabel.setAttribute('aria-expanded', String(!section.classList.contains('collapsed')));
        newLabel.addEventListener('keydown', e => {
          if (e.target === newLabel && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); newLabel.click(); }
        });
      }
      newLabel.addEventListener('click', /** Handle click for newLabel; run e.target.closest and section.classList.toggle. */ e => {
        // Don't collapse if the click came from an interactive element
        // (toggle switch, button, input, select) inside the label row
        if (e.target.closest('[role="switch"], button, input, select, label')) return;
        const isNowCollapsed = section.classList.toggle('collapsed');
        newLabel.setAttribute('aria-expanded', String(!isNowCollapsed));
        const b = _getSectionBody(section);
        if (b) b.style.display = isNowCollapsed ? 'none' : '';
        if (sectionId) {
          if (isNowCollapsed) _collapsedSections.add(sectionId);
          else _collapsedSections.delete(sectionId);
        }
      });
    });
  }

  // ── Populate property panel from element ──────
  let _lastPopulatedId = null;

  /** Compute populate properties. */
  function populateProperties(el) {
    // Skip full rebuild if this element is already displayed and nothing changed.
    // The panel re-populates fully on element data changes via the 'elements' listener.
    if (el && el.id && el.id === _lastPopulatedId) {
      // Still need to sync fill/border/text inputs in case props changed
      // but skip the full section rebuild — handled by 'elements' listener
    }
    _lastPopulatedId = el ? el.id : null;

    if (typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.isPassthrough && HtmlWebEdit.isPassthrough()) {
      if (el && HtmlWebEdit.onLayerSelected) HtmlWebEdit.onLayerSelected();
      _updatePanelSections(null);
      return;
    }

    if (!el) { _clearProperties(); return; }

    _updateBreakpointEditBanner(State.getElement(el.id) || el);

    // Store raw numbers — inputs display resolved values at active breakpoint.
    // The panel CSS / placeholder text communicates the unit.
    _setPropInput('width',         el.width);
    _setPropInput('height',        el.height);
    _setPropInput('x',             el.x);
    _setPropInput('y',             el.y);
    _setPropInput('borderRadius',  el.borderRadius);
    _setPropInput('padding',       el.padding);
    _setPropInput('opacity',       el.opacity);
    _setPropInput('rotation',      el.rotation);
    _setPropInput('fontSize',      el.fontSize);
    _setPropInput('lineHeight',    el.lineHeight);
    _setPropInput('letterSpacing', el.letterSpacing);

    const ffs = document.querySelector('[data-prop="fontFamily"]');
    if (ffs) ffs.value = el.fontFamily;
    const fws = document.querySelector('[data-prop="fontWeight"]');
    if (fws) fws.value = String(el.fontWeight);

    // Variable font axes panel
    if (window.TextEngine) {
      const axesContainer = document.getElementById('prop-var-axes');
      const axesList      = document.getElementById('prop-var-axes-list');
      if (axesContainer && axesList) {
        const axes = TextEngine.getAxesForFamily(el.fontFamily || '');
        if (axes.length > 0) {
          axesContainer.style.display = '';
          axesList.innerHTML = axes.map(/** Build the formatted text. */ tag => {
            const [min, max, step] = TextEngine.getAxisRange(tag);
            const val = (el.variationAxes || {})[tag] ??
              (tag === 'wght' ? (el.fontWeight || 400) : TextEngine.AXIS_RANGES[tag]?.[0] ?? 0);
            return `<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
              <label style="font-size:10px;color:var(--color-text-secondary);width:72px;flex-shrink:0;">${TextEngine.getAxisLabel(tag)}</label>
              <input type="range" min="${min}" max="${max}" step="${step}" value="${val}"
                style="flex:1;height:3px;accent-color:var(--color-accent,#1A56DB);"
                data-axis="${tag}" />
              <span style="font-size:10px;color:var(--color-text-secondary);min-width:28px;text-align:right;" id="axis-val-${tag}">${val}</span>
            </div>`;
          }).join('');
          // Wire axis sliders
          axesList.querySelectorAll('input[data-axis]').forEach(/** Apply slider.addEventListener to this entry. */ slider => {
            slider.addEventListener('input', /** Handle input for slider; run parseFloat and document.getElementById. */ e => {
              const tag = e.target.dataset.axis;
              const v   = parseFloat(e.target.value);
              const valDisplay = document.getElementById(`axis-val-${tag}`);
              if (valDisplay) valDisplay.textContent = v;
              const sel = State.selectedIds();
              if (!sel.length) return;
              sel.forEach(/** Apply State.getElementById and State.updateElement to this entry. */ id => {
                const cur = State.getElementById(id);
                if (!cur) return;
                const newAxes = { ...(cur.variationAxes || {}), [tag]: v };
                State.updateElement(id, { variationAxes: newAxes });
              });
            });
          });
        } else {
          axesContainer.style.display = 'none';
          axesList.innerHTML = '';
        }
      }
    }

    // Text wrap toggle
    const wrapBtn = document.getElementById('typo-textwrap');
    if (wrapBtn) {
      const isWrapping = !!el.textWrap;
      wrapBtn.setAttribute('aria-checked', String(isWrapping));
      wrapBtn.classList.toggle('active', isWrapping);
      wrapBtn.disabled=!!(el.locked||el._groupChild);
      if (!wrapBtn._wired) {
        wrapBtn._wired = true;
        wrapBtn.addEventListener('click', /** Handle click for wrapBtn; run State.selectedIds and State.getElementById. */ () => {
          const sel = State.getSelectedIds();
          if (!sel.length) return;
          const cur = _resolvedEl(sel[0]);
          const next = !cur?.textWrap;
          sel.forEach(/** Update wrapping only on editable text layers. */ id=>{const target=State.getElement(id);if(target?.type==='text'&&!target.locked&&!target._groupChild)State.updateElement(id,{textWrap:next});});
          wrapBtn.setAttribute('aria-checked',String(next));wrapBtn.classList.toggle('active',next);
        });
      }
    }

    const fitHeight=document.getElementById('typo-fit-height');
    if(fitHeight){
      fitHeight.disabled=!!(fitHeight.dataset.busy||el.locked||el._groupChild||el.type!=='text'||el.textSpans?.length||!el.text?.trim());
      if(!fitHeight._wired){fitHeight._wired=true;fitHeight.addEventListener('click',/** Measure current plain text and commit one device-aware height edit. */ async ()=>{
        const id=State.get('selectedElementId');fitHeight.dataset.busy='true';fitHeight.disabled=true;
        try{const changed=await Canvas.fitTextHeight(id);if(changed)UI.showToast('Text height fitted');}
        finally{delete fitHeight.dataset.busy;const current=_selectedResolved();fitHeight.disabled=!current||current.locked||current._groupChild||current.type!=='text'||!!current.textSpans?.length||!current.text?.trim();}
      });}
    }

    // Text decorations
    const italicBtn = document.getElementById('typo-italic');
    if (italicBtn) italicBtn.classList.toggle('active', !!el.italic);
    const underlineBtn = document.getElementById('typo-underline');
    if (underlineBtn) underlineBtn.classList.toggle('active', !!el.underline);
    const strikeBtn = document.getElementById('typo-strike');
    if (strikeBtn) strikeBtn.classList.toggle('active', !!el.strikethrough);
    const ttSel = document.getElementById('typo-transform');
    if (ttSel) ttSel.value = el.textTransform || 'none';

    // Text style link hint
    const styleHint = document.getElementById('ts-current-style-hint');
    if (styleHint && typeof TextStyles !== 'undefined') {
      const linked = el.textStyleId ? TextStyles.getStyle(el.textStyleId) : null;
      styleHint.textContent = linked ? '↳ ' + linked.name : '';
      styleHint.title = linked ? 'Linked to "' + linked.name + '" text style' : '';
    }

    // Fill swatch — token-aware. Stroke icons store color on strokeColor
    // while fill stays "none" until the user picks one.
    const iconFill = (el.type === 'svg' && (!el.fill || el.fill === 'none' || el.fill === 'transparent'))
      ? (el.strokeColor || el.textColor || '#111827')
      : (el.fill || 'transparent');
    _syncFillUI(iconFill);

    // Gradient controls
    _populateGradient(el);

    // Element header name + icon
    const nameEl = document.getElementById('prop-el-name');
    const selectedCount = (State.getSelectedIds && State.getSelectedIds()) ? State.getSelectedIds().length : 1;
    if (nameEl) nameEl.textContent = selectedCount > 1 ? (selectedCount + ' elements') : el.label;
    const iconMap = { rect: 'square', ellipse: 'circle', text: 'type', frame: 'layout-template', image: 'image', video: 'video', lottie: 'sparkles', pen: 'pen-tool', pencil: 'pencil', component: 'component', group: 'layers-2', svg: 'code-xml' };
    const elIcon = document.getElementById('prop-el-icon');
    if (elIcon) elIcon.setAttribute('data-lucide', iconMap[el.type] || 'square');

    // Update make-component button tooltip based on component state
    const mkBtn = document.getElementById('btn-make-component');
    if (mkBtn) {
      if (el._isMain)  { mkBtn.title = 'Create instance (element is main component)'; }
      else if (el.mainId) { mkBtn.title = 'Select main component to create instances'; }
      else { mkBtn.title = 'Make main component'; }
    }

    // Code-gen toggle options
    const opts = el.codeOptions || {};
    document.querySelectorAll('.toggle-btn[data-toggle]').forEach(/** Apply _toggleKeyMap and btn.classList.toggle to this entry. */ btn => {
      const key = _toggleKeyMap(btn.dataset.toggle);
      const on  = !!opts[key];
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-checked', String(on));
    });

    _populateBorderShadow(el);
    _populateTextControls(el);
    _populateAutoLayout(el);
    _updatePanelSections(el);
    if (el && el.type !== 'group' && typeof _mountSpineFrequentFonts === 'function') {
      _mountSpineFrequentFonts();
      if (typeof _mountSpineFrequentColors === 'function') _mountSpineFrequentColors();
    }

    // Image fit
    const imageFitSel = document.getElementById('image-fit-select');
    if (imageFitSel) {imageFitSel.value = el.imageFit || 'cover';imageFitSel.disabled=!!el.locked;}
    const ioxEl = document.getElementById('image-offset-x');
    const ioyEl = document.getElementById('image-offset-y');
    if (ioxEl) {ioxEl.value = el.imageOffsetX ?? 50;ioxEl.disabled=!!el.locked;}
    if (ioyEl) {ioyEl.value = el.imageOffsetY ?? 50;ioyEl.disabled=!!el.locked;}
    document.querySelectorAll('.image-position-preset,#image-reset-crop,#btn-pick-image').forEach(/** Update button.disabled from document.querySelectorAll. */ button=>button.disabled=!!el.locked);

    const lottieUrl = document.getElementById('lottie-url-input');
    if (lottieUrl) lottieUrl.value = (el.lottieSrc && !String(el.lottieSrc).startsWith('{')) ? el.lottieSrc : '';
    const lottieLoop = document.getElementById('lottie-loop-chk');
    if (lottieLoop) lottieLoop.checked = el.lottieLoop !== false;
    const lottieAutoplay = document.getElementById('lottie-autoplay-chk');
    if (lottieAutoplay) lottieAutoplay.checked = el.lottieAutoplay !== false;
    const lottieSpeed = document.getElementById('lottie-speed-input');
    if (lottieSpeed) lottieSpeed.value = String(el.lottieSpeed ?? 1);
    const videoAuto = document.getElementById('video-autoplay-chk');
    if (videoAuto) videoAuto.checked = !el.videoPaused;
    const videoLoop = document.getElementById('video-loop-chk');
    if (videoLoop) videoLoop.checked = el.videoLoop !== false;
    const videoMuted = document.getElementById('video-muted-chk');
    if (videoMuted) videoMuted.checked = el.videoMuted !== false;

    // Clip mask
    const clipMask = el.clipMask || '';
    document.querySelectorAll('.clip-btn').forEach(/** Apply b.classList.toggle to this entry. */ b => {
      b.classList.toggle('active', (b.dataset.mask || '') === clipMask);
    });

    // Blend mode
    const blendSel = document.getElementById('blend-mode-select');
    if (blendSel) blendSel.value = el.blendMode || 'normal';

    // Clip content (frame only)
    const clipOn    = el.clipContent !== false;
    const clipTrack = document.getElementById('clip-content-track');
    const clipThumb = document.getElementById('clip-content-thumb');
    const clipLabel = document.getElementById('clip-content-label');
    if (clipTrack) {
      clipTrack.style.background = clipOn ? '#1A56DB' : '#D1D5DB';
      clipTrack.setAttribute('aria-checked', String(clipOn));
    }
    if (clipThumb) clipThumb.style.left = clipOn ? '14px' : '2px';
    if (clipLabel) clipLabel.textContent = clipOn ? 'On' : 'Off';
  }

  /** Toggle key map. */
  function _toggleKeyMap(dataKey) {
    const map = {
      responsive: 'responsive', semantic: 'semantic',
      darkmode:   'darkMode',   tokens:  'cssTokens', a11y: 'a11y',
    };
    return map[dataKey] || dataKey;
  }

  /** Set prop input. */
  function _setPropInput(prop, val) {
    const el = document.querySelector(`[data-prop="${prop}"]`);
    if (el) el.value = val ?? '';
  }

  /** Clear properties. Accesses filesystem data. */
  function _clearProperties() {
    ['width','height','x','y','borderRadius','padding','opacity',
     'rotation','fontSize','lineHeight','letterSpacing'].forEach(/** Apply _setPropInput to this entry. */ p => _setPropInput(p, ''));
    const nameEl = document.getElementById('prop-el-name');
    if (nameEl) {
      if (!(typeof HtmlWebEdit !== 'undefined' && HtmlWebEdit.isPassthrough && HtmlWebEdit.isPassthrough()
          && HtmlWebEdit.getSelection && HtmlWebEdit.getSelection())) {
        nameEl.textContent = 'Nothing selected';
      }
      nameEl.contentEditable = 'false';
    }
    const fi = document.getElementById('fill-hex-input');
    if (fi) fi.value = '';
    const fs = document.getElementById('fill-swatch');
    if (fs) fs.style.setProperty('--swatch-color', 'transparent');
    const ta = document.getElementById('content-text-input');
    if (ta) ta.value = '';
    const tci = document.getElementById('text-color-input');
    if (tci) tci.value = '';
    const bc = document.getElementById('border-color-input');
    if (bc) bc.value = '';
    const bw = document.getElementById('border-width-input');
    if (bw) bw.value = '';
    _updatePanelSections(null);
  }

  // ── Property inputs — the core of Issue 1 ────
  // 'input' fires on every keystroke: updates State silently (no history push).
  // 'change'/'blur' fires once when user leaves the field: commits with history.
  // This means typing "420" in the width box = 1 undo step, not 3.
  /** Bind property inputs. */
  function bindPropertyInputs() {
    document.querySelectorAll('[data-prop]').forEach(/** Apply input.addEventListener to this entry. */ input => {
      input.addEventListener('input', /** Handle input for input; run _applyPropChange. */ function () {
        _applyPropChange(this, /* silent */ true);
      });
      input.addEventListener('change', /** Handle change for input; run _applyPropChange. */ function () {
        _applyPropChange(this, /* silent */ false);
      });
      input.addEventListener('blur', /** Handle blur for input; run _applyPropChange. */ function () {
        _applyPropChange(this, /* silent */ false);
      });
    });
  }

  /** Apply prop change. */
  function _applyPropChange(inputEl, silent) {
    const prop = inputEl.dataset.prop;
    let val    = inputEl.value;
    const id   = State.get('selectedElementId');
    if (!id) return;

    const numericProps = [
      'width', 'height', 'x', 'y', 'borderRadius', 'padding',
      'opacity', 'fontSize', 'lineHeight', 'letterSpacing',
      'fontWeight', 'rotation',
    ];
    if (numericProps.includes(prop)) {
      val = parseFloat(val);
      if (isNaN(val)) return;
    }

    const el = State.getElement(id);

    /** Record font if needed. */
    function _recordFontIfNeeded() {
      if (prop === 'fontFamily' && val) {
        _spineRecordFont(val);
      }
    }

    // Component routing:
    // Main component → propagate to all non-overriding instances
    let props = { [prop]: val };
    if (el) props = _expandIconProps(el, props);

    if (el && el._isMain) {
      State.updateMainComponent(id, props);
      if (window.Canvas) Canvas.renderAll();
      _recordFontIfNeeded();
      if (State.get('panelTab') === 'code') refreshCode();
      return;
    }
    // Instance → mark override so future main changes don't overwrite this prop
    const OVERRIDABLE = new Set(['fill','fillType','gradient','text','textColor','src',
      'opacity','borderColor','borderWidth','borderRadius','shadow','shadows',
      'fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','textAlign']);
    if (el && el.mainId && OVERRIDABLE.has(prop)) {
      Object.keys(props).forEach(/** Apply State.setInstanceOverride to this entry. */ function (k) { State.setInstanceOverride(id, k, props[k]); });
      if (window.Canvas) Canvas.renderAll();
      _populateComponentPanel(State.getElement(id));
      _recordFontIfNeeded();
      if (State.get('panelTab') === 'code') refreshCode();
      return;
    }

    if (silent) {
      if (el && el._groupChild) {
        State.updateGroupChildSilent(id, props);
      } else {
        _updateEl(id, props, true);
      }
      Canvas.renderAll();
    } else {
      if (el && el._groupChild) {
        State.updateGroupChild(id, props);
      } else {
        _updateEl(id, props);
      }
    }

    _recordFontIfNeeded();
    if (State.get('panelTab') === 'code') refreshCode();
  }

  // ── Constraints ───────────────────────────────
  /** Compute populate constraints. */
  function _populateConstraints(el) {
    const c = el.constraints || { horizontal: 'left', vertical: 'top' };
    document.querySelectorAll('.constraint-h-btn').forEach(/** Apply btn.classList.toggle to this entry. */ btn => {
      btn.classList.toggle('active', btn.dataset.ch === c.horizontal);
    });
    document.querySelectorAll('.constraint-v-btn').forEach(/** Apply btn.classList.toggle to this entry. */ btn => {
      btn.classList.toggle('active', btn.dataset.cv === c.vertical);
    });
  }

  /** Bind constraint inputs. */
  function bindConstraintInputs() {
    document.querySelectorAll('.constraint-h-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run State.getElement and _updateEl. */ () => {
        const id = State.get('selectedElementId');
        if (!id) return;
        const el = State.getElement(id);
        if (!el) return;
        const cur = el.constraints || { horizontal: 'left', vertical: 'top' };
        _updateEl(id, { constraints: { ...cur, horizontal: btn.dataset.ch } });
        _populateConstraints(State.getElement(id));
      });
    });
    document.querySelectorAll('.constraint-v-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run State.getElement and _updateEl. */ () => {
        const id = State.get('selectedElementId');
        if (!id) return;
        const el = State.getElement(id);
        if (!el) return;
        const cur = el.constraints || { horizontal: 'left', vertical: 'top' };
        _updateEl(id, { constraints: { ...cur, vertical: btn.dataset.cv } });
        _populateConstraints(State.getElement(id));
      });
    });
  }

  // ── Component panel ───────────────────────────
  /** Compute populate component panel. */
  function _populateComponentPanel(el) {
    // Delegate to the Components module which owns all component UI
    if (window.Components && typeof Components.renderComponentPanel === 'function') {
      Components.renderComponentPanel(el);
      return;
    }
    // Fallback stub in case components.js hasn't loaded yet
    const banner    = document.getElementById('comp-banner');
    const instRow   = document.getElementById('comp-instance-row');
    const mainRow   = document.getElementById('comp-main-row');
    const overRow   = document.getElementById('comp-overrides-row');
    const overList  = document.getElementById('comp-overrides-list');
    const varList   = document.getElementById('comp-variants-list');
    const varHint   = document.getElementById('comp-variants-hint');
    const instVarRow= document.getElementById('comp-instance-variant-row');
    const instVarList= document.getElementById('comp-instance-variant-list');

    if (!banner) return;

    if (el._isMain) {
      const instCount = State.getInstances(el.id).length;
      banner.textContent = `Main component · ${instCount} instance${instCount !== 1 ? 's' : ''}`;
      banner.style.background = '#7C3AED';
      if (mainRow) mainRow.style.display = '';
      if (instRow) instRow.style.display = 'none';
      if (overRow) overRow.style.display = 'none';

      // Render variant list
      const variants = el.variants || [];
      if (varHint) varHint.style.display = variants.length === 0 ? '' : 'none';
      if (varList) {
        varList.innerHTML = '';
        variants.forEach(/** Update row.style.cssText, nameInput.type, nameInput.value from variants. */ v => {
          const row = document.createElement('div');
          row.style.cssText = 'display:flex;align-items:center;gap:4px;';

          const nameInput = document.createElement('input');
          nameInput.type = 'text';
          nameInput.value = v.name;
          nameInput.style.cssText = 'flex:1;padding:3px 6px;font-size:11px;border:1px solid var(--border);border-radius:4px;background:var(--surface);color:var(--text-primary);outline:none;';
          nameInput.addEventListener('blur', /** Handle blur for nameInput; run State.renameVariant and _populateComponentPanel. */ () => {
            if (nameInput.value.trim() && nameInput.value !== v.name) {
              State.renameVariant(el.id, v.id, nameInput.value.trim());
              _populateComponentPanel(State.getElement(el.id));
            }
          });
          nameInput.addEventListener('keydown', /** Handle keydown for nameInput; run nameInput.blur. */ e => { if (e.key === 'Enter') nameInput.blur(); });

          // Props count badge
          const badge = document.createElement('span');
          const propCount = Object.keys(v.props || {}).length;
          badge.textContent = propCount > 0 ? `${propCount} prop${propCount !== 1 ? 's' : ''}` : 'empty';
          badge.style.cssText = 'font-size:10px;color:var(--text-tertiary);white-space:nowrap;';

          // Capture current fill/style into this variant
          const captureBtn = document.createElement('button');
          captureBtn.title = 'Capture current style into this variant';
          captureBtn.style.cssText = 'padding:2px 5px;font-size:10px;border:1px solid var(--border);border-radius:4px;background:none;color:var(--text-secondary);cursor:pointer;white-space:nowrap;';
          captureBtn.textContent = '↓ Capture';
          captureBtn.addEventListener('click', /** Handle click for captureBtn; run State.getElement and State.updateVariant. */ () => {
            const CAPTURABLE = ['fill','fillType','gradient','opacity','borderColor','borderWidth',
              'borderRadius','shadow','shadows','textColor','fontFamily','fontSize','fontWeight',
              'lineHeight','letterSpacing','textAlign'];
            const current = State.getElement(el.id);
            const props = {};
            CAPTURABLE.forEach(/** Update props.k from CAPTURABLE. */ k => { if (current[k] !== undefined) props[k] = JSON.parse(JSON.stringify(current[k])); });
            State.updateVariant(el.id, v.id, props);
            _populateComponentPanel(State.getElement(el.id));
            if (typeof UI !== 'undefined') UI.showToast(`Captured into "${v.name}"`);
          });

          // Delete variant
          const delBtn = document.createElement('button');
          delBtn.title = 'Delete variant';
          delBtn.style.cssText = 'width:20px;height:20px;display:flex;align-items:center;justify-content:center;border:none;background:none;color:var(--text-tertiary);cursor:pointer;border-radius:3px;flex-shrink:0;';
          delBtn.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
          delBtn.addEventListener('click', /** Handle click for delBtn; run State.deleteVariant and _populateComponentPanel. */ () => {
            State.deleteVariant(el.id, v.id);
            _populateComponentPanel(State.getElement(el.id));
            if (typeof UI !== 'undefined') UI.showToast('Variant deleted');
          });

          row.appendChild(nameInput);
          row.appendChild(badge);
          row.appendChild(captureBtn);
          row.appendChild(delBtn);
          varList.appendChild(row);
        });
      }

    } else if (el.mainId) {
      const main = State.getElement(el.mainId);
      banner.textContent = `Instance of: ${main ? main.label : '(deleted)'}`;
      banner.style.background = '#5B21B6';
      if (instRow) instRow.style.display = '';
      if (mainRow) mainRow.style.display = 'none';
      if (overRow) overRow.style.display = '';

      // Show which props are overridden
      const overKeys = Object.keys(el.overrides || {});
      if (overList) {
        if (overKeys.length === 0) {
          overList.textContent = 'No overrides — synced to main';
          overList.style.color = 'var(--text-tertiary)';
        } else {
          overList.textContent = overKeys.join(', ');
          overList.style.color = 'var(--text-secondary)';
        }
      }

      // Show variant switcher for instance if main has variants
      const mainVariants = (main && main.variants) || [];
      if (instVarRow) instVarRow.style.display = mainVariants.length > 0 ? '' : 'none';
      if (instVarList && mainVariants.length > 0) {
        instVarList.innerHTML = '';
        // Base (no variant) button
        const baseBtn = document.createElement('button');
        baseBtn.textContent = 'Base';
        baseBtn.style.cssText = `padding:3px 9px;font-size:11px;border-radius:4px;cursor:pointer;border:1px solid var(--border);background:${el._activeVariant == null ? 'var(--accent-dim)' : 'var(--surface)'};color:${el._activeVariant == null ? 'var(--accent)' : 'var(--text-primary)'};font-weight:${el._activeVariant == null ? '600' : '400'};`;
        baseBtn.addEventListener('click', /** Handle click for baseBtn; run State.applyVariantToInstance and Canvas.renderAll. */ () => {
          State.applyVariantToInstance(el.id, null);
          if (window.Canvas) Canvas.renderAll();
          _populateComponentPanel(State.getElement(el.id));
        });
        instVarList.appendChild(baseBtn);

        mainVariants.forEach(/** Update vBtn.textContent, vBtn.style.cssText from mainVariants. */ v => {
          const vBtn = document.createElement('button');
          vBtn.textContent = v.name;
          const isActive = el._activeVariant === v.id;
          vBtn.style.cssText = `padding:3px 9px;font-size:11px;border-radius:4px;cursor:pointer;border:1px solid var(--border);background:${isActive ? 'var(--accent-dim)' : 'var(--surface)'};color:${isActive ? 'var(--accent)' : 'var(--text-primary)'};font-weight:${isActive ? '600' : '400'};`;
          vBtn.addEventListener('click', /** Handle click for vBtn; run State.applyVariantToInstance and Canvas.renderAll. */ () => {
            State.applyVariantToInstance(el.id, v.id);
            if (window.Canvas) Canvas.renderAll();
            _populateComponentPanel(State.getElement(el.id));
          });
          instVarList.appendChild(vBtn);
        });
      }

    } else {
      banner.textContent = 'Component (not a main)';
      banner.style.background = '#6B7280';
      if (instRow) instRow.style.display = 'none';
      if (mainRow) mainRow.style.display = 'none';
      if (overRow) overRow.style.display = 'none';
    }
  }

  /** Bind component panel. */
  function bindComponentPanel() {
    // All component panel bindings are now handled by components.js
    // via Components.renderComponentPanel() which injects fresh DOM + bindings
    // each time _populateComponentPanel is called.
    // Legacy static button IDs kept for backward compat with any HTML that
    // still has them hardcoded:
    const makeCompBtn = document.getElementById('btn-make-component');
    if (makeCompBtn && !makeCompBtn._compBound) {
      makeCompBtn._compBound = true;
      makeCompBtn.addEventListener('click', /** Handle click for makeCompBtn; run State.getElement and Components.createInstance. */ () => {
        const id = State.get('selectedElementId');
        if (!id) return;
        const el = State.getElement(id);
        if (!el) return;
        if (el._isMain) {
          if (window.Components) Components.createInstance(id);
        } else if (!el.mainId) {
          if (window.Components) {
            Components.makeComponent(id);
            Components.renderComponentsSidebar();
            Components.renderComponentPanel(State.getElement(id));
          }
        }
      });
    }
  }

  // ── Border inputs ─────────────────────────────
  /** Bind border inputs. */
  function bindBorderInputs() {
    const colorInput = document.getElementById('border-color-input');
    const widthInput = document.getElementById('border-width-input');
    const swatch     = document.getElementById('border-swatch');

    /** Apply border. */
    function applyBorder() {
      const id = State.get('selectedElementId');
      if (!id) return;
      const color = colorInput ? colorInput.value.trim() : '#E5E7EB';
      const width = widthInput ? (parseFloat(widthInput.value) || 0) : 0;
      _updateEl(id, { borderColor: color, borderWidth: width });
      if (swatch) swatch.style.setProperty('--swatch-color', color);
      _spineRecordColor(color);
    }

    if (colorInput) {
      colorInput.addEventListener('input',  applyBorder);
      colorInput.addEventListener('change', applyBorder);
    }
    if (widthInput) {
      widthInput.addEventListener('input',  applyBorder);
      widthInput.addEventListener('change', applyBorder);
    }

    if (swatch) {
      swatch.addEventListener('click', /** Handle click for swatch; run State.getSelectedElement and ColorPicker.open. */ function () {
        const el = State.getSelectedElement();
        const initial = (el && el.borderColor && el.borderColor !== 'transparent') ? el.borderColor : '#E5E7EB';
        ColorPicker.open(
          this,
          initial,
          /** Complete ColorPicker.open; run swatch.style.setProperty and _updateEl. */ hex => { // live preview
            if (colorInput) colorInput.value = hex;
            swatch.style.setProperty('--swatch-color', hex);
            const id = State.get('selectedElementId');
            if (id) { _updateEl(id, { borderColor: hex }, true); if (window.Canvas) Canvas.renderElement(State.getElement(id)); }
          },
          /** Complete ColorPicker.open; run _updateEl. */ hex => { // commit
            if (colorInput) colorInput.value = hex;
            const id = State.get('selectedElementId');
            if (id) _updateEl(id, { borderColor: hex });
          }
        );
      });
    }
  }

  // ── Multi-shadow list ─────────────────────────
  // Use event delegation on #panel-properties so the listener survives
  // _initSectionToggles's cloneNode() replacing #btn-add-shadow's parent node.
  /** Bind shadow inputs. */
  function bindShadowInputs() {
    const panel = document.getElementById('panel-properties');
    if (!panel) return;
    panel.addEventListener('click', /** Handle click for panel; run e.target.closest and State.getElement. */ e => {
      if (!e.target.closest('#btn-add-shadow')) return;
      const id = State.get('selectedElementId');
      if (!id) return;
      const el = State.getElement(id);
      if (!el) return;
      const shadows = [...(el.shadows || []), { x: 0, y: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.12)', inner: false, enabled: true }];
      _updateEl(id, { shadows });
      _renderShadowList(id);
    });
  }

  /** Render shadow list. */
  function _renderShadowList(elementId) {
    const list = document.getElementById('shadow-list');
    if (!list) return;
    const el = State.getElement(elementId);
    if (!el) { list.innerHTML = ''; return; }

    const shadows = el.shadows || [];
    list.innerHTML = '';

    shadows.forEach(/** Update row.style.cssText, topRow.style.cssText, enabledToggle.type from shadows. */ (sh, idx) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;flex-direction:column;gap:4px;padding:6px 0;border-bottom:0.5px solid var(--color-border-tertiary);';

      // Top row: toggle, type badge, color, delete
      const topRow = document.createElement('div');
      topRow.style.cssText = 'display:flex;align-items:center;gap:6px;';

      const enabledToggle = document.createElement('input');
      enabledToggle.type = 'checkbox';
      enabledToggle.checked = sh.enabled !== false;
      enabledToggle.style.cssText = 'width:12px;height:12px;cursor:pointer;flex-shrink:0;';
      enabledToggle.title = 'Enable/disable';

      const typeBtn = document.createElement('button');
      typeBtn.style.cssText = `font-size:10px;font-weight:600;padding:2px 6px;border-radius:3px;cursor:pointer;border:1px solid var(--color-border);background:${sh.inner ? '#EEF2FF' : 'var(--color-surface)'};color:${sh.inner ? '#4F46E5' : 'var(--color-text-secondary)'};flex-shrink:0;`;
      typeBtn.textContent = sh.inner ? 'Inner' : 'Drop';
      typeBtn.title = 'Toggle inner/drop shadow';

      const colorSwatch = document.createElement('button');
      colorSwatch.style.cssText = `width:18px;height:18px;border-radius:3px;border:1px solid rgba(0,0,0,0.15);background:${sh.color || 'rgba(0,0,0,0.12)'};cursor:pointer;flex-shrink:0;`;
      colorSwatch.title = 'Shadow color';

      const delBtn = document.createElement('button');
      delBtn.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>';
      delBtn.style.cssText = 'margin-left:auto;background:none;border:none;cursor:pointer;color:var(--color-text-secondary);padding:2px;display:flex;align-items:center;flex-shrink:0;';
      delBtn.title = 'Remove shadow';

      topRow.append(enabledToggle, typeBtn, colorSwatch, delBtn);

      // Input row: X Y Blur Spread
      const inputRow = document.createElement('div');
      inputRow.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:4px;';
      ['x','y','blur','spread'].forEach(/** Update wrap.style.cssText, lbl.textContent, lbl.style.cssText from the current entry. */ f => {
        const wrap = document.createElement('div');
        wrap.style.cssText = 'display:flex;flex-direction:column;gap:2px;';
        const lbl = document.createElement('label');
        lbl.textContent = f.toUpperCase()[0]; lbl.style.cssText = 'font-size:9px;color:var(--color-text-secondary);';
        const inp = document.createElement('input');
        inp.type = 'text'; inp.value = sh[f] ?? 0;
        inp.className = 'prop-input'; inp.style.textAlign = 'center';
        inp.dataset.shadowIdx = idx; inp.dataset.shadowField = f;
        wrap.append(lbl, inp);
        inputRow.appendChild(wrap);
      });

      row.append(topRow, inputRow);
      list.appendChild(row);

      // Events
      enabledToggle.addEventListener('change', /** Handle change for enabledToggle; run State.getElement and _updateEl. */ () => {
        const id = State.get('selectedElementId'); if (!id) return;
        const el2 = State.getElement(id); if (!el2) return;
        const s2 = [...(el2.shadows || [])];
        s2[idx] = { ...s2[idx], enabled: enabledToggle.checked };
        _updateEl(id, { shadows: s2 });
        _renderShadowList(id);
      });

      typeBtn.addEventListener('click', /** Handle click for typeBtn; run State.getElement and _updateEl. */ () => {
        const id = State.get('selectedElementId'); if (!id) return;
        const el2 = State.getElement(id); if (!el2) return;
        const s2 = [...(el2.shadows || [])];
        s2[idx] = { ...s2[idx], inner: !s2[idx].inner };
        _updateEl(id, { shadows: s2 });
        _renderShadowList(id);
      });

      delBtn.addEventListener('click', /** Handle click for delBtn; run State.getElement and filter. */ () => {
        const id = State.get('selectedElementId'); if (!id) return;
        const el2 = State.getElement(id); if (!el2) return;
        const s2 = (el2.shadows || []).filter(/** Exclude matching i and idx. */ (_, i) => i !== idx);
        _updateEl(id, { shadows: s2 });
        _renderShadowList(id);
      });

      colorSwatch.addEventListener('click', /** Handle click for colorSwatch; run startsWith and ColorPicker.open. */ function() {
        const id = State.get('selectedElementId'); if (!id) return;
        const hexInit = (sh.color || '#000000').startsWith('#') ? sh.color : '#000000';
        ColorPicker.open(this, hexInit,
          /** Complete ColorPicker.open; run State.getElement and _updateEl. */ hex => {
            colorSwatch.style.background = hex;
            const el2 = State.getElement(id); if (!el2) return;
            const s2 = [...(el2.shadows || [])];
            s2[idx] = { ...s2[idx], color: hex };
            _updateEl(id, { shadows: s2 }, true);
            Canvas.renderAll();
          },
          /** Complete ColorPicker.open; run State.getElement and _updateEl. */ hex => {
            const el2 = State.getElement(id); if (!el2) return;
            const s2 = [...(el2.shadows || [])];
            s2[idx] = { ...s2[idx], color: hex };
            _updateEl(id, { shadows: s2 });
          }
        );
      });

      inputRow.querySelectorAll('input').forEach(/** Apply inp.addEventListener to this entry. */ inp => {
        const applyNums = /** Apply nums. */ (silent) => {
          const id = State.get('selectedElementId'); if (!id) return;
          const el2 = State.getElement(id); if (!el2) return;
          const s2 = [...(el2.shadows || [])];
          const patch = {};
          inputRow.querySelectorAll('input').forEach(/** Update patch from inputRow.querySelectorAll. */ i => { patch[i.dataset.shadowField] = parseFloat(i.value) || 0; });
          s2[idx] = { ...s2[idx], ...patch };
          if (silent) _updateEl(id, { shadows: s2 }, true);
          else _updateEl(id, { shadows: s2 });
        };
        inp.addEventListener('input',  /** Handle input for inp; run applyNums. */ () => applyNums(true));
        inp.addEventListener('change', /** Handle change for inp; run applyNums. */ () => applyNums(false));
      });
    });

    if (shadows.length === 0) {
      list.innerHTML = '<div style="font-size:11px;color:var(--color-text-secondary);padding:4px 0;">No shadows — click + to add</div>';
    }
    if (window.Icons) Icons.refresh();
  }

  // ── Populate border + shadow from element ──────
  /** Compute populate border shadow. */
  function _populateBorderShadow(el) {
    if (!el) return;
    const colorInput = document.getElementById('border-color-input');
    const widthInput = document.getElementById('border-width-input');
    const swatch     = document.getElementById('border-swatch');
    if (colorInput) colorInput.value = el.borderColor || '#E5E7EB';
    if (widthInput) widthInput.value = el.borderWidth ?? 0;
    if (swatch)     swatch.style.setProperty('--swatch-color', el.borderColor || '#E5E7EB');

    // Multi-shadow list
    _renderShadowList(el.id);
  }

  // ── Text color + alignment ────────────────────
  /** Bind text controls. */
  function bindTextControls() {
    // ── Text content textarea ──
    const textArea = document.getElementById('content-text-input');
    if (textArea) {
      textArea.addEventListener('input', /** Handle input for textArea; run _updateEl. */ () => {
        const id = State.get('selectedElementId');
        if (!id) return;
        _updateEl(id, { text: textArea.value }, true);
      });
      textArea.addEventListener('change', /** Handle change for textArea; run _updateEl. */ () => {
        const id = State.get('selectedElementId');
        if (id) _updateEl(id, { text: textArea.value });
      });
      textArea.addEventListener('blur', /** Handle blur for textArea; run _updateEl. */ () => {
        const id = State.get('selectedElementId');
        if (id) _updateEl(id, { text: textArea.value });
      });
    }

    const colorInput = document.getElementById('text-color-input');
    const colorSwatch = document.getElementById('text-color-swatch');

    /** Apply text color. */
    function applyTextColor(hex) {
      if (!hex) return;
      if (colorSwatch) colorSwatch.style.setProperty('--swatch-color', hex);
      if (colorInput)  colorInput.value = hex;
      const id = State.get('selectedElementId');
      if (id) _updateEl(id, { textColor: hex });
      _spineRecordColor(hex);
    }

    if (colorInput) {
      colorInput.addEventListener('input',  /** Handle input for colorInput; run _updateEl and colorSwatch.style.setProperty. */ () => {
        const id = State.get('selectedElementId');
        if (id) { _updateEl(id, { textColor: colorInput.value }, true); }
        if (colorSwatch) colorSwatch.style.setProperty('--swatch-color', colorInput.value);
      });
      colorInput.addEventListener('change', /** Handle change for colorInput; run applyTextColor. */ () => applyTextColor(colorInput.value));
      colorInput.addEventListener('blur',   /** Handle blur for colorInput; run applyTextColor. */ () => applyTextColor(colorInput.value));
    }

    if (colorSwatch) {
      colorSwatch.addEventListener('click', /** Handle click for colorSwatch; run State.getSelectedElement and ColorPicker.open. */ function () {
        const el = State.getSelectedElement();
        ColorPicker.open(
          this,
          (el && el.textColor) ? el.textColor : '#111827',
          /** Complete ColorPicker.open; run colorSwatch.style.setProperty and _updateEl. */ hex => { // live preview
            colorSwatch.style.setProperty('--swatch-color', hex);
            if (colorInput) colorInput.value = hex;
            const id = State.get('selectedElementId');
            if (id) _updateEl(id, { textColor: hex }, true);
          },
          /** Complete ColorPicker.open; apply text color. */ hex => applyTextColor(hex) // commit
        );
      });
    }

    // Text alignment buttons
    const alignGroup = document.getElementById('text-align-group');
    if (alignGroup) {
      alignGroup.addEventListener('click', /** Handle click for alignGroup; run e.target.closest and alignGroup.querySelectorAll. */ function (e) {
        const btn = e.target.closest('.align-btn');
        if (!btn) return;
        const align = btn.dataset.align;
        alignGroup.querySelectorAll('.align-btn').forEach(/** Apply b.classList.remove to this entry. */ b => b.classList.remove('active'));
        btn.classList.add('active');
        const id = State.get('selectedElementId');
        if (id) _updateEl(id, { textAlign: align });
      });
    }

    // Vertical alignment buttons
    const valignGroup = document.getElementById('text-valign-group');
    if (valignGroup) {
      valignGroup.addEventListener('click', /** Handle click for valignGroup; run e.target.closest and valignGroup.querySelectorAll. */ function (e) {
        const btn = e.target.closest('.align-btn');
        if (!btn || !btn.dataset.valign) return;
        valignGroup.querySelectorAll('.align-btn').forEach(/** Apply b.classList.remove to this entry. */ b => b.classList.remove('active'));
        btn.classList.add('active');
        const id = State.get('selectedElementId');
        if (id) _updateEl(id, { verticalAlign: btn.dataset.valign });
      });
    }

    // Italic / Underline / Strikethrough toggle buttons
    ['typo-italic', 'typo-underline', 'typo-strike'].forEach(/** Apply document.getElementById and btn.addEventListener to this entry. */ btnId => {
      const btn = document.getElementById(btnId);
      if (!btn) return;
      btn.addEventListener('click', /** Handle click for btn; run State.getElement and btn.classList.toggle. */ () => {
        const id = State.get('selectedElementId');
        if (!id) return;
        const el = State.getElement(id);
        if (!el) return;
        const propMap = { 'typo-italic': 'italic', 'typo-underline': 'underline', 'typo-strike': 'strikethrough' };
        const prop = propMap[btnId];
        const newVal = !el[prop];
        btn.classList.toggle('active', newVal);
        _updateEl(id, { [prop]: newVal });
      });
    });

    // Text transform select
    const ttSel = document.getElementById('typo-transform');
    if (ttSel) {
      ttSel.addEventListener('change', /** Handle change for ttSel; run _updateEl. */ () => {
        const id = State.get('selectedElementId');
        if (id) _updateEl(id, { textTransform: ttSel.value });
      });
    }

    // Text style quick-open button
    const tsOpenBtn = document.getElementById('ts-open-panel-btn');
    if (tsOpenBtn) {
      tsOpenBtn.addEventListener('click', /** Handle click for tsOpenBtn; run setPanelTab. */ () => setPanelTab('textstyles'));
    }
  }

  // ── Populate text color + align from element ──
  /** Compute populate text controls. */
  function _populateTextControls(el) {
    if (!el) return;

    // Text content
    const textArea = document.getElementById('content-text-input');
    if (textArea && document.activeElement !== textArea) textArea.value = el.text || '';

    // Text color
    const colorInput  = document.getElementById('text-color-input');
    const colorSwatch = document.getElementById('text-color-swatch');
    const color = el.textColor || '#111827';
    if (colorInput)  colorInput.value = color;
    if (colorSwatch) colorSwatch.style.setProperty('--swatch-color', color);

    // Text align
    const alignGroup = document.getElementById('text-align-group');
    if (alignGroup) {
      const align = el.textAlign || 'left';
      alignGroup.querySelectorAll('.align-btn').forEach(/** Apply b.classList.toggle to this entry. */ b => {
        b.classList.toggle('active', b.dataset.align === align);
      });
    }

    // Vertical align
    const valignGroup = document.getElementById('text-valign-group');
    if (valignGroup) {
      const valign = el.verticalAlign || 'center';
      valignGroup.querySelectorAll('.align-btn').forEach(/** Apply b.classList.toggle to this entry. */ b => {
        b.classList.toggle('active', b.dataset.valign === valign);
      });
    }
  }

  // ── Toggle buttons ────────────────────────────
  /** Bind toggle buttons. */
  function bindToggleButtons() {
    document.querySelectorAll('.toggle-btn[data-toggle]').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run this.classList.contains and this.classList.toggle. */ function () {
        const on  = this.classList.contains('active');
        this.classList.toggle('active', !on);
        this.setAttribute('aria-checked', String(!on));
        const id  = State.get('selectedElementId');
        if (!id) return;
        const el  = State.getElement(id);
        if (!el) return;
        const key = _toggleKeyMap(this.dataset.toggle);
        _updateEl(id, { codeOptions: { ...el.codeOptions, [key]: !on } });
        if (State.get('panelTab') === 'code') refreshCode();
      });
    });
  }

  // ── Spine (cross-tool frequent colors / fonts) ──
  /** Compute spine ensure init. */
  function _spineEnsureInit() {
    if (typeof moreSpine !== 'undefined' && moreSpine.init) {
      moreSpine.init({ tool: 'design' });
    }
  }

  /** Compute spine record color. */
  function _spineRecordColor(hex) {
    if (!hex || hex === 'transparent') return;
    _spineEnsureInit();
    if (typeof moreSpine !== 'undefined' && moreSpine.recordColor) {
      moreSpine.recordColor(hex);
    }
  }

  /** Compute spine record font. */
  function _spineRecordFont(stack) {
    if (!stack) return;
    _spineEnsureInit();
    if (typeof moreSpine !== 'undefined' && moreSpine.recordFont) {
      moreSpine.recordFont(stack);
    }
  }

  /** Compute spine mount colors. */
  function _spineMountColors(hostEl, onPick, opts) {
    if (!hostEl) return;
    _spineEnsureInit();
    if (typeof moreSpine === 'undefined' || !moreSpine.mountFrequentColors) return;
    const body = hostEl.querySelector('.prop-section-body') || hostEl;
    moreSpine.mountFrequentColors(body, onPick, opts || { label: 'Often used', limit: 10 });
  }

  // ── Color Picker ──────────────────────────────
  // A self-contained HSB (hue/saturation/brightness) color picker popup.
  // Replaces hidden <input type="color"> across all swatches.
  // Usage: ColorPicker.open(anchorEl, initialHex, onChangeFn, onCommitFn)

  const ColorPicker = (/** Initialize the panel module in its private scope. */ function () {
    let _popup    = null;
    let _onChange = null;
    let _onCommit = null;
    let _isDraggingSB = false;
    let _isDraggingHue = false;
    let _h = 0, _s = 1, _b = 1; // current HSB
    let _a = 1; // opacity

    /** Compute hex to hsb. Returns an object containing h, s, b. */
    function _hexToHsb(hex) {
      hex = hex.replace('#', '');
      if (hex.length === 3) hex = hex.split('').map(/** Combine c and c. */ c => c + c).join('');
      const r = parseInt(hex.slice(0,2),16)/255;
      const g = parseInt(hex.slice(2,4),16)/255;
      const b = parseInt(hex.slice(4,6),16)/255;
      const max = Math.max(r,g,b), min = Math.min(r,g,b), d = max - min;
      let h = 0;
      if (d > 0) {
        if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        else if (max === g) h = ((b - r) / d + 2) / 6;
        else h = ((r - g) / d + 4) / 6;
      }
      return { h: h * 360, s: max === 0 ? 0 : d / max, b: max };
    }

    /** Compute hsb to hex. */
    function _hsbToHex(h, s, b) {
      h = h / 360;
      const i = Math.floor(h * 6);
      const f = h * 6 - i;
      const p = b * (1 - s), q = b * (1 - f * s), t = b * (1 - (1 - f) * s);
      let r, g, bv;
      switch (i % 6) {
        case 0: r=b; g=t; bv=p; break; case 1: r=q; g=b; bv=p; break;
        case 2: r=p; g=b; bv=t; break; case 3: r=p; g=q; bv=b; break;
        case 4: r=t; g=p; bv=b; break; default: r=b; g=p; bv=q;
      }
      return '#' + [r,g,bv].map(/** Compute pad start. */ v => Math.round(v*255).toString(16).padStart(2,'0')).join('');
    }

    /** Clamp v and lo and hi. Returns the result of Math.max. */
    function _clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

    /** Build popup. Returns div. */
    function _buildPopup() {
      const div = document.createElement('div');
      div.id = 'more-color-picker';
      div.innerHTML = `
        <div class="cp-sb" id="cp-sb">
          <div class="cp-sb-sat"></div>
          <div class="cp-sb-bri"></div>
          <div class="cp-sb-cursor" id="cp-sb-cursor"></div>
        </div>
        <div class="cp-hue-row">
          <div class="cp-hue" id="cp-hue">
            <div class="cp-hue-cursor" id="cp-hue-cursor"></div>
          </div>
          <div class="cp-preview" id="cp-preview"></div>
        </div>
        <div class="cp-inputs">
          <div class="cp-input-group">
            <input class="cp-input" id="cp-hex-in" type="text" maxlength="7" spellcheck="false" />
            <label class="cp-label">HEX</label>
          </div>
          <div class="cp-input-group">
            <input class="cp-input cp-input-sm" id="cp-r-in" type="number" min="0" max="255" />
            <label class="cp-label">R</label>
          </div>
          <div class="cp-input-group">
            <input class="cp-input cp-input-sm" id="cp-g-in" type="number" min="0" max="255" />
            <label class="cp-label">G</label>
          </div>
          <div class="cp-input-group">
            <input class="cp-input cp-input-sm" id="cp-b-in" type="number" min="0" max="255" />
            <label class="cp-label">B</label>
          </div>
        </div>
        <div class="cp-quick-row" id="cp-quick-row">
          ${['#111827','#6B7280','#ffffff','#1A56DB','#0EA5E9','#000000','#000000',
             '#EF4444','#F59E0B','#10B981','#F97316','#8B5CF6','transparent'].map(/** Build the formatted text. */ c =>
            `<button class="cp-quick" style="background:${c === 'transparent' ? 'linear-gradient(135deg,#fff 45%,#f00 45%,#f00 55%,#fff 55%)' : c};" data-hex="${c}" title="${c}"></button>`
          ).join('')}
        </div>
      `;
      document.body.appendChild(div);

      // Inject styles once
      if (!document.getElementById('cp-styles')) {
        const s = document.createElement('style');
        s.id = 'cp-styles';
        s.textContent = `
          #more-color-picker {
            position: fixed; z-index: 99999;
            background: #fff; border: 1px solid #E5E7EB;
            border-radius: 10px; box-shadow: 0 12px 40px rgba(0,0,0,0.18);
            padding: 12px; width: 240px;
            font-family: Inter, system-ui, sans-serif;
            user-select: none;
          }
          .cp-sb {
            position: relative; width: 100%; height: 148px;
            border-radius: 6px; cursor: crosshair; overflow: hidden;
            margin-bottom: 10px;
          }
          .cp-sb-sat {
            position: absolute; inset: 0;
            background: linear-gradient(to right, #fff, var(--cp-hue,#ff0000));
          }
          .cp-sb-bri {
            position: absolute; inset: 0;
            background: linear-gradient(to top, #000, transparent);
          }
          .cp-sb-cursor {
            position: absolute; width: 14px; height: 14px;
            border: 2px solid #fff; border-radius: 50%;
            transform: translate(-50%, -50%);
            box-shadow: 0 0 0 1px rgba(0,0,0,0.4);
            pointer-events: none;
          }
          .cp-hue-row {
            display: flex; align-items: center; gap: 8px; margin-bottom: 10px;
          }
          .cp-hue {
            position: relative; flex: 1; height: 14px; border-radius: 7px;
            background: linear-gradient(to right,
              #f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00);
            cursor: pointer;
          }
          .cp-hue-cursor {
            position: absolute; top: 50%; width: 16px; height: 16px;
            border: 2px solid #fff; border-radius: 50%;
            transform: translate(-50%, -50%);
            box-shadow: 0 0 0 1px rgba(0,0,0,0.3);
            pointer-events: none;
          }
          .cp-preview {
            width: 28px; height: 28px; border-radius: 50%;
            border: 2px solid #E5E7EB; flex-shrink: 0;
          }
          .cp-inputs {
            display: flex; gap: 6px; margin-bottom: 10px;
          }
          .cp-input-group {
            display: flex; flex-direction: column; align-items: center; gap: 2px;
            flex: 1;
          }
          .cp-input-group:first-child { flex: 2; }
          .cp-input {
            width: 100%; padding: 4px 6px; border: 1px solid #E5E7EB;
            border-radius: 4px; font-size: 11px; text-align: center;
            font-family: 'SF Mono', 'Fira Code', monospace;
            outline: none; box-sizing: border-box; color: #111827;
          }
          .cp-input:focus { border-color: #1A56DB; }
          .cp-input-sm { font-size: 11px; }
          .cp-label { font-size: 9px; color: #9CA3AF; text-transform: uppercase; letter-spacing: 0.5px; }
          .cp-quick-row {
            display: flex; flex-wrap: wrap; gap: 4px;
          }
          .cp-quick {
            width: 20px; height: 20px; border-radius: 4px;
            border: 1px solid rgba(0,0,0,0.12); cursor: pointer;
            padding: 0; transition: transform 0.1s;
          }
          .cp-quick:hover { transform: scale(1.2); border-color: rgba(0,0,0,0.3); }
        `;
        document.head.appendChild(s);
      }

      return div;
    }

    /** Render the supplied value. */
    function _render() {
      if (!_popup) return;
      const hex = _hsbToHex(_h, _s, _b);
      const hueColor = _hsbToHex(_h, 1, 1);

      const sb = _popup.querySelector('#cp-sb');
      sb.style.setProperty('--cp-hue', hueColor);

      // SB cursor position: s → x (0=left, 1=right), b → y (1=top, 0=bottom)
      const sbCursor = _popup.querySelector('#cp-sb-cursor');
      sbCursor.style.left = (_s * 100) + '%';
      sbCursor.style.top  = ((1 - _b) * 100) + '%';

      // Hue cursor
      const hueCursor = _popup.querySelector('#cp-hue-cursor');
      hueCursor.style.left = (_h / 360 * 100) + '%';

      // Preview
      _popup.querySelector('#cp-preview').style.background = hex;

      // Inputs
      const hexIn = _popup.querySelector('#cp-hex-in');
      if (document.activeElement !== hexIn) hexIn.value = hex;

      // RGB
      const r = Math.round(parseInt(hex.slice(1,3),16));
      const g = Math.round(parseInt(hex.slice(3,5),16));
      const b = Math.round(parseInt(hex.slice(5,7),16));
      const ri = _popup.querySelector('#cp-r-in');
      const gi = _popup.querySelector('#cp-g-in');
      const bi = _popup.querySelector('#cp-b-in');
      if (document.activeElement !== ri) ri.value = r;
      if (document.activeElement !== gi) gi.value = g;
      if (document.activeElement !== bi) bi.value = b;
    }

    let _emitRafId = null;
    let _pendingCommit = false;

    /** Emit commit. */
    function _emit(commit) {
      // Always flag a commit so mouseup doesn't get lost if a rAF is pending
      if (commit) _pendingCommit = true;

      if (_emitRafId) return; // already scheduled this frame
      _emitRafId = requestAnimationFrame(/** Defer _hsbToHex and _onChange until this scheduled callback. */ () => {
        _emitRafId = null;
        const hex = _hsbToHex(_h, _s, _b);
        if (_onChange) _onChange(hex);
        if (_pendingCommit && _onCommit) {
          _onCommit(hex);
          _pendingCommit = false;
          if (typeof _spineRecordColor === 'function') _spineRecordColor(hex);
        }
      });
    }

    /** Bind sb. */
    function _bindSB(sbEl) {
      /** Handle move. */
      function onMove(e) {
        if (!_isDraggingSB) return;
        const rect = sbEl.getBoundingClientRect();
        _s = _clamp((e.clientX - rect.left) / rect.width,  0, 1);
        _b = _clamp(1 - (e.clientY - rect.top)  / rect.height, 0, 1);
        _render(); _emit(false);
      }
      sbEl.addEventListener('mousedown', /** Handle mousedown for sbEl; run onMove and e.preventDefault. */ e => {
        _isDraggingSB = true; onMove(e); e.preventDefault();
      });
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', /** Handle mouseup for document; run _emit. */ () => {
        if (_isDraggingSB) { _isDraggingSB = false; _emit(true); }
      });
    }

    /** Bind hue. */
    function _bindHue(hueEl) {
      /** Handle move. */
      function onMove(e) {
        if (!_isDraggingHue) return;
        const rect = hueEl.getBoundingClientRect();
        _h = _clamp((e.clientX - rect.left) / rect.width, 0, 1) * 360;
        _render(); _emit(false);
      }
      hueEl.addEventListener('mousedown', /** Handle mousedown for hueEl; run onMove and e.preventDefault. */ e => {
        _isDraggingHue = true; onMove(e); e.preventDefault();
      });
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', /** Handle mouseup for document; run _emit. */ () => {
        if (_isDraggingHue) { _isDraggingHue = false; _emit(true); }
      });
    }

    /** Bind inputs. */
    function _bindInputs() {
      const hexIn = _popup.querySelector('#cp-hex-in');
      hexIn.addEventListener('input', /** Handle input for hexIn; run test and _hexToHsb. */ function () {
        const v = this.value.trim();
        if (/^#[0-9a-fA-F]{6}$/.test(v)) {
          const hsb = _hexToHsb(v); _h = hsb.h; _s = hsb.s; _b = hsb.b;
          _render(); _emit(false);
        }
      });
      hexIn.addEventListener('blur', /** Handle blur for hexIn; run _emit. */ () => _emit(true));
      hexIn.addEventListener('keydown', /** Handle keydown for hexIn; run _emit and close. */ e => { if (e.key === 'Enter') { _emit(true); close(); } });

      ['r','g','b'].forEach(/** Apply _popup.querySelector and inp.addEventListener to this entry. */ ch => {
        const inp = _popup.querySelector(`#cp-${ch}-in`);
        inp.addEventListener('input', /** Handle input for inp; run parseInt and _popup.querySelector. */ function () {
          const ri = parseInt(_popup.querySelector('#cp-r-in').value) || 0;
          const gi = parseInt(_popup.querySelector('#cp-g-in').value) || 0;
          const bi = parseInt(_popup.querySelector('#cp-b-in').value) || 0;
          const hex = '#' + [ri,gi,bi].map(/** Compute pad start. */ v => _clamp(v,0,255).toString(16).padStart(2,'0')).join('');
          const hsb = _hexToHsb(hex); _h = hsb.h; _s = hsb.s; _b = hsb.b;
          _render(); _emit(false);
        });
        inp.addEventListener('blur', /** Handle blur for inp; run _emit. */ () => _emit(true));
      });

      // Quick swatches
      _popup.querySelectorAll('.cp-quick').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
        btn.addEventListener('click', /** Handle click for btn; run _onChange and _onCommit. */ () => {
          const hex = btn.dataset.hex;
          if (hex === 'transparent') {
            if (_onChange) _onChange('transparent');
            if (_onCommit) _onCommit('transparent');
            close();
            return;
          }
          const hsb = _hexToHsb(hex); _h = hsb.h; _s = hsb.s; _b = hsb.b;
          _render(); _emit(true);
        });
      });
    }

    /** Mount spine frequent. */
    function _mountSpineFrequent() {
      if (!_popup || typeof moreSpine === 'undefined' || !moreSpine.mountFrequentColors) return;
      let host = _popup.querySelector('#cp-spine-frequent');
      if (!host) {
        host = document.createElement('div');
        host.id = 'cp-spine-frequent';
        host.style.cssText = 'margin-top:8px;padding-top:8px;border-top:1px solid #E5E7EB;';
        const quick = _popup.querySelector('#cp-quick-row');
        if (quick && quick.parentNode) quick.parentNode.insertBefore(host, quick.nextSibling);
        else _popup.appendChild(host);
      }
      moreSpine.mountFrequentColors(host, /** Complete moreSpine.mountFrequentColors; run _onChange and _onCommit. */ function (hex) {
        if (!hex || hex === 'transparent') {
          if (_onChange) _onChange('transparent');
          if (_onCommit) _onCommit('transparent');
          close();
          return;
        }
        const hsb = _hexToHsb(hex);
        _h = hsb.h; _s = hsb.s; _b = hsb.b;
        _render();
        _emit(true);
      }, { label: 'Often used', limit: 10, margin: '0' });
    }

    /** Open anchor el and initial hex and on change fn and on commit fn. */
    function open(anchorEl, initialHex, onChangeFn, onCommitFn) {
      close(); // close any existing
      if (typeof _spineEnsureInit === 'function') _spineEnsureInit();
      _onChange = onChangeFn;
      _onCommit = onCommitFn;

      const safeHex = (initialHex && initialHex !== 'transparent' && /^#/.test(initialHex))
        ? initialHex : '#1A56DB';
      const hsb = _hexToHsb(safeHex);
      _h = hsb.h; _s = hsb.s; _b = hsb.b;

      _popup = _buildPopup();
      _bindSB(_popup.querySelector('#cp-sb'));
      _bindHue(_popup.querySelector('#cp-hue'));
      _bindInputs();
      _render();
      _mountSpineFrequent();

      // Position relative to anchor
      const rect = anchorEl.getBoundingClientRect();
      const pw = 240, ph = 320;
      let left = rect.left;
      let top  = rect.bottom + 6;
      if (left + pw > window.innerWidth  - 8) left = window.innerWidth  - pw - 8;
      if (top  + ph > window.innerHeight - 8) top  = rect.top - ph - 6;
      _popup.style.left = left + 'px';
      _popup.style.top  = top  + 'px';

      // Close on outside click (next tick so this click doesn't immediately close)
      setTimeout(/** Defer document.addEventListener until this scheduled callback. */ () => {
        document.addEventListener('mousedown', _outsideClose);
      }, 0);
    }

    /** Compute outside close. */
    function _outsideClose(e) {
      if (_popup && !_popup.contains(e.target)) {
        _emit(true);
        close();
      }
    }

    /** Close the supplied value. */
    function close() {
      if (_popup) { _popup.remove(); _popup = null; }
      document.removeEventListener('mousedown', _outsideClose);
      _onChange = null; _onCommit = null;
    }

    return { open, close };
  })();

  // ── Gradient fills ────────────────────────────────────────────────────────
  /** Compute inject gradient ui. */
  function _injectGradientUI() {
    if (document.getElementById('gradient-panel')) return;
    const fillSection = document.getElementById('prop-section-fill');
    if (!fillSection) return;

    const panel = document.createElement('div');
    panel.id = 'gradient-panel';
    panel.style.cssText = 'margin-top:8px;';
    panel.innerHTML = `
      <div style="display:flex;gap:4px;margin-bottom:8px;">
        <button class="fill-type-btn active" data-fill-type="solid"
          style="flex:1;padding:4px 0;font-size:11px;border:1px solid #E5E7EB;border-radius:5px;cursor:pointer;background:#fff;color:#111827;transition:all 0.12s;">Solid</button>
        <button class="fill-type-btn" data-fill-type="linear"
          style="flex:1;padding:4px 0;font-size:11px;border:1px solid #E5E7EB;border-radius:5px;cursor:pointer;background:#fff;color:#111827;transition:all 0.12s;">Linear</button>
        <button class="fill-type-btn" data-fill-type="radial"
          style="flex:1;padding:4px 0;font-size:11px;border:1px solid #E5E7EB;border-radius:5px;cursor:pointer;background:#fff;color:#111827;transition:all 0.12s;">Radial</button>
      </div>
      <div id="gradient-controls" style="display:none;">
        <div id="gradient-preview" style="height:24px;border-radius:5px;margin-bottom:8px;border:1px solid #E5E7EB;"></div>
        <div id="gradient-angle-row" style="display:flex;align-items:center;gap:6px;margin-bottom:8px;">
          <label style="font-size:11px;color:#6B7280;white-space:nowrap;">Angle</label>
          <input id="gradient-angle" type="range" min="0" max="360" value="90" style="flex:1;accent-color:#1A56DB;" />
          <span id="gradient-angle-label" style="font-size:11px;color:#111827;min-width:28px;text-align:right;">90°</span>
        </div>
        <div id="gradient-stops" style="display:flex;flex-direction:column;gap:6px;"></div>
        <button id="gradient-add-stop"
          style="margin-top:6px;width:100%;padding:5px 0;font-size:11px;border:1px dashed #D1D5DB;border-radius:5px;background:transparent;color:#6B7280;cursor:pointer;">+ Add stop</button>
      </div>
    `;
    fillSection.appendChild(panel);

    if (!document.getElementById('gradient-styles')) {
      const s = document.createElement('style');
      s.id = 'gradient-styles';
      s.textContent = `
        .fill-type-btn.active { background:#1A56DB !important; color:#fff !important; border-color:#1A56DB !important; }
        .gradient-stop-row { display:flex; align-items:center; gap:6px; }
        .gradient-stop-swatch { width:20px; height:20px; border-radius:4px; border:1px solid #E5E7EB; cursor:pointer; flex-shrink:0; }
        .gradient-stop-pos { width:44px; padding:3px 5px; border:1px solid #E5E7EB; border-radius:4px; font-size:11px; text-align:center; }
        .gradient-stop-del { width:18px; height:18px; border:none; background:transparent; color:#9CA3AF; cursor:pointer; font-size:14px; line-height:1; border-radius:3px; flex-shrink:0; }
        .gradient-stop-del:hover { color:#EF4444; background:#FEF2F2; }
      `;
      document.head.appendChild(s);
    }
  }

  /** Compute populate gradient. */
  function _populateGradient(el) {
    _injectGradientUI();
    const panel = document.getElementById('gradient-panel');
    if (!panel) return;
    const fillType = el.fillType || 'solid';
    let grad = el.gradient;
    if (!grad || _isDefaultStockGradient(grad)) {
      // Prefer a gradient rooted in the solid fill when the stock default is still in place
      grad = (fillType === 'linear' || fillType === 'radial')
        ? _gradientFromSolid(el, el.gradient)
        : (el.gradient || _gradientFromSolid(el, null));
    }

    panel.querySelectorAll('.fill-type-btn').forEach(/** Apply btn.classList.toggle to this entry. */ btn =>
      btn.classList.toggle('active', btn.dataset.fillType === fillType));

    const controls = document.getElementById('gradient-controls');
    const angleRow = document.getElementById('gradient-angle-row');
    if (controls) controls.style.display = fillType !== 'solid' ? '' : 'none';
    if (angleRow)  angleRow.style.display = fillType === 'linear' ? '' : 'none';

    const angleInput = document.getElementById('gradient-angle');
    const angleLabel = document.getElementById('gradient-angle-label');
    if (angleInput) angleInput.value = grad.angle ?? 90;
    if (angleLabel) angleLabel.textContent = (grad.angle ?? 90) + '°';

    _renderGradientStops(grad.stops || []);
    _updateGradientPreview(fillType, grad);
  }

  /** Render gradient stops. */
  function _renderGradientStops(stops) {
    const container = document.getElementById('gradient-stops');
    if (!container) return;
    container.innerHTML = '';
    stops.forEach(/** Update row.className, row.innerHTML from stops. */ (stop, idx) => {
      const row = document.createElement('div');
      row.className = 'gradient-stop-row';
      row.innerHTML = `
        <button class="gradient-stop-swatch" style="background:${stop.color};" data-idx="${idx}" title="Pick colour"></button>
        <input class="gradient-stop-pos" type="number" min="0" max="100" value="${stop.position}" data-idx="${idx}" />
        <span style="font-size:11px;color:#9CA3AF;">%</span>
        <button class="gradient-stop-del" data-idx="${idx}" title="Remove stop">×</button>
      `;
      container.appendChild(row);
    });
  }

  /** Update gradient preview. */
  function _updateGradientPreview(fillType, grad) {
    const preview = document.getElementById('gradient-preview');
    if (!preview) return;
    const stops = (grad.stops || []).map(/** Build the formatted text. */ s => `${s.color} ${s.position}%`).join(', ');
    if (fillType === 'linear')      preview.style.background = `linear-gradient(${grad.angle ?? 90}deg, ${stops})`;
    else if (fillType === 'radial') preview.style.background = `radial-gradient(circle at center, ${stops})`;
    else                            preview.style.background = 'transparent';
  }

  /** Compute solid fill hex. */
  function _solidFillHex(el) {
    const raw = (el && el.fill) || '#111827';
    if (raw === 'transparent') return '#111827';
    if (typeof raw === 'string' && raw.startsWith('--')) {
      return _resolveTokenFill(raw) || '#111827';
    }
    if (/^#[0-9a-fA-F]{3,8}$/.test(raw)) return raw.length === 4
      ? ('#' + raw[1] + raw[1] + raw[2] + raw[2] + raw[3] + raw[3])
      : raw.slice(0, 7);
    return '#111827';
  }

  /** Build a two-stop gradient from the current solid fill (not the stock deep-blue default). */
  function _gradientFromSolid(el, existing) {
    const start = _solidFillHex(el);
    const end = existing && existing.stops && existing.stops[1] && existing.stops[1].color
      && existing.stops[1].color !== '#1A56DB'
      ? existing.stops[1].color
      : _lightenHex(start, 0.35);
    return {
      angle: (existing && existing.angle != null) ? existing.angle : 90,
      stops: [
        { color: start, position: 0 },
        { color: end, position: 100 },
      ],
    };
  }

  /** Compute lighten hex. */
  function _lightenHex(hex, amount) {
    const h = String(hex || '#111827').replace('#', '');
    if (h.length !== 6) return '#ffffff';
    const nums = [0, 2, 4].map(/** Compute min. */ function (i) {
      const n = parseInt(h.slice(i, i + 2), 16);
      return Math.min(255, Math.round(n + (255 - n) * amount));
    });
    return '#' + nums.map(/** Compute pad start. */ function (n) { return n.toString(16).padStart(2, '0'); }).join('');
  }

  /** Check whether default stock gradient. */
  function _isDefaultStockGradient(grad) {
    if (!grad || !grad.stops || grad.stops.length < 2) return true;
    const a = grad.stops[0] && grad.stops[0].color;
    const b = grad.stops[1] && grad.stops[1].color;
    return a === '#000000' && b === '#1A56DB';
  }

  /** Bind gradient controls. */
  function bindGradientControls() {
    // Fill-type toggle
    document.addEventListener('click', /** Handle click for document; run e.target.closest and State.getElement. */ function (e) {
      const btn = e.target.closest('.fill-type-btn');
      if (!btn) return;
      const fillType = btn.dataset.fillType;
      const id = State.get('selectedElementId');
      if (!id) return;
      const el = State.getElement(id);
      if (!el) return;
      document.querySelectorAll('.fill-type-btn').forEach(/** Apply b.classList.toggle to this entry. */ b => b.classList.toggle('active', b.dataset.fillType === fillType));
      const patch = { fillType };
      if (fillType === 'linear' || fillType === 'radial') {
        // Seed from solid fill so we don't jump to the stock black→deep-blue gradient
        if (!el.gradient || _isDefaultStockGradient(el.gradient) || el.fillType === 'solid') {
          patch.gradient = _gradientFromSolid(el, el.gradient);
        }
      }
      _updateEl(id, patch);
      _populateGradient({ ...(State.getElement(id) || {}), fillType, gradient: patch.gradient || el.gradient });
    });

    // Angle slider
    document.addEventListener('input', /** Handle input for document; run parseInt and document.getElementById. */ function (e) {
      if (e.target.id !== 'gradient-angle') return;
      const val = parseInt(e.target.value);
      const label = document.getElementById('gradient-angle-label');
      if (label) label.textContent = val + '°';
      const id = State.get('selectedElementId');
      const el = id && State.getElement(id);
      if (!el) return;
      const grad = { ...(el.gradient || {}), angle: val };
      if (State.getElement(id)?._groupChild) State.updateGroupChildSilent(id, { gradient: grad }); else _updateEl(id, { gradient: grad }, true);
      Canvas.renderAll();
      _updateGradientPreview(el.fillType, grad);
    });
    document.addEventListener('change', /** Handle change for document; run State.getElement and _updateEl. */ function (e) {
      if (e.target.id !== 'gradient-angle') return;
      const id = State.get('selectedElementId');
      const el = id && State.getElement(id);
      if (el) _updateEl(id, { gradient: { ...(el.gradient || {}), angle: parseInt(e.target.value) } });
    });

    // Stop position
    document.addEventListener('change', /** Handle change for document; run e.target.classList.contains and parseInt. */ function (e) {
      if (!e.target.classList.contains('gradient-stop-pos')) return;
      const idx = parseInt(e.target.dataset.idx);
      const id  = State.get('selectedElementId');
      const el  = id && State.getElement(id);
      if (!el?.gradient) return;
      const stops = JSON.parse(JSON.stringify(el.gradient.stops || []));
      if (stops[idx]) stops[idx].position = parseInt(e.target.value) || 0;
      _updateEl(id, { gradient: { ...el.gradient, stops } });
      _updateGradientPreview(el.fillType, { ...el.gradient, stops });
    });

    // Stop delete
    document.addEventListener('click', /** Handle click for document; run e.target.closest and parseInt. */ function (e) {
      const del = e.target.closest('.gradient-stop-del');
      if (!del) return;
      const idx = parseInt(del.dataset.idx);
      const id  = State.get('selectedElementId');
      const el  = id && State.getElement(id);
      if (!el?.gradient) return;
      const stops = el.gradient.stops.filter(/** Exclude matching i and idx. */ (_, i) => i !== idx);
      if (stops.length < 2) { UI.showToast('Need at least 2 stops'); return; }
      _updateEl(id, { gradient: { ...el.gradient, stops } });
      _populateGradient({ ...el, gradient: { ...el.gradient, stops } });
    });

    // Stop swatch colour picker
    document.addEventListener('click', /** Handle click for document; run e.target.closest and e.preventDefault. */ function (e) {
      const swatch = e.target.closest('.gradient-stop-swatch');
      if (!swatch) return;
      e.preventDefault();
      e.stopPropagation();
      const idx = parseInt(swatch.dataset.idx);
      const id  = State.get('selectedElementId');
      const el  = id && State.getElement(id);
      if (!el) return;
      // Ensure a gradient object exists before editing stops
      let grad = el.gradient;
      if (!grad || !grad.stops || !grad.stops.length) {
        grad = _gradientFromSolid(el, null);
        _updateEl(id, { fillType: el.fillType === 'solid' ? 'linear' : el.fillType, gradient: grad }, true);
      }
      ColorPicker.open(
        swatch,
        (grad.stops[idx] && grad.stops[idx].color) || '#000000',
        /** Complete ColorPicker.open; run State.getElement and State.updateElementSilent. */ hex => {
          const cur = State.getElement(id);
          if (!cur) return;
          const base = cur.gradient || grad;
          const stops = JSON.parse(JSON.stringify(base.stops || []));
          if (stops[idx]) stops[idx].color = hex;
          const next = { ...(base), stops };
          State.updateElementSilent(id, { gradient: next, fill: idx === 0 ? hex : cur.fill });
          swatch.style.background = hex;
          Canvas.renderAll();
          _updateGradientPreview(cur.fillType || 'linear', next);
        },
        /** Complete ColorPicker.open; run State.getElement and _updateEl. */ hex => {
          const cur = State.getElement(id);
          if (!cur) return;
          const base = cur.gradient || grad;
          const stops = JSON.parse(JSON.stringify(base.stops || []));
          if (stops[idx]) stops[idx].color = hex;
          const next = { ...(base), stops };
          const patch = { gradient: next };
          if (idx === 0) patch.fill = hex;
          _updateEl(id, patch);
          _populateGradient(State.getElement(id));
        }
      );
    });

    // Add stop
    document.addEventListener('click', /** Handle click for document; run State.getElement and UI.showToast. */ function (e) {
      if (e.target.id !== 'gradient-add-stop') return;
      const id = State.get('selectedElementId');
      const el = id && State.getElement(id);
      if (!el?.gradient) return;
      const stops = [...(el.gradient.stops || [])];
      if (stops.length >= 5) { UI.showToast('Maximum 5 stops'); return; }
      const last = stops[stops.length - 1] || { position: 100 };
      const prev = stops[stops.length - 2] || { position: 0 };
      stops.splice(stops.length - 1, 0, { color: '#ffffff', position: Math.round((last.position + prev.position) / 2) });
      _updateEl(id, { gradient: { ...el.gradient, stops } });
      _populateGradient({ ...el, gradient: { ...el.gradient, stops } });
    });
  }

  // ── Fill color ───────────────────────────────
  // ── Token fill helpers ───────────────────────
  // Resolve a fill value that might be a CSS var token name (e.g. '--color-accent')
  // to a displayable hex by reading computed style from the document root.
  /** Resolve token fill. Returns fill. */
  function _resolveTokenFill(fill) {
    if (!fill) return '#ffffff';
    if (fill.startsWith('--')) {
      const resolved = getComputedStyle(document.documentElement)
        .getPropertyValue(fill).trim();
      return resolved || fill;
    }
    return fill;
  }

  /** Check whether token fill. */
  function _isTokenFill(fill) {
    return typeof fill === 'string' && fill.startsWith('--');
  }

  // Sync swatch + input to correctly display token or raw hex
  /** Synchronize fill ui. Accesses filesystem data. */
  function _syncFillUI(fill) {
    const fs = document.getElementById('fill-swatch');
    const fi = document.getElementById('fill-hex-input');
    const tb = document.getElementById('fill-token-btn');
    const resolved = _resolveTokenFill(fill);
    if (fs) fs.style.setProperty('--swatch-color', resolved);
    if (fi) {
      fi.value = fill;
      if (_isTokenFill(fill)) {
        fi.style.color = 'var(--color-accent, #1A56DB)';
        fi.style.fontWeight = '500';
        fi.title = `Token: ${fill} = ${resolved}`;
      } else {
        fi.style.color = '';
        fi.style.fontWeight = '';
        fi.title = '';
      }
    }
    if (tb) tb.classList.toggle('active', _isTokenFill(fill));
  }

  // Open a compact token picker dropdown anchored to the button
  /** Open token picker. */
  function _openTokenPicker(anchorEl) {
    document.getElementById('fill-token-dropdown')?.remove();
    const tokens = State.get('tokens');
    const colors = tokens?.colors || {};
    if (!Object.keys(colors).length) {
      UI.showToast('No color tokens defined — add some in the Tokens tab');
      return;
    }

    const dropdown = document.createElement('div');
    dropdown.id = 'fill-token-dropdown';
    dropdown.style.cssText = [
      'position:fixed;z-index:99999;background:var(--color-surface,#fff)',
      'border:0.5px solid var(--color-border,#e5e7eb)',
      'border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,0.12)',
      'padding:4px 0;min-width:200px;max-height:260px;overflow-y:auto',
    ].join(';');

    // Unlink option at top
    const unlinkRow = document.createElement('div');
    unlinkRow.style.cssText = 'padding:6px 12px;font-size:12px;color:var(--color-text-secondary);cursor:pointer;display:flex;align-items:center;gap:8px;border-bottom:0.5px solid var(--color-border);';
    unlinkRow.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18.84 12.25l1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.72"/><path d="M5.17 11.75l-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71"/><line x1="8" y1="2" x2="8" y2="5"/><line x1="2" y1="8" x2="5" y2="8"/><line x1="16" y1="19" x2="16" y2="22"/><line x1="19" y1="16" x2="22" y2="16"/></svg>Unlink token';
    unlinkRow.addEventListener('click', /** Handle click for unlinkRow; run dropdown.remove and State.getElement. */ () => {
      dropdown.remove();
      const id = State.get('selectedElementId');
      const el = id && State.getElement(id);
      if (!el) return;
      const resolved = _resolveTokenFill(el.fill);
      _applyFill(resolved);
    });
    dropdown.appendChild(unlinkRow);

    Object.entries(colors).forEach(/** Update row.style.cssText, row.innerHTML from Object.entries. */ ([name, value]) => {
      const row = document.createElement('div');
      row.style.cssText = 'padding:6px 12px;font-size:12px;cursor:pointer;display:flex;align-items:center;gap:8px;';
      row.innerHTML = `
        <span style="width:14px;height:14px;border-radius:3px;background:${value};border:0.5px solid rgba(0,0,0,0.12);flex-shrink:0;display:inline-block;"></span>
        <span style="flex:1;color:var(--color-text-primary);font-weight:500;">${_escapeHtml(name)}</span>
        <span style="color:var(--color-text-secondary);font-size:11px;">${_escapeHtml(value)}</span>
      `;
      row.addEventListener('mouseenter', /** Handle mouseenter for row; update row.style.background. */ () => row.style.background = 'var(--color-bg-hover,#f3f4f6)');
      row.addEventListener('mouseleave', /** Handle mouseleave for row; update row.style.background. */ () => row.style.background = '');
      row.addEventListener('click', /** Handle click for row; run dropdown.remove and _applyFill. */ () => {
        dropdown.remove();
        _applyFill(name); // store the token name as the fill
      });
      dropdown.appendChild(row);
    });

    document.body.appendChild(dropdown);

    const rect = anchorEl.getBoundingClientRect();
    dropdown.style.left = Math.min(rect.left, window.innerWidth - 220) + 'px';
    dropdown.style.top  = (rect.bottom + 4) + 'px';

    const close = /** Close e. */ e => { if (!dropdown.contains(e.target) && e.target !== anchorEl) { dropdown.remove(); document.removeEventListener('mousedown', close, true); } };
    setTimeout(/** Defer document.addEventListener until this scheduled callback. */ () => document.addEventListener('mousedown', close, true), 0);
  }

  /** Bind color swatches. */
  function bindColorSwatches() {
    document.querySelectorAll('.palette-swatch').forEach(/** Apply swatch.addEventListener to this entry. */ swatch => {
      swatch.addEventListener('click', /** Handle click for swatch; run document.querySelectorAll and this.classList.add. */ function () {
        document.querySelectorAll('.palette-swatch').forEach(/** Apply s.classList.remove to this entry. */ s => s.classList.remove('active'));
        this.classList.add('active');
        _applyFill(this.dataset.hex);
      });
    });

    const fillHexInput = document.getElementById('fill-hex-input');
    if (fillHexInput) {
      fillHexInput.addEventListener('input',  /** Handle input for fillHexInput; run _applyFill. */ function () { _applyFill(this.value.trim()); });
      fillHexInput.addEventListener('change', /** Handle change for fillHexInput; run _applyFill. */ function () { _applyFill(this.value.trim()); });
    }

    // Token bind button — injected next to the fill hex input
    const fillRow = fillHexInput && fillHexInput.closest('.fill-row');
    if (fillRow && !document.getElementById('fill-token-btn')) {
      const tb = document.createElement('button');
      tb.id = 'fill-token-btn';
      tb.title = 'Bind to design token';
      tb.style.cssText = [
        'flex-shrink:0;width:24px;height:24px;border-radius:4px',
        'border:0.5px solid var(--color-border,#e5e7eb)',
        'background:none;cursor:pointer;display:flex;align-items:center;justify-content:center',
        'color:var(--color-text-secondary);transition:background 80ms,color 80ms',
      ].join(';');
      tb.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5.5 20.5"/><path d="M14 4l-4 4"/><path d="M4 14l4-4"/></svg>';
      tb.addEventListener('click', /** Handle click for tb; run _openTokenPicker. */ () => _openTokenPicker(tb));
      tb.addEventListener('mouseenter', /** Handle mouseenter for tb; update tb.style.background and tb.style.color. */ () => { tb.style.background = 'var(--color-bg-hover,#f3f4f6)'; tb.style.color = 'var(--color-accent,#1A56DB)'; });
      tb.addEventListener('mouseleave', /** Handle mouseleave for tb; update tb.style.background and tb.style.color. */ () => { tb.style.background = ''; tb.style.color = 'var(--color-text-secondary)'; });
      fillRow.appendChild(tb);
    }

    const fillSwatch = document.getElementById('fill-swatch');
    if (fillSwatch) {
      fillSwatch.addEventListener('click', /** Handle click for fillSwatch; run State.getSelectedElement and _isTokenFill. */ function () {
        const current = State.getSelectedElement();
        // Don't open color picker if currently token-bound — use token picker instead
        if (current && _isTokenFill(current.fill)) { _openTokenPicker(document.getElementById('fill-token-btn') || this); return; }
        const initial = (current && current.fill && current.fill !== 'transparent') ? current.fill : '#1A56DB';
        ColorPicker.open(
          this,
          initial,
          /** Complete ColorPicker.open; run _updateEl and _syncFillUI. */ hex => {
            const id = State.get('selectedElementId');
            if (id) _updateEl(id, { fill: hex }, true);
            _syncFillUI(hex);
          },
          /** Complete ColorPicker.open; apply fill. */ hex => _applyFill(hex)
        );
      });
    }

    // Cross-tool frequent colors (spine) on fill / border / text sections
    _mountSpineFrequentColors();
    _mountSpineFrequentFonts();
  }

  /** Mount spine frequent colors. */
  function _mountSpineFrequentColors() {
    const fillSection = document.getElementById('prop-section-fill');
    if (fillSection) {
      _spineMountColors(fillSection, /** Complete _spineMountColors; run _applyFill. */ function (hex) { _applyFill(hex); }, { label: 'Often used', limit: 10 });
    }
    const borderSection = document.getElementById('prop-section-border')
      || document.getElementById('prop-section-stroke');
    if (borderSection) {
      _spineMountColors(borderSection, /** Complete _spineMountColors; run document.getElementById and swatch.style.setProperty. */ function (hex) {
        const colorInput = document.getElementById('border-color-input');
        const swatch = document.getElementById('border-swatch');
        if (colorInput) colorInput.value = hex;
        if (swatch) swatch.style.setProperty('--swatch-color', hex);
        const id = State.get('selectedElementId');
        if (id) {
          const widthInput = document.getElementById('border-width-input');
          const width = widthInput ? (parseFloat(widthInput.value) || 0) : 0;
          _updateEl(id, { borderColor: hex, borderWidth: width });
        }
        _spineRecordColor(hex);
      }, { label: 'Often used', limit: 8 });
    }
    const textSection = document.getElementById('prop-section-typography')
      || document.getElementById('prop-section-text');
    if (textSection) {
      const textColorHost = document.getElementById('text-color-swatch')
        && document.getElementById('text-color-swatch').closest('.prop-field, .prop-row, .fill-row');
      _spineMountColors(textColorHost || textSection, /** Complete _spineMountColors; run document.getElementById and colorSwatch.style.setProperty. */ function (hex) {
        const colorInput = document.getElementById('text-color-input');
        const colorSwatch = document.getElementById('text-color-swatch');
        if (colorSwatch) colorSwatch.style.setProperty('--swatch-color', hex);
        if (colorInput) colorInput.value = hex;
        const id = State.get('selectedElementId');
        if (id) _updateEl(id, { textColor: hex });
        _spineRecordColor(hex);
      }, { label: 'Often used', limit: 8, margin: '4px 0 0' });
    }
  }

  /** Mount spine frequent fonts. */
  function _mountSpineFrequentFonts() {
    _spineEnsureInit();
    if (typeof moreSpine === 'undefined' || !moreSpine.mountFrequentFonts) return;
    const typo = document.getElementById('prop-section-typography');
    if (!typo) return;
    const fontField = typo.querySelector('[data-prop="fontFamily"]');
    const hostParent = (fontField && fontField.closest('.prop-field')) || typo;
    moreSpine.mountFrequentFonts(hostParent, /** Complete moreSpine.mountFrequentFonts; run document.querySelector and document.createElement. */ function (stack) {
      const sel = document.querySelector('[data-prop="fontFamily"]');
      if (sel) {
        let opt = Array.from(sel.options).find(/** Match o.value to stack. */ function (o) { return o.value === stack; });
        if (!opt) {
          opt = document.createElement('option');
          opt.value = stack;
          opt.textContent = (moreSpine.fontShortLabel && moreSpine.fontShortLabel(stack)) || stack;
          sel.appendChild(opt);
        }
        sel.value = stack;
        _applyPropChange(sel, false);
      }
    }, { label: 'Often used', limit: 8, margin: '4px 0 0' });
  }

  /** Apply fill. */
  function _applyFill(value) {
    if (!value) return;
    _syncFillUI(value);
    const id = State.get('selectedElementId');
    if (!id) return;
    const el = State.getElement(id);
    if (!el) return;

    const patch = _expandIconProps(el, { fill: value });
    // In linear/radial mode the canvas paints from gradient stops — keep them in sync
    // so the solid swatch / hex field actually changes what you see.
    if ((el.fillType === 'linear' || el.fillType === 'radial') && value !== 'transparent'
        && !String(value).startsWith('--')) {
      const grad = el.gradient
        ? JSON.parse(JSON.stringify(el.gradient))
        : _gradientFromSolid({ fill: value }, null);
      if (!grad.stops || !grad.stops.length) {
        grad.stops = [{ color: value, position: 0 }, { color: _lightenHex(value, 0.35), position: 100 }];
      } else {
        grad.stops[0].color = value;
      }
      patch.gradient = grad;
    }

    if (el._isMain) {
      State.updateMainComponent(id, patch);
      if (window.Canvas) Canvas.renderAll();
    } else if (el.mainId) {
      Object.keys(patch).forEach(/** Apply State.setInstanceOverride to this entry. */ function (k) { State.setInstanceOverride(id, k, patch[k]); });
      if (window.Canvas) Canvas.renderAll();
      _populateComponentPanel(State.getElement(id));
    } else {
      _updateEl(id, patch);
    }
    if ((el.fillType === 'linear' || el.fillType === 'radial') && patch.gradient) {
      _populateGradient(State.getElement(id));
    }
    _spineRecordColor(value);
    if (State.get('panelTab') === 'code') refreshCode();
  }

  // ── Layers panel (see panel-layers.js) ──
  /** Compute rebuild layers. */
  function rebuildLayers() {
    if (typeof PanelLayers !== 'undefined') PanelLayers.rebuildLayers();
  }


  /** Escape html. Returns the transformed text. */
  function _escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ── Component cards ───────────────────────────
  /** Bind component cards. */
  function bindComponentCards() {
    // Delegated to Components.renderComponentsSidebar() in components.js
    if (window.Components) Components.renderComponentsSidebar();
  }

  // ── Component search ──────────────────────────
  /** Bind component search. */
  function bindComponentSearch() {
    // Search binding is owned by Components.renderComponentsSidebar()
  }

  // ── Alignment toolbar ─────────────────────────
  // Injected into the canvas toolbar area above the canvas.
  // Shows align + distribute buttons. Disabled state when nothing selected.

  /** Compute inject align toolbar. */
  function _injectAlignToolbar() {
    // Don't double-inject
    if (document.getElementById('align-toolbar')) return;

    const toolbar = document.createElement('div');
    toolbar.id = 'align-toolbar';
    toolbar.innerHTML = `
      <div class="align-group" title="Align horizontally">
        <button class="align-btn" data-align="left"     title="Align left edges">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <line x1="2" y1="1" x2="2" y2="13"/>
            <rect x="3" y="3" width="6" height="3" rx="0.5"/>
            <rect x="3" y="8" width="9" height="3" rx="0.5"/>
          </svg>
        </button>
        <button class="align-btn" data-align="center-h" title="Center horizontally">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <line x1="7" y1="1" x2="7" y2="13"/>
            <rect x="2" y="3" width="10" height="3" rx="0.5"/>
            <rect x="3.5" y="8" width="7" height="3" rx="0.5"/>
          </svg>
        </button>
        <button class="align-btn" data-align="right"    title="Align right edges">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <line x1="12" y1="1" x2="12" y2="13"/>
            <rect x="5" y="3" width="6" height="3" rx="0.5"/>
            <rect x="2" y="8" width="9" height="3" rx="0.5"/>
          </svg>
        </button>
      </div>
      <div class="align-sep"></div>
      <div class="align-group" title="Align vertically">
        <button class="align-btn" data-align="top"      title="Align top edges">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <line x1="1" y1="2" x2="13" y2="2"/>
            <rect x="3" y="3" width="3" height="6" rx="0.5"/>
            <rect x="8" y="3" width="3" height="9" rx="0.5"/>
          </svg>
        </button>
        <button class="align-btn" data-align="center-v" title="Center vertically">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <line x1="1" y1="7" x2="13" y2="7"/>
            <rect x="3" y="2" width="3" height="10" rx="0.5"/>
            <rect x="8" y="3.5" width="3" height="7" rx="0.5"/>
          </svg>
        </button>
        <button class="align-btn" data-align="bottom"   title="Align bottom edges">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <line x1="1" y1="12" x2="13" y2="12"/>
            <rect x="3" y="2" width="3" height="9" rx="0.5"/>
            <rect x="8" y="5" width="3" height="6" rx="0.5"/>
          </svg>
        </button>
      </div>
      <div class="align-sep"></div>
      <div class="align-group" title="Distribute">
        <button class="align-btn" data-distribute="h"   title="Distribute horizontally (need 3+)">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <line x1="1"  y1="1" x2="1"  y2="13"/>
            <line x1="13" y1="1" x2="13" y2="13"/>
            <rect x="5" y="4" width="4" height="6" rx="0.5"/>
          </svg>
        </button>
        <button class="align-btn" data-distribute="v"   title="Distribute vertically (need 3+)">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <line x1="1" y1="1"  x2="13" y2="1"/>
            <line x1="1" y1="13" x2="13" y2="13"/>
            <rect x="4" y="5" width="6" height="4" rx="0.5"/>
          </svg>
        </button>
      </div>
    `;

    toolbar.insertAdjacentHTML('beforeend','<div class="align-sep"></div><button type="button" class="align-btn" data-create-stack="1" title="Create stack (Shift+A)" aria-label="Create stack"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor"><rect x="1" y="1" width="12" height="12" rx="2"/><path d="M4 5h6M4 9h6"/></svg></button>');

    // Inject into the left tools group so it sits with zoom/grid/snap controls
    const toolsLeft = document.querySelector('.canvas-tools-left');
    if (toolsLeft) {
      const sep = document.createElement('div');
      sep.className = 'tb-sep';
      toolsLeft.appendChild(sep);
      toolsLeft.appendChild(toolbar);
    }

    // Inject styles once
    if (!document.getElementById('align-toolbar-styles')) {
      const s = document.createElement('style');
      s.id = 'align-toolbar-styles';
      s.textContent = `
        #align-toolbar {
          display: flex;
          align-items: center;
          gap: 2px;
          padding: 0 4px;
          border-left: 1px solid var(--color-border, #E5E7EB);
          margin-left: 4px;
        }
        .align-group { display: flex; gap: 1px; }
        .align-sep {
          width: 1px; height: 16px;
          background: var(--color-border, #E5E7EB);
          margin: 0 3px;
        }
        .align-btn {
          display: flex; align-items: center; justify-content: center;
          width: 26px; height: 26px;
          border: none; background: transparent;
          border-radius: 4px; cursor: pointer;
          color: var(--color-text-secondary, #6B7280);
          transition: background 0.12s, color 0.12s;
        }
        .align-btn:hover:not(:disabled) {
          background: var(--color-bg-hover, #F3F4F6);
          color: var(--color-text-primary, #111827);
        }
        .align-btn:disabled { opacity: 0.35; cursor: not-allowed; }
      `;
      document.head.appendChild(s);
    }
  }

  /** Bind align toolbar. */
  function _bindAlignToolbar() {
    // Update disabled state when selection changes
    State.on('selectedElementId', _updateAlignState);
    State.on('elements', _updateAlignState);

    document.addEventListener('click', /** Handle click for document; run e.target.closest and AutoLayout.wrapSelection. */ function (e) {
      const btn = e.target.closest('.align-btn');
      if (!btn || btn.disabled) return;
      if(btn.dataset.createStack && window.AutoLayout){AutoLayout.wrapSelection();return;}

      if (btn.dataset.align)      Canvas.align(btn.dataset.align);
      if (btn.dataset.distribute) Canvas.distribute(btn.dataset.distribute);
    });

    _updateAlignState();
  }

  /** Update align state. */
  function _updateAlignState() {
    const count = State.getSelectedIds().filter(/** Reuse el and exclude el.locked. */ id => {const el=State.getElement(id);return el && !el.locked;}).length;
    document.querySelectorAll('#align-toolbar .align-btn').forEach(/** Update btn.disabled from document.querySelectorAll. */ btn => {
      btn.disabled = btn.dataset.createStack ? count < 2 : btn.dataset.distribute ? count < 3 : count < 1;
    });
  }

  // ── Tokens tab ─────────────────────────────────────────────────────────────
  //   • 7 token categories: color, spacing, typography, radius, shadow, opacity, duration
  //   • Token groups (slash-separated names: "brand/primary")
  //   • Token aliasing (value = "--other-token-name")
  //   • Multi-format export: CSS vars, W3C DTCG JSON, JS ESM, Tailwind config

  const TOKEN_CATEGORIES = [
    { key: 'colors',     label: 'Color',      icon: 'palette',          addDefault: { name: 'color/new',    value: '#6366f1' } },
    { key: 'spacing',    label: 'Spacing',     icon: 'move-horizontal',  addDefault: { name: 'space/new',    value: '16px'    } },
    { key: 'typography', label: 'Typography',  icon: 'type',             addDefault: { name: 'font-size/new',value: '14px'    } },
    { key: 'radius',     label: 'Radius',      icon: 'square',           addDefault: { name: 'radius/new',   value: '8px'     } },
    { key: 'shadow',     label: 'Shadow',      icon: 'layers',           addDefault: { name: 'shadow/new',   value: '0 2px 8px rgba(0,0,0,0.1)' } },
    { key: 'opacity',    label: 'Opacity',     icon: 'blend',            addDefault: { name: 'opacity/new',  value: '1'       } },
    { key: 'duration',   label: 'Duration',    icon: 'timer',            addDefault: { name: 'duration/new', value: '200ms'   } },
  ];

  let _tokenActiveCategory = 'colors';
  let _tokenSearchQ = '';

  /** Render tokens tab. */
  function _renderTokensTab() {
    const panel = document.getElementById('panel-tokens');
    if (!panel) return;
    const tokens = State.get('tokens') || {};

    // Ensure all category keys exist
    TOKEN_CATEGORIES.forEach(/** Update tokens from TOKEN_CATEGORIES. */ c => { if (!tokens[c.key]) tokens[c.key] = {}; });

    // Count tokens per category
    const counts = {};
    TOKEN_CATEGORIES.forEach(/** Update counts from TOKEN_CATEGORIES. */ c => { counts[c.key] = Object.keys(tokens[c.key] || {}).length; });
    const total = Object.values(counts).reduce(/** Combine a and b. */ (a, b) => a + b, 0);

    panel.innerHTML = `
      <div style="display:flex;flex-direction:column;height:100%;overflow:hidden;">

        ${typeof BrandKitsUI !== 'undefined' ? BrandKitsUI.renderTokensStrip() : ''}

        <!-- Header: search + export -->
        <div style="padding:10px 12px 8px;border-bottom:1px solid var(--color-border);flex-shrink:0;">
          <div style="display:flex;gap:6px;margin-bottom:8px;">
            <div style="flex:1;position:relative;">
              <input id="token-search" placeholder="Search tokens…" value="${_escapeHtml(_tokenSearchQ)}"
                style="width:100%;padding:5px 8px 5px 26px;border:1px solid var(--color-border);border-radius:6px;font-size:11px;background:var(--color-surface);color:var(--color-text-primary);box-sizing:border-box;">
              <i data-lucide="search" style="position:absolute;left:7px;top:50%;transform:translateY(-50%);width:12px;height:12px;color:var(--color-text-secondary);pointer-events:none;"></i>
            </div>
            <div style="position:relative;display:flex;gap:4px;">
              <button id="token-import-btn" title="Import tokens"
                style="height:28px;padding:0 8px;border-radius:6px;border:1px solid var(--color-border);background:var(--color-surface);font-size:11px;cursor:pointer;display:flex;align-items:center;gap:4px;color:var(--color-text-primary);">
                <i data-lucide="upload" style="width:12px;height:12px;"></i> Import
              </button>
              <button id="token-export-btn" title="Export tokens"
                style="height:28px;padding:0 8px;border-radius:6px;border:1px solid var(--color-border);background:var(--color-surface);font-size:11px;cursor:pointer;display:flex;align-items:center;gap:4px;color:var(--color-text-primary);">
                <i data-lucide="download" style="width:12px;height:12px;"></i> Export
              </button>
            </div>
          </div>

          <!-- Category pills -->
          <div style="display:flex;gap:4px;flex-wrap:wrap;">
            <button class="tk-cat-btn" data-cat="__all__"
              style="padding:3px 8px;border-radius:12px;font-size:10px;cursor:pointer;border:1px solid ${_tokenActiveCategory==='__all__'?'var(--color-accent)':'var(--color-border)'};background:${_tokenActiveCategory==='__all__'?'var(--color-accent-dim,#EBF0FF)':'var(--color-surface)'};color:${_tokenActiveCategory==='__all__'?'var(--color-accent)':'var(--color-text-secondary)'};">
              All <span style="opacity:0.7;">${total}</span>
            </button>
            ${TOKEN_CATEGORIES.map(/** Build the formatted text. */ c => `
              <button class="tk-cat-btn" data-cat="${c.key}"
                style="padding:3px 8px;border-radius:12px;font-size:10px;cursor:pointer;border:1px solid ${_tokenActiveCategory===c.key?'var(--color-accent)':'var(--color-border)'};background:${_tokenActiveCategory===c.key?'var(--color-accent-dim,#EBF0FF)':'var(--color-surface)'};color:${_tokenActiveCategory===c.key?'var(--color-accent)':'var(--color-text-secondary)'};">
                ${c.label}${counts[c.key] ? ` <span style="opacity:0.7;">${counts[c.key]}</span>` : ''}
              </button>`).join('')}
          </div>
        </div>

        <!-- Token list -->
        <div id="token-list-body" style="flex:1;overflow-y:auto;padding:8px 12px;">
          ${_buildTokenListHTML(tokens)}
        </div>

        <!-- Footer: add button -->
        <div style="padding:8px 12px;border-top:1px solid var(--color-border);flex-shrink:0;">
          <button id="token-add-btn"
            style="width:100%;padding:6px;border-radius:6px;border:1px dashed var(--color-border);background:none;font-size:11px;cursor:pointer;color:var(--color-text-secondary);display:flex;align-items:center;justify-content:center;gap:4px;">
            <i data-lucide="plus" style="width:12px;height:12px;"></i>
            Add ${_tokenActiveCategory === '__all__' ? 'token' : TOKEN_CATEGORIES.find(/** Match c.key to token active category. */ c=>c.key===_tokenActiveCategory)?.label.toLowerCase() + ' token'}
          </button>
        </div>
      </div>
    `;

    if (window.Icons) Icons.refresh();
    _bindTokensTabEvents();
    if (typeof BrandKitsUI !== 'undefined' && BrandKitsUI.bindTokensStrip) {
      BrandKitsUI.bindTokensStrip(panel, { onApplied: /** Handle applied. */ function () { _renderTokensTab(); } });
    }
  }

  /** Build token list html. */
  function _buildTokenListHTML(tokens) {
    const q = _tokenSearchQ.toLowerCase().trim();
    const cats = _tokenActiveCategory === '__all__'
      ? TOKEN_CATEGORIES
      : TOKEN_CATEGORIES.filter(/** Match c.key to token active category. */ c => c.key === _tokenActiveCategory);

    const sections = cats.map(/** Build the formatted text. */ cat => {
      const entries = Object.entries(tokens[cat.key] || {})
        .filter(/** Exclude q or check membership in name.to lower case or check membership in string.to lower case. */ ([name, val]) => !q || name.toLowerCase().includes(q) || String(val).toLowerCase().includes(q));

      if (!entries.length && _tokenActiveCategory !== '__all__') {
        return `<div style="text-align:center;padding:24px 0;color:var(--color-text-secondary);font-size:11px;">
          No ${cat.label.toLowerCase()} tokens yet.<br>Click "Add" below to create one.
        </div>`;
      }
      if (!entries.length) return '';

      // Group by prefix (before first slash)
      const groups = {};
      entries.forEach(/** Update groups.cleanGroup from entries. */ ([name, val]) => {
        const slash = name.lastIndexOf('/');
        const group = slash > 0 ? name.slice(name.indexOf('--') >= 0 ? name.indexOf('--')+2 : 0, slash+1 > name.indexOf('--')+2 ? slash : name.length) : '_';
        const cleanGroup = name.startsWith('--') ? name.slice(2, slash > 0 ? slash : undefined).replace(/\/.*/, '') : name.slice(0, slash > 0 ? slash : undefined) || '_';
        if (!groups[cleanGroup]) groups[cleanGroup] = [];
        groups[cleanGroup].push([name, val]);
      });

      const isMultiGroup = Object.keys(groups).length > 1;
      const rows = entries.map(/** Build token row. */ ([name, val]) => _buildTokenRow(name, val, cat.key)).join('');

      return `
        ${cats.length > 1 ? `<div style="font-size:10px;font-weight:600;color:var(--color-text-secondary);text-transform:uppercase;letter-spacing:0.06em;padding:8px 0 4px;">${cat.label}</div>` : ''}
        ${rows}
      `;
    }).join('');

    return sections || `<div style="text-align:center;padding:32px 0;color:var(--color-text-secondary);font-size:11px;">No tokens match your search.</div>`;
  }

  /** Build token row. */
  function _buildTokenRow(name, value, catKey) {
    const isAlias = typeof value === 'string' && value.startsWith('--');
    const isColor = catKey === 'colors';
    const displayName = name.startsWith('--') ? name.slice(2) : name;

    // Alias badge
    const aliasBadge = isAlias
      ? `<span style="font-size:9px;background:var(--color-accent-dim,#EBF0FF);color:var(--color-accent);border-radius:3px;padding:1px 4px;margin-left:4px;">alias</span>`
      : '';

    // Value preview
    let preview = '';
    if (isColor) {
      const resolved = isAlias ? _resolveTokenAlias(value) : value;
      preview = `<div class="tk-color-swatch" data-name="${_escapeHtml(name)}" title="Click to pick color"
        style="width:18px;height:18px;border-radius:3px;background:${_escapeHtml(resolved)};border:1px solid rgba(0,0,0,0.1);cursor:pointer;flex-shrink:0;"></div>`;
    } else if (catKey === 'spacing' || catKey === 'radius') {
      const px = parseInt(value) || 0;
      const w = catKey === 'radius' ? Math.min(px * 1.5, 32) : Math.min(px * 1.2, 48);
      preview = `<div style="width:${w}px;height:8px;background:var(--color-accent);opacity:0.35;border-radius:${catKey==='radius'?value:'2px'};flex-shrink:0;min-width:4px;"></div>`;
    } else if (catKey === 'shadow') {
      preview = `<div style="width:16px;height:16px;background:var(--color-surface);border-radius:3px;box-shadow:${_escapeHtml(value)};flex-shrink:0;border:1px solid var(--color-border);"></div>`;
    } else if (catKey === 'opacity') {
      const op = parseFloat(value) || 1;
      preview = `<div style="width:16px;height:16px;background:var(--color-accent);border-radius:3px;opacity:${op};flex-shrink:0;"></div>`;
    } else if (catKey === 'duration') {
      preview = `<span style="font-size:9px;color:var(--color-text-secondary);font-family:monospace;">⏱</span>`;
    } else if (catKey === 'typography') {
      const isSize = name.includes('size') || name.includes('font-size');
      const isWeight = name.includes('weight');
      const isLeading = name.includes('line') || name.includes('leading');
      if (isSize) {
        const sz = Math.min(parseInt(value) || 14, 22);
        preview = `<span style="font-size:${sz}px;line-height:1;color:var(--color-text-primary);flex-shrink:0;">Aa</span>`;
      } else if (isWeight) {
        preview = `<span style="font-weight:${value};font-size:11px;color:var(--color-text-primary);flex-shrink:0;">B</span>`;
      } else {
        preview = `<span style="font-size:9px;color:var(--color-text-secondary);font-family:monospace;flex-shrink:0;">T</span>`;
      }
    }

    const varName = name.startsWith('--') ? name : `--${name}`;

    return `
      <div class="tk-row" data-name="${_escapeHtml(name)}" data-cat="${catKey}"
        style="display:flex;align-items:center;gap:6px;padding:5px 6px;border-radius:5px;border:1px solid var(--color-border);margin-bottom:3px;background:var(--color-surface);cursor:default;">
        ${preview}
        <div style="flex:1;min-width:0;overflow:hidden;">
          <div style="display:flex;align-items:center;gap:2px;">
            <span class="tk-name" title="${_escapeHtml(displayName)}"
              style="font-size:11px;color:var(--color-text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:120px;">${_escapeHtml(displayName)}</span>
            ${aliasBadge}
          </div>
          <span class="tk-value" title="${_escapeHtml(String(value))}"
            style="font-size:10px;color:var(--color-text-secondary);font-family:monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;max-width:140px;">${_escapeHtml(String(value))}</span>
        </div>
        <button class="tk-copy-btn" data-var="${_escapeHtml(varName)}" title="Copy CSS var"
          style="width:20px;height:20px;border:none;background:none;cursor:pointer;opacity:0.5;display:flex;align-items:center;justify-content:center;flex-shrink:0;border-radius:3px;">
          <i data-lucide="copy" style="width:11px;height:11px;"></i>
        </button>
        <button class="tk-edit-btn" data-name="${_escapeHtml(name)}" data-cat="${catKey}" title="Edit token"
          style="width:20px;height:20px;border:none;background:none;cursor:pointer;opacity:0.5;display:flex;align-items:center;justify-content:center;flex-shrink:0;border-radius:3px;">
          <i data-lucide="pencil" style="width:11px;height:11px;"></i>
        </button>
        <button class="tk-del-btn" data-name="${_escapeHtml(name)}" data-cat="${catKey}" title="Delete"
          style="width:20px;height:20px;border:none;background:none;cursor:pointer;opacity:0.4;display:flex;align-items:center;justify-content:center;flex-shrink:0;border-radius:3px;">
          <i data-lucide="trash-2" style="width:11px;height:11px;color:#ef4444;"></i>
        </button>
      </div>`;
  }

  /** Resolve token alias. */
  function _resolveTokenAlias(aliasValue) {
    // Follow alias chain, max 5 hops
    const tokens = State.get('tokens') || {};
    let val = aliasValue;
    for (let i = 0; i < 5; i++) {
      if (!val || !val.startsWith('--')) break;
      let found = null;
      for (const cat of Object.values(tokens)) {
        if (cat[val] !== undefined) { found = cat[val]; break; }
        // Also try without '--' prefix key
        const noPrefix = val.slice(2);
        if (cat[noPrefix] !== undefined) { found = cat[noPrefix]; break; }
      }
      if (!found || found === val) break;
      val = found;
    }
    // Fall back to computed style
    if (val && val.startsWith('--')) {
      const computed = getComputedStyle(document.documentElement).getPropertyValue(val).trim();
      return computed || '#888888';
    }
    return val || '#888888';
  }

  /** Bind tokens tab events. */
  function _bindTokensTabEvents() {
    // Category pills
    document.querySelectorAll('.tk-cat-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run _renderTokensTab. */ () => {
        _tokenActiveCategory = btn.dataset.cat;
        _renderTokensTab();
      });
    });

    // Search
    const searchEl = document.getElementById('token-search');
    if (searchEl) {
      searchEl.addEventListener('input', /** Handle input for searchEl; run document.getElementById and _buildTokenListHTML. */ e => {
        _tokenSearchQ = e.target.value;
        const body = document.getElementById('token-list-body');
        if (body) body.innerHTML = _buildTokenListHTML(State.get('tokens') || {});
        if (window.Icons) Icons.refresh();
      });
    }

    // Add button
    document.getElementById('token-add-btn')?.addEventListener('click', /** Handle click for document.getElementById; run TOKEN_CATEGORIES.find and _openTokenEditModal. */ () => {
      const catKey = _tokenActiveCategory === '__all__' ? 'colors' : _tokenActiveCategory;
      const cat = TOKEN_CATEGORIES.find(/** Match c.key to cat key. */ c => c.key === catKey);
      _openTokenEditModal(null, catKey, cat?.addDefault?.name || 'new-token', cat?.addDefault?.value || '');
    });

    // Export button
    document.getElementById('token-export-btn')?.addEventListener('click', /** Handle click for document.getElementById; run _openTokenExportModal. */ () => _openTokenExportModal());
    document.getElementById('token-import-btn')?.addEventListener('click', /** Handle click for document.getElementById; run CanvasFeatures.importTokensFile and setTimeout. */ () => {
      if (typeof CanvasFeatures !== 'undefined' && CanvasFeatures.importTokensFile) {
        CanvasFeatures.importTokensFile();
        setTimeout(/** Defer _renderTokensTab until this scheduled callback. */ () => _renderTokensTab(), 300);
      }
    });

    // Color swatches
    document.querySelectorAll('.tk-color-swatch').forEach(/** Apply sw.addEventListener to this entry. */ sw => {
      sw.addEventListener('click', /** Handle click for sw; run document.createElement and cur.startsWith. */ () => {
        const name = sw.dataset.name;
        const t = State.get('tokens');
        const cur = t.colors[name] || '#000000';
        const picker = document.createElement('input');
        picker.type = 'color';
        try { picker.value = cur.startsWith('#') ? cur : '#000000'; } catch(e) {}
        picker.style.cssText = 'position:fixed;left:-9999px;opacity:0;';
        document.body.appendChild(picker);
        picker.click();
        picker.addEventListener('input', /** Handle input for picker; run document.documentElement.style.setProperty. */ e => {
          t.colors[name] = e.target.value;
          State.set('tokens', t);
          document.documentElement.style.setProperty(name, e.target.value);
          sw.style.background = e.target.value;
        });
        picker.addEventListener('change', /** Handle change for picker; run picker.remove and _renderTokensTab. */ () => { picker.remove(); _renderTokensTab(); });
      });
    });

    // Copy CSS var
    document.querySelectorAll('.tk-copy-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run UI.showToast. */ () => {
        const txt = `var(${btn.dataset.var})`;
        navigator.clipboard?.writeText(txt).catch(/** Ignore this rejected optional operation. */ ()=>{});
        if (typeof UI !== 'undefined') UI.showToast(`Copied: ${txt}`);
      });
    });

    // Edit
    document.querySelectorAll('.tk-edit-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run _openTokenEditModal. */ () => {
        const { name, cat } = btn.dataset;
        const t = State.get('tokens');
        _openTokenEditModal(name, cat, name, (t[cat] || {})[name] || '');
      });
    });

    // Delete
    document.querySelectorAll('.tk-del-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run document.documentElement.style.removeProperty and name.startsWith. */ () => {
        const { name, cat } = btn.dataset;
        const t = State.get('tokens');
        if (t[cat]) { delete t[cat][name]; State.set('tokens', t); }
        document.documentElement.style.removeProperty(name.startsWith('--') ? name : `--${name}`);
        _renderTokensTab();
      });
    });
  }

  // ── Token edit modal ──────────────────────────────────────────────────────

  /** Open token edit modal. */
  function _openTokenEditModal(existingName, catKey, defaultName, defaultValue) {
    const isNew = !existingName;
    const overlay = document.createElement('div');
    overlay.id = 'token-edit-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;';

    const cat = TOKEN_CATEGORIES.find(/** Match c.key to cat key. */ c => c.key === catKey) || TOKEN_CATEGORIES[0];

    overlay.innerHTML = `
      <div style="background:var(--color-surface,#fff);border-radius:10px;padding:20px;width:320px;box-shadow:0 8px 32px rgba(0,0,0,0.16);">
        <div style="font-size:13px;font-weight:600;margin-bottom:14px;color:var(--color-text-primary);">
          ${isNew ? 'New' : 'Edit'} ${cat.label} Token
        </div>

        <label style="font-size:11px;color:var(--color-text-secondary);display:block;margin-bottom:3px;">Name <span style="opacity:0.6;">(use slashes for groups: color/brand/primary)</span></label>
        <input id="tkmod-name" value="${_escapeHtml(defaultName)}"
          style="width:100%;padding:6px 8px;border:1px solid var(--color-border);border-radius:6px;font-size:12px;background:var(--color-surface);color:var(--color-text-primary);box-sizing:border-box;margin-bottom:10px;">

        <label style="font-size:11px;color:var(--color-text-secondary);display:block;margin-bottom:3px;">
          Value <span style="opacity:0.6;">(raw value or --alias-name)</span>
        </label>
        <div style="display:flex;gap:6px;margin-bottom:6px;">
          <input id="tkmod-value" value="${_escapeHtml(String(defaultValue))}"
            style="flex:1;padding:6px 8px;border:1px solid var(--color-border);border-radius:6px;font-size:12px;background:var(--color-surface);color:var(--color-text-primary);">
          ${catKey === 'colors' ? `<input id="tkmod-color-picker" type="color" value="${defaultValue.startsWith('#') ? defaultValue : '#000000'}"
            style="width:32px;height:32px;padding:2px;border:1px solid var(--color-border);border-radius:5px;cursor:pointer;">` : ''}
        </div>

        ${catKey === 'colors' ? `
          <div style="margin-bottom:10px;">
            <div style="font-size:10px;color:var(--color-text-secondary);margin-bottom:4px;">Or alias to existing token:</div>
            <select id="tkmod-alias-sel"
              style="width:100%;padding:5px 8px;border:1px solid var(--color-border);border-radius:5px;font-size:11px;background:var(--color-surface);color:var(--color-text-primary);">
              <option value="">— raw value —</option>
              ${Object.keys(State.get('tokens')?.colors || {}).filter(/** Exclude matching n and existing name. */ n=>n!==existingName).map(/** Build the formatted text. */ n=>`<option value="${_escapeHtml(n)}" ${defaultValue===n?'selected':''}>${_escapeHtml(n)}</option>`).join('')}
            </select>
          </div>` : ''}

        <div style="display:flex;gap:8px;margin-top:14px;">
          <button id="tkmod-cancel" style="flex:1;padding:7px;border-radius:6px;border:1px solid var(--color-border);background:none;font-size:12px;cursor:pointer;color:var(--color-text-primary);">Cancel</button>
          <button id="tkmod-save" style="flex:1;padding:7px;border-radius:6px;border:none;background:var(--color-accent,#1A56DB);color:#fff;font-size:12px;font-weight:500;cursor:pointer;">
            ${isNew ? 'Create' : 'Save'}
          </button>
        </div>
      </div>`;

    document.body.appendChild(overlay);

    const nameInp  = overlay.querySelector('#tkmod-name');
    const valInp   = overlay.querySelector('#tkmod-value');
    const colorPkr = overlay.querySelector('#tkmod-color-picker');
    const aliasSel = overlay.querySelector('#tkmod-alias-sel');

    if (colorPkr) {
      colorPkr.addEventListener('input', /** Handle input for colorPkr; update valInp.value. */ e => { valInp.value = e.target.value; });
    }
    if (aliasSel) {
      aliasSel.addEventListener('change', /** Handle change for aliasSel; update valInp.value. */ e => {
        if (e.target.value) valInp.value = e.target.value;
      });
    }

    overlay.querySelector('#tkmod-cancel').addEventListener('click', /** Handle click for overlay.querySelector; run overlay.remove. */ () => overlay.remove());
    overlay.addEventListener('click', /** Handle click for overlay; run overlay.remove. */ e => { if (e.target === overlay) overlay.remove(); });

    overlay.querySelector('#tkmod-save').addEventListener('click', /** Handle click for overlay.querySelector; run newName.startsWith and document.documentElement.style.removeProperty. */ () => {
      let newName  = nameInp.value.trim();
      const newVal = valInp.value.trim();
      if (!newName || !newVal) return;
      // Normalise name: ensure it starts with '--'
      if (!newName.startsWith('--')) newName = '--' + newName;

      const t = State.get('tokens');
      if (!t[catKey]) t[catKey] = {};

      // Rename: delete old key, add new
      if (existingName && existingName !== newName) {
        delete t[catKey][existingName];
        document.documentElement.style.removeProperty(existingName.startsWith('--') ? existingName : `--${existingName}`);
      }
      t[catKey][newName] = newVal;
      State.set('tokens', t);
      // Apply to live doc
      document.documentElement.style.setProperty(newName, _resolveTokenAlias(newVal));
      overlay.remove();
      _renderTokensTab();
      if (typeof UI !== 'undefined') UI.showToast(`Token ${newName} ${isNew ? 'created' : 'updated'}`);
    });

    nameInp.focus();
    nameInp.select();
  }

  // ── Token export modal ────────────────────────────────────────────────────

  /** Open token export modal. */
  function _openTokenExportModal() {
    const overlay = document.createElement('div');
    overlay.id = 'token-export-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;';

    const tokens = State.get('tokens') || {};

    overlay.innerHTML = `
      <div style="background:var(--color-surface,#fff);border-radius:10px;width:440px;max-height:80vh;display:flex;flex-direction:column;box-shadow:0 8px 40px rgba(0,0,0,0.18);">
        <div style="padding:16px 20px 12px;border-bottom:1px solid var(--color-border);display:flex;align-items:center;justify-content:space-between;flex-shrink:0;">
          <span style="font-size:13px;font-weight:600;color:var(--color-text-primary);">Export Design Tokens</span>
          <button id="tkexp-close" style="border:none;background:none;font-size:18px;cursor:pointer;color:var(--color-text-secondary);">×</button>
        </div>

        <!-- Format tabs -->
        <div style="display:flex;gap:0;border-bottom:1px solid var(--color-border);flex-shrink:0;">
          ${[
            { id: 'css',      label: 'CSS Vars'   },
            { id: 'dtcg',     label: 'W3C DTCG'   },
            { id: 'js',       label: 'JS / ESM'   },
            { id: 'tailwind', label: 'Tailwind'   },
          ].map(/** Build the formatted text. */ (f, i) => `
            <button class="tkexp-fmt-btn" data-fmt="${f.id}"
              style="flex:1;padding:8px 4px;font-size:11px;border:none;cursor:pointer;border-bottom:2px solid ${i===0?'var(--color-accent)':'transparent'};background:none;color:${i===0?'var(--color-accent)':'var(--color-text-secondary)'};">
              ${f.label}
            </button>`).join('')}
        </div>

        <!-- Code preview -->
        <pre id="tkexp-pre" style="flex:1;overflow:auto;margin:0;padding:14px 16px;font-size:11px;font-family:monospace;white-space:pre;background:var(--color-surface);color:var(--color-text-primary);line-height:1.6;border-radius:0;">${_escapeHtml(_generateTokenCSS(tokens))}</pre>

        <!-- Actions -->
        <div style="padding:10px 16px;border-top:1px solid var(--color-border);display:flex;gap:8px;flex-shrink:0;">
          <button id="tkexp-copy"
            style="flex:1;padding:7px;border-radius:6px;border:1px solid var(--color-border);background:none;font-size:12px;cursor:pointer;color:var(--color-text-primary);">
            Copy
          </button>
          <button id="tkexp-download"
            style="flex:1;padding:7px;border-radius:6px;border:none;background:var(--color-accent,#1A56DB);color:#fff;font-size:12px;font-weight:500;cursor:pointer;">
            Download
          </button>
        </div>
      </div>`;

    document.body.appendChild(overlay);

    let _currentFmt = 'css';
    const fmtGenerators = {
      css:      /** Compute css. Returns the result of _generateTokenCSS. */ () => _generateTokenCSS(tokens),
      dtcg:     /** Compute dtcg. Returns the result of _generateTokenDTCG. */ () => _generateTokenDTCG(tokens),
      js:       /** Compute js. Returns the result of _generateTokenJS. */ () => _generateTokenJS(tokens),
      tailwind: /** Compute tailwind. Returns the result of _generateTokenTailwind. */ () => _generateTokenTailwind(tokens),
    };
    const fmtExtensions = { css: 'tokens.css', dtcg: 'tokens.json', js: 'tokens.js', tailwind: 'tailwind.config.js' };

    const pre = overlay.querySelector('#tkexp-pre');

    overlay.querySelectorAll('.tkexp-fmt-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run overlay.querySelectorAll and fmtGenerators._currentFmt. */ () => {
        overlay.querySelectorAll('.tkexp-fmt-btn').forEach(/** Update b.style.borderBottomColor, b.style.color from overlay.querySelectorAll. */ b => {
          b.style.borderBottomColor = 'transparent';
          b.style.color = 'var(--color-text-secondary)';
        });
        btn.style.borderBottomColor = 'var(--color-accent)';
        btn.style.color = 'var(--color-accent)';
        _currentFmt = btn.dataset.fmt;
        pre.textContent = fmtGenerators[_currentFmt]();
      });
    });

    overlay.querySelector('#tkexp-close').addEventListener('click', /** Handle click for overlay.querySelector; run overlay.remove. */ () => overlay.remove());
    overlay.addEventListener('click', /** Handle click for overlay; run overlay.remove. */ e => { if (e.target === overlay) overlay.remove(); });

    overlay.querySelector('#tkexp-copy').addEventListener('click', /** Handle click for overlay.querySelector; run UI.showToast. */ () => {
      navigator.clipboard?.writeText(pre.textContent).catch(/** Ignore this rejected optional operation. */ ()=>{});
      if (typeof UI !== 'undefined') UI.showToast('Copied to clipboard');
    });

    overlay.querySelector('#tkexp-download').addEventListener('click', /** Handle click for overlay.querySelector; run Blob and document.createElement. */ () => {
      const blob = new Blob([pre.textContent], { type: 'text/plain' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fmtExtensions[_currentFmt] || 'tokens.txt';
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }

  // ── Token format generators ───────────────────────────────────────────────

  /** Generate token css. Returns the result of lines.join. */
  function _generateTokenCSS(tokens) {
    const lines = ['/* Design tokens — exported from more */\n:root {'];
    TOKEN_CATEGORIES.forEach(/** Collect this entry in lines. */ cat => {
      const entries = Object.entries(tokens[cat.key] || {});
      if (!entries.length) return;
      lines.push(`\n  /* ── ${cat.label} ── */`);
      entries.forEach(/** Apply name.startsWith to this entry. */ ([name, val]) => {
        const cssName = name.startsWith('--') ? name : `--${name}`;
        lines.push(`  ${cssName}: ${val};`);
      });
    });
    lines.push('}');
    return lines.join('\n');
  }

  /** Generate token dtcg. Returns serialized JSON. */
  function _generateTokenDTCG(tokens) {
    // W3C Design Token Community Group format
    const root = {};
    TOKEN_CATEGORIES.forEach(/** Visit each entry while preparing generate token dtcg. */ cat => {
      const entries = Object.entries(tokens[cat.key] || {});
      entries.forEach(/** Apply name.startsWith to this entry. */ ([name, val]) => {
        const cleanName = name.startsWith('--') ? name.slice(2) : name;
        const parts = cleanName.split('/');
        let node = root;
        parts.forEach(/** Update node.part, node from parts. */ (part, i) => {
          if (i < parts.length - 1) {
            if (!node[part]) node[part] = {};
            node = node[part];
          } else {
            const dtcgType = {
              colors: 'color', spacing: 'dimension', typography: 'dimension',
              radius: 'dimension', shadow: 'shadow', opacity: 'number', duration: 'duration',
            }[cat.key] || 'other';
            const isAlias = val.startsWith('--');
            node[part] = {
              $type: dtcgType,
              $value: isAlias ? `{${(val.startsWith('--') ? val.slice(2) : val).replace(/\//g, '.')}}` : val,
            };
          }
        });
      });
    });
    return JSON.stringify(root, null, 2);
  }

  /** Generate token js. Returns the result of lines.join. */
  function _generateTokenJS(tokens) {
    const lines = ['// Design tokens — exported from more\n// Usage: import { tokens } from \'./tokens.js\';\n\nexport const tokens = {'];
    TOKEN_CATEGORIES.forEach(/** Collect this entry in lines. */ cat => {
      const entries = Object.entries(tokens[cat.key] || {});
      if (!entries.length) return;
      lines.push(`\n  // ${cat.label}`);
      entries.forEach(/** Apply replace and name.startsWith to this entry. */ ([name, val]) => {
        const jsKey = (name.startsWith('--') ? name.slice(2) : name)
          .replace(/-([a-z])/g, /** Complete replace; convert to upper case. */ (_, c) => c.toUpperCase())
          .replace(/[^a-zA-Z0-9_$]/g, '_');
        lines.push(`  '${name.startsWith('--') ? name : '--' + name}': ${JSON.stringify(val)},`);
      });
    });
    lines.push('};\n');
    lines.push('// CSS variable helper');
    lines.push('export const v = (name) => `var(${name})`;');
    return lines.join('\n');
  }

  /** Generate token tailwind. */
  function _generateTokenTailwind(tokens) {
    const colors = {};
    Object.entries(tokens.colors || {}).forEach(/** Apply replace and name.startsWith to this entry. */ ([name, val]) => {
      const key = (name.startsWith('--') ? name.slice(2) : name).replace(/-/g, '.');
      const parts = key.split('.');
      let node = colors;
      parts.forEach(/** Update node.p, node from parts. */ (p, i) => {
        if (i < parts.length - 1) { if (!node[p]) node[p] = {}; node = node[p]; }
        else node[p] = `var(${name.startsWith('--') ? name : '--' + name})`;
      });
    });

    const spacing = {};
    Object.entries(tokens.spacing || {}).forEach(/** Update spacing.key from Object.entries. */ ([name, val]) => {
      const key = (name.startsWith('--') ? name.slice(2) : name).replace(/^space-?/, '');
      spacing[key] = `var(${name.startsWith('--') ? name : '--' + name})`;
    });

    const borderRadius = {};
    Object.entries(tokens.radius || {}).forEach(/** Update borderRadius.key from Object.entries. */ ([name, val]) => {
      const key = (name.startsWith('--') ? name.slice(2) : name).replace(/^radius-?/, '');
      borderRadius[key] = `var(${name.startsWith('--') ? name : '--' + name})`;
    });

    const boxShadow = {};
    Object.entries(tokens.shadow || {}).forEach(/** Update boxShadow.key from Object.entries. */ ([name, val]) => {
      const key = (name.startsWith('--') ? name.slice(2) : name).replace(/^shadow-?/, '');
      boxShadow[key] = `var(${name.startsWith('--') ? name : '--' + name})`;
    });

    const transitionDuration = {};
    Object.entries(tokens.duration || {}).forEach(/** Update transitionDuration.key from Object.entries. */ ([name, val]) => {
      const key = (name.startsWith('--') ? name.slice(2) : name).replace(/^duration-?/, '');
      transitionDuration[key] = `var(${name.startsWith('--') ? name : '--' + name})`;
    });

    const config = {
      theme: {
        extend: {
          colors,
          spacing,
          borderRadius,
          boxShadow,
          transitionDuration,
        }
      }
    };

    return `// tailwind.config.js — tokens exported from more\n// Requires CSS vars to be loaded globally (tokens.css)\n\n/** @type {import('tailwindcss').Config} */\nmodule.exports = ${JSON.stringify(config, null, 2).replace(/"([^"]+)":/g, '$1:')};`;
  }

  // ── Init ─────────────────────────────────────
  /** Initialize the supplied value. */
  function init() {
    _spineEnsureInit();
    if (typeof PanelLayers !== 'undefined') {
      PanelLayers.init({ updateEl: _updateEl });
    }
    // Initialize Text Engine (variable fonts, no-OpenType, no-wrap)
    if (window.TextEngine) TextEngine.init();

    // Right panel tabs
    document.querySelectorAll('.panel-tab').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      if (!btn.dataset.panel) return;
      btn.addEventListener('click', /** Handle click for btn; run setPanelTab. */ () => setPanelTab(btn.dataset.panel));
    });

    // Sidebar tabs
    document.querySelectorAll('.sidebar-tab').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run setSidebarTab. */ () => setSidebarTab(btn.dataset.sidebarTab));
    });

    // View mode
    document.querySelectorAll('[data-view]').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run setViewMode. */ () => setViewMode(btn.dataset.view));
    });

    // Draw tools
    document.querySelectorAll('[data-tool]').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run btn.getAttribute and SiteTruth.blockFreeformTools. */ () => {
        if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') {
          if (typeof SiteTruth !== 'undefined' && SiteTruth.blockFreeformTools) {
            SiteTruth.blockFreeformTools();
          }
          return;
        }
        setTool(btn.dataset.tool);
      });
    });

    // ── Split-view divider drag-to-resize ──────────
    (/** Initialize the local init subtask immediately. */ function () {
      const divider = document.getElementById('split-divider');
      if (!divider) return;
      let dragging = false, startX = 0, startCanvasFlex = 0, startPanelFlex = 0;

      divider.addEventListener('mousedown', /** Handle mousedown for divider; run document.body.classList.contains and document.getElementById. */ e => {
        if (!document.body.classList.contains('view-mode-split')) return;
        dragging = true;
        startX = e.clientX;
        const cw = document.getElementById('canvas-wrapper');
        const pr = document.getElementById('panel-right');
        startCanvasFlex = parseFloat(getComputedStyle(cw).flexGrow) || 55;
        startPanelFlex  = parseFloat(getComputedStyle(pr).flexGrow) || 45;
        divider.classList.add('dragging');
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'col-resize';
      });

      document.addEventListener('mousemove', /** Handle mousemove for document; run document.getElementById. */ e => {
        if (!dragging) return;
        const dx     = e.clientX - startX;
        const total  = startCanvasFlex + startPanelFlex;
        const appW   = document.getElementById('app-body')?.offsetWidth || window.innerWidth;
        const deltaPct = (dx / appW) * total;
        const newCanvas = Math.max(20, Math.min(80, startCanvasFlex + deltaPct));
        const newPanel  = total - newCanvas;
        const cw = document.getElementById('canvas-wrapper');
        const pr = document.getElementById('panel-right');
        if (cw) cw.style.flex = newCanvas;
        if (pr) pr.style.flex = newPanel;
      });

      document.addEventListener('mouseup', /** Handle mouseup for document; run divider.classList.remove. */ () => {
        if (!dragging) return;
        dragging = false;
        divider.classList.remove('dragging');
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
      });
    })();


    // ── Pen group split-button dropdown ───────────
    (/** Initialize the local init subtask immediately. */ function () {
      const chevron  = document.getElementById('tb-pen-chevron');
      const dropdown = document.getElementById('tb-pen-dropdown');
      const mainBtn  = document.getElementById('tool-pen');
      const icon     = document.getElementById('pen-group-icon');
      if (!chevron || !dropdown) return;

      // Toggle dropdown on chevron click
      chevron.addEventListener('click', /** Handle click for chevron; run e.stopPropagation and dropdown.classList.contains. */ e => {
        e.stopPropagation();
        const open = !dropdown.classList.contains('hidden');
        dropdown.classList.toggle('hidden', open);
        chevron.setAttribute('aria-expanded', String(!open));
      });

      // Option click — select tool, update icon, close dropdown
      dropdown.querySelectorAll('.tb-pen-option').forEach(/** Apply opt.addEventListener to this entry. */ opt => {
        opt.addEventListener('click', /** Handle click for opt; run dropdown.querySelectorAll and opt.classList.add. */ () => {
          const tool = opt.dataset.tool;
          dropdown.querySelectorAll('.tb-pen-option').forEach(/** Apply o.classList.remove to this entry. */ o => o.classList.remove('active'));
          opt.classList.add('active');

          // Swap the main button icon
          if (icon) {
            if (tool === 'pencil') {
              icon.setAttribute('data-lucide', 'pencil');
              mainBtn.title = 'Pencil (Shift+P)';
              mainBtn.dataset.tool = 'pencil';
            } else {
              icon.setAttribute('data-lucide', 'pen-tool');
              mainBtn.title = 'Pen (P)';
              mainBtn.dataset.tool = 'pen';
            }
            if (window.Icons) Icons.refresh();
          }
          dropdown.classList.add('hidden');
          chevron.setAttribute('aria-expanded', 'false');
          setTool(tool);
        });
      });

      // Close dropdown when clicking outside
      document.addEventListener('click', /** Handle click for document; run document.getElementById and dropdown.classList.add. */ e => {
        if (!document.getElementById('tb-pen-group')?.contains(e.target)) {
          dropdown.classList.add('hidden');
          chevron.setAttribute('aria-expanded', 'false');
        }
      });

      // When pen/pencil tool is activated externally (keyboard), sync dropdown active state
      State.on('tool', /** Handle tool for State; run dropdown.querySelectorAll and icon.setAttribute. */ tool => {
        if (tool === 'pen' || tool === 'pencil') {
          dropdown.querySelectorAll('.tb-pen-option').forEach(/** Apply o.classList.toggle to this entry. */ o => {
            o.classList.toggle('active', o.dataset.tool === tool);
          });
          // Sync icon
          if (icon) {
            icon.setAttribute('data-lucide', tool === 'pencil' ? 'pencil' : 'pen-tool');
            mainBtn.title  = tool === 'pencil' ? 'Pencil (Shift+P)' : 'Pen (P)';
            mainBtn.dataset.tool = tool;
            if (window.Icons) Icons.refresh();
          }
        }
      });
    })();


    document.querySelectorAll('.code-lang-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run setCodeLang. */ () => setCodeLang(btn.dataset.lang));
    });

    // Code scope toggle (Element / Page)
    document.querySelectorAll('.code-scope-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run _setCodeScope. */ () => {
        if (_codeEditing) { _codeEditing = false; } // exit edit mode on scope switch
        _setCodeScope(btn.dataset.scope);
      });
    });

    // Code actions
    const copyBtn   = document.getElementById('btn-copy-code');
    const dlBtn     = document.getElementById('btn-download-code');
    const fmtBtn    = document.getElementById('btn-format');
    const aiBtn     = document.getElementById('btn-ai-enhance');
    if (copyBtn) copyBtn.addEventListener('click', copyCode);
    if (dlBtn)   dlBtn  .addEventListener('click', downloadCode);
    if (fmtBtn)  fmtBtn .addEventListener('click', formatCode);
    if (aiBtn)   aiBtn  .addEventListener('click', /** Handle click for aiBtn; run _getRawCode and State.getElement. */ () => {
      const raw       = _getRawCode();
      const id        = State.get('selectedElementId');
      const el        = id ? State.getElement(id) : null;
      const elContext = _buildElementContext(el);
      _streamAIEnhancement(currentLang, raw, elContext);
    });

    // ── Two-way code editor ────────────────────
    _initCodeEditor();



    // Add layer button
    const addLayerBtn = document.getElementById('btn-add-layer');
    if (addLayerBtn) {
      addLayerBtn.addEventListener('click', /** Handle click for addLayerBtn; run State.addElement and Canvas.selectElement. */ () => {
        const el = State.addElement({
          type: 'rect', label: 'Rectangle',
          width: 200, height: 120, fill: '#E5E7EB', borderRadius: 4,
        });
        Canvas.selectElement(el.id);
        UI.showToast('Rectangle added');
      });
    }

    // Bind all property controls
    bindPropertyInputs();
    bindToggleButtons();
    bindColorSwatches();
    _bindPenSection();
    bindGradientControls();
    bindBorderInputs();
    bindShadowInputs();
    bindTextControls();
    bindConstraintInputs();
    bindComponentPanel();
    bindComponentCards();
    bindComponentSearch();
    const imageFitSelect = document.getElementById('image-fit-select');
    const imageOffsetX   = document.getElementById('image-offset-x');
    const imageOffsetY   = document.getElementById('image-offset-y');
    if (imageFitSelect) {
      imageFitSelect.addEventListener('change', /** Handle change for imageFitSelect; run _updateEl. */ () => {
        const id = State.get('selectedElementId'); if (!id) return;
        _updateEl(id, { imageFit: imageFitSelect.value });
      });
    }
    /** Bind image offset. */
    function bindImageOffset(input,key) {
      if(!input)return;let gesture=null;
      input.addEventListener('input',/** Handle input for input; run State.getElement and Number. Records undo history and marks the document as changed. */ ()=>{
        const id=State.get('selectedElementId'),el=State.getElement(id);if(!el||el.locked)return;
        const value=Math.max(0,Math.min(100,Number(input.value)||0));if(value===el[key])return;
        if(!gesture){State.pushHistory();gesture={id};}
        if(gesture.id!==id)return;
        _updateEl(id,{[key]:value},true);State.scheduleDirty();Canvas.renderAll();
      });
      const finish=/** Compute finish. Marks the document as changed. */ ()=>{
        const id=State.get('selectedElementId'),el=State.getElement(id),value=Math.max(0,Math.min(100,Number(input.value)||0));
        if(gesture){gesture=null;State.notifyElements();State.markDirty();}
        else if(el&&['image','video'].includes(el.type)&&!el.locked&&value!==el[key])_updateEl(id,{[key]:value});
      };
      input.addEventListener('change',finish);input.addEventListener('pointerup',finish);input.addEventListener('pointercancel',finish);
    }
    bindImageOffset(imageOffsetX,'imageOffsetX');bindImageOffset(imageOffsetY,'imageOffsetY');
    document.querySelectorAll('.image-position-preset').forEach(/** Apply button.addEventListener to this entry. */ button=>button.addEventListener('click',/** Handle click for button; run State.getElement and _updateEl. */ ()=>{
      const id=State.get('selectedElementId'),el=State.getElement(id);if(!el||el.locked)return;
      _updateEl(id,{imageOffsetX:Number(button.dataset.x),imageOffsetY:Number(button.dataset.y)});populateProperties(State.getElement(id));Canvas.renderAll();
    }));
    document.getElementById('image-reset-crop')?.addEventListener('click',/** Handle click for document.getElementById; run State.getElement and _updateEl. */ ()=>{
      const id=State.get('selectedElementId'),el=State.getElement(id);if(!el||el.locked)return;
      _updateEl(id,{imageFit:'cover',imageOffsetX:50,imageOffsetY:50});populateProperties(State.getElement(id));Canvas.renderAll();
    });

    // ── Clip mask buttons ─────────────────────────
    document.querySelectorAll('.clip-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run document.querySelectorAll and btn.classList.add. */ () => {
        const id = State.get('selectedElementId'); if (!id) return;
        document.querySelectorAll('.clip-btn').forEach(/** Apply b.classList.remove to this entry. */ b => b.classList.remove('active'));
        btn.classList.add('active');
        _updateEl(id, { clipMask: btn.dataset.mask || null });
      });
    });

    // ── Blend mode ────────────────────────────────
    const blendSelect = document.getElementById('blend-mode-select');
    if (blendSelect) {
      blendSelect.addEventListener('change', /** Handle change for blendSelect; run _updateEl. */ () => {
        const id = State.get('selectedElementId'); if (!id) return;
        _updateEl(id, { blendMode: blendSelect.value });
      });
    }

    // ── Clip content (frame) ──────────────────────
    const clipTrack = document.getElementById('clip-content-track');
    const clipThumb = document.getElementById('clip-content-thumb');
    const clipLabel = document.getElementById('clip-content-label');
    if (clipTrack) {
      clipTrack.addEventListener('click', /** Handle click for clipTrack; run State.getElement and _updateEl. */ () => {
        const id = State.get('selectedElementId'); if (!id) return;
        const el = State.getElement(id); if (!el) return;
        const next = !(el.clipContent !== false);
        _updateEl(id, { clipContent: next });
        clipTrack.style.background = next ? '#1A56DB' : '#D1D5DB';
        clipThumb.style.left       = next ? '14px' : '2px';
        if (clipLabel) clipLabel.textContent = next ? 'On' : 'Off';
        clipTrack.setAttribute('aria-checked', String(next));
      });
    }

    // ── Image replace button ──────────────────────
    const pickImgBtn = document.getElementById('btn-pick-image');
    if (pickImgBtn) {
      pickImgBtn.addEventListener('click', /** Handle click for pickImgBtn; run Canvas._promptImageFile. */ () => {
        const id = State.get('selectedElementId');
        if (id && typeof Canvas !== 'undefined' && Canvas._promptImageFile) {
          Canvas._promptImageFile(id);
        }
      });
    }

    const pickLottieBtn = document.getElementById('btn-pick-lottie');
    if (pickLottieBtn) {
      pickLottieBtn.addEventListener('click', /** Handle click for pickLottieBtn; run Canvas._promptLottieFile. */ () => {
        const id = State.get('selectedElementId');
        if (id && typeof Canvas !== 'undefined' && Canvas._promptLottieFile) {
          Canvas._promptLottieFile(id);
        }
      });
    }

    const lottieUrlInput = document.getElementById('lottie-url-input');
    if (lottieUrlInput) {
      lottieUrlInput.addEventListener('change', /** Handle change for lottieUrlInput; run _updateEl. */ () => {
        const id = State.get('selectedElementId');
        if (!id) return;
        const url = lottieUrlInput.value.trim();
        if (url) _updateEl(id, { lottieSrc: url });
      });
    }
    ['video-autoplay-chk', 'video-loop-chk', 'video-muted-chk'].forEach(/** Apply document.getElementById and chk.addEventListener to this entry. */ function (chkId) {
      const chk = document.getElementById(chkId);
      if (!chk) return;
      chk.addEventListener('change', /** Handle change for chk; run _updateEl. */ () => {
        const id = State.get('selectedElementId');
        if (!id) return;
        const patch = chkId === 'video-autoplay-chk'
          ? { videoPaused: !chk.checked }
          : chkId === 'video-loop-chk'
            ? { videoLoop: chk.checked }
            : { videoMuted: chk.checked };
        _updateEl(id, patch);
      });
    });
    ['lottie-loop-chk', 'lottie-autoplay-chk'].forEach(/** Apply document.getElementById and chk.addEventListener to this entry. */ function (chkId) {
      const chk = document.getElementById(chkId);
      if (!chk) return;
      chk.addEventListener('change', /** Handle change for chk; run _updateEl. */ () => {
        const id = State.get('selectedElementId');
        if (!id) return;
        const patch = chkId === 'lottie-loop-chk' ? { lottieLoop: chk.checked } : { lottieAutoplay: chk.checked };
        _updateEl(id, patch);
      });
    });
    const lottieSpeedInput = document.getElementById('lottie-speed-input');
    if (lottieSpeedInput) {
      lottieSpeedInput.addEventListener('change', /** Handle change for lottieSpeedInput; run _updateEl and parseFloat. */ () => {
        const id = State.get('selectedElementId');
        if (!id) return;
        _updateEl(id, { lottieSpeed: parseFloat(lottieSpeedInput.value) || 1 });
      });
    }

    // ── Element label inline rename ───────────────
    const propElName = document.getElementById('prop-el-name');
    if (propElName) {
      propElName.addEventListener('dblclick', /** Handle dblclick for propElName; run document.createRange and range.selectNodeContents. */ function () {
        if (!State.get('selectedElementId')) return;
        this.contentEditable = 'true';
        this.style.cursor    = 'text';
        this.style.background = 'var(--color-surface)';
        this.style.border    = '1px solid var(--color-accent)';
        // Select all text
        const range = document.createRange();
        range.selectNodeContents(this);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      });
      propElName.addEventListener('blur', /** Handle blur for propElName; run _updateEl and State.getElement. */ function () {
        this.contentEditable = 'false';
        this.style.cursor    = 'default';
        this.style.background = '';
        this.style.border    = '';
        const id  = State.get('selectedElementId');
        const val = this.textContent.trim();
        if (id && val) _updateEl(id, { label: val });
        else if (!val) {
          const el = State.getElement(id);
          this.textContent = el ? el.label : 'Element';
        }
      });
      propElName.addEventListener('keydown', /** Handle keydown for propElName; run e.preventDefault and this.blur. */ function (e) {
        if (e.key === 'Enter') { e.preventDefault(); this.blur(); }
        if (e.key === 'Escape') {
          const el = State.getElement(State.get('selectedElementId'));
          this.textContent = el ? el.label : 'Element';
          this.blur();
        }
      });
    }

    // ── Make component button ─────────────────────
    const makeCompBtn = document.getElementById('btn-make-component');
    if (makeCompBtn) {
      makeCompBtn.addEventListener('click', /** Handle click for makeCompBtn; run State.getElement and State.createInstance. */ () => {
        const id = State.get('selectedElementId');
        if (!id) return;
        const el = State.getElement(id);
        if (!el) return;
        if (el._isMain) {
          // Already main — create an instance instead
          const inst = State.createInstance(id);
          if (inst) {
            if (window.Canvas) Canvas.renderAll();
            State.selectElement(inst.id);
            UI.showToast('Instance created');
          }
        } else if (el.mainId) {
          UI.showToast('Select the main component to create instances');
        } else {
          State.makeComponent(id);
          if (window.Canvas) Canvas.renderAll();
          UI.showToast('Main component created — right-click to add instances');
        }
      });
    }

    // ── Alignment toolbar ─────────────────────────
    _injectAlignToolbar();
    _bindAlignToolbar();

    // ── Group / Ungroup toolbar buttons ───────────
    const btnGroup   = document.getElementById('btn-group');
    const btnUngroup = document.getElementById('btn-ungroup');
    if (btnGroup)   btnGroup.addEventListener('click',   /** Handle click for btnGroup; run SiteTruth.hasLiveHtml and SiteTruth.blockFreeformTools. */ () => {
      if (btnGroup.disabled || (typeof SiteTruth !== 'undefined' && SiteTruth.hasLiveHtml && SiteTruth.hasLiveHtml())) {
        if (typeof SiteTruth !== 'undefined' && SiteTruth.blockFreeformTools) {
          SiteTruth.blockFreeformTools('Group needs a freeform page — Duplicate as freeform first');
        }
        return;
      }
      if (typeof Canvas !== 'undefined') Canvas.doGroup();
    });
    if (btnUngroup) btnUngroup.addEventListener('click', /** Handle click for btnUngroup; run SiteTruth.hasLiveHtml and SiteTruth.blockFreeformTools. */ () => {
      if (btnUngroup.disabled || (typeof SiteTruth !== 'undefined' && SiteTruth.hasLiveHtml && SiteTruth.hasLiveHtml())) {
        if (typeof SiteTruth !== 'undefined' && SiteTruth.blockFreeformTools) {
          SiteTruth.blockFreeformTools('Ungroup needs a freeform page — Duplicate as freeform first');
        }
        return;
      }
      if (typeof Canvas !== 'undefined') Canvas.doUngroup();
    });

    // ── Auto Layout ───────────────────────────────
    // Note: bound AFTER _initSectionToggles (below) so it attaches to the
    // final DOM — _initSectionToggles clone-replaces label rows, which would
    // destroy any listeners attached before it runs.

    // ── Tokens tab ────────────────────────────────
    _renderTokensTab();
    // Re-render tokens panel when its tab is activated
    document.querySelectorAll('.panel-tab[data-panel="tokens"]').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run setTimeout. */ () => setTimeout(_renderTokensTab, 0));
    });

    // Layer search — filter is re-applied inside rebuildLayers on every rebuild.
    // This handler re-runs the filter immediately when the user types.
    const layerSearch = document.getElementById('layers-search-input');
    if (layerSearch) {
      layerSearch.addEventListener('input', /** Handle input for layerSearch; run this.value.toLowerCase and document.querySelectorAll. */ function () {
        const q = this.value.toLowerCase();
        document.querySelectorAll('#layers-list .layer-item').forEach(/** Update li.style.display from document.querySelectorAll. */ li => {
          const lbl = li.querySelector('.layer-label');
          li.style.display = (!q || (lbl && lbl.textContent.toLowerCase().includes(q))) ? '' : 'none';
        });
      });
    }

    // ── State reactivity ──────────────────────
    // When selection changes: populate properties + rebuild layers + refresh code
    State.on('selectedElementId', /** Handle selectedElementId for State; run _exitCodeEditMode and populateProperties. */ id => {
      // Exit code editor if open — selection changed
      if (_codeEditing && _exitCodeEditMode) _exitCodeEditMode(false);
      // populateProperties is the right panel — needed immediately
      populateProperties(_resolvedEl(id));
      // rebuildLayers has a fast path for selection-only changes (just toggles CSS class)
      rebuildLayers();
      // Defer heavier work to next frame so the selection highlight appears instantly
      requestAnimationFrame(/** Defer refreshCode and _refreshQuickcode until this scheduled callback. */ () => {
        if (State.get('panelTab') === 'code') refreshCode();
        _refreshQuickcode();
        _updateCodePill();
      });
    });

    State.on('activeBreakpointId', /** Handle activeBreakpointId for State; run _selectedResolved and populateProperties. */ () => {
      const resolved = _selectedResolved();
      if (resolved) populateProperties(resolved);
      if (typeof Canvas !== 'undefined') Canvas.renderAll?.();
    });

    // Prop edits fire elementChanged then elements — skip full panel rebuild on that path.
    let _skipPropPopulate = false;
    State.on('elementChanged', /** Handle elementChanged for State; update _skipPropPopulate. */ function () { _skipPropPopulate = true; });

    // When any element data changes: rebuild layers + refresh code
    // Gate: skip heavy DOM rebuild while user is actively dragging on canvas
    // (Canvas.renderAll handles the visual update via its own 'elements' listener)
    State.on('elements', /** Handle elements for State; run Canvas.isEditing and focused.closest. */ () => {
      // Don't touch inputs while user is inline-editing text on canvas
      if (typeof Canvas !== 'undefined' && Canvas.isEditing()) return;

      // Don't overwrite code editor while user is typing in it
      if (_codeEditing) return;

      _updateBreakpointEditBanner(State.getElement(State.get('selectedElementId')));

      const skipProps = _skipPropPopulate;
      _skipPropPopulate = false;

      // Don't repopulate if an input currently has focus — would clobber typed value
      const focused = document.activeElement;
      const inputFocused = focused &&
        (focused.tagName === 'INPUT' || focused.tagName === 'TEXTAREA' || focused.tagName === 'SELECT') &&
        focused.closest('#panel-right');

      // Prop commits already updated the focused control — full populateProperties freezes the UI.
      if (!skipProps && !inputFocused) {
        const resolved = _selectedResolved();
        if (resolved) populateProperties(resolved);
      }

      // Throttle layer rebuilds — at most once per animation frame
      if (!_layerRebuildPending) {
        _layerRebuildPending = true;
        requestAnimationFrame(/** Defer rebuildLayers and refreshCode until this scheduled callback. */ () => {
          _layerRebuildPending = false;
          if (!skipProps) rebuildLayers();
          if (State.get('panelTab') === 'code' && !_codeEditing) refreshCode();
          if (!_codeEditing && !skipProps) _refreshQuickcode();
        });
      }
    });

    State.on('layerOrder', /** Handle layerOrder for State; run rebuildLayers. */ () => rebuildLayers());

    // Section collapse toggles — call after all HTML is stable
    _initSectionToggles();
    // Bind auto-layout toggle AFTER section toggles are set up
    _bindAutoLayout();

    // Quickcode bar + floating pill
    _initQuickcode();
    _initCodePill();
    // Reposition pill when canvas scrolls or resizes
    const vp = document.getElementById('canvas-viewport');
    if (vp) vp.addEventListener('scroll', _updateCodePill, { passive: true });
    window.addEventListener('resize', _updateCodePill, { passive: true });

    // ── Sidebar & Panel toggle buttons ────────────
    _initPanelMoreMenu();
    _initPanelToggles();

    // Restore the active sidebar tab from saved state (e.g. after autosave restore).
    // State defaults to 'layers' so this is always safe to call.
    setSidebarTab(State.get('sidebarTab') || 'layers');

    // Initial render — populates the list synchronously
    rebuildLayers();
    populateProperties(_selectedResolved());

    // Deferred second rebuild: Lucide icons are initialised later in app.js
    // (step 9 — Icons.refresh). The first rebuildLayers() creates the <li> nodes
    // but <i data-lucide="..."> tags have no SVG yet. This rAF fires after app.js
    // has called Icons.refresh(), so the second pass renders all icon SVGs correctly.
    requestAnimationFrame(/** Defer rebuildLayers and Icons.refresh until this scheduled callback. */ () => {
      rebuildLayers();
      if (window.Icons) Icons.refresh();
    });
  }

  /** Initialize panel more menu. */
  function _initPanelMoreMenu() {
    const moreBtn = document.getElementById('ptab-more');
    const menu    = document.getElementById('panel-more-menu');
    if (!moreBtn || !menu) return;

    moreBtn.addEventListener('click', /** Handle click for moreBtn; run e.stopPropagation and menu.classList.toggle. */ e => {
      e.stopPropagation();
      menu.classList.toggle('open');
      moreBtn.setAttribute('aria-expanded', String(menu.classList.contains('open')));
      if (window.Icons) Icons.refresh();
    });

    menu.querySelectorAll('.panel-more-item').forEach(/** Apply item.addEventListener to this entry. */ item => {
      item.addEventListener('click', /** Handle click for item; run e.stopPropagation and setPanelTab. */ e => {
        e.stopPropagation();
        setPanelTab(item.dataset.panel);
        menu.classList.remove('open');
        moreBtn.setAttribute('aria-expanded', 'false');
      });
    });

    document.addEventListener('click', /** Handle click for document; run menu.classList.remove and moreBtn.setAttribute. */ () => {
      menu.classList.remove('open');
      moreBtn.setAttribute('aria-expanded', 'false');
    });
  }

  // ── Panel / Sidebar collapse toggles ─────────────────────────────────
  /** Initialize panel toggles. */
  function _initPanelToggles() {
    const sidebar       = document.getElementById('sidebar-left');
    const panelRight    = document.getElementById('panel-right');
    const btnSidebar    = document.getElementById('btn-toggle-sidebar');
    const btnPanelRight = document.getElementById('btn-toggle-panel-right');
    const iconSidebar   = document.getElementById('icon-toggle-sidebar');
    const iconPanel     = document.getElementById('icon-toggle-panel-right');

    /** Synchronize toggles. */
    function _syncToggles() {
      const sCollapsed = document.body.classList.contains('sidebar-collapsed');
      const pCollapsed = document.body.classList.contains('panel-right-collapsed');

      if (sidebar)    sidebar.classList.toggle('collapsed', sCollapsed);
      if (panelRight) panelRight.classList.toggle('collapsed', pCollapsed);

      if (btnSidebar)    btnSidebar.setAttribute('aria-expanded', String(!sCollapsed));
      if (btnPanelRight) btnPanelRight.setAttribute('aria-expanded', String(!pCollapsed));

      if (iconSidebar)  iconSidebar.setAttribute('data-lucide', sCollapsed ? 'panel-left-open' : 'panel-left-close');
      if (iconPanel)    iconPanel.setAttribute('data-lucide',   pCollapsed ? 'panel-right-open' : 'panel-right-close');

      if (window.Icons) Icons.refresh();
    }

    if (btnSidebar) {
      btnSidebar.addEventListener('click', /** Handle click for btnSidebar; run document.body.classList.toggle and _syncToggles. */ () => {
        document.body.classList.toggle('sidebar-collapsed');
        _syncToggles();
      });
    }

    if (btnPanelRight) {
      btnPanelRight.addEventListener('click', /** Handle click for btnPanelRight; run document.body.classList.toggle and _syncToggles. */ () => {
        document.body.classList.toggle('panel-right-collapsed');
        _syncToggles();
      });
    }

    // Keyboard shortcuts: Ctrl+\ for sidebar, Ctrl+Shift+\ for right panel
    document.addEventListener('keydown', /** Handle keydown for document; run e.preventDefault and document.body.classList.toggle. */ e => {
      if (!e.ctrlKey && !e.metaKey) return;
      if (e.key === '\\' && !e.shiftKey) {
        e.preventDefault();
        document.body.classList.toggle('sidebar-collapsed');
        _syncToggles();
      }
      if (e.key === '\\' && e.shiftKey) {
        e.preventDefault();
        document.body.classList.toggle('panel-right-collapsed');
        _syncToggles();
      }
    });
  }

  // ── Auto Layout ───────────────────────────────
  // Populates the auto layout panel UI from the element's autoLayout property.
  /** Compute populate auto layout. */
  function _populateAutoLayout(el) {
    // Delegate to AutoLayout module which fully re-renders the section
    if (window.AutoLayout && typeof AutoLayout.renderPanel === 'function') {
      AutoLayout.renderPanel(el);
      return;
    }
    // Legacy fallback below (only runs if autolayout.js not loaded)
    if (!el) return;
    const al = el.autoLayout || null;

    const track  = document.getElementById('al-toggle-track');
    const thumb  = document.getElementById('al-toggle-thumb');
    const label  = document.getElementById('al-toggle-label');
    const ctrls  = document.getElementById('al-controls');
    const isOn   = !!(al && al.enabled);

    if (track)  track.setAttribute('aria-checked', String(isOn));
    if (thumb)  thumb.style.left  = isOn ? '14px' : '2px';
    if (track)  track.style.background = isOn ? '#1A56DB' : '#D1D5DB';
    if (label)  label.textContent = isOn ? 'On' : 'Off';
    if (ctrls)  ctrls.style.display = isOn ? '' : 'none';

    if (!al) return;
    const dir  = document.getElementById('al-direction-group');
    const gap  = document.getElementById('al-gap');
    const aln  = document.getElementById('al-align');
    const jus  = document.getElementById('al-justify');
    const pt   = document.getElementById('al-pad-top');
    const pr   = document.getElementById('al-pad-right');
    const pb   = document.getElementById('al-pad-bottom');
    const pl   = document.getElementById('al-pad-left');

    if (dir) {
      dir.querySelectorAll('.al-dir-btn').forEach(/** Update b.style.background, b.style.borderColor, b.style.color from dir.querySelectorAll. */ b => {
        const on = b.dataset.alDir === (al.direction || 'row');
        b.classList.toggle('active', on);
        b.style.background = on ? '#EEF2FF' : '';
        b.style.borderColor = on ? '#6366F1' : '';
        b.style.color = on ? '#4F46E5' : '';
      });
    }
    if (gap) gap.value  = al.gap    ?? 8;
    if (aln) aln.value  = al.align  || 'flex-start';
    if (jus) jus.value  = al.justify || 'flex-start';
    const pad = al.padding || { top: 0, right: 0, bottom: 0, left: 0 };
    if (pt) pt.value = pad.top    ?? 0;
    if (pr) pr.value = pad.right  ?? 0;
    if (pb) pb.value = pad.bottom ?? 0;
    if (pl) pl.value = pad.left   ?? 0;
  }

  /** Bind auto layout. */
  function _bindAutoLayout() {
    // All binding is handled by AutoLayout.renderPanel() which injects
    // fresh DOM + event listeners each time a component is selected.
    // This function is kept as a no-op for backward compatibility.
    if (window.AutoLayout) return;
    const track = document.getElementById('al-toggle-track');
    const ctrls = document.getElementById('al-controls');

    /** Read al. Returns the value selected by the condition. */
    function _getAL() {
      const id = State.get('selectedElementId');
      if (!id) return null;
      const el = State.getElement(id);
      return el ? (el.autoLayout || null) : null;
    }
    /** Compute patch al. */
    function _patchAL(patch) {
      const id = State.get('selectedElementId');
      if (!id) return;
      const el = State.getElement(id);
      if (!el) return;
      const base = el.autoLayout || { enabled: false, direction: 'row', gap: 8, align: 'flex-start', justify: 'flex-start', padding: { top:0,right:0,bottom:0,left:0 } };
      _updateEl(id, { autoLayout: { ...base, ...patch } });
    }

    // Toggle on/off
    if (track) {
      track.addEventListener('click', /** Handle click for track; run State.getElement and _updateEl. */ () => {
        const id  = State.get('selectedElementId');
        if (!id) return;
        const el  = State.getElement(id);
        if (!el) return;
        const cur = el.autoLayout;
        const isOn = !!(cur && cur.enabled);
        if (!isOn) {
          // Enable with defaults
          _updateEl(id, { autoLayout: {
            enabled: true, direction: 'row', gap: 8,
            align: 'flex-start', justify: 'flex-start',
            padding: { top:0, right:0, bottom:0, left:0 },
          }});
        } else {
          _updateEl(id, { autoLayout: null });
        }
        const updatedEl = State.getElement(id);
        _populateAutoLayout(updatedEl);
        const updatedIsOn = !!(updatedEl.autoLayout && updatedEl.autoLayout.enabled);
        if (ctrls) ctrls.style.display = updatedIsOn ? '' : 'none';
        // Re-render canvas so children reflow immediately
        if (typeof Canvas !== 'undefined') Canvas.renderAll();
        // Refresh code panel so output reflects the new layout
        if (typeof Panel !== 'undefined' && Panel.refreshCode) Panel.refreshCode();
      });
    }

    // Direction buttons
    const dirGroup = document.getElementById('al-direction-group');
    if (dirGroup) {
      dirGroup.addEventListener('click', /** Handle click for dirGroup; run e.target.closest and _patchAL. */ e => {
        const btn = e.target.closest('.al-dir-btn');
        if (!btn) return;
        _patchAL({ direction: btn.dataset.alDir });
        dirGroup.querySelectorAll('.al-dir-btn').forEach(/** Update b.style.background, b.style.borderColor, b.style.color from dirGroup.querySelectorAll. */ b => {
          const on = b === btn;
          b.classList.toggle('active', on);
          b.style.background  = on ? '#EEF2FF' : '';
          b.style.borderColor = on ? '#6366F1' : '';
          b.style.color       = on ? '#4F46E5' : '';
        });
        // Re-render canvas and code immediately
        if (typeof Canvas !== 'undefined') Canvas.renderAll();
        if (typeof Panel !== 'undefined' && Panel.refreshCode) Panel.refreshCode();
      });
    }

    // Helper: re-render + refresh code after any AL change
    /** Compute al changed. */
    function _alChanged() {
      if (typeof Canvas !== 'undefined') Canvas.renderAll();
      if (typeof Panel !== 'undefined' && Panel.refreshCode) Panel.refreshCode();
    }

    // Gap, align, justify
    const gap = document.getElementById('al-gap');
    const aln = document.getElementById('al-align');
    const jus = document.getElementById('al-justify');
    if (gap) gap.addEventListener('input',  /** Handle input for gap; run _patchAL and parseFloat. */ () => { _patchAL({ gap: parseFloat(gap.value) || 0 }); _alChanged(); });
    if (aln) aln.addEventListener('change', /** Handle change for aln; run _patchAL and _alChanged. */ () => { _patchAL({ align: aln.value });   _alChanged(); });
    if (jus) jus.addEventListener('change', /** Handle change for jus; run _patchAL and _alChanged. */ () => { _patchAL({ justify: jus.value }); _alChanged(); });

    // Padding
    /** Compute pad change. */
    function _padChange() {
      const t = parseFloat(document.getElementById('al-pad-top')?.value)    || 0;
      const r = parseFloat(document.getElementById('al-pad-right')?.value)  || 0;
      const b = parseFloat(document.getElementById('al-pad-bottom')?.value) || 0;
      const l = parseFloat(document.getElementById('al-pad-left')?.value)   || 0;
      _patchAL({ padding: { top: t, right: r, bottom: b, left: l } });
      _alChanged();
    }
    ['al-pad-top','al-pad-right','al-pad-bottom','al-pad-left'].forEach(/** Apply document.getElementById and inp.addEventListener to this entry. */ id => {
      const inp = document.getElementById(id);
      if (inp) inp.addEventListener('input', _padChange);
    });

    // Direction buttons also need re-render
    if (dirGroup) {
      dirGroup.addEventListener('change', _alChanged);
    }
  }


  /** Refresh the supplied value. */
  function refresh() {
    rebuildLayers();
    populateProperties(_selectedResolved());
    if (window.Icons) Icons.refresh();
  }

  return {
    init, setPanelTab, setSidebarTab, setViewMode, setTool,
    refreshCode, setCodeLang, populateProperties, rebuildLayers, refresh,
    renderInteractions: _renderInteractions,
  };

})();

globalThis.Panel = Panel;