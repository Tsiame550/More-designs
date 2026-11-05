/**
 * canvas-features.js — Responsive breakpoints, command palette, import,
 * version diff, collab conflicts, proto flows, import preview, WCAG a11y, perf.
 */
const CanvasFeatures = (/** Initialize the canvas features module in its private scope. */ () => {

  const DEFAULT_BREAKPOINTS = [
    { id: 'desktop', name: 'Desktop', width: 1440, height: 900 },
    { id: 'tablet',  name: 'Tablet',  width: 768,  height: 1024 },
    { id: 'mobile',  name: 'Mobile',  width: 390,  height: 844 },
  ];

  const PREVIEW_WIDTH_BY_ID = { desktop: 1440, tablet: 768, mobile: 390 };

  let _cmdOpen = false;
  let _cmdIndex = 0;
  let _cmdFiltered = [];
  let _elementHashes = {};
  let _conflictBanner = null;
  let _origUpdateElement = null;
  let _origUpdateElementSilent = null;

  /** Read the live els. Returns an object. */
  function _peekEls() {
    if (typeof State === 'undefined') return {};
    if (State.peekElements) return State.peekElements();
    if (State.getAllElements) return State.getAllElements();
    return {};
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function _esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** Compute toast. */
  function _toast(msg) {
    if (typeof UI !== 'undefined' && UI.showToast) UI.showToast(msg);
  }

  /** Read breakpoints. Returns a derived array. */
  function getBreakpoints() {
    const stored = State.get('breakpoints');
    if (!stored || !stored.length) return JSON.parse(JSON.stringify(DEFAULT_BREAKPOINTS));
    return DEFAULT_BREAKPOINTS.map(/** Build a result with width, height or build a result with. */ def => {
      const hit = stored.find(/** Match b.id to def.id. */ b => b.id === def.id);
      return hit ? { ...def, ...hit, width: def.width, height: def.height } : { ...def };
    });
  }

  /** Read preview width for breakpoint. Returns the value selected by the condition. */
  function getPreviewWidthForBreakpoint(bpId) {
    const bp = getBreakpoints().find(/** Match b.id to bp id. */ b => b.id === bpId);
    return bp ? bp.width : PREVIEW_WIDTH_BY_ID.desktop;
  }

  /** Route layout props to base (desktop) or el.responsive[bpId]. */
  function routeElementUpdate(id, props) {
    const bpId = getActiveBreakpointId();
    if (!bpId || bpId === 'desktop') return props;
    const el = State.getElement(id);
    if (!el) return props;
    const layout = {};
    const rest = {};
    Object.entries(props).forEach(/** Update layout.k, rest.k from Object.entries. */ ([k, v]) => {
      if (['x', 'y', 'width', 'height', 'fontSize', 'fill', 'textColor', 'visible', 'opacity', 'text', 'fontWeight', 'textWrap', 'rotation'].includes(k)) {
        layout[k] = v;
      } else {
        rest[k] = v;
      }
    });
    if (!Object.keys(layout).length) return props;
    const responsive = JSON.parse(JSON.stringify(el.responsive || {}));
    responsive[bpId] = { ...(responsive[bpId] || {}), ...layout };
    return { ...rest, responsive };
  }

  /** Read resolved layout. Returns the result of resolveElement. */
  function getResolvedLayout(el) {
    return resolveElement(el);
  }

  /** Read active breakpoint id. */
  function getActiveBreakpointId() {
    return State.get('activeBreakpointId') || 'desktop';
  }

  /** Apply frame size. */
  function _applyFrameSize(w, h, preset) {
    State.set('frameWidth', w);
    State.set('frameHeight', h);
    if (preset) State.set('framePreset', preset);
    const frame = document.getElementById('canvas-frame');
    if (frame) {
      frame.dataset.width = w;
      frame.dataset.height = h;
    }
    ['frame-preset', 'stb-frame-preset'].forEach(/** Update sel.value from the current entry. */ id => {
      const sel = document.getElementById(id);
      if (sel && preset) sel.value = preset;
    });
    if (typeof Canvas !== 'undefined' && Canvas.setZoom) {
      Canvas.setZoom(Canvas.getZoom ? Canvas.getZoom() : 100);
    }
  }

  /**
   * Legacy helper — restore when saved state still has a breakpoint-sized frame.
   */
  function _restoreDesignCanvasIfNeeded() {
    const fw = State.get('frameWidth') || 1440;
    const fh = State.get('frameHeight') || 900;
    const bpWidths = new Set(getBreakpoints().map(/** Select b.width. */ b => b.width));
    if (!bpWidths.has(fw)) return false;

    const els = Object.values(State.peekElements()).filter(Boolean);
    if (!els.length) return false;

    const maxRight = Math.max(...els.map(/** Complete els.map. */ e => (e.x || 0) + (e.width || 0)));
    const desktop = getBreakpoints().find(/** Check b.id against desktop. */ b => b.id === 'desktop') || DEFAULT_BREAKPOINTS[0];
    if (maxRight <= fw - 20) return false;

    _applyFrameSize(desktop.width, Math.max(desktop.height, fh), '1440x900');
    return true;
  }

  // ── Auto-fit: derived layout for narrower breakpoints ─────────────
  // Freeform designs carry only desktop coordinates. AutoResponsive re-flows
  // them for tablet / mobile; anything the user edits on a breakpoint is kept
  // in el.responsive[bpId] and always wins over the derived value.

  let _autoCache  = {};    // bpId → { map, height }
  let _autoSig    = null;  // geometry signature the cache was built from
  let _autoDirty  = true;
  let _autoResolved = null;
  let _deviceFlowCache = {};

  /** Compute invalidate auto layout. */
  function invalidateAutoLayout() { _autoDirty = true; _deviceFlowCache = {}; }

  /** Check whether auto fit enabled. Returns the value selected by the condition. */
  function isAutoFitEnabled() {
    const v = State.get('autoResponsive');
    return (v === undefined || v === null) ? true : !!v;
  }

  /** Set auto fit. */
  function setAutoFit(on) {
    State.set('autoResponsive', !!on);
    invalidateAutoLayout();
    _refreshBreakpointBar();
    const bpId = getActiveBreakpointId();
    if (bpId !== 'desktop') setActiveBreakpoint(bpId, { silent: true });
    else if (typeof Canvas !== 'undefined' && Canvas.renderAll) Canvas.renderAll();
    _toast(on
      ? 'Auto-fit on — tablet and mobile follow the desktop layout'
      : 'Auto-fit off — breakpoints keep desktop coordinates');
  }

  /** Live HTML pages already ship media queries; leave them to html-responsive.js. */
  function _isLiveHtmlPage() {
    try { return !!State.get('rawPageHtml'); } catch (e) { return false; }
  }

  /** Rolling hash of the inputs the solver reads — cheap enough to run per notify. */
  function _mixText(value, mix) {
    const text = String(value ?? ""); mix(text.length);
    for (let i = 0; i < text.length; i++) mix(text.charCodeAt(i));
  }
  /** Compute mix typography. */
  function _mixTypography(el, mix) {
    mix(el.fontSize || 0); mix(el.fontWeight || 0); mix(el.padding || 0);
    mix(Math.round((el.lineHeight || 0) * 100)); mix(Math.round((el.letterSpacing || 0) * 100));
    mix(el.italic ? 1 : 0);
    _mixText(el.text, mix); _mixText(el.fontFamily, mix); _mixText(el.type, mix);
    _mixText(el.fill,mix);_mixText(el.textColor,mix);mix(el.borderRadius||0);mix(el.opacity??100);
  }
  /** Compute mix children. */
  function _mixChildren(children, mix, depth) {
    if (!children || !children.length || depth > 4) return;
    mix(children.length);
    for (let i = 0; i < children.length; i++) {
      const ch = children[i];
      if (!ch) continue;
      mix(ch.x); mix(ch.y); mix(ch.width); mix(ch.height);
      _mixText(ch.id, mix); _mixTypography(ch, mix);
      mix(ch.visible === false ? 1 : 0);
      _mixChildren(ch.children, mix, depth + 1);
    }
  }

  /** Compute auto signature. Returns h. */
  function _autoSignature(elements, layerOrder) {
    let h = 2166136261;
    const mix = /** Compute mix. */ n => { h = ((h ^ (n | 0)) * 16777619) >>> 0; };
    const ids = (layerOrder && layerOrder.length) ? layerOrder : Object.keys(elements);
    mix(ids.length);
    for (let i = 0; i < ids.length; i++) {
      const el = elements[ids[i]];
      if (!el) continue;
      mix(i);
      mix(el.x); mix(el.y); mix(el.width); mix(el.height);
      _mixText(el.id, mix); _mixTypography(el, mix);
      mix(el.visible === false ? 1 : 0);
      _mixChildren(el.children, mix, 0);
    }
    return h;
  }

  /** Compute auto layout for. Returns result. */
  function _autoLayoutFor(bpId) {
    if (!bpId || bpId === 'desktop') return null;
    if (!isAutoFitEnabled() || _isLiveHtmlPage()) return null;
    if (typeof AutoResponsive === 'undefined') return null;

    const rawElements = _peekEls();
    const resolveForLayout=/** Resolve for layout. Returns the value selected by the condition. */ (el,depth=0)=>{if(depth>20)return el;const resolved=typeof Components!=='undefined'&&el.mainId?Components.resolve(el):el;return resolved.children?.length?{...resolved,children:resolved.children.map(/** Resolve for layout. */ child=>resolveForLayout(child,depth+1))}:resolved;};
    const layerOrder = State.getLayerOrder ? State.getLayerOrder() : Object.keys(rawElements);

    if (_autoDirty) {
      _autoDirty = false;
      _autoResolved = Object.fromEntries(Object.entries(rawElements).map(/** Build a result tuple. */ ([id,el])=>[id,resolveForLayout(el)]));
      const sig = _autoSignature(_autoResolved, layerOrder);
      if (sig !== _autoSig) { _autoSig = sig; _autoCache = {}; }
    }
    if (_autoCache[bpId]) return _autoCache[bpId];

    const bps = getBreakpoints();
    const bp = bps.find(/** Match b.id to bp id. */ b => b.id === bpId);
    if (!bp) return null;
    const desktop = bps.find(/** Check b.id against desktop. */ b => b.id === 'desktop');

    let result;
    try {
      result = AutoResponsive.computeLayout({
        elements: _autoResolved || rawElements,
        layerOrder,
        baseWidth:   (desktop && desktop.width) || 1440,
        targetWidth: bp.width,
      });
    } catch (e) {
      console.warn('[Breakpoints] auto-fit failed:', e);
      result = { map: {}, height: 0 };
    }
    _autoCache[bpId] = result;
    return result;
  }

  /** Derive breakpoint geometry from auto-fit and explicit device stack/size overrides; cache between element changes. */
  function getAutoLayoutMap(bpId) {
    const r = _autoLayoutFor(bpId);
    if(!bpId||bpId==='desktop'||_isLiveHtmlPage())return r?r.map:null;
    if(Object.hasOwn(_deviceFlowCache,bpId))return _deviceFlowCache[bpId];
    let map=r?r.map:null;
    if(typeof AutoLayout!=='undefined')for(const raw of Object.values(_peekEls())){
      const manual=raw.responsive?.[bpId];if(!raw.autoLayout?.enabled||!(manual?.autoLayout||manual?.width!=null||manual?.height!=null))continue;
      if(!map||map===r?.map)map={...(map||{})};
      const derived=map[raw.id]||{},autoLayout={...raw.autoLayout,...manual.autoLayout,padding:{...raw.autoLayout.padding,...manual.autoLayout?.padding}};
      const parent={...raw,...derived,...manual,autoLayout,children:derived.children||raw.children};
      const children=AutoLayout.layoutChildren(parent),patch={...derived,x:parent.x,y:parent.y,width:parent.width,height:parent.height,autoLayout,children};
      if(raw.alSizing==='hug'){
        const visible=children.filter(/** Hidden children do not contribute to responsive hug bounds. */ child=>child.visible!==false);
        patch.height=Math.max(1,...visible.map(/** Measure arranged children in their local coordinate system. */ child=>(+child.y||0)+(+child.height||0)))+(+autoLayout.padding.bottom||0);
      }
      map[raw.id]=patch;
    }
    _deviceFlowCache[bpId]=map;
    return map;
  }

  /** Read auto layout height. Returns the value selected by the condition. */
  function getAutoLayoutHeight(bpId) {
    const r = _autoLayoutFor(bpId),map=getAutoLayoutMap(bpId);
    return map?Math.max(r?.height||0,...Object.values(map).map(/** Include device-specific stack heights when sizing the responsive artboard. */ el=>(+el.y||0)+(+el.height||0))):r?.height||0;
  }

  /** True when this element sits where auto-fit put it (no manual override). */
  function isAutoFitted(id) {
    const bpId = getActiveBreakpointId();
    if (bpId === 'desktop') return false;
    const map = getAutoLayoutMap(bpId);
    if (!map || !map[id]) return false;
    const el = State.getElement(id);
    const manual = el && el.responsive && el.responsive[bpId];
    return !manual || !Object.keys(manual).length;
  }

  /** Set or inherit one layer's tablet/mobile visibility without switching the editor device. */
  function setDeviceVisibility(id,bpId,value){
    if(!['tablet','mobile'].includes(bpId)||![true,false,null].includes(value))return false;
    const el=State.getElement(id);if(!el||el.locked||el._groupChild)return false;
    const manual=el.responsive?.[bpId]||{};
    if(value===null?!Object.hasOwn(manual,'visible'):manual.visible===value)return false;
    const responsive=JSON.parse(JSON.stringify(el.responsive||{}));responsive[bpId]={...responsive[bpId]};
    if(value===null){delete responsive[bpId].visible;if(!Object.keys(responsive[bpId]).length)delete responsive[bpId];}
    else responsive[bpId].visible=value;
    State.pushHistory?.();State.updateElementSilent(id,{responsive});State.notifyElements?.();State.markDirty?.();
    if(typeof Canvas!=='undefined')Canvas.renderAll?.();_refreshBreakpointBar();return true;
  }

  /** Reset only requested properties on the active device, preserving other overrides and base geometry.
   * Locked or nested selections and no-op requests do not mutate history or dirty state.
   */
  function resetResponsiveProperties(ids,properties=null) {
    const bpId=getActiveBreakpointId();if(bpId==='desktop')return 0;
    const list=[...new Set(Array.isArray(ids)?ids:State.getSelectedIds())],updates=[];
    for(const id of list){
      const el=State.getElement(id),manual=el?.responsive?.[bpId];
      if(!el||el.locked||el._groupChild||!manual)continue;
      const keys=properties===null?Object.keys(manual):Array.isArray(properties)?properties.filter(/** Only remove properties explicitly present on this device. */ key=>Object.hasOwn(manual,key)):[];
      if(!keys.length)continue;
      const responsive=JSON.parse(JSON.stringify(el.responsive));
      keys.forEach(/** Remove a selected override while retaining every independent edit. */ key=>delete responsive[bpId][key]);
      if(!Object.keys(responsive[bpId]).length)delete responsive[bpId];
      updates.push({id,responsive});
    }
    if(!updates.length)return 0;
    State.pushHistory?.();
    updates.forEach(/** Apply the precomputed batch as one undoable operation. */ ({id,responsive})=>State.updateElementSilent(id,{responsive}));
    State.notifyElements?.();State.markDirty?.();
    if(typeof Canvas!=='undefined')Canvas.renderAll?.();
    _refreshBreakpointBar();return updates.length;
  }

  /** Copy selected layers' manual tablet/mobile values without replacing unrelated target overrides.
   * The desktop base and source device stay untouched; a changed batch is one undo step.
   */
  function copyResponsiveProperties(ids,fromId,toId,properties=null){
    if(!['tablet','mobile'].includes(fromId)||!['tablet','mobile'].includes(toId)||fromId===toId)return 0;
    const list=[...new Set(Array.isArray(ids)?ids:State.getSelectedIds())],updates=[];
    for(const id of list){
      const el=State.getElement(id),source=el?.responsive?.[fromId];
      if(!source||el.locked||el._groupChild)continue;
      const keys=properties===null?Object.keys(source):Array.isArray(properties)?properties.filter(/** Copy only explicitly stored source properties. */ key=>Object.hasOwn(source,key)):[];
      const changed=keys.some(/** Equal target values should not generate no-op history entries. */ key=>JSON.stringify(source[key])!==JSON.stringify(el.responsive?.[toId]?.[key]));
      if(!changed)continue;
      const responsive=JSON.parse(JSON.stringify(el.responsive)),target=responsive[toId]||{};
      keys.forEach(/** Clone copied values so source and target never share mutable objects. */ key=>{target[key]=JSON.parse(JSON.stringify(source[key]));});responsive[toId]=target;updates.push({id,responsive});
    }
    if(!updates.length)return 0;
    State.pushHistory?.();updates.forEach(/** Commit the prepared target-device changes as a single batch. */ ({id,responsive})=>State.updateElementSilent(id,{responsive}));
    State.notifyElements?.();State.markDirty?.();_refreshBreakpointBar();
    if(typeof Canvas!=='undefined')Canvas.renderAll?.();return updates.length;
  }

  /** Inspect top-level rotated layer bounds on smaller devices without switching the active editor device.
   * This is a geometry check, not a DOM/CSS or nested-content audit. Live HTML requires its own preview.
   */
  function checkResponsiveOverflow(limit=100){
    if(_isLiveHtmlPage())return {results:[],truncated:false,unsupported:true};
    const results=[],elements=_peekEls();
    for(const bp of getBreakpoints().filter(/** Check only the tablet and mobile artboards. */ item=>['tablet','mobile'].includes(item.id))){
      const auto=getAutoLayoutMap(bp.id)||{};
      for(const id of State.getLayerOrder()){
        const raw=elements[id];if(!raw||raw._groupChild)continue;
        const source=typeof Components!=='undefined'&&raw.mainId?Components.resolve(raw):raw;
        const el={...source,...auto[id],...raw.responsive?.[bp.id]};if(el.visible===false)continue;
        const x=Number(el.x||0),width=Number(el.width),height=Number(el.height)||0,rotation=(Number(el.rotation)||0)*Math.PI/180;
        if(!Number.isFinite(x)||!Number.isFinite(width)||width<0)continue;
        const half=(Math.abs(width*Math.cos(rotation))+Math.abs(height*Math.sin(rotation)))/2,center=x+width/2;
        const left=Math.max(0,-(center-half)),right=Math.max(0,center+half-bp.width);
        if(left<=.5&&right<=.5)continue;
        if(results.length>=limit)return {results,truncated:true,unsupported:false};
        results.push({id,breakpoint:bp.id,device:bp.name,label:raw.label||raw.type||'Layer',left:Math.ceil(left),right:Math.ceil(right)});
      }
    }
    return {results,truncated:false,unsupported:false};
  }

  /** Plan a horizontal-only fit for an unlocked, unrotated top-level layer on a smaller device. */
  function getResponsiveWidthFit(id,bpId){
    if(_isLiveHtmlPage()||!['tablet','mobile'].includes(bpId))return null;
    const raw=State.getElement(id),bp=getBreakpoints().find(/** Resolve the target artboard without switching the editor. */ item=>item.id===bpId);
    if(!raw||raw.locked||raw._groupChild||!bp)return null;
    const source=typeof Components!=='undefined'&&raw.mainId?Components.resolve(raw):raw,auto=getAutoLayoutMap(bpId)?.[id],manual=raw.responsive?.[bpId];
    const el={...source,...auto,...manual},layout={...source.autoLayout,...auto?.autoLayout,...manual?.autoLayout};
    if(el.visible===false||Math.abs((+el.rotation||0)%360)>.001||!['text','rect','image','ellipse','frame','component','group'].includes(el.type))return null;
    if(el.children?.length&&!layout.enabled)return null;
    const x=Number(el.x||0),width=Number(el.width);if(!Number.isFinite(x)||!Number.isFinite(width)||width<=0)return null;
    if(x>=-.5&&x+width<=bp.width+.5)return null;
    const nextWidth=Math.min(width,bp.width),nextX=Math.max(0,Math.min(x,bp.width-nextWidth)),patch={};
    if(Math.abs(nextWidth-width)>.001)patch.width=nextWidth;
    if(Math.abs(nextX-x)>.001)patch.x=nextX;
    return Object.keys(patch).length?patch:null;
  }

  /** Fit one layer's horizontal bounds on the target device, preserving all other layout and appearance values. */
  function fitResponsiveWidth(id,bpId){
    const patch=getResponsiveWidthFit(id,bpId);if(!patch)return false;
    const el=State.getElement(id),responsive=JSON.parse(JSON.stringify(el.responsive||{}));responsive[bpId]={...responsive[bpId],...patch};
    State.pushHistory?.();State.updateElementSilent(id,{responsive});State.notifyElements?.();State.markDirty?.();
    if(typeof Canvas!=='undefined')Canvas.renderAll?.();_refreshBreakpointBar();return true;
  }

  /** Drop selected layers' active-device overrides so inherited or auto-fit values apply again. */
  function resetToAuto(ids) {
    if(getActiveBreakpointId()==='desktop'){_toast('Switch to tablet or mobile first');return 0;}
    const list=ids?.length?ids:State.getSelectedIds();
    if(!list.length){_toast('Select an element first');return 0;}
    const count=resetResponsiveProperties(list);
    _toast(count?`${count} element(s) back on auto-fit`:'No editable overrides to reset');return count;
  }

  // ── Responsive breakpoints ────────────────────────────────────────

  /** Resolve element. Returns the value selected by the condition. */
  function resolveElement(el) {
    if (!el) return el;
    const bpId = getActiveBreakpointId();
    if (!bpId || bpId === 'desktop') return el;
    const manual = el.responsive && el.responsive[bpId];
    const map = getAutoLayoutMap(bpId);
    const auto = map && map[el.id];
    const resolved={...el,...auto,...manual};
    if(manual?.autoLayout)resolved.autoLayout={...el.autoLayout,...auto?.autoLayout,...manual.autoLayout,padding:{...el.autoLayout?.padding,...auto?.autoLayout?.padding,...manual.autoLayout?.padding}};
    return resolved;
  }

  /** Set active breakpoint. */
  function setActiveBreakpoint(bpId, opts = {}) {
    const bps = getBreakpoints();
    const bp = bps.find(/** Match b.id to bp id. */ b => b.id === bpId);
    if (!bp) return;

    // Leaving desktop: keep its artboard size so a tall design isn't clipped
    // back to 900px when the user returns.
    if (getActiveBreakpointId() === 'desktop' && bpId !== 'desktop') {
      const w = State.get('frameWidth'), h = State.get('frameHeight');
      if (w && h) State.set('desktopFrameSize', { width: w, height: h });
    }

    State.set('activeBreakpointId', bpId);

    const preset = bp.id === 'desktop' ? '1440x900'
      : bp.id === 'tablet' ? '768x1024' : '390x844';
    if (bp.id === 'desktop') {
      const saved = State.get('desktopFrameSize');
      _applyFrameSize(saved?.width || bp.width, saved?.height || bp.height, preset);
    } else {
      // Reflowed content is usually taller than the device height — grow the
      // artboard so nothing lands below the frame edge.
      const autoH = getAutoLayoutHeight(bp.id);
      _applyFrameSize(bp.width, Math.max(bp.height, autoH ? autoH + 48 : 0), preset);
    }

    document.querySelectorAll('#breakpoint-bar .bp-chip').forEach(/** Apply chip.classList.toggle to this entry. */ chip => {
      chip.classList.toggle('active', chip.dataset.bp === bpId);
    });
    _updateBreakpointBtn();
    updateCanvasBreakpointBadge();

    if (typeof Canvas !== 'undefined') {
      if (Canvas.applyBreakpointCanvasView) Canvas.applyBreakpointCanvasView(bpId);
      else if (Canvas.zoomToFit) Canvas.zoomToFit();
      Canvas.renderAll();
    }
    if (typeof CanvasPreview !== 'undefined' && CanvasPreview.setBreakpointWidth) {
      CanvasPreview.setBreakpointWidth(bpId);
    }
    if (typeof CanvasPreview !== 'undefined' && CanvasPreview.syncNow) CanvasPreview.syncNow();

    document.body.dataset.activeBreakpoint = bpId;
    _refreshBreakpointBar();
    if (!opts.silent) {
      const fitted = bpId !== 'desktop' && isAutoFitEnabled() && !_isLiveHtmlPage();
      _toast(`Breakpoint: ${bp.name} (${bp.width}px)` +
        (fitted ? ' — auto-fitted from desktop' : ''));
    }
  }

  /** Update canvas breakpoint badge. */
  function updateCanvasBreakpointBadge() {
    const host = document.getElementById('canvas-surface');
    if (!host) return;
    let badge = document.getElementById('canvas-bp-badge');
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'canvas-bp-badge';
      host.appendChild(badge);
    }
    const bp = getBreakpoints().find(/** Match b.id to get active breakpoint id. */ b => b.id === getActiveBreakpointId());
    const fw = State.get('frameWidth') || 1440;
    const fh = State.get('frameHeight') || 900;
    badge.textContent = (bp ? bp.name : 'Desktop') + ' · ' + fw + '×' + fh + 'px artboard';
  }

  /** Initialize breakpoints. */
  function initBreakpoints() {
    if (!State.get('breakpoints')) State.set('breakpoints', JSON.parse(JSON.stringify(DEFAULT_BREAKPOINTS)));
    else State.set('breakpoints', getBreakpoints());
    if (!State.get('activeBreakpointId')) State.set('activeBreakpointId', 'desktop');

    if (!_origUpdateElement && State.updateElement) {
      _origUpdateElement = State.updateElement.bind(State);
      State.updateElement = /** Compute state.update element. Returns the result of _origUpdateElement. */ function (id, props) {
        const muted = typeof Sync !== 'undefined' && Sync.isMuted && Sync.isMuted();
        if (!muted) props = routeElementUpdate(id, props);
        return _origUpdateElement(id, props);
      };
    }

    if (!_origUpdateElementSilent && State.updateElementSilent) {
      _origUpdateElementSilent = State.updateElementSilent.bind(State);
      State.updateElementSilent = /** Compute state.update element silent. Returns the result of _origUpdateElementSilent. */ function (id, props) {
        props = routeElementUpdate(id, props);
        return _origUpdateElementSilent(id, props);
      };
    }

    if (!initBreakpoints._subscribed) {
      initBreakpoints._subscribed = true;
      ['elements', 'layerOrder', 'activePageId', 'rawPageHtml', 'breakpoints'].forEach(/** Visit each entry while preparing init breakpoints. */ key => {
        State.subscribe?.(key, /** Complete State.subscribe; run invalidateAutoLayout and _scheduleFrameFit. */ () => { invalidateAutoLayout(); _scheduleFrameFit(); });
      });
    }

    const stb = document.getElementById('secondary-toolbar');
    if (!stb || document.getElementById('breakpoint-bar')) return;

    const bar = document.createElement('div');
    bar.id = 'breakpoint-bar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Responsive breakpoints');
    bar.innerHTML = `<span class="bp-label">Breakpoints</span>` +
      getBreakpoints().map(/** Build the formatted text. */ bp => `
        <button type="button" class="bp-chip${bp.id === getActiveBreakpointId() ? ' active' : ''}"
          data-bp="${bp.id}" title="${bp.width}×${bp.height}">
          ${bp.name}<span class="bp-size">${bp.width}</span>
        </button>`).join('');

    stb.parentNode.insertBefore(bar, stb.nextSibling);
    bar.querySelectorAll('.bp-chip').forEach(/** Apply chip.addEventListener to this entry. */ chip => {
      chip.addEventListener('click', /** Handle click for chip; run setActiveBreakpoint. */ () => setActiveBreakpoint(chip.dataset.bp));
    });
  }

  /** Keep the artboard tall enough for reflowed content, at most once per frame. */
  let _frameFitQueued = false;
  /** Schedule frame fit. */
  function _scheduleFrameFit() {
    if (_frameFitQueued) return;
    _frameFitQueued = true;
    const run = /** Compute run. */ () => {
      _frameFitQueued = false;
      const bpId = getActiveBreakpointId();
      if (bpId === 'desktop') return;
      const bp = getBreakpoints().find(/** Match b.id to bp id. */ b => b.id === bpId);
      if (!bp) return;
      const autoH = getAutoLayoutHeight(bpId);
      const want = Math.max(bp.height, autoH ? autoH + 48 : 0);
      if (Math.abs((State.get('frameHeight') || 0) - want) > 8) {
        _applyFrameSize(bp.width, want);
        updateCanvasBreakpointBadge();
      }
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(run);
    else setTimeout(run, 0);
  }

  // ── Command palette ───────────────────────────────────────────────

  /** Build commands. Returns an array. */
  function _buildCommands() {
    return [
      { label: 'Command palette', section: 'General', shortcut: 'Ctrl+K', action: /** Compute action. Returns the result of openCommandPalette. */ () => openCommandPalette() },
      { label: 'Save file', section: 'File', shortcut: 'Ctrl+S', action: /** Compute action. Returns the result of document.dispatchEvent. */ () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true })) },
      { label: 'Open file…', section: 'File', shortcut: 'Ctrl+O', action: /** Compute action. Returns the result of document.dispatchEvent. */ () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'o', ctrlKey: true })) },
      { label: 'Export code…', section: 'File', shortcut: 'Ctrl+E', action: /** Compute action. Returns the result of UI.openExportModal. */ () => UI?.openExportModal?.() },
      { label: 'Version history', section: 'File', shortcut: 'Ctrl+Alt+S', action: /** Compute action. */ () => {
        if (typeof LazyLoader !== 'undefined') LazyLoader.versionHistory().then(/** Open the supplied value. */ vh => vh?.open?.());
        else VersionHistory?.open?.();
      }},
      { label: 'Import HTML…', section: 'Import', action: /** Compute action. Returns the result of importHtmlFile. */ () => importHtmlFile() },
      { label: 'Import Figma JSON…', section: 'Import', action: /** Compute action. Returns the result of importFigmaFile. */ () => importFigmaFile() },
      { label: 'Import design tokens…', section: 'Import', action: /** Compute action. Returns the result of importTokensFile. */ () => importTokensFile() },
      { label: 'Manage brand kits…', section: 'Design', action: /** Compute action. */ () => {
        if (typeof BrandKitsUI !== 'undefined' && BrandKitsUI.openManager) BrandKitsUI.openManager();
        else _toast('Brand kits unavailable');
      }},
      { label: 'Undo', section: 'Edit', shortcut: 'Ctrl+Z', action: /** Compute action. Returns the result of State.undo. */ () => State.undo() },
      { label: 'Redo', section: 'Edit', shortcut: 'Ctrl+Shift+Z', action: /** Compute action. Returns the result of State.redo. */ () => State.redo() },
      { label: 'Toggle grid', section: 'View', shortcut: "'", action: /** Compute action. Returns the result of Canvas.toggleGrid. */ () => Canvas?.toggleGrid?.() },
      { label: 'Zoom to 100%', section: 'View', shortcut: 'Ctrl+0', action: /** Compute action. Returns the result of Canvas.zoomReset. */ () => Canvas?.zoomReset?.() },
      { label: 'Design view', section: 'View', action: /** Compute action. Returns the result of Panel.setViewMode. */ () => Panel?.setViewMode?.('design') },
      { label: 'Prototype view', section: 'View', shortcut: 'P', action: /** Compute action. Returns the result of Panel.setViewMode. */ () => Panel?.setViewMode?.('proto') },
      { label: 'Prototype flows', section: 'Prototype', action: /** Compute action. Returns the result of openProtoFlowsPanel. */ () => openProtoFlowsPanel() },
      { label: 'Accessibility checker', section: 'View', shortcut: 'Ctrl+Shift+A', action: /** Compute action. Returns the result of openA11yPanel. */ () => openA11yPanel() },
      { label: 'Inspect mode', section: 'View', shortcut: 'Ctrl+Shift+I', action: /** Compute action. Returns the result of Inspect.toggle. */ () => Inspect?.toggle?.() },
      { label: 'Switch component variant', section: 'Components', action: /** Compute action. Returns the result of cycleSelectedVariant. */ () => cycleSelectedVariant() },
      { label: 'Breakpoint: Desktop', section: 'Breakpoints', action: /** Compute action. Returns the result of setActiveBreakpoint. */ () => setActiveBreakpoint('desktop') },
      { label: 'Breakpoint: Tablet', section: 'Breakpoints', action: /** Compute action. Returns the result of setActiveBreakpoint. */ () => setActiveBreakpoint('tablet') },
      { label: 'Breakpoint: Mobile', section: 'Breakpoints', action: /** Compute action. Returns the result of setActiveBreakpoint. */ () => setActiveBreakpoint('mobile') },
      { label: 'Toggle auto-fit for breakpoints', section: 'Breakpoints', action: /** Compute action. Returns the result of setAutoFit. */ () => setAutoFit(!isAutoFitEnabled()) },
      { label: 'Reset selection to auto-fit', section: 'Breakpoints', action: /** Compute action. Returns the result of resetToAuto. */ () => resetToAuto() },
      { label: 'AI layout from description…', section: 'AI', action: /** Compute action. Returns the result of aiGenerateLayout. */ () => aiGenerateLayout() },
      { label: 'Edit path points (pen)', section: 'Tools', shortcut: 'Dbl-click path', action: /** Compute action. */ () => {
        const id = State.get('selectedElementId');
        const el = id && State.getElement(id);
        if (el && el.type === 'pen') {
          State.set('tool', 'pen-edit');
          Panel?.setTool?.('pen-edit');
          Canvas?.renderAll?.();
        } else _toast('Select a pen path first');
      }},
    ];
  }

  /** Open command palette. */
  function openCommandPalette() {
    if (_cmdOpen) return;
    _cmdOpen = true;
    _cmdIndex = 0;

    const overlay = document.createElement('div');
    overlay.id = 'cmd-palette-overlay';
    overlay.innerHTML = `
      <div id="cmd-palette" role="dialog" aria-label="Command palette">
        <input type="text" id="cmd-palette-input" placeholder="Type a command…" autocomplete="off" spellcheck="false" />
        <div id="cmd-palette-results"></div>
      </div>`;
    document.body.appendChild(overlay);

    const input = overlay.querySelector('#cmd-palette-input');
    const results = overlay.querySelector('#cmd-palette-results');

    /** Close the supplied value. */
    function close() {
      _cmdOpen = false;
      overlay.remove();
    }

    /** Render query. */
    function render(query) {
      const q = (query || '').trim().toLowerCase();
      _cmdFiltered = _buildCommands().filter(/** Exclude q or check membership in c.label.to lower case or check membership in to lower case. */ c =>
        !q || c.label.toLowerCase().includes(q) || (c.section || '').toLowerCase().includes(q)
      );
      if (_cmdIndex >= _cmdFiltered.length) _cmdIndex = Math.max(0, _cmdFiltered.length - 1);
      results.innerHTML = _cmdFiltered.length ? _cmdFiltered.map(/** Build the formatted text. */ (c, i) => `
        <div class="cmd-item${i === _cmdIndex ? ' active' : ''}" data-idx="${i}">
          <span class="cmd-label">${_esc(c.label)}</span>
          ${c.shortcut ? `<span class="cmd-shortcut">${_esc(c.shortcut)}</span>` : ''}
        </div>`).join('') : `<div style="padding:16px;color:#9ca3af;font-size:13px;">No commands found</div>`;

      results.querySelectorAll('.cmd-item').forEach(/** Apply row.addEventListener to this entry. */ row => {
        row.addEventListener('click', /** Handle click for row; run close. */ () => {
          const cmd = _cmdFiltered[+row.dataset.idx];
          close();
          cmd?.action?.();
        });
      });
    }

    input.addEventListener('input', /** Handle input for input; run render. */ () => { _cmdIndex = 0; render(input.value); });
    input.addEventListener('keydown', /** Handle keydown for input; run e.preventDefault and close. */ e => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); _cmdIndex = Math.min(_cmdIndex + 1, _cmdFiltered.length - 1); render(input.value); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); _cmdIndex = Math.max(_cmdIndex - 1, 0); render(input.value); }
      else if (e.key === 'Enter') { e.preventDefault(); const cmd = _cmdFiltered[_cmdIndex]; if (cmd) { close(); cmd.action?.(); } }
    });
    overlay.addEventListener('click', /** Handle click for overlay; run close. */ e => { if (e.target === overlay) close(); });

    render('');
    requestAnimationFrame(/** Defer input.focus until this scheduled callback. */ () => input.focus());
  }

  /** Initialize command palette. */
  function initCommandPalette() {
    document.addEventListener('keydown', /** Handle keydown for document; run e.key.toLowerCase and e.preventDefault. */ e => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k') return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
      e.preventDefault();
      openCommandPalette();
    });
  }

  /** Initialize center toolbar. */
  function initCenterToolbar() {
    document.getElementById('tb-cmd-palette')?.addEventListener('click', /** Handle click for document.getElementById; run openCommandPalette. */ () => openCommandPalette());
    document.getElementById('tb-version-history')?.addEventListener('click', /** Handle click for document.getElementById; run LazyLoader.versionHistory.then and LazyLoader.versionHistory. */ () => {
      if (typeof LazyLoader !== 'undefined') LazyLoader.versionHistory().then(/** Open the supplied value. */ vh => vh?.open?.());
      else VersionHistory?.open?.();
    });
    document.getElementById('tb-a11y')?.addEventListener('click', /** Handle click for document.getElementById; run openA11yPanel. */ () => openA11yPanel());
    document.getElementById('tb-proto-flows')?.addEventListener('click', /** Handle click for document.getElementById; run openProtoFlowsPanel. */ () => openProtoFlowsPanel());
    document.getElementById('tb-variant')?.addEventListener('click', /** Handle click for document.getElementById; run cycleSelectedVariant. */ () => cycleSelectedVariant());
    document.getElementById('tb-grid')?.addEventListener('click', /** Handle click for document.getElementById; run _syncGridBtn. */ () => {
      Canvas?.toggleGrid?.();
      _syncGridBtn();
    });
    document.getElementById('tb-breakpoint')?.addEventListener('click', /** Handle click for document.getElementById; run cycleBreakpoint. */ () => cycleBreakpoint());
    document.getElementById('tb-import')?.addEventListener('click', /** Handle click for document.getElementById; run openImportMenu. */ e => openImportMenu(e.currentTarget));
    _syncGridBtn();
    _updateBreakpointBtn();
  }

  const _BP_CYCLE = ['desktop', 'tablet', 'mobile'];
  const _BP_ICONS = { desktop: 'monitor', tablet: 'tablet', mobile: 'smartphone' };

  /** Compute cycle breakpoint. */
  function cycleBreakpoint() {
    const cur = getActiveBreakpointId();
    const idx = _BP_CYCLE.indexOf(cur);
    const next = _BP_CYCLE[(idx + 1) % _BP_CYCLE.length];
    setActiveBreakpoint(next);
  }

  /** Update breakpoint btn. */
  function _updateBreakpointBtn() {
    const btn = document.getElementById('tb-breakpoint');
    const label = document.getElementById('tb-breakpoint-label');
    if (!btn) return;
    const bp = getBreakpoints().find(/** Match b.id to get active breakpoint id. */ b => b.id === getActiveBreakpointId());
    const previewW = getPreviewWidthForBreakpoint(bp?.id || 'desktop');
    if (label && bp) {
      label.textContent = bp.id === 'desktop' ? bp.name : `${bp.name} · ${previewW}`;
    }
    if (bp) {
      btn.title = bp.id === 'desktop'
        ? `Breakpoint: Desktop (${bp.width}px) — click to cycle`
        : `Breakpoint: ${bp.name} (${previewW}px view) — click to cycle`;
      btn.classList.toggle('active', bp.id !== 'desktop');
    }
    const icon = btn.querySelector('i[data-lucide]');
    if (icon && bp) {
      icon.setAttribute('data-lucide', _BP_ICONS[bp.id] || 'monitor');
      if (window.lucide) lucide.createIcons();
    }
    document.body.dataset.activeBreakpoint = bp?.id || 'desktop';
  }

  /** Synchronize grid btn. */
  function _syncGridBtn() {
    const on = !!State.get('showGrid');
    document.getElementById('tb-grid')?.classList.toggle('active', on);
    document.getElementById('tb-grid')?.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  /** Open import menu. */
  function openImportMenu(anchor) {
    const existing = document.getElementById('tb-import-menu');
    if (existing) { existing.remove(); return; }

    const menu = document.createElement('div');
    menu.id = 'tb-import-menu';
    menu.className = 'tb-import-menu';
    menu.setAttribute('role', 'menu');
    menu.innerHTML = `
      <button type="button" role="menuitem" data-import="html">
        <i data-lucide="file-code-2"></i> Import HTML…
      </button>
      <button type="button" role="menuitem" data-import="figma">
        <i data-lucide="figma"></i> Import Figma JSON…
      </button>
      <button type="button" role="menuitem" data-import="tokens">
        <i data-lucide="palette"></i> Import design tokens…
      </button>`;

    document.body.appendChild(menu);
    if (window.lucide) lucide.createIcons();

    const rect = anchor.getBoundingClientRect();
    menu.style.top = `${rect.bottom + 4}px`;
    menu.style.left = `${Math.max(8, rect.left + rect.width / 2 - menu.offsetWidth / 2)}px`;

    anchor.setAttribute('aria-expanded', 'true');

    const close = /** Close the supplied value. */ () => {
      menu.remove();
      anchor.setAttribute('aria-expanded', 'false');
      document.removeEventListener('click', onOutside);
      document.removeEventListener('keydown', onEsc);
    };

    const onOutside = /** Handle outside. */ e => {
      if (!menu.contains(e.target) && e.target !== anchor) close();
    };
    const onEsc = /** Handle esc. */ e => { if (e.key === 'Escape') close(); };

    menu.querySelectorAll('[data-import]').forEach(/** Apply item.addEventListener to this entry. */ item => {
      item.addEventListener('click', /** Handle click for item; run close and importHtmlFile. */ () => {
        const kind = item.dataset.import;
        close();
        if (kind === 'html') importHtmlFile();
        else if (kind === 'figma') importFigmaFile();
        else if (kind === 'tokens') importTokensFile();
      });
    });

    requestAnimationFrame(/** Defer setTimeout until this scheduled callback. */ () => {
      const w = menu.offsetWidth || 180;
      menu.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, rect.left + rect.width / 2 - w / 2))}px`;
      setTimeout(/** Defer document.addEventListener until this scheduled callback. */ () => {
        document.addEventListener('click', onOutside);
        document.addEventListener('keydown', onEsc);
      }, 0);
    });
  }

  // ── Accessibility panel ─────────────────────────────────────────────

  /** Check canvas a11y. Returns issues. */
  function _checkCanvasA11y() {
    const issues = [];
    Object.values(State.peekElements()).forEach(/** Apply Components.resolve to this entry. */ el => {
      const resolved = typeof Components !== 'undefined' ? Components.resolve(el) : el;
      if (resolved.type === 'image' && !resolved.alt && !resolved.label) {
        issues.push({ rule: 'missingAlt', label: 'Image missing alt text', el: resolved });
      }
      if (resolved.type === 'text') {
        const size = resolved.fontSize || 14;
        if (size < 12) issues.push({ rule: 'smallText', label: 'Text smaller than 12px', el: resolved });
      }
      if ((resolved.type === 'rect' || resolved.type === 'frame') && resolved.label?.toLowerCase().includes('button')) {
        const w = resolved.width || 0;
        const h = typeof resolved.height === 'number' ? resolved.height : 40;
        if (w < 44 || h < 44) issues.push({ rule: 'smallTap', label: 'Tap target under 44×44px', el: resolved });
      }
    });
    return issues;
  }

  /** DOM-level checks on canvas preview / surface (merged from accessibility-checker.js) */
  function runDomChecks(root) {
    root = root || document.getElementById('canvas-preview') || document.getElementById('canvas-surface');
    if (!root) return [];

    const domRules = {
      missingAlt: {
        label: 'Missing alt text (rendered)',
        check: /** Check el. */ el => el.tagName === 'IMG' && !el.getAttribute('alt'),
      },
      lowContrast: {
        label: 'Potential low contrast (rendered)',
        check: /** Check el. */ el => {
          const style = window.getComputedStyle(el);
          const color = style.color;
          const bg = style.backgroundColor;
          return color === bg && color !== '' && color !== 'rgba(0, 0, 0, 0)';
        },
      },
      missingLabel: {
        label: 'Form input missing label',
        check: /** Find the DOM element matching the supplied selector. */ el =>
          ['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName) &&
          !el.getAttribute('aria-label') &&
          !el.getAttribute('aria-labelledby') &&
          !document.querySelector(`label[for="${el.id}"]`),
      },
      smallTapTarget: {
        label: 'Tap target too small (<24px)',
        check: /** Check el. */ el => {
          if (!['BUTTON', 'A'].includes(el.tagName)) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && (r.width < 24 || r.height < 24);
        },
      },
    };

    const issues = [];
    root.querySelectorAll('*').forEach(/** Visit each entry while preparing run dom checks. */ node => {
      Object.entries(domRules).forEach(/** Apply check and node.closest to this entry. */ ([rule, { label, check }]) => {
        try {
          if (!check(node)) return;
          const canvasId = node.dataset?.elementId || node.closest('[data-element-id]')?.dataset?.elementId;
          const stateEl = canvasId ? State.getElement(canvasId) : null;
          issues.push({
            rule,
            label,
            el: stateEl || { id: canvasId || `dom-${rule}`, label: node.tagName.toLowerCase(), type: 'dom' },
            domNode: node,
            fix: null,
          });
        } catch (_) { /* skip */ }
      });
    });
    return issues;
  }

  /** Compute highlight dom issues. */
  function highlightDomIssues(root) {
    runDomChecks(root).forEach(/** Update domNode.dataset.a11y from runDomChecks. */ ({ domNode, rule }) => {
      if (domNode) domNode.dataset.a11y = rule;
    });
  }

  /** Clear dom highlights. */
  function clearDomHighlights(root) {
    root = root || document.getElementById('canvas-preview') || document.getElementById('canvas-surface') || document.body;
    root.querySelectorAll('[data-a11y]').forEach(/** Visit each entry while preparing clear dom highlights. */ el => { delete el.dataset.a11y; });
  }

  /** Open a11y panel. */
  function openA11yPanel() {
    const existing = document.getElementById('cf-a11y-panel');
    if (existing) { existing.remove(); return; }

    const issues = _checkCanvasA11y();
    const overlay = document.createElement('div');
    overlay.id = 'cf-a11y-panel';
    overlay.className = 'cf-panel-overlay';
    overlay.innerHTML = `
      <div class="cf-panel" role="dialog" aria-label="Accessibility">
        <div class="cf-panel-header">
          <h2>Accessibility (${issues.length} issue${issues.length === 1 ? '' : 's'})</h2>
          <button type="button" class="cf-panel-close" aria-label="Close">✕</button>
        </div>
        <div class="cf-panel-body">
          ${issues.length ? issues.map(/** Build the formatted text. */ i => `
            <div class="cf-issue-row" data-id="${i.el.id}">
              <strong>${_esc(i.label)}</strong><br>
              <span style="color:#6b7280;">${_esc(i.el.label || i.el.id)} · ${i.el.type}</span>
            </div>`).join('') : `<p style="color:#6b7280;font-size:13px;">No issues detected on the canvas.</p>`}
        </div>
      </div>`;

    document.body.appendChild(overlay);
    overlay.querySelector('.cf-panel-close').addEventListener('click', /** Handle click for overlay.querySelector; run overlay.remove. */ () => overlay.remove());
    overlay.addEventListener('click', /** Handle click for overlay; run overlay.remove. */ e => { if (e.target === overlay) overlay.remove(); });
    overlay.querySelectorAll('.cf-issue-row').forEach(/** Apply row.addEventListener to this entry. */ row => {
      row.addEventListener('click', /** Handle click for row; run overlay.remove. */ () => {
        Canvas?.selectElement?.(row.dataset.id);
        overlay.remove();
      });
    });
  }

  // ── Prototype flows ───────────────────────────────────────────────

  /** Open proto flows panel. */
  function openProtoFlowsPanel() {
    const existing = document.getElementById('cf-proto-panel');
    if (existing) { existing.remove(); return; }

    const links = State.getProtoLinks?.() || [];
    const pages = State.getPages?.() || [];

    const overlay = document.createElement('div');
    overlay.id = 'cf-proto-panel';
    overlay.className = 'cf-panel-overlay';
    overlay.innerHTML = `
      <div class="cf-panel" role="dialog" aria-label="Prototype flows">
        <div class="cf-panel-header">
          <h2>Prototype flows (${links.length})</h2>
          <button type="button" class="cf-panel-close" aria-label="Close">✕</button>
        </div>
        <div class="cf-panel-body">
          ${links.length ? links.map(/** Build the formatted text. */ l => {
            const src = State.getElement(l.sourceId);
            const tgtPage = pages.find(/** Match p.id to l.target page id. */ p => p.id === l.targetPageId);
            return `<div class="cf-issue-row" data-src="${l.sourceId}">
              <strong>${_esc(src?.label || l.sourceId)}</strong>
              <span style="color:#6b7280;"> → ${_esc(tgtPage?.name || l.action || 'link')}</span>
            </div>`;
          }).join('') : `<p style="color:#6b7280;font-size:13px;">No prototype links yet. Use Prototype view to connect elements.</p>`}
        </div>
      </div>`;

    document.body.appendChild(overlay);
    overlay.querySelector('.cf-panel-close').addEventListener('click', /** Handle click for overlay.querySelector; run overlay.remove. */ () => overlay.remove());
    overlay.addEventListener('click', /** Handle click for overlay; run overlay.remove. */ e => { if (e.target === overlay) overlay.remove(); });
    overlay.querySelectorAll('.cf-issue-row').forEach(/** Apply row.addEventListener to this entry. */ row => {
      row.addEventListener('click', /** Handle click for row; run overlay.remove. */ () => {
        Canvas?.selectElement?.(row.dataset.src);
        Panel?.setViewMode?.('proto');
        overlay.remove();
      });
    });
  }

  // ── Component variants ────────────────────────────────────────────

  /** Compute cycle selected variant. */
  function cycleSelectedVariant() {
    const id = State.get('selectedElementId');
    if (!id) { _toast('Select a component instance'); return; }
    const el = State.getElement(id);
    if (!el?.mainId) { _toast('Selected element is not a component instance'); return; }
    const main = State.getElement(el.mainId);
    const variants = main?.variants || [];
    if (!variants.length) { _toast('Main component has no variants'); return; }
    const idx = variants.findIndex(/** Match v.id to el. active variant. */ v => v.id === el._activeVariant);
    const next = variants[(idx + 1) % variants.length];
    Components.applyVariant(id, next.id);
    _toast(`Variant: ${next.name}`);
  }

  // ── Version compare ───────────────────────────────────────────────

  /** Capture summary. */
  function _snapshotSummary(snapshotJson) {
    try {
      const data = typeof snapshotJson === 'string' ? JSON.parse(snapshotJson) : snapshotJson;
      const elements = data.elements || {};
      return { elements, count: Object.keys(elements).length };
    } catch { return null; }
  }

  /** Compute diff snapshots. Returns an object containing added, removed, changed, otherCount, currentCount. */
  function diffSnapshots(_currentSnap, otherSnap) {
    const other = _snapshotSummary(otherSnap);
    if (!other) return { error: 'Invalid snapshot' };

    const live = State.peekElements();
    const otherEls = other.elements;
    const allIds = new Set([...Object.keys(live), ...Object.keys(otherEls)]);

    const added = [];
    const removed = [];
    const changed = [];

    allIds.forEach(/** Collect this entry in removed and added. */ id => {
      const a = live[id];
      const b = otherEls[id];
      if (a && !b) removed.push(id);
      else if (!a && b) added.push(id);
      else if (a && b) {
        const props = ['x', 'y', 'width', 'height', 'fill', 'text', 'label', 'fontSize', 'visible'];
        const diffs = props.filter(/** Exclude matching json.stringify and json.stringify. */ p => JSON.stringify(a[p]) !== JSON.stringify(b[p]));
        if (diffs.length) changed.push({ id, label: a.label || b.label || id, props: diffs });
      }
    });

    return { added, removed, changed, otherCount: other.count, currentCount: Object.keys(live).length };
  }

  /** Show version diff. */
  function showVersionDiff(versionEntry) {
    const snap = versionEntry.snapshot;
    if (!snap) { _toast('No snapshot data'); return; }

    const diff = diffSnapshots(null, snap);
    const overlay = document.createElement('div');
    overlay.className = 'cf-panel-overlay';
    overlay.id = 'cf-diff-panel';
    overlay.innerHTML = `
      <div class="cf-panel" style="width:min(480px,100vw);">
        <div class="cf-panel-header">
          <h2>Compare: ${_esc(versionEntry.label)}</h2>
          <button type="button" class="cf-panel-close">✕</button>
        </div>
        <div class="cf-panel-body" style="font-size:12px;line-height:1.6;">
          <p>Current: <strong>${diff.currentCount}</strong> · Version: <strong>${diff.otherCount}</strong> elements</p>
          ${diff.added.length ? `<p class="cf-diff-added">In version only (${diff.added.length}): ${diff.added.slice(0, 6).map(_esc).join(', ')}</p>` : ''}
          ${diff.removed.length ? `<p class="cf-diff-removed">In current only (${diff.removed.length}): ${diff.removed.slice(0, 6).map(_esc).join(', ')}</p>` : ''}
          ${diff.changed.length ? `<p class="cf-diff-changed">Changed: ${diff.changed.slice(0, 12).map(/** Compute esc. */ c => _esc(c.label)).join(', ')}</p>` : '<p style="color:#6b7280;">No tracked property differences.</p>'}
        </div>
      </div>`;

    document.body.appendChild(overlay);
    overlay.querySelector('.cf-panel-close').addEventListener('click', /** Handle click for overlay.querySelector; run overlay.remove. */ () => overlay.remove());
    overlay.addEventListener('click', /** Handle click for overlay; run overlay.remove. */ e => { if (e.target === overlay) overlay.remove(); });
  }

  // ── Import ────────────────────────────────────────────────────────

  /** Compute pick file. */
  function _pickFile(accept, onLoad) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.cssText = 'position:absolute;left:-9999px;opacity:0;';
    document.body.appendChild(input);
    input.addEventListener('change', /** Handle change for input; run document.body.removeChild and FileReader. */ () => {
      const file = input.files[0];
      document.body.removeChild(input);
      if (!file) return;
      const reader = new FileReader();
      reader.onload = /** Compute reader.onload. Returns the result of onLoad. */ e => onLoad(e.target.result, file.name);
      reader.readAsText(file);
    });
    input.click();
  }

  /** Compute new id. */
  function _newId() {
    return 'el-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
  }

  /** Compute more color. */
  function _moreColor(fill) {
    if (!fill || fill.type !== 'SOLID' || !fill.color) return '#E5E7EB';
    const { r, g, b, a = 1 } = fill.color;
    if (a < 1) return `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;
    return '#' + [r, g, b].map(/** Compute pad start. */ c => Math.round(c * 255).toString(16).padStart(2, '0')).join('');
  }

  /** Compute more stroke. Returns an object containing color, width. */
  function _moreStroke(node) {
    const stroke = (node.strokes || []).find(/** Exclude s.visible against false and check s.type against SOLID. */ s => s.visible !== false && s.type === 'SOLID');
    if (!stroke) return null;
    return { color: _moreColor(stroke), width: node.strokeWeight || 1 };
  }

  /** Compute more to elements. */
  function _moreToElements(node, ox, oy, out, order) {
    if (!node || node.visible === false) return;
    if (node.type === 'GROUP' || node.type === 'BOOLEAN_OPERATION') {
      (node.children || []).forEach(/** Apply _moreToElements to this entry. */ c => _moreToElements(c, ox, oy, out, order));
      return;
    }
    const box = node.absoluteBoundingBox;
    if (!box) {
      (node.children || []).forEach(/** Apply _moreToElements to this entry. */ c => _moreToElements(c, ox, oy, out, order));
      return;
    }

    const id = _newId();
    const solid = (node.fills || []).find(/** Exclude f.visible against false and check f.type against SOLID. */ f => f.visible !== false && f.type === 'SOLID');
    const stroke = _moreStroke(node);
    let type = 'rect';
    const extra = {};
    if (node.type === 'TEXT') {
      type = 'text';
      extra.text = node.characters || '';
      extra.fontSize = node.style?.fontSize || 14;
      extra.fontWeight = node.style?.fontWeight || 400;
      extra.textColor = _moreColor(solid);
      extra.textAlign = (node.style?.textAlignHorizontal || 'LEFT').toLowerCase();
    } else if (node.type === 'INSTANCE') {
      type = 'component';
      if (node.componentId) extra.componentId = node.componentId;
    } else if (node.type === 'FRAME' || node.type === 'COMPONENT') {
      type = 'frame';
      extra.clipContent = node.clipsContent !== false;
    } else if (node.type === 'ELLIPSE') {
      type = 'ellipse';
    } else if (node.type === 'LINE') {
      type = 'pen';
      extra.points = [{ x: 0, y: 0 }, { x: Math.round(box.width), y: Math.round(box.height) }];
      extra.penClosed = false;
    }

    const fillColor = _moreColor(solid);
    out[id] = {
      id, type, label: node.name || node.type,
      x: Math.round(box.x - ox), y: Math.round(box.y - oy),
      width: Math.max(1, Math.round(box.width)), height: Math.max(1, Math.round(box.height)),
      fill: type === 'pen' ? 'transparent' : fillColor,
      borderRadius: node.cornerRadius || 0,
      opacity: Math.round((node.opacity == null ? 1 : node.opacity) * 100),
      ...extra,
    };
    if (stroke && type !== 'pen') {
      out[id].borderColor = stroke.color;
      out[id].borderWidth = stroke.width;
    }
    order.push(id);

    const childOx = ['FRAME', 'COMPONENT', 'INSTANCE'].includes(node.type) ? box.x : ox;
    const childOy = ['FRAME', 'COMPONENT', 'INSTANCE'].includes(node.type) ? box.y : oy;
    (node.children || []).forEach(/** Apply _moreToElements to this entry. */ c => _moreToElements(c, childOx, childOy, out, order));
  }

  /** Compute ai generate layout. */
  async function aiGenerateLayout() {
    const brief = await MoreDialog.prompt('Describe the layout to generate', 'Hero with nav, headline, subtext, and primary CTA button');
    if (!brief || !brief.trim()) return;
    if (!globalThis.AI || !AI.generateLayout) {
      _toast('AI layout requires the AI module');
      return;
    }
    try {
      _toast('Generating layout…');
      if (globalThis.AICanvasAgent) { const result = await AICanvasAgent.execute('Create an original editable layout: ' + brief.trim(), { history: AI.conversationMessages ? AI.conversationMessages(brief.trim()) : [] }); _toast(result.message); return; }
      const elements = await AI.generateLayout(brief.trim());
      if (!elements || !elements.length) { _toast('No layout returned'); return; }
      State.pushHistory?.();
      let n = 0;
      elements.forEach(/** Apply State.addElement and Number to this entry. */ el => {
        try {
          State.addElement({
            type: el.type || 'rect',
            label: el.label || 'Block',
            x: Number(el.x) || 0,
            y: Number(el.y) || 0,
            width: Number(el.width) || 120,
            height: Number(el.height) || 48,
            fill: el.fill || '#E5E7EB',
            borderRadius: Number(el.borderRadius) || 0,
            text: el.text || '',
            fontSize: Number(el.fontSize) || 14,
            textColor: el.textColor || '#111827',
          });
          n++;
        } catch (_) {}
      });
      Canvas?.renderAll?.();
      Panel?.rebuildLayers?.();
      _toast(`Placed ${n} elements from AI layout`);
    } catch (err) {
      _toast(err.message || 'AI layout failed', true);
    }
  }

  /** Import figma file. */
  function importFigmaFile() {
    _pickFile('.json,application/json', /** Complete _pickFile; run _toast and _figmaToElements. */ raw => {
      let json;
      try { json = JSON.parse(raw); } catch { _toast('Invalid JSON'); return; }
      const doc = json.document || json;
      const root = doc.children?.[0] || doc;
      const box = root.absoluteBoundingBox || { x: 0, y: 0 };
      const elements = {};
      const layerOrder = [];
      State.pushHistory?.();
      if (root.children) root.children.forEach(/** Apply _moreToElements to this entry. */ c => _moreToElements(c, box.x, box.y, elements, layerOrder));
      else _figmaToElements(root, box.x, box.y, elements, layerOrder);
      Object.values(elements).forEach(/** Apply State.addElement to this entry. */ el => State.addElement(el));
      State.set('layerOrder', [...State.getLayerOrder(), ...layerOrder]);
      Canvas?.renderAll?.();
      Panel?.rebuildLayers?.();
      _toast(`Imported ${layerOrder.length} layers from Figma JSON`);
    });
  }

  /** Import tokens. */
  function importTokens(data) {
    let tokens;
    if (typeof data === 'string') {
      try { tokens = JSON.parse(data); } catch { _toast('Invalid token JSON'); return false; }
    } else tokens = data;
    const merged = tokens.tokens || tokens;
    if (!merged || typeof merged !== 'object') { _toast('No tokens object found'); return false; }
    const current = State.get('tokens') || {};
    const next = { ...current };
    Object.keys(merged).forEach(/** Update next.cat from Object.keys. */ cat => {
      if (typeof merged[cat] === 'object') next[cat] = { ...(next[cat] || {}), ...merged[cat] };
    });
    State.set('tokens', next);
    State.markDirty?.();
    _toast('Design tokens imported');
    return true;
  }

  /** Import tokens file. */
  function importTokensFile() {
    _pickFile('.json,application/json', /** Complete _pickFile; import tokens. */ raw => importTokens(raw));
  }

  // ── Collab conflicts ──────────────────────────────────────────────

  /** Hash element. Returns the result of map.join. */
  function _hashElement(el) {
    if (!el) return '';
    return ['x', 'y', 'width', 'height', 'fill', 'text', 'label', 'visible', 'rotation']
      .map(/** Compute stringify. */ k => JSON.stringify(el[k])).join('|');
  }

  /** Refresh fingerprints. */
  function refreshFingerprints() {
    Object.entries(State.peekElements()).forEach(/** Update _elementHashes.id from Object.entries. */ ([id, el]) => {
      _elementHashes[id] = _hashElement(el);
    });
  }

  /** Check patch conflicts. Returns conflicts. */
  function checkPatchConflicts(patch) {
    const conflicts = [];
    (patch.updated || []).forEach(/** Apply State.getElement and _hashElement to this entry. */ ({ id, props }) => {
      const local = State.getElement(id);
      if (!local) return;
      const saved = _elementHashes[id];
      const current = _hashElement(local);
      if (saved && saved !== current) {
        const remote = _hashElement({ ...local, ...props });
        if (remote !== current) conflicts.push({ id, label: local.label || id });
      }
    });
    return conflicts;
  }

  /** Apply patch with conflict guard. */
  function applyPatchWithConflictGuard(patch) {
    const conflicts = checkPatchConflicts(patch);
    if (!conflicts.length) return true;
    _showConflictBanner(conflicts, patch);
    return false;
  }

  /** Show conflict banner. */
  function _showConflictBanner(conflicts, patch) {
    if (!_conflictBanner) {
      _conflictBanner = document.createElement('div');
      _conflictBanner.id = 'collab-conflict-banner';
      document.body.appendChild(_conflictBanner);
    }
    _conflictBanner.className = 'visible';
    _conflictBanner.innerHTML = `
      <span>⚠ ${conflicts.length} edit conflict${conflicts.length > 1 ? 's' : ''}</span>
      <button type="button" data-action="theirs">Use theirs</button>
      <button type="button" data-action="mine">Keep mine</button>
      <button type="button" data-action="dismiss">Dismiss</button>`;

    _conflictBanner.querySelector('[data-action="theirs"]').onclick = /** Compute conflict banner.query selector.onclick. */ () => {
      _conflictBanner.className = '';
      if (typeof Sync !== 'undefined' && Sync._forceApplyPatch) Sync._forceApplyPatch(patch);
      refreshFingerprints();
    };
    _conflictBanner.querySelector('[data-action="mine"]').onclick = /** Compute conflict banner.query selector.onclick. */ () => {
      _conflictBanner.className = '';
      refreshFingerprints();
      _toast('Kept your local changes');
    };
    _conflictBanner.querySelector('[data-action="dismiss"]').onclick = /** Compute conflict banner.query selector.onclick. */ () => { _conflictBanner.className = ''; };
  }

  /** Build extended sync state. Returns an object containing pages, activePageId, variables, variableCollections, textStyles, protoLinks. */
  function buildExtendedSyncState(base) {
    return {
      ...base,
      pages: State.getPages?.() ? JSON.parse(JSON.stringify(State.getPages())) : undefined,
      activePageId: State.getActivePageId?.(),
      variables: State.get('variables'),
      variableCollections: State.get('variableCollections'),
      textStyles: State.get('textStyles'),
      protoLinks: State.getProtoLinks?.() || [],
      breakpoints: getBreakpoints(),
      activeBreakpointId: getActiveBreakpointId(),
      autoResponsive: isAutoFitEnabled(),
    };
  }

  /** Apply extended sync state. */
  function applyExtendedSyncState(data) {
    if (data.variables) State.set('variables', data.variables);
    if (data.variableCollections) State.set('variableCollections', data.variableCollections);
    if (data.textStyles) State.set('textStyles', data.textStyles);
    if (data.breakpoints) State.set('breakpoints', data.breakpoints);
    if (data.activeBreakpointId) State.set('activeBreakpointId', data.activeBreakpointId);
    if (data.autoResponsive !== undefined) {
      State.set('autoResponsive', !!data.autoResponsive);
      invalidateAutoLayout();
    }
    if (Array.isArray(data.protoLinks) && State.setProtoLinks) State.setProtoLinks(data.protoLinks);
  }


  // ── Polish phase (formerly canvas-polish.js) ──
  const CMD_RECENT_KEY = 'more_cmd_recent_v1';
  const TRACK_PROPS = ['x', 'y', 'width', 'height', 'fill', 'text', 'label', 'fontSize', 'visible', 'textColor'];

  // ── Breakpoints: override badges + copy ───────────────────────────

  /** Compute count overrides. Returns length from Object.values.filter. */
  function countOverrides(bpId) {
    return Object.values(State.peekElements()).filter(/** Select el.responsive and select el.responsive.bp id. */ el => el.responsive && Object.keys(el.responsive[bpId]||{}).length).length;
  }

  /** Copy breakpoint overrides. */
  function copyBreakpointOverrides(fromId, toId) {
    if (fromId === toId) return;
    State.pushHistory?.();
    Object.values(State.peekElements()).forEach(/** Update responsive.toId from Object.values. */ el => {
      const src = el.responsive?.[fromId];
      if (!src) return;
      const responsive = JSON.parse(JSON.stringify(el.responsive || {}));
      responsive[toId] = JSON.parse(JSON.stringify(src));
      if (State.updateElementSilent) {
        State.updateElementSilent(el.id, { responsive });
      } else {
        State.updateElement(el.id, { responsive });
      }
    });
    State.notifyElements?.();
    _toast(`Copied ${fromId} overrides → ${toId}`);
    _refreshBreakpointBar();
  }

  /** Refresh breakpoint bar. */
  function _refreshBreakpointBar() {
    const bar = document.getElementById('breakpoint-bar');
    if (!bar) return;
    const active = getActiveBreakpointId();
    const autoBtn = document.getElementById('bp-auto-fit');
    if (autoBtn) {
      const on = isAutoFitEnabled();
      const live = _isLiveHtmlPage();
      autoBtn.textContent = live ? 'Auto-fit: CSS' : (on ? 'Auto-fit: On' : 'Auto-fit: Off');
      autoBtn.classList.toggle('active', on && !live);
      autoBtn.disabled = live;
      autoBtn.title = live
        ? 'This page is live HTML — its own media queries handle breakpoints'
        : on
          ? 'Tablet and mobile are re-flowed from the desktop layout. Click to turn off.'
          : 'Breakpoints keep desktop coordinates. Click to auto-fit.';
    }
    bar.querySelectorAll('.bp-chip').forEach(/** Update badge.textContent, span.className, span.textContent from bar.querySelectorAll. */ chip => {
      const n = countOverrides(chip.dataset.bp);
      const badge = chip.querySelector('.bp-override-count');
      if (badge) badge.textContent = n ? String(n) : '';
      else if (n) {
        const span = document.createElement('span');
        span.className = 'bp-override-count';
        span.textContent = String(n);
        chip.appendChild(span);
      }
      chip.classList.toggle('has-overrides', n > 0);
      chip.classList.toggle('active', chip.dataset.bp === active);
    });
  }

  /** Compute enhance breakpoint bar. */
  function enhanceBreakpointBar() {
    const bar = document.getElementById('breakpoint-bar');
    if (!bar || bar.dataset.polish) return;
    bar.dataset.polish = '1';

    const tools = document.createElement('div');
    tools.className = 'bp-tools';
    tools.innerHTML = `
      <button type="button" class="bp-tool-btn" id="bp-auto-fit" title="Re-flow tablet and mobile from the desktop layout">Auto-fit: On</button>
      <button type="button" class="bp-tool-btn" id="bp-reset-auto" title="Drop this element's breakpoint overrides and follow auto-fit">Reset to auto</button>
      <button type="button" class="bp-tool-btn" id="bp-copy-overrides" title="Copy desktop overrides to active breakpoint">Copy desktop → active</button>
      <button type="button" class="bp-tool-btn" id="bp-show-overrides" title="Select elements with overrides">Show overrides</button>`;
    bar.appendChild(tools);

    document.getElementById('bp-auto-fit')?.addEventListener('click', /** Handle click for document.getElementById; run setAutoFit and isAutoFitEnabled. */ () => {
      setAutoFit(!isAutoFitEnabled());
    });

    document.getElementById('bp-reset-auto')?.addEventListener('click', /** Handle click for document.getElementById; run resetToAuto. */ () => resetToAuto());

    document.getElementById('bp-copy-overrides')?.addEventListener('click', /** Handle click for document.getElementById; run CanvasFeatures.getActiveBreakpointId and _toast. */ () => {
      const to = CanvasFeatures.getActiveBreakpointId();
      if (to === 'desktop') { _toast('Switch to tablet or mobile first'); return; }
      copyBreakpointOverrides('desktop', to);
    });

    document.getElementById('bp-show-overrides')?.addEventListener('click', /** Handle click for document.getElementById; run CanvasFeatures.getActiveBreakpointId and State.peekElements. */ () => {
      const bp = CanvasFeatures.getActiveBreakpointId();
      const ids = Object.values(State.peekElements())
        .filter(/** Select el.responsive.bp. */ el => el.responsive?.[bp])
        .map(/** Select el.id. */ el => el.id);
      if (!ids.length) { _toast('No overrides on this breakpoint'); return; }
      State.set('selectedElementIds', ids);
      State.set('selectedElementId', ids[0]);
      Canvas?.selectElement?.(ids[0]);
      _toast(`${ids.length} element(s) with overrides`);
    });

    if (State.subscribe) State.subscribe('elements', /** Complete State.subscribe; refresh breakpoint bar. */ () => _refreshBreakpointBar());
    _refreshBreakpointBar();
  }

  // ── Import preview + smarter parsers ──────────────────────────────

  /** Show import preview. */
  function showImportPreview(title, elements, layerOrder, onConfirm) {
    const ids = layerOrder || Object.keys(elements);
    const overlay = document.createElement('div');
    overlay.className = 'cf-panel-overlay';
    overlay.id = 'cf-import-preview';
    overlay.innerHTML = `
      <div class="cf-panel" style="width:min(520px,96vw);">
        <div class="cf-panel-header">
          <h2>${_esc(title)}</h2>
          <button type="button" class="cf-panel-close">✕</button>
        </div>
        <div class="cf-panel-body">
          <p style="font-size:13px;margin-bottom:10px;"><strong>${ids.length}</strong> layers will be added to the canvas.</p>
          <div style="max-height:240px;overflow:auto;border:1px solid var(--border-subtle,#e5e7eb);border-radius:8px;padding:8px;font-size:12px;">
            ${ids.slice(0, 40).map(/** Build the formatted text. */ id => {
              const el = elements[id];
              return `<div style="padding:4px 0;border-bottom:1px solid #f3f4f6;display:flex;gap:8px;">
                <span style="color:#6b7280;width:52px;">${_esc(el?.type)}</span>
                <span style="flex:1;">${_esc(el?.label || id)}</span>
                <span style="color:#9ca3af;">${el?.width || '—'}×${el?.height || '—'}</span>
              </div>`;
            }).join('')}${ids.length > 40 ? `<p style="color:#9ca3af;margin-top:8px;">…and ${ids.length - 40} more</p>` : ''}
          </div>
          <div style="display:flex;gap:8px;margin-top:14px;">
            <button type="button" class="bp-tool-btn" id="import-preview-cancel" style="flex:1;">Cancel</button>
            <button type="button" class="bp-tool-btn" id="import-preview-confirm" style="flex:1;background:var(--accent,#1a56db);color:#fff;border-color:var(--accent,#1a56db);">Import</button>
          </div>
        </div>
      </div>`;

    document.body.appendChild(overlay);
    const close = /** Close the supplied value. Returns the result of overlay.remove. */ () => overlay.remove();
    overlay.querySelector('.cf-panel-close').addEventListener('click', close);
    overlay.querySelector('#import-preview-cancel').addEventListener('click', close);
    overlay.querySelector('#import-preview-confirm').addEventListener('click', /** Handle click for overlay.querySelector; run close. */ () => {
      close();
      onConfirm?.();
    });
    overlay.addEventListener('click', /** Handle click for overlay; run close. */ e => { if (e.target === overlay) close(); });
  }

  /** Parse html smart. Returns an object containing elements, layerOrder. */
  function parseHtmlSmart(html) {
    if (typeof moreHtmlImport !== 'undefined' && moreHtmlImport.parseHtmlSmart) {
      return moreHtmlImport.parseHtmlSmart(html);
    }
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const elements = {};
    const layerOrder = [];
    let yOff = 24;

    /** Compute style map. Returns out. */
    function _styleMap(node) {
      const style = node.getAttribute('style') || '';
      const out = {};
      style.split(';').forEach(/** Update out.k from style.split. */ part => {
        const [k, v] = part.split(':').map(/** Trim the supplied value. */ s => s?.trim());
        if (k && v) out[k] = v;
      });
      return out;
    }

    /** Compute tag font. */
    function _tagFont(tag) {
      return { h1: 32, h2: 24, h3: 20, h4: 18, h5: 16, h6: 14 }[tag] || 14;
    }

    /** Walk node and depth and parent flex. Returns id. */
    function walk(node, depth, parentFlex) {
      if (node.nodeType !== 1) return null;
      const tag = node.tagName.toLowerCase();
      if (['script', 'style', 'link', 'meta', 'head', 'noscript'].includes(tag)) return null;

      const id = 'el-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      const st = _styleMap(node);
      const display = st.display || (tag === 'flex' ? 'flex' : '');
      const isFlex = display.includes('flex') || ['flex', 'section', 'nav', 'header', 'footer', 'main'].includes(tag);
      const x = 24 + depth * 20;
      const y = yOff;
      const text = Array.from(node.childNodes).filter(/** Check n.node type against 3. */ n => n.nodeType === 3).map(/** Trim the supplied value. */ n => n.textContent.trim()).join(' ').trim();
      const childEls = Array.from(node.children).map(/** Walk the supplied value. */ c => walk(c, depth + 1, isFlex)).filter(Boolean);

      let el;
      if (tag === 'img') {
        el = { id, type: 'image', label: node.alt || 'Image', x, y, width: 280, height: 180, src: node.getAttribute('src'), fill: '#E5E7EB', alt: node.alt || '' };
        yOff += 190;
      } else if (text && (!node.children.length || /^h[1-6]$|p|span|a|button|label|li/.test(tag))) {
        const fs = st['font-size'] ? parseFloat(st['font-size']) : _tagFont(tag);
        el = {
          id, type: 'text', label: (text.slice(0, 28) || tag),
          x, y, width: Math.min(480, Math.max(100, text.length * (fs * 0.55))), height: 'auto',
          text, fontSize: fs, fontWeight: /^h[1-3]/.test(tag) ? 700 : 400,
          textColor: st.color || '#111827', fill: 'transparent',
          semanticTag: /^h[1-6]$/.test(tag) ? tag : null,
        };
        yOff += Math.max(48, fs * 2);
      } else {
        const h = Math.max(72, 40 + childEls.length * 36);
        el = {
          id, type: isFlex || ['section', 'main', 'article'].includes(tag) ? 'frame' : 'rect',
          label: (node.className && String(node.className).slice(0, 24)) || tag,
          x, y, width: parentFlex ? 320 : 360, height: h,
          fill: st['background-color'] || st.background || '#F3F4F6',
          borderRadius: st['border-radius'] ? parseFloat(st['border-radius']) : 8,
          autoLayout: isFlex ? { enabled: true, direction: st['flex-direction'] === 'column' ? 'column' : 'row', gap: 12, padding: { top: 16, right: 16, bottom: 16, left: 16 } } : null,
        };
        yOff += h + 16;
      }

      elements[id] = el;
      layerOrder.push(id);
      return id;
    }

    Array.from(doc.body.children).forEach(/** Apply walk to this entry. */ c => walk(c, 0, false));
    return { elements, layerOrder };
  }

  /** Apply import. */
  function applyImport(elements, layerOrder) {
    State.pushHistory?.();
    Object.values(elements).forEach(/** Apply State.addElement to this entry. */ el => State.addElement(el));
    State.set('layerOrder', [...State.getLayerOrder(), ...layerOrder.filter(/** Exclude state.get layer order.includes. */ id => !State.getLayerOrder().includes(id))]);
    Canvas?.renderAll?.();
    Panel?.rebuildLayers?.();
  }

  /** Single entry for toolbar, command palette, and programmatic HTML import. */
  async function importHtmlContent(html) {
    if (typeof moreHtmlImport !== 'undefined') {
      return moreHtmlImport.importHtml(html);
    }
    _toast('HTML import unavailable');
    return { ok: false };
  }

  /** Import html file. */
  function importHtmlFile() {
    if (typeof moreHtmlImport !== 'undefined') {
      moreHtmlImport.pickHtmlFile();
      return;
    }
    _pickFile('.html,.htm,text/html', /** Complete _pickFile; import html content. */ raw => importHtmlContent(raw));
  }

  /** Compute patch import. */
  function patchImport() {
    if (!window.CanvasFeatures) return;

    const origFigma = CanvasFeatures.importFigmaFile.bind(CanvasFeatures);
    CanvasFeatures.importFigmaFile = /** Compute canvas features.import figma file. */ function () {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.style.cssText = 'position:absolute;left:-9999px;opacity:0;';
      document.body.appendChild(input);
      input.addEventListener('change', /** Handle change for input; run document.body.removeChild and FileReader. */ () => {
        const file = input.files[0];
        document.body.removeChild(input);
        if (!file) return;
        const reader = new FileReader();
        reader.onload = /** Compute reader.onload. */ e => {
          try {
            const json = JSON.parse(e.target.result);
            const doc = json.document || json;
            const root = doc.children?.[0] || doc;
            const box = root.absoluteBoundingBox || { x: 0, y: 0 };
            const elements = {};
            const layerOrder = [];
            const walk = /** Walk node and ox and oy. */ (node, ox, oy) => {
              if (!node || node.visible === false) return;
              const b = node.absoluteBoundingBox;
              if (!b) { (node.children || []).forEach(/** Apply walk to this entry. */ c => walk(c, ox, oy)); return; }
              const id = 'el-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
              elements[id] = { id, type: node.type === 'TEXT' ? 'text' : 'rect', label: node.name || node.type, x: Math.round(b.x - ox), y: Math.round(b.y - oy), width: Math.round(b.width), height: Math.round(b.height), fill: '#E5E7EB' };
              layerOrder.push(id);
              (node.children || []).forEach(/** Apply walk to this entry. */ c => walk(c, ox, oy));
            };
            if (root.children) root.children.forEach(/** Apply walk to this entry. */ c => walk(c, box.x, box.y));
            else walk(root, box.x, box.y);
            if (!layerOrder.length) { origFigma(); return; }
            showImportPreview('Import Figma JSON', elements, layerOrder, /** Complete showImportPreview; run applyImport and _toast. */ () => {
              applyImport(elements, layerOrder);
              _toast(`Imported ${layerOrder.length} layers`);
            });
          } catch { origFigma(); }
        };
        reader.readAsText(file);
      });
      input.click();
    };
  }

  // ── Full snapshot diff + side-by-side compare ─────────────────────

  /** Compute diff full snapshot. Returns an object containing tokensChanged, protoLinksChanged, pagesChanged, snapElements. */
  function diffFullSnapshot(snapshotJson) {
    const data = typeof snapshotJson === 'string' ? JSON.parse(snapshotJson) : snapshotJson;
    const base = CanvasFeatures?.diffSnapshots?.(null, data) || {};
    const liveTokens = JSON.stringify(State.get('tokens') || {});
    const snapTokens = JSON.stringify(data.tokens || {});
    const liveLinks = State.getProtoLinks?.() || [];
    const snapLinks = data.protoLinks || [];
    const livePages = State.getPages?.() || [];
    const snapPages = data.pages || [];
    return {
      ...base,
      tokensChanged: liveTokens !== snapTokens,
      protoLinksChanged: JSON.stringify(liveLinks) !== JSON.stringify(snapLinks),
      pagesChanged: JSON.stringify(livePages.map(/** Select p.name. */ p => p.name)) !== JSON.stringify(snapPages.map(/** Select p.name. */ p => p.name)),
      snapElements: data.elements || {},
    };
  }

  /** Compute mini canvas html. */
  function _miniCanvasHtml(elements, ids, title) {
    const maxW = 200;
    const fw = State.get('frameWidth') || 1440;
    const scale = maxW / fw;
    const items = (ids || Object.keys(elements)).slice(0, 30).map(/** Build the formatted text. */ id => {
      const el = elements[id];
      if (!el) return '';
      const w = Math.max(4, (el.width || 40) * scale);
      const h = Math.max(4, (typeof el.height === 'number' ? el.height : 40) * scale);
      const x = (el.x || 0) * scale;
      const y = (el.y || 0) * scale;
      const bg = el.fill && el.fill.startsWith('#') ? el.fill : '#dbeafe';
      return `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${bg};border-radius:2px;opacity:0.85;" title="${_esc(el.label)}"></div>`;
    }).join('');
    return `<div style="flex:1;min-width:0;"><div style="font-size:11px;font-weight:600;margin-bottom:6px;">${_esc(title)}</div>
      <div style="position:relative;width:100%;height:140px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">${items || '<span style="padding:8px;font-size:11px;color:#9ca3af;">Empty</span>'}</div></div>`;
  }

  /** Compute patch version diff. */
  function patchVersionDiff() {
    if (!window.CanvasFeatures) return;
    CanvasFeatures.showVersionDiff = /** Compute canvas features.show version diff. */ function (versionEntry) {
      const snap = versionEntry.snapshot;
      if (!snap) { _toast('No snapshot data'); return; }
      const diff = diffFullSnapshot(snap);
      let snapData;
      try { snapData = JSON.parse(snap); } catch { snapData = {}; }

      const overlay = document.createElement('div');
      overlay.className = 'cf-panel-overlay';
      overlay.innerHTML = `
        <div class="cf-panel" style="width:min(720px,96vw);">
          <div class="cf-panel-header">
            <h2>Compare: ${_esc(versionEntry.label)}</h2>
            <button type="button" class="cf-panel-close">✕</button>
          </div>
          <div class="cf-panel-body" style="font-size:12px;">
            <div style="display:flex;gap:12px;margin-bottom:14px;">
              ${_miniCanvasHtml(State.peekElements(), State.getLayerOrder(), 'Current (' + diff.currentCount + ')')}
              ${_miniCanvasHtml(diff.snapElements, Object.keys(diff.snapElements), 'Version (' + diff.otherCount + ')')}
            </div>
            <ul style="line-height:1.8;padding-left:18px;">
              <li class="${diff.added?.length ? 'cf-diff-added' : ''}">Added in version: ${diff.added?.length || 0}</li>
              <li class="${diff.removed?.length ? 'cf-diff-removed' : ''}">Removed since version: ${diff.removed?.length || 0}</li>
              <li class="${diff.changed?.length ? 'cf-diff-changed' : ''}">Changed elements: ${diff.changed?.length || 0}</li>
              <li>Tokens ${diff.tokensChanged ? '<span class="cf-diff-changed">changed</span>' : 'unchanged'}</li>
              <li>Prototype links ${diff.protoLinksChanged ? '<span class="cf-diff-changed">changed</span>' : 'unchanged'}</li>
              <li>Pages ${diff.pagesChanged ? '<span class="cf-diff-changed">changed</span>' : 'unchanged'}</li>
            </ul>
            ${diff.changed?.length ? `<div style="margin-top:10px;max-height:120px;overflow:auto;"><strong>Property changes</strong><ul style="padding-left:16px;margin-top:4px;">
              ${diff.changed.slice(0, 15).map(/** Build the formatted text. */ c => `<li>${_esc(c.label)}: ${c.props.join(', ')}</li>`).join('')}
            </ul></div>` : ''}
          </div>
        </div>`;
      document.body.appendChild(overlay);
      overlay.querySelector('.cf-panel-close').addEventListener('click', /** Handle click for overlay.querySelector; run overlay.remove. */ () => overlay.remove());
      overlay.addEventListener('click', /** Handle click for overlay; run overlay.remove. */ e => { if (e.target === overlay) overlay.remove(); });
    };
  }

  // ── A11y: WCAG contrast + fixes ───────────────────────────────────

  /** Parse color. Returns an object containing r, g, b. */
  function _parseColor(c) {
    c = String(c || '#111827').trim();
    if (c.startsWith('#')) {
      let h = c.slice(1);
      if (h.length === 3) h = h.split('').map(/** Combine x and x. */ x => x + x).join('');
      const n = parseInt(h, 16);
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    }
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (m) {
      const p = m[1].split(',').map(/** Parse float. */ x => parseFloat(x.trim()));
      return { r: p[0], g: p[1], b: p[2] };
    }
    return { r: 17, g: 24, b: 39 };
  }

  /** Compute luminance. */
  function _luminance({ r, g, b }) {
    const f = /** Compute f. Returns the value selected by the condition. */ v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }

  /** Compute contrast ratio. */
  function contrastRatio(fg, bg) {
    const L1 = _luminance(_parseColor(fg));
    const L2 = _luminance(_parseColor(bg));
    const lighter = Math.max(L1, L2);
    const darker = Math.min(L1, L2);
    return (lighter + 0.05) / (darker + 0.05);
  }

  /** Check canvas a11y full. Returns issues. */
  function checkCanvasA11yFull() {
    const issues = [];
    const headings = [];

    Object.values(State.peekElements()).forEach(/** Apply Components.resolve and contrastRatio to this entry. */ el => {
      const r = typeof Components !== 'undefined' ? Components.resolve(el) : el;
      if (r.type === 'image' && !r.alt && !r.label) {
        issues.push({ rule: 'missingAlt', label: 'Image missing alt text', el: r, fix: 'alt' });
      }
      if (r.type === 'text') {
        const fg = r.textColor || '#111827';
        const bg = r.fill === 'transparent' ? '#ffffff' : (r.fill || '#ffffff');
        const ratio = contrastRatio(fg, bg);
        if (ratio < 4.5 && r.text) {
          issues.push({ rule: 'contrast', label: `Low contrast (${ratio.toFixed(1)}:1)`, el: r, fix: 'contrast' });
        }
        if ((r.fontSize || 14) < 12) {
          issues.push({ rule: 'smallText', label: 'Text under 12px', el: r, fix: 'fontSize' });
        }
        if (r.semanticTag || /^h[1-6]$/i.test(r.label)) {
          const level = parseInt((r.semanticTag || r.label).replace(/\D/g, ''), 10) || 2;
          headings.push({ level, el: r });
        }
      }
      if ((r.type === 'rect' || r.type === 'frame') && /button|btn/i.test(r.label || '')) {
        const w = r.width || 0;
        const h = typeof r.height === 'number' ? r.height : 40;
        if (w < 44 || h < 44) issues.push({ rule: 'tap', label: 'Tap target under 44px', el: r, fix: 'size' });
      }
    });

    headings.sort(/** Compare a.level with b.level. */ (a, b) => a.level - b.level);
    for (let i = 1; i < headings.length; i++) {
      if (headings[i].level > headings[i - 1].level + 1) {
        issues.push({
          rule: 'headingSkip',
          label: `Heading level skips (${headings[i - 1].level} → ${headings[i].level})`,
          el: headings[i].el,
          fix: null,
        });
      }
    }

    if (typeof runDomChecks === 'function') {
      issues.push(...runDomChecks());
    }

    return issues;
  }

  /** Apply a11y fix. */
  function applyA11yFix(issue) {
    State.pushHistory?.();
    const id = issue.el.id;
    switch (issue.fix) {
      case 'alt':
        State.updateElement(id, { alt: issue.el.label || 'Image', label: issue.el.label || 'Image' });
        break;
      case 'contrast':
        State.updateElement(id, { textColor: '#111827', fill: '#ffffff' });
        break;
      case 'fontSize':
        State.updateElement(id, { fontSize: 14 });
        break;
      case 'size':
        State.updateElement(id, { width: Math.max(issue.el.width || 44, 44), height: Math.max(typeof issue.el.height === 'number' ? issue.el.height : 44, 44) });
        break;
      default:
        return false;
    }
    Canvas?.renderElement?.(State.getElement(id));
    return true;
  }

  /** Compute patch a11y. */
  function patchA11y() {
    if (!window.A11yChecker) return;
    A11yChecker.run = checkCanvasA11yFull;
    A11yChecker.count = /** Compute a11y checker.count. Returns length from checkCanvasA11yFull. */ () => checkCanvasA11yFull().length;
    A11yChecker.open = /** Compute a11y checker.open. */ function () {
      const issues = checkCanvasA11yFull();
      const overlay = document.createElement('div');
      overlay.id = 'cf-a11y-panel';
      overlay.className = 'cf-panel-overlay';
      overlay.innerHTML = `
        <div class="cf-panel" role="dialog">
          <div class="cf-panel-header">
            <h2>Accessibility (${issues.length})</h2>
            <button type="button" class="cf-panel-close">✕</button>
          </div>
          <div class="cf-panel-body">
            ${issues.length ? issues.map(/** Build the formatted text. */ (i, idx) => `
              <div class="cf-issue-row" data-idx="${idx}">
                <div style="display:flex;justify-content:space-between;gap:8px;">
                  <div><strong>${_esc(i.label)}</strong><br><span style="color:#6b7280;font-size:11px;">${_esc(i.el.label)} · ${i.el.type}</span></div>
                  ${i.fix ? `<button type="button" class="a11y-fix-btn bp-tool-btn" data-idx="${idx}">Fix</button>` : ''}
                </div>
              </div>`).join('') : '<p style="color:#6b7280;">No issues found.</p>'}
            ${issues.length ? `<button type="button" id="a11y-fix-all" class="bp-tool-btn" style="width:100%;margin-top:10px;">Fix all auto-fixable</button>` : ''}
          </div>
        </div>`;
      document.body.appendChild(overlay);
      overlay.querySelector('.cf-panel-close').addEventListener('click', /** Handle click for overlay.querySelector; run overlay.remove. */ () => overlay.remove());
      overlay.querySelectorAll('.cf-issue-row').forEach(/** Apply row.addEventListener to this entry. */ row => {
        row.addEventListener('click', /** Handle click for row; run e.target.classList.contains. */ e => {
          if (e.target.classList.contains('a11y-fix-btn')) return;
          Canvas?.selectElement?.(issues[+row.dataset.idx].el.id);
        });
      });
      overlay.querySelectorAll('.a11y-fix-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
        btn.addEventListener('click', /** Handle click for btn; run e.stopPropagation and applyA11yFix. */ e => {
          e.stopPropagation();
          if (applyA11yFix(issues[+btn.dataset.idx])) {
            _toast('Fixed');
            overlay.remove();
            A11yChecker.open();
          }
        });
      });
      overlay.querySelector('#a11y-fix-all')?.addEventListener('click', /** Handle click for overlay.querySelector; run _toast and overlay.remove. */ () => {
        let n = 0;
        issues.forEach(/** Apply applyA11yFix to this entry. */ i => { if (i.fix && applyA11yFix(i)) n++; });
        _toast(`Fixed ${n} issue(s)`);
        overlay.remove();
        if (n) A11yChecker.open();
      });
    };
  }

  // ── Proto flow diagram ────────────────────────────────────────────

  /** Compute patch proto flows. */
  function patchProtoFlows() {
    if (!window.CanvasFeatures) return;
    CanvasFeatures.openProtoFlowsPanel = /** Compute canvas features.open proto flows panel. */ function () {
      const links = State.getProtoLinks?.() || [];
      const pages = State.getPages?.() || [];
      const overlay = document.createElement('div');
      overlay.id = 'cf-proto-panel';
      overlay.className = 'cf-panel-overlay';

      const pageNodes = pages.map(/** Build the formatted text. */ (p, i) => {
        const x = 40 + (i % 3) * 140;
        const y = 40 + Math.floor(i / 3) * 90;
        const outCount = links.filter(/** Match l.target page id to p.id. */ l => l.targetPageId === p.id).length;
        return `<g transform="translate(${x},${y})"><rect width="110" height="48" rx="8" fill="#eff6ff" stroke="#1a56db"/><text x="55" y="22" text-anchor="middle" font-size="11" fill="#1e3a8a">${_esc(p.name.slice(0, 14))}</text><text x="55" y="38" text-anchor="middle" font-size="9" fill="#64748b">${outCount} in</text></g>`;
      }).join('');

      const edges = links.map(/** Build the formatted text. */ (l, i) => {
        const src = State.getElement(l.sourceId);
        const tgtIdx = pages.findIndex(/** Match p.id to l.target page id. */ p => p.id === l.targetPageId);
        if (tgtIdx < 0) return '';
        const x1 = 95 + (i % 3) * 140;
        const y1 = 64 + Math.floor(i / 3) * 90;
        const x2 = 40 + (tgtIdx % 3) * 140 + 55;
        const y2 = 40 + Math.floor(tgtIdx / 3) * 90 + 24;
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#94a3b8" stroke-width="1.5" marker-end="url(#arrow)"/><text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 4}" font-size="8" fill="#64748b" text-anchor="middle">${_esc(l.trigger || 'click')}</text>`;
      }).join('');

      overlay.innerHTML = `
        <div class="cf-panel" style="width:min(520px,96vw);">
          <div class="cf-panel-header"><h2>Prototype flows (${links.length})</h2><button type="button" class="cf-panel-close">✕</button></div>
          <div class="cf-panel-body">
            ${links.length ? `<svg viewBox="0 0 460 220" style="width:100%;height:220px;background:#fafafa;border-radius:8px;border:1px solid #e5e7eb;">
              <defs><marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#94a3b8"/></marker></defs>
              ${edges}${pageNodes}
            </svg>` : '<p style="color:#6b7280;font-size:13px;">No flows yet.</p>'}
            <div style="margin-top:12px;max-height:160px;overflow:auto;">
              ${links.map(/** Build the formatted text. */ l => {
                const src = State.getElement(l.sourceId);
                const pg = pages.find(/** Match p.id to l.target page id. */ p => p.id === l.targetPageId);
                return `<div class="cf-issue-row" data-src="${l.sourceId}" style="font-size:12px;">
                  <strong>${_esc(src?.label || l.sourceId)}</strong>
                  <span style="color:#6b7280;"> · ${_esc(l.trigger || 'click')} → ${_esc(pg?.name || '—')}</span>
                </div>`;
              }).join('')}
            </div>
          </div>
        </div>`;

      document.body.appendChild(overlay);
      overlay.querySelector('.cf-panel-close').addEventListener('click', /** Handle click for overlay.querySelector; run overlay.remove. */ () => overlay.remove());
      overlay.addEventListener('click', /** Handle click for overlay; run overlay.remove. */ e => { if (e.target === overlay) overlay.remove(); });
      overlay.querySelectorAll('.cf-issue-row').forEach(/** Apply row.addEventListener to this entry. */ row => {
        row.addEventListener('click', /** Handle click for row; run overlay.remove. */ () => {
          Canvas?.selectElement?.(row.dataset.src);
          Panel?.setViewMode?.('proto');
          overlay.remove();
        });
      });
    };
  }

  // ── Command palette: fuzzy + recent + jump ──────────────────────

  /** Compute fuzzy score. Returns the value selected by the condition. */
  function _fuzzyScore(q, text) {
    q = q.toLowerCase();
    text = text.toLowerCase();
    if (!q) return 1;
    if (text.includes(q)) return 100 - text.indexOf(q);
    let qi = 0;
    for (let i = 0; i < text.length && qi < q.length; i++) {
      if (text[i] === q[qi]) qi++;
    }
    return qi === q.length ? 50 : 0;
  }

  /** Save recent. Updates browser storage. */
  function _saveRecent(label) {
    try {
      const list = JSON.parse(localStorage.getItem(CMD_RECENT_KEY) || '[]');
      const next = [label, ...list.filter(/** Exclude matching x and label. */ x => x !== label)].slice(0, 8);
      localStorage.setItem(CMD_RECENT_KEY, JSON.stringify(next));
    } catch (_) {}
  }

  /** Compute jump commands. Returns cmds. */
  function _jumpCommands(q) {
    const cmds = [];
    if (q.startsWith('@') || q.startsWith('#')) {
      const term = q.slice(1).toLowerCase();
      if (q.startsWith('@')) {
        Object.values(State.peekElements()).forEach(/** Apply toLowerCase to this entry. */ el => {
          if ((el.label || '').toLowerCase().includes(term) || el.id.includes(term)) {
            cmds.push({
              label: `Go to @${el.label || el.id}`,
              section: 'Layers',
              score: 200,
              action: /** Compute action. */ () => { Canvas?.selectElement?.(el.id); Panel?.setSidebarTab?.('layers'); },
            });
          }
        });
      }
      if (q.startsWith('#')) {
        (State.getPages?.() || []).forEach(/** Apply toLowerCase to this entry. */ p => {
          if ((p.name || '').toLowerCase().includes(term) || p.id.includes(term)) {
            cmds.push({
              label: `Open page #${p.name}`,
              section: 'Pages',
              score: 200,
              action: /** Compute action. */ () => { Pages?.switchTo?.(p.id); },
            });
          }
        });
      }
    }
    return cmds;
  }

  /** Compute patch command palette. */
  function patchCommandPalette() {
    if (!window.CanvasFeatures) return;

    CanvasFeatures._buildCommands = /** Compute canvas features. build commands. Returns cmds. */ function () {
      const cmds = [
        { label: 'Command palette', section: 'General', shortcut: 'Ctrl+K', action: /** Compute action. Returns the result of CanvasFeatures.openCommandPalette. */ () => CanvasFeatures.openCommandPalette() },
        { label: 'Save file', section: 'File', shortcut: 'Ctrl+S', action: /** Compute action. Returns the result of document.dispatchEvent. */ () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true })) },
        { label: 'Import HTML…', section: 'Import', action: /** Compute action. Returns the result of CanvasFeatures.importHtmlFile. */ () => CanvasFeatures.importHtmlFile() },
        { label: 'Import Figma JSON…', section: 'Import', action: /** Compute action. Returns the result of CanvasFeatures.importFigmaFile. */ () => CanvasFeatures.importFigmaFile() },
        { label: 'Import tokens…', section: 'Import', action: /** Compute action. Returns the result of CanvasFeatures.importTokensFile. */ () => CanvasFeatures.importTokensFile() },
        { label: 'Manage brand kits…', section: 'Design', action: /** Compute action. */ () => {
          if (typeof BrandKitsUI !== 'undefined' && BrandKitsUI.openManager) BrandKitsUI.openManager();
        }},
        { label: 'Prototype flows', section: 'Prototype', action: /** Compute action. Returns the result of CanvasFeatures.openProtoFlowsPanel. */ () => CanvasFeatures.openProtoFlowsPanel() },
        { label: 'Accessibility checker', section: 'View', shortcut: 'Ctrl+Shift+A', action: /** Compute action. Returns the result of A11yChecker.open. */ () => A11yChecker?.open?.() },
        { label: 'Switch component variant', section: 'Components', action: /** Compute action. Returns the result of CanvasFeatures.cycleSelectedVariant. */ () => CanvasFeatures.cycleSelectedVariant() },
        { label: 'Breakpoint: Desktop', section: 'Breakpoints', action: /** Compute action. Returns the result of CanvasFeatures.setActiveBreakpoint. */ () => CanvasFeatures.setActiveBreakpoint('desktop') },
        { label: 'Breakpoint: Tablet', section: 'Breakpoints', action: /** Compute action. Returns the result of CanvasFeatures.setActiveBreakpoint. */ () => CanvasFeatures.setActiveBreakpoint('tablet') },
        { label: 'Breakpoint: Mobile', section: 'Breakpoints', action: /** Compute action. Returns the result of CanvasFeatures.setActiveBreakpoint. */ () => CanvasFeatures.setActiveBreakpoint('mobile') },
        { label: 'Copy desktop → active BP', section: 'Breakpoints', action: /** Compute action. */ () => {
          const to = CanvasFeatures.getActiveBreakpointId();
          if (to !== 'desktop') copyBreakpointOverrides('desktop', to);
        }},
        { label: 'Toggle auto-fit for breakpoints', section: 'Breakpoints', action: /** Compute action. Returns the result of setAutoFit. */ () => setAutoFit(!isAutoFitEnabled()) },
        { label: 'Reset selection to auto-fit', section: 'Breakpoints', action: /** Compute action. Returns the result of resetToAuto. */ () => resetToAuto() },
        { label: 'Version history', section: 'File', action: /** Compute action. */ () => {
          if (typeof LazyLoader !== 'undefined') LazyLoader.versionHistory().then(/** Open the supplied value. */ vh => vh?.open?.());
          else VersionHistory?.open?.();
        }},
        { label: 'Export code…', section: 'File', shortcut: 'Ctrl+E', action: /** Compute action. Returns the result of UI.openExportModal. */ () => UI?.openExportModal?.() },
      ];
      return cmds;
    };

    CanvasFeatures.openCommandPalette = /** Compute canvas features.open command palette. */ function () {
      let _cmdIndex = 0;
      let _filtered = [];

      const overlay = document.createElement('div');
      overlay.id = 'cmd-palette-overlay';
      overlay.innerHTML = `
        <div id="cmd-palette" role="dialog" aria-label="Command palette">
          <input type="text" id="cmd-palette-input" placeholder="Command, @layer, or #page…" autocomplete="off" spellcheck="false" />
          <div id="cmd-palette-results"></div>
        </div>`;
      document.body.appendChild(overlay);

      const input = overlay.querySelector('#cmd-palette-input');
      const results = overlay.querySelector('#cmd-palette-results');

      const close = /** Close the supplied value. Returns the result of overlay.remove. */ () => overlay.remove();

      /** Collect q. Returns the result of scored.sort. */
      function collect(q) {
        const jump = _jumpCommands(q);
        if (jump.length) return jump;
        const built = CanvasFeatures._buildCommands();
        const scored = built
          .map(/** Build a result with score. */ c => ({ ...c, score: _fuzzyScore(q, c.label + ' ' + (c.section || '')) }))
          .filter(/** Check c.score against 0 or exclude q. */ c => c.score > 0 || !q);
        if (!q) {
          try {
            JSON.parse(localStorage.getItem(CMD_RECENT_KEY) || '[]').forEach(/** Apply built.find and scored.unshift to this entry. */ label => {
              const c = built.find(/** Match x.label to label. */ x => x.label === label);
              if (c) scored.unshift({ ...c, score: 300, section: 'Recent' });
            });
          } catch (_) {}
        }
        return scored.sort(/** Compare b.score with a.score. */ (a, b) => b.score - a.score);
      }

      /** Render the supplied value. */
      function render() {
        _filtered = collect(input.value.trim());
        if (_cmdIndex >= _filtered.length) _cmdIndex = Math.max(0, _filtered.length - 1);
        results.innerHTML = _filtered.length ? _filtered.map(/** Build the formatted text. */ (c, i) => `
          <div class="cmd-item${i === _cmdIndex ? ' active' : ''}" data-idx="${i}">
            <span class="cmd-label">${_esc(c.label)}</span>
            <span class="cmd-shortcut">${_esc(c.shortcut || c.section || '')}</span>
          </div>`).join('') : `<div style="padding:16px;color:#9ca3af;font-size:13px;">No matches</div>`;
        results.querySelectorAll('.cmd-item').forEach(/** Apply row.addEventListener to this entry. */ row => {
          row.addEventListener('click', /** Handle click for row; run close and _saveRecent. */ () => {
            const cmd = _filtered[+row.dataset.idx];
            close();
            _saveRecent(cmd.label);
            cmd.action?.();
          });
        });
      }

      input.addEventListener('input', /** Handle input for input; run render. */ () => { _cmdIndex = 0; render(); });
      input.addEventListener('keydown', /** Handle keydown for input; run e.preventDefault and close. */ e => {
        if (e.key === 'Escape') { e.preventDefault(); close(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); _cmdIndex = Math.min(_cmdIndex + 1, _filtered.length - 1); render(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); _cmdIndex = Math.max(_cmdIndex - 1, 0); render(); }
        else if (e.key === 'Enter') {
          e.preventDefault();
          const cmd = _filtered[_cmdIndex];
          if (cmd) { close(); _saveRecent(cmd.label); cmd.action?.(); }
        }
      });
      overlay.addEventListener('click', /** Handle click for overlay; run close. */ e => { if (e.target === overlay) close(); });
      render();
      requestAnimationFrame(/** Defer input.focus until this scheduled callback. */ () => input.focus());
    };
  }

  // ── Collab: per-field merge modal ─────────────────────────────────

  /** Compute patch collab conflicts. */
  function patchCollabConflicts() {
    if (!window.CanvasFeatures) return;
    const origCheck = CanvasFeatures.checkPatchConflicts.bind(CanvasFeatures);
    CanvasFeatures.checkPatchConflicts = /** Compute canvas features.check patch conflicts. Returns the value selected by the condition. */ function (patch) {
      const conflicts = [];
      (patch.updated || []).forEach(/** Apply State.getElement to this entry. */ ({ id, props }) => {
        const local = State.getElement(id);
        if (!local) return;
        TRACK_PROPS.forEach(/** Collect this entry in conflicts. */ prop => {
          if (props[prop] === undefined) return;
          if (JSON.stringify(local[prop]) !== JSON.stringify(props[prop])) {
            const saved = CanvasFeatures._fieldHashes?.[id]?.[prop];
            const cur = JSON.stringify(local[prop]);
            if (saved && saved !== cur && saved !== JSON.stringify(props[prop])) {
              conflicts.push({ id, label: local.label || id, prop, local: local[prop], remote: props[prop] });
            }
          }
        });
      });
      return conflicts.length ? conflicts : origCheck(patch).map(/** Build a result with prop. */ c => ({ ...c, prop: '*' }));
    };

    CanvasFeatures._fieldHashes = {};
    CanvasFeatures.refreshFieldFingerprints = /** Compute canvas features.refresh field fingerprints. */ function () {
      Object.entries(State.peekElements()).forEach(/** Update CanvasFeatures._fieldHashes.id from Object.entries. */ ([id, el]) => {
        CanvasFeatures._fieldHashes[id] = {};
        TRACK_PROPS.forEach(/** Update CanvasFeatures._fieldHashes.id.p from TRACK_PROPS. */ p => { CanvasFeatures._fieldHashes[id][p] = JSON.stringify(el[p]); });
      });
    };
    CanvasFeatures.refreshFieldFingerprints();

    const origGuard = CanvasFeatures.applyPatchWithConflictGuard.bind(CanvasFeatures);
    CanvasFeatures.applyPatchWithConflictGuard = /** Compute canvas features.apply patch with conflict guard. */ function (patch) {
      const detailed = [];
      (patch.updated || []).forEach(/** Apply State.getElement to this entry. */ ({ id, props }) => {
        const local = State.getElement(id);
        if (!local) return;
        TRACK_PROPS.forEach(/** Collect this entry in detailed. */ prop => {
          if (props[prop] === undefined) return;
          const saved = CanvasFeatures._fieldHashes[id]?.[prop];
          const cur = JSON.stringify(local[prop]);
          if (saved && saved !== cur && JSON.stringify(props[prop]) !== cur) {
            detailed.push({ id, label: local.label || id, prop, local: local[prop], remote: props[prop] });
          }
        });
      });
      if (!detailed.length) return origGuard(patch);

      const overlay = document.createElement('div');
      overlay.className = 'cf-panel-overlay';
      overlay.innerHTML = `
        <div class="cf-panel" style="width:min(480px,96vw);">
          <div class="cf-panel-header"><h2>Merge conflicts (${detailed.length})</h2><button type="button" class="cf-panel-close">✕</button></div>
          <div class="cf-panel-body" style="font-size:12px;max-height:360px;overflow:auto;">
            ${detailed.map(/** Build the formatted text. */ (c, i) => `
              <div style="border:1px solid #e5e7eb;border-radius:8px;padding:8px;margin-bottom:8px;">
                <strong>${_esc(c.label)}</strong> · <code>${_esc(c.prop)}</code>
                <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="merge-mine bp-tool-btn" data-i="${i}">Keep mine</button>
                  <button type="button" class="merge-theirs bp-tool-btn" data-i="${i}">Use theirs</button>
                </div>
              </div>`).join('')}
            <button type="button" id="merge-all-theirs" class="bp-tool-btn" style="width:100%;">Accept all remote</button>
          </div>
        </div>`;
      document.body.appendChild(overlay);
      overlay.querySelector('.cf-panel-close').addEventListener('click', /** Handle click for overlay.querySelector; run overlay.remove. */ () => overlay.remove());
      overlay.querySelectorAll('.merge-theirs').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
        btn.addEventListener('click', /** Handle click for btn; run State.updateElement. */ () => {
          const c = detailed[+btn.dataset.i];
          State.updateElement(c.id, { [c.prop]: c.remote });
        });
      });
      overlay.querySelectorAll('.merge-mine').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
        btn.addEventListener('click', /** Handle click for btn; update CanvasFeatures._fieldHashes. */ () => {
          const c = detailed[+btn.dataset.i];
          CanvasFeatures._fieldHashes[c.id][c.prop] = JSON.stringify(c.local);
        });
      });
      overlay.querySelector('#merge-all-theirs').addEventListener('click', /** Handle click for overlay.querySelector; run overlay.remove. */ () => {
        overlay.remove();
        Sync?._forceApplyPatch?.(patch);
        CanvasFeatures.refreshFieldFingerprints?.();
      });
      return false;
    };
  }

  // ── Performance ───────────────────────────────────────────────────

  /** Initialize performance. */
  function initPerformance() {
    const warnAt = 250;
    const check = /** Check the supplied value. Updates browser storage. */ () => {
      const n = (State.elementCount)
        ? State.elementCount()
        : Object.keys(_peekEls()).length;
      if (n >= warnAt && !sessionStorage.getItem('more_perf_warn')) {
        sessionStorage.setItem('more_perf_warn', '1');
        _toast(`Large canvas (${n} elements) — collapse layers or split pages for best performance`, 6000);
      }
    };
    if (State.on) State.on('elements', check);
    else if (State.subscribe) State.subscribe('elements', check);
    check();

    if (typeof Canvas !== 'undefined' && Canvas.renderAll) {
      const orig = Canvas.renderAll.bind(Canvas);
      let pending = false;
      Canvas.renderAll = /** Compute canvas.render all. */ function () {
        if (pending) return;
        pending = true;
        requestAnimationFrame(/** Defer orig until this scheduled callback. */ () => { pending = false; orig(); });
      };
    }
  }

  /** Initialize the supplied value. */
  function init() {
    if (typeof moreHtmlImport !== 'undefined') {
      moreHtmlImport.registerPreviewHandlers({
        showPreview: showImportPreview,
        applyImport,
        toast: _toast,
      });
    }
    initBreakpoints();
    initCommandPalette();
    initCenterToolbar();
    window.A11yChecker = {
      open: openA11yPanel,
      run: /** Compute run. Returns an array. */ () => [..._checkCanvasA11y(), ...runDomChecks()],
      runCanvas: _checkCanvasA11y,
      runDom: runDomChecks,
      count: /** Compute count. */ () => _checkCanvasA11y().length + runDomChecks().length,
      highlight: highlightDomIssues,
      clearHighlights: clearDomHighlights,
    };
    globalThis.moreA11y = A11yChecker;
    refreshFingerprints();
    if (State.subscribe) {
      State.subscribe('elements', /** Complete State.subscribe; run Sync.isMuted and refreshFingerprints. */ () => {
        if (typeof Sync !== 'undefined' && Sync.isMuted && Sync.isMuted()) return;
        refreshFingerprints();
      });
    }
    document.addEventListener('keydown', /** Handle keydown for document; run e.key.toLowerCase and e.preventDefault. */ e => {
      if (!(e.ctrlKey || e.metaKey) || !e.shiftKey || e.key.toLowerCase() !== 'a') return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      openA11yPanel();
    });
    setTimeout(enhanceBreakpointBar, 100);
    setTimeout(updateCanvasBreakpointBadge, 150);
    if (State.on) {
      State.on('activeBreakpointId', updateCanvasBreakpointBadge);
      State.on('frameWidth', updateCanvasBreakpointBadge);
      State.on('frameHeight', updateCanvasBreakpointBadge);
    }
    setTimeout(/** Defer setActiveBreakpoint and getActiveBreakpointId until this scheduled callback. */ () => {
      setActiveBreakpoint(getActiveBreakpointId());
    }, 150);
    patchImport();
    patchVersionDiff();
    patchA11y();
    patchProtoFlows();
    patchCommandPalette();
    patchCollabConflicts();
    initPerformance();
  }

  return {
    init, resolveElement, getResolvedLayout, routeElementUpdate, getActiveBreakpointId, getBreakpoints, setActiveBreakpoint, updateCanvasBreakpointBadge,
    restoreDesignCanvasIfNeeded: _restoreDesignCanvasIfNeeded,
    getAutoLayoutMap, getAutoLayoutHeight, isAutoFitEnabled, setAutoFit, isAutoFitted,
    resetToAuto, setDeviceVisibility, resetResponsiveProperties, copyResponsiveProperties, checkResponsiveOverflow, getResponsiveWidthFit, fitResponsiveWidth, invalidateAutoLayout,
    openCommandPalette, openA11yPanel, openProtoFlowsPanel, cycleSelectedVariant,
    cycleBreakpoint, openImportMenu, runDomChecks, aiGenerateLayout,
    showVersionDiff, diffSnapshots, importHtmlFile, importHtmlContent, importFigmaFile, importTokens, importTokensFile,
    checkPatchConflicts, applyPatchWithConflictGuard, refreshFingerprints,
    buildExtendedSyncState, applyExtendedSyncState,
    countOverrides, copyBreakpointOverrides, showImportPreview, parseHtmlSmart,
    diffFullSnapshot, checkCanvasA11yFull, contrastRatio,
  };

})();

globalThis.CanvasFeatures = CanvasFeatures;
