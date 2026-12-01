/* press-api.js — public API client for more Press */
(/** Initialize the readly api module in its private scope. */ function (global) {
  'use strict';

  const FETCH_OPTS = { credentials: 'include' };

  /** Resolve the API base URL used by this module’s requests. */
  function apiBase() {
    return (global.PressConfig && PressConfig.apiBase) || '';
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** Compute grant storage key. */
  function grantStorageKey(pubSlug, editionSlug) {
    return pubSlug + '/' + editionSlug;
  }

  /** Read stored grant. */
  function getStoredGrant(pubSlug, editionSlug) {
    const key = grantStorageKey(pubSlug, editionSlug);
    try { return localStorage.getItem('press_grant_' + key) || ''; } catch (_) { return ''; }
  }

  /** Compute store grant. Updates browser storage. */
  function storeGrant(pubSlug, editionSlug, token) {
    const key = grantStorageKey(pubSlug, editionSlug);
    if (!token) return;
    try { localStorage.setItem('press_grant_' + key, token); } catch (_) {}
  }

  /** Compute list publications. Returns the result of res.json. Performs a network request and writes the HTTP response. */
  async function listPublications() {
    const res = await fetch(apiBase() + '/editions', FETCH_OPTS);
    if (!res.ok) throw new Error('Could not load publications');
    return res.json();
  }

  /** Fetch publication. Returns the result of res.json. Performs a network request and writes the HTTP response. */
  async function fetchPublication(pubSlug) {
    const res = await fetch(apiBase() + '/editions/' + encodeURIComponent(pubSlug), FETCH_OPTS);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('Could not load publication');
    return res.json();
  }

  /** Confirm payment session. Returns the result of res.json. Performs a network request and writes the HTTP response. */
  async function confirmPaymentSession(sessionId) {
    const res = await fetch(apiBase() + '/editions/access/confirm', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId }),
    });
    if (!res.ok) throw new Error('Payment confirmation failed');
    return res.json();
  }

  /** Load edition html. Returns an object containing html, publication, editionId. Performs a network request. */
  async function loadEditionHtml(pubSlug, editionSlug, opts) {
    opts = opts || {};
    let url = apiBase() + '/e/' + encodeURIComponent(pubSlug) + '/' + encodeURIComponent(editionSlug) + '/read';
    const params = [];
    if (opts.code) params.push('code=' + encodeURIComponent(opts.code));
    const grant = opts.grant || getStoredGrant(pubSlug, editionSlug);
    if (grant) params.push('grant=' + encodeURIComponent(grant));
    if (params.length) url += '?' + params.join('&');
    const headers = grant ? { 'X-Reader-Grant': grant } : {};
    const res = await fetch(url, Object.assign({ headers: headers }, FETCH_OPTS));
    if (res.status === 402) return { needAccess: true };
    if (!res.ok) throw new Error('Edition unavailable (HTTP ' + res.status + ')');
    const html = await res.text();
    return {
      html: html,
      publication: res.headers.get('X-Studio-Publication'),
      editionId: res.headers.get('X-Studio-Edition'),
    };
  }

  /** Format date. Returns the result of String.slice. */
  function formatDate(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso.replace(' ', 'T') + (iso.includes('Z') ? '' : 'Z'));
      return d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
    } catch (_) {
      return String(iso).slice(0, 10);
    }
  }

  global.PressApi = {
    esc: esc,
    listPublications: listPublications,
    fetchPublication: fetchPublication,
    loadEditionHtml: loadEditionHtml,
    confirmPaymentSession: confirmPaymentSession,
    getStoredGrant: getStoredGrant,
    storeGrant: storeGrant,
    formatDate: formatDate,
  };
})(typeof window !== 'undefined' ? window : globalThis);
