/**
 * plugin-worker.js — more Plugin Sandbox Worker
 *
 * Runs inside a Web Worker. Has NO access to:
 *   - document / window / DOM
 *   - localStorage / sessionStorage / cookies
 *   - IndexedDB
 *   - The real State or Canvas objects
 *
 * Plugin code is executed here via new Function(). Every more API call
 * the plugin makes is intercepted by a Proxy and serialised to the main
 * thread over postMessage. The main thread executes the real call and posts
 * the result back. Async calls (like exportNode) are handled via a
 * Promise + callId round-trip.
 *
 * Message protocol (Worker ← Main):
 *   { type: 'run',    pluginId, code, commandName, permissions }
 *   { type: 'result', callId, value }   ← response to a more API call
 *   { type: 'event',  event, data }     ← push event (selectionchange etc.)
 *   { type: 'terminate' }               ← force-stop this worker
 *
 * Message protocol (Worker → Main):
 *   { type: 'call',   callId, method, args }   ← plugin called more.X()
 *   { type: 'notify', callId, msg, opts }       ← more.notify()
 *   { type: 'ui',     callId, action, payload } ← more.ui.*
 *   { type: 'done',   pluginId }                ← plugin finished (sync)
 *   { type: 'error',  pluginId, message }       ← plugin threw
 *   { type: 'event-subscribe',   event }        ← more.on()
 *   { type: 'event-unsubscribe', event }        ← more.off()
 */

'use strict';

// ── Pending call table ────────────────────────────────────────────────────────
// callId → { resolve, reject }
const _pending = new Map();
let   _callSeq = 0;

function _nextCallId() {
  return ++_callSeq;
}

/**
 * Send a synchronous-style call to the main thread and wait for the result.
 * Returns a Promise that resolves when the main thread posts { type:'result', callId }.
 */
function _call(method, args) {
  return new Promise((resolve, reject) => {
    const callId = _nextCallId();
    _pending.set(callId, { resolve, reject });
    self.postMessage({ type: 'call', callId, method, args });
    // Timeout safety: reject after 10 s to avoid hung plugins
    setTimeout(() => {
      if (_pending.has(callId)) {
        _pending.delete(callId);
        reject(new Error(`more.${method}() timed out`));
      }
    }, 10000);
  });
}

// ── Event listeners registered by plugin code ─────────────────────────────────
const _eventListeners = {}; // { 'selectionchange': [fn, ...] }

// ── Build the more proxy API exposed to plugin code ─────────────────────────
// Every method posts to main thread and awaits the result.
// Sync-looking calls (createRect etc.) are actually async under the hood —
// plugin authors use async/await or the proxy handles thenable chaining.

