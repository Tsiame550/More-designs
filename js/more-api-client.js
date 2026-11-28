/**
 * more-api-client.js — more Design Tool
 * Client-side API layer for the more backend.
 *
 * Drop into more/js/ and add before app.js in index.html:
 *   <script src="js/thumbnail.js"></script>
 *   <script src="js/more-api-client.js"></script>
 */

const API = (/** Initialize the more api client module in its private scope. */ () => {
  let _base  = '';
  let _token = null;

  // ── Core fetch ──────────────────────────────────────────────────────────────

  /** Compute req. Returns the result of res.json. Performs a network request and writes the HTTP response. */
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
      const err = await res.json().catch(/** Handle a rejected req operation. */ () => ({ error: res.statusText }));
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

  /** Compute client id. Updates browser storage. */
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

  /** Compute new batch id. */
  function _newBatchId() {
    try {
      return (crypto.randomUUID && crypto.randomUUID())
        || (`b_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`);
    } catch (_) {
      return `b_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    }
  }

  /** Set sync ui. */
  function _setSyncUi(state) {
    if (typeof UI !== 'undefined' && typeof UI.setSyncState === 'function') {
      UI.setSyncState(state);
    }
  }

  const get   = /** Read path and opts. Returns the result of _req. */ (path, opts)        => _req('GET',    path, undefined, opts);
  const post  = /** Compute post. Returns the result of _req. */ (path, body, opts)  => _req('POST',   path, body,      opts);
  const put   = /** Compute put. Returns the result of _req. */ (path, body, opts)  => _req('PUT',    path, body,      opts);
  const patch = /** Compute patch. Returns the result of _req. */ (path, body, opts)  => _req('PATCH',  path, body,      opts);
  const del   = /** Compute del. Returns the result of _req. */ (path, opts)        => _req('DELETE', path, undefined, opts);

  // ── Auth ────────────────────────────────────────────────────────────────────

  const auth = {
    requestMagicLink: /** Request magic link. Returns the result of post. */ (email)  => post('/auth/magic/request', { email }),
    me:               /** Compute me. Returns the result of get. */ ()       => get('/auth/me'),
    patchMe:          /** Compute patch me. Returns the result of patch. */ (data)   => patch('/auth/me', data),
    logout:           /** Compute logout. Returns the result of post.then. */ ()       => post('/auth/logout').then(/** Continue the more api client workflow after completion. */ () => { _token = null; }),
    googleSignIn:     /** Compute google sign in. May navigate the current page. */ ()       => { window.location.href = _base + '/auth/google'; },
    setToken:         /** Set token. */ (t)      => { _token = t; },

    /** Check the supplied value. */ async check() {
      try { return await auth.me(); }
      catch { return null; }
    },
  };

  // ── Files ───────────────────────────────────────────────────────────────────

  const files = {
    list: /** Compute list. Returns the result of get. */ () => get('/files'),

    create: /** Create name and data and kind. Returns the result of post. */ (name, data, kind) => post('/files', { name, data: data || undefined, kind: kind || undefined }),

    load: /** Load id and share token. Returns the result of get. */ (id, shareToken) => {
      if (shareToken) return get(`/shared/${encodeURIComponent(shareToken)}`);
      return get(`/files/${id}`);
    },

    save: /** Save id and canvas data and share token and input. Returns the result of put. */ async (id, canvasData, shareToken, syncMeta = {}) => {
      let thumbnail = null;
      // Background autosaves skip thumbnails — capture freezes the editor for seconds.
      if (window.Thumbnail && syncMeta.thumbnail !== false) {
        thumbnail = await window.Thumbnail.capture().catch(/** Handle a rejected more api client operation. */ () => null);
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

    rename: /** Compute rename. Returns the result of patch. */ (id, name)  => patch(`/files/${id}`, { name }),
    delete: /** Delete id. Returns the result of del. */ (id)        => del(`/files/${id}`),

    // Sharing
    share:       /** Compute share. Returns the result of post. */ (id, role = 'viewer') => post(`/files/${id}/shares`, { role }),
    listShares:  /** Compute list shares. Returns the result of get. */ (id)                  => get(`/files/${id}/shares`),
    revokeShare: /** Revoke share. Returns the result of del. */ (fileId, shareId)     => del(`/files/${fileId}/shares/${shareId}`),

    loadShared: /** Load shared. Returns the result of get. */ (token) => get(`/shared/${token}`),

    /** Email a share invite (creates link + sends email) */
    sendInvite: /** Send invite. Returns the result of post. */ (id, email, role = 'viewer') => post(`/files/${id}/shares/invites`, { email, role }),
  };

  // ── Comments ────────────────────────────────────────────────────────────────

  const comments = {
    list: /** Compute list. Returns the result of get. */ (fileId, opts = {}) => {
      const qs = new URLSearchParams();
      if (opts.resolved === true)  qs.set('resolved', 'true');
      if (opts.resolved === false) qs.set('resolved', 'false');
      const q = qs.toString();
      return get(`/files/${fileId}/comments` + (q ? `?${q}` : ''));
    },
    create: /** Create file id and data. Returns the result of post. */ (fileId, data) => post(`/files/${fileId}/comments`, data),
    update: /** Update file id and comment id and data. Returns the result of patch. */ (fileId, commentId, data) => patch(`/files/${fileId}/comments/${commentId}`, data),
    delete: /** Delete file id and comment id. Returns the result of del. */ (fileId, commentId) => del(`/files/${fileId}/comments/${commentId}`),
    resolve: /** Resolve file id and comment id. Returns the result of post. */ (fileId, commentId) => post(`/files/${fileId}/comments/${commentId}/resolve`),
    unresolve: /** Compute unresolve. Returns the result of post. */ (fileId, commentId) => post(`/files/${fileId}/comments/${commentId}/unresolve`),
  };

  // ── Notifications ───────────────────────────────────────────────────────────

  const notifications = {
    list: /** Compute list. Returns the result of get. */ (opts = {}) => {
      const qs = new URLSearchParams();
      if (opts.unread_only) qs.set('unread_only', 'true');
      if (opts.limit)       qs.set('limit', String(opts.limit));
      if (opts.before)      qs.set('before', opts.before);
      const q = qs.toString();
      return get('/notifications' + (q ? `?${q}` : ''));
    },
    markAllRead: /** Mark all read. Returns the result of post. */ () => post('/notifications/read'),
    markRead: /** Mark read. Returns the result of patch. */ (id) => patch(`/notifications/${id}/read`),
    delete: /** Delete id. Returns the result of del. */ (id) => del(`/notifications/${id}`),
  };

  // ── Versions ────────────────────────────────────────────────────────────────

  const versions = {
    /** List all versions for a file (metadata only, no content) */
    list: /** Compute list. Returns the result of get. */ (fileId) => get(`/files/${fileId}/versions`),

    /** Get full content of a specific version (for preview) */
    get: /** Read file id and version id. Returns the result of get. */ (fileId, versionId) => get(`/files/${fileId}/versions/${versionId}`),

    /** Save a named manual version — snapshot of current saved state */
    save: /** Save file id and label. Returns the result of post. */ (fileId, label) => post(`/files/${fileId}/versions`, { label }),

    /** Restore a version — becomes the current file content */
    restore: /** Restore file id and version id. Returns the result of post. */ (fileId, versionId) => post(`/files/${fileId}/versions/${versionId}/restore`),

    /** Delete a manual version */
    delete: /** Delete file id and version id. Returns the result of del. */ (fileId, versionId) => del(`/files/${fileId}/versions/${versionId}`),
  };

  // ── Assets ──────────────────────────────────────────────────────────────────

  const assets = {
    /** Upload file and file id. Returns the result of res.json. Performs a network request and writes the HTTP response. */ async upload(file, fileId) {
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
        const err = await res.json().catch(/** Handle a rejected more api client operation. */ () => ({ error: res.statusText }));
        throw Object.assign(new Error(err.error || 'Upload failed'), { status: res.status });
      }
      return res.json();
    },

    /** Upload data url. Returns the result of assets.upload. */ async uploadDataUrl(dataUrl, filename = 'image.png', fileId) {
      const [header, b64] = dataUrl.split(',');
      const mime  = header.match(/:(.*?);/)?.[1] || 'image/png';
      const bytes = atob(b64);
      const arr   = new Uint8Array(bytes.length);
      for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
      const blob  = new Blob([arr], { type: mime });
      const file  = new File([blob], filename, { type: mime });
      return assets.upload(file, fileId);
    },

    list:   /** Compute list. Returns the result of get. */ (fileId) => get('/assets' + (fileId ? `?fileId=${fileId}` : '')),
    delete: /** Delete id. Returns the result of del. */ (id)     => del(`/assets/${id}`),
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
    _context: 0,
    _retryCount: 0,
    _needsSave: false,

    /** Mark unsaved. */ markUnsaved() {
      cloudSave._generation++; cloudSave._needsSave = true;
      _setSyncUi(cloudSave._lastConflict ? 'conflict' : navigator.onLine === false ? 'offline' : 'pending');
    },

    /** Retry share token. */ _retry(shareToken) {
      if (!cloudSave._enabled || cloudSave._lastConflict || cloudSave._retryCount >= 3) return;
      const delay = Math.min(30000, 2000 * 2 ** cloudSave._retryCount++);
      clearTimeout(cloudSave._timer);
      cloudSave._timer = setTimeout(/** Defer more api client work until this scheduled callback. */ () => cloudSave.push(shareToken), delay);
    },

    /** Initialize file id and revision. */ init(fileId, revision) {
      cloudSave._context++;
      clearTimeout(cloudSave._timer); cloudSave._generation++; cloudSave._needsSave=false;
      cloudSave._fileId  = fileId;
      cloudSave._lastConflict = null; cloudSave._retryCount = 0;
      cloudSave._enabled = true;
      cloudSave._revision = revision != null ? Number(revision) : null;
      _setSyncUi('synced');
      console.log('[API] Cloud save enabled for file:', fileId, 'rev=', cloudSave._revision);
    },

    /** Set revision. */ setRevision(revision) {
      if (revision == null || Number.isNaN(Number(revision))) return;
      cloudSave._revision = Number(revision);
    },

    /** Read revision. Returns revision from cloudSave. */ getRevision() {
      return cloudSave._revision;
    },

    /** Compute disable. */ disable() {
      cloudSave._context++;
      clearTimeout(cloudSave._timer);
      cloudSave._needsSave = false;
      cloudSave._enabled = false;
      cloudSave._fileId  = null;
      cloudSave._revision = null;
      cloudSave._lastConflict = null;
      _setSyncUi('idle');
    },

    /**
     * Debounced push — waits 2s after the last call before actually saving.
     * Call this on every local autosave tick.
     */
    schedulePush(shareToken) {
      if (!cloudSave._enabled || !cloudSave._fileId) return;
      clearTimeout(cloudSave._timer);
      cloudSave._timer = setTimeout(/** Defer more api client work until this scheduled callback. */ () => cloudSave.push(shareToken), 2000);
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
      const context = cloudSave._context, token = _token, base = _base;
      const current = () => cloudSave._enabled && cloudSave._fileId === fileId && cloudSave._context === context && _token === token && _base === base;
      let generation, documentGeneration;
      _setSyncUi('syncing');
      const saveBatchId = _newBatchId();
      try {
        // Yield before captureDocument so clicks aren't stuck behind cloud serialize.
        await new Promise(/** Connect completion and rejection for the more api client promise. */ function (r) { setTimeout(r, 0); });
        // Recheck before capturing or sending: navigation may happen during the yield.
        if (!current()) return null;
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
        if (!current()) return null;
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
        if (!current()) return null;
        cloudSave._needsSave = true;
        if (err.status === 409 && err.code === 'revision_conflict') {
          cloudSave._lastConflict = err;
          // Keep the base revision; never silently overwrite a conflicting server edit.
          _setSyncUi('conflict');
          console.warn('[API] Cloud save conflict — reload to merge. server rev=', err.revision);
          return null;
        }
        if (navigator.onLine === false) {
          _setSyncUi('offline');
        } else {
          _setSyncUi('error');
        }
        if (!err.status || err.status >= 500 || err.status === 429) cloudSave._retry(shareToken);
        console.error('[API] Cloud save failed:', err.message);
        return null;
      } finally {
        cloudSave._pending = false;
        if (!current() && cloudSave._enabled && cloudSave._needsSave && !cloudSave._lastConflict) cloudSave.schedulePush();
      }
    },
  };

  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('online', /** Handle online for window; run cloudSave.schedulePush. */ () => {
    if (cloudSave._needsSave && !cloudSave._lastConflict) { cloudSave._retryCount=0; cloudSave.schedulePush(); }
  });

  /** Compute gather state. Returns payload. */
  function _gatherState() {
    if (typeof State === 'undefined') return { version: 3, pages: [], elements: {}, layerOrder: [] };
    const payload = (typeof State.captureDocument === 'function')
      ? State.captureDocument()
      : { version: 3, elements: State.getAllElements?.() ?? {}, layerOrder: State.getLayerOrder?.() ?? [], pages: State.get?.('pages') };
    payload.savedAt = new Date().toISOString();
    const pagesCopy = payload.pages;
    if (pagesCopy && (pagesCopy.some(/** Reuse p and select p.template bundle. */ p => p && p.templateBundle) || State.get?.('templateNavigation'))) {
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
    list: /** Compute list. Returns the result of get. */ () => get('/teams'),

    /** Create a new team */
    create: /** Create name and slug. Returns the result of post. */ (name, slug) => post('/teams', { name, slug }),

    /** Get a team by ID */
    get: /** Read team id. Returns the result of get. */ (teamId) => get(`/teams/${teamId}`),

    /** Update team name / slug / settings */
    update: /** Update team id and data. Returns the result of patch. */ (teamId, data) => patch(`/teams/${teamId}`, data),

    /** Delete a team (owner only) */
    delete: /** Delete team id. Returns the result of del. */ (teamId) => del(`/teams/${teamId}`),

    // Members
    listMembers:  /** Compute list members. Returns the result of get. */ (teamId)              => get(`/teams/${teamId}/members`),
    updateMember: /** Update member. Returns the result of patch. */ (teamId, memberId, data) => patch(`/teams/${teamId}/members/${memberId}`, data),
    removeMember: /** Remove member. Returns the result of del. */ (teamId, memberId)    => del(`/teams/${teamId}/members/${memberId}`),

    // Invites
    listInvites:  /** Compute list invites. Returns the result of get. */ (teamId)              => get(`/teams/${teamId}/invites`),
    sendInvite:   /** Send invite. Returns the result of post. */ (teamId, email, role) => post(`/teams/${teamId}/invites`, { email, role }),
    revokeInvite: /** Revoke invite. Returns the result of del. */ (teamId, inviteId)    => del(`/teams/${teamId}/invites/${inviteId}`),
    acceptInvite: /** Accept invite. Returns the result of post. */ (token)               => post(`/teams/invites/${token}/accept`),
  };

  const billing = {
    notifyInterest: /** Notify interest. Returns the result of post. */ (email, plan, billingCycle) =>
      post('/notify-interest', { email, plan, billing: billingCycle }),
    productWaitlist: /** Compute product waitlist. Returns the result of post. */ (email, product) =>
      post('/product-waitlist', { email, product }),
    plan: /** Compute plan. Returns the result of get. */ () => get('/billing/plan'),
    summary: /** Compute summary. Returns the result of get. */ () => get('/billing/summary'),
    checkout: /** Compute checkout. Returns the result of post. */ (plan, billing) => post('/billing/checkout', { plan, billing }),
    portal: /** Compute portal. Returns the result of post. */ () => post('/billing/portal', {}),
    authorizeReactExport: /** Authorize react export. Returns the result of post. */ () => post('/billing/export/react', {}),
  };

  const community = {
    meta: /** Compute meta. Returns the result of get. */ () => get('/community/meta'),
    publish: /** Compute publish. Returns the result of post. */ (body) => post('/community/creations', body),
    use: /** Compute use. Returns the result of post. */ (id, body) => post(`/community/creations/${encodeURIComponent(id)}/use`, body || {}),
    remix: /** Compute remix. Returns the result of post. */ (id, body) => post(`/community/creations/${encodeURIComponent(id)}/remix`, body || {}),
  };

  const deploy = {
    listCredentials: /** Compute list credentials. Returns the result of get. */ () => get('/deploy/credentials'),
    saveCredentials: /** Save credentials. Returns the result of post. */ (provider, token, meta) =>
      post('/deploy/credentials', { provider, token, meta }),
    deleteCredentials: /** Delete credentials. Returns the result of del. */ (provider) => del(`/deploy/credentials/${provider}`),
    history: /** Compute history. Returns the result of get. */ () => get('/deploy/history'),
    clearHistory: /** Clear history. */ async () => {
      const { history } = await get('/deploy/history');
      await Promise.all((history || []).map(/** Compute del. */ h => del(`/deploy/history/${h.id}`)));
    },
  };

  // ── Init ────────────────────────────────────────────────────────────────────

  return {
    /** Initialize input. */ init({ base = 'http://localhost:3001' } = {}) {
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