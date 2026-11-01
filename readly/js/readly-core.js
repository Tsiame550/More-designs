/* readly-core.js — Readly reader network client */
(function (global) {
  'use strict';

  function metaContent(name) {
    const el = document.querySelector('meta[name="' + name + '"]');
    return el ? el.getAttribute('content') || '' : '';
  }

  function apiBase() {
    const fromMeta = metaContent('readly-api');
    if (fromMeta) return fromMeta.replace(/\/$/, '');
    if (global._READLY_API_BASE) return String(global._READLY_API_BASE).replace(/\/$/, '');
    return location.origin.replace(/\/$/, '');
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function slugToTitle(slug) {
    return String(slug || '')
      .split('-').filter(Boolean)
      .map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); })
      .join(' ');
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

  async function fetchJson(path, opts) {
    const res = await fetch(apiBase() + path, Object.assign({ credentials: 'include' }, opts || {}));
    const data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
    return data;
  }

  function publicationHubUrl(slug) {
    return '/readly/p/' + encodeURIComponent(slug);
  }

  function editionReadUrl(pub, editionSlug) {
    return '/readly/read/' + encodeURIComponent(pub) + '/' + encodeURIComponent(editionSlug);
  }

  function grantKey(pub, editionSlug) {
    return pub + '/' + editionSlug;
  }

  function getStoredGrant(pub, editionSlug) {
    const key = grantKey(pub, editionSlug);
    try { return localStorage.getItem('meg_grant_' + key) || ''; } catch (_) { return ''; }
  }

  function storeGrant(pub, editionSlug, token) {
    if (!token) return;
    try { localStorage.setItem('meg_grant_' + grantKey(pub, editionSlug), token); } catch (_) {}
  }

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
