/**
 * writer/publish.js — Live URL record + preflight for Writer / Forms publish.
 */
const WriterPublish = (/** Initialize the publish module in its private scope. */ () => {
  'use strict';

  /** Ensure doc. Returns publish from doc. */
  function ensure(doc) {
    if (!doc || typeof doc !== 'object') return null;
    if (!doc.publish || typeof doc.publish !== 'object') {
      doc.publish = { url: '', publishedAt: '', provider: '', count: 0 };
    }
    if (doc.publish.url == null) doc.publish.url = '';
    if (doc.publish.publishedAt == null) doc.publish.publishedAt = '';
    if (doc.publish.provider == null) doc.publish.provider = '';
    if (doc.publish.count == null) doc.publish.count = 0;
    return doc.publish;
  }

  /** Compute last url. Returns the value selected by the condition. */
  function lastUrl(doc) {
    const p = ensure(doc);
    return (p && p.url) ? String(p.url) : '';
  }

  /** Compute checklist. Returns issues. */
  function checklist(doc) {
    const issues = [];
    if (!doc || doc.product !== 'writer' && doc.product !== 'formbuilder') {
      // allow either envelope
    }
    const content = (doc && doc.content) || [];
    const fields = (doc && doc.fields) || [];
    const hasText = content.some(/** Reuse b and select b.text and trim the supplied value or check b.type against figure or check b.type against table or check b.type against field or check b.type against chart. */ function (b) {
      return b && ((b.text && String(b.text).trim()) || b.type === 'figure' || b.type === 'table' || b.type === 'field' || b.type === 'chart');
    });
    const hasFields = fields.length > 0 || content.some(/** Reuse b and check b.type against field. */ function (b) { return b && b.type === 'field'; });
    if (doc && doc.product === 'formbuilder') {
      if (!hasFields) issues.push({ id: 'fields', message: 'Add at least one field before publishing' });
    } else if (!hasText && !hasFields) {
      issues.push({ id: 'empty', message: 'Add content before publishing' });
    }
    return issues;
  }

  /** Check whether publish. */
  function canPublish(doc) {
    return checklist(doc).length === 0;
  }

  /** Record doc and data and opts. Returns p. */
  function record(doc, data, opts) {
    opts = opts || {};
    const p = ensure(doc);
    if (!p) return null;
    if (data && data.url) p.url = String(data.url);
    p.publishedAt = opts.publishedAt || new Date().toISOString();
    p.provider = opts.provider || 'more';
    p.count = (Number(p.count) || 0) + 1;
    if (data && data.deploymentId) p.deploymentId = data.deploymentId;
    if (data && data.slug) p.slug = data.slug;
    markExport(doc, 'live', { at: p.publishedAt });
    return p;
  }

  /** Compute status line. Returns the value selected by the condition. */
  function statusLine(doc) {
    const url = lastUrl(doc);
    if (!url) return 'Not published yet';
    const p = ensure(doc);
    const when = p.publishedAt ? formatWhen(p.publishedAt) : '';
    return when ? ('Live · ' + when) : 'Live';
  }

  // ── Content signature + output freshness ──────────────────────────────────

  const OUTPUTS = ['pdf', 'html', 'markdown', 'live'];
  const OUTPUT_LABELS = { pdf: 'PDF', html: 'HTML', markdown: 'MD', live: 'Live' };

  /** Compute fnv. Returns the result of slice. */
  function fnv(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ('0000000' + h.toString(16)).slice(-8);
  }

  /**
   * Stable hash of everything that changes what readers see: content, styles,
   * page setup, sections, fields, citations, brand palette and the title.
   * Publishing metadata, comments, and track-changes bookkeeping are excluded.
   */
  function signature(doc) {
    if (!doc) return '';
    const meta = doc.meta || {};
    const payload = JSON.stringify([
      doc.content || [],
      doc.styles || [],
      doc.pageSetup || {},
      doc.sections || [],
      doc.fields || [],
      doc.citations || {},
      doc.footnotes || [],
      doc.objects || [],
      doc.brandKitId || '',
      doc.brandPalette || null,
      meta.title || '',
      meta.locale || '',
    ]);
    return fnv(payload) + fnv(payload.length + ':' + payload.slice(-512));
  }

  /** Record that an output was produced from the current content. */
  function markExport(doc, kind, opts) {
    opts = opts || {};
    const p = ensure(doc);
    if (!p) return null;
    if (!p.outputs || typeof p.outputs !== 'object') p.outputs = {};
    const entry = { at: opts.at || new Date().toISOString(), signature: opts.signature || signature(doc) };
    p.outputs[kind] = entry;
    return entry;
  }

  /** Freshness of each of the three outputs against the live content. */
  function outputStatus(doc) {
    const p = ensure(doc) || {};
    const outputs = p.outputs || {};
    const sig = signature(doc);
    const out = {};
    OUTPUTS.forEach(/** Update out.k from OUTPUTS. */ function (k) {
      const e = outputs[k];
      if (k === 'live' && !p.url) { out[k] = { state: 'never', at: '', label: OUTPUT_LABELS[k] }; return; }
      if (!e) { out[k] = { state: 'never', at: '', label: OUTPUT_LABELS[k] }; return; }
      out[k] = { state: e.signature === sig ? 'current' : 'stale', at: e.at || '', label: OUTPUT_LABELS[k] };
    });
    out.signature = sig;
    return out;
  }

  /** Compact status-bar text: "PDF ✓ · HTML · Live ↻". */
  function statusText(doc) {
    const s = outputStatus(doc);
    return OUTPUTS.map(/** Combine e.label and glyph. */ function (k) {
      const e = s[k];
      const glyph = e.state === 'current' ? ' ✓' : (e.state === 'stale' ? ' ↻' : '');
      return e.label + glyph;
    }).join(' · ');
  }

  // ── Publish ───────────────────────────────────────────────────────────────

  /** Resolve the API base URL used by this module’s requests. */
  function apiBase(explicit) {
    if (explicit) return String(explicit).replace(/\/$/, '');
    if (typeof window !== 'undefined' && window._more_API_BASE) return String(window._more_API_BASE).replace(/\/$/, '');
    return 'http://localhost:3001';
  }

  /** Read token. */
  function readToken(explicit) {
    if (explicit) return explicit;
    try { return localStorage.getItem('more_api_token') || ''; } catch (_) { return ''; }
  }

  /** Compute wait job. Returns a merged object. Performs a network request and writes the HTTP response. */
  async function waitJob(api, token, jobId) {
    for (let i = 0; i < 90; i++) {
      await new Promise(/** Connect completion and rejection for the wait job promise. */ function (r) { setTimeout(r, 1000); });
      const res = await fetch(api + '/deploy/jobs/' + encodeURIComponent(jobId), {
        headers: { Authorization: 'Bearer ' + token },
      });
      const data = await res.json().catch(/** Handle a rejected wait job operation. */ function () { return {}; });
      const job = data.job || data;
      if (job.status === 'done' || job.url) return Object.assign({}, data, job.result || {}, job.url ? { url: job.url } : {});
      if (job.status === 'failed' || job.status === 'error') throw new Error(job.error || 'Deploy failed');
    }
    throw new Error('Deploy timed out');
  }

  /**
   * Build the owned HTML bundle and push it to more hosting.
   * The live page is byte-identical to the HTML export (`WriterExport.toSiteZip`).
   * Republishing the same file updates the same URL in place (server keys the
   * slug on file_id).
   *
   * @param {{api?:string, token?:string, fileId:string, doc:object, fileName?:string, gate?:function}} opts
   * @returns {Promise<{url:string, deploymentId?:string, slug?:string}|null>}
   */
  async function publish(opts) {
    opts = opts || {};
    const doc = opts.doc;
    if (!doc) throw new Error('Nothing to publish');
    if (!opts.fileId) throw new Error('Save the document before publishing');
    const pre = checklist(doc);
    if (pre.length) throw Object.assign(new Error(pre[0].message), { issues: pre });
    if (typeof opts.gate === 'function') {
      const verdict = opts.gate(doc);
      if (verdict && verdict.ok === false) {
        throw Object.assign(new Error(verdict.message || 'Ship gate blocked publish'), { gate: verdict });
      }
    }
    if (typeof WriterExport === 'undefined' || !WriterExport.toSiteZip) throw new Error('Export engine not loaded');
    const zip = await WriterExport.toSiteZip(doc, {
      fileId: opts.fileId,
      apiBase: apiBase(opts.api),
      title: opts.fileName,
      comments: opts.comments,
    });
    const sig = signature(doc);
    let data = null;
    if (typeof Deploy !== 'undefined' && Deploy.deployZipBlob) {
      data = await Deploy.deployZipBlob('more', zip, { format: 'html', scope: 'full', fileId: opts.fileId });
    } else {
      const api = apiBase(opts.api);
      const token = readToken(opts.token);
      const fd = new FormData();
      fd.append('zip', zip, 'site.zip');
      fd.append('format', 'html');
      fd.append('scope', 'full');
      fd.append('file_id', opts.fileId);
      if (opts.fileName) fd.append('title', opts.fileName);
      const res = await fetch(api + '/deploy/more', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd });
      data = await res.json().catch(/** Handle a rejected publish operation. */ function () { return {}; });
      if (!res.ok) throw new Error(data.error || res.statusText || 'Publish failed');
      if (data.job_id && !data.url) data = await waitJob(api, token, data.job_id);
    }
    if (!data) return null;
    record(doc, data, { provider: 'more' });
    markExport(doc, 'live', { signature: sig });
    markExport(doc, 'html', { signature: sig });
    return data;
  }

  /** Format when. */
  function formatWhen(iso) {
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleString();
    } catch (_) {
      return '';
    }
  }

  /** Compute short url. Returns the result of String.slice. */
  function shortUrl(url) {
    try {
      const u = new URL(url);
      return u.host + (u.pathname === '/' ? '' : u.pathname);
    } catch (_) {
      return String(url || '').slice(0, 48);
    }
  }

  /** Copy url. */
  async function copyUrl(url) {
    const text = String(url || '');
    if (!text) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  return {
    ensure, lastUrl, checklist, canPublish, record, statusLine, formatWhen, shortUrl, copyUrl,
    OUTPUTS, OUTPUT_LABELS, signature, markExport, outputStatus, statusText, publish,
  };
})();

if (typeof globalThis !== 'undefined') globalThis.WriterPublish = WriterPublish;
if (typeof module !== 'undefined' && module.exports) module.exports = WriterPublish;
