/* press-api.js — public API client for more Press */
(function (global) {
  'use strict';

  const FETCH_OPTS = { credentials: 'include' };

  function apiBase() {
    return (global.PressConfig && PressConfig.apiBase) || '';
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function grantStorageKey(pubSlug, editionSlug) {
    return pubSlug + '/' + editionSlug;
  }

  function getStoredGrant(pubSlug, editionSlug) {
    const key = grantStorageKey(pubSlug, editionSlug);
    try { return localStorage.getItem('press_grant_' + key) || ''; } catch (_) { return ''; }
  }

  function storeGrant(pubSlug, editionSlug, token) {
    const key = grantStorageKey(pubSlug, editionSlug);
    if (!token) return;
    try { localStorage.setItem('press_grant_' + key, token); } catch (_) {}
  }

  async function listPublications() {
    const res = await fetch(apiBase() + '/editions', FETCH_OPTS);
    if (!res.ok) throw new Error('Could not load publications');
    return res.json();
  }

  async function fetchPublication(pubSlug) {
    const res = await fetch(apiBase() + '/editions/' + encodeURIComponent(pubSlug), FETCH_OPTS);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('Could not load publication');
    return res.json();
  }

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
      publication: res.headers.get('X-Megstudio-Publication'),
      editionId: res.headers.get('X-Megstudio-Edition'),
    };
  }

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
