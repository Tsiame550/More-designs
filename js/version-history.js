/**
 * version-history.js — more Design Tool
 *
 * File version history panel.
 * Shows all saved versions (auto + named), lets the user restore or preview any.
 * Connects to the existing API endpoints in more-api-client.js:
 *   moreAPI.versions.list(fileId)
 *   moreAPI.versions.save(fileId, label)
 *   moreAPI.versions.restore(fileId, versionId)
 *   moreAPI.versions.delete(fileId, versionId)
 *
 * Offline fallback: When no API is available (local session), version history
 * is backed by localStorage snapshots, so it works without a server.
 *
 * Features:
 *   - List all versions (newest first) with timestamp + label + author
 *   - "Save named version" button — lets user tag a milestone
 *   - Restore a version (with confirmation to avoid accidental data loss)
 *   - Preview what a version's state looks like (JSON summary)
 *   - Delete a version
 *   - Auto-saves are distinguished from manual saves with a badge
 *
 * Public API:
 *   VersionHistory.open()   — open the panel
 *   VersionHistory.close()  — close it
 *   VersionHistory.snapshot(label?) — save a named snapshot (can be called on Ctrl+S)
 *
 * Integration:
 *   1. Add this file to app.html before </body>
 *   2. In ui.js File menu add:
 *        { label: 'Version history', shortcut: '', action: () => VersionHistory.open() }
 *   3. Call VersionHistory.snapshot() from the autosave routine to persist local snapshots.
 */

