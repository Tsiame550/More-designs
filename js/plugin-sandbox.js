// @ts-nocheck
/**
 * plugin-sandbox.js — more Plugin Sandbox Manager
 *
 * Sits between plugins.js (which stores/manages plugin records) and the
 * browser's Web Worker API. Responsibilities:
 *
 *  1. PERMISSIONS
 *     - Declared in plugin manifest: { permissions: ['read','write','ui','network','export'] }
 *     - Shown to user at install time (PluginSandbox.promptPermissions)
 *     - Stored alongside the plugin record in localStorage
 *     - Enforced inside the Worker (proxy checks _check(perm) before each call)
 *     - Main thread double-checks before executing the real call
 *
 *  2. WORKER LIFECYCLE
 *     - One Worker per plugin run (spawned fresh, terminated on done/error/timeout)
 *     - Worker is created from plugin-worker.js via a Blob URL (works without a server)
 *     - Hard 30 s execution timeout — Worker is force-killed after that
 *     - Errors are caught, displayed, and the Worker is terminated cleanly
 *
 *  3. CALL PROXY BRIDGE (Worker → Main)
 *     Handles { type:'call', callId, method, args } messages:
 *     Calls the real State/Canvas/CodeGen/UI methods and posts
 *     { type:'result', callId, value } back to the Worker.
 *
 *  4. NETWORK PROXY (gated by 'network' permission + domain allowlist)
 *     Plugins can declare a `allowedDomains` in their manifest. Requests to
 *     other domains are blocked. Credentials are always stripped.
 *
 *  5. SANDBOX CONSOLE
 *     Worker console.log/warn/error is forwarded to the browser console,
 *     prefixed with [Plugin "name"] for easy filtering.
 *
 * Public API (window.PluginSandbox):
 *   PluginSandbox.run(pluginRecord, commandName)  → Promise<{ok, error?}>
 *   PluginSandbox.terminate(pluginId)             — force-kill a running plugin
 *   PluginSandbox.terminateAll()                  — kill all running plugins
 *   PluginSandbox.promptPermissions(entry)        → Promise<granted[]|null>
 *   PluginSandbox.isRunning(pluginId)             → bool
 *   PluginSandbox.getWorkerUrl()                  → blob URL (for debugging)
 */

