/**
 * state.js — more Design Tool
 * Single source of truth. Pub/sub reactive state.
 * Every module reads and writes through this.
 */

const State = (/** Initialize the state module in its private scope. */ function () {
  let _frameSession=null;
  const _resolveFrameProxy=node=>globalThis.CanvasFeatures?.resolveElement(node) || node;
  const _frameDocument=()=>_frameSession?globalThis.FrameEdit.commit(_state.elements,_frameSession,_resolveFrameProxy):_state.elements;
  // Pull sibling modules from globalThis on demand (Vite bundle compatibility)
  const _getModules = /** Read modules. Returns an object containing UI, Sync, Pages, Proto, Components. */ () => ({
    UI: globalThis.UI,
    Sync: globalThis.Sync,
    Pages: globalThis.Pages,
    Proto: globalThis.Proto,
    Components: globalThis.Components,
  });

  const _state = {
    tool: 'select',
    viewMode: 'design',
    panelTab: 'properties',
    sidebarTab: 'layers',
    codeLang: 'html',
    zoom: 100,
    showGrid: true,
    showRulers: true,
    snapEnabled: true,
    framePreset: '1440x900',
    frameWidth: 1440,
    frameHeight: 900,
    selectedElementId: null,
    selectedElementIds: [],
    fileName: 'untitled.sv',
    isDirty: false,
    lastSaved: null,
    elements: {},
    layerOrder: [],
    // ── Pages ──────────────────────────────────
    // Each page stores its own elements, layerOrder, frameWidth/Height, framePreset.
    // _state.elements / layerOrder are the LIVE canvas for the active page.
    // Switching pages saves the current live canvas into pages[activePageId] then
    // loads the target page into the live canvas.
    pages: [],        // [{ id, name, elements, layerOrder, frameWidth, frameHeight, framePreset }]
    activePageId: null,
    brandKitId: null,
    brandKitLabel: '',
    contentCollections: [],
    assetIds: [],
    tokens: {
      colors: {
        '--color-surface':        '#FFFFFF',
        '--color-text-primary':   '#111827',
        '--color-text-secondary': '#6B7280',
        '--color-accent':         '#1A56DB',
        '--color-success':        '#15803D',
        '--color-border':         '#E5E7EB',
      },
      spacing: {
        '--space-1': '4px',
        '--space-2': '8px',
        '--space-4': '16px',
        '--space-6': '24px',
        '--space-8': '32px',
      },
      typography: {
        '--font-size-xs':    '10px',
        '--font-size-sm':    '12px',
        '--font-size-base':  '14px',
        '--font-size-lg':    '16px',
        '--font-size-xl':    '20px',
        '--font-size-2xl':   '24px',
        '--font-size-3xl':   '32px',
        '--font-weight-regular': '400',
        '--font-weight-medium':  '500',
        '--font-weight-semibold':'600',
        '--font-weight-bold':    '700',
        '--line-height-tight':   '1.2',
        '--line-height-normal':  '1.5',
        '--line-height-relaxed': '1.6',
        '--letter-spacing-tight':'-0.01em',
        '--letter-spacing-normal':'0em',
        '--letter-spacing-wide': '0.02em',
      },
      radius: {
        '--radius-none': '0px',
        '--radius-sm':   '4px',
        '--radius-md':   '8px',
        '--radius-lg':   '12px',
        '--radius-xl':   '16px',
        '--radius-full': '9999px',
      },
      shadow: {
        '--shadow-none': 'none',
        '--shadow-sm':   '0 1px 2px rgba(0,0,0,0.06)',
        '--shadow-md':   '0 2px 8px rgba(0,0,0,0.10)',
        '--shadow-lg':   '0 4px 20px rgba(0,0,0,0.12)',
        '--shadow-xl':   '0 8px 40px rgba(0,0,0,0.16)',
      },
      opacity: {
        '--opacity-disabled': '0.4',
        '--opacity-hover':    '0.8',
        '--opacity-ghost':    '0.6',
      },
      duration: {
        '--duration-fast':   '80ms',
        '--duration-base':   '140ms',
        '--duration-slow':   '280ms',
      },
    },
    // Text styles — named typography presets
    textStyles:   [],        // [{id, name, fontSize, fontWeight, fontFamily, lineHeight, letterSpacing, textColor, textAlign, italic, underline, strikethrough, textTransform, tags:[]}]
    textStylesTs: 0,         // bump to trigger re-render
    // Variables: typed design variables with collections + modes
    variables: [],           // [{id, name, type, collection, modes: {Default: value}}]
    variableCollections: ['Default Collection'],
    // Prototype links
    protoLinks: [],
    // Responsive breakpoints (design-time frame switching + per-element overrides)
    breakpoints: [
      { id: 'desktop', name: 'Desktop', width: 1440, height: 900 },
      { id: 'tablet',  name: 'Tablet',  width: 768,  height: 1024 },
      { id: 'mobile',  name: 'Mobile',  width: 390,  height: 844 },
    ],
    activeBreakpointId: 'desktop',
    // Auto-fit: derive tablet/mobile layout from the desktop artboard (see auto-responsive.js)
    autoResponsive: true,
    // Live-HTML responsive overrides: { tablet: { "12": { hide: true, fontSize: 14 } }, mobile: {…} }
    htmlResponsive: {},
    history: { past: [], future: [] },
    _nextId: 1,
  };

  const _subscribers = {};

  /** Notify key and payload. */
  function _notify(key, payload) {
    const arg = (payload !== undefined) ? payload : _state[key];
    (_subscribers[key] || []).forEach(/** Apply fn to this entry. */ fn => { try { fn(arg); } catch(e) { console.error('[State]', e); } });
    (_subscribers['*'] || []).forEach(/** Apply fn to this entry. */ fn => { try { fn(key, arg); } catch(e) {} });
  }

  // History stores active-page canvas only (not every other page / template bundle).
  // Full-document clones made long sessions progressively slower (~100× doc size in RAM).
  const HISTORY_MAX_ENTRIES = 100;
  const HISTORY_MAX_BYTES = 8 * 1024 * 1024;
  const HISTORY_COALESCE_MS = 450;

  // Form-control and video props that the batch insert must keep as given.
  const CONTROL_KEYS = [
    'siteSection', 'pageTargetId', 'inputType', 'placeholder', 'name', 'required', 'buttonType', 'variant', 'color', 'cornerRadius',
    'buttonStates', 'fieldStates', 'fieldLabel', 'showFieldLabel', 'helperText',
    'nativeValidation', 'formDestination', 'formAction', 'formMethod', 'formSubmitMode', 'formSuccessMessage', 'formErrorMessage',
    'defaultValue', 'readOnly', 'disabled', 'minLength', 'maxLength', 'pattern', 'variableName', 'field',
    'message', 'validationType', 'validationVisible', 'linkUrl', 'openInNewTab',
    'checked', 'accentColor', 'rows', 'options', 'formRef', 'formName', 'autocomplete',
    'gridColumnSpan', 'slots', 'slotValues', 'variants', '_activeVariant',
    'poster', 'videoMuted', 'videoLoop', 'videoPaused',
  ];

  /** Clone json. Returns the parsed JSON value. */
  function _cloneJson(v) {
    if (v === undefined) return undefined;
    if (v === null) return null;
    if (typeof structuredClone === 'function') {
      try { return structuredClone(v); } catch (_) {}
    }
    return JSON.parse(JSON.stringify(v));
  }

  // Undo snapshots: shallow-copy each element (share src/svg/text strings).
  // Never JSON.parse(JSON.stringify) the tree — that freezes on base64 images.
  /**
   * Copy mutable element structures for undo history while sharing immutable string content to avoid
   * full-document cloning on every edit.
   */
  function _cloneElementForHistory(el) {
    if (!el || typeof el !== 'object') return el;
    const out = Object.assign({}, el);
    if (el.gradient && typeof el.gradient === 'object') {
      out.gradient = Object.assign({}, el.gradient);
      if (Array.isArray(el.gradient.stops)) {
        out.gradient.stops = el.gradient.stops.map(/** Compute assign or reuse s. */ function (s) {
          return s && typeof s === 'object' ? Object.assign({}, s) : s;
        });
      }
    }
    if (el.shadow && typeof el.shadow === 'object') out.shadow = Object.assign({}, el.shadow);
    if (Array.isArray(el.shadows)) {
      out.shadows = el.shadows.map(/** Compute assign or reuse s. */ function (s) {
        return s && typeof s === 'object' ? Object.assign({}, s) : s;
      });
    }
    if (el.responsive && typeof el.responsive === 'object') {
      out.responsive = {};
      for (const bp in el.responsive) {
        if (!Object.prototype.hasOwnProperty.call(el.responsive, bp)) continue;
        const r = el.responsive[bp];
        out.responsive[bp] = r && typeof r === 'object' ? Object.assign({}, r) : r;
      }
    }
    if (Array.isArray(el.points)) {
      out.points = el.points.map(/** Compute assign or reuse p. */ function (p) {
        return p && typeof p === 'object' ? Object.assign({}, p) : p;
      });
    }
    if (Array.isArray(el.children)) out.children = el.children.map(_cloneElementForHistory);
    if (el.constraints && typeof el.constraints === 'object') out.constraints = Object.assign({}, el.constraints);
    if (el.codeOptions && typeof el.codeOptions === 'object') out.codeOptions = Object.assign({}, el.codeOptions);
    if (el.motion && typeof el.motion === 'object') out.motion = Object.assign({}, el.motion);
    if (Array.isArray(el.motionPresets)) out.motionPresets = el.motionPresets.slice();
    if (Array.isArray(el.motionClasses)) out.motionClasses = el.motionClasses.slice();
    if (Array.isArray(el.textSpans)) {
      out.textSpans = el.textSpans.map(/** Compute assign or reuse s. */ function (s) {
        return s && typeof s === 'object' ? Object.assign({}, s) : s;
      });
    }
    return out;
  }

  /** Clone for history. Returns out. */
  function _cloneForHistory(v) {
    if (v === null || typeof v !== 'object') return v;
    // Element maps are keyed by id — use the shallow element clone path.
    if (!Array.isArray(v)) {
      let looksLikeElements = false;
      for (const k in v) {
        if (!Object.prototype.hasOwnProperty.call(v, k)) continue;
        const el = v[k];
        if (el && typeof el === 'object' && (el.type || el.id)) { looksLikeElements = true; break; }
        break;
      }
      if (looksLikeElements) {
        const out = {};
        for (const id in v) {
          if (Object.prototype.hasOwnProperty.call(v, id)) out[id] = _cloneElementForHistory(v[id]);
        }
        return out;
      }
    }
    if (Array.isArray(v)) {
      const out = new Array(v.length);
      for (let i = 0; i < v.length; i++) out[i] = _cloneForHistory(v[i]);
      return out;
    }
    const out = {};
    for (const k in v) {
      if (!Object.prototype.hasOwnProperty.call(v, k)) continue;
      const val = v[k];
      if (typeof val === 'string') out[k] = val;
      else if (val && typeof val === 'object') out[k] = _cloneForHistory(val);
      else out[k] = val;
    }
    return out;
  }

  /**
   * Estimate snapshot memory from element content and page metadata for bounded undo retention.
   */
  function _estimateBytes(elements, layerOrder, htmlResponsive, rawPageHtml) {
    let bytes = 128 + (layerOrder ? layerOrder.length : 0) * 24;
    if (rawPageHtml) bytes += Math.min(rawPageHtml.length, 4096);
    if (htmlResponsive) bytes += 256;
    if (!elements) return bytes;
    for (const id in elements) {
      const el = elements[id];
      bytes += 240;
      if (!el) continue;
      if (el.text) bytes += Math.min(el.text.length, 256);
      if (el.src) bytes += 64;
      if (el.svgContent) bytes += 64;
    }
    return bytes;
  }

  /**
   * Capture the active page canvas and requested metadata for undo. Narrow snapshots keep long editing
   * sessions from cloning every page on each action.
   */
  function _snapshotCanvas(opts = {}) {
    const trackedPage = opts.pagePresence;
    const pageIndex = trackedPage ? _state.pages.findIndex(page => page.id === trackedPage.page.id) : -1;
    const pagePresence = trackedPage ? {
      page: _cloneForHistory(pageIndex >= 0 ? _state.pages[pageIndex] : trackedPage.page),
      index: pageIndex >= 0 ? pageIndex : trackedPage.index,
      present: pageIndex >= 0,
    } : null;
    const elements = _cloneForHistory(_frameDocument()) || {};
    const layerOrder = _state.layerOrder.filter(id=>elements[id]);
    const htmlResponsive = _cloneForHistory(_state.htmlResponsive || {}) || {};
    const rawPageHtml = _state.rawPageHtml ?? null;
    const ids=[...new Set(_state.selectedElementIds||[])].filter(/** Do not restore temporary promoted children after exiting group editing. */ id=>_state.elements[id]&&!_state.elements[id]._groupChild);
    if(!ids.length&&_state._activeGroupId&&_state.elements[_state._activeGroupId])ids.push(_state._activeGroupId);
    const selection={ids,primary:ids.includes(_state.selectedElementId)?_state.selectedElementId:ids.at(-1)||null};
    const protoLinks=opts.includeProtoLinks?_cloneForHistory(_state.protoLinks):undefined;
    const textStyles=opts.includeTextStyles?_cloneForHistory(_state.textStyles):undefined;
    const siteHistory=_cloneForHistory(globalThis.SitePages?.captureHistory?.(opts,{elements:_frameDocument(),order:_state.layerOrder})||{});
    const siteBytes=(siteHistory.siteSharedPages||siteHistory.pages||[]).reduce((sum,p)=>sum+_estimateBytes(p.elements||{},p.order||p.layerOrder||[],{},null),0);
    const bytes = siteBytes+_estimateBytes(elements, layerOrder, htmlResponsive, rawPageHtml)+(textStyles?JSON.stringify(textStyles).length:0)+(protoLinks?JSON.stringify(protoLinks).length:0)+JSON.stringify(selection).length+(pagePresence?JSON.stringify(pagePresence).length:0);
    return {
      kind: 'canvas',
      ...siteHistory,
      desktopFrameSize:_cloneForHistory(_state.desktopFrameSize),
      ...(pagePresence ? { pagePresence } : {}),
      selection,
      ...(opts.includeTextStyles ? {textStyles} : {}),
      ...(opts.includeProtoLinks ? {protoLinks} : {}),
      elements,
      layerOrder,
      pageId: _state.activePageId,
      rawPageHtml,
      rawPageHtmlDirty: !!_state.rawPageHtmlDirty,
      htmlResponsive,
      frameWidth: _state.frameWidth,
      frameHeight: _state.frameHeight,
      framePreset: _state.framePreset,
      _bytes: bytes,
    };
  }

  /** Restore history selection after document fields and synchronous listeners have been applied.
   * Legacy snapshots retain the current valid selection; missing and promoted IDs are discarded.
   */
  function _restoreHistorySelection(snap){
    const saved=snap.selection,ids=Array.isArray(saved?.ids)?saved.ids:Array.isArray(snap.selectedElementIds)?snap.selectedElementIds:_state.selectedElementIds||[];
    _state.selectedElementIds=[...new Set(ids)].filter(/** Keep selection attached only to real restored top-level layers. */ id=>_state.elements[id]&&!_state.elements[id]._groupChild);
    const primary=saved? saved.primary:('selectedElementId' in snap?snap.selectedElementId:_state.selectedElementId);
    _state.selectedElementId=_state.selectedElementIds.includes(primary)?primary:_state.selectedElementIds.at(-1)||null;
  }

  let _dirtyTimer = null;
  let _editGeneration = 0;
  /** Schedule dirty. */
  function _scheduleDirty() {
    _editGeneration++;
    if (_state.isDirty) return;
    if (_dirtyTimer) return;
    _dirtyTimer = setTimeout(/** Defer _notify until this scheduled callback. */ function () {
      _dirtyTimer = null;
      if (!_state.isDirty) {
        _state.isDirty = true;
        _notify('isDirty');
      }
    }, 400);
  }

  /**
   * Discard oldest history entries when the entry or memory budget is exceeded.
   */
  function _trimHistoryStack(stack) {
    const configured = typeof Settings !== 'undefined' ? Number(Settings.get('maxUndo')) : HISTORY_MAX_ENTRIES;
    const limit = Number.isFinite(configured) && configured >= 10 && configured <= 500 ? configured : HISTORY_MAX_ENTRIES;
    while (stack.length > limit) stack.shift();
    let total = 0;
    for (let i = 0; i < stack.length; i++) total += stack[i]._bytes || 0;
    while (stack.length > 1 && total > HISTORY_MAX_BYTES) {
      const dropped = stack.shift();
      total -= dropped._bytes || 0;
    }
  }

  let _historyPaused = 0;

  /**
   * Restore the canvas fields included in a history snapshot, including optional style/interaction metadata,
   * without overwriting unrelated document state.
   */
  function _applySnapshotFields(snap) {
    if (!snap) return;
    _frameSession=null;
    if (snap.pagePresence) {
      const { page, index, present } = snap.pagePresence;
      const existing = _state.pages.findIndex(candidate => candidate.id === page.id);
      if (present && existing < 0) _state.pages.splice(index, 0, _cloneForHistory(page));
      if (!present && existing >= 0) _state.pages.splice(existing, 1);
      _notify('pages');
    }
    if(Array.isArray(snap.protoLinks)){_state.protoLinks=_cloneForHistory(snap.protoLinks);_notify('protoLinks');}
    if(Array.isArray(snap.textStyles)){_state.textStyles=_cloneForHistory(snap.textStyles);_state.textStylesTs++;_notify('textStylesTs');}
    // Clone so live edits never mutate a history entry (drag was wiping AI layouts).
    _state.elements   = _cloneForHistory(snap.elements) || {};
    _state.layerOrder = (snap.layerOrder || []).slice();
    if ('rawPageHtml' in snap) {
      _state.rawPageHtml = snap.rawPageHtml ?? null;
      _notify('rawPageHtml');
    }
    if ('rawPageHtmlDirty' in snap) {
      _state.rawPageHtmlDirty = !!snap.rawPageHtmlDirty;
      _notify('rawPageHtmlDirty');
    }
    if (snap.htmlResponsive) {
      _state.htmlResponsive = _cloneForHistory(snap.htmlResponsive) || {};
      _notify('htmlResponsive');
    }
    // Legacy full snapshots (pre-slim history) may still carry these.
    if(Array.isArray(snap.contentCollections))_state.contentCollections=_cloneForHistory(snap.contentCollections);
    if (Array.isArray(snap.pages)) {
      _state.pages = _cloneForHistory(snap.pages) || [];
      if(snap.sitePagesSnapshot && snap.pageId)_state.activePageId=snap.pageId;
      _notify('pages');
    }
    if (Array.isArray(snap.templateBundlePages)) {
      _state.templateBundlePages = _cloneJson(snap.templateBundlePages) || [];
      _notify('templateBundlePages');
    }
    if (Array.isArray(snap.templateNavigation)) {
      _state.templateNavigation = _cloneJson(snap.templateNavigation) || [];
    }
    if (snap.frameWidth)  _state.frameWidth  = snap.frameWidth;
    if (snap.frameHeight) _state.frameHeight = snap.frameHeight;
    if (snap.framePreset) _state.framePreset = snap.framePreset;
    if(snap.desktopFrameSize)_state.desktopFrameSize=_cloneForHistory(snap.desktopFrameSize);
    globalThis.SitePages?.restoreHistory?.(snap);
  }

  /** Clone layer trees and remap identities once for clipboard and page duplication. */
  function _cloneLayerBatch(items, options = {}) {
    const sources = (items || []).filter(el => el && typeof el === 'object' && el.type && !el._groupChild);
    if (!sources.length) return { copies: [], links: [] };
    const offset = Number.isFinite(options.offset) ? options.offset : 20;
    const copies = _cloneJson(sources), ids = new Map(), names = new Map();
    const usedNames = new Set();
    function collectFormNames(el) {
      if(el.type==='form-container')usedNames.add(el.formName||'form-'+el.id);
      (el.children||[]).forEach(collectFormNames);
      for(const variant of Object.values(el.responsive||{}))(variant.children||[]).forEach(collectFormNames);
    }
    Object.values(_state.elements).forEach(collectFormNames);
    /** Allocate every nested identity before resolving references between copied layers. */
    function allocate(el) {
      const old = el.id, next = (old && ids.get(old)) || _genId();
      if (old && !ids.has(old)) ids.set(old, next);
      el.id = next;
      delete el._editing;
      if (!Array.isArray(el.children)) el.children = [];
      if (!Array.isArray(el.variants)) delete el.variants;
      if (el.type === 'form-container') {
        const oldName = el.formName || 'form-' + old;
        let name = names.get(oldName);
        if(!name){name=oldName+'-copy';let n=2;while(usedNames.has(name))name=oldName+'-copy-'+n++;usedNames.add(name);names.set(oldName,name);}
        el.formName = name;
      }
      (el.children || []).forEach(allocate);
      for(const variant of Object.values(el.responsive||{}))(variant.children||[]).forEach(allocate);
    }
    copies.filter(el => !el.mainId).forEach(allocate);
    copies.filter(el => el.mainId).forEach(allocate);
    /** Point forms, components, variants and slots at their copied counterparts. */
    function remap(el) {
      if (names.has(el.formName)) el.formName=names.get(el.formName);
      if (names.has(el.formRef)) el.formRef = names.get(el.formRef);
      if(el.link?.startsWith('#more-')&&ids.has(el.link.slice(6)))el.link='#more-'+ids.get(el.link.slice(6));
      else if(el.link?.startsWith('#')&&names.has(el.link.slice(1)))el.link='#'+names.get(el.link.slice(1));
      if (ids.has(el.mainId)) el.mainId = ids.get(el.mainId);
      if (ids.has(el.parentId)) el.parentId = ids.get(el.parentId);
      if (el.slots) el.slots = Object.fromEntries(Object.entries(el.slots).map(([key,value]) => [ids.get(key) || key, value]));
      (el.variants || []).forEach(variant => {
        if (variant.childOverrides) variant.childOverrides = Object.fromEntries(Object.entries(variant.childOverrides).map(([key,value]) => [ids.get(key) || key, value]));
      });
      (el.children || []).forEach(remap);
      Object.values(el.responsive||{}).forEach(remap);
    }
    copies.forEach(el => { remap(el); el.x = (Number(el.x) || 0) + offset; el.y = (Number(el.y) || 0) + offset; if (options.rename) el.label = (el.label || el.type) + ' Copy';
      for(const variant of Object.values(el.responsive||{}))for(const axis of ['x','y'])if(typeof variant[axis]==='number'&&Number.isFinite(variant[axis]))variant[axis]+=offset;
    });
    const candidateLinks = options.links === undefined ? _state.protoLinks : options.links;
    const links = _cloneJson(Array.isArray(candidateLinks) ? candidateLinks : []).filter(link => link && typeof link === 'object' && ids.has(link.sourceId)).map(link => {
      link.id = 'link-' + _genId();
      ['sourceId','targetFrameId','scrollTargetId','validationTargetId'].forEach(key => { if (ids.has(link[key])) link[key] = ids.get(link[key]); });
      return link;
    });
    return { copies, links };
  }

  /** Generate id. */
  function _genId() {
    return 'el-' + (Date.now().toString(36)) + '-' + (_state._nextId++);
  }

  /** Convert flat import props (with parentId) into nested frame/group children trees. */
  function _nestImportedElements(propsArray) {
    if (!propsArray.some(/** Select p.parent id. */ p => p.parentId)) return propsArray;

    const map = {};
    const isChild = {};

    propsArray.forEach(/** Update el.children, map from propsArray. */ p => {
      const el = { ...p };
      delete el.parentId;
      el.children = el.children || [];
      map[p.id] = el;
    });

    propsArray.forEach(/** Update isChild from propsArray. */ p => {
      if (p.parentId && map[p.parentId]) {
        isChild[p.id] = true;
        map[p.parentId].children.push(map[p.id]);
      }
    });

    /** Convert to relative coordinates for parent. */
    function relativize(parent) {
      (parent.children || []).forEach(/** Update child.x, child.y from the current entry. */ child => {
        child.x = (child.x || 0) - (parent.x || 0);
        child.y = (child.y || 0) - (parent.y || 0);
        relativize(child);
      });
    }

    const roots = propsArray.filter(/** Exclude is child. */ p => !isChild[p.id]).map(/** Select map. */ p => map[p.id]);
    roots.forEach(relativize);
    return roots;
  }

  return {

    /** Read key. Returns key from _state. */ get(key)        { return _state[key]; },
    /** Read all. Returns the parsed JSON value. */ getAll()        { return JSON.parse(JSON.stringify(_state)); },

    /** Set key and value. */ set(key, value) {
      if (_state[key] === value) return;
      _state[key] = value;
      _notify(key);
    },

    /** Handle key and fn. */ on(key, fn) {
      if (!_subscribers[key]) _subscribers[key] = [];
      _subscribers[key].push(fn);
      return /** Update _subscribers.key within state. */ () => { _subscribers[key] = _subscribers[key].filter(/** Exclude matching f and fn. */ f => f !== fn); };
    },

    // Alias used by canvas-features / polish subscribers.
    /** Subscribe to key and fn. Returns the result of this.on. */ subscribe(key, fn) { return this.on(key, fn); },

    // ── Elements ──────────────────────────────────
    /** Read element. Returns the value selected by the condition. */ getElement(id)    { return id ? (_state.elements[id] || null) : null; },
    // Returns a deep copy so callers can't accidentally mutate nested State objects
    // (shadow, gradient, codeOptions are objects — a shallow copy shares those references).
    /** Read all elements. Returns the parsed JSON value. */ getAllElements()   { return JSON.parse(JSON.stringify(_state.elements)); },
    // Read-only live reference — O(1), no cloning. Use this for rendering / iteration
    // when you only need to READ element data and will not mutate the returned objects.
    // Never delete from or add to the returned map; call State methods for mutations.
    /** Return the live element map without cloning. Callers must use mutation/notification APIs when making persistent changes. */ peekElements()     { return _state.elements; },
    /** Element count without cloning the document. */
    elementCount()     { return Object.keys(_state.elements).length; },
    /** Read layer order. Returns an array. */ getLayerOrder()   { return [..._state.layerOrder]; },

    /** Read selected element. Returns the value selected by the condition. */ getSelectedElement() {
      return _state.selectedElementId ? (_state.elements[_state.selectedElementId] || null) : null;
    },

    /** Select element. */ selectElement(id) {
      _state.selectedElementId = id || null;
      _state.selectedElementIds = id ? [id] : [];
      _notify('selectedElementId');
    },

    // Multi-select: toggle an element in/out of the selection set
    /** Toggle select element. */ toggleSelectElement(id) {
      if (!id || !_state.elements[id]) return;
      const idx = _state.selectedElementIds.indexOf(id);
      if (idx === -1) {
        _state.selectedElementIds.push(id);
      } else {
        _state.selectedElementIds.splice(idx, 1);
      }
      // Primary selectedElementId = last one toggled in, or null
      _state.selectedElementId = _state.selectedElementIds.length
        ? _state.selectedElementIds[_state.selectedElementIds.length - 1]
        : null;
      _notify('selectedElementId');
    },

    /** Replace the multi-selection with existing IDs and choose its final item as the primary selection. */ setSelectedIds(ids) {
      _state.selectedElementIds = ids.filter(/** Exclude. */ id => !!_state.elements[id]);
      _state.selectedElementId  = _state.selectedElementIds.length
        ? _state.selectedElementIds[_state.selectedElementIds.length - 1]
        : null;
      _notify('selectedElementId');
    },

    /** Return a copy of the current selected IDs so consumers do not mutate selection through the returned array. */ getSelectedIds() { return [...(_state.selectedElementIds || [])]; },

    /** Add element. Returns el. Records undo history and marks the document as changed. */ addElement(props) {
      this.pushHistory();
      const id = props.id || _genId();
      const el = {
        id,
        type:         props.type         || 'rect',
        label:        props.label        || _capitalize(props.type || 'Rectangle'),
        x:            props.x            ?? 100,
        y:            props.y            ?? 100,
        width:        props.width        ?? 200,
        height:       props.height       ?? 120,
        borderRadius: props.borderRadius ?? 0,
        padding:      props.padding      ?? 0,
        opacity:      props.opacity      ?? 100,
        rotation:     props.rotation     ?? 0,
        fill:         props.fill         || '#E5E7EB',
        fillType:     props.fillType     || 'solid',   // 'solid' | 'linear' | 'radial'
        gradient:     props.gradient     || {
          // Two-stop gradient, angle in degrees
          angle:  90,
          stops:  [
            { color: '#000000', position: 0   },
            { color: '#1A56DB', position: 100 },
          ],
        },
        borderColor:  props.borderColor  || 'transparent',
        borderWidth:  props.borderWidth  ?? 0,
        shadow:       props.shadow       || { x:0, y:0, blur:0, spread:0, color:'rgba(0,0,0,0)' },
        shadows:      props.shadows      || [],   // array of {x,y,blur,spread,color,inner,enabled}
        imageFit:     props.imageFit     || 'cover',  // 'cover'|'contain'|'fill'|'none'
        imageOffsetX: props.imageOffsetX ?? 50,   // background-position percent X
        imageOffsetY: props.imageOffsetY ?? 50,   // background-position percent Y
        clipMask:     props.clipMask     || null,  // null | 'ellipse' | 'circle' | 'inset'
        clipInset:    props.clipInset    ?? 0,     // inset clip px
        blendMode:    props.blendMode    || 'normal',
        clipContent:  props.clipContent  ?? true,  // frame overflow clip toggle
        fontFamily:   props.fontFamily   || 'Inter, system-ui',
        fontSize:     props.fontSize     ?? 14,
        fontWeight:   props.fontWeight   ?? 400,
        lineHeight:   props.lineHeight   ?? 1.5,
        letterSpacing:props.letterSpacing?? 0,
        text:         props.text         || '',
        textColor:    props.textColor    || '#111827',
        preserveTextColor: !!props.preserveTextColor,
        textAlign:    props.textAlign    || 'left',
        italic:        props.italic        ?? false,
        underline:     props.underline     ?? false,
        strikethrough: props.strikethrough ?? false,
        textTransform: props.textTransform || 'none',
        textStyleId:   props.textStyleId   || null,
        textSpans:     props.textSpans     || [],
        src:          props.src          || null,
        // Template HTML fidelity (kept after convert / import)
        templateImageSlot: props.templateImageSlot || props.imageSlot || null,
        templateNav:       props.templateNav || null,
        templateEditId:    props.templateEditId || null,
        visible:      props.visible      ?? true,
        locked:       props.locked       ?? false,
        codeOptions:  props.codeOptions  || {
          responsive: true, semantic: true, darkMode: false, cssTokens: true, a11y: true,
        },
        // Shape-specific
        rx:           props.rx           ?? null,
        ry:           props.ry           ?? null,
        // Pen/pencil path
        points:       props.points       || null,
        penClosed:    props.penClosed    ?? false,
        penEvenOdd:   props.penEvenOdd   ?? false,
        penFill:      props.penFill      || 'none',
        
        children:     _cloneJson(props.children) || [],
        interactive: _cloneJson(props.interactive) || null,
        componentPart: _cloneJson(props.componentPart) || null,
        autoLayout:   props.autoLayout   || null,
        alSizing:     props.alSizing     || 'fixed',
        // Constraints — how element responds when parent frame is resized
        // horizontal: 'left'|'right'|'left-right'|'center'|'scale'
        // vertical:   'top' |'bottom'|'top-bottom'|'center'|'scale'
        constraints:  props.constraints  || { horizontal: 'left', vertical: 'top' },
        // Component system
        // mainId: id of the main component this is an instance of (null = not an instance)
        // _isMain: true on the master component element
        mainId:       props.mainId       || null,
        _isMain:      props._isMain      || false,
        // Instance overrides: map of prop name → overridden value
        overrides:    props.overrides    || {},
        // SVG / icon elements
        svgContent:   props.svgContent   || null,
        strokeColor:  props.strokeColor  || null,
        // AI / prototype: page slug target (wired to navigate_page)
        link:         props.link         || null,
        motion:       props.motion       || null,
        motionPreset: props.motionPreset || null,
        motionPresets: props.motionPresets || null,
        motionDuration: props.motionDuration ?? null,
        motionTrigger: props.motionTrigger || null,
        motionClasses: props.motionClasses || null,
      };

      if(props.responsive&&typeof props.responsive==='object')el.responsive=_cloneJson(props.responsive);
      CONTROL_KEYS.forEach(/** Update el.key from CONTROL_KEYS. */ key=>{if(props[key]!==undefined)el[key]=_cloneJson(props[key]);});
      _state.elements[id] = el;
      if (!_state.layerOrder.includes(id)) {
        _state.layerOrder.push(id);
      }
      _notify('elements');
      _notify('layerOrder');
      this.markDirty();
      return el;
    },

    // ── Batch add: inserts many elements with a single notification ──────────
    // Use this instead of looping addElement() — avoids O(n) renders.
    // props: array of element prop objects (same shape as addElement).
    // Returns array of created elements.
    /** Add elements. Returns created. Records undo history and marks the document as changed. */ addElements(propsArray) {
      if (!propsArray || !propsArray.length) return [];
      this.pushHistory();
      const created = [];
      const roots = _nestImportedElements(propsArray);
      roots.forEach(/** Update el.responsive, _state.elements.id from roots. */ props => {
        const id = props.id || _genId();
        const el = {
          id,
          type:         props.type         || 'rect',
          label:        props.label        || _capitalize(props.type || 'Rectangle'),
          x:            props.x            ?? 100,
          y:            props.y            ?? 100,
          width:        props.width        ?? 200,
          height:       props.height       ?? 120,
          borderRadius: props.borderRadius ?? 0,
          padding:      props.padding      ?? 0,
          opacity:      props.opacity      ?? 100,
          rotation:     props.rotation     ?? 0,
          fill:         props.fill         || (props.type === 'text' ? 'transparent' : '#E5E7EB'),
          fillType:     props.fillType     || 'solid',
          gradient:     props.gradient     || { angle: 90, stops: [{ color: '#000000', position: 0 }, { color: '#1A56DB', position: 100 }] },
          borderColor:  props.borderColor  || 'transparent',
          borderWidth:  props.borderWidth  ?? 0,
          shadow:       props.shadow       || { x:0, y:0, blur:0, spread:0, color:'rgba(0,0,0,0)' },
          shadows:      props.shadows      || [],
          imageFit:     props.imageFit     || 'cover',
          imageOffsetX: props.imageOffsetX ?? 50,
          imageOffsetY: props.imageOffsetY ?? 50,
          clipMask:     props.clipMask     || null,
          clipInset:    props.clipInset    ?? 0,
          blendMode:    props.blendMode    || 'normal',
          clipContent:  props.clipContent  ?? true,
          fontFamily:   props.fontFamily   || 'Inter, system-ui',
          fontSize:     props.fontSize     ?? 14,
          fontWeight:   props.fontWeight   ?? 400,
          lineHeight:   props.lineHeight   ?? 1.5,
          letterSpacing:props.letterSpacing?? 0,
          text:         props.text         || '',
          textColor:    props.textColor    || '#111827',
        preserveTextColor: !!props.preserveTextColor,
          textAlign:    props.textAlign    || 'left',
          textWrap:     props.textWrap     === true,
          verticalAlign: props.verticalAlign || 'center',
          italic:        props.italic        ?? false,
          underline:     props.underline     ?? false,
          strikethrough: props.strikethrough ?? false,
          textTransform: props.textTransform || 'none',
          textStyleId:   props.textStyleId   || null,
          textSpans:     props.textSpans     || [],
          src:          props.src          || null,
          templateImageSlot: props.templateImageSlot || props.imageSlot || null,
          templateNav:       props.templateNav || null,
          templateEditId:    props.templateEditId || null,
          visible:      props.visible      ?? true,
          locked:       props.locked       ?? false,
          codeOptions:  props.codeOptions  || { responsive: true, semantic: true, darkMode: false, cssTokens: true, a11y: true },
          rx:           props.rx           ?? null,
          ry:           props.ry           ?? null,
          points:       props.points       || null,
          penClosed:    props.penClosed    ?? false,
        penEvenOdd:   props.penEvenOdd   ?? false,
          penFill:      props.penFill      || 'none',
          autoLayout:   props.autoLayout   || null,
          alSizing:     props.alSizing     || 'fixed',
          constraints:  props.constraints  || { horizontal: 'left', vertical: 'top' },
          children:     props.children     || [],
          interactive: _cloneJson(props.interactive) || null,
          componentPart: _cloneJson(props.componentPart) || null,
          mainId:       props.mainId       || null,
          _isMain:      props._isMain      || false,
          overrides:    props.overrides    || {},
          link:         props.link         || null,
          motion:       props.motion       || null,
          motionPreset: props.motionPreset || null,
          motionPresets: props.motionPresets || null,
          motionDuration: props.motionDuration ?? null,
          motionTrigger: props.motionTrigger || null,
          motionClasses: props.motionClasses || null,
        };
        if (props.responsive && typeof props.responsive === 'object') {
          el.responsive = JSON.parse(JSON.stringify(props.responsive));
        }
        CONTROL_KEYS.forEach(/** Update el.k from CONTROL_KEYS. */ k => { if (props[k] !== undefined) el[k] = _cloneJson(props[k]); });
        _state.elements[id] = el;
        if (!_state.layerOrder.includes(id)) _state.layerOrder.push(id);
        created.push(el);
      });
      // Single notification for the entire batch — one render, not N renders
      _notify('elements');
      _notify('layerOrder');
      this.markDirty();
      return created;
    },

    /**
     * Update element props without pushing to history. Used during drag/resize frames.
     *
     * @param {string} id Existing element identifier.
     * @param {Object} props Properties applied without history or notification.
     */
    updateElementSilent(id, props) {
      if (!_state.elements[id]) return;
      Object.assign(_state.elements[id], props);
    },

    /**
     * Record a coalescible undo snapshot, update element properties, notify targeted rendering and queue the
     * document dirty state.
     *
     * @param {string} id Existing element identifier.
     * @param {Object} props Properties to apply within the history/notification workflow.
     */ updateElement(id, props) {
      if (!_state.elements[id]) return;
      const keys = Object.keys(props || {}).sort().join(',');
      this.pushHistory({ coalesceKey: keys ? ('el:' + id + ':' + keys) : ('el:' + id) });
      Object.assign(_state.elements[id], props);
      // 'elementChanged' carries the id so canvas.js can do a targeted dirty
      // render instead of a full renderAll. Fired before 'elements' so the
      // canvas dirty flag is set before any other subscriber sees 'elements'.
      _notify('elementChanged', id);
      _notify('elements');
      // Debounced dirty — immediate markDirty was freezing the UI via full-doc autosave.
      _scheduleDirty();
    },

    // ── Group editing ─────────────────────────────
    /** Read active group id. */ getActiveGroupId() { return _state._activeGroupId || null; },

    /** Select frame contents through disposable native selection proxies. */
    enterFrameEdit(id) {
      let rootId=id,targetId=id;
      if(_frameSession) {
        const proxy=_state.elements[id];
        rootId=_frameSession.rootId;targetId=proxy?._origChildId || id;
        this.exitGroupEdit();
      } else if(_state._activeGroupId)this.exitGroupEdit();
      const base=_state.elements[rootId];if(!base || !globalThis.FrameEdit || !globalThis.LayerActions)return false;
      const resolved=globalThis.FrameEdit.layoutTree(globalThis.CanvasFeatures?.resolveElement(base) || base);
      let geometry;
      try {geometry=globalThis.LayerActions.describe({elements:{[rootId]:resolved},order:[rootId]});}
      catch (_) {return false;}
      const opened=globalThis.FrameEdit.open(_state.elements,rootId,targetId,_state.activeBreakpointId || 'desktop',resolved,geometry);
      if(!opened)return false;
      _frameSession=opened.session;_state.elements=opened.elements;_state._activeGroupId=rootId;
      _state.layerOrder.push(...opened.ids);_notify('elements');_notify('layerOrder');return true;
    },
    getActiveFrameEdit() {return _frameSession?{rootId:_frameSession.rootId,targetId:_frameSession.targetId,bp:_frameSession.bp}:null;},

    /** Enter group edit. */ enterGroupEdit(groupId) {
      const group = _state.elements[groupId];
      if (!group || group.type !== 'group') return false;
      if (_state._activeGroupId) this.exitGroupEdit();

      _state._activeGroupId = groupId;

      (group.children || []).forEach(/** Update _state.elements.tid from the current entry. */ child => {
        const tid = groupId + '__' + child.id;
        _state.elements[tid] = {
          ...JSON.parse(JSON.stringify(child)),
          id: tid,
          _groupChild: true,
          _groupId: groupId,
          _origChildId: child.id,
          x: group.x + child.x,
          y: group.y + child.y,
        };
        if (!_state.layerOrder.includes(tid)) _state.layerOrder.push(tid);
      });

      _state.elements[groupId]._editing = true;
      _notify('elements');
      _notify('layerOrder');
      return true;
    },

    /** Exit group edit. */ exitGroupEdit() {
      if(_frameSession) {
        const rootId=_frameSession.rootId;
        _state.elements=_frameDocument();_frameSession=null;_state._activeGroupId=null;
        _state.layerOrder=_state.layerOrder.filter(id=>_state.elements[id]);
        _state.selectedElementId=_state.elements[rootId]?rootId:null;_state.selectedElementIds=_state.elements[rootId]?[rootId]:[];
        _notify('elements');_notify('layerOrder');_notify('selectedElementId');this.markDirty();return;
      }
      const groupId = _state._activeGroupId;
      if (!groupId) return;
      const group = _state.elements[groupId];

      const newChildren = [];
      const toRemove = [];
      _state.layerOrder.forEach(/** Collect this entry in newChildren and toRemove. */ id => {
        const el = _state.elements[id];
        if (el && el._groupId === groupId) {
          newChildren.push({
            ...JSON.parse(JSON.stringify(el)),
            id: el._origChildId,
            x: el.x - (group ? group.x : 0),
            y: el.y - (group ? group.y : 0),
            _groupChild: undefined,
            _groupId: undefined,
            _origChildId: undefined,
          });
          toRemove.push(id);
        }
      });

      toRemove.forEach(/** Update _state.layerOrder from toRemove. */ id => {
        delete _state.elements[id];
        _state.layerOrder = _state.layerOrder.filter(/** Exclude matching i and id. */ i => i !== id);
      });

      if (group) {
        // Clean internal props from children before storing
        const cleanChildren = newChildren.map(/** Reuse clean. */ c => {
          const clean = { ...c };
          delete clean._groupChild;
          delete clean._groupId;
          delete clean._origChildId;
          return clean;
        });
        group.children = cleanChildren;
        delete group._editing;
        if (cleanChildren.length) {
          const x1 = Math.min(...cleanChildren.map(/** Select c.x. */ c => c.x));
          const y1 = Math.min(...cleanChildren.map(/** Select c.y. */ c => c.y));
          const x2 = Math.max(...cleanChildren.map(/** Complete cleanChildren.map. */ c => c.x + (c.width || 0)));
          const y2 = Math.max(...cleanChildren.map(/** Complete cleanChildren.map. */ c => c.y + (c.height || 0)));
          const dx = x1, dy = y1;
          group.x += dx;
          group.y += dy;
          group.width  = Math.max(1, x2 - x1);
          group.height = Math.max(1, y2 - y1);
          group.children = cleanChildren.map(/** Build a result with x, y. */ c => ({ ...c, x: c.x - dx, y: c.y - dy }));
        }
      }

      _state._activeGroupId = null;
      _state.selectedElementId  = groupId;
      _state.selectedElementIds = groupId ? [groupId] : [];

      _notify('elements');
      _notify('layerOrder');
      _notify('selectedElementId');
    },

    /** Update group child. Records undo history. */ updateGroupChild(tempId, props) {
      if (!_state.elements[tempId]) return;
      const keys = Object.keys(props || {}).sort().join(',');
      this.pushHistory({ coalesceKey: keys ? ('el:' + tempId + ':' + keys) : ('el:' + tempId) });
      Object.assign(_state.elements[tempId], props);
      _notify('elementChanged', tempId);
      _notify('elements');
      if (_state.selectedElementId === tempId) _notify('selectedElementId');
    },

    /** Update group child silent. */ updateGroupChildSilent(tempId, props) {
      if (!_state.elements[tempId]) return;
      const keys=Object.keys(props).sort();
      if(_frameSession && keys.length && keys.every(key=>!['x','y','width','height','rotation'].includes(key)))this.pushHistory({coalesceKey:'el:'+tempId+':'+keys.join(',')});
      Object.assign(_state.elements[tempId], props);
    },

    /** Delete a selection in one transaction, including interactions with removed descendants. */
    deleteElements(ids, options = {}) {
      const requested=[...new Set(ids || [])];
      if(_state._activeGroupId && requested.includes(_state._activeGroupId))this.exitGroupEdit();
      const selected=requested.filter(id=>_state.elements[id] && (options.force || !_state.elements[id].locked));
      if(!selected.length)return [];
      const removed=new Set(),removedForms=new Set();
      const collect=node=>{
        if(!node || typeof node!=='object')return;
        if(node.id)removed.add(node.id);
        if(node.type==='form-container'&&node.formName)removedForms.add(node.formName);
        (node.children || []).forEach(collect);
        for(const variant of Object.values(node.responsive || {}))(variant.children || []).forEach(collect);
      };
      selected.forEach(id=>{const el=_state.elements[id];collect(el._groupChild?{...el,id:el._origChildId}:el);});
      const links=_state.protoLinks.filter(link=>!['sourceId','targetFrameId','scrollTargetId','validationTargetId'].some(key=>removed.has(link[key])));
      const changedLinks=links.length!==_state.protoLinks.length;
      this.pushHistory({includeProtoLinks:changedLinks});
      for(const id of selected){
        const el=_state.elements[id];delete _state.elements[id];
        if(el._groupChild && el._groupId && _state.elements[el._groupId]){
          const parent=_state.elements[el._groupId];
          if(parent.children)parent.children=parent.children.filter(child=>child.id!==el._origChildId);
        }
      }
      const anchors=new Set([...removed].map(id=>'#more-'+id));
      removedForms.forEach(name=>anchors.add('#'+name));
      const unlink=node=>{
        if(anchors.has(node.link))node.link=null;
        (node.children || []).forEach(unlink);
        for(const variant of Object.values(node.responsive || {})){
          if(anchors.has(variant.link))variant.link=null;
          (variant.children || []).forEach(unlink);
        }
      };
      Object.values(_state.elements).forEach(unlink);
      if(_frameSession)unlink(_frameSession.resolvedRoot);
      const deleted=new Set(selected);
      _state.layerOrder=_state.layerOrder.filter(id=>!deleted.has(id));
      _state.selectedElementIds=_state.selectedElementIds.filter(id=>!deleted.has(id));
      if(deleted.has(_state.selectedElementId))_state.selectedElementId=_state.selectedElementIds.at(-1)||null;
      if(changedLinks){_state.protoLinks=links;_notify('protoLinks');}
      _notify('elements');_notify('layerOrder');_notify('selectedElementId');this.markDirty();
      return selected;
    },
    /** Delete one layer through the same atomic path as a multi-selection. */
    deleteElement(id) {return this.deleteElements([id]);},

    /**
     * Clone a batch of layers and nested content with new IDs, remap copied forms/component
     * references/interactions, then commit one undoable insertion.
     *
     * @param {Array<Object>} items Source root layers to copy.
     * @param {Object} options Offset, rename preference and optional copied interaction list.
     * @returns {Array<Object>} Inserted root elements with remapped identities.
     */ insertCopies(items, options = {}) {
      const { copies, links } = _cloneLayerBatch(items, options);
      if (!copies.length) return [];
      this.pushHistory({ includeProtoLinks: links.length > 0 });
      copies.forEach(/** Update _state.elements from copies. */ el => { _state.elements[el.id] = el; _state.layerOrder.push(el.id); });
      if (links.length) { _state.protoLinks.push(...links); _notify('protoLinks'); }
      _notify('elements'); _notify('layerOrder'); this.markDirty();
      return copies;
    },

    /**
     * Duplicate the requested existing root layers as one offset batch while retaining their full data and
     * internal references.
     *
     * @param {string[]} ids Existing root element identifiers.
     * @returns {Array<Object>} New root elements from the single copy transaction.
     */ duplicateElements(ids) {
      return this.insertCopies((ids || []).map(/** Select state.elements.id. */ id => _state.elements[id]).filter(Boolean), { rename: true });
    },

    /** Duplicate one root layer through the batch copy path and return its new element, or null when it cannot be copied. */ duplicateElement(id) {
      return this.duplicateElements([id])[0] || null;
    },

    // ── Group / Ungroup ───────────────────────────
    /** Compute group elements. Returns group. Records undo history and marks the document as changed. */ groupElements(ids) {
      if (!ids || ids.length < 2) return null;
      // Filter out promoted group children — cannot group them
      const els = ids.map(/** Select state.elements.id. */ id => _state.elements[id]).filter(/** Reuse el and exclude el. group child. */ el => el && !el._groupChild);
      if (els.length < 2) return null;
      ids = els.map(/** Select e.id. */ e => e.id);

      this.pushHistory();

      const x1 = Math.min(...els.map(/** Select e.x. */ e => e.x));
      const y1 = Math.min(...els.map(/** Select e.y. */ e => e.y));
      const x2 = Math.max(...els.map(/** Combine e.x and e.width. */ e => e.x + e.width));
      const y2 = Math.max(...els.map(/** Combine e.y and e.height. */ e => e.y + e.height));

      const children = els.map(/** Build a result with x, y. */ e => ({
        ...JSON.parse(JSON.stringify(e)),
        x: e.x - x1,
        y: e.y - y1,
      }));

      ids.forEach(/** Update _state.layerOrder from ids. */ id => {
        delete _state.elements[id];
        _state.layerOrder = _state.layerOrder.filter(/** Exclude matching i and id. */ i => i !== id);
      });

      const groupId = _genId();
      const group = {
        id: groupId, type: 'group', label: 'Group',
        x: x1, y: y1, width: x2 - x1, height: y2 - y1,
        borderRadius: 0, padding: 0, opacity: 100, rotation: 0,
        fill: 'transparent', borderColor: 'transparent', borderWidth: 0,
        shadow: { x:0, y:0, blur:0, spread:0, color:'rgba(0,0,0,0)' },
        fontFamily: 'Inter, system-ui', fontSize: 14, fontWeight: 400,
        lineHeight: 1.5, letterSpacing: 0, text: '', textColor: '#111827',
        textAlign: 'left', src: null, visible: true, locked: false,
        children,
        codeOptions: { responsive:true, semantic:true, darkMode:false, cssTokens:true, a11y:true },
        rx: null, ry: null,
      };

      _state.elements[groupId] = group;
      _state.layerOrder.push(groupId);
      _state.selectedElementId  = groupId;
      _state.selectedElementIds = [groupId];

      _notify('elements');
      _notify('layerOrder');
      _notify('selectedElementId');
      this.markDirty();
      return group;
    },

    /** Compute ungroup elements. Returns restored ids. Records undo history and marks the document as changed. */ ungroupElements(id) {
      const group = _state.elements[id];
      if (!group || group.type !== 'group') return [];

      this.pushHistory();

      const restoredIds = [];
      const insertIdx   = _state.layerOrder.indexOf(id);

      (group.children || []).forEach(/** Update _state.elements.restoredId from the current entry. */ (child, i) => {
        const restoredId = _genId();
        const restored   = {
          ...JSON.parse(JSON.stringify(child)),
          id: restoredId,
          x:  child.x + group.x,
          y:  child.y + group.y,
        };
        _state.elements[restoredId] = restored;
        _state.layerOrder.splice(insertIdx + i, 0, restoredId);
        restoredIds.push(restoredId);
      });

      delete _state.elements[id];
      _state.layerOrder = _state.layerOrder.filter(/** Exclude matching i and id. */ i => i !== id);

      _state.selectedElementIds = restoredIds;
      _state.selectedElementId  = restoredIds[restoredIds.length - 1] || null;

      _notify('elements');
      _notify('layerOrder');
      _notify('selectedElementId');
      this.markDirty();
      return restoredIds;
    },

    /** Reorder layer. Records undo history. */ reorderLayer(id, direction) {
      const idx = _state.layerOrder.indexOf(id);
      if (idx === -1) return;
      const newIdx = direction === 'up' ? idx + 1 : idx - 1;
      if (newIdx < 0 || newIdx >= _state.layerOrder.length) return;
      this.pushHistory();
      [_state.layerOrder[idx], _state.layerOrder[newIdx]] =
        [_state.layerOrder[newIdx], _state.layerOrder[idx]];
      _notify('layerOrder');
    },

    /** Move to front. Records undo history. */ moveToFront(id) {
      const idx = _state.layerOrder.indexOf(id);
      if (idx === -1 || idx === _state.layerOrder.length - 1) return;
      this.pushHistory();
      _state.layerOrder.splice(idx, 1);
      _state.layerOrder.push(id);
      _notify('layerOrder');
    },

    /** Move to back. Records undo history. */ moveToBack(id) {
      const idx = _state.layerOrder.indexOf(id);
      if (idx === -1 || idx === 0) return;
      this.pushHistory();
      _state.layerOrder.splice(idx, 1);
      _state.layerOrder.unshift(id);
      _notify('layerOrder');
    },

    // ── Variables ─────────────────────────────────
    /** Read variables. Returns the parsed JSON value. */ getVariables()  { return JSON.parse(JSON.stringify(_state.variables || [])); },
    /** Add variable. Returns vr. */ addVariable(v) {
      const id = 'var-' + Date.now().toString(36);
      const vr = { id, name: v.name || 'Variable', type: v.type || 'color',
                   collection: v.collection || 'Default Collection',
                   modes: v.modes || { Default: v.value ?? '' } };
      _state.variables.push(vr);
      _notify('variables');
      return vr;
    },
    /** Update variable. */ updateVariable(id, patch) {
      const v = _state.variables.find(/** Match v.id to id. */ v => v.id === id);
      if (!v) return;
      Object.assign(v, patch);
      _notify('variables');
    },
    /** Delete variable. */ deleteVariable(id) {
      _state.variables = _state.variables.filter(/** Exclude matching v.id and id. */ v => v.id !== id);
      _notify('variables');
    },
    /** Read variable collections. Returns an array. */ getVariableCollections() { return [...(_state.variableCollections || ['Default Collection'])]; },
    /** Add variable collection. */ addVariableCollection(name) {
      if (!_state.variableCollections.includes(name)) {
        _state.variableCollections.push(name);
        _notify('variables');
      }
    },

    // ── Proto Links ───────────────────────────────
    /** Resolve proto source id. Returns the value selected by the condition. */ _resolveProtoSourceId(sourceId) {
      const el = _state.elements[sourceId];
      return (el && el._groupChild && el._origChildId) ? el._origChildId : sourceId;
    },
    /** Read proto links. Returns the parsed JSON value. */ getProtoLinks()  { return JSON.parse(JSON.stringify(_state.protoLinks || [])); },
    /** Set proto links. */ setProtoLinks(links) {
      _state.protoLinks = JSON.parse(JSON.stringify(links || []));
      _notify('protoLinks');
    },
    /** Read proto links from. Returns the result of filter. */ getProtoLinksFrom(sourceId) {
      const realId = this._resolveProtoSourceId(sourceId);
      return (_state.protoLinks || []).filter(/** Match l.source id to real id. */ l => l.sourceId === realId);
    },
    /** Add proto link. Returns l. Records undo history and marks the document as changed. */ addProtoLink(link) {
      this.pushHistory({includeProtoLinks:true});
      const id = 'link-' + Date.now().toString(36) + '-' + (_state._nextId++);
      const sourceId = this._resolveProtoSourceId(link.sourceId);
      const l  = {
        id,
        sourceId:       sourceId,
        targetFrameId:  link.targetFrameId  || null,
        targetPageId:   link.targetPageId   || null,
        trigger:        link.trigger        || 'click',
        action:         link.action         || 'navigate',
        overlayPosition: link.overlayPosition || 'center',
        overlayBackground: link.overlayBackground || 'rgba(0,0,0,0.4)',
        // URL / external
        url:            link.url            || '',
        externalTarget: link.externalTarget || '_blank',
        // In-page anchor
        anchor:         link.anchor         || '',
        scrollTargetId: link.scrollTargetId || null,
        validationTargetId: link.validationTargetId || null,
        // Transition animation
        animation:      link.animation      || 'none',
        // Scroll-to behaviour
        scrollBehavior: link.scrollBehavior || 'smooth',
      };
      // Multiple interactions per element are allowed — just push
      _state.protoLinks = _state.protoLinks || [];
      _state.protoLinks.push(l);
      _notify('protoLinks');this.markDirty();
      return l;
    },
    /** Update proto link. Records undo history and marks the document as changed. */ updateProtoLink(linkId, patch) {
      // linkId may be a link.id (preferred) or a sourceId (legacy fallback)
      const links = _state.protoLinks || [];
      let idx = links.findIndex(/** Match l.id to link id. */ l => l.id === linkId);
      if (idx === -1) {
        // Legacy: resolve by sourceId
        const realId = this._resolveProtoSourceId(linkId);
        idx = links.findIndex(/** Match l.source id to real id. */ l => l.sourceId === realId);
      }
      if (idx === -1 || Object.keys(patch).every(/** Check whether. */ key=>Object.is(_state.protoLinks[idx][key],patch[key]))) return;
      this.pushHistory({includeProtoLinks:true});
      _state.protoLinks[idx] = { ..._state.protoLinks[idx], ...patch };
      _notify('protoLinks');this.markDirty();
    },
    /** Remove proto link. Records undo history and marks the document as changed. */ removeProtoLink(sourceId) {
      const realId = this._resolveProtoSourceId(sourceId);
      if(!(_state.protoLinks||[]).some(/** Match link.source id to real id. */ link=>link.sourceId===realId))return;
      this.pushHistory({includeProtoLinks:true});
      _state.protoLinks = (_state.protoLinks || []).filter(/** Exclude matching l.source id and real id. */ l => l.sourceId !== realId);
      _notify('protoLinks');this.markDirty();
    },
    /** Remove proto link by id. Records undo history and marks the document as changed. */ removeProtoLinkById(linkId) {
      if(!(_state.protoLinks||[]).some(/** Match link.id to link id. */ link=>link.id===linkId))return;
      this.pushHistory({includeProtoLinks:true});
      _state.protoLinks = (_state.protoLinks || []).filter(/** Exclude matching l.id and link id. */ l => l.id !== linkId);
      _notify('protoLinks');this.markDirty();
    },

    /** Read edit generation. Returns edit generation. */ getEditGeneration() { return _editGeneration; },

    /** Advance persistent edit bookkeeping and notify that the document needs saving. */ markDirty() {
      _editGeneration++;
      if (_dirtyTimer) { clearTimeout(_dirtyTimer); _dirtyTimer = null; }
      if (!_state.isDirty) { _state.isDirty = true; _notify('isDirty'); }
    },

    /** Soft dirty for hot paths (prop edits) — coalesces autosave kicks. */
    scheduleDirty() { _scheduleDirty(); },

    // Fire the 'elements' event without cloning — use after updateElementSilent()
    // when you need subscribers (canvas, layers panel) to refresh, but don't want
    // the overhead of State.set('elements', State.getAllElements()).
    /** Notify element subscribers after a batch of silent mutations without cloning the live element map. */ notifyElements() { _notify('elements'); },

    /** Mark saved. */ markSaved() {
      _state.isDirty = false;
      _state.lastSaved = new Date();
      _notify('isDirty');
    },

    /**
     * Push active-page canvas onto the undo stack.
     * @param {{ coalesceKey?: string }} [opts] — same key within ~450ms skips a new entry
     *   (keeps the first pre-edit snapshot for typing / nudges).
     */
    pushHistory(opts) {
      if (_historyPaused > 0) return;
      opts = opts || {};
      const coalesceKey = opts.coalesceKey || null;
      const now = (typeof performance !== 'undefined' && performance.now)
        ? performance.now()
        : Date.now();
      if (coalesceKey && _state.history.past.length) {
        const last = _state.history.past[_state.history.past.length - 1];
        if (last && last._coalesceKey === coalesceKey && (now - (last._t || 0)) < HISTORY_COALESCE_MS) {
          last._t = now;
          _state.history.future.length = 0;
          return;
        }
      }
      const snap = _snapshotCanvas(opts);
      snap._coalesceKey = coalesceKey;
      snap._t = now;
      _state.history.past.push(snap);
      _state.history.future.length = 0;
      _trimHistoryStack(_state.history.past);
    },

    /** Pause history. */ pauseHistory() { _historyPaused += 1; },
    /** Resume history. */ resumeHistory() { _historyPaused = Math.max(0, _historyPaused - 1); },

    /** Compute run without history. Returns the result of fn. */ runWithoutHistory(fn) {
      this.pauseHistory();
      try { return fn(); }
      finally { this.resumeHistory(); }
    },

    /** Compute run without history async. Returns the result of fn. */ async runWithoutHistoryAsync(fn) {
      this.pauseHistory();
      try { return await fn(); }
      finally { this.resumeHistory(); }
    },

    /** Wipe canvas layers without pushing history (import / convert). */
    clearCanvasSilent() {
      _frameSession=null;_state._activeGroupId=null;
      _state.elements = {};
      _state.layerOrder = [];
      _state.selectedElementId = null;
      _state.selectedElementIds = [];
      _notify('elements');
      _notify('layerOrder');
      _notify('selectedElementId');
    },

    /** Restore the preceding canvas snapshot, move the current state into redo history and notify the affected editor views. */ undo() {
      if (_state.history.past.length === 0) return false;
      if(_frameSession)this.exitGroupEdit();
      // Exit group edit before undoing — promoted children would be orphaned
      if (_state._activeGroupId) {
        const toRemove = _state.layerOrder.filter(/** Select state.elements.id and select state.elements.id. group child. */ id => _state.elements[id] && _state.elements[id]._groupChild);
        toRemove.forEach(/** Visit each entry while preparing state. */ id => { delete _state.elements[id]; });
        _state.layerOrder = _state.layerOrder.filter(/** Exclude to remove.includes. */ id => !toRemove.includes(id));
        if (_state.elements[_state._activeGroupId]) delete _state.elements[_state._activeGroupId]._editing;
        _state._activeGroupId = null;
      }
      const current = _snapshotCanvas({includeTextStyles:'textStyles' in _state.history.past.at(-1),includeProtoLinks:'protoLinks' in _state.history.past.at(-1),sitePages:!!_state.history.past.at(-1).sitePagesSnapshot,pagePresence:_state.history.past.at(-1).pagePresence});
      _state.history.future.push(current);
      _trimHistoryStack(_state.history.future);
      const snap = _state.history.past.pop();

      // If this snapshot belongs to a different page, switch to it first.
      // We do NOT flush the current live canvas — the snapshot is the source of truth.
      if (snap.pageId && snap.pageId !== _state.activePageId) {
        const pg = _state.pages.find(/** Match p.id to snap.page id. */ p => p.id === snap.pageId);
        if (pg) {
          // Save current page's canvas without touching history
          const cur = _state.pages.find(/** Match p.id to state.active page id. */ p => p.id === _state.activePageId);
          if (cur) {
            cur.elements   = _cloneForHistory(_state.elements);
            cur.layerOrder = [..._state.layerOrder];
          }
          _state.activePageId = snap.pageId;
          _state.frameWidth   = pg.frameWidth  || 1440;
          _state.frameHeight  = pg.frameHeight || 900;
          _state.framePreset  = pg.framePreset || '1440x900';
          _notify('pages');
          _notify('frameWidth');
        }
      }

      _applySnapshotFields(snap);
      _restoreHistorySelection(snap);
      _notify('elements');
      _notify('layerOrder');
      _notify('selectedElementId');
      _notify('frameWidth');
      if (typeof Canvas !== 'undefined') {
        if (Canvas.invalidatePassthrough) Canvas.invalidatePassthrough();
        else if (Canvas.renderAll) Canvas.renderAll();
      }
      if (typeof TemplateImages !== 'undefined' && TemplateImages.renderPanel) {
        TemplateImages.renderPanel();
      }
      if (typeof Pages !== 'undefined' && Pages.render) Pages.render();
      this.markDirty();
      return true;
    },

    /** Reapply a future snapshot after undo, preserving the current state as a past snapshot and refreshing the editor views. */ redo() {
      if(_frameSession)this.exitGroupEdit();
      if (_state.history.future.length === 0) return false;
      const current = _snapshotCanvas({includeTextStyles:'textStyles' in _state.history.future.at(-1),includeProtoLinks:'protoLinks' in _state.history.future.at(-1),sitePages:!!_state.history.future.at(-1).sitePagesSnapshot,pagePresence:_state.history.future.at(-1).pagePresence});
      _state.history.past.push(current);
      _trimHistoryStack(_state.history.past);
      const snap = _state.history.future.pop();

      if (snap.pageId && snap.pageId !== _state.activePageId) {
        const pg = _state.pages.find(/** Match p.id to snap.page id. */ p => p.id === snap.pageId);
        if (pg) {
          const cur = _state.pages.find(/** Match p.id to state.active page id. */ p => p.id === _state.activePageId);
          if (cur) {
            cur.elements   = _cloneForHistory(_state.elements);
            cur.layerOrder = [..._state.layerOrder];
          }
          _state.activePageId = snap.pageId;
          _state.frameWidth   = pg.frameWidth  || 1440;
          _state.frameHeight  = pg.frameHeight || 900;
          _state.framePreset  = pg.framePreset || '1440x900';
          _notify('pages');
          _notify('frameWidth');
        }
      }

      _applySnapshotFields(snap);
      _restoreHistorySelection(snap);
      _notify('elements');
      _notify('layerOrder');
      _notify('selectedElementId');
      _notify('frameWidth');
      if (typeof Canvas !== 'undefined') {
        if (Canvas.invalidatePassthrough) Canvas.invalidatePassthrough();
        else if (Canvas.renderAll) Canvas.renderAll();
      }
      if (typeof TemplateImages !== 'undefined' && TemplateImages.renderPanel) {
        TemplateImages.renderPanel();
      }
      if (typeof Pages !== 'undefined' && Pages.render) Pages.render();
      this.markDirty();
      return true;
    },

    /** Compute debug. Returns the parsed JSON value. */ debug() { return JSON.parse(JSON.stringify(_state)); },

    // ── Component system ──────────────────────────
    // A "main component" is any element with _isMain:true.
    // An "instance" is any element with mainId pointing to a main component.
    // Instances inherit all properties from their main EXCEPT those listed in overrides.
    // Overridable props: fill, fillType, gradient, text, textColor, src, opacity,
    //                    borderColor, borderWidth, borderRadius, shadow, shadows.

    /** Promote the selected element to a main component. Returns the main element. */
    makeComponent(id) {
      const el = _state.elements[id];
      if (!el) return null;
      // Delegate to Components module if available (it handles propagation + UI)
      if (window.Components && typeof Components.makeComponent === 'function') {
        return Components.makeComponent(id);
      }
      this.pushHistory();
      el._isMain   = true;
      el.mainId    = null;
      el.type      = 'component';
      el.overrides = {};
      el.children  = el.children  || [];
      el.slots     = el.slots     || {};
      el.variants  = el.variants  || [];
      _notify('elements');
      _notify('selectedElementId');
      this.markDirty();
      return el;
    },

    /** Create an instance of a main component, placed offset from the original. */
    createInstance(mainId, opts) {
      // Delegate to Components module if available
      if (window.Components && typeof Components.createInstance === 'function') {
        return Components.createInstance(mainId, opts || {});
      }
      const main = _state.elements[mainId];
      if (!main || !main._isMain) return null;
      this.pushHistory();
      const id = _genId();
      const inst = {
        ...JSON.parse(JSON.stringify(main)),
        id,
        label:      main.label,
        x:          (opts && opts.x != null) ? opts.x : main.x + 24,
        y:          (opts && opts.y != null) ? opts.y : main.y + 24,
        _isMain:    false,
        mainId,
        overrides:  {},
        slotValues: {},
        _activeVariant: null,
        type:       'component',
      };
      _state.elements[id] = inst;
      _state.layerOrder.push(id);
      _state.selectedElementId  = id;
      _state.selectedElementIds = [id];
      _notify('elements');
      _notify('layerOrder');
      _notify('selectedElementId');
      this.markDirty();
      return inst;
    },

    /**
     * Update a property on a main component, propagating to all instances
     * unless the instance has that property in its overrides.
     */
    updateMainComponent(mainId, props) {
      if(window.Components?.updateMain)return Components.updateMain(mainId,props);
      const main = _state.elements[mainId];
      if (!main || !main._isMain) return;
      this.pushHistory();
      Object.assign(main, props);
      // Propagate to instances
      const OVERRIDABLE = new Set(['fill','fillType','gradient','text','textColor','src',
        'opacity','borderColor','borderWidth','borderRadius','shadow','shadows',
        'fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','textAlign']);
      Object.values(_state.elements).forEach(/** Visit each entry while preparing state. */ el => {
        if (el.mainId !== mainId) return;
        const toApply = {};
        Object.keys(props).forEach(/** Update toApply.k from Object.keys. */ k => {
          // Only propagate if NOT overridden on this instance
          if (!['id','x','y','rotation','visible','locked','label','mainId','_isMain','overrides','slotValues','slots','variants','_activeVariant'].includes(k) && (!el.overrides || !(k in el.overrides))) {
            toApply[k] = _cloneJson(props[k]);
          }
        });
        if (Object.keys(toApply).length) Object.assign(el, toApply);
      });
      _notify('elements');
      _notify('selectedElementId');
      this.markDirty();
    },

    /**
     * Set an override on an instance. Detaches that prop from the main component.
     * Calling with value === undefined removes the override (re-syncs to main).
     */
    setInstanceOverride(instanceId, propKey, value) {
      if(window.Components?.setInstanceOverride)return Components.setInstanceOverride(instanceId,propKey,value);
      const inst = _state.elements[instanceId];
      if (!inst || !inst.mainId) return;
      this.pushHistory();
      if (value === undefined) {
        // Remove override — sync back from main
        delete inst.overrides[propKey];
        const main = _state.elements[inst.mainId];
        if (main) inst[propKey] = JSON.parse(JSON.stringify(main[propKey]));
      } else {
        inst.overrides[propKey] = true;
        inst[propKey] = value;
      }
      _notify('elements');
      _notify('selectedElementId');
      this.markDirty();
    },

    /** Detach an instance from its main — makes it a standalone element. */
    detachInstance(id) {
      if (window.Components && typeof Components.detachInstance === 'function') {
        return Components.detachInstance(id);
      }
      const el = _state.elements[id];
      if (!el || !el.mainId) return;
      this.pushHistory();
      el.mainId      = null;
      el.overrides   = {};
      el.slotValues  = {};
      el._isMain     = false;
      el.type        = 'rect';
      el.label       = el.label + ' (detached)';
      _notify('elements');
      _notify('selectedElementId');
      this.markDirty();
    },

    /** Read main components. Returns a derived array. */ getMainComponents() {
      return Object.values(_state.elements).filter(/** Select el. is main. */ el => el._isMain);
    },

    /** Read instances. Returns a derived array. */ getInstances(mainId) {
      return Object.values(_state.elements).filter(/** Match el.main id to main id. */ el => el.mainId === mainId);
    },

    // ── Variants ──────────────────────────────────
    /**
     * Add a variant to a main component.
     * Each variant is a named set of property overrides (e.g. { name:'Hover', fill:'#1A56DB' }).
     * Returns the new variant object.
     */
    addVariant(mainId, name) {
      const main = _state.elements[mainId];
      if (!main || !main._isMain) return null;
      this.pushHistory();
      if (!main.variants) main.variants = [];
      const variant = { id: _genId(), name: name || `Variant ${main.variants.length + 1}`, props: {} };
      main.variants.push(variant);
      _notify('elements');
      _notify('selectedElementId');
      this.markDirty();
      return variant;
    },

    /**
     * Update properties of a specific variant on a main component.
     */
    updateVariant(mainId, variantId, props) {
      const main = _state.elements[mainId];
      if (!main || !main._isMain || !main.variants) return;
      const variant = main.variants.find(/** Match v.id to variant id. */ v => v.id === variantId);
      if (!variant) return;
      this.pushHistory();
      Object.assign(variant.props, props);
      _notify('elements');
      _notify('selectedElementId');
      this.markDirty();
    },

    /**
     * Rename a variant.
     */
    renameVariant(mainId, variantId, name) {
      const main = _state.elements[mainId];
      if (!main || !main._isMain || !main.variants) return;
      const variant = main.variants.find(/** Match v.id to variant id. */ v => v.id === variantId);
      if (!variant) return;
      this.pushHistory();
      variant.name = name;
      _notify('elements');
      _notify('selectedElementId');
      this.markDirty();
    },

    /**
     * Delete a variant from a main component.
     */
    deleteVariant(mainId, variantId) {
      const main = _state.elements[mainId];
      if (!main || !main._isMain || !main.variants) return;
      this.pushHistory();
      main.variants = main.variants.filter(/** Exclude matching v.id and variant id. */ v => v.id !== variantId);
      _notify('elements');
      _notify('selectedElementId');
      this.markDirty();
    },

    /**
     * Apply a variant's props onto an instance (previewing the variant state).
     * Stores the active variant id on the instance.
     */
    applyVariantToInstance(instanceId, variantId) {
      const inst = _state.elements[instanceId];
      if (!inst || !inst.mainId) return;
      const main = _state.elements[inst.mainId];
      if (!main || !main.variants) return;
      this.pushHistory();
      if (variantId === null) {
        // Revert to base — remove all variant-applied props
        inst._activeVariant = null;
        const OVERRIDABLE = ['fill','fillType','gradient','text','textColor','src',
          'opacity','borderColor','borderWidth','borderRadius','shadow','shadows',
          'fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','textAlign'];
        OVERRIDABLE.forEach(/** Update inst.k from OVERRIDABLE. */ k => {
          if (!(inst.overrides && inst.overrides[k])) {
            inst[k] = JSON.parse(JSON.stringify(main[k]));
          }
        });
      } else {
        const variant = main.variants.find(/** Match v.id to variant id. */ v => v.id === variantId);
        if (!variant) return;
        inst._activeVariant = variantId;
        Object.entries(variant.props).forEach(/** Update inst.k from Object.entries. */ ([k, v]) => {
          if (!(inst.overrides && inst.overrides[k])) {
            inst[k] = JSON.parse(JSON.stringify(v));
          }
        });
      }
      _notify('elements');
      _notify('selectedElementId');
      this.markDirty();
    },

    // ── Constraints ───────────────────────────────
    /**
     * Apply constraints to all elements when the frame is resized.
     * Call this after updating frameWidth/frameHeight with the old and new dimensions.
     *
     * Constraint values:
     *   horizontal: 'left'         — fixed distance from left edge (default, keeps x)
     *               'right'        — fixed distance from right edge
     *               'left-right'   — fixed distance from both edges (scales width)
     *               'center'       — fixed distance from horizontal center
     *               'scale'        — scale x+width proportionally
     *   vertical:   same semantics, top/bottom/top-bottom/center/scale
     */
    applyConstraints(oldW, oldH, newW, newH) {
      if (oldW === newW && oldH === newH) return;
      let changed = false;
      Object.values(_state.elements).forEach(/** Update x, width, y from Object.values. */ el => {
        if (el._groupChild || el._isMain === undefined) return;
        const c = el.constraints || { horizontal: 'left', vertical: 'top' };
        let { x, y, width, height } = el;

        // Horizontal
        const dW = newW - oldW;
        switch (c.horizontal) {
          case 'right':
            x = x + dW;
            break;
          case 'left-right':
            width = Math.max(10, width + dW);
            break;
          case 'center':
            x = x + dW / 2;
            break;
          case 'scale':
            x     = (x / oldW) * newW;
            width = (width / oldW) * newW;
            break;
          // 'left': x stays fixed — no change
        }

        // Vertical
        const dH = newH - oldH;
        switch (c.vertical) {
          case 'bottom':
            y = y + dH;
            break;
          case 'top-bottom':
            height = Math.max(10, height + dH);
            break;
          case 'center':
            y = y + dH / 2;
            break;
          case 'scale':
            y      = (y / oldH) * newH;
            height = (height / oldH) * newH;
            break;
          // 'top': y stays fixed — no change
        }

        x = Math.round(x); y = Math.round(y);
        width = Math.round(width); height = Math.round(height);

        if (el.x !== x || el.y !== y || el.width !== width || el.height !== height) {
          el.x = x; el.y = y; el.width = width; el.height = height;
          changed = true;
        }
      });
      if (changed) {
        _notify('elements');
        this.markDirty();
      }
    },

    // ── Pages ─────────────────────────────────────

    /** Save live canvas back into the active page record. */
    _flushActivePage() {
      const pid = _state.activePageId;
      if (!pid) return;
      const pg = _state.pages.find(/** Match p.id to pid. */ p => p.id === pid);
      if (!pg) return;
      // Share media string refs — full JSON clone of base64 images stalls the UI.
      pg.elements    = _cloneForHistory(_frameDocument());
      pg.layerOrder  = _state.layerOrder.filter(id=>pg.elements[id]);
      pg.frameWidth  = _state.frameWidth;
      pg.frameHeight = _state.frameHeight;
      pg.framePreset = _state.framePreset;
      pg.desktopFrameSize=_cloneForHistory(_state.activeBreakpointId==='desktop'?{width:_state.frameWidth,height:_state.frameHeight}:_state.desktopFrameSize);
      pg.rawPageHtml = _state.rawPageHtml ?? pg.rawPageHtml ?? null;
      pg.rawPageHtmlDirty = !!_state.rawPageHtmlDirty;
      pg.htmlResponsive = _cloneForHistory(_state.htmlResponsive || {});
    },

    /**
     * One copy of the open page, then the page list as already stored.
     * Callers stringify this once. Do not clone it again.
     */
    captureDocument() {
      this._flushActivePage();
      const pages = _state.pages || [];
      const active = pages.find(/** Match p.id to state.active page id. */ p => p.id === _state.activePageId);
      const elements=active?.elements||_frameDocument();
      return {
        version: 3,
        elements,
        layerOrder: (active?.layerOrder||_state.layerOrder).filter(id=>elements[id]),
        fileName: _state.fileName,
        frameWidth: _state.frameWidth,
        frameHeight: _state.frameHeight,
        framePreset: _state.framePreset,
        tokens: _state.tokens,
        brandKitId: _state.brandKitId || null,
        brandKitLabel: _state.brandKitLabel || '',
        contentCollections: _state.contentCollections || [],
        assetIds: Array.isArray(_state.assetIds) ? _state.assetIds : [],
        variables: _state.variables,
        variableCollections: _state.variableCollections,
        textStyles: _state.textStyles,
        pages: pages,
        activePageId: _state.activePageId,
        protoLinks: _state.protoLinks || [],
        breakpoints: _state.breakpoints,
        activeBreakpointId: _state.activeBreakpointId,
        autoResponsive: _state.autoResponsive !== false,
        rawPageHtml: _state.rawPageHtml ?? null,
        rawPageHtmlDirty: !!_state.rawPageHtmlDirty,
        templateNavigation: _state.templateNavigation,
        templateBundlePages: _state.templateBundlePages,
      };
    },

    /** Read pages. Returns a derived array. */ getPages()        { return _state.pages.map(/** Build a result with id, name. */ p => ({ id: p.id, name: p.name })); },
    /** Read active page id. Returns active page id from _state. */ getActivePageId() { return _state.activePageId; },
    /** Read active page. */ getActivePage()   { return _state.pages.find(/** Match p.id to state.active page id. */ p => p.id === _state.activePageId) || null; },

    /** Add page. Returns pg. Marks the document as changed. */ addPage(name) {
      const id = 'pg-' + Date.now().toString(36) + '-' + (_state._nextId++);
      const pg = {
        id,
        name: name || 'Page ' + (_state.pages.length + 1),
        elements:    {},
        layerOrder:  [],
        frameWidth:  _state.frameWidth  || 1440,
        frameHeight: _state.frameHeight || 900,
        framePreset: _state.framePreset || '1440x900',
        rawPageHtml: null,
        rawPageHtmlDirty: false,
        htmlResponsive: {},
      };
      _state.pages.push(pg);
      _notify('pages');
      this.markDirty();
      return pg;
    },

    /** Compute rename page. Marks the document as changed. */ renamePage(id, name) {
      const pg = _state.pages.find(/** Match p.id to id. */ p => p.id === id);
      if (!pg) return;
      pg.name = name || pg.name;
      _notify('pages');
      this.markDirty();
    },

    /** Delete page. Marks the document as changed. */ deletePage(id) {
      if (_state.pages.length <= 1) return false; // keep at least one page
      const idx = _state.pages.findIndex(/** Match p.id to id. */ p => p.id === id);
      if (idx === -1) return false;
      // Keep deletion undo in the surviving page's history so Undo remains available.
      const removed = _state.pages[idx];
      this._flushActivePage();
      if (_state.activePageId === id) {
        const next = _state.pages[idx + 1] || _state.pages[idx - 1];
        this.switchPage(next.id);
      }
      this.pushHistory({ pagePresence: { page: removed, index: idx } });
      _state.pages.splice(idx, 1);
      _notify('pages');
      this.markDirty();
      return true;
    },

    /** Duplicate page. Returns copy. Marks the document as changed. */ duplicatePage(id) {
      const src = _state.pages.find(/** Match p.id to id. */ p => p.id === id);
      if (!src) return null;
      // Flush live canvas first in case src is active
      this._flushActivePage();
      const newId = 'pg-' + Date.now().toString(36) + '-' + (_state._nextId++);
      const copy = _cloneForHistory({ ...src, _history: undefined });
      copy.id   = newId;
      copy.name = src.name + ' Copy';
      delete copy.siteHome;
      delete copy.cmsTemplate;delete copy.cmsItem;delete copy.cmsLists;
      if(globalThis.SitePages)copy.slug=SitePages.uniqueSlug(src.slug||copy.name);
      // A page copy starts its own history; source snapshots contain source IDs.
      delete copy._history;
      const { copies, links } = _cloneLayerBatch(copy.layerOrder.map(id => copy.elements[id]), { offset: 0 });
      copy.elements = Object.fromEntries(copies.map(layer => [layer.id, layer]));
      copy.layerOrder = copies.map(layer => layer.id);
      links.forEach(function remapSelfNavigation(link) {
        if (link.targetPageId === id) link.targetPageId = newId;
      });
      _state.protoLinks.push(...links);
      if (links.length) _notify('protoLinks');
      const insertIdx = _state.pages.findIndex(/** Match p.id to id. */ p => p.id === id) + 1;
      _state.pages.splice(insertIdx, 0, copy);
      _notify('pages');
      this.markDirty();
      return copy;
    },

    /**
     * Switch to a different page.
     * Saves current live canvas → active page, loads target page → live canvas.
     * Notifies 'elements', 'layerOrder', 'selectedElementId', 'pages'.
     */
    switchPage(id) {
      if(_frameSession)this.exitGroupEdit();
      if (id === _state.activePageId) return;
      const target = _state.pages.find(/** Match p.id to id. */ p => p.id === id);
      if (!target) return;

      // ── 1. Save departing page state (canvas + history) BEFORE changing activePageId
      const departingId = _state.activePageId;
      const departing   = _state.pages.find(/** Match p.id to departing id. */ p => p.id === departingId);
      if (departing) {
        // Flush live canvas into departing page record (share media refs — no base64 copy).
        departing.elements   = _cloneForHistory(_state.elements) || {};
        departing.layerOrder = [..._state.layerOrder];
        departing.frameWidth  = _state.frameWidth;
        departing.frameHeight = _state.frameHeight;
        departing.framePreset = _state.framePreset;
        departing.desktopFrameSize=_cloneForHistory(_state.activeBreakpointId==='desktop'?{width:_state.frameWidth,height:_state.frameHeight}:_state.desktopFrameSize);
        departing.rawPageHtml = _state.rawPageHtml ?? null;
        departing.rawPageHtmlDirty = !!_state.rawPageHtmlDirty;
        departing.htmlResponsive = _cloneForHistory(_state.htmlResponsive || {}) || {};
        // Save this page's undo/redo stacks
        if(!globalThis.SitePages?.usesDocumentHistory?.())departing._history = {
          past:   _state.history.past.map(/** Build a result with. */ s => ({ ...s })),
          future: _state.history.future.map(/** Build a result with. */ s => ({ ...s })),
        };
      }

      // ── 2. Switch active page
      _state.activePageId = id;

      // ── 3. Load target page into live canvas
      _state.elements   = _cloneForHistory(target.elements) || {};
      _state.layerOrder = [...(target.layerOrder || [])];
      _state.frameWidth  = target.frameWidth  || 1440;
      _state.frameHeight = target.frameHeight || 900;
      _state.framePreset = target.framePreset || '1440x900';
      _state.desktopFrameSize=_cloneForHistory(target.desktopFrameSize||{width:target.frameWidth||1440,height:target.frameHeight||900});
      _state.rawPageHtml = target.rawPageHtml ?? null;
      _state.rawPageHtmlDirty = !!target.rawPageHtmlDirty;
      _state.htmlResponsive = _cloneForHistory(target.htmlResponsive || {}) || {};

      // ── 4. Restore target page's history (start fresh if none)
      const savedHist = globalThis.SitePages?.usesDocumentHistory?.()?_state.history:(target._history || { past: [], future: [] });
      _state.history.past   = savedHist.past.map(/** Build a result with. */ s => ({ ...s }));
      _state.history.future = savedHist.future.map(/** Build a result with. */ s => ({ ...s }));

      // ── 5. Clear selection
      _state.selectedElementId  = null;
      _state.selectedElementIds = [];

      _notify('pages');
      _notify('elements');
      _notify('layerOrder');
      _notify('selectedElementId');
      _notify('frameWidth');
      _notify('htmlResponsive');
      this.markDirty();
    },

    /** Init the pages system with a first page seeded from current live canvas. */
    initPages() {
      if (_state.pages.length === 0) {
        const id = 'pg-' + Date.now().toString(36) + '-' + (_state._nextId++);
        const pg = {
          id,
          name:        'Page 1',
          elements:    _cloneForHistory(_state.elements) || {},
          layerOrder:  [..._state.layerOrder],
          frameWidth:  _state.frameWidth  || 1440,
          frameHeight: _state.frameHeight || 900,
          framePreset: _state.framePreset || '1440x900',
        };
        _state.pages.push(pg);
        _state.activePageId = id;
        _notify('pages');
      } else if (!_state.activePageId) {
        _state.activePageId = _state.pages[0].id;
        _notify('pages');
      }
    },

    // ── Bulk snapshot restore ──────────────────────
    // Replaces the entire canvas without touching history.
    // Used by _restoreAutosave and Sync._applyFullState.
    /** Load snapshot. */ loadSnapshot(data) {
      _frameSession=null;_state._activeGroupId=null;
      if (!data || typeof data !== 'object') return;
      if (!data.elements) {
        const pagesHaveWork = Array.isArray(data.pages) && data.pages.some(/** Complete data.pages.some. */ function (p) {
          return p && ((p.elements && Object.keys(p.elements).length) || (p.layerOrder && p.layerOrder.length) || (typeof p.rawPageHtml === 'string' && p.rawPageHtml.trim()));
        });
        if (!pagesHaveWork && !(typeof data.rawPageHtml === 'string' && data.rawPageHtml.trim())) return;
        data.elements = {};
        data.layerOrder = data.layerOrder || [];
      }
      // Wipe current elements
      _state.elements   = {};
      _state.layerOrder = [];
      // Clear selection
      _state.selectedElementId  = null;
      _state.selectedElementIds = [];
      // Load in order
      const order = Array.isArray(data.layerOrder)
        ? data.layerOrder
        : Object.keys(data.elements);
      order.forEach(/** Update _state.elements.id from order. */ id => {
        const el = data.elements[id];
        if (!el) return;
        // Merge defaults so older saves don't miss new fields
        _state.elements[id] = {
          id,
          type: 'rect', label: 'Element',
          x: 0, y: 0, width: 200, height: 120,
          borderRadius: 0, padding: 0, opacity: 100, rotation: 0,
          fill: '#E5E7EB', fillType: 'solid',
          gradient: { angle:90, stops:[{color:'#000000',position:0},{color:'#1A56DB',position:100}] },
          borderColor: 'transparent', borderWidth: 0,
          shadow: { x:0, y:0, blur:0, spread:0, color:'rgba(0,0,0,0)' },
          shadows: [],
          imageFit: 'cover', imageOffsetX: 50, imageOffsetY: 50,
          clipMask: null, clipInset: 0, blendMode: 'normal', clipContent: true,
          fontFamily: 'Inter, system-ui', fontSize: 14, fontWeight: 400,
          lineHeight: 1.5, letterSpacing: 0,
          text: '', textColor: '#111827', textAlign: 'left',
          italic: false, underline: false, strikethrough: false, textTransform: 'none',
          textStyleId: null, textSpans: [],
          src: null, visible: true, locked: false,
          codeOptions: { responsive:true, semantic:true, darkMode:false, cssTokens:true, a11y:true },
          rx: null, ry: null, autoLayout: null,
          constraints: { horizontal: 'left', vertical: 'top' },
          mainId: null, _isMain: false, overrides: {},
          ...el,
          id, // ensure id is always the key
        };
        if (!_state.layerOrder.includes(id)) _state.layerOrder.push(id);
      });

      // Restore pages if present (v3+ saves)
      if (Array.isArray(data.pages) && data.pages.length > 0) {
        _state.pages = data.pages;
        _state.activePageId = data.activePageId || data.pages[0].id;
        // Sync live canvas from active page
        const activePg = _state.pages.find(/** Match p.id to state.active page id. */ p => p.id === _state.activePageId);
        if (activePg) {
          // Share media string refs — JSON deep-clone of base64 images freezes refresh.
          _state.elements   = _cloneForHistory(activePg.elements) || {};
          _state.layerOrder = (activePg.layerOrder || []).slice();
          if (activePg.frameWidth)  _state.frameWidth  = activePg.frameWidth;
          if (activePg.frameHeight) _state.frameHeight = activePg.frameHeight;
          if (activePg.framePreset) _state.framePreset = activePg.framePreset;
          _state.rawPageHtml = activePg.rawPageHtml ?? null;
          _state.rawPageHtmlDirty = !!activePg.rawPageHtmlDirty;
          _state.htmlResponsive = _cloneForHistory(activePg.htmlResponsive || {}) || {};
        }
      } else {
        // Legacy save — wrap existing canvas in a single page
        _state.pages = [{
          id: 'pg-legacy-1',
          name: 'Page 1',
          elements:    _cloneForHistory(_state.elements) || {},
          layerOrder:  [..._state.layerOrder],
          frameWidth:  _state.frameWidth  || 1440,
          frameHeight: _state.frameHeight || 900,
          framePreset: _state.framePreset || '1440x900',
        }];
        _state.activePageId = 'pg-legacy-1';
      }

      // Wipe history — this is a load, not an undoable action
      _state.history.past.length   = 0;
      _state.history.future.length = 0;
      _state.isDirty = false;

      // Restore text styles and variables if present
      if (Array.isArray(data.textStyles))          _state.textStyles = data.textStyles;
      if (Array.isArray(data.variables))           _state.variables  = data.variables;
      if (Array.isArray(data.variableCollections)) _state.variableCollections = data.variableCollections;
      if (data.tokens)                             _state.tokens     = data.tokens;
      _state.contentCollections=Array.isArray(data.contentCollections)?data.contentCollections:[];
      if (data.brandKitId !== undefined)           _state.brandKitId = data.brandKitId || null;
      if (data.brandKitLabel !== undefined)        _state.brandKitLabel = data.brandKitLabel || '';
      if (Array.isArray(data.assetIds))            _state.assetIds = data.assetIds.slice();
      if (typeof BrandKitsUI !== 'undefined' && BrandKitsUI.syncActiveFromState) {
        BrandKitsUI.syncActiveFromState();
      }
      if (_state.brandKitId && typeof BrandKitsUI !== 'undefined' && BrandKitsUI.hydrateOnOpen) {
        BrandKitsUI.hydrateOnOpen(_state.brandKitId).catch(/** Ignore this rejected optional operation. */ function () {});
      }

      // Prototype links + responsive breakpoints
      if (Array.isArray(data.protoLinks))          _state.protoLinks = JSON.parse(JSON.stringify(data.protoLinks));
      if (Array.isArray(data.breakpoints))         _state.breakpoints = data.breakpoints;
      if (data.activeBreakpointId)                 _state.activeBreakpointId = data.activeBreakpointId;
      if (data.autoResponsive !== undefined)       _state.autoResponsive = !!data.autoResponsive;
      if (Array.isArray(data.navigation))          _state.templateNavigation = data.navigation;
      if (Array.isArray(data.templateBundlePages)) _state.templateBundlePages = data.templateBundlePages;
      if (data.moreTemplate == null && data.saviorTemplate != null) data.moreTemplate = data.saviorTemplate;
      if (data.moreTemplate != null)             _state.moreTemplate = data.moreTemplate;

      _notify('pages');
      _notify('elements');
      _notify('layerOrder');
      _notify('selectedElementId');
      _notify('textStylesTs');
      _notify('protoLinks');
    },
  };

  /** Compute capitalize. */
  function _capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

})()

// Expose to globalThis for cross-module access in Vite bundle
globalThis.State = State;