const VersionHistory = (/** Initialize the version history module in its private scope. */ () => {

  // ─────────────────────────────────────────────
  // Local snapshot store (offline fallback)
  // ─────────────────────────────────────────────

  const LOCAL_KEY     = 'more_version_history';
  const MAX_LOCAL     = 30;  // keep last 30 auto-saves in localStorage

  /** Load local. Returns an array. */
  function _loadLocal() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]'); }
    catch { return []; }
  }

  /** Save local. Updates browser storage. */
  function _saveLocal(versions) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(versions.slice(0, MAX_LOCAL))); }
    catch { /* storage full — silently ignore */ }
  }

  /** Add local snapshot. Returns entry. */
  function _addLocalSnapshot(label, isAuto = false) {
    if (typeof State === 'undefined') return null;

    const elements = State.peekElements();
    const elementCount = Object.keys(elements).length;
    const pages = State.getPages?.() || [];

    const entry = {
      id:        'local-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      label:     label || (isAuto ? 'Auto-save' : 'Manual save'),
      isAuto,
      createdAt: new Date().toISOString(),
      elementCount,
      pageCount:  pages.length || 1,
      // Compact snapshot — enough to restore positions + labels
      snapshot: JSON.stringify({
        elements,
        layerOrder: State.getLayerOrder?.() || [],
        pages,
        protoLinks: State.getProtoLinks?.() || [],
        tokens: State.get('tokens'),
        variables: State.get('variables'),
        frameWidth:  State.get('frameWidth'),
        frameHeight: State.get('frameHeight'),
      }),
    };

    const versions = [entry, ..._loadLocal()];
    _saveLocal(versions);
    return entry;
  }

  // ─────────────────────────────────────────────
  // API helpers
  // ─────────────────────────────────────────────

  /** Read file id. Returns the value selected by the condition. */
  function _getFileId() {
    if (typeof ApiBridge !== 'undefined' && ApiBridge.fileId) return ApiBridge.fileId;
    const params = new URLSearchParams(window.location.search);
    const q = params.get('file');
    if (q) return q;
    const hash = window.location.hash;
    const m = hash.match(/[?&]?file=([^&]+)/);
    return m ? m[1] : null;
  }

  /** Compute api client. Returns the value selected by the condition. */
  function _apiClient() {
    return (typeof API !== 'undefined') ? API : (typeof moreAPI !== 'undefined' ? moreAPI : null);
  }

  /** Check whether api. */
  function _hasAPI() {
    const client = _apiClient();
    return !!(client && client.versions);
  }

  /** Fetch versions. Returns the result of _loadLocal. */
  async function _fetchVersions() {
    const fileId = _getFileId();
    const api    = _apiClient();
    if (_hasAPI() && fileId) {
      try {
        const res = await api.versions.list(fileId);
        // Server versions are authoritative; merge with local-only ones not on server
        return res.versions || res || [];
      } catch {
        // Fall through to local
      }
    }
    return _loadLocal();
  }

  /** Restore version. */
  async function _restoreVersion(version) {
    // Server restore
    const fileId = _getFileId();
    const api    = _apiClient();
    if (_hasAPI() && fileId && !version.id.startsWith('local-')) {
      try {
        const data = await api.versions.restore(fileId, version.id);
        if (data) {
          if (typeof UI !== 'undefined' && UI.loadSnapshot) {
            UI.loadSnapshot(data);
          }
          return true;
        }
      } catch { /* fall through */ }
    }

    // Local restore from snapshot JSON
    if (version.snapshot && typeof State !== 'undefined') {
      try {
        const snap = JSON.parse(version.snapshot);
        _addLocalSnapshot('Before restore: ' + version.label, true);
        State.loadSnapshot(snap);
        if (typeof Canvas !== 'undefined' && Canvas.renderAll) Canvas.renderAll();
        if (typeof Panel !== 'undefined' && Panel.rebuildLayers) Panel.rebuildLayers();
        if (typeof UI !== 'undefined' && UI.showToast) {
          UI.showToast('Restored: ' + version.label);
        }
        return true;
      } catch (e) {
        console.error('[VersionHistory] Restore failed:', e);
      }
    }
    return false;
  }

  /** Delete version. */
  async function _deleteVersion(version) {
    const fileId = _getFileId();
    const api    = _apiClient();
    if (_hasAPI() && fileId && !version.id.startsWith('local-')) {
      try { await api.versions.delete(fileId, version.id); } catch { /* ignore */ }
    }
    // Also remove from local store
    const local = _loadLocal().filter(/** Exclude matching v.id and version.id. */ v => v.id !== version.id);
    _saveLocal(local);
  }

  // ─────────────────────────────────────────────
  // Format helpers
  // ─────────────────────────────────────────────

  /** Compute relative time. Returns the result of d.toLocaleDateString. */
  function _relativeTime(iso) {
    const d = new Date(iso);
    const now = Date.now();
    const sec = Math.floor((now - d) / 1000);
    if (sec < 60)   return 'just now';
    if (sec < 3600) return Math.floor(sec / 60) + 'm ago';
    if (sec < 86400) return Math.floor(sec / 3600) + 'h ago';
    if (sec < 604800) return Math.floor(sec / 86400) + 'd ago';
    return d.toLocaleDateString();
  }

  /** Format date. Returns iso. */
  function _formatDate(iso) {
    try {
      return new Date(iso).toLocaleString(undefined, {
        month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit',
      });
    } catch { return iso; }
  }

  // ─────────────────────────────────────────────
  // Panel state
  // ─────────────────────────────────────────────

  let _panel    = null;
  let _versions = [];
  let _loading  = false;

  // ─────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────

  /** Render version list. */
  function _renderVersionList() {
    const list = document.getElementById('vh-list');
    if (!list) return;

    if (_loading) {
      list.innerHTML = `<div style="padding:24px;text-align:center;color:var(--color-text-tertiary,#9CA3AF);font-size:12px;">
        <div style="margin-bottom:8px;">⏳ Loading versions…</div>
      </div>`;
      return;
    }

    if (!_versions.length) {
      list.innerHTML = `<div style="padding:24px;text-align:center;">
        <div style="font-size:28px;margin-bottom:8px;">📭</div>
        <div style="font-size:12px;color:var(--color-text-secondary,#6B7280);line-height:1.6;">
          No saved versions yet.<br>
          Click <strong>Save Version</strong> to create a named checkpoint.
        </div>
      </div>`;
      return;
    }

    list.innerHTML = _versions.map(/** Build the formatted text. */ (v, i) => {
      const isFirst = i === 0;
      return `
        <div class="vh-row" data-id="${v.id}"
          style="
            padding:12px 16px;
            border-bottom:1px solid var(--color-border,#E5E7EB);
            display:flex;align-items:flex-start;gap:10px;
            transition:background 100ms;
          ">
          <!-- Icon -->
          <div style="
            width:32px;height:32px;border-radius:8px;flex-shrink:0;
            background:${v.isAuto ? 'var(--color-surface-2,#F3F4F6)' : 'var(--color-accent-light,#EFF6FF)'};
            display:flex;align-items:center;justify-content:center;
            font-size:14px;margin-top:1px;
          ">${v.isAuto ? '⚙️' : '🏷️'}</div>

          <!-- Info -->
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span style="font-size:12px;font-weight:600;color:var(--color-text-primary,#111827);">${_esc(v.label)}</span>
              ${isFirst ? `<span style="font-size:9px;padding:1px 6px;border-radius:3px;background:#D1FAE5;color:#065F46;font-weight:700;">LATEST</span>` : ''}
              ${v.isAuto ? `<span style="font-size:9px;padding:1px 6px;border-radius:3px;background:var(--color-surface-2,#F3F4F6);color:var(--color-text-tertiary,#9CA3AF);font-weight:600;">AUTO</span>` : ''}
            </div>
            <div style="display:flex;align-items:center;gap:8px;margin-top:2px;flex-wrap:wrap;">
              <span title="${_esc(v.createdAt)}" style="font-size:11px;color:var(--color-text-secondary,#6B7280);">${_relativeTime(v.createdAt)}</span>
              <span style="font-size:11px;color:var(--color-text-tertiary,#9CA3AF);">·</span>
              <span style="font-size:11px;color:var(--color-text-tertiary,#9CA3AF);">${_formatDate(v.createdAt)}</span>
              ${v.elementCount != null ? `<span style="font-size:10px;color:var(--color-text-tertiary,#9CA3AF);">· ${v.elementCount} elements</span>` : ''}
              ${v.authorName ? `<span style="font-size:10px;color:var(--color-text-tertiary,#9CA3AF);">· ${_esc(v.authorName)}</span>` : ''}
            </div>
          </div>

          <!-- Actions -->
          <div style="display:flex;gap:4px;flex-shrink:0;align-items:center;">
            <button class="vh-restore-btn" data-id="${v.id}"
              title="Restore this version"
              style="
                padding:4px 10px;border-radius:6px;
                border:1px solid var(--color-border,#E5E7EB);
                background:var(--color-surface,#fff);
                font-size:11px;font-weight:600;cursor:pointer;
                color:var(--color-accent,#1A56DB);
              ">Restore</button>
            <button class="vh-compare-btn" data-id="${v.id}"
              title="Compare with current canvas"
              style="
                padding:4px 8px;border-radius:6px;
                border:1px solid var(--color-border,#E5E7EB);
                background:var(--color-surface-2,#F9FAFB);
                font-size:11px;font-weight:600;cursor:pointer;
                color:var(--color-text-secondary,#6B7280);
              ">Compare</button>
            <button class="vh-delete-btn" data-id="${v.id}"
              title="Delete this version"
              style="
                padding:4px 6px;border-radius:6px;
                border:1px solid var(--color-border,#E5E7EB);
                background:none;cursor:pointer;
                color:var(--color-text-tertiary,#9CA3AF);
                font-size:12px;line-height:1;
              ">🗑</button>
          </div>
        </div>
      `;
    }).join('');

    // Bind buttons
    list.querySelectorAll('.vh-restore-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run _versions.find and MoreDialog.confirm. */ async () => {
        const v = _versions.find(/** Match v.id to btn.dataset.id. */ v => v.id === btn.dataset.id);
        if (!v) return;
        const confirmed = await MoreDialog.confirm(`Restore "${v.label}"?\n\nYour current canvas will be replaced. A safety snapshot is created automatically.`);
        if (!confirmed) return;
        btn.disabled = true;
        btn.textContent = '…';
        await _restoreVersion(v);
        btn.textContent = 'Restored ✓';
        setTimeout(/** Defer close until this scheduled callback. */ () => close(), 1200);
      });
    });

    list.querySelectorAll('.vh-delete-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run _versions.find and MoreDialog.confirm. */ async () => {
        const v = _versions.find(/** Match v.id to btn.dataset.id. */ v => v.id === btn.dataset.id);
        if (!v) return;
        if (!await MoreDialog.confirm(`Delete version "${v.label}"? This cannot be undone.`)) return;
        await _deleteVersion(v);
        _versions = _versions.filter(/** Exclude matching ver.id and v.id. */ ver => ver.id !== v.id);
        _renderVersionList();
      });
    });

    list.querySelectorAll('.vh-compare-btn').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run _versions.find and CanvasFeatures.showVersionDiff. */ async () => {
        const v = _versions.find(/** Match ver.id to btn.dataset.id. */ ver => ver.id === btn.dataset.id);
        if (!v) return;
        if (typeof CanvasFeatures !== 'undefined' && CanvasFeatures.showVersionDiff) {
          CanvasFeatures.showVersionDiff(v);
        } else {
          await MoreDialog.alert('Compare not available');
        }
      });
    });
  }

  // ─────────────────────────────────────────────
  // Open / close
  // ─────────────────────────────────────────────

  /** Open the supplied value. */
  async function open() {
    if (typeof PlanGate !== 'undefined') {
      const ok = await PlanGate.require('version_history');
      if (!ok) return;
    }

    if (_panel) { close(); return; }

    _panel = document.createElement('div');
    _panel.id = 'vh-panel';
    _panel.style.cssText = `
      position:fixed;
      top:0;right:0;bottom:0;
      width:320px;
      z-index:9800;
      background:var(--color-surface,#fff);
      border-left:1px solid var(--color-border,#E5E7EB);
      box-shadow:-8px 0 32px rgba(0,0,0,0.1);
      display:flex;flex-direction:column;
      font-family:var(--font-sans,system-ui,sans-serif);
      animation: vh-slide-in 200ms cubic-bezier(.22,1,.36,1) both;
    `;

    // Inject animation styles
    if (!document.getElementById('vh-styles')) {
      const style = document.createElement('style');
      style.id = 'vh-styles';
      style.textContent = `
        @keyframes vh-slide-in {
          from { transform:translateX(100%); }
          to   { transform:translateX(0); }
        }
      `;
      document.head.appendChild(style);
    }

    _panel.innerHTML = `
      <!-- Header -->
      <div style="
        padding:16px;border-bottom:1px solid var(--color-border,#E5E7EB);
        flex-shrink:0;
      ">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">
          <div style="
            width:32px;height:32px;border-radius:8px;
            background:var(--color-accent-light,#EFF6FF);
            display:flex;align-items:center;justify-content:center;font-size:16px;
          ">📜</div>
          <div style="flex:1;">
            <h2 style="margin:0;font-size:14px;font-weight:700;color:var(--color-text-primary,#111827);">Version History</h2>
            <p style="margin:2px 0 0;font-size:11px;color:var(--color-text-secondary,#6B7280);">Restore any saved checkpoint</p>
          </div>
          <button id="vh-close" style="background:none;border:none;cursor:pointer;color:var(--color-text-tertiary,#9CA3AF);padding:4px;border-radius:6px;display:flex;align-items:center;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <!-- Save version CTA -->
        <div style="display:flex;gap:8px;">
          <input id="vh-label-input" type="text" placeholder="Name this version… (optional)"
            style="
              flex:1;padding:7px 10px;
              border:1px solid var(--color-border,#E5E7EB);
              border-radius:7px;font-size:12px;font-family:inherit;
              background:var(--color-surface-2,#F9FAFB);
              color:var(--color-text-primary,#111827);
              outline:none;
            " />
          <button id="vh-save-btn" style="
            padding:7px 12px;border-radius:7px;border:none;
            background:var(--color-accent,#1A56DB);color:#fff;
            font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;
          ">Save Version</button>
        </div>
      </div>

      <!-- Version list -->
      <div id="vh-list" style="flex:1;overflow-y:auto;"></div>

      <!-- Footer -->
      <div style="
        padding:10px 16px;border-top:1px solid var(--color-border,#E5E7EB);
        font-size:10px;color:var(--color-text-tertiary,#9CA3AF);
        flex-shrink:0;text-align:center;
      ">
        ${_hasAPI() ? 'Versions stored on server' : 'Versions stored locally (enable sync for cloud storage)'}
        · Up to ${MAX_LOCAL} versions kept
      </div>
    `;

    document.body.appendChild(_panel);

    // ── Wire close / save ──
    document.getElementById('vh-close').addEventListener('click', close);

    const labelInput = document.getElementById('vh-label-input');
    labelInput.addEventListener('keydown', /** Handle keydown for labelInput; run document.getElementById.click and document.getElementById. */ e => {
      if (e.key === 'Enter') document.getElementById('vh-save-btn').click();
      if (e.key === 'Escape') close();
    });

    document.getElementById('vh-save-btn').addEventListener('click', /** Handle click for document.getElementById; run snapshot and _renderVersionList. */ async () => {
      const label = labelInput.value.trim() || 'Manual checkpoint';
      labelInput.value = '';
      await snapshot(label);
      // Reload list
      _loading = true;
      _renderVersionList();
      _versions = await _fetchVersions();
      _loading = false;
      _renderVersionList();
    });

    // Load versions
    _loading = true;
    _renderVersionList();
    _versions = await _fetchVersions();
    _loading = false;
    _renderVersionList();

    // Escape key
    _panel._escHandler = /** Compute panel. esc handler. */ (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', _panel._escHandler);
  }

  /** Close the supplied value. */
  function close() {
    if (!_panel) return;
    if (_panel._escHandler) document.removeEventListener('keydown', _panel._escHandler);
    _panel.remove();
    _panel = null;
  }

  // ─────────────────────────────────────────────
  // Public: snapshot
  // ─────────────────────────────────────────────

  /** Capture label and input. */
  async function snapshot(label, isAuto = false) {
    const fileId = _getFileId();
    const api    = _apiClient();
    if (_hasAPI() && fileId && !isAuto) {
      try {
        await api.versions.save(fileId, label || 'Manual checkpoint');
        return;
      } catch { /* fall through to local */ }
    }
    _addLocalSnapshot(label, isAuto);
  }

  // ─────────────────────────────────────────────
  // Helpers
  // ─────────────────────────────────────────────

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function _esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // ─────────────────────────────────────────────
  // Init: hook into autosave
  // ─────────────────────────────────────────────

  /** Initialize the supplied value. */
  function init() {
    // Intercept Ctrl+Alt+S for quick named save
    document.addEventListener('keydown', /** Handle keydown for document; run e.preventDefault and open. */ e => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (!e.altKey) return;
      if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        open();
      }
    });
  }

  return { open, close, snapshot, init };

})();

globalThis.VersionHistory = VersionHistory;