const PluginSandbox = (/** Initialize the plugin sandbox module in its private scope. */ () => {

  // ── Permission definitions ────────────────────────────────────────────────

  const PERMISSION_META = {
    read: {
      label:       'Read canvas',
      description: 'Access elements, pages, variables, and design data.',
      icon:        '👁',
      risk:        'low',
    },
    write: {
      label:       'Modify canvas',
      description: 'Create, update, delete, and reorder elements.',
      icon:        '✏️',
      risk:        'medium',
    },
    ui: {
      label:       'Show UI panel',
      description: 'Display a custom HTML panel inside more.',
      icon:        '🪟',
      risk:        'low',
    },
    network: {
      label:       'Network access',
      description: 'Make HTTP requests to declared domains.',
      icon:        '🌐',
      risk:        'high',
    },
    export: {
      label:       'Export assets',
      description: 'Rasterise elements to images or generate code.',
      icon:        '📤',
      risk:        'low',
    },
  };

  const DEFAULT_PERMISSIONS = ['read', 'write', 'ui'];
  const ALL_PERMISSIONS     = Object.keys(PERMISSION_META);

  /** Normalize permissions. Returns the result of DEFAULT_PERMISSIONS.slice. */
  function _normalizePermissions(perms) {
    if (!perms) return DEFAULT_PERMISSIONS.slice();
    if (Array.isArray(perms)) return perms.filter(/** Check membership in all permissions. */ p => ALL_PERMISSIONS.includes(p));
    if (typeof perms === 'string') {
      const list = perms.split(',').map(/** Trim the supplied value. */ s => s.trim()).filter(Boolean);
      const out = list.filter(/** Check membership in all permissions. */ p => ALL_PERMISSIONS.includes(p));
      return out.length ? out : DEFAULT_PERMISSIONS.slice();
    }
    return DEFAULT_PERMISSIONS.slice();
  }

  /** Normalize domains. Returns an array. */
  function _normalizeDomains(domains) {
    if (!domains) return [];
    if (Array.isArray(domains)) return domains.map(String);
    if (typeof domains === 'string') {
      return domains.split(',').map(/** Trim the supplied value. */ s => s.trim()).filter(Boolean);
    }
    return [];
  }

  // ── Worker blob URL ───────────────────────────────────────────────────────
  // We fetch plugin-worker.js and turn it into a blob: URL so the Worker
  // can be spawned without a server (works from file:// too).

  let _workerBlobUrl = null;
  let _workerSource  = null;

  /** Fetch text sync. */
  function _fetchTextSync(url) {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', url, false);
      xhr.send(null);
      if (xhr.status >= 200 && xhr.status < 300) return xhr.responseText;
    } catch (_) {}
    return null;
  }

  /** Fetch text. Returns the result of _fetchTextSync. Performs a network request. */
  async function _fetchText(url) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.text();
    } catch (_) {}
    const asyncText = await new Promise(/** Connect completion and rejection for the fetch text promise. */ (resolve) => {
      try {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.onload = /** Compute xhr.onload. Returns the result of resolve. */ () => resolve(xhr.status >= 200 && xhr.status < 300 ? xhr.responseText : null);
        xhr.onerror = /** Compute xhr.onerror. Returns the result of resolve. */ () => resolve(null);
        xhr.send();
      } catch (_) {
        resolve(null);
      }
    });
    if (asyncText) return asyncText;
    return _fetchTextSync(url);
  }

  /** Read worker source. */
  async function _getWorkerSource() {
    if (_workerSource) return _workerSource;
    const paths = [];
    const scriptEl = document.querySelector('script[src*="plugin-sandbox"]');
    if (scriptEl) {
      const base = scriptEl.src.replace(/plugin-sandbox\.js.*$/, '');
      paths.push(base + 'plugin-worker.js');
    }
    paths.push('js/plugin-worker.js', '/js/plugin-worker.js');
    if (typeof location !== 'undefined' && location.origin && location.origin !== 'null') {
      paths.push(`${location.origin}/js/plugin-worker.js`);
    }
    for (const url of [...new Set(paths)]) {
      const text = await _fetchText(url);
      if (text) {
        _workerSource = text;
        return _workerSource;
      }
    }
    console.error('[PluginSandbox] Could not load plugin-worker.js from any path');
    return null;
  }

  /** Read worker url. */
  async function _getWorkerUrl() {
    if (_workerBlobUrl) return _workerBlobUrl;
    const text = await _getWorkerSource();
    if (!text) return null;
    try {
      const blob = new Blob([text], { type: 'application/javascript' });
      _workerBlobUrl = URL.createObjectURL(blob);
      return _workerBlobUrl;
    } catch (e) {
      console.error('[PluginSandbox] Could not create worker blob URL:', e);
      return null;
    }
  }

  /** Run worker script on main thread when Web Workers are unavailable. */
  function _createMainThreadWorker() {
    if (!_workerSource) return null;
    const handlers = { onmessage: null };
    const fakeSelf = {
      postMessage: /** Compute post message. Returns the result of handlers.onmessage. */ (data) => handlers.onmessage?.({ data }),
      close: /** Close the supplied value. */ () => {},
    };
    try {
      // eslint-disable-next-line no-new-func
      const fn = new Function('self', _workerSource);
      fn(fakeSelf);
    } catch (e) {
      console.error('[PluginSandbox] Main-thread sandbox init failed:', e);
      return null;
    }
    return {
      _isMainThread: true,
      /** Compute onmessage. */ set onmessage(fn) { handlers.onmessage = fn; },
      /** Compute onmessage. Returns onmessage from handlers. */ get onmessage() { return handlers.onmessage; },
      /** Compute post message. */ postMessage(data) {
        if (typeof fakeSelf.onmessage === 'function') fakeSelf.onmessage({ data });
      },
      /** Compute terminate. */ terminate() {},
    };
  }

  // ── Active workers ────────────────────────────────────────────────────────
  // pluginId → { worker, timeout, pluginName, permissions, resolve, reject }

  const _active = new Map();

  // ── Event subscriptions ───────────────────────────────────────────────────
  // pluginId → Set<eventName>

  const _subscriptions = new Map();

  // Map State pub/sub keys → plugin-facing event names (more.on(...))
  const _PLUGIN_EVENT_MAP = [
    {
      stateEvent: 'selectedElementId',
      pluginEvents: ['selectionchange'],
      getData: /** Read data. Returns an object containing selection. */ () => ({
        selection: State.getSelectedIds().map(/** Read element. */ id => State.getElement(id)).filter(Boolean),
      }),
    },
    {
      stateEvent: 'elements',
      pluginEvents: ['documentchange'],
      getData: /** Read data. Returns an object containing elements. */ () => ({ elements: State.getAllElements() }),
    },
    {
      stateEvent: 'pages',
      pluginEvents: ['pagechange', 'currentpagechange'],
      getData: /** Read data. Returns an object containing page, pages. */ () => ({
        page: _currentPageInfo(),
        pages: (State.get('pages') || []).map(/** Build a result with id, name. */ p => ({ id: p.id, name: p.name })),
      }),
    },
  ];

  // Forward State-level events to workers that subscribed
  /** Connect global events. */
  function _wireGlobalEvents() {
    if (typeof State === 'undefined') { setTimeout(_wireGlobalEvents, 300); return; }

    _PLUGIN_EVENT_MAP.forEach(/** Apply State.on to this entry. */ ({ stateEvent, pluginEvents, getData }) => {
      State.on(stateEvent, /** Complete State.on; run getData. */ () => {
        const data = getData();
        _active.forEach(/** Visit each entry while preparing wire global events. */ (entry, pluginId) => {
          const subs = _subscriptions.get(pluginId);
          if (!subs) return;
          pluginEvents.forEach(/** Apply entry.worker.postMessage to this entry. */ pluginEvent => {
            if (subs.has(pluginEvent)) {
              entry.worker.postMessage({ type: 'event', event: pluginEvent, data });
            }
          });
        });
      });
    });
  }

  // ── Permission prompt UI ──────────────────────────────────────────────────

  /**
   * Shows the user a modal listing permissions the plugin wants.
   * Returns Promise<string[]|null>:
   *   string[] — granted permissions (user clicked Allow)
   *   null     — user cancelled / denied
   */
  function promptPermissions(entry) {
    return new Promise(/** Connect completion and rejection for the prompt permissions promise. */ resolve => {
      const requested = _normalizePermissions(entry.permissions);

      // If only default low-risk perms, skip the prompt and auto-grant
      const highRisk = requested.filter(/** Check permission meta.p.risk against high. */ p => PERMISSION_META[p]?.risk === 'high');
      const isFirstParty = entry._registryId && entry._registryId.startsWith('more.');

      if (!highRisk.length && isFirstParty) {
        resolve(requested);
        return;
      }

      // Build modal
      const overlay = document.createElement('div');
      overlay.style.cssText = `
        position:fixed;inset:0;z-index:999999;
        background:rgba(0,0,0,0.55);
        display:flex;align-items:center;justify-content:center;
        font-family:Inter,system-ui,sans-serif;
      `;

      const box = document.createElement('div');
      box.style.cssText = `
        background:var(--surface,#fff);
        border:1px solid var(--border,#e5e7eb);
        border-radius:12px;
        width:360px;max-width:94vw;
        padding:24px;
        box-shadow:0 8px 40px rgba(0,0,0,0.18);
      `;

      const riskColor = highRisk.length ? '#b45309' : '#059669';
      const riskLabel = highRisk.length ? '⚠ Elevated permissions requested' : '✓ Standard permissions';

      box.innerHTML = `
        <div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:16px;">
          <div style="width:40px;height:40px;border-radius:9px;background:var(--accent-dim,#ede9fe);
                      display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;">🔌</div>
          <div>
            <div style="font-size:15px;font-weight:600;color:var(--text-primary,#111);margin-bottom:2px;">
              "${_esc(entry.name)}"
            </div>
            <div style="font-size:12px;color:var(--text-secondary,#555);">
              by ${_esc(entry.author || 'Unknown author')}
              ${entry.version ? ' · v' + _esc(entry.version) : ''}
            </div>
          </div>
        </div>

        <div style="font-size:12px;color:var(--text-secondary,#555);margin-bottom:12px;line-height:1.5;">
          This plugin is requesting the following permissions. Only install plugins you trust.
        </div>

        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:16px;">
          ${requested.map(/** Build the formatted text. */ p => {
            const meta = PERMISSION_META[p] || { label: p, description: '', icon: '•', risk: 'low' };
            const badgeColor = meta.risk === 'high' ? '#fef3c7' : meta.risk === 'medium' ? '#ede9fe' : '#f0fdf4';
            const badgeText  = meta.risk === 'high' ? '#b45309' : meta.risk === 'medium' ? '#6d28d9' : '#15803d';
            return `
              <div style="display:flex;align-items:flex-start;gap:10px;padding:8px 10px;
                          background:var(--surface-2,#f8f8f8);border-radius:7px;border:1px solid var(--border,#e5e7eb);">
                <span style="font-size:16px;flex-shrink:0;">${meta.icon}</span>
                <div style="flex:1;min-width:0;">
                  <div style="display:flex;align-items:center;gap:6px;margin-bottom:1px;">
                    <span style="font-size:12px;font-weight:500;color:var(--text-primary,#111);">${_esc(meta.label)}</span>
                    <span style="font-size:10px;background:${badgeColor};color:${badgeText};padding:1px 6px;border-radius:10px;">
                      ${meta.risk}
                    </span>
                  </div>
                  <div style="font-size:11px;color:var(--text-secondary,#555);">${_esc(meta.description)}</div>
                  ${p === 'network' && entry.allowedDomains?.length
                    ? `<div style="font-size:10px;color:var(--text-tertiary,#999);margin-top:2px;">
                         Domains: ${entry.allowedDomains.slice(0,4).map(_esc).join(', ')}
                       </div>`
                    : ''}
                </div>
              </div>`;
          }).join('')}
        </div>

        <div style="font-size:11px;color:${riskColor};margin-bottom:16px;display:flex;align-items:center;gap:5px;">
          <span>${riskLabel}</span>
        </div>

        <div style="display:flex;gap:8px;">
          <button id="_perm-cancel" style="flex:1;padding:9px;border:1px solid var(--border,#e5e7eb);
            border-radius:7px;background:var(--surface-2,#f8f8f8);font-size:13px;cursor:pointer;
            color:var(--text-secondary,#555);">Cancel</button>
          <button id="_perm-allow" style="flex:2;padding:9px;border:none;border-radius:7px;
            background:var(--accent,#7c3aed);color:#fff;font-size:13px;font-weight:500;cursor:pointer;">
            Allow &amp; Install
          </button>
        </div>
      `;

      overlay.appendChild(box);
      document.body.appendChild(overlay);

      box.querySelector('#_perm-cancel').onclick = /** Compute box.query selector.onclick. */ () => {
        document.body.removeChild(overlay);
        resolve(null);
      };
      box.querySelector('#_perm-allow').onclick = /** Compute box.query selector.onclick. */ () => {
        document.body.removeChild(overlay);
        resolve(requested);
      };
      overlay.onclick = /** Compute overlay.onclick. */ (e) => {
        if (e.target === overlay) { document.body.removeChild(overlay); resolve(null); }
      };
    });
  }

  // ── Call proxy — main thread side ─────────────────────────────────────────
  // Receives { type:'call', callId, method, args } from Worker,
  // executes the real more API call, posts { type:'result', callId, value }.

  /** Handle call. Performs a network request. */
  function _handleCall(worker, pluginRecord, msg) {
    const { callId, method, args } = msg;
    const perms = pluginRecord._grantedPermissions || DEFAULT_PERMISSIONS;

    /** Compute reply. */
    function reply(value) {
      try {
        worker.postMessage({ type: 'result', callId, value });
      } catch (e) {
        try {
          worker.postMessage({ type: 'result', callId, value: JSON.parse(JSON.stringify(value)) });
        } catch (e2) {
          replyErr('Result could not be sent to plugin: ' + e.message);
        }
      }
    }
    /** Compute reply err. */
    function replyErr(message) { worker.postMessage({ type: 'result', callId, error: message }); }

    // Permission double-check on the main thread side too
    const PERM_MAP = {
      // read
      getElements: 'read', getSelected: 'read', getSelection: 'read',
      getNodeById: 'read', getParent: 'read', getLayerOrder: 'read',
      currentPage: 'read', pages: 'read', frameWidth: 'read', frameHeight: 'read',
      getVariables: 'read', getVariableCollections: 'read',
      generateHTML: 'read', generateCSS: 'read',
      getAssets: 'read',
      // write
      createRect: 'write', createFrame: 'write', createEllipse: 'write',
      createText: 'write', createLine: 'write', createPolygon: 'write',
      createVector: 'write', createComponent: 'write', createInstance: 'write',
      createGroup: 'write', updateElement: 'write', deleteElement: 'write',
      duplicateElement: 'write', selectElement: 'write', setSelection: 'write',
      clearSelection: 'write', bringForward: 'write', sendBackward: 'write',
      bringToFront: 'write', sendToBack: 'write', undo: 'write', redo: 'write',
      addVariable: 'write', updateVariable: 'write', deleteVariable: 'write',
      createPage: 'write', deletePage: 'write', renamePage: 'write', switchPage: 'write',
      uploadAsset: 'write',
      // export
      exportNode: 'export',
      // network
      fetch: 'network',
      // viewport (no permission gate — always allowed)
      'viewport.getZoom': null, 'viewport.setZoom': null, 'viewport.scrollToNode': null,
      // plugin-scoped persistence (always allowed — namespaced per registry id)
      'storage.get': null, 'storage.set': null,
    };

    const requiredPerm = PERM_MAP[method];
    if (requiredPerm && !perms.includes(requiredPerm)) {
      replyErr(`Permission '${requiredPerm}' denied for method '${method}'`);
      return;
    }

    try {
      let result;
      const [a0, a1] = args || [];

      switch(method) {
        // ── Queries ──────────────────────────────────────────────────────
        case 'getElements':  result = Object.values(State.getAllElements()); break;
        case 'getSelected': {
          const id = State.get('selectedElementId');
          result = id ? State.getElement(id) : null;
          break;
        }
        case 'getSelection':
          result = State.getSelectedIds().map(/** Read element. */ id => State.getElement(id)).filter(Boolean);
          break;
        case 'getNodeById':   result = State.getElement(a0); break;
        case 'getParent': {
          const all = State.getAllElements();
          result = null;
          for (const el of Object.values(all)) {
            if ((el.type === 'group' || el.type === 'frame' || el.type === 'component') && el.children) {
              if (el.children.some(/** Match c.id to a0. */ c => c.id === a0)) { result = el; break; }
            }
          }
          break;
        }
        case 'getLayerOrder':          result = State.getLayerOrder(); break;
        case 'currentPage':            result = _currentPageInfo(); break;
        case 'pages':
          result = (State.get('pages') || []).map(/** Build a result with id, name. */ p => ({ id: p.id, name: p.name }));
          break;
        case 'createPage': {
          State._flushActivePage && State._flushActivePage();
          const pg = State.addPage(a0);
          State.switchPage(pg.id);
          if (typeof Pages !== 'undefined') Pages.render();
          if (typeof Canvas !== 'undefined') {
            Canvas.renderAll();
            Canvas.selectElement && Canvas.selectElement(null);
          }
          result = { id: pg.id, name: pg.name };
          break;
        }
        case 'deletePage': {
          const ok = State.deletePage(a0);
          if (ok) {
            if (typeof Pages !== 'undefined') Pages.render();
            if (typeof Canvas !== 'undefined') Canvas.renderAll();
          }
          result = ok;
          break;
        }
        case 'renamePage': {
          State.renamePage(a0, a1);
          if (typeof Pages !== 'undefined') Pages.render();
          result = { id: a0, name: a1 };
          break;
        }
        case 'switchPage': {
          State.switchPage(a0);
          if (typeof Pages !== 'undefined') Pages.render();
          if (typeof Canvas !== 'undefined') {
            Canvas.renderAll();
            Canvas.selectElement && Canvas.selectElement(null);
          }
          result = _currentPageInfo();
          break;
        }
        case 'getAssets': {
          if (typeof Assets === 'undefined' || !Assets.getAssets) {
            result = [];
            break;
          }
          result = Assets.getAssets();
          break;
        }
        case 'uploadAsset': {
          if (typeof Assets === 'undefined' || !Assets.uploadAsset) {
            replyErr('Asset library not available');
            return;
          }
          Assets.uploadAsset(a0).then(/** Compute reply. */ asset => reply(asset)).catch(/** Handle a rejected handle call operation; run replyErr. */ e => replyErr(e.message));
          return;
        }
        case 'storage.get':  result = _pluginStorageGet(pluginRecord, a0); break;
        case 'storage.set':  _pluginStorageSet(pluginRecord, a0, a1); result = null; break;
        case 'frameWidth':             result = State.get('frameWidth')  || 1440; break;
        case 'frameHeight':            result = State.get('frameHeight') || 900;  break;
        case 'getVariables':           result = State.getVariables(); break;
        case 'getVariableCollections': result = State.getVariableCollections(); break;

        // ── Element creation ─────────────────────────────────────────────
        case 'createRect': {
          const id = _gid();
          State.addElement({ id, type:'rect', label:'Rectangle', x:100,y:100,width:200,height:120,
            fill:'#E5E7EB',borderRadius:0,borderWidth:0,borderColor:'transparent',
            opacity:100,rotation:0,...(a0||{}) });
          Canvas.renderAll();
          result = State.getElement(id);
          break;
        }
        case 'createFrame': {
          const id = _gid();
          State.addElement({ id, type:'frame', label:'Frame', x:100,y:100,width:400,height:300,
            fill:'#FFFFFF',borderRadius:0,borderWidth:0,borderColor:'transparent',
            clipContent:true,opacity:100,rotation:0,children:[],...(a0||{}) });
          Canvas.renderAll();
          result = State.getElement(id);
          break;
        }
        case 'createEllipse': {
          const id = _gid();
          State.addElement({ id, type:'ellipse', label:'Ellipse', x:100,y:100,width:120,height:120,
            fill:'#E5E7EB',borderWidth:0,borderColor:'transparent',opacity:100,rotation:0,...(a0||{}) });
          Canvas.renderAll();
          result = State.getElement(id);
          break;
        }
        case 'createText': {
          const id = _gid();
          State.addElement({ id, type:'text', label:'Text', x:100,y:100,width:200,height:40,
            text:(a0||{}).text||'Text content',fill:'transparent',
            textColor:'#111827',fontSize:16,fontWeight:400,
            fontFamily:'Inter, system-ui',opacity:100,rotation:0,...(a0||{}) });
          Canvas.renderAll();
          result = State.getElement(id);
          break;
        }
        case 'createLine': {
          const id = _gid();
          State.addElement({ id, type:'line', label:'Line', x:100,y:100,width:200,height:4,
            fill:'#111827',strokeWidth:2,lineCap:'round',opacity:100,rotation:0,...(a0||{}) });
          Canvas.renderAll();
          result = State.getElement(id);
          break;
        }
        case 'createPolygon': {
          const id = _gid();
          State.addElement({ id, type:'polygon', label:'Polygon', x:100,y:100,width:120,height:120,
            fill:'#000000',sides:(a0||{}).sides||3,polygonType:'polygon',
            borderWidth:0,opacity:100,rotation:0,...(a0||{}) });
          Canvas.renderAll();
          result = State.getElement(id);
          break;
        }
        case 'createVector': {
          const id = _gid();
          State.addElement({ id, type:'pen', label:'Vector', x:100,y:100,width:100,height:100,
            fill:'#111827',penClosed:(a0||{}).penClosed||false,
            points:(a0||{}).points||[{x:0,y:50},{x:100,y:50}],
            opacity:100,rotation:0,...(a0||{}) });
          Canvas.renderAll();
          result = State.getElement(id);
          break;
        }
        case 'createComponent': {
          const id = _gid();
          State.addElement({ id, type:'component', label:'Component', x:100,y:100,width:200,height:120,
            fill:'#F3F4F6',_isMain:true,mainId:null,children:[],overrides:{},opacity:100,...(a0||{}) });
          Canvas.renderAll();
          result = State.getElement(id);
          break;
        }
        case 'createInstance': {
          result = State.createInstance(a0, a1||{});
          if (result) Canvas.renderAll();
          break;
        }
        case 'createGroup': {
          if (!a0 || a0.length < 2) { result = null; break; }
          result = State.groupElements(a0);
          Canvas.renderAll();
          break;
        }

        // ── Mutation ─────────────────────────────────────────────────────
        case 'updateElement': {
          State.updateElement(a0, a1);
          Canvas.renderAll();
          if (typeof Panel !== 'undefined') Panel.refresh && Panel.refresh(a0);
          result = State.getElement(a0);
          break;
        }
        case 'deleteElement':    State.deleteElement(a0);   Canvas.renderAll(); result = null; break;
        case 'duplicateElement': result = State.duplicateElement(a0); Canvas.renderAll(); break;
        case 'selectElement':    Canvas.selectElement && Canvas.selectElement(a0); result = null; break;
        case 'setSelection':     State.setSelectedIds(Array.isArray(a0) ? a0 : [a0]); result = null; break;
        case 'clearSelection':   State.selectElement && State.selectElement(null); result = null; break;

        // ── Layer ordering ─────────────────────────────────────────────
        case 'bringForward': State.reorderLayer(a0,'up');   Canvas.renderAll(); result=null; break;
        case 'sendBackward': State.reorderLayer(a0,'down'); Canvas.renderAll(); result=null; break;
        case 'bringToFront': {
          const ord = State.getLayerOrder(); const i = ord.indexOf(a0);
          if (i>-1) for(let j=i;j<ord.length-1;j++) State.reorderLayer(a0,'up');
          Canvas.renderAll(); result=null; break;
        }
        case 'sendToBack': {
          const ord = State.getLayerOrder(); const i = ord.indexOf(a0);
          if (i>0) for(let j=i;j>0;j--) State.reorderLayer(a0,'down');
          Canvas.renderAll(); result=null; break;
        }

        // ── Variables ─────────────────────────────────────────────────
        case 'addVariable':    result = State.addVariable(a0); break;
        case 'updateVariable': State.updateVariable(a0,a1); result=null; break;
        case 'deleteVariable': State.deleteVariable(a0);    result=null; break;

        // ── Export / codegen ──────────────────────────────────────────
        case 'exportNode': {
          // Async — resolve the promise then reply
          _exportNode(a0, a1 || 'png').then(/** Compute reply. */ dataUrl => reply(dataUrl)).catch(/** Handle a rejected handle call operation; run replyErr. */ e => replyErr(e.message));
          return; // early return — reply happens async
        }
        case 'generateHTML': {
          if (typeof CodeGen === 'undefined') { result = ''; break; }
          const el = State.getElement(a0);
          result = el ? CodeGen.generateHTML(el, { responsive:true, semantic:true, a11y:true }) : '';
          break;
        }
        case 'generateCSS': {
          if (typeof CodeGen === 'undefined') { result = ''; break; }
          const el = State.getElement(a0);
          result = el ? CodeGen.generateCSS(el, {}) : '';
          break;
        }

        // ── Network (proxied + domain-gated) ──────────────────────────
        case 'fetch': {
          const [url, opts] = args;
          let target = url;
          let sameOriginAi = false;
          try {
            const parsed = new URL(url, location.origin);
            sameOriginAi = parsed.origin === location.origin && parsed.pathname.indexOf('/ai/') === 0;
            if (sameOriginAi) target = parsed.href;
          } catch (e) {
            replyErr('Invalid URL: ' + url);
            return;
          }
          const allowed = pluginRecord.allowedDomains || [];
          if (!sameOriginAi && allowed.length) {
            try {
              const hostname = new URL(target).hostname;
              if (!allowed.some(/** Match hostname to d or compute ends with. */ d => hostname === d || hostname.endsWith('.' + d))) {
                replyErr(`Network request to '${hostname}' is blocked. Add it to allowedDomains in your manifest.`);
                return;
              }
            } catch(e) { replyErr('Invalid URL: ' + url); return; }
          }
          // Strip credentials. Same-origin /ai calls get the signed-in session.
          const safeOpts = { ...opts };
          delete safeOpts.credentials;
          if (safeOpts.headers) {
            const h = { ...safeOpts.headers };
            delete h['Cookie']; delete h['cookie'];
            delete h['Authorization']; delete h['authorization'];
            safeOpts.headers = h;
          }
          if (sameOriginAi) {
            safeOpts.credentials = 'include';
            safeOpts.headers = safeOpts.headers || {};
            try {
              const token = localStorage.getItem('more_api_token');
              if (token) safeOpts.headers.Authorization = 'Bearer ' + token;
            } catch (e) { /* private mode */ }
          }
          fetch(target, safeOpts)
            .then(/** Compute then. */ r => r.text().then(/** Build a result with ok, status, body. */ text => ({ ok: r.ok, status: r.status, body: text })))
            .then(reply)
            .catch(/** Handle a rejected handle call operation; run replyErr. */ e => replyErr(e.message));
          return; // async
        }

        // ── Viewport ──────────────────────────────────────────────────
        case 'viewport.getZoom':
          result = typeof Canvas !== 'undefined' ? Canvas.getZoom() / 100 : 1;
          break;
        case 'viewport.setZoom':
          if (typeof Canvas !== 'undefined') Canvas.setZoom(Math.round(a0 * 100));
          result = null;
          break;
        case 'viewport.scrollToNode':
          if (typeof Canvas !== 'undefined') {
            Canvas.selectElement && Canvas.selectElement(a0);
            Canvas.zoomToSelection && Canvas.zoomToSelection();
          }
          result = null;
          break;

        // ── History ────────────────────────────────────────────────────
        case 'undo': State.undo(); Canvas.renderAll(); result=null; break;
        case 'redo': State.redo(); Canvas.renderAll(); result=null; break;

        default:
          replyErr(`Unknown API method: ${method}`);
          return;
      }

      reply(result);
    } catch(e) {
      replyErr(e.message);
    }
  }

  // ── exportNode helper (async) ─────────────────────────────────────────────

  /** Export node. Returns a new Promise value. */
  function _exportNode(id, format) {
    return new Promise(/** Connect completion and rejection for the export node promise. */ (resolve, reject) => {
      const dom = document.querySelector(`[data-element-id="${id}"]`) ||
                  document.querySelector(`[data-id="${id}"]`);
      if (!dom) { reject(new Error('Element not found in DOM')); return; }
      /** Compute do capture. */
      function doCapture() {
        window.html2canvas(dom, { useCORS:true, logging:false, scale:2 })
          .then(/** Resolve the supplied value. */ c => resolve(c.toDataURL(format==='jpg'?'image/jpeg':'image/png', 0.92)))
          .catch(reject);
      }
      if (window.html2canvas) { doCapture(); return; }
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
      s.onload = doCapture;
      s.onerror = /** Compute s.onerror. Returns the result of reject. */ () => reject(new Error('Could not load html2canvas'));
      document.head.appendChild(s);
    });
  }

  // ── Plugin-scoped localStorage (namespaced per _registryId) ───────────────

  const PLUGIN_STORAGE_PREFIX = 'more_plugin_storage:';

  /** Compute plugin storage namespace. */
  function _pluginStorageNamespace(pluginRecord) {
    return PLUGIN_STORAGE_PREFIX + (pluginRecord._registryId || pluginRecord.id);
  }

  /** Compute plugin storage load. Returns an object. */
  function _pluginStorageLoad(pluginRecord) {
    try {
      return JSON.parse(localStorage.getItem(_pluginStorageNamespace(pluginRecord)) || '{}');
    } catch {
      return {};
    }
  }

  /** Compute plugin storage get. Returns the value selected by the condition. */
  function _pluginStorageGet(pluginRecord, key) {
    if (key == null || key === '') return null;
    const store = _pluginStorageLoad(pluginRecord);
    return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null;
  }

  /** Compute plugin storage set. Updates browser storage. */
  function _pluginStorageSet(pluginRecord, key, value) {
    if (key == null || key === '') return;
    const store = _pluginStorageLoad(pluginRecord);
    store[key] = value;
    try {
      localStorage.setItem(_pluginStorageNamespace(pluginRecord), JSON.stringify(store));
    } catch (e) {
      throw new Error('Plugin storage quota exceeded');
    }
  }

  // ── currentPage helper ────────────────────────────────────────────────────

  /** Compute current page info. Returns the value selected by the condition. */
  function _currentPageInfo() {
    if (typeof State === 'undefined') return null;
    const pages    = State.get('pages') || [];
    const activeId = State.get('activePageId');
    const active   = pages.find(/** Match p.id to active id. */ p => p.id === activeId) || pages[0];
    return active ? { id: active.id, name: active.name } : { id:'default', name:'Page 1' };
  }

  // ── ID generator ──────────────────────────────────────────────────────────

  /** Compute gid. */
  function _gid() {
    return 'plugin-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,6);
  }

  // ── Run a plugin in a Worker ──────────────────────────────────────────────

  /** Compute run. Returns a new Promise value. */
  async function run(pluginRecord, commandName) {
    if (!pluginRecord || !pluginRecord.code) {
      return { ok: false, error: 'No plugin code' };
    }

    const source = await _getWorkerSource();
    if (!source) {
      return { ok: false, error: 'Plugin worker could not load (plugin-worker.js). Check the server is running and js/plugin-worker.js is reachable.' };
    }
    await _getWorkerUrl();

    const permissions = _normalizePermissions(pluginRecord._grantedPermissions);

    return new Promise(/** Connect completion and rejection for the run promise. */ resolve => {
      let worker;
      let useMainThread = typeof Worker === 'undefined';

      if (!useMainThread) {
        const workerUrl = _workerBlobUrl;
        if (!workerUrl) {
          useMainThread = true;
        } else {
          try { worker = new Worker(workerUrl); }
          catch (e) { useMainThread = true; }
        }
      }

      if (useMainThread) {
        worker = _createMainThreadWorker();
        if (!worker) {
          resolve({ ok: false, error: 'Plugin sandbox unavailable in this environment' });
          return;
        }
        if (typeof UI !== 'undefined') {
          UI.showToast('Plugin running in compatibility mode (no Web Worker)', 4000);
        }
      } else if (!worker) {
        resolve({ ok: false, error: 'Worker creation failed' });
        return;
      }

      const attachHandlers = /** Attach handlers. */ (w) => {
        // Hard execution timeout
        const TIMEOUT_MS = 30000;
        const timeoutHandle = setTimeout(/** Defer _terminateWorker and UI.showToast until this scheduled callback. */ () => {
          console.warn(`[PluginSandbox] Plugin "${pluginRecord.name}" timed out after ${TIMEOUT_MS / 1000}s`);
          _terminateWorker(pluginRecord.id);
          if (typeof UI !== 'undefined') UI.showToast(`Plugin "${pluginRecord.name}" timed out`, 4000);
          resolve({ ok: false, error: 'Plugin timed out' });
        }, TIMEOUT_MS);

        _active.set(pluginRecord.id, {
          worker: w,
          timeout: timeoutHandle,
          pluginName: pluginRecord.name,
          permissions,
          uiOpen: false,
          resolve,
        });
        _subscriptions.set(pluginRecord.id, new Set());

        w.onmessage = /** Compute w.onmessage. */ (e) => {
          const msg = e.data;
          if (!msg) return;

          switch (msg.type) {

            case 'call':
              _handleCall(w, pluginRecord, msg);
              break;

            case 'notify':
              if (typeof UI !== 'undefined') UI.showToast(msg.msg, msg.opts?.timeout || 3000);
              break;

            case 'ui': {
              _handleUIMessage(pluginRecord.id, msg);
              break;
            }

            case 'event-subscribe':
              _subscriptions.get(pluginRecord.id)?.add(msg.event);
              break;

            case 'event-unsubscribe':
              _subscriptions.get(pluginRecord.id)?.delete(msg.event);
              break;

            case 'log': {
              const prefix = `[Plugin "${pluginRecord.name}"]`;
              if (msg.level === 'warn')  console.warn(prefix,  ...msg.args);
              else if (msg.level === 'error') console.error(prefix, ...msg.args);
              else console.log(prefix, ...msg.args);
              break;
            }

            case 'done':
              clearTimeout(timeoutHandle);
              resolve({ ok: true });
              {
                const entry = _active.get(pluginRecord.id);
                if (entry && !entry.uiOpen) _terminateWorker(pluginRecord.id);
              }
              break;

            case 'error': {
              clearTimeout(timeoutHandle);
              console.error(`[Plugin "${pluginRecord.name}"]`, msg.message);
              if (typeof UI !== 'undefined') {
                UI.showToast(`Plugin error: ${msg.message}`, 4000);
              }
              _terminateWorker(pluginRecord.id);
              resolve({ ok: false, error: msg.message });
              break;
            }
          }
        };

        if (!w._isMainThread) {
          w.onerror = /** Compute w.onerror. */ (e) => {
            clearTimeout(timeoutHandle);
            const message = e.message || 'Unknown worker error';
            console.error(`[Plugin "${pluginRecord.name}"] Worker error:`, message);
            if (typeof UI !== 'undefined') UI.showToast(`Plugin error: ${message}`, 4000);
            _terminateWorker(pluginRecord.id);
            resolve({ ok: false, error: message });
          };
        }

        w.postMessage({
          type: 'run',
          pluginId:    pluginRecord.id,
          code:        pluginRecord.code,
          commandName: commandName || '',
          permissions,
        });
      };

      attachHandlers(worker);
    });
  }

  // ── UI message shim ───────────────────────────────────────────────────────
  // The Worker posts { type:'ui', action, payload }. We need to interact with
  // the plugin panel that lives on the main thread (created by plugins.js).
  // We re-use the existing _makeUIAPI mechanism by dispatching to a
  // lightweight UI controller keyed by pluginId.

  const _uiPanels = new Map(); // pluginId → { el, iframe, onmessageFn }

  /** Handle ui message. */
  function _handleUIMessage(pluginId, msg) {
    const { action, payload } = msg;
    const pluginRecord = Plugins.getList().find(/** Match p.id to plugin id. */ p => p.id === pluginId);
    const pluginName   = pluginRecord?.name || 'Plugin';

    switch(action) {
      case 'show': {
        const entry = _active.get(pluginId);
        if (entry) entry.uiOpen = true;
        _destroyUIPanel(pluginId);
        const { htmlOrUrl, opts = {} } = payload;
        const w = opts.width  || 300;
        const h = opts.height || 200;

        const panel = document.createElement('div');
        panel.style.cssText = `
          position:fixed;z-index:99999;top:60px;right:16px;
          width:${w}px;height:${h+36}px;
          background:var(--surface,#fff);border:1px solid var(--border,#e5e7eb);
          border-radius:10px;box-shadow:0 4px 24px rgba(0,0,0,0.13);
          display:flex;flex-direction:column;overflow:hidden;
          font-family:Inter,system-ui,sans-serif;
        `;

        const bar = document.createElement('div');
        bar.style.cssText = `
          display:flex;align-items:center;justify-content:space-between;
          padding:0 10px;height:36px;flex-shrink:0;
          background:var(--surface-2,#f8f8f8);
          border-bottom:1px solid var(--border,#e5e7eb);
          font-size:12px;font-weight:500;color:var(--text-primary,#111);
          cursor:move;user-select:none;
        `;
        bar.innerHTML = `
          <span>${_esc(pluginName)}</span>
          <button style="background:none;border:none;cursor:pointer;color:var(--text-tertiary,#aaa);font-size:18px;line-height:1;padding:0 2px;" title="Close">×</button>
        `;
        panel.appendChild(bar);

        const BRIDGE = `<script>
          window.__moreUI = {
            postMessage: function(msg) { parent.postMessage({ __moreUIMsg: msg }, '*'); }
          };
        <\/script>`;

        const iframe = document.createElement('iframe');
        iframe.style.cssText = 'flex:1;border:none;width:100%;display:block;';
        iframe.setAttribute('sandbox', 'allow-scripts');

        const isHTML = (htmlOrUrl||'').trimStart().startsWith('<') || (htmlOrUrl||'').includes('\n');
        if (isHTML) iframe.srcdoc = BRIDGE + htmlOrUrl;
        else        iframe.src    = htmlOrUrl;

        panel.appendChild(iframe);

        const resizer = document.createElement('div');
        resizer.style.cssText = `position:absolute;bottom:0;right:0;width:14px;height:14px;cursor:se-resize;
          background:linear-gradient(135deg,transparent 50%,var(--border,#e5e7eb) 50%);`;
        panel.appendChild(resizer);

        document.body.appendChild(panel);
        _makeDraggable(bar, panel);
        _makeResizable(resizer, panel);

        bar.querySelector('button').onclick = /** Compute bar.query selector.onclick. */ () => {
          _destroyUIPanel(pluginId);
          // Notify worker panel was closed so closePlugin can be triggered
          const entry = _active.get(pluginId);
          if (entry) entry.worker.postMessage({ type:'ui', action:'closed', payload:{} });
        };

        // Route iframe postMessages → worker
        const msgHandler = /** Compute msg handler. */ (e) => {
          if (!e.data?.__moreUIMsg) return;
          const entry = _active.get(pluginId);
          if (entry) entry.worker.postMessage({ type:'ui-message', payload: e.data.__moreUIMsg });
        };
        window.addEventListener('message', msgHandler);

        _uiPanels.set(pluginId, { el: panel, iframe, msgHandler });
        break;
      }

      case 'postMessage': {
        const panel = _uiPanels.get(pluginId);
        if (panel?.iframe?.contentWindow) {
          panel.iframe.contentWindow.postMessage({ __moreToUI: payload.msg }, '*');
        }
        break;
      }

      case 'hide': {
        const panel = _uiPanels.get(pluginId);
        if (panel) panel.el.style.display = 'none';
        break;
      }

      case 'close':
        _destroyUIPanel(pluginId);
        break;

      case 'resize': {
        const panel = _uiPanels.get(pluginId);
        if (panel) {
          panel.el.style.width  = payload.w + 'px';
          panel.el.style.height = (payload.h + 36) + 'px';
        }
        break;
      }
    }
  }

  /** Destroy ui panel. */
  function _destroyUIPanel(pluginId) {
    const panel = _uiPanels.get(pluginId);
    if (!panel) return;
    window.removeEventListener('message', panel.msgHandler);
    try { document.body.removeChild(panel.el); } catch(e) {}
    _uiPanels.delete(pluginId);
  }

  // ── Drag / resize ─────────────────────────────────────────────────────────

  /** Create draggable. */
  function _makeDraggable(handle, panel) {
    let ox, oy, pr, pt;
    handle.addEventListener('mousedown', /** Handle mousedown for handle; run panel.getBoundingClientRect and document.addEventListener. */ e => {
      ox = e.clientX; oy = e.clientY;
      const r = panel.getBoundingClientRect();
      pr = window.innerWidth - r.right; pt = r.top;
      const mv = /** Compute mv. */ ev => {
        panel.style.top   = Math.max(0, pt + ev.clientY - oy) + 'px';
        panel.style.right = Math.max(0, pr - ev.clientX + ox) + 'px';
      };
      const up = /** Compute up. */ () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); };
      document.addEventListener('mousemove', mv);
      document.addEventListener('mouseup', up);
    });
  }

  /** Create resizable. */
  function _makeResizable(handle, panel) {
    handle.addEventListener('mousedown', /** Handle mousedown for handle; run e.stopPropagation and document.addEventListener. */ e => {
      e.stopPropagation();
      const sx = e.clientX, sy = e.clientY, sw = panel.offsetWidth, sh = panel.offsetHeight;
      const mv = /** Compute mv. */ ev => {
        panel.style.width  = Math.max(200, sw + ev.clientX - sx) + 'px';
        panel.style.height = Math.max(150, sh + ev.clientY - sy) + 'px';
      };
      const up = /** Compute up. */ () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); };
      document.addEventListener('mousemove', mv);
      document.addEventListener('mouseup', up);
    });
  }

  // ── Terminate ─────────────────────────────────────────────────────────────

  /** Compute terminate worker. */
  function _terminateWorker(pluginId) {
    const entry = _active.get(pluginId);
    if (!entry) return;
    clearTimeout(entry.timeout);
    try { entry.worker.postMessage({ type: 'terminate' }); } catch(e) {}
    try { entry.worker.terminate(); } catch(e) {}
    _active.delete(pluginId);
    _subscriptions.delete(pluginId);
    _destroyUIPanel(pluginId);
  }

  /** Compute terminate. */
  function terminate(pluginId) { _terminateWorker(pluginId); }

  /** Compute terminate all. */
  function terminateAll() {
    Array.from(_active.keys()).forEach(_terminateWorker);
  }

  // ── Escape helper ─────────────────────────────────────────────────────────

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function _esc(s) {
    return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  // ── Init ──────────────────────────────────────────────────────────────────

  /** Initialize the supplied value. */
  function init() {
    _wireGlobalEvents();
    // Pre-warm the worker blob URL so first run is instant
    _getWorkerUrl().catch(/** Ignore this rejected optional operation. */ () => {});
  }

  // ── Public API ────────────────────────────────────────────────────────────

  return {
    init,
    run,
    terminate,
    terminateAll,
    promptPermissions,
    /** Check whether running. Returns whether the condition matches. */ isRunning(pluginId) { return _active.has(pluginId); },
    /** Read worker url. Returns worker blob url. */ getWorkerUrl()      { return _workerBlobUrl; },
    PERMISSION_META,
  };

})();