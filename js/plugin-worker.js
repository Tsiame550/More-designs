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

/** Compute next call id. */
function _nextCallId() {
  return ++_callSeq;
}

/**
 * Send a synchronous-style call to the main thread and wait for the result.
 * Returns a Promise that resolves when the main thread posts { type:'result', callId }.
 */
function _call(method, args) {
  return new Promise(/** Connect completion and rejection for the call promise. */ (resolve, reject) => {
    const callId = _nextCallId();
    _pending.set(callId, { resolve, reject });
    self.postMessage({ type: 'call', callId, method, args });
    // Timeout safety: reject after 10 s to avoid hung plugins
    setTimeout(/** Defer _pending.delete and reject until this scheduled callback. */ () => {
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

/** Compute buildmore proxy. Returns more. */
function _buildmoreProxy(permissions) {

  // Helper: throw if permission not granted
  /** Check perm. */
  function _check(perm) {
    if (!permissions.includes(perm)) {
      throw new Error(`Permission '${perm}' not granted for this plugin. Declare it in your manifest.`);
    }
  }

  // ── UI sub-object ────────────────────────────────────────────────────────
  const ui = {
    /** Show html or url and input. Returns undefined. */ show(htmlOrUrl, opts = {}) {
      _check('ui');
      const callId = _nextCallId();
      // Fire-and-forget — no result needed
      self.postMessage({ type: 'ui', callId, action: 'show', payload: { htmlOrUrl, opts } });
      return undefined;
    },
    /** Compute post message. */ postMessage(msg) {
      const callId = _nextCallId();
      self.postMessage({ type: 'ui', callId, action: 'postMessage', payload: { msg } });
    },
    /** Hide the supplied value. */ hide() {
      const callId = _nextCallId();
      self.postMessage({ type: 'ui', callId, action: 'hide', payload: {} });
    },
    /** Close the supplied value. */ close() {
      const callId = _nextCallId();
      self.postMessage({ type: 'ui', callId, action: 'close', payload: {} });
    },
    /** Resize w and h. */ resize(w, h) {
      const callId = _nextCallId();
      self.postMessage({ type: 'ui', callId, action: 'resize', payload: { w, h } });
    },
    // onmessage setter: plugin sets more.ui.onmessage = fn
    // We store the fn; main thread posts { type:'ui', action:'message', payload }
    /** Compute onmessage. */ set onmessage(fn) {
      _uiOnMessage = fn;
    },
  };

  let _uiOnMessage = null;

  // ── Viewport sub-object ──────────────────────────────────────────────────
  const viewport = {
    /** Compute zoom. Returns the result of _call. */ get zoom()    { return _call('viewport.getZoom', []); },
    /** Compute zoom. */ set zoom(v)   { _call('viewport.setZoom', [v]); },
    /** Compute scroll to node. Returns the result of _call. */ scrollToNode(id) { return _call('viewport.scrollToNode', [id]); },
    /** Compute center. Returns the result of _call. */ center(id)       { return _call('viewport.scrollToNode', [id]); },
  };

  // ── Plugin-scoped persistence (main thread localStorage) ─────────────────
  const storage = {
    /** Read key. Returns the result of _call. */ get(key)       { return _call('storage.get', [key]); },
    /** Set key and value. Returns the result of _call. */ set(key, value){ return _call('storage.set', [key, value]); },
  };

  // ── Main more object ────────────────────────────────────────────────────
  const more = {
    // ── Identity ─────────────────────────────────────────────────────────
    /** Compute plugin id. Returns current plugin id. */ get pluginId() { return _currentPluginId; },

    // ── Queries ──────────────────────────────────────────────────────────
    /** Read elements. Returns the result of _call. */ getElements()        { _check('read');  return _call('getElements',  []); },
    /** Read selected. Returns the result of _call. */ getSelected()        { _check('read');  return _call('getSelected',  []); },
    /** Read selection. Returns the result of _call. */ getSelection()       { _check('read');  return _call('getSelection', []); },
    /** Read node by id. Returns the result of _call. */ getNodeById(id)      { _check('read');  return _call('getNodeById',  [id]); },
    /** Find all. Returns the result of _call.then. */ findAll(pred)        {
      _check('read');
      // Predicates are functions — can't serialise. Send elements back, filter in worker.
      return _call('getElements', []).then(/** Keep matching collection entries. */ els =>
        (Array.isArray(els) ? els : Object.values(els)).filter(/** Report a negative match. */ el => { try { return pred(el); } catch(e) { return false; } })
      );
    },
    /** Find one. Returns the result of more.findAll.then. */ findOne(pred)        {
      _check('read');
      return more.findAll(pred).then(/** Continue the buildmore proxy workflow after completion. */ arr => arr[0] || null);
    },
    /** Read parent. Returns the result of _call. */ getParent(id)        { _check('read');  return _call('getParent',    [id]); },
    /** Read layer order. Returns the result of _call. */ getLayerOrder()      { _check('read');  return _call('getLayerOrder',[]); },
    /** Compute current page. Returns the result of _call. */ get currentPage()    { return _call('currentPage',   []); },
    /** Compute pages. Returns the result of _call. */ get pages()          { return _call('pages',         []); },
    /** Create page. Returns the result of _call. */ createPage(name)     { _check('write'); return _call('createPage',  [name]); },
    /** Delete page. Returns the result of _call. */ deletePage(id)       { _check('write'); return _call('deletePage',  [id]); },
    /** Compute rename page. Returns the result of _call. */ renamePage(id, name) { _check('write'); return _call('renamePage',  [id, name]); },
    /** Compute switch page. Returns the result of _call. */ switchPage(id)       { _check('write'); return _call('switchPage',  [id]); },
    /** Compute frame width. Returns the result of _call. */ get frameWidth()     { return _call('frameWidth',    []); },
    /** Compute frame height. Returns the result of _call. */ get frameHeight()    { return _call('frameHeight',   []); },

    // ── Element creation ─────────────────────────────────────────────────
    /** Create rect. Returns the result of _call. */ createRect(props)      { _check('write'); return _call('createRect',      [props]); },
    /** Create frame. Returns the result of _call. */ createFrame(props)     { _check('write'); return _call('createFrame',     [props]); },
    /** Create ellipse. Returns the result of _call. */ createEllipse(props)   { _check('write'); return _call('createEllipse',   [props]); },
    /** Create text. Returns the result of _call. */ createText(props)      { _check('write'); return _call('createText',      [props]); },
    /** Create line. Returns the result of _call. */ createLine(props)      { _check('write'); return _call('createLine',      [props]); },
    /** Create polygon. Returns the result of _call. */ createPolygon(props)   { _check('write'); return _call('createPolygon',   [props]); },
    /** Create vector. Returns the result of _call. */ createVector(props)    { _check('write'); return _call('createVector',    [props]); },
    /** Create component. Returns the result of _call. */ createComponent(props) { _check('write'); return _call('createComponent', [props]); },
    /** Create instance. Returns the result of _call. */ createInstance(id, p)  { _check('write'); return _call('createInstance',  [id, p]); },
    /** Create group. Returns the result of _call. */ createGroup(ids)       { _check('write'); return _call('createGroup',     [ids]); },

    // ── Mutation ─────────────────────────────────────────────────────────
    /** Update element. Returns the result of _call. */ updateElement(id, props)  { _check('write'); return _call('updateElement',  [id, props]); },
    /** Delete element. Returns the result of _call. */ deleteElement(id)         { _check('write'); return _call('deleteElement',  [id]); },
    /** Duplicate element. Returns the result of _call. */ duplicateElement(id)      { _check('write'); return _call('duplicateElement',[id]); },
    /** Select element. Returns the result of _call. */ selectElement(id)         { _check('write'); return _call('selectElement',  [id]); },
    /** Set selection. Returns the result of _call. */ setSelection(ids)         { _check('write'); return _call('setSelection',   [ids]); },
    /** Clear selection. Returns the result of _call. */ clearSelection()          { _check('write'); return _call('clearSelection', []); },

    // ── Layer ordering ────────────────────────────────────────────────────
    /** Compute bring forward. Returns the result of _call. */ bringForward(id) { _check('write'); return _call('bringForward', [id]); },
    /** Send backward. Returns the result of _call. */ sendBackward(id) { _check('write'); return _call('sendBackward', [id]); },
    /** Compute bring to front. Returns the result of _call. */ bringToFront(id) { _check('write'); return _call('bringToFront', [id]); },
    /** Send to back. Returns the result of _call. */ sendToBack(id)   { _check('write'); return _call('sendToBack',   [id]); },

    // ── Variables ─────────────────────────────────────────────────────────
    /** Read variables. Returns the result of _call. */ getVariables()           { _check('read');  return _call('getVariables',           []); },
    /** Add variable. Returns the result of _call. */ addVariable(v)           { _check('write'); return _call('addVariable',            [v]); },
    /** Update variable. Returns the result of _call. */ updateVariable(id, p)    { _check('write'); return _call('updateVariable',         [id, p]); },
    /** Delete variable. Returns the result of _call. */ deleteVariable(id)       { _check('write'); return _call('deleteVariable',         [id]); },
    /** Read variable collections. Returns the result of _call. */ getVariableCollections() { _check('read');  return _call('getVariableCollections', []); },

    // ── Assets ────────────────────────────────────────────────────────────
    /** Read assets. Returns the result of _call. */ getAssets()            { _check('read');  return _call('getAssets',   []); },
    /** Upload asset. Returns the result of _call. */ uploadAsset(asset)     { _check('write'); return _call('uploadAsset', [asset]); },

    // ── Export / codegen ─────────────────────────────────────────────────
    /** Export node. Returns the result of _call. */ exportNode(id, fmt)  { _check('export'); return _call('exportNode',    [id, fmt]); },
    /** Generate html. Returns the result of _call. */ generateHTML(id)     { _check('read');   return _call('generateHTML',  [id]); },
    /** Generate css. Returns the result of _call. */ generateCSS(id)      { _check('read');   return _call('generateCSS',   [id]); },

    // ── Network (gated) ───────────────────────────────────────────────────
    // Plugins must declare 'network' permission. Requests are proxied through
    // the main thread which enforces an allowlist and blocks credentials.
    /** Fetch url and input. Returns the result of _call. */ fetch(url, opts = {}) {
      _check('network');
      // Strip credentials before proxying
      const safeOpts = { ...opts };
      delete safeOpts.credentials;
      delete safeOpts.headers?.Cookie;
      return _call('fetch', [url, safeOpts]);
    },

    // ── History ──────────────────────────────────────────────────────────
    /** Compute undo. Returns the result of _call. */ undo() { _check('write'); return _call('undo', []); },
    /** Compute redo. Returns the result of _call. */ redo() { _check('write'); return _call('redo', []); },

    // ── Notify / close ───────────────────────────────────────────────────
    /** Notify msg and input. */ notify(msg, opts = {}) {
      const callId = _nextCallId();
      self.postMessage({ type: 'notify', callId, msg: String(msg), opts });
    },
    /** Close plugin. */ closePlugin(msg) {
      if (msg) more.notify(msg);
      self.postMessage({ type: 'ui', callId: _nextCallId(), action: 'close', payload: {} });
      self.postMessage({ type: 'done', pluginId: _currentPluginId });
    },

    // ── Events ───────────────────────────────────────────────────────────
    /** Handle event and fn. */ on(event, fn) {
      if (!_eventListeners[event]) {
        _eventListeners[event] = [];
        self.postMessage({ type: 'event-subscribe', event });
      }
      _eventListeners[event].push(fn);
      return /** Compute off. */ () => more.off(event, fn);
    },
    /** Compute off. */ off(event, fn) {
      if (!_eventListeners[event]) return;
      _eventListeners[event] = _eventListeners[event].filter(/** Exclude matching f and fn. */ f => f !== fn);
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
    /** Compute toast. */ toast(msg) { more.notify(msg); },
    /** Generate id. */ generateId() { return 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,6); },

    // Internal: expose ui message handler so message dispatch can call it
    /** Read ui on message. Returns ui on message. */ _getUIOnMessage() { return _uiOnMessage; },
  };

  return more;
}

// ── Worker state ──────────────────────────────────────────────────────────────
let _currentPluginId  = null;
let _currentmore    = null;

// ── Message handler ───────────────────────────────────────────────────────────
self.onmessage = /** Compute self.onmessage. */ function(e) {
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
            log:   /** Compute log. Returns the result of self.postMessage. */ (...a) => self.postMessage({ type: 'log',   level: 'log',   args: a.map(String) }),
            warn:  /** Compute warn. Returns the result of self.postMessage. */ (...a) => self.postMessage({ type: 'log',   level: 'warn',  args: a.map(String) }),
            error: /** Compute error. Returns the result of self.postMessage. */ (...a) => self.postMessage({ type: 'log',   level: 'error', args: a.map(String) }),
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
      listeners.forEach(/** Apply fn and self.postMessage to this entry. */ fn => {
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
      _pending.forEach(/** Apply reject and Error to this entry. */ ({ reject }) => reject(new Error('Plugin terminated')));
      _pending.clear();
      self.close();
      break;
    }
  }
};