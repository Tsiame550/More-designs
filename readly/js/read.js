(/** Initialize the read module in its private scope. */ function () {
  'use strict';
  const C = window.ReadlyCore;
  const FETCH_OPTS = { credentials: 'include' };
  /** Resolve edition. */
  function resolveEdition() {
    const pub = C.metaContent('readly-pub');
    const slug = C.metaContent('readly-edition');
    if (pub && slug) return { pub: pub, slug: slug };
    const m = location.pathname.match(/\/readly\/read\/([^/]+)\/([^/]+)/);
    if (m) return { pub: decodeURIComponent(m[1]), slug: decodeURIComponent(m[2]) };
    return null;
  }
  /** Read token. */
  function getToken() { return new URLSearchParams(location.search).get('token') || ''; }
  /** Read access code. */
  function getAccessCode() { return new URLSearchParams(location.search).get('code') || ''; }
  /** Confirm payment. Returns the result of res.json. Performs a network request and writes the HTTP response. */
  async function confirmPayment(sessionId) {
    const res = await fetch(C.apiBase() + '/editions/access/confirm', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session_id: sessionId }) });
    if (!res.ok) throw new Error('Payment confirmation failed');
    return res.json();
  }
  /** Load by token. Returns an object containing html, pub. Performs a network request. */
  async function loadByToken(token, code) {
    const url = C.apiBase() + '/shared/' + encodeURIComponent(token) + '/read' + (code ? '?code=' + encodeURIComponent(code) : '');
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
    document.getElementById('readLoading').style.display = 'none';
    document.getElementById('readAccess').style.display = 'none';
    const frame = document.getElementById('readFrame');
    frame.srcdoc = result.html;
    frame.style.display = 'block';
    document.getElementById('readBar').style.display = 'flex';
    if (edition) document.getElementById('readBack').href = C.publicationHubUrl(edition.pub);
    if (result.pub) document.title = result.pub + ' — Readly';
  }
  /** Compute boot. */
  async function boot() {
    const edition = resolveEdition();
    const token = getToken();
    const code = getAccessCode();
    const sessionId = new URLSearchParams(location.search).get('session_id');
    if (sessionId && edition) {
      try {
        const grant = await confirmPayment(sessionId);
        if (grant.grant_token) C.storeGrant(edition.pub, edition.slug, grant.grant_token);
      } catch (_) {}
    }
    if (!edition && !token) {
      document.getElementById('readLoading').style.display = 'none';
      document.getElementById('readError').style.display = 'flex';
      return;
    }
    const loadFn = edition ? /** Load edition. */ function (c) { return loadEdition(edition.pub, edition.slug, c); } : /** Load by token. */ function (c) { return loadByToken(token, c); };
    try {
      const result = await loadFn(code);
      if (result.needCode) {
        document.getElementById('readLoading').style.display = 'none';
        document.getElementById('readAccess').style.display = 'block';
        document.getElementById('accessBtn').onclick = /** Compute document.get element by id.onclick. */ async function () {
          const retry = await loadFn(document.getElementById('accessInput').value.trim());
          if (!retry.needCode) showReader(retry, edition);
        };
        return;
      }
      showReader(result, edition);
    } catch (err) {
      document.getElementById('readLoading').style.display = 'none';
      const errEl = document.getElementById('readError');
      errEl.style.display = 'flex';
      errEl.querySelector('p').textContent = err.message;
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
