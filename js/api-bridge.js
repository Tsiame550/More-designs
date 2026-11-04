/**
 * api-bridge.js — more Design Tool
 *
 * Wires the API client into the existing more frontend.
 * - Handles auth (magic link, token from URL, session restore)
 * - Hooks cloud save into existing _autoSave / Ctrl+S flow
 * - Loads file from cloud on open
 * - Keeps localStorage as fallback when offline / not logged in
 *
 * Add to index.html AFTER more-api-client.js, BEFORE app.js:
 *   <script src="js/more-api-client.js"></script>
 *   <script src="js/api-bridge.js"></script>
 *   <script src="js/app.js"></script>
 */
// Backend URL: injected at build time via Vite's define, or falls back to localhost for dev.
// In production, set VITE_API_BASE in your .env (e.g. https://api.yourdomain.com)
window._more_API_BASE = (typeof __VITE_API_BASE__ !== 'undefined' && __VITE_API_BASE__)
  ? __VITE_API_BASE__
  : (typeof moreApiBase === 'function'
    ? moreApiBase()
    : (location.hostname === 'localhost' || location.hostname === '127.0.0.1'
      ? 'http://localhost:3001'
      : location.origin));

const ApiBridge = (/** Initialize the api bridge module in its private scope. */ () => {

  const BACKEND_URL  = window._more_API_BASE;
  const TOKEN_KEY    = 'more_api_token';
  // Capture #file= at parse time — Sync.init() may rewrite the hash to #room=
  // before _ensureCloudFile runs (Library Use/Remix + dashboard deep links).
  const _bootHashFileId = (/** Initialize the api bridge module in its private scope. */ function () {
    try {
      const m = String(location.hash || '').match(/[#&]file=([a-zA-Z0-9-]+)/);
      return m ? m[1] : null;
    } catch (_) {
      return null;
    }
  })();
  // Per-user storage key — prevents one user's file from leaking into another's session.
  // Falls back to a shared key if user ID isn't known yet (pre-auth).
  /** Compute file id key. Returns the value selected by the condition. */
  function _fileIdKey() {
    return _user?.id ? `more_cloud_file_id:${_user.id}` : 'more_cloud_file_id';
  }

  let _ready         = false;
  let _fileId        = null;
  let _user          = null;
  let _impersonating = false;

  // ── Token management ────────────────────────────────────────────────────────

  /** Save token. Updates browser storage. */
  function _saveToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
    API.auth.setToken(token);
  }

  /** Load token. Returns t. */
  function _loadToken() {
    const t = localStorage.getItem(TOKEN_KEY);
    if (t) API.auth.setToken(t);
    return t;
  }

  /** Clear token. Updates browser storage. */
  function _clearToken() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem('more_user_id');
    localStorage.removeItem(_fileIdKey());
    API.auth.setToken(null);
    _user   = null;
    _fileId = null;
  }

  // ── Check URL for auth_token (magic link callback) ──────────────────────────

  /** Check whether impersonate mode. */
  function _isImpersonateMode() {
    const params = new URLSearchParams(window.location.search);
    return params.get('impersonate') === '1' || sessionStorage.getItem('more_impersonate') === '1';
  }

  /** Show impersonate banner. */
  function _showImpersonateBanner(user) {
    if (document.getElementById('more-impersonate-banner')) return;
    const bar = document.createElement('div');
    bar.id = 'more-impersonate-banner';
    bar.style.cssText = `
      position:fixed;top:0;left:0;right:0;z-index:10000;
      background:#7c2d12;color:#fff;font:600 13px/1.4 system-ui,sans-serif;
      padding:10px 16px;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.25);
    `;
    const who = user?.email || user?.name || 'user';
    bar.textContent = `Support view — read-only as ${who}. Changes are not saved.`;
    document.body.appendChild(bar);
    document.documentElement.style.setProperty('padding-top', '40px', 'important');
  }

  /** Compute consume url token. Updates browser storage. */
  function _consumeUrlToken() {
    const params = new URLSearchParams(window.location.search);
    const token  = params.get('auth_token');
    if (!token) return false;

    if (params.get('impersonate') === '1') {
      _impersonating = true;
      sessionStorage.setItem('more_impersonate', '1');
    }

    // If a different user is signing in, clear stale file IDs AND reset
    // the in-memory canvas so the previous user's work doesn't bleed through.
    const prevToken = localStorage.getItem(TOKEN_KEY);
    if (prevToken && prevToken !== token) {
      localStorage.removeItem(_fileIdKey());
      localStorage.removeItem('more_cloud_file_id');
      localStorage.removeItem('more_current_file');
      // Clear the shared legacy autosave key so the previous user's canvas
      // doesn't get restored before the new user's cloud file loads.
      localStorage.removeItem('more_autosave');
      try {
        Object.keys(localStorage).forEach(/** Apply k.indexOf and localStorage.removeItem to this entry. Updates browser storage. */ function (k) {
          if (k.indexOf('more_autosave:') === 0) localStorage.removeItem(k);
        });
      } catch (_) {}
      if (typeof LocalStore !== 'undefined' && LocalStore.del) {
        LocalStore.del('more_autosave:anonymous').catch(/** Ignore this rejected optional operation. */ function () {});
      }
      // Reset canvas state if the app exposes a reset method
      try {
        if (typeof State !== 'undefined') {
          if (typeof State.reset === 'function') State.reset();
          else if (typeof State.loadSnapshot === 'function') {
            State.loadSnapshot({ pages: [{ id: crypto.randomUUID(), name: 'Page 1', nodes: [] }], version: 1 });
          }
        }
      } catch (_) {}
    }

    _saveToken(token);
    // Clean URL (keep impersonate flag out of address bar)
    params.delete('auth_token');
    params.delete('new_user');
    params.delete('impersonate');
    const clean = params.toString()
      ? `${window.location.pathname}?${params}`
      : window.location.pathname;
    window.history.replaceState({}, '', clean);
    return true;
  }

  // ── UI helpers ──────────────────────────────────────────────────────────────

  /** Show toast. */
  function _showToast(msg, durationOrOpts) {
    if (typeof UI !== 'undefined' && UI.showToast) {
      // Preserve error flag (true) — do not pass boolean through as a setTimeout delay.
      UI.showToast(msg, durationOrOpts === undefined ? 2200 : durationOrOpts);
    } else {
      console.log('[Bridge]', msg);
    }
  }

  /** Update user ui. Updates browser storage. */
  function _updateUserUI(user) {
    if (user && user.id) {
      try { localStorage.setItem('more_user_id', String(user.id)); } catch (_) {}
    }
    // Update topbar avatar / name if elements exist
    const avatarEl = document.getElementById('topbar-avatar');
    const nameEl   = document.getElementById('topbar-user-name');
    if (avatarEl) {
      avatarEl.textContent = (user.name || user.email || '?')[0].toUpperCase();
      avatarEl.title       = user.name || user.email;
    }
    if (nameEl) nameEl.textContent = user.name || user.email;

    // Show auth-gated elements
    document.querySelectorAll('[data-requires-auth]').forEach(/** Apply el.classList.remove to this entry. */ el => el.classList.remove('hidden'));
    document.querySelectorAll('[data-hide-when-auth]').forEach(/** Apply el.classList.add to this entry. */ el => el.classList.add('hidden'));
  }

  /** Update file ui. Updates browser storage. */
  function _updateFileUI(fileId, fileName, revision) {
    _fileId = fileId;
    localStorage.setItem(_fileIdKey(), fileId);
    cloudSave.enable(fileId);
    if (typeof API !== 'undefined' && API.cloudSave) {
      API.cloudSave._fileId = fileId;
      API.cloudSave._enabled = true;
      if (revision != null) API.cloudSave.setRevision(revision);
    }

    const nameEl = document.getElementById('file-name');
    if (nameEl && fileName) nameEl.textContent = fileName;
    if (fileName && typeof State !== 'undefined' && State.set) {
      State.set('fileName', fileName);
    }

    // Show cloud save indicator
    const dot = document.querySelector('.sync-dot');
    if (dot) dot.title = 'Cloud save active';

    // Real-time relay for this cloud file (comments, cursors, notifications)
    if (typeof Realtime !== 'undefined') {
      Realtime.connect(fileId);
    }
    window.dispatchEvent(new CustomEvent('more:cloud-file-ready', { detail: { fileId, revision } }));
    _keepFileInHash(fileId);
    if (typeof moreSpine !== 'undefined' && moreSpine.rememberProject) {
      moreSpine.rememberProject(fileId, 'design');
    }
  }

  /** Compute keep file in hash. */
  function _keepFileInHash(fileId) {
    if (!fileId) return;
    const raw = (location.hash || '').replace(/^#/, '');
    const map = {};
    raw.split('&').forEach(/** Update map.part, map from raw.split. */ function (part) {
      if (!part) return;
      const eq = part.indexOf('=');
      if (eq === -1) map[part] = '';
      else map[decodeURIComponent(part.slice(0, eq))] = decodeURIComponent(part.slice(eq + 1));
    });
    if (map.file === fileId) return;
    map.file = fileId;
    const parts = ['file=' + encodeURIComponent(fileId)];
    Object.keys(map).forEach(/** Apply encodeURIComponent to this entry. */ function (k) {
      if (k === 'file') return;
      parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(map[k]));
    });
    history.replaceState(null, '', location.pathname + location.search + '#' + parts.join('&'));
  }

  /** Compute local autosave for. Returns local. */
  function _localAutosaveFor(fileId) {
    const local = (typeof UI !== 'undefined' && UI.autosaveRecord) ? UI.autosaveRecord() : null;
    if (!local || typeof CanvasPersist === 'undefined' || !CanvasPersist.snapshotHasWork(local)) return null;
    if (local.cloudFileId && String(local.cloudFileId) !== String(fileId)) return null;
    if (!local.cloudFileId && _bootHashFileId && String(_bootHashFileId) !== String(fileId)) return null;
    return local;
  }

  /** Synchronize title after open. */
  function _syncTitleAfterOpen() {
    if (typeof window.resetDocumentTitleIfEmpty === 'function') {
      window.resetDocumentTitleIfEmpty();
    }
  }

  // ── Cloud save integration ──────────────────────────────────────────────────
  // Hooks into the existing _autoSave cycle by monkey-patching
  // State.on('isDirty') — we schedule a cloud push alongside localStorage save.

  const cloudSave = {
    _fileId:  null,
    _timer:   null,
    _pending: false,

    /** Compute enable. */ enable(fileId) {
      cloudSave._fileId = fileId;
      console.log('[Bridge] Cloud save enabled →', fileId);
    },

    /** Compute disable. */ disable() {
      cloudSave._fileId = null;
      clearTimeout(cloudSave._timer);
    },

    /** Schedule the supplied value. */ schedule() {
      if (_impersonating || !cloudSave._fileId) return;
      clearTimeout(cloudSave._timer);
      cloudSave._timer = setTimeout(/** Defer api bridge work until this scheduled callback. */ () => cloudSave.push(), 5000);
    },

    /** Push the supplied value. */ async push() {
      if (_impersonating || !cloudSave._fileId || cloudSave._pending) return;
      cloudSave._pending = true;
      try {
        await API.cloudSave.push();
        console.log('[Bridge] Cloud save OK');
      } catch (err) {
        console.warn('[Bridge] Cloud save failed:', err.message);
        // Don't show toast for background saves — only on explicit Ctrl+S
      } finally {
        cloudSave._pending = false;
      }
    },

    /** Push now. */ async pushNow() {
      // Called on Ctrl+S — show feedback
      if (_impersonating) {
        _showToast('Read-only support view — not saved');
        return;
      }
      if (!cloudSave._fileId) return;
      clearTimeout(cloudSave._timer);
      try {
        const ts = await API.cloudSave.push();
        if (ts) {
          _showToast('☁ Saved to cloud');
        } else if (API.cloudSave._lastConflict) {
          _showToast('Document changed elsewhere — reload to sync');
        } else if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          _showToast('Offline — saved locally');
        } else {
          _showToast('Cloud save failed — kept locally');
        }
      } catch (err) {
        _showToast(err.message || 'Cloud save failed');
      }
    },
  };

  // ── File operations ─────────────────────────────────────────────────────────

  const NON_DESIGN_EDITORS = {
    studio: 'studio.html',
    flowmap: 'studio.html',
    photolab: 'photolab.html',
    codebridge: 'codebridge.html',
    writer: 'writer.html',
    formbuilder: 'formbuilder.html',
  };

  /** Check whether design kind. */
  function _isDesignKind(kind) {
    return !NON_DESIGN_EDITORS[kind || 'design'];
  }

  /** If this cloud file belongs to another product editor, leave app.html. */
  function _redirectAwayFromDesignCanvas(file) {
    if (!file?.id) return false;
    const kind = file.kind || 'design';
    let editor = NON_DESIGN_EDITORS[kind] || null;
    const data = file.data || {};
    if (!editor) {
      if (data.product === 'flowmap') editor = 'studio.html';
      else if (data.product === 'studio' || data.publicationMode
        || (Array.isArray(data.pages) && data.pages[0] && Array.isArray(data.pages[0].blocks))) {
        editor = 'studio.html';
      }
    }
    if (!editor) return false;
    const page = (location.pathname.split('/').pop() || '').split('?')[0];
    if (page === editor) return false;
    location.replace(editor + '#file=' + encodeURIComponent(file.id));
    return true;
  }

  /** Apply photo lab return. */
  function _applyPhotoLabReturn(fileId) {
    if (!window.PhotoLabHandoff || !fileId) return;
    const result = PhotoLabHandoff.peekResult();
    if (!result || result.returnTo !== 'design' || result.returnFile !== fileId || !result.src) return;
    PhotoLabHandoff.clearResult();
    if (result.returnKind === 'html-slot' && window.TemplateImages && TemplateImages.replaceSlot) {
      TemplateImages.replaceSlot(result.returnTarget, result.src);
      cloudSave.push();
      _showToast('Photo updated');
      return;
    }
    if (result.returnKind === 'html-src' && result.previousSrc && typeof State !== 'undefined' && State.get && State.set) {
      const html = State.get('rawPageHtml') || '';
      if (html && html.indexOf(result.previousSrc) >= 0) {
        const next = html.split(result.previousSrc).join(result.src);
        State.set('rawPageHtml', next);
        const pg = State.getActivePage && State.getActivePage();
        if (pg) pg.rawPageHtml = next;
        if (typeof Canvas !== 'undefined' && Canvas.renderAll) Canvas.renderAll();
        cloudSave.push();
        _showToast('Photo updated');
      }
      return;
    }
    if (typeof State === 'undefined' || !State.getElement || !State.updateElement) return;
    const el = State.getElement(result.returnTarget);
    if (!el || (el.type !== 'image' && el.type !== 'video')) return;
    const returnedClip = /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(result.src || '');
    const patch = { src: result.src };
    if (result.photoFile) patch.photolabFile = result.photoFile;
    if (result.poster) patch.poster = result.poster;
    const frameW = Number(result.width) || 0;
    const frameH = Number(result.height) || 0;
    if (frameW > 1 && frameH > 1) {
      const boxW = Math.max(40, Number(el.width) || frameW);
      patch.width = Math.round(boxW);
      patch.height = Math.max(40, Math.round(boxW * frameH / frameW));
      patch.imageFit = 'contain';
    }
    if (returnedClip) {
      if (el.type === 'image') patch.type = 'video';
      patch.videoPaused = false;
    }
    State.updateElement(el.id, patch);
    if (result.marks && result.marks.length && PhotoLabHandoff.marksToElements && State.addElement) {
      PhotoLabHandoff.marksToElements(el, result.marks).forEach(/** Apply State.addElement to this entry. */ function (mark) {
        State.addElement(mark);
      });
    }
    if (typeof Canvas !== 'undefined' && Canvas.renderAll) Canvas.renderAll();
    cloudSave.push();
    _showToast(returnedClip ? 'Clip updated' : 'Photo updated');
  }

  /** Load cloud file. Updates browser storage. */
  async function _loadCloudFile(fileId) {
    try {
      const { file } = await API.files.load(fileId);
      if (!file?.data && !file?.id) return false;
      if (!file?.data) return false;

      // Magazines / flows / etc. must not open as design-canvas documents
      // (that surfaces names like "Untitled magazine" on app.html).
      if (_redirectAwayFromDesignCanvas(file)) {
        try {
          localStorage.removeItem(_fileIdKey());
          localStorage.removeItem('more_cloud_file_id');
        } catch (_) { /* ignore */ }
        return true;
      }

      const data = file.data;
      const revision = file.revision != null ? Number(file.revision) : 1;
      const localCanvas = _localAutosaveFor(file.id);
      if (localCanvas && CanvasPersist.preferLocalOverCloud(localCanvas, data)) {
        // Boot already restored this file via autosave — skip a second deep loadSnapshot.
        const alreadyLive = typeof State !== 'undefined' && State.peekElements
          && Object.keys(State.peekElements()).length > 0;
        const sameFile = typeof UI !== 'undefined' && UI.autosaveRecord
          && UI.autosaveRecord().cloudFileId === file.id;
        if (!alreadyLive && !sameFile && typeof State !== 'undefined' && typeof State.loadSnapshot === 'function') {
          State.loadSnapshot(localCanvas);
          if (typeof Canvas !== 'undefined' && Canvas.renderAll) Canvas.renderAll();
          if (typeof Pages !== 'undefined' && Pages.render) Pages.render();
        }
        _updateFileUI(file.id, (localCanvas.fileName || file.name), revision);
        _keepFileInHash(file.id);
        _syncTitleAfterOpen();
        // Defer cloud push so restore frame stays interactive.
        setTimeout(/** Defer load cloud file work until this scheduled callback. */ function () { cloudSave.push(); }, 0);
        _applyPhotoLabReturn(file.id);
        return true;
      }
      if (data && !(data.moreTemplate >= 2) && data.saviorTemplate >= 2) data.moreTemplate = data.saviorTemplate;
      if (data && !data.morePendingTemplateHtml && data.saviorPendingTemplateHtml) {
        data.morePendingTemplateHtml = data.saviorPendingTemplateHtml;
      }
      const hasSavedCanvas = data.moreTemplate >= 2 && Array.isArray(data.pages) && data.pages.length
        && data.pages.some(/** Select p.elements and check object.keys.length against 0 or check whether array and check p.layer order.length against 0. */ p => (p.elements && Object.keys(p.elements).length > 0)
          || (Array.isArray(p.layerOrder) && p.layerOrder.length > 0));

      if (hasSavedCanvas && typeof State.loadSnapshot === 'function') {
        State.loadSnapshot(data);
        cloudSave._fileId = file.id;
        localStorage.setItem(_fileIdKey(), file.id);
        localStorage.setItem('more_current_file', file.id);
        _updateFileUI(file.id, file.name, revision);
        if (typeof Canvas !== 'undefined') { Canvas.renderAll(); Canvas.zoomToFit?.(); }
        if (typeof Pages !== 'undefined') Pages.render?.();
        _syncTitleAfterOpen();
        _showToast(`☁ Opened "${State.get?.('fileName') || file.name}"`);
        _applyPhotoLabReturn(file.id);
        return true;
      }

      if (data.moreTemplate >= 2 && Array.isArray(data.pages) && data.pages.length) {
        if (typeof moreHtmlImport !== 'undefined') {
          await moreHtmlImport.importBundle(data);
        } else if (typeof window.moreImportBundle === 'function') {
          await window.moreImportBundle(data);
        } else {
          window.__pendingTemplateBundle = data;
        }
        cloudSave._fileId = file.id;
        localStorage.setItem(_fileIdKey(), file.id);
        localStorage.setItem('more_current_file', file.id);
        _updateFileUI(file.id, file.name, revision);
        _syncTitleAfterOpen();
        _showToast(`☁ Opened "${State.get?.('fileName') || file.name}"`);
        _applyPhotoLabReturn(file.id);
        return true;
      }

      if (data.morePendingTemplateHtml) {
        if (typeof State !== 'undefined' && typeof State.loadSnapshot === 'function') {
          State.loadSnapshot(data);
        }
        cloudSave._fileId = file.id;
        localStorage.setItem(_fileIdKey(), file.id);
        localStorage.setItem('more_current_file', file.id);
        _updateFileUI(file.id, file.name, revision);
        if (typeof moreHtmlImport !== 'undefined') {
          await moreHtmlImport.importHtml(data.morePendingTemplateHtml);
        } else if (typeof window.moreImportPendingHtml === 'function') {
          await window.moreImportPendingHtml(data.morePendingTemplateHtml);
        } else {
          window.__pendingTemplateHtml = data.morePendingTemplateHtml;
        }
        _syncTitleAfterOpen();
        _showToast(`☁ Opened "${State.get?.('fileName') || file.name}"`);
        _applyPhotoLabReturn(file.id);
        return true;
      }

      if (typeof State !== 'undefined' && typeof State.loadSnapshot === 'function') {
        State.loadSnapshot(file.data);
      }

      _updateFileUI(file.id, file.name, revision);
      _syncTitleAfterOpen();
      _showToast(`☁ Opened "${State.get?.('fileName') || file.name}"`);
      _applyPhotoLabReturn(file.id);
      return true;
    } catch (err) {
      console.warn('[Bridge] Could not load cloud file:', err.message);
      return false;
    }
  }

  /** Compute room from hash. Returns the value selected by the condition. */
  function _roomFromHash() {
    const m = String(location.hash || '').match(/[#&]room=([a-z0-9]+)/i);
    return m ? m[1] : null;
  }

  /** Clear file hash keep room. */
  function _clearFileHashKeepRoom() {
    const room = _roomFromHash();
    const next = location.pathname + location.search + (room ? '#room=' + room : '');
    history.replaceState(null, '', next);
  }

  /** Ensure cloud file. Updates browser storage. */
  async function _ensureCloudFile() {
    // Never create or load a cloud file until the local canvas has been restored.
    // Otherwise an empty boot snapshot overwrites the work a hard refresh should keep.
    if (typeof UI !== 'undefined' && UI.whenRestored) {
      try { await UI.whenRestored(); } catch (_) {}
    }

    // Priority 1: file ID from boot hash (captured before Sync rewrote #room=)
    // or still present in the live hash — e.g. app.html#file=<id> (dashboard / Library Use)
    const hashMatch = location.hash.match(/[#&]file=([a-zA-Z0-9-]+)/);
    const hashFileId = hashMatch ? hashMatch[1] : _bootHashFileId;
    if (hashFileId) {
      const loaded = await _loadCloudFile(hashFileId);
      if (loaded) {
        const page = (location.pathname.split('/').pop() || '').split('?')[0];
        if (page === 'app.html' || page === 'app') {
          localStorage.setItem(_fileIdKey(), hashFileId);
          _keepFileInHash(hashFileId);
        }
        return;
      }
    }

    // Priority 2: per-user stored file ID (check per-user key first, then legacy generic key)
    const savedFileId = localStorage.getItem(_fileIdKey()) || localStorage.getItem('more_cloud_file_id') || localStorage.getItem('more_current_file');
    if (savedFileId) {
      const loaded = await _loadCloudFile(savedFileId);
      if (loaded) return;
      // File didn't load (wrong user or deleted) — clear stale IDs
      localStorage.removeItem(_fileIdKey());
      localStorage.removeItem('more_cloud_file_id');
      localStorage.removeItem('more_current_file');
    }

    if (_impersonating) return;

    // No design file — create one from whatever is on canvas
    try {
      const name = State?.get?.('fileName') || 'Untitled';
      // Avoid carrying Studio defaults into a new design file
      const safeName = /magazine|edition|newsletter|newspaper/i.test(name) ? 'Untitled' : name;
      const { file } = await API.files.create(safeName, null);
      _updateFileUI(file.id, file.name, file.revision != null ? file.revision : 1);
      // Immediately push current canvas up
      await cloudSave.push();
      _showToast('☁ File created in cloud');
    } catch (err) {
      if (err.status === 403 || (err.message && err.message.includes('Free plan allows'))) {
        try {
          const { files } = await API.files.list();
          const list = (files || []).filter(/** Check whether design kind. */ function (f) {
            return _isDesignKind(f.kind);
          }).slice().sort(/** Compute locale compare. */ function (a, b) {
            return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));
          });
          if (list.length) {
            const loaded = await _loadCloudFile(list[0].id);
            if (loaded) {
              _showToast('Opened your latest project (free plan: 3 project max)');
              return;
            }
          }
        } catch (_) { /* fall through */ }
        _showToast('Project limit reached — delete a project or upgrade to create more', true);
      } else {
        console.warn('[Bridge] Could not create cloud file:', err.message);
      }
    }
  }

  // ── Auth modal ──────────────────────────────────────────────────────────────

  /** Show auth modal. */
  function _showAuthModal() {
    // Create a lightweight modal if one doesn't exist already
    if (document.getElementById('more-auth-modal')) return;

    const modal = document.createElement('div');
    modal.id    = 'more-auth-modal';
    modal.style.cssText = `
      position:fixed;inset:0;z-index:9999;
      background:rgba(0,0,0,0.55);backdrop-filter:blur(4px);
      display:flex;align-items:center;justify-content:center;
    `;

    modal.innerHTML = `
      <div style="background:#1e1e2e;border:1px solid #333;border-radius:12px;padding:36px 32px;
                  width:360px;text-align:center;font-family:system-ui,sans-serif;color:#fff;">
        <div style="font-size:28px;margin-bottom:8px;">✦</div>
        <h2 style="margin:0 0 6px;font-size:20px;font-weight:600;">Sign in to more</h2>
        <p style="color:#aaa;font-size:14px;margin:0 0 24px;">Enter your email to get a magic link</p>

        <input id="auth-email-input" type="email" placeholder="you@example.com"
          style="width:100%;box-sizing:border-box;padding:10px 14px;border-radius:8px;
                 border:1px solid #444;background:#111;color:#fff;font-size:14px;margin-bottom:12px;" />

        <button id="auth-magic-btn"
          style="width:100%;padding:11px;border-radius:8px;border:none;
                 background:#4F8EF7;color:#fff;font-size:14px;font-weight:600;cursor:pointer;
                 margin-bottom:12px;">
          Send magic link
        </button>

        <div id="auth-google-row" style="margin-bottom:12px;">
          <button id="auth-google-btn"
            style="width:100%;padding:10px;border-radius:8px;border:1px solid #444;
                   background:#222;color:#fff;font-size:14px;cursor:pointer;">
            Continue with Google
          </button>
        </div>

        <p id="auth-msg" style="font-size:13px;color:#aaa;margin:0;min-height:18px;"></p>

        <p style="font-size:12px;color:#555;margin:20px 0 0;">
          You can also use more offline — your work is saved locally.
          <br><a id="auth-skip" href="#" style="color:#4F8EF7;">Continue without signing in</a>
        </p>
      </div>
    `;

    document.body.appendChild(modal);

    const emailInput = modal.querySelector('#auth-email-input');
    const magicBtn   = modal.querySelector('#auth-magic-btn');
    const googleBtn  = modal.querySelector('#auth-google-btn');
    const msgEl      = modal.querySelector('#auth-msg');
    const skipLink   = modal.querySelector('#auth-skip');

    magicBtn.addEventListener('click', /** Handle click for magicBtn; run API.auth.requestMagicLink. */ async () => {
      const email = emailInput.value.trim();
      if (!email) return;
      magicBtn.disabled    = true;
      magicBtn.textContent = 'Sending…';
      try {
        await API.auth.requestMagicLink(email);
        msgEl.style.color = '#4F8EF7';
        msgEl.textContent = '✓ Check your email for the sign-in link';
        magicBtn.textContent = 'Sent!';
      } catch (err) {
        msgEl.style.color    = '#f87171';
        msgEl.textContent    = err.message || 'Failed to send link';
        magicBtn.disabled    = false;
        magicBtn.textContent = 'Send magic link';
      }
    });

    emailInput.addEventListener('keydown', /** Handle keydown for emailInput; run magicBtn.click. */ e => {
      if (e.key === 'Enter') magicBtn.click();
    });

    googleBtn.addEventListener('click', /** Handle click for googleBtn; run API.auth.googleSignIn. */ () => API.auth.googleSignIn());

    skipLink.addEventListener('click', /** Handle click for skipLink; run e.preventDefault and modal.remove. */ e => {
      e.preventDefault();
      modal.remove();
      _showToast('Working offline — changes saved locally only');
    });
  }

  // ── Hook into existing save cycle ───────────────────────────────────────────

  /** Compute hook save cycle. */
  function _hookSaveCycle() {
    if (typeof State === 'undefined') return;

    // When State goes dirty — schedule a cloud push alongside the existing localStorage save
    State.on('isDirty', /** Handle isDirty for State; run cloudSave.schedule. */ dirty => {
      if (dirty && cloudSave._fileId) { API.cloudSave.markUnsaved?.(); cloudSave.schedule(); }
    });

    // Intercept Ctrl+S to also push to cloud
    document.addEventListener('keydown', /** Handle keydown for document; run cloudSave.pushNow. */ async e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's' && !e.shiftKey) {
        // existing handler still fires (saves to localStorage + shows toast)
        // we additionally push to cloud
        await cloudSave.pushNow();
      }
    }, true); // capture phase so we run alongside existing handler
  }

  // ── Expose logout ───────────────────────────────────────────────────────────

  /** Compute logout. */
  async function logout() {
    try { await API.auth.logout(); } catch (_) {}
    if (typeof Realtime !== 'undefined') Realtime.disconnect();
    if (typeof moreAuthBypass !== 'undefined' && moreAuthBypass.signOut) moreAuthBypass.signOut();
    _clearToken();
    cloudSave.disable();
    _showToast('Signed out');
    document.querySelectorAll('[data-requires-auth]').forEach(/** Apply el.classList.add to this entry. */ el => el.classList.add('hidden'));
    document.querySelectorAll('[data-hide-when-auth]').forEach(/** Apply el.classList.remove to this entry. */ el => el.classList.remove('hidden'));
    _showAuthModal();
  }

  // ── Notifications (WebSocket push from backend) ─────────────────────────────

  /** Connect notifications. */
  function _wireNotifications() {
    if (typeof Realtime === 'undefined' || typeof API === 'undefined') return;

    Realtime.on('notification:new', /** Handle notification:new for Realtime; run String and _showToast. */ (msg) => {
      const n = msg.notification;
      if (!n) return;
      let body = '';
      try {
        const p = typeof n.payload === 'string' ? JSON.parse(n.payload) : n.payload;
        body = p?.text || p?.message || p?.from || '';
      } catch (_) {
        body = String(n.payload || '');
      }
      const label = n.type ? n.type.replace(/_/g, ' ') : 'Notification';
      _showToast(`🔔 ${label}${body ? ': ' + body : ''}`.slice(0, 140));
    });
  }

  // ── Boot ────────────────────────────────────────────────────────────────────

  /** Initialize the supplied value. */
  async function init() {
    API.init({ base: BACKEND_URL });

    _impersonating = _isImpersonateMode();

    // 1. Check for magic link token in URL
    _consumeUrlToken();

    // 2. Load stored token
    _loadToken();

    // 3. Verify session with backend
    try {
      const { user } = await API.auth.me();
      _user = user;
      _updateUserUI(user);
      if (_impersonating) _showImpersonateBanner(user);
      console.log('[Bridge] Signed in as', user.email, _impersonating ? '(impersonate)' : '');

      // BUG FIX: Remove any auth modal that may have appeared during the
      // async auth.me() call (race between interval check and session verify)
      const existingModal = document.getElementById('more-auth-modal');
      if (existingModal) existingModal.remove();

      // 4. Init cloud save + load/create cloud file
      API.cloudSave.init = /** Compute api.cloud save.init. */ (fileId, revision) => {
        cloudSave.enable(fileId);
        clearTimeout(API.cloudSave._timer); API.cloudSave._generation++; API.cloudSave._needsSave=false;
        API.cloudSave._lastConflict = null; API.cloudSave._retryCount = 0;
        API.cloudSave._fileId  = fileId;
        API.cloudSave._enabled = true;
        API.cloudSave._revision = revision != null ? Number(revision) : null;
      };

      // Wait for app to finish booting then hook save + load file
      // DOMContentLoaded already fired by now — we wait one tick for State to be ready
      setTimeout(/** Defer _hookSaveCycle and _ensureCloudFile until this scheduled callback. */ async () => {
        _hookSaveCycle();
        await _ensureCloudFile();
        _wireNotifications();
      }, 200);

    } catch (err) {
      const hasUrlToken    = new URLSearchParams(window.location.search).get('auth_token');
      const hasStoredToken = !!localStorage.getItem(TOKEN_KEY);
      const isAuthError    = err && (err.status === 401 || err.status === 403);
      const isNetworkError = !err.status || err.name === 'TypeError' || err.name === 'NetworkError' || err.name === 'AbortError';

      if (hasUrlToken) {
        // Token in URL -- verify.html will handle it
        console.log('[Bridge] auth_token in URL -- deferring to verify flow');

      } else if (isNetworkError && hasStoredToken) {
        // Network blip / cold start / CORS on first load -- token is likely still valid.
        // Do NOT clear the token or show the modal. Retry once after 2s.
        console.warn('[Bridge] auth.me() network error -- token present, retrying in 2s');
        setTimeout(/** Defer API.auth.me and _updateUserUI until this scheduled callback. */ async () => {
          if (_user) return; // already recovered elsewhere
          try {
            const { user } = await API.auth.me();
            _user = user;
            _updateUserUI(user);
            console.log('[Bridge] Retry auth OK --', user.email);
            const existingModal = document.getElementById('more-auth-modal');
            if (existingModal) existingModal.remove();
            setTimeout(/** Defer _hookSaveCycle and _ensureCloudFile until this scheduled callback. */ async () => { _hookSaveCycle(); await _ensureCloudFile(); _wireNotifications(); }, 100);
          } catch (retryErr) {
            if (retryErr && (retryErr.status === 401 || retryErr.status === 403)) {
              console.log('[Bridge] Retry 401/403 -- token expired, showing auth modal');
              _clearToken();
              setTimeout(/** Defer _showAuthModal until this scheduled callback. */ () => _showAuthModal(), 300);
            } else {
              // Still a network error -- stay offline, keep token, don't sign out
              console.warn('[Bridge] Retry still failing -- offline mode, token preserved');
            }
          }
        }, 2000);

      } else if (isAuthError && err.message && /suspend/i.test(String(err.message))) {
        _showToast('Your account has been suspended. Contact support.', true);

      } else if (isAuthError) {
        // Confirmed 401/403 -- token genuinely invalid/expired
        console.log('[Bridge] Confirmed', err.status, '-- clearing token');
        _clearToken();
        setTimeout(/** Defer _showAuthModal until this scheduled callback. */ () => _showAuthModal(), 500);

      } else if (!hasStoredToken) {
        // No token at all -- show sign-in prompt
        setTimeout(/** Defer _showAuthModal until this scheduled callback. */ () => _showAuthModal(), 500);

      } else {
        // Unknown error with a stored token -- preserve token, stay offline
        console.warn('[Bridge] Unexpected auth.me() error -- preserving token:', err && err.message);
      }
    }

    _ready = true;
  }

  return {
    init,
    logout,
    cloudSave,
    /** Compute user. Returns user. */ get user()   { return _user; },
    /** Compute file id. Returns file id. */ get fileId() { return _fileId; },
    /** Compute ready. Returns ready. */ get ready()  { return _ready; },

    // Expose for topbar / menu integration
    openFile: /** Open file. */ async (fileId) => {
      const loaded = await _loadCloudFile(fileId);
      if (!loaded) _showToast('Could not open file', 4000);
    },
    attachFile: /** Attach file. Returns the result of _updateFileUI. */ (fileId, fileName, revision) => _updateFileUI(fileId, fileName, revision),
    saveNow: /** Save now. Returns the result of cloudSave.pushNow. */ () => cloudSave.pushNow(),
  };

})();

// Boot as soon as DOM is ready — before app.js runs its DOMContentLoaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', /** Handle DOMContentLoaded for document; run ApiBridge.init. */ () => ApiBridge.init());
} else {
  ApiBridge.init();
}

if (typeof window !== 'undefined') {
  window.ApiBridge = ApiBridge;
  window.__bridge  = ApiBridge;
}