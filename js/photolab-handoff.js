/**
 * photolab-handoff.js — Send a picture to PhotoLab and bring the edit back.
 */
(/** Initialize the photolab handoff module in its private scope. */ function (global) {
  'use strict';

  var HANDOFF_KEY = 'more-photolab-handoff';
  var RESULT_KEY = 'more-photolab-result';

  /** Resolve the API base URL used by this module’s requests. */
  function apiBase() {
    if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
      if (location.port && location.port !== '3001') return 'http://localhost:3001';
    }
    var meta = document.querySelector('meta[name="more-api"]');
    return (meta && meta.content) || '';
  }

  /** Read json. */
  function readJson(key) {
    try {
      var raw = sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  /** Read the supplied value. Returns the result of readJson. */
  function read() {
    return readJson(HANDOFF_KEY);
  }

  /** Read the live result. Returns the result of readJson. */
  function peekResult() {
    return readJson(RESULT_KEY);
  }

  /** Clear result. Updates browser storage. */
  function clearResult() {
    try { sessionStorage.removeItem(RESULT_KEY); } catch (_) {}
  }

  /** Compute remember. Updates browser storage. */
  function remember(photoFile, opts) {
    var handoff = {
      photoFile: photoFile,
      name: opts.name || 'Photo',
      returnTo: opts.returnTo || '',
      returnFile: opts.returnFile || '',
      returnTarget: opts.returnTarget || '',
      returnKind: opts.returnKind || 'element',
      returnHref: opts.returnHref || '',
      previousSrc: opts.src || '',
    };
    try { sessionStorage.setItem(HANDOFF_KEY, JSON.stringify(handoff)); } catch (_) {}
  }

  let activeEditor = null;

  /** Compute launch. Returns a new Promise value. May navigate the current page. */
  function launch(photoFile, opts) {
    if (!opts.embedded) {
      location.href = 'photolab.html#file=' + encodeURIComponent(photoFile);
      return;
    }
    if (activeEditor) throw new Error('Close the current PhotoLab editor first');
    const session = global.crypto.randomUUID();
    const previousFocus = document.activeElement;
    const dialog = document.createElement('dialog');
    dialog.className = 'pl-embedded';
    dialog.style.cssText = 'margin:auto;inset:0;width:calc(100vw - 32px);max-width:1600px;height:calc(100vh - 32px);max-height:none;padding:0;border:1px solid #555;border-radius:12px;background:#fff;color:#171717;overflow:hidden';
    dialog.innerHTML = '<header style="height:42px;display:flex;align-items:center;gap:12px;padding:0 14px;border-bottom:1px solid #ddd;font:13px system-ui"><strong id="pl-embedded-title">PhotoLab · Edit photo</strong><span role="status" style="flex:1" id="pl-embedded-status">Changes apply to your layout when you choose Apply.</span><button type="button" data-pl-close style="padding:5px 12px;cursor:pointer">Cancel</button></header><iframe title="PhotoLab photo editor" style="display:block;width:100%;height:calc(100% - 43px);border:0"></iframe>';
    dialog.setAttribute('aria-labelledby', 'pl-embedded-title');
    const frame = dialog.querySelector('iframe');
    frame.src = '/photolab.html#file=' + encodeURIComponent(photoFile) + '&embedded=' + encodeURIComponent(session);
    document.body.appendChild(dialog);
    activeEditor = dialog;
    dialog.showModal();
    return new Promise(/** Connect completion and rejection for the launch promise. */ function (resolve) {
      let applying = false, applied = false;
      /** Close the supplied value. */
      function close() {
        if (applying) return;
        dialog.close();
      }
      dialog.querySelector('[data-pl-close]').addEventListener('click', close);
      dialog.addEventListener('cancel', /** Handle cancel for dialog; run event.preventDefault. */ function (event) { if (applying) event.preventDefault(); });
      dialog.addEventListener('close', /** Handle close for dialog; run global.removeEventListener and dialog.remove. Performs a network request and updates browser storage. */ function () {
        global.removeEventListener('message', onMessage);
        dialog.remove();
        activeEditor = null;
        const handoff = read();
        if (handoff && handoff.photoFile === photoFile) {
          try { sessionStorage.removeItem(HANDOFF_KEY); } catch (_) {}
        }
        if (previousFocus && previousFocus.isConnected) previousFocus.focus();
        if (!applied) {
          const token = localStorage.getItem('more_api_token') || '';
          fetch(apiBase() + '/files/' + encodeURIComponent(photoFile), { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } }).catch(/** Ignore this rejected optional operation. */ function () {});
        }
        resolve();
      }, { once: true });
      /** Handle message. */
      async function onMessage(event) {
        if (event.origin !== location.origin || event.source !== frame.contentWindow || !event.data || event.data.session !== session) return;
        if (event.data.type === 'more:photolab-cancel') { close(); return; }
        if (event.data.type !== 'more:photolab-apply' || applying) return;
        const result = event.data.result;
        if (!result || !result.src || result.returnTarget !== opts.returnTarget || result.photoFile !== photoFile || result.returnFile !== (opts.returnFile || '')) return;
        applying = true;
        try {
          if (opts.onApply) await opts.onApply(result);
          clearResult();
          applied = true;
          applying = false;
          close();
        } catch (error) {
          dialog.querySelector('[role="status"]').textContent = error.message || 'Could not apply photo. Try again.';
          applying = false;
        }
      }
      global.addEventListener('message', onMessage);
    });
  }

  let opening = false;
  /** Open opts. Returns the result of openImpl. */
  async function open(opts) {
    if (opts && opts.embedded) {
      if (opening || activeEditor) throw new Error('Close the current PhotoLab editor first');
      opening = true;
    }
    try { return await openImpl(opts); }
    finally { opening = false; }
  }

  /** Open impl. Returns the result of launch. Performs a network request and writes the HTTP response. */
  async function openImpl(opts) {
    opts = opts || {};
    if (opts.embedded && activeEditor) throw new Error('Close the current PhotoLab editor first');
    if (!opts.src && !opts.fileId) throw new Error('This picture has no image yet');
    var token = localStorage.getItem('more_api_token') || '';
    if (!token) throw new Error('Sign in to edit in PhotoLab');
    let existingData = null;
    if (opts.fileId) {
      var check = await fetch(apiBase() + '/files/' + encodeURIComponent(opts.fileId), {
        headers: { Authorization: 'Bearer ' + token },
      });
      if (check.ok) {
        var prev = await check.json().catch(/** Handle a rejected open impl operation. */ function () { return {}; });
        var stored = prev.file && prev.file.data;
        if (stored && stored.product === 'photolab') {
          if (opts.embedded) existingData = stored;
          else {
            remember(opts.fileId, opts);
            return launch(opts.fileId, opts);
          }
        }
      }
    }
    if (!opts.src) throw new Error('This picture has no image yet');
    var res = await fetch(apiBase() + '/files', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: String(opts.name || 'Photo').slice(0, 80),
        kind: 'photolab',
        data: existingData || {
          product: 'photolab',
          version: 1,
          src: opts.src,
          assetId: opts.assetId || '',
          media: /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(opts.src) ? 'video' : 'image',
          filters: {
            brightness: 100, contrast: 100, saturation: 100, blur: 0, grayscale: 0,
            rotate: 0, flipH: false, flipV: false,
          },
        },
      }),
    });
    var data = await res.json().catch(/** Handle a rejected open impl operation. */ function () { return {}; });
    if (!res.ok || !data.file || !data.file.id) {
      throw new Error(data.error || 'Could not open PhotoLab');
    }
    remember(data.file.id, opts);
    return launch(data.file.id, opts);
  }

  /** Compute marks to elements. Returns a derived array. */
  function marksToElements(host, marks) {
    host = host || { x: 0, y: 0, width: 400, height: 300 };
    return (marks || []).map(/** Build a result with type, label, text, x, y, width. */ function (m) {
      if (!m) return null;
      var x = host.x + (Number(m.x) || 0) * host.width;
      var y = host.y + (Number(m.y) || 0) * host.height;
      if (m.kind === 'logo' && m.src) {
        var w = Math.max(24, (Number(m.w) || 0.22) * host.width);
        return {
          type: 'image',
          label: 'Logo',
          src: m.src,
          x: x,
          y: y,
          width: w,
          height: w,
        };
      }
      if (!m.text) return null;
      return {
        type: 'text',
        label: String(m.text).slice(0, 28),
        text: m.text,
        x: x,
        y: y,
        width: Math.max(80, (Number(m.w) || 0.84) * host.width),
        height: Math.max(28, (Number(m.size) || 32) * 1.4),
        fontSize: Number(m.size) || 32,
        fontWeight: Number(m.weight) || 700,
        textAlign: m.align || 'left',
        textColor: m.color || '#ffffff',
      };
    }).filter(Boolean);
  }

  /** Write result. Returns result. Updates browser storage. */
  function writeResult(asset, extras) {
    var handoff = read();
    if (!handoff) return null;
    extras = extras || {};
    var result = {
      returnTo: handoff.returnTo,
      returnFile: handoff.returnFile,
      returnTarget: handoff.returnTarget,
      returnKind: handoff.returnKind || 'element',
      previousSrc: handoff.previousSrc || '',
      src: asset && asset.url,
      assetId: (asset && asset.id) || '',
      poster: extras.poster || '',
      photoFile: handoff.photoFile || '',
      marks: Array.isArray(extras.marks) ? extras.marks : [],
      width: Number(extras.width) || 0,
      height: Number(extras.height) || 0,
    };
    try { sessionStorage.setItem(RESULT_KEY, JSON.stringify(result)); } catch (_) {}
    try { sessionStorage.removeItem(HANDOFF_KEY); } catch (_) {}
    return result;
  }

  /** Show menu. */
  function showMenu(x, y, onPick) {
    var existing = document.getElementById('pl-handoff-menu');
    if (existing) existing.remove();
    var menu = document.createElement('div');
    menu.id = 'pl-handoff-menu';
    menu.setAttribute('role', 'menu');
    menu.style.cssText = 'position:fixed;z-index:200000;min-width:180px;background:#fff;color:#1c1917;border:1px solid #e7e5e4;border-radius:8px;box-shadow:0 12px 40px rgba(0,0,0,.16);padding:4px;font:13px/1.2 ui-sans-serif,system-ui,sans-serif';
    menu.innerHTML = '<button type="button" role="menuitem" style="display:block;width:100%;text-align:left;border:0;background:transparent;padding:8px 10px;border-radius:6px;cursor:pointer">Edit in PhotoLab</button>';
    document.body.appendChild(menu);
    var w = menu.offsetWidth || 180;
    var h = menu.offsetHeight || 40;
    menu.style.left = Math.max(8, Math.min(x, window.innerWidth - w - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(y, window.innerHeight - h - 8)) + 'px';
    /** Close the supplied value. */
    function close() {
      menu.remove();
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    }
    /** Handle doc. */
    function onDoc(e) {
      if (!menu.contains(e.target)) close();
    }
    /** Handle key. */
    function onKey(e) {
      if (e.key === 'Escape') close();
    }
    menu.querySelector('button').addEventListener('click', /** Handle click for menu.querySelector; run close and onPick. */ function () {
      close();
      if (onPick) onPick();
    });
    setTimeout(/** Defer document.addEventListener until this scheduled callback. */ function () {
      document.addEventListener('mousedown', onDoc);
      document.addEventListener('keydown', onKey);
    }, 0);
  }

  global.PhotoLabHandoff = {
    open: open,
    read: read,
    peekResult: peekResult,
    clearResult: clearResult,
    writeResult: writeResult,
    marksToElements: marksToElements,
    showMenu: showMenu,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.PhotoLabHandoff;
