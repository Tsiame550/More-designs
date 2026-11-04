/**
 * Resolve API base for localhost, LAN phone, and production.
 * Same-origin (server.js) when not on loopback — never point a phone at localhost.
 */
(/** Initialize the more api base module in its private scope. */ function (global) {
  'use strict';

  /** Check whether loopback host. */
  function isLoopbackHost(h) {
    return h === 'localhost' || h === '127.0.0.1' || h === '::1';
  }

  /** Check whether private host. */
  function isPrivateHost(h) {
    h = String(h || '').toLowerCase();
    if (isLoopbackHost(h)) return true;
    if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
    if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
    if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
    return false;
  }

  /** Compute origin host. */
  function originHost(origin) {
    try { return new URL(origin).hostname; } catch (_) { return ''; }
  }

  /** Compute more api base. Updates browser storage. */
  function moreApiBase() {
    try {
      var h = global.location && global.location.hostname;
      var pageOrigin = global.location && global.location.origin;

      // Phone / LAN: always same-origin. Ignore stale localStorage pointing at localhost.
      if (h && !isLoopbackHost(h) && pageOrigin && pageOrigin !== 'null') {
        try {
          var stored = global.localStorage && global.localStorage.getItem('more_api_base');
          if (stored && isLoopbackHost(originHost(stored))) {
            global.localStorage.removeItem('more_api_base');
          }
        } catch (_) { /* ignore */ }
        var m = global.document && global.document.querySelector('meta[name="more-api"]');
        if (m && m.content) {
          var meta = m.content.replace(/\/$/, '');
          if (!isLoopbackHost(originHost(meta))) return meta;
        }
        return pageOrigin.replace(/\/$/, '');
      }

      if (isLoopbackHost(h)) {
        try {
          var storedLocal = global.localStorage && global.localStorage.getItem('more_api_base');
          if (storedLocal) return storedLocal.replace(/\/$/, '');
        } catch (_) { /* ignore */ }
        return 'http://localhost:3001';
      }

      var metaEl = global.document && global.document.querySelector('meta[name="more-api"]');
      if (metaEl && metaEl.content) return metaEl.content.replace(/\/$/, '');
      if (pageOrigin && pageOrigin !== 'null') return pageOrigin.replace(/\/$/, '');
    } catch (_) { /* ignore */ }
    return 'http://localhost:3001';
  }

  global.moreApiBase = moreApiBase;
  try {
    global._more_API_BASE = moreApiBase();
  } catch (_) { /* ignore */ }
})(typeof window !== 'undefined' ? window : this);