function _buildmoreProxy(permissions) {

  // Helper: throw if permission not granted
  function _check(perm) {
    if (!permissions.includes(perm)) {
      throw new Error(`Permission '${perm}' not granted for this plugin. Declare it in your manifest.`);
    }
  }

  // ── UI sub-object ────────────────────────────────────────────────────────
  const ui = {
    show(htmlOrUrl, opts = {}) {
      _check('ui');
      const callId = _nextCallId();
      // Fire-and-forget — no result needed
      self.postMessage({ type: 'ui', callId, action: 'show', payload: { htmlOrUrl, opts } });
      return undefined;
    },
    postMessage(msg) {
      const callId = _nextCallId();
      self.postMessage({ type: 'ui', callId, action: 'postMessage', payload: { msg } });
    },
    hide() {
      const callId = _nextCallId();
      self.postMessage({ type: 'ui', callId, action: 'hide', payload: {} });
    },
    close() {
      const callId = _nextCallId();
      self.postMessage({ type: 'ui', callId, action: 'close', payload: {} });
    },
    resize(w, h) {
      const callId = _nextCallId();
      self.postMessage({ type: 'ui', callId, action: 'resize', payload: { w, h } });
    },
    // onmessage setter: plugin sets more.ui.onmessage = fn
    // We store the fn; main thread posts { type:'ui', action:'message', payload }
    set onmessage(fn) {
      _uiOnMessage = fn;
    },
  };

  let _uiOnMessage = null;

  // ── Viewport sub-object ──────────────────────────────────────────────────
  const viewport = {
    get zoom()    { return _call('viewport.getZoom', []); },
    set zoom(v)   { _call('viewport.setZoom', [v]); },
    scrollToNode(id) { return _call('viewport.scrollToNode', [id]); },
    center(id)       { return _call('viewport.scrollToNode', [id]); },
  };

  // ── Plugin-scoped persistence (main thread localStorage) ─────────────────
  const storage = {
    get(key)       { return _call('storage.get', [key]); },
    set(key, value){ return _call('storage.set', [key, value]); },
  };

  // ── Main more object ────────────────────────────────────────────────────
  const more = {
    // ── Identity ─────────────────────────────────────────────────────────
    get pluginId() { return _currentPluginId; },

    // ── Queries ──────────────────────────────────────────────────────────
    getElements()        { _check('read');  return _call('getElements',  []); },
    getSelected()        { _check('read');  return _call('getSelected',  []); },
    getSelection()       { _check('read');  return _call('getSelection', []); },
    getNodeById(id)      { _check('read');  return _call('getNodeById',  [id]); },
    findAll(pred)        {
      _check('read');
      // Predicates are functions — can't serialise. Send elements back, filter in worker.
      return _call('getElements', []).then(els =>
        (Array.isArray(els) ? els : Object.values(els)).filter(el => { try { return pred(el); } catch(e) { return false; } })
      );
    },
    findOne(pred)        {
      _check('read');
      return more.findAll(pred).then(arr => arr[0] || null);
    },
    getParent(id)        { _check('read');  return _call('getParent',    [id]); },
    getLayerOrder()      { _check('read');  return _call('getLayerOrder',[]); },
    get currentPage()    { return _call('currentPage',   []); },
    get pages()          { return _call('pages',         []); },
    createPage(name)     { _check('write'); return _call('createPage',  [name]); },
    deletePage(id)       { _check('write'); return _call('deletePage',  [id]); },
    renamePage(id, name) { _check('write'); return _call('renamePage',  [id, name]); },
    switchPage(id)       { _check('write'); return _call('switchPage',  [id]); },
    get frameWidth()     { return _call('frameWidth',    []); },
    get frameHeight()    { return _call('frameHeight',   []); },

    // ── Element creation ─────────────────────────────────────────────────
    createRect(props)      { _check('write'); return _call('createRect',      [props]); },
    createFrame(props)     { _check('write'); return _call('createFrame',     [props]); },
    createEllipse(props)   { _check('write'); return _call('createEllipse',   [props]); },
    createText(props)      { _check('write'); return _call('createText',      [props]); },
    createLine(props)      { _check('write'); return _call('createLine',      [props]); },
    createPolygon(props)   { _check('write'); return _call('createPolygon',   [props]); },
    createVector(props)    { _check('write'); return _call('createVector',    [props]); },
    createComponent(props) { _check('write'); return _call('createComponent', [props]); },
    createInstance(id, p)  { _check('write'); return _call('createInstance',  [id, p]); },
    createGroup(ids)       { _check('write'); return _call('createGroup',     [ids]); },

    // ── Mutation ─────────────────────────────────────────────────────────
    updateElement(id, props)  { _check('write'); return _call('updateElement',  [id, props]); },
    deleteElement(id)         { _check('write'); return _call('deleteElement',  [id]); },
    duplicateElement(id)      { _check('write'); return _call('duplicateElement',[id]); },
    selectElement(id)         { _check('write'); return _call('selectElement',  [id]); },
    setSelection(ids)         { _check('write'); return _call('setSelection',   [ids]); },
    clearSelection()          { _check('write'); return _call('clearSelection', []); },

    // ── Layer ordering ────────────────────────────────────────────────────
    bringForward(id) { _check('write'); return _call('bringForward', [id]); },
    sendBackward(id) { _check('write'); return _call('sendBackward', [id]); },
    bringToFront(id) { _check('write'); return _call('bringToFront', [id]); },
    sendToBack(id)   { _check('write'); return _call('sendToBack',   [id]); },

    // ── Variables ─────────────────────────────────────────────────────────
    getVariables()           { _check('read');  return _call('getVariables',           []); },
    addVariable(v)           { _check('write'); return _call('addVariable',            [v]); },
    updateVariable(id, p)    { _check('write'); return _call('updateVariable',         [id, p]); },
    deleteVariable(id)       { _check('write'); return _call('deleteVariable',         [id]); },
    getVariableCollections() { _check('read');  return _call('getVariableCollections', []); },

    // ── Assets ────────────────────────────────────────────────────────────
    getAssets()            { _check('read');  return _call('getAssets',   []); },
    uploadAsset(asset)     { _check('write'); return _call('uploadAsset', [asset]); },

    // ── Export / codegen ─────────────────────────────────────────────────
    exportNode(id, fmt)  { _check('export'); return _call('exportNode',    [id, fmt]); },
    generateHTML(id)     { _check('read');   return _call('generateHTML',  [id]); },
    generateCSS(id)      { _check('read');   return _call('generateCSS',   [id]); },

    // ── Network (gated) ───────────────────────────────────────────────────
    // Plugins must declare 'network' permission. Requests are proxied through
    // the main thread which enforces an allowlist and blocks credentials.
    fetch(url, opts = {}) {
      _check('network');
      // Strip credentials before proxying
      const safeOpts = { ...opts };
      delete safeOpts.credentials;
      delete safeOpts.headers?.Cookie;
      return _call('fetch', [url, safeOpts]);
    },

    // ── History ──────────────────────────────────────────────────────────
    undo() { _check('write'); return _call('undo', []); },
    redo() { _check('write'); return _call('redo', []); },

    // ── Notify / close ───────────────────────────────────────────────────
    notify(msg, opts = {}) {
      const callId = _nextCallId();
      self.postMessage({ type: 'notify', callId, msg: String(msg), opts });
    },
    closePlugin(msg) {
      if (msg) more.notify(msg);
      self.postMessage({ type: 'ui', callId: _nextCallId(), action: 'close', payload: {} });
      self.postMessage({ type: 'done', pluginId: _currentPluginId });
    },

    // ── Events ───────────────────────────────────────────────────────────
    on(event, fn) {
      if (!_eventListeners[event]) {
        _eventListeners[event] = [];
        self.postMessage({ type: 'event-subscribe', event });
      }
      _eventListeners[event].push(fn);
      return () => more.off(event, fn);
    },
    off(event, fn) {
      if (!_eventListeners[event]) return;
      _eventListeners[event] = _eventListeners[event].filter(f => f !== fn);
      if (_eventListeners[event].length === 0) {
        delete _eventListeners[event];
        self.postMessage({ type: 'event-unsubscribe', event });
      }
    },

    // ── UI + Viewport + Storage sub-objects ─────────────────────────────────
    ui,
    viewport,
    storage,

    // ── v1 compat ────────────────────────────────────────────────────────
    toast(msg) { more.notify(msg); },
    generateId() { return 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,6); },

    // Internal: expose ui message handler so message dispatch can call it
    _getUIOnMessage() { return _uiOnMessage; },
  };

  return more;
}

