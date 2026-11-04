/**
 * writer/versions.js — Cloud version history helpers for Writer envelopes.
 */
const WriterVersions = (/** Initialize the versions module in its private scope. */ () => {
  'use strict';

  /** Resolve the API base URL used by this module’s requests. */
  function apiBase() {
    if (typeof location !== 'undefined' && (location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      return location.origin;
    }
    return (typeof location !== 'undefined' ? location.origin : '') || '';
  }

  /** Compute token. */
  function token() {
    try { return localStorage.getItem('more_api_token') || ''; } catch (_) { return ''; }
  }

  /** Compute req. Returns data. Performs a network request. */
  async function req(method, path, body) {
    const headers = { Authorization: 'Bearer ' + token() };
    const opts = { method: method, headers: headers };
    if (body != null) {
      headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    const r = await fetch(apiBase() + path, opts);
    const data = await r.json().catch(/** Handle a rejected req operation. */ function () { return {}; });
    if (!r.ok) {
      const err = new Error(data.error || data.message || ('HTTP ' + r.status));
      err.status = r.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  /** Compute list. Returns the result of req.then. */
  function list(fileId) {
    return req('GET', '/files/' + encodeURIComponent(fileId) + '/versions').then(/** Select d.versions or reuse d or build a result tuple. */ function (d) {
      return d.versions || d || [];
    });
  }

  /** Save file id and label. Returns the result of req. */
  function save(fileId, label) {
    return req('POST', '/files/' + encodeURIComponent(fileId) + '/versions', { label: label || 'Named version' });
  }

  /** Read file id and version id. Returns the result of req. */
  function get(fileId, versionId) {
    return req('GET', '/files/' + encodeURIComponent(fileId) + '/versions/' + encodeURIComponent(versionId));
  }

  /** Restore file id and version id. Returns the result of req. */
  function restore(fileId, versionId) {
    return req('POST', '/files/' + encodeURIComponent(fileId) + '/versions/' + encodeURIComponent(versionId) + '/restore');
  }

  /** Remove file id and version id. Returns the result of req. */
  function remove(fileId, versionId) {
    return req('DELETE', '/files/' + encodeURIComponent(fileId) + '/versions/' + encodeURIComponent(versionId));
  }

  /** Format when. Returns the result of String. */
  function formatWhen(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso);
      return d.toLocaleString();
    } catch (_) {
      return String(iso);
    }
  }

  /** Compute plain lines. Returns lines. */
  function plainLines(doc) {
    if (typeof WriterIntel !== 'undefined' && WriterIntel.plainText) {
      return String(WriterIntel.plainText(doc) || '').split(/\r?\n/);
    }
    const lines = [];
    ((doc && doc.content) || []).forEach(/** Apply String to this entry. */ function (b) {
      if (!b) return;
      if (b.type === 'paragraph' || b.type === 'heading' || b.type === 'listItem') {
        lines.push(String(b.text || ''));
      }
    });
    return lines;
  }

  /** Line-level LCS diff between two Writer envelopes / docs. */
  function diffDocs(a, b) {
    const A = plainLines(a);
    const B = plainLines(b);
    const n = A.length;
    const m = B.length;
    const dp = [];
    for (let i = 0; i <= n; i++) {
      dp[i] = new Array(m + 1);
      dp[i][0] = 0;
    }
    for (let j = 0; j <= m; j++) dp[0][j] = 0;
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        if (A[i - 1] === B[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
        else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
    const out = [];
    let i = n;
    let j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && A[i - 1] === B[j - 1]) {
        out.push({ op: 'same', text: A[i - 1] });
        i -= 1; j -= 1;
      } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
        out.push({ op: 'add', text: B[j - 1] });
        j -= 1;
      } else {
        out.push({ op: 'del', text: A[i - 1] });
        i -= 1;
      }
    }
    out.reverse();
    return out;
  }

  /** Compute diff html. Returns the result of map.join. */
  function diffHtml(rows) {
    return (rows || []).map(/** Complete map; run String. */ function (r) {
      const t = String(r.text || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      if (r.op === 'add') return '<div class="ver-diff-add">+ ' + t + '</div>';
      if (r.op === 'del') return '<div class="ver-diff-del">− ' + t + '</div>';
      return '<div class="ver-diff-same">  ' + t + '</div>';
    }).join('');
  }

  /**
   * Restore a named version onto the live envelope without dropping page
   * setup. Content, styles, sections, and citations come from the version;
   * `pageSetup` is taken from the version when present, otherwise kept live.
   */
  function versionBody(named) {
    if (!named || typeof named !== 'object') return null;
    if (named.version && named.version.data && typeof named.version.data === 'object') return named.version.data;
    if (named.data && typeof named.data === 'object' && (named.data.product || named.data.content)) return named.data;
    return named;
  }

  /** Restore onto. Returns next. */
  function restoreOnto(live, named) {
    if (!live || !named) return live;
    const keepSetup = live.pageSetup ? JSON.parse(JSON.stringify(live.pageSetup)) : null;
    const src = versionBody(named);
    const next = JSON.parse(JSON.stringify(src));
    if (typeof WriterModel !== 'undefined' && WriterModel.ensureDoc) WriterModel.ensureDoc(next);
    if (!next.pageSetup && keepSetup) next.pageSetup = keepSetup;
    if (keepSetup && next.pageSetup) {
      next.pageSetup = Object.assign({}, keepSetup, next.pageSetup);
    }
    if (live.publish) next.publish = live.publish;
    if (live.brandKitId && !next.brandKitId) next.brandKitId = live.brandKitId;
    return next;
  }

  return { list, save, get, restore, remove, formatWhen, plainLines, diffDocs, diffHtml, restoreOnto };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterVersions = WriterVersions;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterVersions;
