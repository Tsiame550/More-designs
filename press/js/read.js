/* read.js — Edition reader shell (no more login) */
(/** Initialize the read module in its private scope. */ function () {
  'use strict';

  const C = window.PressCore;
  const FETCH_OPTS = { credentials: 'include' };

  /** Resolve edition. */
  function resolveEdition() {
    const pub = C.metaContent('press-pub');
    const slug = C.metaContent('press-edition');
    if (pub && slug) return { pub: pub, slug: slug };
    const m = location.pathname.match(/\/press\/read\/([^/]+)\/([^/]+)/);
    if (m) return { pub: decodeURIComponent(m[1]), slug: decodeURIComponent(m[2]) };
    return null;
  }

  /** Read token. */
  function getToken() {
    return new URLSearchParams(location.search).get('token') || '';
  }

  /** Read access code. */
  function getAccessCode() {
    return new URLSearchParams(location.search).get('code') || '';
  }

  /** Confirm payment. Returns the result of res.json. Performs a network request and writes the HTTP response. */
  async function confirmPayment(sessionId) {
    const res = await fetch(C.apiBase() + '/editions/access/confirm', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId }),
    });
    if (!res.ok) throw new Error('Payment confirmation failed');
    return res.json();
  }

  /** Load by token. Returns an object containing html, pub. Performs a network request. */
  async function loadByToken(token, code) {
    const url = C.apiBase() + '/shared/' + encodeURIComponent(token) + '/read' +
      (code ? '?code=' + encodeURIComponent(code) : '');
    const res = await fetch(url, FETCH_OPTS);
    if (res.status === 402) return { needCode: true };
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return { html: await res.text(), pub: res.headers.get('X-Studio-Publication') };
  }

  /** Load edition. Returns an object containing html, pub. Performs a network request. */
  async function loadEdition(pub, editionSlug, code) {
    let url = C.apiBase() + '/e/' + encodeURIComponent(pub) + '/' + encodeURIComponent(editionSlug) + '/read';
    const params = [];
    if (code) params.push('code=' + encodeURIComponent(code));
    const grant = C.getStoredGrant(pub, editionSlug);
    if (grant) params.push('grant=' + encodeURIComponent(grant));
    if (params.length) url += '?' + params.join('&');
    const res = await fetch(url, Object.assign({ headers: C.grantHeaders(pub, editionSlug) }, FETCH_OPTS));
    if (res.status === 402) return { needCode: true };
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return { html: await res.text(), pub: res.headers.get('X-Studio-Publication') };
  }

  /** Show reader. */
  function showReader(result, edition) {
    const frame = document.getElementById('readFrame');
    const loading = document.getElementById('readLoading');
    const access = document.getElementById('readAccess');
    const bar = document.getElementById('readBar');
    const back = document.getElementById('readBack');
    if (loading) loading.style.display = 'none';
    if (access) access.style.display = 'none';
    if (frame) {
      frame.srcdoc = result.html;
      frame.style.display = 'block';
    }
    if (bar) bar.style.display = 'flex';
    if (back && edition) back.href = C.publicationHubUrl(edition.pub);
    if (result.pub) document.title = 'More Press ' + result.pub;
  }

  /** Show access. */
  function showAccess(loadFn) {
    const loading = document.getElementById('readLoading');
    const access = document.getElementById('readAccess');
    const btn = document.getElementById('accessBtn');
    const input = document.getElementById('accessInput');
    const msg = document.getElementById('accessMsg');
    if (loading) loading.style.display = 'none';
    if (access) access.style.display = 'block';
    if (!btn) return;
    btn.onclick = /** Compute btn.onclick. */ async function () {
      const code = input && input.value.trim();
      if (!code) return;
      if (msg) msg.textContent = 'Checking access…';
      try {
        const result = await loadFn(code);
        if (result.needCode) {
          if (msg) msg.textContent = 'Invalid access code. Try again.';
          return;
        }
        showReader(result);
      } catch (err) {
        if (msg) msg.textContent = err.message || 'Access denied.';
      }
    };
  }

  /** Compute boot. */
  async function boot() {
    const edition = resolveEdition();
    const token = getToken();
    const code = getAccessCode();
    const sessionId = new URLSearchParams(location.search).get('session_id');
    const errEl = document.getElementById('readError');

    if (sessionId && edition) {
      try {
        const grant = await confirmPayment(sessionId);
        if (grant.grant_token) C.storeGrant(edition.pub, edition.slug, grant.grant_token);
      } catch (_) { /* may already have grant */ }
    }

    if (!edition && !token) {
      if (errEl) {
        errEl.style.display = 'flex';
        errEl.querySelector('p').textContent = 'No edition specified in this URL.';
      }
      document.getElementById('readLoading').style.display = 'none';
      return;
    }

    const loadFn = edition
      ? /** Load edition. */ function (c) { return loadEdition(edition.pub, edition.slug, c); }
      : /** Load by token. */ function (c) { return loadByToken(token, c); };

    try {
      const result = await loadFn(code);
      if (result.needCode) {
        showAccess(loadFn);
        return;
      }
      showReader(result, edition);
    } catch (err) {
      document.getElementById('readLoading').style.display = 'none';
      if (errEl) {
        errEl.style.display = 'flex';
        errEl.querySelector('p').textContent = err.message || 'Edition unavailable.';
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
