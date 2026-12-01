/* readly-core.js — Readly reader network client */
(/** Initialize the readly core module in its private scope. */ function (global) {
  'use strict';

  /** Compute meta content. Returns the value selected by the condition. */
  function metaContent(name) {
    const el = document.querySelector('meta[name="' + name + '"]');
    return el ? el.getAttribute('content') || '' : '';
  }

  /** Resolve the API base URL used by this module’s requests. Returns the transformed text. */
  function apiBase() {
    const fromMeta = metaContent('readly-api');
    if (fromMeta) return fromMeta.replace(/\/$/, '');
    if (global._READLY_API_BASE) return String(global._READLY_API_BASE).replace(/\/$/, '');
    return location.origin.replace(/\/$/, '');
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** Compute slug to title. Returns the result of String.split.filter.map.join. */
  function slugToTitle(slug) {
    return String(slug || '')
      .split('-').filter(Boolean)
      .map(/** Combine w.char at.to upper case and w.slice. */ function (w) { return w.charAt(0).toUpperCase() + w.slice(1); })
      .join(' ');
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

  /** Fetch json. Returns data. Performs a network request and writes the HTTP response. */
  async function fetchJson(path, opts) {
    const res = await fetch(apiBase() + path, Object.assign({ credentials: 'include' }, opts || {}));
    const data = await res.json().catch(/** Handle a rejected fetch json operation. */ function () { return {}; });
    if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
    return data;
  }

  /** Compute publication hub url. */
  function publicationHubUrl(slug) {
    return '/readly/p/' + encodeURIComponent(slug);
  }

  /** Compute edition read url. */
  function editionReadUrl(pub, editionSlug) {
    return '/readly/read/' + encodeURIComponent(pub) + '/' + encodeURIComponent(editionSlug);
  }

  /** Compute grant key. */
  function grantKey(pub, editionSlug) {
    return pub + '/' + editionSlug;
  }

  /** Read stored grant. */
  function getStoredGrant(pub, editionSlug) {
    const key = grantKey(pub, editionSlug);
    try { return localStorage.getItem('meg_grant_' + key) || ''; } catch (_) { return ''; }
  }

  /** Compute store grant. Updates browser storage. */
  function storeGrant(pub, editionSlug, token) {
    if (!token) return;
    try { localStorage.setItem('meg_grant_' + grantKey(pub, editionSlug), token); } catch (_) {}
  }

  /** Compute grant headers. Returns the value selected by the condition. */
  function grantHeaders(pub, editionSlug) {
    const g = getStoredGrant(pub, editionSlug);
    return g ? { 'X-Reader-Grant': g } : {};
  }

  global.ReadlyCore = global.PressCore = {
    apiBase: apiBase,
    esc: esc,
    slugToTitle: slugToTitle,
    formatDate: formatDate,
    fetchJson: fetchJson,
    publicationHubUrl: publicationHubUrl,
    editionReadUrl: editionReadUrl,
    getStoredGrant: getStoredGrant,
    storeGrant: storeGrant,
    grantHeaders: grantHeaders,
    metaContent: metaContent,
  };
})(typeof window !== 'undefined' ? window : globalThis);