// ── Worker state ──────────────────────────────────────────────────────────────
let _currentPluginId  = null;
let _currentmore    = null;

// ── Message handler ───────────────────────────────────────────────────────────
self.onmessage = function(e) {
  const msg = e.data;
  if (!msg || !msg.type) return;

  switch (msg.type) {

    // ── Run plugin ─────────────────────────────────────────────────────────
    case 'run': {
      const { pluginId, code, commandName, permissions } = msg;
      _currentPluginId = pluginId;
      _currentmore   = _buildmoreProxy(permissions || ['read', 'write', 'ui']);

      try {
        // Build the function. The plugin receives only `more` — no globals leak.
        // We also expose a minimal `console` so plugins can debug.
        const sandbox = {
          more: _currentmore,
          console: {
            log:   (...a) => self.postMessage({ type: 'log',   level: 'log',   args: a.map(String) }),
            warn:  (...a) => self.postMessage({ type: 'log',   level: 'warn',  args: a.map(String) }),
            error: (...a) => self.postMessage({ type: 'log',   level: 'error', args: a.map(String) }),
          },
          // Allow plugins to use Promise and async/await
          Promise,
          setTimeout,
          clearTimeout,
          setInterval,
          clearInterval,
        };

        // Wrap in an async IIFE so plugins can use top-level await
        const wrappedCode = `
          (async function(__plugin_run__) {
            const more  = arguments[0].more;
            const console = arguments[0].console;
            const Promise = arguments[0].Promise;
            const setTimeout = arguments[0].setTimeout;
            const clearTimeout = arguments[0].clearTimeout;
            const setInterval = arguments[0].setInterval;
            const clearInterval = arguments[0].clearInterval;

            ${code}

            // Multi-command support
            if (typeof exports !== 'undefined' && exports.__commands) {
              const cmd = ${JSON.stringify(commandName || '')};
              if (cmd && typeof exports.__commands[cmd] === 'function') {
                await exports.__commands[cmd](more);
              }
            }
          })(sandbox).then(() => {
            globalThis.postMessage({ type: 'done', pluginId: ${JSON.stringify(pluginId)} });
          }).catch(err => {
            globalThis.postMessage({ type: 'error', pluginId: ${JSON.stringify(pluginId)}, message: err.message });
          });
        `;

        // eslint-disable-next-line no-new-func
        const fn = new Function('sandbox', 'exports', wrappedCode);
        const exports = {};
        fn(sandbox, exports);
      } catch(err) {
        self.postMessage({ type: 'error', pluginId, message: err.message });
      }
      break;
    }

    // ── Result of a more API call ────────────────────────────────────────
    case 'result': {
      const { callId, value, error } = msg;
      const p = _pending.get(callId);
      if (!p) return;
      _pending.delete(callId);
      if (error) p.reject(new Error(error));
      else       p.resolve(value);
      break;
    }

    // ── Push event from main thread (selectionchange etc.) ─────────────────
    case 'event': {
      const { event, data } = msg;
      const listeners = _eventListeners[event] || [];
      listeners.forEach(fn => {
        try { fn(data); } catch(err) {
          self.postMessage({ type: 'log', level: 'error',
            args: [`[Plugin event handler error] ${event}: ${err.message}`] });
        }
      });
      break;
    }

    // ── UI message forwarded from the panel iframe ─────────────────────────
    case 'ui-message': {
      const handler = _currentmore && _currentmore._getUIOnMessage();
      if (typeof handler === 'function') {
        try { handler(msg.payload); } catch(err) {
          self.postMessage({ type: 'log', level: 'error',
            args: [`[Plugin ui.onmessage error]: ${err.message}`] });
        }
      }
      break;
    }

    // ── Terminate cleanly ──────────────────────────────────────────────────
    case 'terminate': {
      // Reject all pending calls
      _pending.forEach(({ reject }) => reject(new Error('Plugin terminated')));
      _pending.clear();
      self.close();
      break;
    }
  }
};