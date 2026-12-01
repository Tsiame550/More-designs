// @ts-nocheck
/**
 * plugins.js — more Plugin System v2
 *
 * KEY UPGRADES OVER v1:
 *  • Plugin UI panels — plugins can render HTML in a floating iframe panel
 *    more.ui.show(html, { width, height })   — open panel with custom HTML
 *    more.ui.postMessage(msg)                — send data TO the plugin UI
 *    more.ui.onmessage = fn                  — receive data FROM the plugin UI
 *    more.ui.hide() / more.ui.close()      — hide/destroy the panel
 *    more.ui.resize(w, h)                    — resize the panel
 *
 *  • Full element creation suite
 *    createFrame / createEllipse / createLine / createGroup
 *    createComponent / createInstance / createPolygon / createVector
 *
 *  • Node tree traversal
 *    getNodeById(id)       — find any element by id
 *    findAll(predicate)    — search entire canvas
 *    findOne(predicate)    — first match
 *    getParent(id)         — get parent frame/group
 *
 *  • Page / viewport awareness
 *    currentPage           — { id, name, elements }
 *    pages                 — all pages
 *    viewport.scrollToNode(id) / viewport.center(id) / viewport.zoom
 *
 *  • Richer events
 *    on('selectionchange', fn)
 *    on('documentchange', fn)
 *    on('currentpagechange', fn)
 *    off(event, fn) — unsubscribe
 *
 *  • notify(msg, opts) with error/timeout flags (replaces toast)
 *    closePlugin()
 *
 *  • Variables CRUD
 *    getVariables() / addVariable() / updateVariable() / deleteVariable()
 *
 *  • Export
 *    exportNode(id, format) — returns data-URL string
 *
 *  • Plugin manifest metadata
 *    { name, description, version, author, menu: [{name, command}] }
 *    Plugins declaring a menu get a dropdown in the plugin list
 *
 *  • Multi-command plugins
 *    Plugin code exports more._commands = { commandName: fn(more){} }
 *    Commands appear as sub-items in the plugin run menu
 *
 *  • Plugin UI sandboxing
 *    UI panels run in a sandboxed iframe; communicate ONLY via postMessage
 *    The host injects a thin more-bridge into the iframe that exposes
 *    parent.postMessage({'more-ui-msg': payload}) → more.ui.onmessage
 *
 * NEW in this version (registry + update support):
 *  • getInstalledVersion(registryId)  — returns installed semver or null
 *  • installFromRegistry(entry)       — persists _registryId + _registryVersion
 *  • uninstallPlugin now accepts both local plugin id AND registryId
 *  • Installed list shows "Update available" badge when registry version differs
 *  • PluginMarketplace.init() is called automatically at the end of Plugins.init()
 */

