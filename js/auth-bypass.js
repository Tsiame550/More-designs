/**
 * Temporary auth bypass client helper.
 * When the server sets cookie more_auth_bypass=1 (more_AUTH_DISABLED),
 * ensures a local session token so existing login guards keep working.
 * Remove the env flag to restore normal login — no auth code deleted.
 */
(/** Initialize the auth bypass module in its private scope. */ function () {
  var TOKEN_KEY = 'more_api_token';
  var BYPASS_KEY = 'more_auth_bypass';
  var OPT_OUT = 'more_auth_signed_out';
  var PENDING = 'dev-bypass-pending';

  /** Resolve the API base URL used by this module’s requests. Returns the value selected by the condition. */
  function apiBase() {
    if (window._more_API_BASE) return window._more_API_BASE;
    var h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return 'http://localhost:3001';
    var meta = document.querySelector('meta[name="more-api"]');
    return (meta && meta.content) ? meta.content : window.location.origin;
  }

  /** Compute cookie on. Returns the result of test. */
  function cookieOn() {
    return /(?:^|; )more_auth_bypass=1(?:;|$)/.test(document.cookie || '');
  }

  /** Compute flag on. */
  function flagOn() {
    return localStorage.getItem(BYPASS_KEY) === '1' || cookieOn();
  }

  /** Compute opted out. */
  function optedOut() {
    try { return localStorage.getItem(OPT_OUT) === '1'; } catch (_) { return false; }
  }

  /** Sign out. Updates browser storage. */
  function signOut() {
    try { localStorage.setItem(OPT_OUT, '1'); } catch (_) {}
    markOff();
    try { localStorage.removeItem(TOKEN_KEY); } catch (_) {}
  }

  /** Mark on. Updates browser storage. */
  function markOn() {
    window.__more_AUTH_DISABLED = true;
    try { localStorage.setItem(BYPASS_KEY, '1'); } catch (_) {}
    if (!localStorage.getItem(TOKEN_KEY)) {
      try { localStorage.setItem(TOKEN_KEY, PENDING); } catch (_) {}
    }
  }

  /** Mark off. Updates browser storage. */
  function markOff() {
    window.__more_AUTH_DISABLED = false;
    try { localStorage.removeItem(BYPASS_KEY); } catch (_) {}
    if (localStorage.getItem(TOKEN_KEY) === PENDING) {
      try { localStorage.removeItem(TOKEN_KEY); } catch (_) {}
    }
  }

  if (optedOut()) window.__more_AUTH_DISABLED = false;
  else if (flagOn()) markOn();
  else window.__more_AUTH_DISABLED = false;

  /** Ensure session. Returns the result of fetch.then.then.finally. Performs a network request. */
  function ensureSession() {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(/** Defer ctrl.abort until this scheduled callback. */ function () { try { if (ctrl) ctrl.abort(); } catch (_) {} }, 5000);
    return fetch(apiBase() + '/auth/config', {
      credentials: 'include',
      headers: { Accept: 'application/json' },
      signal: ctrl ? ctrl.signal : undefined,
    })
      .then(/** Decode the response JSON. */ function (r) { return r.json(); })
      .then(/** Compute then. Performs a network request and updates browser storage. */ function (cfg) {
        if (!cfg || !cfg.authDisabled) {
          try { localStorage.removeItem(OPT_OUT); } catch (_) {}
          markOff();
          return null;
        }
        // User clicked Sign out. Do not mint another Local Dev session.
        if (optedOut()) {
          markOff();
          return null;
        }
        markOn();
        var tok = localStorage.getItem(TOKEN_KEY);
        if (tok && tok !== PENDING) return { token: tok, authDisabled: true };
        return fetch(apiBase() + '/auth/dev-session', {
          method: 'POST',
          credentials: 'include',
          headers: { Accept: 'application/json' },
          signal: ctrl ? ctrl.signal : undefined,
        }).then(/** Decode the response JSON. */ function (r) { return r.json(); }).then(/** Reuse d. Updates browser storage. */ function (d) {
          if (d && d.token) {
            try { localStorage.setItem(TOKEN_KEY, d.token); } catch (_) {}
          }
          return d;
        });
      })
      .finally(/** Finish the ensure session operation. */ function () { clearTimeout(timer); });
  }

  // Kick off upgrade to a real JWT (non-blocking)
  ensureSession().catch(/** Ignore this rejected optional operation. */ function () {});

  window.moreAuthBypass = {
    active: /** Compute active. */ function () {
      if (optedOut()) return false;
      return !!window.__more_AUTH_DISABLED || flagOn();
    },
    ensure: ensureSession,
    signOut: signOut,
  };
})();
