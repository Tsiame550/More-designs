/**
 * photolab-handoff.js — Send a picture to PhotoLab and bring the edit back.
 */
(function (global) {
  'use strict';

  var HANDOFF_KEY = 'more-photolab-handoff';
  var RESULT_KEY = 'more-photolab-result';

  function apiBase() {
    if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
      if (location.port && location.port !== '3001') return 'http://localhost:3001';
    }
    var meta = document.querySelector('meta[name="more-api"]');
    return (meta && meta.content) || '';
  }

  function readJson(key) {
    try {
      var raw = sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function read() {
    return readJson(HANDOFF_KEY);
  }

  function peekResult() {
    return readJson(RESULT_KEY);
  }

  function clearResult() {
    try { sessionStorage.removeItem(RESULT_KEY); } catch (_) {}
  }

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

  async function open(opts) {
    opts = opts || {};
    if (!opts.src && !opts.fileId) throw new Error('This picture has no image yet');
    var token = localStorage.getItem('more_api_token') || '';
    if (!token) throw new Error('Sign in to edit in PhotoLab');
    if (opts.fileId) {
      var check = await fetch(apiBase() + '/files/' + encodeURIComponent(opts.fileId), {
        headers: { Authorization: 'Bearer ' + token },
      });
      if (check.ok) {
        var prev = await check.json().catch(function () { return {}; });
        var stored = prev.file && prev.file.data;
        if (stored && stored.product === 'photolab') {
          remember(opts.fileId, opts);
          location.href = 'photolab.html#file=' + encodeURIComponent(opts.fileId);
          return;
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
        data: {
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
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok || !data.file || !data.file.id) {
      throw new Error(data.error || 'Could not open PhotoLab');
    }
    remember(data.file.id, opts);
    location.href = 'photolab.html#file=' + encodeURIComponent(data.file.id);
  }

  function marksToElements(host, marks) {
    host = host || { x: 0, y: 0, width: 400, height: 300 };
    return (marks || []).map(function (m) {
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
    function close() {
      menu.remove();
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    }
    function onDoc(e) {
      if (!menu.contains(e.target)) close();
    }
    function onKey(e) {
      if (e.key === 'Escape') close();
    }
    menu.querySelector('button').addEventListener('click', function () {
      close();
      if (onPick) onPick();
    });
    setTimeout(function () {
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
