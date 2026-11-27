/**
 * deploy.js — Wire settings deploy UI to backend-mediated providers.
 * Global: Deploy.init()
 */
const Deploy = (/** Initialize the deploy module in its private scope. */ () => {
  'use strict';

  const TOKEN_KEY = 'more_api_token';

  /** Resolve the API base URL used by this module’s requests. */
  function apiBase() {
    if (window._more_API_BASE) return window._more_API_BASE.replace(/\/$/, '');
    if (typeof API !== 'undefined' && API.init) {
      const h = window.location.hostname;
      return (h === 'localhost' || h === '127.0.0.1')
        ? 'http://localhost:3001'
        : (document.querySelector('meta[name="more-api"]')?.content || 'http://localhost:3001');
    }
    return 'http://localhost:3001';
  }

  /** Compute token. */
  function token() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  /** Compute api json. Returns data. Performs a network request and writes the HTTP response. */
  async function apiJson(method, path, body, options={}) {
    const res = await fetch(apiBase() + path, {
      method,
      signal:options.signal?AbortSignal.any([options.signal,AbortSignal.timeout(20000)]):AbortSignal.timeout(20000),
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + token(),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(/** Handle a rejected api json operation. */ () => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || res.statusText), { status: res.status, data });
    return data;
  }

  /** Compute api multipart. Returns data. Performs a network request and writes the HTTP response. */
  async function apiMultipart(path, formData, options={}) {
    options.onProgress?.('Uploading website…');
    const res = await fetch(apiBase() + path, {
      signal:options.signal?AbortSignal.any([options.signal,AbortSignal.timeout(90000)]):AbortSignal.timeout(90000),
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token() },
      body: formData,
    });
    const data = await res.json().catch(/** Handle a rejected api multipart operation. */ () => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || res.statusText), { status: res.status, data });
    if (data.job_id && !data.url) {
      return waitForDeployJob(data.job_id, data, options);
    }
    return data;
  }

  /** Compute wait for deploy job. Returns a merged object. */
  async function waitForDeployJob(jobId, seed, options={}) {
    const started=Date.now();
    const maxAttempts = 180;
    for (let i = 0; i < maxAttempts; i++) {
      options.signal?.throwIfAborted();
      const { job } = await apiJson('GET', '/jobs/' + jobId,undefined,options);
      options.onProgress?.(job.status==='queued'?'Publish queued — waiting for a worker ('+Math.round((Date.now()-started)/1000)+'s).':'Publishing release ('+Math.round((Date.now()-started)/1000)+'s)…');
      if(job.status==='queued'&&Date.now()-started>20000)throw Error('The publish is queued but no worker has picked it up. For local development, start npm run worker or set JOBS_INLINE=1 and restart the server. This job may still finish; refresh releases before publishing again.');
      if (job.status === 'succeeded') {
        return Object.assign({}, seed || {}, {
          ok: true,
          job_id: job.id,
          url: job.result && job.result.url,
          deploy_id: job.result && job.result.deploy_id,
          message: job.result && job.result.message,
          slug: job.result && job.result.slug,
          provider: job.result && job.result.provider,
        });
      }
      if (job.status === 'failed' || job.status === 'cancelled') {
        throw Object.assign(new Error(job.error || 'Deploy failed'), { status: 500, data: job });
      }
      await new Promise(/** Connect completion and rejection for the wait for deploy job promise. */ (r) => setTimeout(r, 1500));
    }
    throw new Error('Deploy job timed out');
  }

  /** Compute toast. */
  function toast(msg, isError) {
    if (typeof UI !== 'undefined' && UI.showToast) UI.showToast(msg, isError);
    else console[isError ? 'error' : 'info']('[Deploy]', msg);
  }

  /** Compute switch panel. */
  function switchPanel(id) {
    const nav = document.getElementById('settings-nav');
    const content = document.getElementById('settings-content');
    if (!nav || !content) return;
    nav.querySelectorAll('.settings-nav-item').forEach(/** Apply b.classList.remove to this entry. */ b => b.classList.remove('active'));
    content.querySelectorAll('.settings-panel').forEach(/** Apply p.classList.remove to this entry. */ p => p.classList.remove('active'));
    const navBtn = nav.querySelector(`[data-panel="${id}"]`);
    const panel  = document.getElementById(`panel-${id}`);
    if (navBtn) navBtn.classList.add('active');
    if (panel)  panel.classList.add('active');
  }

  /** Show log. */
  function showLog(id, lines, isError) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    el.style.color = isError ? 'var(--danger, #dc2626)' : 'var(--text-secondary, #666)';
    el.textContent = Array.isArray(lines) ? lines.join('\n') : String(lines);
  }

  /** Set pill. */
  function setPill(id, connected) {
    const pill = document.getElementById(id);
    if (!pill) return;
    pill.textContent = connected ? 'Connected' : 'Not connected';
    pill.classList.toggle('deploy-status-pill--ok', connected);
  }

  let _zipInput = null;

  /** Compute pick zip file. Returns a new Promise value. */
  function pickZipFile() {
    return new Promise(/** Connect completion and rejection for the pick zip file promise. */ resolve => {
      if (!_zipInput) {
        _zipInput = document.createElement('input');
        _zipInput.type = 'file';
        _zipInput.accept = '.zip,application/zip';
        _zipInput.hidden = true;
        document.body.appendChild(_zipInput);
      }
      _zipInput.value = '';
      _zipInput.onchange = /** Compute zip input.onchange. Returns the result of resolve. */ () => resolve(_zipInput.files[0] || null);
      _zipInput.click();
    });
  }

  /**
   * Build a deployable ZIP.
   * Defaults to full-site HTML (all pages) so multi-page templates ship intact.
   * Falls back to picking a ZIP file when ExportZip/State are unavailable (settings page).
   *
   * @param {string} format 'html' | 'react' | …
   * @param {{ scope?: 'current'|'full' }} [options]
   */
  async function getZipBlob(format, options) {
    const target = format === 'react' ? 'react' : 'html';
    // flatRoot: hosting (/h/:slug) and Netlify expect index.html at zip root
    const opts = Object.assign({ scope: 'full', includeJS: false, flatRoot: true }, options || {});

    if (typeof ExportZip !== 'undefined' && ExportZip.buildZipBlob) {
      const live = (typeof ExportZip.collectLiveHtmlPages === 'function')
        ? ExportZip.collectLiveHtmlPages(opts.scope)
        : [];
      const elements = (typeof State !== 'undefined' && State.getAllElements)
        ? (State.getAllElements() || {})
        : {};
      const hasLive = live && live.length > 0;
      const hasLayers = Object.keys(elements).length > 0;

      if (hasLive || hasLayers) {
        const blob = await ExportZip.buildZipBlob(target, opts);
        if (blob) return blob;
      }
    }

    const file = await pickZipFile();
    if (!file) return null;
    return file;
  }

  /** Resolve deploy scope. */
  function _resolveDeployScope() {
    const el = document.querySelector('input[name="deploy-scope"]:checked')
      || document.querySelector('input[name="export-scope"]:checked');
    if (el && el.value === 'current') return 'current';
    return 'full';
  }

  /** Save credentials. */
  async function saveCredentials(provider, tokenVal, meta) {
    await apiJson('POST', '/deploy/credentials', { provider, token: tokenVal, meta });
    await refreshCredentials();
  }

  /** Refresh credentials. */
  async function refreshCredentials() {
    try {
      const { credentials } = await apiJson('GET', '/deploy/credentials');
      const connected = new Set((credentials || []).map(/** Select c.provider. */ c => c.provider));
      setPill('vercel-status-pill', connected.has('vercel'));
      setPill('netlify-status-pill', connected.has('netlify'));
      setPill('github-status-pill', connected.has('github'));
      setPill('cloudflare-status-pill', connected.has('cloudflare'));
      const ftpPill = document.getElementById('ftp-status-pill');
      if (ftpPill && connected.has('ftp')) {
        ftpPill.style.display = '';
        ftpPill.textContent = 'Connected';
      }
    } catch (_) {}
  }

  /** Refresh history. */
  async function refreshHistory() {
    const list = document.getElementById('deploy-history-list');
    const summary = document.getElementById('deploy-last-summary');
    if (!list) return;
    try {
      const { history } = await apiJson('GET', '/deploy/history');
      const rows = history || [];
      if (!rows.length) {
        list.innerHTML = '<p style="color:var(--text-tertiary);font-size:13px;padding:20px 0;text-align:center;">No deployments yet.</p>';
        if (summary) summary.innerHTML = '<span style="color:var(--text-tertiary);font-size:13px;">No deployments yet</span>';
        return;
      }
      const last = rows[0];
      if (summary) {
        summary.innerHTML = `<div style="font-size:13px;"><strong>${last.provider}</strong> · ${last.status} · ${last.created_at}${last.url ? ` · <a href="${last.url}" target="_blank" rel="noopener">Open</a>` : ''}</div>`;
      }
      list.innerHTML = rows.map(/** Build the formatted text. */ r => `
        <div class="deploy-history-row" data-id="${r.id}" style="padding:10px 0;border-bottom:1px solid var(--border-subtle,#eee);font-size:13px;">
          <div style="display:flex;justify-content:space-between;gap:8px;">
            <span><strong>${r.provider}</strong> · ${r.status}</span>
            <span style="color:var(--text-tertiary)">${r.created_at}</span>
          </div>
          <div style="color:var(--text-secondary);margin-top:4px;">${r.message || ''}${r.url ? ` · <a href="${r.url}" target="_blank" rel="noopener">Live</a>` : ''}</div>
        </div>`).join('');
    } catch (_) {
      list.innerHTML = '<p style="color:var(--text-tertiary);font-size:13px;">Could not load history</p>';
    }
  }

  /** Compute run deploy. */
  async function runDeploy(provider, logId, format) {
    if (provider !== 'more' && typeof PlanGate !== 'undefined') {
      const ok = await PlanGate.require('external_deploy');
      if (!ok) return;
    }
    showLog(logId, 'Preparing full site…');
    try {
      const scope = _resolveDeployScope();
      const zip = await getZipBlob(format, { scope });
      if (!zip) {
        showLog(logId, 'Cancelled — open a template in the editor, or select a ZIP.', true);
        return;
      }
      const fd = new FormData();
      fd.append('zip', zip, 'site.zip');
      fd.append('format', format || 'html');
      fd.append('scope', scope);
      showLog(logId, scope === 'full' ? 'Uploading full site…' : 'Uploading current page…');
      const data = await apiMultipart(`/deploy/${provider}`, fd);
      showLog(logId, data.url ? `Success: ${data.url}` : 'Deploy accepted.');
      if (data.url) {
        const openBtn = document.getElementById(`btn-${provider}-open`);
        if (openBtn) {
          openBtn.style.display = '';
          openBtn.onclick = /** Open btn.onclick. Returns the result of window.open. */ () => window.open(data.url, '_blank');
        }
        // Mirror live URL into editor preview chrome when present
        if (typeof CanvasPreview !== 'undefined' && CanvasPreview.setLiveUrl) {
          CanvasPreview.setLiveUrl(data.url);
        }
      }
      toast(scope === 'full' ? 'Full site deployed' : 'Page deployed');
      refreshHistory();
      return data;
    } catch (err) {
      showLog(logId, err.message || 'Deploy failed', true);
      if (err.data?.code === 'PLAN_REQUIRED') {
        toast(err.message + ' — upgrade at /billing.html', true);
      } else if (err.status !== 501) toast(err.message || 'Deploy failed', true);
      else toast(err.data?.hint || err.message);
      refreshHistory();
      return null;
    }
  }

  /**
   * Deploy a prebuilt ZIP blob to a provider (Studio editions, settings upload, etc.).
   * @param {string} provider netlify|vercel|ftp|github|cloudflare|more
   * @param {Blob|File} zipBlob
   * @param {{ format?: string, scope?: string, fileId?: string, logId?: string }} [options]
   */
  async function deployZipBlob(provider, zipBlob, options) {
    const opts = options || {};
    if (!zipBlob) throw new Error('Nothing to deploy');
    if (provider !== 'more' && typeof PlanGate !== 'undefined') {
      const ok = await PlanGate.require('external_deploy');
      if (!ok) return null;
    }
    if (opts.logId) showLog(opts.logId, 'Uploading…');
    const fd = new FormData();
    fd.append('zip', zipBlob, 'site.zip');
    fd.append('format', opts.format || 'html');
    fd.append('scope', opts.scope || 'full');
    if (opts.fileId) fd.append('file_id', opts.fileId);
    for (const [key,value] of [['base_release_id',opts.baseReleaseId],['source_revision',opts.sourceRevision],['release_label',opts.label]]) if(value!==undefined&&value!==null) fd.append(key,String(value));
    const data = await apiMultipart(`/deploy/${provider}`, fd, opts);
    if (opts.logId) showLog(opts.logId, data.url ? `Success: ${data.url}` : 'Deploy accepted.');
    if (data.url && typeof CanvasPreview !== 'undefined' && CanvasPreview.setLiveUrl) {
      CanvasPreview.setLiveUrl(data.url);
    }
    toast(data.url ? ('Live: ' + data.url) : 'Deploy accepted');
    refreshHistory();
    return data;
  }

  /** Compute list credentials. */
  async function listCredentials() {
    const { credentials } = await apiJson('GET', '/deploy/credentials');
    return credentials || [];
  }

  /**
   * One-click deploy of the full multi-page site to more hosting.
   * Used by the Export modal.
   */
  async function quickmore(fileId, options) {
    const opts = Object.assign({ scope: 'full' }, options || {});
    const zip = opts.zipBlob || await getZipBlob('html', opts);
    if (!zip) throw new Error('Open a template or design first — nothing to deploy');
    return deployZipBlob('more', zip, {
      format: 'html',
      scope: opts.scope || 'full',
      fileId: fileId, baseReleaseId:opts.baseReleaseId, sourceRevision:opts.sourceRevision, label:opts.label,signal:opts.signal,onProgress:opts.onProgress,
    });
  }

  /** Deploy full site from the editor and open the live URL. */
  async function deployFullSite(options) {
    if(window.SitePublishing)return window.SitePublishing.open();
    const opts = Object.assign({ scope: 'full' }, options || {});
    if (!token()) {
      toast('Sign in to deploy', true);
      return null;
    }
    toast('Deploying full site…');
    try {
      const fileId = window.ApiBridge?.fileId || (typeof State !== 'undefined' && State.get && State.get('cloudFileId')) || null;
      const data = await quickmore(fileId, opts);
      if (data && data.url) {
        toast('Live: ' + data.url, 5000);
        if (typeof CanvasPreview !== 'undefined' && CanvasPreview.setLiveUrl) {
          CanvasPreview.setLiveUrl(data.url);
        }
        window.open(data.url, '_blank', 'noopener');
      } else {
        toast('Deploy accepted');
      }
      return data;
    } catch (err) {
      toast(err.message || 'Deploy failed', true);
      throw err;
    }
  }

  /** Save provider and deploy. */
  async function saveProviderAndDeploy(provider, logId, tokenId, metaFn, formatId) {
    if (typeof PlanGate !== 'undefined') {
      const ok = await PlanGate.require('external_deploy');
      if (!ok) return;
    }
    const tokenVal = document.getElementById(tokenId)?.value?.trim();
    if (!tokenVal) {
      toast('Enter an access token first', true);
      return;
    }
    try {
      await saveCredentials(provider, tokenVal, metaFn());
      toast(`${provider} credentials saved`);
      const format = document.getElementById(formatId)?.value || 'html';
      await runDeploy(provider, logId, format);
    } catch (err) {
      showLog(logId, err.message, true);
      toast(err.message, true);
    }
  }

  /** Compute getmore url. */
  async function getmoreUrl(fileId) {
    if (!fileId) return null;
    const data = await apiJson('GET', '/deploy/more/url?file_id=' + encodeURIComponent(fileId));
    return data.url || null;
  }

  /** Bind deploy buttons. */
  function bindDeployButtons() {
    document.getElementById('btn-deploy-netlify')?.addEventListener('click', /** Handle click for document.getElementById; run saveProviderAndDeploy. */ () => {
      saveProviderAndDeploy('netlify', 'netlify-log', 'netlify-token', /** Complete saveProviderAndDeploy; build a result with site. */ () => ({
        site: document.getElementById('netlify-site')?.value?.trim(),
      }), 'netlify-format');
    });

    document.getElementById('btn-deploy-vercel')?.addEventListener('click', /** Handle click for document.getElementById; run saveProviderAndDeploy. */ () => {
      saveProviderAndDeploy('vercel', 'vercel-log', 'vercel-token', /** Complete saveProviderAndDeploy; build a result with project. */ () => ({
        project: document.getElementById('vercel-project')?.value?.trim(),
      }), 'vercel-format');
    });

    document.getElementById('btn-deploy-github')?.addEventListener('click', /** Handle click for document.getElementById; run saveProviderAndDeploy. */ () => {
      saveProviderAndDeploy('github', 'github-log', 'github-token', /** Complete saveProviderAndDeploy; build a result with user, repo, branch. */ () => ({
        user: document.getElementById('github-user')?.value?.trim(),
        repo: document.getElementById('github-repo')?.value?.trim(),
        branch: document.getElementById('github-branch')?.value?.trim() || 'gh-pages',
      }), 'github-format');
    });

    document.getElementById('btn-deploy-cloudflare')?.addEventListener('click', /** Handle click for document.getElementById; run saveProviderAndDeploy. */ () => {
      saveProviderAndDeploy('cloudflare', 'cloudflare-log', 'cloudflare-token', /** Complete saveProviderAndDeploy; build a result with accountId, project. */ () => ({
        accountId: document.getElementById('cloudflare-account')?.value?.trim(),
        project: document.getElementById('cloudflare-project')?.value?.trim(),
      }), 'cloudflare-format');
    });

    document.getElementById('btn-deploy-ftp')?.addEventListener('click', /** Handle click for document.getElementById; run PlanGate.require and document.getElementById. */ async () => {
      if (typeof PlanGate !== 'undefined') {
        const ok = await PlanGate.require('external_deploy');
        if (!ok) return;
      }
      const host = document.getElementById('ftp-host')?.value?.trim();
      const user = document.getElementById('ftp-user')?.value?.trim();
      const pass = document.getElementById('ftp-pass')?.value;
      if (!host || !user || !pass) {
        toast('Enter FTP host, username, and password', true);
        return;
      }
      try {
        await saveCredentials('ftp', pass, {
          host, user, password: pass,
          remotePath: document.getElementById('ftp-path')?.value?.trim() || '/',
          secure: true,
        });
        const format = document.getElementById('ftp-format')?.value || 'html';
        await runDeploy('ftp', 'custom-log', format);
      } catch (err) {
        showLog('custom-log', err.message, true);
        toast(err.message, true);
      }
    });

    document.getElementById('btn-deploy-custom-zip')?.addEventListener('click', /** Handle click for document.getElementById; run document.getElementById and _resolveDeployScope. */ () => {
      const format = document.getElementById('custom-format')?.value || 'html';
      const scope = _resolveDeployScope();
      if (typeof ExportZip !== 'undefined' && ExportZip.downloadZip) {
        ExportZip.downloadZip(format === 'react' ? 'react' : 'html', {
          scope,
          includeJS: false,
        });
      } else {
        toast('Open the design tool to export a full-site ZIP', true);
      }
    });

    document.getElementById('btn-deploy-full-site')?.addEventListener('click', /** Handle click for document.getElementById; run deployFullSite.catch and deployFullSite. */ () => {
      deployFullSite({ scope: 'full' }).catch(/** Ignore this rejected optional operation. */ async () => {});
    });

    document.getElementById('btn-clear-deploy-history')?.addEventListener('click', /** Handle click for document.getElementById; run MoreDialog.confirm and apiJson. */ async () => {
      if (!await MoreDialog.confirm('Clear all deploy history?')) return;
      try {
        const { history } = await apiJson('GET', '/deploy/history');
        await Promise.all((history || []).map(/** Compute api json. */ h => apiJson('DELETE', `/deploy/history/${h.id}`)));
        refreshHistory();
        toast('History cleared');
      } catch (err) {
        toast(err.message, true);
      }
    });
  }

  /** Bind platform cards. */
  function bindPlatformCards() {
    document.querySelectorAll('.deploy-platform-card[data-panel]').forEach(/** Apply card.addEventListener to this entry. */ card => {
      card.addEventListener('click', /** Handle click for card; run card.classList.contains and PlanGate.require. */ () => {
        if (card.classList.contains('deploy-platform-card--locked')) {
          if (typeof PlanGate !== 'undefined') PlanGate.require('external_deploy');
          return;
        }
        switchPanel(card.dataset.panel);
      });
    });
  }

  /** Apply plan gates. */
  async function applyPlanGates() {
    if (typeof PlanGate === 'undefined') return;
    const canExternal = await PlanGate.can('external_deploy');
    const externalPanels = ['deploy-vercel', 'deploy-netlify', 'deploy-github', 'deploy-cloudflare', 'deploy-custom'];

    document.querySelectorAll('.deploy-platform-card[data-panel]').forEach(/** Update card.title from document.querySelectorAll. */ card => {
      const panel = card.dataset.panel;
      if (!panel || panel === 'deploy-overview' || panel === 'deploy-history') return;
      if (!canExternal) {
        card.classList.add('deploy-platform-card--locked');
        card.title = 'External deploy requires Pro or Team';
      }
    });

    const nav = document.getElementById('settings-nav');
    externalPanels.forEach(/** Update btn.style.display from externalPanels. */ id => {
      const btn = nav?.querySelector(`[data-panel="${id}"]`);
      if (btn && !canExternal) btn.style.display = 'none';
    });

    const overview = document.getElementById('panel-deploy-overview');
    if (overview && !canExternal && !document.getElementById('deploy-plan-banner')) {
      const banner = document.createElement('p');
      banner.id = 'deploy-plan-banner';
      banner.className = 'settings-hint';
      banner.style.cssText = 'margin:0 0 16px;padding:10px 12px;border-radius:8px;background:var(--accent-subtle,#eef2ff);border:1px solid var(--border-subtle,#e5e7eb);';
      banner.innerHTML = 'more hosting is included on Free. Vercel, Netlify, GitHub Pages, Cloudflare, and FTP require <a href="/billing.html">Pro or Team</a>.';
      const hint = overview.querySelector('.settings-hint');
      overview.insertBefore(banner, hint ? hint.nextSibling : overview.firstChild);
    }
  }

  /** Initialize the supplied value. */
  function init() {
    // Settings page: full deploy UI
    if (document.getElementById('panel-deploy-overview')) {
      bindPlatformCards();
      bindDeployButtons();
      applyPlanGates();
      if (token()) {
        refreshCredentials();
        refreshHistory();
      }
      return;
    }
    // Editor: wire Deploy full site button if present
    document.getElementById('btn-deploy-full-site')?.addEventListener('click', /** Handle click for document.getElementById; run deployFullSite.catch and deployFullSite. */ () => {
      deployFullSite({ scope: 'full' }).catch(/** Ignore this rejected optional operation. */ () => {});
    });
  }

  return {
    init,
    switchPanel,
    refreshHistory,
    quickmore,
    getmoreUrl,
    deployFullSite,
    getZipBlob,
    deployZipBlob,
    listCredentials,
    apiBase,
    token,
  };
})();

if (typeof window !== 'undefined') window.Deploy = Deploy;
