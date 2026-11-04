// @ts-nocheck
/**
 * plugin-marketplace.js — more Plugin Marketplace
 *
 * Fetches the plugin registry from a remote JSON endpoint, then renders
 * a browseable, searchable grid with one-click install/update.
 *
 * Registry endpoint: REGISTRY_URL (configure below)
 * Expected response: { plugins: RegistryEntry[] }
 *
 * RegistryEntry shape:
 *   id            string    — reverse-domain stable id, e.g. "com.acme.my-plugin"
 *   name          string
 *   description   string
 *   author        string
 *   version       string    — semver, e.g. "1.2.0"
 *   category      string    — one of the CATEGORIES ids
 *   tags          string[]
 *   url           string    — HTTPS URL to the plugin .js file (fetched at install time)
 *   permissions   string[]  — optional, defaults to ['read','write','ui']
 *   allowedDomains string[] — required when permissions includes 'network'
 *
 * Public API (window.PluginMarketplace):
 *   PluginMarketplace.init()        — wire up tab UI, kick off registry fetch
 *   PluginMarketplace.getRegistry() — return currently loaded registry array
 *   PluginMarketplace.search(q)     — filter + re-render, return matches
 *   PluginMarketplace.render()      — re-render the marketplace grid
 *   PluginMarketplace.refresh()     — re-fetch registry from server
 */

