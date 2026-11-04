/**
 * more-api-client.js — more Design Tool
 * Client-side API layer for the more backend.
 *
 * Drop into more/js/ and add before app.js in index.html:
 *   <script src="js/thumbnail.js"></script>
 *   <script src="js/more-api-client.js"></script>
 */

const API = (() => {
  let _base  = '';
  let _token = null;

  // ── Core fetch ──────────────────────────────────────────────────────────────

  async function _req(method, path, body, opts = {}) {
    const headers = Object.assign({}, opts.headers || {});
    if (_token) headers['Authorization'] = `Bearer ${_token}`;
    if (opts.shareToken) headers['X-Share-Token'] = opts.shareToken;

    let fetchOpts = { method, headers, credentials: 'include' };

    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      fetchOpts.body = JSON.stringify(body);
    }

    const res = await fetch(_base + path, fetchOpts);
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw Object.assign(new Error(err.error || 'API error'), {
        status: res.status,
        code: err.code,
        revision: err.revision,
        server_data: err.server_data,
        body: err,
      });
    }
    return res.json();
  }

  function _clientId() {
    try {
      let id = localStorage.getItem('more_client_id');
      if (!id) {
        id = (crypto.randomUUID && crypto.randomUUID())
          || (`c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`);
        localStorage.setItem('more_client_id', id);
      }
      return id;
    } catch (_) {
      return `c_${Date.now().toString(36)}`;
    }
  }

  function _newBatchId() {
    try {
      return (crypto.randomUUID && crypto.randomUUID())
        || (`b_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`);
    } catch (_) {
      return `b_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    }
  }

  function _setSyncUi(state) {
    if (typeof UI !== 'undefined' && typeof UI.setSyncState === 'function') {
      UI.setSyncState(state);
    }
  }

  const get   = (path, opts)        => _req('GET',    path, undefined, opts);
  const post  = (path, body, opts)  => _req('POST',   path, body,      opts);
  const put   = (path, body, opts)  => _req('PUT',    path, body,      opts);
  const patch = (path, body, opts)  => _req('PATCH',  path, body,      opts);
  const del   = (path, opts)        => _req('DELETE', path, undefined, opts);

  // ── Auth ────────────────────────────────────────────────────────────────────

  const auth = {
    requestMagicLink: (email)  => post('/auth/magic/request', { email }),
    me:               ()       => get('/auth/me'),
    patchMe:          (data)   => patch('/auth/me', data),
    logout:           ()       => post('/auth/logout').then(() => { _token = null; }),
    googleSignIn:     ()       => { window.location.href = _base + '/auth/google'; },
    setToken:         (t)      => { _token = t; },

    async check() {
      try { return await auth.me(); }
      catch { return null; }
    },
  };

  // ── Files ───────────────────────────────────────────────────────────────────

  const files = {
    list: () => get('/files'),

    create: (name, data, kind) => post('/files', { name, data: data || undefined, kind: kind || undefined }),

    load: (id, shareToken) => {
      if (shareToken) return get(`/shared/${encodeURIComponent(shareToken)}`);
      return get(`/files/${id}`);
    },

    save: async (id, canvasData, shareToken, syncMeta = {}) => {
      let thumbnail = null;
      // Background autosaves skip thumbnails — capture freezes the editor for seconds.
      if (window.Thumbnail && syncMeta.thumbnail !== false) {
        thumbnail = await window.Thumbnail.capture().catch(() => null);
      }
      const body = { data: canvasData };
      if (thumbnail) body.thumbnail = thumbnail;

      const baseVersion = syncMeta.baseVersion != null
        ? syncMeta.baseVersion
        : (canvasData && canvasData.revision != null ? canvasData.revision : null);
      const saveBatchId = syncMeta.saveBatchId || _newBatchId();
      const clientId = syncMeta.clientId || _clientId();

      if (baseVersion != null) {
        body.revision = baseVersion;
        body.base_version = baseVersion;
      }
      body.save_batch_id = saveBatchId;
      body.client_id = clientId;

      const headers = {
        'X-Client-Id': clientId,
        'X-Save-Batch-Id': saveBatchId,
      };
      if (baseVersion != null) headers['X-Canvas-Revision'] = String(baseVersion);

      return put(`/files/${id}`, body, { shareToken, headers });
    },

    rename: (id, name)  => patch(`/files/${id}`, { name }),
    delete: (id)        => del(`/files/${id}`),

    // Sharing
    share:       (id, role = 'viewer') => post(`/files/${id}/shares`, { role }),
    listShares:  (id)                  => get(`/files/${id}/shares`),
    revokeShare: (fileId, shareId)     => del(`/files/${fileId}/shares/${shareId}`),

    loadShared: (token) => get(`/shared/${token}`),

    /** Email a share invite (creates link + sends email) */
    sendInvite: (id, email, role = 'viewer') => post(`/files/${id}/shares/invites`, { email, role }),
  };

  // ── Comments ────────────────────────────────────────────────────────────────

  const comments = {
    list: (fileId, opts = {}) => {
      const qs = new URLSearchParams();
      if (opts.resolved === true)  qs.set('resolved', 'true');
      if (opts.resolved === false) qs.set('resolved', 'false');
      const q = qs.toString();
      return get(`/files/${fileId}/comments` + (q ? `?${q}` : ''));
    },
    create: (fileId, data) => post(`/files/${fileId}/comments`, data),
    update: (fileId, commentId, data) => patch(`/files/${fileId}/comments/${commentId}`, data),
    delete: (fileId, commentId) => del(`/files/${fileId}/comments/${commentId}`),
    resolve: (fileId, commentId) => post(`/files/${fileId}/comments/${commentId}/resolve`),
    unresolve: (fileId, commentId) => post(`/files/${fileId}/comments/${commentId}/unresolve`),
  };

  // ── Notifications ───────────────────────────────────────────────────────────

  const notifications = {
    list: (opts = {}) => {
      const qs = new URLSearchParams();
      if (opts.unread_only) qs.set('unread_only', 'true');
      if (opts.limit)       qs.set('limit', String(opts.limit));
      if (opts.before)      qs.set('before', opts.before);
      const q = qs.toString();
      return get('/notifications' + (q ? `?${q}` : ''));
    },
    markAllRead: () => post('/notifications/read'),
    markRead: (id) => patch(`/notifications/${id}/read`),
    delete: (id) => del(`/notifications/${id}`),
  };

  // ── Versions ────────────────────────────────────────────────────────────────

  const versions = {
    /** List all versions for a file (metadata only, no content) */
    list: (fileId) => get(`/files/${fileId}/versions`),

    /** Get full content of a specific version (for preview) */
    get: (fileId, versionId) => get(`/files/${fileId}/versions/${versionId}`),

    /** Save a named manual version — snapshot of current saved state */
    save: (fileId, label) => post(`/files/${fileId}/versions`, { label }),

    /** Restore a version — becomes the current file content */
    restore: (fileId, versionId) => post(`/files/${fileId}/versions/${versionId}/restore`),

    /** Delete a manual version */
    delete: (fileId, versionId) => del(`/files/${fileId}/versions/${versionId}`),
  };

  // ── Assets ──────────────────────────────────────────────────────────────────

  const assets = {
    async upload(file, fileId) {
      const form = new FormData();
      form.append('file', file);
      if (fileId) form.append('fileId', fileId);

      const headers = {};
      if (_token) headers['Authorization'] = `Bearer ${_token}`;

      const res = await fetch(_base + '/assets', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: form,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw Object.assign(new Error(err.error || 'Upload failed'), { status: res.status });
      }
      return res.json();
    },

    async uploadDataUrl(dataUrl, filename = 'image.png', fileId) {
      const [header, b64] = dataUrl.split(',');
      const mime  = header.match(/:(.*?);/)?.[1] || 'image/png';
      const bytes = atob(b64);
      const arr   = new Uint8Array(bytes.length);
      for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
      const blob  = new Blob([arr], { type: mime });
      const file  = new File([blob], filename, { type: mime });
      return assets.upload(file, fileId);
    },

    list:   (fileId) => get('/assets' + (fileId ? `?fileId=${fileId}` : '')),
    delete: (id)     => del(`/assets/${id}`),
  };

  // ── Cloud autosave ──────────────────────────────────────────────────────────

  const cloudSave = {
    _fileId:   null,
    _enabled:  false,
    _pending:  false,
    _timer:    null,
    _revision: null,
    _lastConflict: null,
    _generation: 0,
    _retryCount: 0,
    _needsSave: false,

    markUnsaved() {
      cloudSave._generation++; cloudSave._needsSave = true;
      _setSyncUi(cloudSave._lastConflict ? 'conflict' : navigator.onLine === false ? 'offline' : 'pending');
    },

    _retry(shareToken) {
      if (!cloudSave._enabled || cloudSave._lastConflict || cloudSave._retryCount >= 3) return;
      const delay = Math.min(30000, 2000 * 2 ** cloudSave._retryCount++);
      clearTimeout(cloudSave._timer);
      cloudSave._timer = setTimeout(() => cloudSave.push(shareToken), delay);
    },

    init(fileId, revision) {
      clearTimeout(cloudSave._timer); cloudSave._generation++; cloudSave._needsSave=false;
      cloudSave._fileId  = fileId;
      cloudSave._lastConflict = null; cloudSave._retryCount = 0;
      cloudSave._enabled = true;
      cloudSave._revision = revision != null ? Number(revision) : null;
      console.log('[API] Cloud save enabled for file:', fileId, 'rev=', cloudSave._revision);
    },

    setRevision(revision) {
      if (revision == null || Number.isNaN(Number(revision))) return;
      cloudSave._revision = Number(revision);
    },

    getRevision() {
      return cloudSave._revision;
    },

    disable() {
      clearTimeout(cloudSave._timer);
      cloudSave._needsSave = false;
      cloudSave._enabled = false;
      cloudSave._fileId  = null;
      cloudSave._revision = null;
      cloudSave._lastConflict = null;
    },

    /**
     * Debounced push — waits 2s after the last call before actually saving.
     * Call this on every local autosave tick.
     */
    schedulePush(shareToken) {
      if (!cloudSave._enabled || !cloudSave._fileId) return;
      clearTimeout(cloudSave._timer);
      cloudSave._timer = setTimeout(() => cloudSave.push(shareToken), 2000);
    },

    /** Immediate push — call on explicit save (Ctrl+S) */
    async push(shareToken) {
      if (!cloudSave._enabled || !cloudSave._fileId) return null;
      if (cloudSave._lastConflict) { _setSyncUi('conflict'); return null; }
      if (cloudSave._pending) { cloudSave.markUnsaved(); return null; }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        cloudSave._needsSave = true;
        _setSyncUi('offline');
        return null;
      }

      clearTimeout(cloudSave._timer);
      cloudSave._pending = true;
      const fileId = cloudSave._fileId;
      let generation, documentGeneration;
      _setSyncUi('syncing');
      const saveBatchId = _newBatchId();
      try {
        // Yield before captureDocument so clicks aren't stuck behind cloud serialize.
        await new Promise(function (r) { setTimeout(r, 0); });
        const data = _gatherState();
        generation = cloudSave._generation;
        documentGeneration = typeof State !== 'undefined' ? State.getEditGeneration?.() : null;
        if (cloudSave._revision != null) data.revision = cloudSave._revision;
        const result = await files.save(fileId, data, shareToken, {
          baseVersion: cloudSave._revision,
          saveBatchId,
          clientId: _clientId(),
          thumbnail: false,
        });
        if (cloudSave._fileId !== fileId || !cloudSave._enabled) return null;
        if (result && result.revision != null) {
          cloudSave._revision = Number(result.revision);
        }
        cloudSave._lastConflict = null;
        cloudSave._retryCount = 0;
        cloudSave._needsSave = generation !== cloudSave._generation || (documentGeneration != null && documentGeneration !== State.getEditGeneration());
        _setSyncUi(cloudSave._needsSave ? 'pending' : 'synced');
        if (cloudSave._needsSave) cloudSave.schedulePush(shareToken);
        return result.file?.updated_at || result.updated_at || true;
      } catch (err) {
        if (cloudSave._fileId !== fileId || !cloudSave._enabled) return null;
        cloudSave._needsSave = true;
        if (err.status === 409 && err.code === 'revision_conflict') {
          cloudSave._lastConflict = err;
          // Keep the base revision; never silently overwrite a conflicting server edit.
          _setSyncUi('conflict');
          console.warn('[API] Cloud save conflict — reload to merge. server rev=', err.revision);
          return null;
        }
        if (!err.status || err.name === 'TypeError') {
          _setSyncUi('offline');
        } else {
          _setSyncUi('error');
        }
        if (!err.status || err.status >= 500 || err.status === 429) cloudSave._retry(shareToken);
        console.error('[API] Cloud save failed:', err.message);
        return null;
      } finally {
        cloudSave._pending = false;
      }
    },
  };

  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('online', () => {
    if (cloudSave._needsSave && !cloudSave._lastConflict) { cloudSave._retryCount=0; cloudSave.schedulePush(); }
  });

  function _gatherState() {
    if (typeof State === 'undefined') return { version: 3, pages: [], elements: {}, layerOrder: [] };
    const payload = (typeof State.captureDocument === 'function')
      ? State.captureDocument()
      : { version: 3, elements: State.getAllElements?.() ?? {}, layerOrder: State.getLayerOrder?.() ?? [], pages: State.get?.('pages') };
    payload.savedAt = new Date().toISOString();
    const pagesCopy = payload.pages;
    if (pagesCopy && (pagesCopy.some(p => p && p.templateBundle) || State.get?.('templateNavigation'))) {
      payload.moreTemplate = 2;
      if (State.get?.('templateNavigation')) {
        payload.navigation = State.get('templateNavigation');
      }
      if (State.get?.('templateBundlePages')) {
        payload.templateBundlePages = State.get('templateBundlePages');
      }
    }
    return payload;
  }

  // ── Teams ───────────────────────────────────────────────────────────────────

  const teams = {
    /** List all teams the current user belongs to */
    list: () => get('/teams'),

    /** Create a new team */
    create: (name, slug) => post('/teams', { name, slug }),

    /** Get a team by ID */
    get: (teamId) => get(`/teams/${teamId}`),

    /** Update team name / slug / settings */
    update: (teamId, data) => patch(`/teams/${teamId}`, data),

    /** Delete a team (owner only) */
    delete: (teamId) => del(`/teams/${teamId}`),

    // Members
    listMembers:  (teamId)              => get(`/teams/${teamId}/members`),
    updateMember: (teamId, memberId, data) => patch(`/teams/${teamId}/members/${memberId}`, data),
    removeMember: (teamId, memberId)    => del(`/teams/${teamId}/members/${memberId}`),

    // Invites
    listInvites:  (teamId)              => get(`/teams/${teamId}/invites`),
    sendInvite:   (teamId, email, role) => post(`/teams/${teamId}/invites`, { email, role }),
    revokeInvite: (teamId, inviteId)    => del(`/teams/${teamId}/invites/${inviteId}`),
    acceptInvite: (token)               => post(`/teams/invites/${token}/accept`),
  };

  const billing = {
    notifyInterest: (email, plan, billingCycle) =>
      post('/notify-interest', { email, plan, billing: billingCycle }),
    productWaitlist: (email, product) =>
      post('/product-waitlist', { email, product }),
    plan: () => get('/billing/plan'),
    summary: () => get('/billing/summary'),
    checkout: (plan, billing) => post('/billing/checkout', { plan, billing }),
    portal: () => post('/billing/portal', {}),
    authorizeReactExport: () => post('/billing/export/react', {}),
  };

  const community = {
    meta: () => get('/community/meta'),
    publish: (body) => post('/community/creations', body),
    use: (id, body) => post(`/community/creations/${encodeURIComponent(id)}/use`, body || {}),
    remix: (id, body) => post(`/community/creations/${encodeURIComponent(id)}/remix`, body || {}),
  };

  const deploy = {
    listCredentials: () => get('/deploy/credentials'),
    saveCredentials: (provider, token, meta) =>
      post('/deploy/credentials', { provider, token, meta }),
    deleteCredentials: (provider) => del(`/deploy/credentials/${provider}`),
    history: () => get('/deploy/history'),
    clearHistory: async () => {
      const { history } = await get('/deploy/history');
      await Promise.all((history || []).map(h => del(`/deploy/history/${h.id}`)));
    },
  };

  // ── Init ────────────────────────────────────────────────────────────────────

  return {
    init({ base = 'http://localhost:3001' } = {}) {
      _base = base.replace(/\/$/, '');
      console.log('[API] Initialised →', _base);
    },
    auth,
    files,
    comments,
    notifications,
    versions,
    assets,
    cloudSave,
    serializeDocument: _gatherState,
    community,
    teams,
    billing,
    deploy,
  };
})();

if (typeof window !== 'undefined') {
  window.API = API;
  // Legacy alias used by version-history.js and older modules
  window.moreAPI = API;
}