const Plugins = (/** Initialize the plugins module in its private scope. */ () => {

  const STORE_KEY = 'more_plugins_v2';
  const PERM_ALL = ['read', 'write', 'ui', 'network', 'export'];
  const PERM_DEFAULT = ['read', 'write', 'ui'];

  /** Normalize permissions. Returns the result of PERM_DEFAULT.slice. */
  function _normalizePermissions(perms) {
    if (!perms) return PERM_DEFAULT.slice();
    if (Array.isArray(perms)) return perms.filter(/** Check membership in perm all. */ p => PERM_ALL.includes(p));
    if (typeof perms === 'string') {
      const list = perms.split(',').map(/** Trim the supplied value. */ s => s.trim()).filter(Boolean);
      const out = list.filter(/** Check membership in perm all. */ p => PERM_ALL.includes(p));
      return out.length ? out : PERM_DEFAULT.slice();
    }
    return PERM_DEFAULT.slice();
  }

  /** Normalize domains. Returns an array. */
  function _normalizeDomains(domains) {
    if (!domains) return [];
    if (Array.isArray(domains)) return domains.map(String);
    if (typeof domains === 'string') {
      return domains.split(',').map(/** Trim the supplied value. */ s => s.trim()).filter(Boolean);
    }
    return [];
  }

  /** Finalize manifest. Returns m. */
  function _finalizeManifest(m) {
    if (!m || typeof m !== 'object') return m;
    m.permissions = _normalizePermissions(m.permissions);
    m.allowedDomains = _normalizeDomains(m.allowedDomains);
    return m;
  }

  // ── Persistence ──────────────────────────────────────────────────────────

  /** Load the supplied value. Returns an array. */
  function _load() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '[]'); } catch(e) { return []; }
  }

  /** Save list. Updates browser storage. */
  function _save(list) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch(e) {}
  }

  // ── Parse manifest from plugin code ─────────────────────────────────────

  /** Parse manifest. Returns the result of _finalizeManifest. */
  function _parseManifest(code, fallbackName) {
    const lineMeta = {};
    code.replace(/\/\/\s*@([\w-]+)\s+(.+)/g, /** Complete code.replace. */ (_, key, value) => {
      lineMeta[key] = value.trim();
    });

    const jMatch = code.match(/(?:const|let|var)\s+manifest\s*=\s*(\{[\s\S]*?\})\s*;/);
    if (jMatch) {
      try {
        // eslint-disable-next-line no-new-func
        const fn = new Function('return (' + jMatch[1] + ')');
        const m = fn();
        if (m && typeof m === 'object') {
          return _finalizeManifest(Object.assign({}, m, lineMeta, {
            name: lineMeta.name || m.name,
            permissions: lineMeta.permissions || m.permissions,
            autostart: lineMeta.autostart === 'true' || m.autostart === true,
          }));
        }
      } catch(e) {}
    }
    const docMatch = code.match(/@more-plugin\s+([\s\S]*?)\*\//);
    if (docMatch) {
      const attrs = {};
      const re = /(\w+)="([^"]+)"/g;
      let m;
      while ((m = re.exec(docMatch[1])) !== null) attrs[m[1]] = m[2];
      if (Object.keys(attrs).length) {
        return _finalizeManifest(Object.assign(attrs, lineMeta, {
          autostart: lineMeta.autostart === 'true' || attrs.autostart === 'true',
        }));
      }
    }
    if (Object.keys(lineMeta).length) {
      return _finalizeManifest({
        name: lineMeta.name || fallbackName,
        description: lineMeta.description || '',
        version: lineMeta.version || '',
        author: lineMeta.author || '',
        permissions: lineMeta.permissions || '',
        allowedDomains: lineMeta.allowedDomains || '',
        autostart: lineMeta.autostart === 'true',
      });
    }
    return _finalizeManifest({ name: fallbackName });
  }

  // ── Sandbox runner ───────────────────────────────────────────────────────
  // Routes all plugin execution through PluginSandbox (Web Worker).
  // Falls back to the legacy unsafe runner ONLY in environments where
  // Workers are unavailable (e.g. some file:// origins) — flagged in console.

  /** Compute run code. Returns the result of Promise.resolve. */
  function _runCode(pluginRecord, commandName) {
    if (typeof PluginSandbox !== 'undefined' && typeof Worker !== 'undefined') {
      // Async — returns Promise<{ok, error?}>
      return PluginSandbox.run(pluginRecord, commandName);
    }
    // Fallback: Workers unavailable (e.g. file:// origin). Refuse to run rather
    // than silently falling back to an unsafe main-thread execution.
    console.warn('[Plugins] Web Workers are unavailable — plugins cannot run safely in this environment.');
    return Promise.resolve({ ok: false, error: 'Web Workers required. Serve the app over HTTP/HTTPS.' });
  }

  // ── Install from URL ──────────────────────────────────────────────────────

  /** Compute install from url. Returns an object containing ok, error. Performs a network request. */
  async function installFromURL(url) {
    if (!url) return { ok: false, error: 'No URL provided' };
    const list = _load();
    if (list.find(/** Match p.url to url. */ p => p.url === url)) return { ok: false, error: 'Plugin already installed' };
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const code = await res.text();
      const fallback = url.split('/').pop().replace(/\.js$/, '') || 'Plugin';
      const manifest = _parseManifest(code, fallback);
      // Show permissions prompt before storing — null means user cancelled
      const granted = await _promptAndStore(manifest);
      if (granted === null) return { ok: false, error: 'Installation cancelled by user' };
      const entry = {
        id: 'plugin-' + Date.now(),
        name: manifest.name || fallback,
        description: manifest.description || '',
        version: manifest.version || '',
        author: manifest.author || '',
        menu: manifest.menu || [],
        allowedDomains: manifest.allowedDomains || [],
        autostart: manifest.autostart === true,
        _grantedPermissions: granted,
        url, code, enabled: true, installedAt: Date.now()
      };
      list.push(entry);
      _save(list);
      render();
      return { ok: true, name: entry.name };
    } catch(e) {
      return { ok: false, error: e.message };
    }
  }

  // ── Install from file ─────────────────────────────────────────────────────

  /** Compute install from file. Returns a new Promise value. */
  async function installFromFile(file) {
    return new Promise(/** Connect completion and rejection for the install from file promise. */ resolve => {
      const reader = new FileReader();
      reader.onload = /** Compute reader.onload. */ async e => {
        const code = e.target.result;
        const fallback = file.name.replace(/\.js$/, '');
        const manifest = _parseManifest(code, fallback);
        const list = _load();
        const granted = await _promptAndStore(manifest);
        if (granted === null) { resolve({ ok: false, error: 'Installation cancelled by user' }); return; }
        const entry = {
          id: 'plugin-' + Date.now(),
          name: manifest.name || fallback,
          description: manifest.description || '',
          version: manifest.version || '',
          author: manifest.author || '',
          menu: manifest.menu || [],
          allowedDomains: manifest.allowedDomains || [],
          autostart: manifest.autostart === true,
          _grantedPermissions: granted,
          url: null, code, enabled: true, installedAt: Date.now()
        };
        list.push(entry);
        _save(list);
        render();
        resolve({ ok: true, name: entry.name });
      };
      reader.onerror = /** Compute reader.onerror. Returns the result of resolve. */ () => resolve({ ok: false, error: 'Could not read file' });
      reader.readAsText(file);
    });
  }

  // ── Install from registry ─────────────────────────────────────────────────
  // Installs a marketplace entry that carries inline `code`.
  // Persists `_registryId` and `_registryVersion` so the marketplace can
  // detect when a newer registry version is available.

  /** Compute install from registry. Returns an object containing ok, name. Performs a network request. */
  async function installFromRegistry(entry) {
    if (!entry || !entry.id) return { ok: false, error: 'Invalid registry entry' };
    const list = _load();
    if (list.find(/** Match p. registry id to entry.id. */ p => p._registryId === entry.id)) {
      return { ok: false, error: 'Already installed' };
    }
    // Fetch plugin code from the registry URL (registry entries carry a url, not inline code)
    let code = entry.code || '';
    if (!code && entry.url) {
      try {
        const res = await fetch(entry.url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        code = await res.text();
      } catch(e) {
        return { ok: false, error: `Could not fetch plugin: ${e.message}` };
      }
    }
    if (!code) return { ok: false, error: 'Plugin has no code and no URL to fetch from' };

    // Parse manifest from the fetched code so permissions reflect the real plugin
    const fallback = (entry.url || '').split('/').pop().replace(/\.js$/, '') || entry.name;
    const manifest = _parseManifest(code, fallback);

    // Merge registry metadata over manifest so name/version/author from registry win
    const merged = _finalizeManifest(Object.assign({}, manifest, {
      id:          entry.id,
      _registryId: entry.id,
      name:        entry.name        || manifest.name,
      version:     entry.version     || manifest.version,
      author:      entry.author      || manifest.author,
      description: entry.description || manifest.description,
      category:    entry.category    || '',
      menu:        entry.menu        || manifest.menu,
      permissions: entry.permissions || manifest.permissions,
      allowedDomains: entry.allowedDomains || manifest.allowedDomains,
    }));

    // Permissions prompt — skipped automatically for low-risk first-party plugins
    const granted = await _promptAndStore(merged);
    if (granted === null) return { ok: false, error: 'Installation cancelled by user' };
    const rec = {
      id:                  'plugin-' + Date.now(),
      _registryId:         entry.id,
      _registryVersion:    entry.version || '1.0.0',
      _grantedPermissions: granted,
      name:                merged.name,
      description:         merged.description    || '',
      version:             merged.version        || '1.0.0',
      author:              merged.author         || '',
      category:            merged.category       || '',
      menu:                merged.menu           || [],
      allowedDomains:      merged.allowedDomains || [],
      autostart:           merged.autostart === true,
      url:                 entry.url             || null,
      code,
      enabled:             true,
      installedAt:         Date.now(),
    };
    list.push(rec);
    _save(list);
    render();
    if (typeof moreAnalytics !== 'undefined') {
      moreAnalytics.track('plugin_install', {
        plugin_id: entry.id,
        registry_id: entry.id,
        name: rec.name,
        version: rec.version,
      });
    }
    return { ok: true, name: rec.name };
  }

  // ── Toggle / uninstall / run ──────────────────────────────────────────────

  /** Toggle plugin. */
  function togglePlugin(id, enabled) {
    const list = _load();
    const p = list.find(/** Match p.id to id. */ p => p.id === id);
    if (p) { p.enabled = enabled; _save(list); render(); }
  }

  /**
   * Uninstall by local plugin id OR by registryId.
   * Returns true if something was removed.
   */
  function uninstallPlugin(id) {
    const list = _load();
    const before = list.length;
    const filtered = list.filter(/** Exclude matching p.id and id and exclude matching p. registry id and id. */ p => p.id !== id && p._registryId !== id);
    if (filtered.length === before) return false;
    // Terminate Worker if it's running
    if (typeof PluginSandbox !== 'undefined') {
      // Match by local id or registryId
      const removed = list.find(/** Match p.id to id or match p. registry id to id. */ p => p.id === id || p._registryId === id);
      if (removed) PluginSandbox.terminate(removed.id);
    }
    _save(filtered);
    render();
    if (typeof UI !== 'undefined') UI.showToast('Plugin removed');
    return true;
  }

  /** Compute run plugin. Returns result. */
  async function runPlugin(id, commandName) {
    const list = _load();
    const p = list.find(/** Match p.id to id. */ p => p.id === id);
    if (!p || !p.code) return { ok: false, error: 'Plugin not found' };
    // Terminate any existing run of this plugin before starting a new one
    if (typeof PluginSandbox !== 'undefined' && PluginSandbox.isRunning(p.id)) {
      PluginSandbox.terminate(p.id);
    }
    const result = await _runCode(p, commandName);
    if (!result.ok && typeof UI !== 'undefined') UI.showToast(`Plugin error: ${result.error}`, 4000);
    return result;
  }

  // ── Auto-run enabled plugins on startup ───────────────────────────────────

  /** Compute run all enabled. */
  function runAllEnabled() {
    _load().filter(/** Select p.enabled and select p.code and check p.autostart against true. */ p => p.enabled && p.code && p.autostart === true).forEach(/** Apply _runCode.catch and _runCode to this entry. */ p => {
      _runCode(p).catch(/** Handle a rejected run all enabled operation. */ e => console.error(`[Plugin "${p.name}"] startup error:`, e));
    });
  }

  // ── Permission prompt helper ──────────────────────────────────────────────
  // Delegates to PluginSandbox.promptPermissions if available, otherwise
  // auto-grants the default set (safe fallback for environments without sandbox).

  /** Prompt for and store. Returns the result of PluginSandbox.promptPermissions. */
  async function _promptAndStore(manifest) {
    if (typeof PluginSandbox === 'undefined') {
      return _normalizePermissions(manifest.permissions);
    }
    return PluginSandbox.promptPermissions(manifest);
  }

  // ── Version helpers ───────────────────────────────────────────────────────

  /**
   * isInstalled(registryId)
   * Returns true if a plugin from this registry entry is currently installed.
   */
  function isInstalled(registryId) {
    return _load().some(/** Match p. registry id to registry id or match p.id to registry id. */ p => p._registryId === registryId || p.id === registryId);
  }

  /**
   * getInstalledVersion(registryId)
   * Returns the version string recorded at install time, or null if not installed.
   * The marketplace compares this against the registry entry's `version` to show
   * the "Update available" badge.
   */
  function getInstalledVersion(registryId) {
    const found = _load().find(/** Match p. registry id to registry id or match p.id to registry id. */ p => p._registryId === registryId || p.id === registryId);
    return found ? (found._registryVersion || found.version || null) : null;
  }

  // ── Render plugin list (Installed tab) ───────────────────────────────────
  // Shows all installed plugins with Run / toggle / remove controls.
  // Registry-sourced plugins show an "Update" button when a newer version
  // exists in the marketplace registry.

  /** Render the supplied value. */
  function render() {
    const el = document.getElementById('plugin-list');
    if (!el) return;
    const list = _load();

    if (!list.length) {
      el.innerHTML = `
        <p style="color:var(--text-tertiary);font-size:12px;padding:8px 0;">
          No plugins installed yet.
          <button onclick="PluginMarketplace._switchTab('marketplace')"
            style="background:none;border:none;color:var(--accent,#7c3aed);cursor:pointer;font-size:12px;padding:0;text-decoration:underline;">
            Browse the Marketplace →
          </button>
        </p>`;
      // Refresh marketplace badge count
      if (typeof PluginMarketplace !== 'undefined') PluginMarketplace.render();
      return;
    }

    // Check for available updates by looking up each plugin's registry entry
    /** Compute registry version. Returns the value selected by the condition. */
    function _registryVersion(registryId) {
      if (!registryId || typeof PluginMarketplace === 'undefined') return null;
      const reg = PluginMarketplace.getRegistry().find(/** Match r.id to registry id. */ r => r.id === registryId);
      return reg ? reg.version : null;
    }

    /** Check whether update. */
    function _hasUpdate(p) {
      if (!p._registryId) return false;
      const regVer = _registryVersion(p._registryId);
      if (!regVer) return false;
      return regVer !== (p._registryVersion || p.version);
    }

    el.innerHTML = list.map(/** Build the formatted text. */ p => {
      const hasMenu    = p.menu && p.menu.length > 0;
      const updateAvail = _hasUpdate(p);
      const menuItems  = hasMenu ? p.menu.map(/** Build the formatted text. */ item =>
        `<button onclick="Plugins.runPlugin('${p.id}','${_esc(item.command || item.name)}')"
          style="display:block;width:100%;text-align:left;padding:6px 12px;background:none;border:none;cursor:pointer;font-size:12px;color:var(--text-primary);border-radius:0;"
          onmouseenter="this.style.background='var(--surface-2)'" onmouseleave="this.style.background='none'">
          ${_esc(item.name)}
        </button>`
      ).join('') : '';

      const updateBadge = updateAvail
        ? `<span style="font-size:10px;background:#fef3c7;color:#b45309;border:1px solid #fcd34d;
                        padding:1px 5px;border-radius:10px;margin-left:4px;">update</span>`
        : '';

      const updateBtn = updateAvail
        ? `<button onclick="PluginMarketplace._update('${_esc(p._registryId)}')"
            style="padding:3px 8px;border-radius:5px;border:1px solid #f59e0b;background:#fef3c7;
                   color:#b45309;font-size:11px;cursor:pointer;font-weight:500;"
            onmouseenter="this.style.background='#f59e0b';this.style.color='#fff'"
            onmouseleave="this.style.background='#fef3c7';this.style.color='#b45309'">↑ Update</button>`
        : '';

      return `
      <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:8px;overflow:hidden;">
        <div style="display:flex;align-items:center;gap:10px;padding:9px 12px;">
          <div style="width:32px;height:32px;border-radius:6px;background:var(--accent-dim,#ede9fe);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--accent,#7c3aed)" stroke-width="2.2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:13px;font-weight:500;color:var(--text-primary);display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
              ${_esc(p.name)}${updateBadge}
            </div>
            <div style="font-size:11px;color:var(--text-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${p.author ? _esc(p.author) + ' · ' : ''}${p.version ? 'v' + _esc(p.version) : ''}${p._registryId ? '' : ' · local'}
              ${updateAvail ? ` <span style="color:#b45309">→ v${_esc(_registryVersion(p._registryId))} available</span>` : ''}
            </div>
            ${p.description ? `<div style="font-size:11px;color:var(--text-secondary);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${_esc(p.description)}</div>` : ''}
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
            ${updateBtn}
            ${hasMenu
              ? `<div style="position:relative;display:inline-block;">
                  <button onclick="this.nextElementSibling.style.display=this.nextElementSibling.style.display==='none'?'block':'none'"
                    style="padding:3px 9px;border-radius:5px;border:1px solid var(--border-md);background:var(--surface);font-size:11px;cursor:pointer;color:var(--text-secondary);">
                    ▶ Run ▾
                  </button>
                  <div style="display:none;position:absolute;right:0;top:100%;margin-top:2px;background:var(--surface);border:1px solid var(--border);border-radius:6px;z-index:9999;min-width:140px;box-shadow:0 4px 12px rgba(0,0,0,.1);overflow:hidden;">
                    <button onclick="Plugins.runPlugin('${p.id}')" style="display:block;width:100%;text-align:left;padding:6px 12px;background:none;border:none;cursor:pointer;font-size:12px;color:var(--text-primary);"
                      onmouseenter="this.style.background='var(--surface-2)'" onmouseleave="this.style.background='none'">Run (default)</button>
                    <div style="height:1px;background:var(--border);margin:2px 0;"></div>
                    ${menuItems}
                  </div>
                </div>`
              : `<button onclick="Plugins.runPlugin('${p.id}')" title="Run now"
                  style="padding:3px 9px;border-radius:5px;border:1px solid var(--border-md);background:var(--surface);font-size:11px;cursor:pointer;color:var(--text-secondary);">▶ Run</button>`
            }
            <label class="settings-toggle" title="${p.enabled ? 'Enabled' : 'Disabled'}">
              <input type="checkbox" ${p.enabled ? 'checked' : ''} onchange="Plugins.togglePlugin('${p.id}', this.checked)" />
              <span class="settings-toggle-track"></span>
            </label>
            <button onclick="Plugins.uninstallPlugin('${p.id}')" title="Remove"
              style="background:none;border:none;cursor:pointer;color:var(--text-tertiary);font-size:17px;line-height:1;padding:0 2px;"
              onmouseenter="this.style.color='#ef4444'" onmouseleave="this.style.color=''">×</button>
          </div>
        </div>
      </div>`;
    }).join('');

    // Refresh marketplace state badges too
    if (typeof PluginMarketplace !== 'undefined') PluginMarketplace.render();
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function _esc(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  // ── Update settings.html plugin API reference section ────────────────────

  /** Update api reference. */
  function _updateAPIReference() {
    const ref = document.getElementById('plugin-api-reference');
    if (!ref) return;
    const methods = [
      // Queries
      ['more.getElements()',               '→ all elements on canvas'],
      ['more.getSelected()',               '→ selected element (or null)'],
      ['more.getSelection()',              '→ array of selected elements'],
      ['more.getNodeById(id)',             '→ element by id'],
      ['more.findAll(predicate)',          '→ array matching fn(el)→bool'],
      ['more.findOne(predicate)',          '→ first match'],
      ['more.getParent(id)',               '→ parent frame/group or null'],
      ['more.getLayerOrder()',             '→ ordered array of element ids'],
      // Creation
      ['more.createRect(props)',           '→ new rect element'],
      ['more.createFrame(props)',          '→ new frame element'],
      ['more.createEllipse(props)',        '→ new ellipse element'],
      ['more.createText(props)',           '→ new text element'],
      ['more.createLine(props)',           '→ new line element'],
      ['more.createPolygon(props)',        '→ new polygon element'],
      ['more.createVector(props)',         '→ new pen path element'],
      ['more.createComponent(props)',      '→ new main component'],
      ['more.createInstance(mainId)',      '→ new component instance'],
      ['more.createGroup(ids[])',          '→ group elements'],
      ['more.duplicateElement(id)',        '→ duplicate element'],
      // Mutation
      ['more.updateElement(id, props)',    'merge props, re-render'],
      ['more.deleteElement(id)',           'remove element'],
      ['more.selectElement(id)',           'select on canvas'],
      ['more.setSelection(ids[])',         'multi-select'],
      ['more.clearSelection()',            'deselect all'],
      // Layer order
      ['more.bringForward(id)',            'move up one layer'],
      ['more.sendBackward(id)',            'move down one layer'],
      ['more.bringToFront(id)',            'move to top layer'],
      ['more.sendToBack(id)',              'move to bottom layer'],
      // Pages & viewport
      ['more.currentPage',                '→ { id, name }'],
      ['more.pages',                      '→ [{ id, name }]'],
      ['more.createPage(name?)',          '→ new page, switch to it'],
      ['more.deletePage(id)',             'delete page (keeps ≥1)'],
      ['more.renamePage(id, name)',       'rename page'],
      ['more.switchPage(id)',             'navigate to page'],
      ['more.viewport.zoom',              'get/set zoom level (0–4)'],
      ['more.viewport.scrollToNode(id)',  'pan + zoom to element'],
      ['more.frameWidth / .frameHeight',  '→ canvas dimensions'],
      // Variables
      ['more.getVariables()',             '→ all design variables'],
      ['more.addVariable(v)',             'add { name, type, value }'],
      ['more.updateVariable(id, patch)',  'update variable'],
      ['more.deleteVariable(id)',         'remove variable'],
      // Assets & plugin storage
      ['more.getAssets()',                '→ image library [{ id, name, src, … }]'],
      ['more.uploadAsset({name,src})',    '→ add image to library'],
      ['more.storage.get(key)',           '→ persisted plugin value'],
      ['more.storage.set(key, value)',    'persist plugin value'],
      // History
      ['more.undo()',                     'undo last action'],
      ['more.redo()',                     'redo last action'],
      // UI panel
      ['more.ui.show(html, {w,h})',       'open plugin HTML panel'],
      ['more.ui.postMessage(msg)',        'send data → panel iframe'],
      ['more.ui.onmessage = fn',          'receive data ← panel iframe'],
      ['more.ui.hide() / .close()',       'hide / destroy panel'],
      ['more.ui.resize(w, h)',            'resize panel'],
      // Export & codegen
      ['more.exportNode(id, fmt)',        '→ Promise<dataURL>'],
      ['more.generateHTML(id)',           '→ HTML string for element'],
      ['more.generateCSS(id)',            '→ CSS string for element'],
      // Events
      ['more.on("selectionchange", fn)',  'selection changed'],
      ['more.on("documentchange", fn)',   'any element changed'],
      ['more.on("pagechange", fn)',        'active page or page list changed'],
      ['more.on("currentpagechange",fn)', 'alias for pagechange'],
      ['more.off(event, fn)',             'unsubscribe listener'],
      // Notify
      ['more.notify(msg, {timeout,error})', 'show toast notification'],
      ['more.closePlugin(msg?)',           'close plugin + panel'],
    ];

    ref.innerHTML = methods.map(/** Build the formatted text. */ ([m, d]) =>
      `<div style="display:flex;gap:8px;padding:2.5px 0;border-bottom:1px solid var(--border,#f0f0f0);"><span style="color:var(--accent,#7c3aed);flex-shrink:0;font-size:11.5px;">${_esc(m)}</span><span style="color:var(--text-tertiary);font-size:11px;">${_esc(d)}</span></div>`
    ).join('');
  }

  // ── Plugin API quick tests (app.html panel) ───────────────────────────────

  const API_QUICK_TESTS = [
    {
      label: 'getElements',
      code: `const els = await more.getElements();
more.notify('Canvas has ' + els.length + ' element(s)');`,
    },
    {
      label: 'storage',
      code: `const key = 'week2-test';
await more.storage.set(key, { ok: true, t: Date.now() });
const v = await more.storage.get(key);
more.notify('storage: ' + JSON.stringify(v));`,
    },
    {
      label: 'pages',
      code: `const before = (await more.pages).length;
const page = await more.createPage('Plugin test');
const after = (await more.pages).length;
more.notify('Pages ' + before + ' → ' + after + ' (' + page.name + ')');`,
    },
    {
      label: 'events',
      code: `if (!globalThis.__moreTestSel) {
  globalThis.__moreTestSel = () => more.notify('selectionchange fired');
  more.on('selectionchange', globalThis.__moreTestSel);
  more.notify('Listening — change selection on canvas');
} else {
  more.notify('Already listening for selectionchange');
}`,
    },
    {
      label: 'createRect',
      code: `const r = await more.createRect({
  x: 120, y: 120, width: 96, height: 64,
  fill: '#7c3aed', label: 'Plugin rect',
});
await more.selectElement(r.id);
more.notify('Created ' + r.id);`,
    },
  ];

  /** Connect api test buttons. */
  function _wireApiTestButtons(runSandbox) {
    const container = document.getElementById('plugin-api-test-btns');
    if (!container || container.dataset.wired) return;
    container.dataset.wired = '1';

    const sandboxCode = document.getElementById('plugin-sandbox-code');
    API_QUICK_TESTS.forEach(/** Update btn.type, btn.className, btn.textContent from API_QUICK_TESTS. */ test => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-secondary';
      btn.textContent = test.label;
      btn.style.cssText = 'font-size:11px;padding:4px 10px;';
      btn.title = 'Load test into sandbox and run';
      btn.addEventListener('click', /** Handle click for btn; run runSandbox. */ () => {
        if (sandboxCode) sandboxCode.value = test.code;
        if (typeof runSandbox === 'function') runSandbox();
      });
      container.appendChild(btn);
    });
  }

  // ── Init ──────────────────────────────────────────────────────────────────

  /** Initialize the supplied value. */
  function init() {
    render();
    _updateAPIReference();

    const installBtn = document.getElementById('btn-install-plugin');
    const urlInput   = document.getElementById('plugin-url-input');
    const msgEl      = document.getElementById('plugin-install-msg');

    /** Set msg. */
    function _setMsg(text, ok) {
      if (!msgEl) return;
      msgEl.style.display = 'block';
      msgEl.style.color   = ok ? 'var(--success,#10b981)' : 'var(--danger,#ef4444)';
      msgEl.textContent   = text;
    }

    if (installBtn) {
      installBtn.addEventListener('click', /** Handle click for installBtn; run _setMsg and installFromURL. */ async () => {
        const url = urlInput && urlInput.value.trim();
        if (!url) { _setMsg('Please enter a plugin URL.', false); return; }
        installBtn.disabled = true; installBtn.textContent = 'Installing…';
        const result = await installFromURL(url);
        installBtn.disabled = false;
        installBtn.innerHTML = '<i data-lucide="download" style="width:13px;height:13px;"></i> Install from URL';
        if (window.Icons) Icons.refresh();
        if (result.ok) {
          if (urlInput) urlInput.value = '';
          _setMsg(`✓ "${result.name}" installed.`, true);
          if (typeof UI !== 'undefined') UI.showToast(`Plugin installed: ${result.name}`);
        } else {
          _setMsg(`✗ ${result.error}`, false);
        }
      });
    }

    const fileBtn   = document.getElementById('btn-install-plugin-file');
    const fileInput = document.getElementById('plugin-file-input');
    if (fileBtn && fileInput) {
      fileBtn.addEventListener('click', /** Handle click for fileBtn; run fileInput.click. */ () => fileInput.click());
      fileInput.addEventListener('change', /** Handle change for fileInput; run installFromFile and _setMsg. */ async () => {
        const file = fileInput.files[0];
        if (!file) return;
        const result = await installFromFile(file);
        fileInput.value = '';
        if (result.ok) {
          _setMsg(`✓ "${result.name}" installed.`, true);
          if (typeof UI !== 'undefined') UI.showToast(`Plugin installed: ${result.name}`);
        } else {
          _setMsg(`✗ ${result.error}`, false);
        }
      });
    }

    const runSandboxBtn   = document.getElementById('btn-run-plugin-sandbox');
    const clearSandboxBtn = document.getElementById('btn-clear-plugin-sandbox');
    const sandboxCode     = document.getElementById('plugin-sandbox-code');
    const sandboxOutput   = document.getElementById('plugin-sandbox-output');

    /** Compute run sandbox. */
    async function _runSandbox() {
      const code = sandboxCode && sandboxCode.value.trim();
      if (!code) {
        if (sandboxOutput) { sandboxOutput.style.color='var(--text-tertiary)'; sandboxOutput.textContent='No code to run.'; }
        return;
      }
      if (sandboxOutput) { sandboxOutput.style.color='var(--text-tertiary)'; sandboxOutput.textContent='Running…'; }
      if (runSandboxBtn) runSandboxBtn.disabled = true;
      const sandboxRecord = {
        id: 'sandbox-' + Date.now(),
        name: 'Sandbox',
        code,
        _grantedPermissions: ['read','write','ui','network','export'],
        allowedDomains: [],
      };
      const result = await _runCode(sandboxRecord);
      if (runSandboxBtn) runSandboxBtn.disabled = false;
      if (sandboxOutput) {
        sandboxOutput.style.color = result.ok ? 'var(--success,#10b981)' : 'var(--danger,#ef4444)';
        sandboxOutput.textContent = result.ok ? '✓ Ran successfully in Worker sandbox' : '✗ ' + result.error;
      }
    }

    if (runSandboxBtn) {
      runSandboxBtn.addEventListener('click', _runSandbox);
    }

    _wireApiTestButtons(_runSandbox);

    if (clearSandboxBtn) {
      clearSandboxBtn.addEventListener('click', /** Handle click for clearSandboxBtn; update sandboxCode.value and sandboxOutput.textContent. */ () => {
        if (sandboxCode) sandboxCode.value = '';
        if (sandboxOutput) sandboxOutput.textContent = '';
      });
    }

    // Init the Worker sandbox (pre-warms blob URL, wires State events)
    if (typeof PluginSandbox !== 'undefined') {
      PluginSandbox.init();
    } else {
      window.addEventListener('load', /** Handle load for window; run PluginSandbox.init. */ () => {
        if (typeof PluginSandbox !== 'undefined') PluginSandbox.init();
      }, { once: true });
    }

    // Init the marketplace UI (tab bar, grid, install buttons)
    // Deferred so PluginMarketplace is guaranteed to be loaded
    if (typeof PluginMarketplace !== 'undefined') {
      PluginMarketplace.init();
    } else {
      window.addEventListener('load', /** Handle load for window; run PluginMarketplace.init. */ () => {
        if (typeof PluginMarketplace !== 'undefined') PluginMarketplace.init();
      }, { once: true });
    }

    // Run all enabled on startup (after a tick so canvas is ready)
    setTimeout(runAllEnabled, 800);
  }

  // ── Public API ────────────────────────────────────────────────────────────

  return {
    init,
    render,
    installFromURL,
    installFromFile,
    installFromRegistry,
    togglePlugin,
    uninstallPlugin,
    runPlugin,
    // Registry / marketplace helpers
    /** Read list. Returns the result of _load. */ getList()              { return _load(); },
    isInstalled,
    getInstalledVersion,
  };

})();