const PluginMarketplace = (/** Initialize the plugin marketplace module in its private scope. */ () => {

  // ── Registry endpoint ─────────────────────────────────────────────────────
  // Resolved against the same API_BASE the rest of the app uses.
  const REGISTRY_URL = (/** Initialize the plugin marketplace module in its private scope. */ () => {
    const base = (typeof API_BASE !== 'undefined' && API_BASE)
      ? API_BASE
      : window.location.origin;
    return base.replace(/\/$/, '') + '/plugins/registry.json';
  })();

  // Memory cache TTL — re-fetches at most once per 5 minutes
  const CACHE_TTL_MS = 5 * 60 * 1000;

  // ── Categories ────────────────────────────────────────────────────────────

  const CATEGORIES = [
    { id: 'all',        label: 'All Plugins'    },
    { id: 'layout',     label: 'Layout & Grid'  },
    { id: 'typography', label: 'Typography'      },
    { id: 'color',      label: 'Color & Style'   },
    { id: 'content',    label: 'Content & Data'  },
    { id: 'export',     label: 'Export & Dev'    },
    { id: 'utilities',  label: 'Utilities'       },
    { id: 'ai',         label: 'AI-Powered'      },
  ];

  // ── Registry state ────────────────────────────────────────────────────────
  // Populated by _fetchRegistry(). Never hardcode plugins here.

  let _registry      = [];   // RegistryEntry[]
  let _fetchedAt     = 0;    // timestamp of last successful fetch
  let _fetchState    = 'idle'; // 'idle' | 'loading' | 'ok' | 'error'
  let _fetchError    = '';

  // ── UI state ──────────────────────────────────────────────────────────────

  let _activeCategory = 'all';
  let _searchQuery    = '';
  let _installing     = new Set(); // registryIds currently being installed

  // ── Helpers ───────────────────────────────────────────────────────────────

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function _esc(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  /** Compute filtered. Returns a derived array. */
  function _filtered() {
    return _registry.filter(/** Reuse cat ok and reuse text ok. */ p => {
      const catOk  = _activeCategory === 'all' || p.category === _activeCategory;
      const q      = _searchQuery.toLowerCase();
      const textOk = !q
        || p.name.toLowerCase().includes(q)
        || (p.description || '').toLowerCase().includes(q)
        || (p.tags || []).some(/** Check membership in t.to lower case. */ t => t.toLowerCase().includes(q))
        || (p.author || '').toLowerCase().includes(q);
      return catOk && textOk;
    });
  }

  /** Compute install state. */
  function _installState(entry) {
    if (typeof Plugins === 'undefined') return 'not-installed';
    if (!Plugins.isInstalled(entry.id)) return 'not-installed';
    const installedVer = Plugins.getInstalledVersion(entry.id);
    if (installedVer && installedVer !== entry.version) return 'update-available';
    return 'installed';
  }

  // ── Remote fetch ──────────────────────────────────────────────────────────

  /** Fetch registry. Performs a network request and writes the HTTP response. */
  async function _fetchRegistry(force = false) {
    const now = Date.now();
    if (!force && _fetchState === 'ok' && (now - _fetchedAt) < CACHE_TTL_MS) return;

    _fetchState = 'loading';
    render();

    try {
      const token = localStorage.getItem('more_api_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(REGISTRY_URL, {
        headers,
        signal: AbortSignal.timeout(10000),
      });

      // 404 means the endpoint is not set up yet — show empty state, not error
      if (res.status === 404) {
        _registry   = [];
        _fetchedAt  = Date.now();
        _fetchState = 'ok';
        _fetchError = '';
        render();
        return;
      }

      if (!res.ok) throw new Error(`Registry server returned ${res.status}`);

      let data;
      try {
        data = await res.json();
      } catch(jsonErr) {
        // Server returned HTML (wrong Content-Type or error page)
        throw new Error(
          'Registry endpoint returned non-JSON. ' +
          'Make sure GET /plugins/registry.json is configured on your backend ' +
          'and returns Content-Type: application/json.'
        );
      }

      const plugins = Array.isArray(data) ? data : (data.plugins || []);
      if (!Array.isArray(plugins)) throw new Error('Registry response is not an array');

      // Skip entries missing required fields
      _registry   = plugins.filter(/** Reuse p and select p.id and select p.name and select p.url. */ p => p && p.id && p.name && p.url);
      _fetchedAt  = Date.now();
      _fetchState = 'ok';
      _fetchError = '';
    } catch(e) {
      _fetchState = 'error';
      _fetchError = e.message || 'Unknown error';
      console.error('[PluginMarketplace] Registry fetch failed:', e);
    }

    render();
  }

  // ── Render ────────────────────────────────────────────────────────────────

  /** Render the supplied value. */
  function render() {
    const container = document.getElementById('marketplace-container');
    if (!container) return;

    // Update Installed badge
    const installedCount = _registry.filter(/** Exclude install state against not-installed. */ p => _installState(p) !== 'not-installed').length;
    const installedBadge = document.getElementById('installed-tab-badge');
    if (installedBadge) installedBadge.textContent = installedCount || '';
    const mpBadge = document.getElementById('mp-tab-badge');
    if (mpBadge) mpBadge.textContent = _registry.length || '';

    // Loading state
    if (_fetchState === 'loading') {
      container.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;
                    padding:48px 0;gap:12px;color:var(--text-tertiary);">
          <div style="width:22px;height:22px;border:2px solid var(--border);
                      border-top-color:var(--accent,#7c3aed);border-radius:50%;
                      animation:mp-spin 0.7s linear infinite;"></div>
          <span style="font-size:12px;">Loading plugins…</span>
        </div>
        <style>@keyframes mp-spin{to{transform:rotate(360deg)}}</style>`;
      return;
    }

    // Error state
    if (_fetchState === 'error') {
      container.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;
                    padding:48px 24px;gap:10px;text-align:center;">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" stroke-width="1.5">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <div style="font-size:13px;font-weight:500;color:var(--text-primary);">Could not load plugins</div>
          <div style="font-size:11px;color:var(--text-tertiary);max-width:260px;line-height:1.5;">${_esc(_fetchError)}</div>
          <button onclick="PluginMarketplace.refresh()"
            style="margin-top:4px;padding:6px 14px;border-radius:6px;border:1px solid var(--border-md);
                   background:var(--surface-2);font-size:12px;cursor:pointer;color:var(--text-secondary);">
            Try again
          </button>
        </div>`;
      return;
    }

    // Empty registry (fetch succeeded but no plugins yet)
    if (_fetchState === 'ok' && _registry.length === 0) {
      container.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;
                    padding:48px 24px;gap:8px;text-align:center;color:var(--text-tertiary);">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>
          </svg>
          <div style="font-size:13px;font-weight:500;color:var(--text-primary);">No plugins published yet</div>
          <div style="font-size:11px;line-height:1.5;max-width:260px;">
            Be the first —
            <a href="https://docs.more.app/plugins/publish" target="_blank" rel="noopener"
               style="color:var(--accent,#7c3aed);text-decoration:none;">read the publishing guide</a>.
          </div>
        </div>`;
      return;
    }

    // Idle (first open before first fetch) — shouldn't normally render but handle gracefully
    if (_fetchState === 'idle') {
      container.innerHTML = '';
      return;
    }

    const list = _filtered();

    container.innerHTML = `
      <!-- Search + category bar -->
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
        <div style="position:relative;">
          <svg style="position:absolute;left:9px;top:50%;transform:translateY(-50%);
                      pointer-events:none;color:var(--text-tertiary)"
               width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input id="mp-search" type="text" placeholder="Search plugins…" value="${_esc(_searchQuery)}"
            style="width:100%;box-sizing:border-box;padding:6px 36px 6px 28px;border:1px solid var(--border);
                   border-radius:7px;font-size:12px;background:var(--surface-2);
                   color:var(--text-primary);outline:none;"
            oninput="PluginMarketplace._onSearch(this.value)" />
          <button onclick="PluginMarketplace.refresh()" title="Refresh registry"
            style="position:absolute;right:7px;top:50%;transform:translateY(-50%);
                   background:none;border:none;cursor:pointer;color:var(--text-tertiary);
                   display:flex;align-items:center;padding:0;" >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
              <path d="M3 3v5h5"/>
            </svg>
          </button>
        </div>

        <!-- Category pills -->
        <div style="display:flex;gap:4px;flex-wrap:wrap;">
          ${CATEGORIES.map(/** Build the formatted text. */ cat => `
            <button onclick="PluginMarketplace._setCategory('${cat.id}')"
              style="padding:3px 9px;border-radius:20px;font-size:11px;cursor:pointer;white-space:nowrap;
                     transition:all .15s;
                     border:1px solid ${_activeCategory === cat.id ? 'var(--accent,#7c3aed)' : 'var(--border)'};
                     background:${_activeCategory === cat.id ? 'var(--accent-dim,#ede9fe)' : 'var(--surface-2)'};
                     color:${_activeCategory === cat.id ? 'var(--accent,#7c3aed)' : 'var(--text-secondary)'};">
              ${_esc(cat.label)}
            </button>`).join('')}
        </div>
      </div>

      <!-- Results meta -->
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
        <span style="font-size:11px;color:var(--text-tertiary);">
          ${list.length} plugin${list.length !== 1 ? 's' : ''}${_searchQuery ? ` matching "<strong>${_esc(_searchQuery)}</strong>"` : ''}
        </span>
        ${installedCount ? `<span style="font-size:11px;color:var(--accent,#7c3aed);">${installedCount} installed</span>` : ''}
      </div>

      <!-- Plugin list -->
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${list.length === 0
          ? `<div style="text-align:center;padding:32px 0;color:var(--text-tertiary);font-size:13px;">
               No plugins match your search.
             </div>`
          : list.map(/** Render card. */ p => _renderCard(p)).join('')}
      </div>`;
  }

  /** Render card. */
  function _renderCard(p) {
    const state      = _installState(p);
    const installing = _installing.has(p.id);

    let actionBtn;
    if (installing) {
      actionBtn = `<button disabled
        style="padding:4px 11px;border-radius:5px;border:1px solid var(--border);
               background:var(--surface);font-size:11px;color:var(--text-tertiary);
               cursor:default;min-width:74px;display:flex;align-items:center;gap:5px;">
        <span style="width:10px;height:10px;border:1.5px solid var(--text-tertiary);
                     border-top-color:transparent;border-radius:50%;
                     animation:mp-spin 0.6s linear infinite;display:inline-block;"></span>
        Installing
      </button>`;
    } else if (state === 'installed') {
      actionBtn = `<button disabled
        style="padding:4px 11px;border-radius:5px;border:1px solid var(--border);
               background:var(--surface);font-size:11px;color:var(--text-tertiary);
               cursor:default;min-width:74px;">✓ Installed</button>`;
    } else if (state === 'update-available') {
      actionBtn = `<button onclick="PluginMarketplace._update('${_esc(p.id)}')"
        style="padding:4px 11px;border-radius:5px;border:1px solid #f59e0b;
               background:#fef3c7;color:#b45309;font-size:11px;cursor:pointer;
               font-weight:500;min-width:74px;"
        onmouseenter="this.style.background='#f59e0b';this.style.color='#fff'"
        onmouseleave="this.style.background='#fef3c7';this.style.color='#b45309'">↑ Update</button>`;
    } else {
      actionBtn = `<button onclick="PluginMarketplace._install('${_esc(p.id)}')"
        style="padding:4px 11px;border-radius:5px;
               border:1px solid var(--accent,#7c3aed);
               background:var(--accent-dim,#ede9fe);color:var(--accent,#7c3aed);
               font-size:11px;cursor:pointer;font-weight:500;min-width:74px;"
        onmouseenter="this.style.background='var(--accent,#7c3aed)';this.style.color='#fff'"
        onmouseleave="this.style.background='var(--accent-dim,#ede9fe)';this.style.color='var(--accent,#7c3aed)'">
        + Install</button>`;
    }

    const updateBadge = state === 'update-available'
      ? `<span style="font-size:10px;background:#fef3c7;color:#b45309;
                      border:1px solid #fcd34d;padding:1px 5px;border-radius:10px;
                      margin-left:4px;">update</span>`
      : '';

    return `
      <div style="display:flex;align-items:flex-start;gap:10px;padding:10px 12px;
                  background:var(--surface-2);border:1px solid var(--border);border-radius:8px;
                  transition:border-color .15s;"
           onmouseenter="this.style.borderColor='var(--accent,#7c3aed)'"
           onmouseleave="this.style.borderColor='var(--border)'">

        <div style="width:36px;height:36px;border-radius:7px;flex-shrink:0;
                    background:var(--accent-dim,#ede9fe);display:flex;align-items:center;justify-content:center;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent,#7c3aed)"
               stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2L2 7l10 5 10-5-10-5z"/>
            <path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>
          </svg>
        </div>

        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:4px;margin-bottom:2px;flex-wrap:wrap;">
            <span style="font-size:13px;font-weight:500;color:var(--text-primary)">${_esc(p.name)}</span>
            <span style="font-size:10px;color:var(--text-tertiary)">v${_esc(p.version)}</span>
            ${updateBadge}
          </div>
          <div style="font-size:11px;color:var(--text-secondary);line-height:1.4;margin-bottom:5px;
                      display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
            ${_esc(p.description)}
          </div>
          <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
            <span style="font-size:10px;color:var(--text-tertiary)">by ${_esc(p.author)}</span>
            <span style="color:var(--border)">·</span>
            <span style="font-size:10px;background:var(--surface);border:1px solid var(--border);
                         color:var(--text-tertiary);padding:0 5px;border-radius:3px;">
              ${_esc(p.category)}
            </span>
          </div>
        </div>

        <div style="flex-shrink:0;display:flex;flex-direction:column;align-items:flex-end;gap:5px;">
          ${actionBtn}
        </div>
      </div>`;
  }

  // ── Actions ───────────────────────────────────────────────────────────────

  /** Set category. */
  function _setCategory(id) {
    _activeCategory = id;
    render();
  }

  /** Handle search. */
  function _onSearch(q) {
    _searchQuery = q;
    render();
  }

  /** Compute install. */
  async function _install(registryId) {
    const entry = _registry.find(/** Match p.id to registry id. */ p => p.id === registryId);
    if (!entry) return;
    if (typeof Plugins === 'undefined') { await MoreDialog.alert('Plugin system not loaded'); return; }

    _installing.add(registryId);
    render();

    // Route through installFromRegistry so _registryId + _registryVersion are persisted
    const result = await Plugins.installFromRegistry(entry);

    _installing.delete(registryId);

    if (result.ok) {
      if (typeof UI !== 'undefined') UI.showToast('Installed: ' + result.name);
    } else {
      if (typeof UI !== 'undefined') UI.showToast(result.error || 'Install failed', 3000);
    }
    render();
    if (typeof Plugins !== 'undefined') Plugins.render();
  }

  /** Update registry id. */
  async function _update(registryId) {
    const entry = _registry.find(/** Match p.id to registry id. */ p => p.id === registryId);
    if (!entry || typeof Plugins === 'undefined') return;

    const list = Plugins.getList();
    const old  = list.find(/** Match p. registry id to registry id or match p.id to registry id. */ p => p._registryId === registryId || p.id === registryId);
    if (old) Plugins.uninstallPlugin(old.id);

    await _install(registryId);
    if (typeof UI !== 'undefined') UI.showToast('Updated: ' + entry.name);
  }

  // ── Tab management ────────────────────────────────────────────────────────

  /** Compute switch tab. */
  function _switchTab(tab) {
    const installed   = document.getElementById('installed-section');
    const marketplace = document.getElementById('marketplace-container');
    const btnI        = document.getElementById('tab-btn-installed');
    const btnM        = document.getElementById('tab-btn-marketplace');
    if (!installed || !marketplace) return;

    const ON  = 'var(--accent,#7c3aed)';
    const OFF = 'transparent';

    if (tab === 'installed') {
      installed.style.display   = '';
      marketplace.style.display = 'none';
      btnI.style.borderBottomColor = ON;  btnI.style.color = ON;
      btnM.style.borderBottomColor = OFF; btnM.style.color = 'var(--text-secondary)';
    } else {
      installed.style.display   = 'none';
      marketplace.style.display = '';
      btnM.style.borderBottomColor = ON;  btnM.style.color = ON;
      btnI.style.borderBottomColor = OFF; btnI.style.color = 'var(--text-secondary)';
      // Fetch on first open; use cache on subsequent opens
      _fetchRegistry();
    }
  }

  // ── Init ──────────────────────────────────────────────────────────────────

  /** Initialize the supplied value. */
  function init() {
    _injectMarketplaceTab();
    // Pre-fetch in background so the grid is ready when the user opens the tab
    _fetchRegistry();
  }

  /** Compute inject marketplace tab. */
  function _injectMarketplaceTab() {
    const panel = document.getElementById('panel-plugins');
    if (!panel || document.getElementById('marketplace-container')) return;

    const tabBar = document.createElement('div');
    tabBar.id = 'plugin-tab-bar';
    tabBar.style.cssText = 'display:flex;gap:0;margin-bottom:16px;border-bottom:1px solid var(--border);';
    tabBar.innerHTML = `
      <button id="tab-btn-installed" onclick="PluginMarketplace._switchTab('installed')"
        style="padding:7px 16px;border:none;border-bottom:2px solid var(--accent,#7c3aed);
               background:none;font-size:12px;font-weight:500;cursor:pointer;
               color:var(--accent,#7c3aed);transition:all .15s;
               display:flex;align-items:center;gap:5px;">
        Installed
        <span id="installed-tab-badge"
          style="background:var(--accent-dim,#ede9fe);color:var(--accent,#7c3aed);
                 font-size:10px;padding:1px 5px;border-radius:10px;"></span>
      </button>
      <button id="tab-btn-marketplace" onclick="PluginMarketplace._switchTab('marketplace')"
        style="padding:7px 16px;border:none;border-bottom:2px solid transparent;
               background:none;font-size:12px;font-weight:500;cursor:pointer;
               color:var(--text-secondary);transition:all .15s;
               display:flex;align-items:center;gap:5px;">
        Marketplace
        <span id="mp-tab-badge"
          style="background:var(--accent-dim,#ede9fe);color:var(--accent,#7c3aed);
                 font-size:10px;padding:1px 5px;border-radius:10px;"></span>
      </button>
    `;

    const mpContainer = document.createElement('div');
    mpContainer.id = 'marketplace-container';
    mpContainer.style.display = 'none';

    const installedSection = document.createElement('div');
    installedSection.id = 'installed-section';

    Array.from(panel.children).forEach(/** Apply installedSection.appendChild to this entry. */ child => {
      if (child.tagName === 'H2' || (child.tagName === 'P' && !child.id)) return;
      installedSection.appendChild(child);
    });

    panel.appendChild(tabBar);
    panel.appendChild(installedSection);
    panel.appendChild(mpContainer);
  }

  // ── Public API ────────────────────────────────────────────────────────────

  return {
    init,
    render,
    /** Refresh the supplied value. Returns the result of _fetchRegistry. */ refresh()        { return _fetchRegistry(true); },
    /** Read registry. Returns registry. */ getRegistry()    { return _registry; },
    /** Compute search. Returns the result of _filtered. */ search(q)        { _searchQuery = q; render(); return _filtered(); },
    // Inline onclick targets
    _install,
    _update,
    _setCategory,
    _onSearch,
    _switchTab,
  };

})();