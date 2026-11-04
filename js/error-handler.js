/**
 * js/error-handler.js — more
 *
 * Shared error-handling utilities included by every page.
 * Provides:
 *   - redirectError(code)          → navigate to error.html?code=N
 *   - handleFetchError(err, fallback) → offline→503, else fallback or 500
 *   - clearAuth()                  → wipe token + redirect to login
 *   - checkAuthOrRedirect()        → redirect to 401 if no token
 *   - apiFetch(method, path, body) → authenticated fetch with auto error routing
 *   - Global unhandledrejection / window.onerror handlers
 *   - Offline event listener
 */

(/** Initialize the error handler module in its private scope. */ function () {
  'use strict';

  // ── Helpers ────────────────────────────────────────────────────────────────

  /** Read api. Returns the value selected by the condition. */
  function getAPI() {
    const meta = document.querySelector('meta[name="more-api"]');
    if (meta) return meta.content.replace(/\/$/, '');
    return window.location.hostname.match(/^(localhost|127\.0\.0\.1)$/)
      ? 'http://localhost:3001'
      : '';
  }

  /** Read token. */
  function getToken() {
    return localStorage.getItem('more_api_token') || '';
  }

  // ── Core redirect ──────────────────────────────────────────────────────────

  window.redirectError = /** Compute window.redirect error. May navigate the current page. */ function (code) {
    // Avoid redirect loops — don't redirect from error.html itself
    if (window.location.pathname.includes('error.html')) return;
    window.location.href = 'error.html?code=' + encodeURIComponent(code);
  };

  // ── Auth helpers ───────────────────────────────────────────────────────────

  /** Compute wipe session. Updates browser storage. */
  function wipeSession() {
    if (window.AccountPages && typeof window.AccountPages.signOut === 'function') {
      window.AccountPages.signOut();
      return;
    }
    if (window.moreAuthBypass && typeof window.moreAuthBypass.signOut === 'function') {
      window.moreAuthBypass.signOut();
      return;
    }
    try { localStorage.setItem('more_auth_signed_out', '1'); } catch (_) {}
    localStorage.removeItem('more_api_token');
    localStorage.removeItem('more_auth_bypass');
  }

  // Pages define their own clearAuth (logout + redirect). Do not replace those.
  if (typeof window.clearAuth !== 'function') window.clearAuth = wipeSession;

  window.checkAuthOrRedirect = /** Compute window.check auth or redirect. May navigate the current page. */ function () {
    if (!getToken()) {
      window.location.href = 'login.html';
      return false;
    }
    return true;
  };

  // ── Fetch error categoriser ────────────────────────────────────────────────
  // Distinguishes network failures (offline/DNS/refused) from HTTP errors.

  window.handleFetchError = /** Compute window.handle fetch error. */ function (err, fallback) {
    // Network-level failure — server unreachable
    if (!navigator.onLine || err instanceof TypeError) {
      redirectError('503');
      return;
    }
    if (typeof fallback === 'function') {
      fallback(err);
    } else {
      redirectError('500');
    }
  };

  // ── Authenticated API wrapper ──────────────────────────────────────────────
  // Returns parsed JSON or throws with { status, message }.
  // Automatically routes auth errors → login/401/403.

  window.moreFetch = /** Compute window.more fetch. Returns the result of res.json.catch. Performs a network request and writes the HTTP response. */ async function (method, path, body) {
    const url = getAPI() + path;
    const opts = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(getToken() ? { Authorization: 'Bearer ' + getToken() } : {}),
      },
      credentials: 'include',
    };
    if (body !== undefined) opts.body = JSON.stringify(body);

    let res;
    try {
      res = await fetch(url, opts);
    } catch (networkErr) {
      handleFetchError(networkErr);
      throw networkErr;
    }

    if (res.ok) return res.json().catch(/** Handle a rejected error handler operation. */ () => null);

    const data = await res.json().catch(/** Handle a rejected error handler operation. */ () => ({ error: res.statusText }));
    const msg  = data?.error || res.statusText;

    switch (res.status) {
      case 401:
        clearAuth();
        redirectError('401');
        break;
      case 403:
        redirectError('403');
        break;
      case 404:
        // Let callers handle 404 — it often means "not found yet" not a hard error
        break;
      case 408:
        redirectError('408');
        break;
      case 409:
        redirectError('409');
        break;
      case 410:
        redirectError('410');
        break;
      case 429:
        redirectError('429');
        break;
      case 500:
      case 502:
        redirectError('500');
        break;
      case 503:
        redirectError('503');
        break;
      default:
        break;
    }

    const err = new Error(msg);
    err.status = res.status;
    throw err;
  };

  // ── Offline banner ─────────────────────────────────────────────────────────

  /** Show offline banner. */
  function showOfflineBanner() {
    if (document.getElementById('_more-offline-banner')) return;
    const b = document.createElement('div');
    b.id = '_more-offline-banner';
    b.setAttribute('role', 'alert');
    b.style.cssText = [
      'position:fixed', 'bottom:16px', 'left:50%', 'transform:translateX(-50%)',
      'background:#18180F', 'color:#fff', 'font-family:inherit',
      'font-size:13px', 'font-weight:500', 'padding:9px 18px',
      'border-radius:8px', 'box-shadow:0 4px 24px rgba(0,0,0,0.18)',
      'z-index:99999', 'display:flex', 'align-items:center', 'gap:8px',
      'pointer-events:none', 'opacity:0',
      'transition:opacity 200ms ease',
    ].join(';');
    b.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="1" y1="1" x2="23" y2="23"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55M5 12.55a10.94 10.94 0 0 1 5.17-2.39M10.71 5.05A16 16 0 0 1 22.56 9M1.42 9a15.91 15.91 0 0 1 4.7-2.88M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/></svg> You\'re offline — changes won\'t save';
    document.body.appendChild(b);
    requestAnimationFrame(/** Defer show offline banner work until this scheduled callback. */ () => { b.style.opacity = '1'; });
  }

  /** Hide offline banner. */
  function hideOfflineBanner() {
    const b = document.getElementById('_more-offline-banner');
    if (!b) return;
    b.style.opacity = '0';
    setTimeout(/** Defer b.remove until this scheduled callback. */ () => b.remove(), 250);
  }

  if (!navigator.onLine) showOfflineBanner();
  window.addEventListener('offline', showOfflineBanner);
  window.addEventListener('online',  hideOfflineBanner);

  // ── Global error safety net ────────────────────────────────────────────────
  // Only intercepts truly unhandled rejections — never swallows handled ones.

  window.addEventListener('unhandledrejection', /** Handle unhandledrejection for window. */ function (e) {
    const err = e.reason;
    if (!err) return;
    // Skip cancelled fetch / abort
    if (err.name === 'AbortError') return;
    // Skip errors that already navigated away
    if (err.status) return;
    console.error('[more] Unhandled rejection:', err);
  });

})();