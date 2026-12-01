/**
 * more-spine.js — Client for the invisible shared store.
 *
 * Tools call moreSpine.init({ tool }) once. Color/font pickers call
 * record() so frequent values follow the user across tools.
 */
(/** Initialize the more spine module in its private scope. */ function (global) {
  'use strict';

  const TOOLS = {
    design: 1, studio: 1, photolab: 1, branding: 1, motion: 1,
    backend: 1, writer: 1, text: 1, flowmap: 1, codebridge: 1, formbuilder: 1,
  };

  let _tool = 'design';
  let _ready = false;
  let _token = null;
  let _base = '';
  let _colorCache = null;
  let _colorCacheAt = 0;
  let _fontCache = null;
  let _fontCacheAt = 0;
  let _assetCache = null;
  let _assetCacheAt = 0;
  let _cloudAssets = null;
  let _cloudAssetsAt = 0;
  let _pending = {};
  let _flushTimer = null;

  const LS_FREQ = 'more_spine_freq_v1';
  const LS_PENDING = 'more_spine_pending_v1';
  const LS_KITS = 'more_spine_kits_v1';
  const LS_ASSETS = 'more_spine_cloud_assets_v1';
  const LS_TEAM = 'more_active_team_id';
  const LS_RESUME = 'more_resume_v1';
  const TOOL_EDITOR = {
    design: 'app.html',
    studio: 'studio.html',
    photolab: 'photolab.html',
    writer: 'writer.html',
    formbuilder: 'formbuilder.html',
    codebridge: 'codebridge.html',
  };

  /** Compute ls read. Returns fallback. */
  function _lsRead(key, fallback) {
    try {
      const raw = global.localStorage && global.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  /** Compute ls write. Updates browser storage. */
  function _lsWrite(key, val) {
    try {
      if (global.localStorage) global.localStorage.setItem(key, JSON.stringify(val));
    } catch (_) { /* quota / private mode */ }
  }

  /** Compute freq from ls. Returns the value selected by the condition. */
  function _freqFromLs(type) {
    const store = _lsRead(LS_FREQ, {});
    return Array.isArray(store[type]) ? store[type] : [];
  }

  /** Compute freq to ls. */
  function _freqToLs(type, signals) {
    const store = _lsRead(LS_FREQ, {});
    store[type] = (signals || []).slice(0, 24);
    store.updatedAt = new Date().toISOString();
    _lsWrite(LS_FREQ, store);
  }

  /** Compute bump local freq. */
  function _bumpLocalFreq(type, value) {
    if (!value) return;
    const list = _freqFromLs(type).filter(/** Reuse s and exclude matching s.value and value. */ function (s) { return s && s.value !== value; });
    list.unshift({
      type: type,
      value: value,
      count: 1,
      lastUsed: new Date().toISOString(),
      sources: [_tool],
    });
    _freqToLs(type, list.slice(0, 24));
  }

  /** Read active team id. */
  function getActiveTeamId() {
    try {
      return (global.localStorage && global.localStorage.getItem(LS_TEAM)) || null;
    } catch (_) {
      return null;
    }
  }

  /** Set active team id. Updates browser storage. */
  function setActiveTeamId(teamId) {
    try {
      if (!global.localStorage) return;
      if (teamId) global.localStorage.setItem(LS_TEAM, String(teamId));
      else global.localStorage.removeItem(LS_TEAM);
    } catch (_) { /* ignore */ }
  }

  /** Resume user id. */
  function _resumeUserId() {
    try {
      return (global.localStorage && global.localStorage.getItem('more_user_id')) || null;
    } catch (_) {
      return null;
    }
  }

  /** Compute remember project. */
  function rememberProject(fileId, tool) {
    const t = (tool && TOOL_EDITOR[tool]) ? tool : (TOOL_EDITOR[_tool] ? _tool : null);
    if (!t || !fileId) return;
    _lsWrite(LS_RESUME, {
      tool: t,
      fileId: String(fileId),
      userId: _resumeUserId(),
      at: Date.now(),
    });
  }

  /** Resume target. */
  function resumeTarget() {
    // The hub stays put. Reopening the last file from here sent every
    // dashboard visit, including Home, straight back into Writer.
    return null;
  }

  /** Resolve the API base URL used by this module’s requests. Returns base. */
  function _apiBase() {
    if (_base) return _base;
    if (global.API && typeof global.API.getBase === 'function') {
      try { _base = global.API.getBase() || ''; } catch (_) {}
    }
    if (!_base) {
      const host = global.location && global.location.hostname;
      _base = (host === 'localhost' || host === '127.0.0.1')
        ? (global.location.origin || 'http://localhost:3001')
        : (global.location && global.location.origin) || '';
    }
    return _base;
  }

  /** Compute auth token. Returns token. */
  function _authToken() {
    if (_token) return _token;
    try { _token = global.localStorage && global.localStorage.getItem('more_api_token'); } catch (_) {}
    return _token;
  }

  /** Compute req. Performs a network request and writes the HTTP response. */
  async function _req(method, path, body) {
    const token = _authToken();
    if (!token) return null;
    const headers = { Authorization: 'Bearer ' + token };
    const opts = { method: method, headers: headers, credentials: 'include' };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    try {
      const res = await fetch(_apiBase() + path, opts);
      if (!res.ok) return null;
      return res.json().catch(/** Handle a rejected req operation. */ function () { return null; });
    } catch (_) {
      return null;
    }
  }

  /** Initialize opts. Returns more spine. */
  function init(opts) {
    opts = opts || {};
    if (opts.tool && TOOLS[opts.tool]) _tool = opts.tool;
    if (opts.token) _token = opts.token;
    if (opts.base) _base = opts.base;
    if (opts.teamId) setActiveTeamId(opts.teamId);
    _ready = true;
    // Replay offline queue, then warm caches (LS fallback if API down)
    _flushPending().catch(/** Ignore this rejected optional operation. */ function () {});
    frequentColors(12).catch(/** Ignore this rejected optional operation. */ function () {});
    frequentFonts(8).catch(/** Ignore this rejected optional operation. */ function () {});
    frequentAssets(8).catch(/** Ignore this rejected optional operation. */ function () {});
    return moreSpine;
  }

  /** Compute current tool. Returns tool. */
  function currentTool() {
    return _tool;
  }

  /** Record type and value. */
  function record(type, value) {
    if (!_ready && _authToken()) _ready = true;
    const key = type + '\0' + String(value || '');
    _pending[key] = { type: type, value: value };
    _bumpLocalFreq(type, value);
    if (type === 'color') { _colorCache = null; }
    if (type === 'font') { _fontCache = null; }
    if (type === 'asset') { _assetCache = null; }
    if (_flushTimer) clearTimeout(_flushTimer);
    _flushTimer = setTimeout(/** Defer _flushPending until this scheduled callback. */ function () { _flushPending(); }, 600);
  }

  /** Record color. */
  function recordColor(hex) {
    record('color', hex);
  }

  /** Record font. */
  function recordFont(family) {
    record('font', family);
  }

  /** Record asset. */
  function recordAsset(assetId) {
    if (!assetId) return;
    record('asset', String(assetId));
  }

  /** Flush pending. */
  async function _flushPending() {
    _flushTimer = null;
    const queued = _lsRead(LS_PENDING, []);
    const fromMem = Object.keys(_pending).map(/** Select pending.k. */ function (k) { return _pending[k]; });
    _pending = {};
    const byKey = {};
    queued.concat(fromMem).forEach(/** Update byKey from queued.concat. */ function (it) {
      if (!it || !it.type || it.value == null) return;
      byKey[it.type + '\0' + String(it.value)] = it;
    });
    const items = Object.keys(byKey).map(/** Select by key.k. */ function (k) { return byKey[k]; });
    if (!items.length) return;
    if (!_authToken()) {
      _lsWrite(LS_PENDING, items);
      return;
    }
    const failed = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const res = await _req('POST', '/spine/signals', {
        type: it.type,
        value: it.value,
        tool: _tool,
      });
      if (!res) failed.push(it);
    }
    _lsWrite(LS_PENDING, failed);
    _colorCache = null;
    _fontCache = null;
    _assetCache = null;
  }

  /** Compute frequent. Returns the result of _freqFromLs.slice. */
  async function frequent(type, limit) {
    const lim = limit || 12;
    const data = await _req('GET', '/spine/signals?type=' + encodeURIComponent(type) + '&limit=' + lim);
    if (data && Array.isArray(data.signals)) {
      _freqToLs(type, data.signals);
      return data.signals.slice(0, lim);
    }
    return _freqFromLs(type).slice(0, lim);
  }

  /** Compute frequent colors. Returns list. */
  async function frequentColors(limit) {
    const now = Date.now();
    if (_colorCache && now - _colorCacheAt < 15000) return _colorCache;
    const list = await frequent('color', limit || 12);
    _colorCache = list;
    _colorCacheAt = now;
    return list;
  }

  /** Compute frequent fonts. Returns list. */
  async function frequentFonts(limit) {
    const now = Date.now();
    if (_fontCache && now - _fontCacheAt < 15000) return _fontCache;
    const list = await frequent('font', limit || 8);
    _fontCache = list;
    _fontCacheAt = now;
    return list;
  }

  /** Compute frequent assets. Returns list. */
  async function frequentAssets(limit) {
    const now = Date.now();
    if (_assetCache && now - _assetCacheAt < 15000) return _assetCache;
    const list = await frequent('asset', limit || 8);
    _assetCache = list;
    _assetCacheAt = now;
    return list;
  }

  /** Compute list cloud assets. Returns cloud assets. */
  async function listCloudAssets() {
    const now = Date.now();
    if (_cloudAssets && now - _cloudAssetsAt < 20000) return _cloudAssets;
    const data = await _req('GET', '/assets?type=image');
    if (data && Array.isArray(data.assets)) {
      _cloudAssets = data.assets;
      _cloudAssetsAt = now;
      _lsWrite(LS_ASSETS, { assets: data.assets, updatedAt: new Date().toISOString() });
      return _cloudAssets;
    }
    const cached = _lsRead(LS_ASSETS, null);
    _cloudAssets = (cached && Array.isArray(cached.assets)) ? cached.assets : [];
    _cloudAssetsAt = now;
    return _cloudAssets;
  }

  /** Frequent asset signals enriched with url/name from the library. */
  async function resolveFrequentAssets(limit) {
    const signals = await frequentAssets(limit || 8);
    if (!signals.length) return [];
    const library = await listCloudAssets();
    const byId = {};
    (library || []).forEach(/** Update byId from the current entry. */ function (a) {
      if (a && a.id) byId[a.id] = a;
    });
    const out = [];
    signals.forEach(/** Collect this entry in out. */ function (s) {
      const meta = byId[s.value];
      if (!meta || !meta.url) return;
      out.push({
        id: meta.id,
        value: meta.id,
        url: meta.url,
        name: meta.name || 'Asset',
        count: s.count,
        lastUsed: s.lastUsed,
      });
    });
    return out;
  }

  /** Find cloud asset by url. */
  function findCloudAssetByUrl(url) {
    if (!url || !_cloudAssets) return null;
    const u = String(url);
    for (let i = 0; i < _cloudAssets.length; i++) {
      const a = _cloudAssets[i];
      if (a && a.url && (u === a.url || u.indexOf(a.filename) >= 0 || a.url.indexOf(u) >= 0)) {
        return a;
      }
    }
    return null;
  }

  /**
   * Record asset signals for any library assets referenced in a text blob
   * (HTML/CSS/JSON). Used by Codebridge and similar harvest paths.
   */
  async function harvestAssetsFromText(text) {
    const blob = String(text || '');
    if (!blob) return [];
    const library = await listCloudAssets();
    const recorded = [];
    (library || []).forEach(/** Apply blob.indexOf and recordAsset to this entry. */ function (a) {
      if (!a || !a.id) return;
      if ((a.url && blob.indexOf(a.url) >= 0)
        || (a.filename && blob.indexOf(a.filename) >= 0)) {
        recordAsset(a.id);
        recorded.push(a.id);
      }
    });
    return recorded;
  }

  /** Compute font short label. Returns the value selected by the condition. */
  function fontShortLabel(stack) {
    if (!stack) return '';
    const first = String(stack).split(',')[0].trim().replace(/^["']|["']$/g, '');
    return first.length > 22 ? first.slice(0, 20) + '…' : first;
  }

  /** Compute list brand kits. Returns kits. */
  async function listBrandKits(opts) {
    opts = opts || {};
    let path = '/spine/brand-kits';
    const q = [];
    if (opts.teamId) q.push('teamId=' + encodeURIComponent(opts.teamId));
    if (opts.mineOnly) q.push('mine=1');
    if (q.length) path += '?' + q.join('&');
    const data = await _req('GET', path);
    if (data && Array.isArray(data.kits)) {
      _lsWrite(LS_KITS, { kits: data.kits, updatedAt: new Date().toISOString() });
      return data.kits;
    }
    const cached = _lsRead(LS_KITS, null);
    let kits = (cached && Array.isArray(cached.kits)) ? cached.kits : [];
    if (opts.teamId) kits = kits.filter(/** Reuse k and match k.team id to opts.team id. */ function (k) { return k && k.teamId === opts.teamId; });
    if (opts.mineOnly) kits = kits.filter(/** Reuse k and exclude k.team id. */ function (k) { return k && !k.teamId; });
    return kits;
  }

  /** Read brand kit. */
  async function getBrandKit(id) {
    if (!id) return null;
    const data = await _req('GET', '/spine/brand-kits/' + encodeURIComponent(id));
    if (data && data.kit) return data.kit;
    const kits = await listBrandKits();
    return (kits || []).find(/** Reuse k and match k.id to id. */ function (k) { return k && k.id === id; }) || null;
  }

  /** Save brand kit. */
  async function saveBrandKit(kit) {
    const payload = Object.assign({}, kit || {});
    if (!payload.teamId && getActiveTeamId() && payload.shareWithTeam) {
      payload.teamId = getActiveTeamId();
    }
    delete payload.shareWithTeam;
    const data = await _req('POST', '/spine/brand-kits', payload);
    if (data && data.kit) {
      const kits = await listBrandKits();
      return data.kit;
    }
    return null;
  }

  /** Update brand kit. */
  async function updateBrandKit(id, patch) {
    const data = await _req('PATCH', '/spine/brand-kits/' + encodeURIComponent(id), patch || {});
    return data && data.kit;
  }

  /** Delete brand kit. Returns the result of _req. */
  async function deleteBrandKit(id) {
    return _req('DELETE', '/spine/brand-kits/' + encodeURIComponent(id));
  }

  /** Resolve the active workspace's default brand kit (if any). */
  async function getWorkspaceDefaultKit(teamId) {
    let tid = teamId || getActiveTeamId();
    if (!tid) {
      const data = await _req('GET', '/teams');
      const teams = (data && data.teams) || [];
      const hit = teams.find(/** Reuse t and select t.default brand kit id. */ function (t) { return t && t.default_brand_kit_id; });
      if (hit) tid = hit.id;
    }
    if (!tid) return null;
    const data = await _req('GET', '/teams/' + encodeURIComponent(tid));
    const kitId = data && data.team && data.team.default_brand_kit_id;
    if (!kitId) return null;
    return getBrandKit(kitId);
  }

  /** Set workspace default kit. Returns the result of _req. */
  async function setWorkspaceDefaultKit(teamId, kitId) {
    if (!teamId) return null;
    return _req('PATCH', '/teams/' + encodeURIComponent(teamId), {
      default_brand_kit_id: kitId || null,
    });
  }

  /**
   * Mount a compact "Often used" swatch row into parentEl.
   * onPick(hex) called when user clicks a swatch.
   */
  async function mountFrequentColors(parentEl, onPick, opts) {
    if (!parentEl || !parentEl.appendChild) return null;
    opts = opts || {};
    let host = parentEl.querySelector('[data-spine-frequent-colors]');
    if (!host) {
      host = global.document.createElement('div');
      host.setAttribute('data-spine-frequent-colors', '1');
      host.style.cssText = [
        'display:flex', 'flex-wrap:wrap', 'gap:4px', 'align-items:center',
        'margin:' + (opts.margin || '6px 0 0'), 'min-height:18px',
      ].join(';');
      parentEl.appendChild(host);
    }
    const signals = await frequentColors(opts.limit || 10);
    const key = signals.map(/** Select s.value. */ function (s) { return s.value; }).join('|');
    if (host.dataset.spineKey === key && (!key || host.childNodes.length)) return host;
    host.dataset.spineKey = key;
    if (!signals.length) {
      host.innerHTML = '';
      host.style.display = 'none';
      return host;
    }
    host.style.display = 'flex';
    host.innerHTML = '';
    const label = global.document.createElement('span');
    label.textContent = opts.label || 'Often used';
    label.style.cssText = 'font-size:10px;color:var(--text-tertiary,#9C9A91);margin-right:4px;width:100%';
    host.appendChild(label);
    signals.forEach(/** Update btn.type, btn.title, btn.style.cssText from signals. */ function (s) {
      const btn = global.document.createElement('button');
      btn.type = 'button';
      btn.title = s.value;
      btn.style.cssText = [
        'width:16px', 'height:16px', 'border-radius:3px', 'padding:0',
        'border:1px solid rgba(0,0,0,0.12)', 'cursor:pointer',
        'background:' + s.value,
      ].join(';');
      btn.addEventListener('click', /** Handle click for btn; run e.preventDefault and e.stopPropagation. */ function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof onPick === 'function') onPick(s.value);
        recordColor(s.value);
      });
      host.appendChild(btn);
    });
    return host;
  }

  /**
   * Mount "Often used" font chips into parentEl.
   * onPick(fontStack) when a chip is clicked.
   */
  async function mountFrequentFonts(parentEl, onPick, opts) {
    if (!parentEl || !parentEl.appendChild) return null;
    opts = opts || {};
    let host = parentEl.querySelector('[data-spine-frequent-fonts]');
    if (!host) {
      host = global.document.createElement('div');
      host.setAttribute('data-spine-frequent-fonts', '1');
      host.style.cssText = [
        'display:flex', 'flex-wrap:wrap', 'gap:4px', 'align-items:center',
        'margin:' + (opts.margin || '6px 0 0'), 'min-height:18px',
      ].join(';');
      parentEl.appendChild(host);
    }
    const signals = await frequentFonts(opts.limit || 8);
    const key = signals.map(/** Select s.value. */ function (s) { return s.value; }).join('|');
    if (host.dataset.spineKey === key && (!key || host.childNodes.length)) return host;
    host.dataset.spineKey = key;
    if (!signals.length) {
      host.innerHTML = '';
      host.style.display = 'none';
      return host;
    }
    host.style.display = 'flex';
    host.innerHTML = '';
    const label = global.document.createElement('span');
    label.textContent = opts.label || 'Often used';
    label.style.cssText = 'font-size:10px;color:var(--text-tertiary,#9C9A91);margin-right:4px;width:100%';
    host.appendChild(label);
    signals.forEach(/** Update btn.type, btn.title, btn.textContent from signals. */ function (s) {
      const btn = global.document.createElement('button');
      btn.type = 'button';
      btn.title = s.value;
      btn.textContent = fontShortLabel(s.value);
      btn.style.cssText = [
        'font-size:10px', 'padding:2px 7px', 'border-radius:4px',
        'border:1px solid rgba(0,0,0,0.12)', 'cursor:pointer',
        'background:var(--surface,#fff)', 'color:var(--text-primary,#18180F)',
        'font-family:' + s.value, 'max-width:120px',
        'overflow:hidden', 'text-overflow:ellipsis', 'white-space:nowrap',
      ].join(';');
      btn.addEventListener('click', /** Handle click for btn; run e.preventDefault and e.stopPropagation. */ function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof onPick === 'function') onPick(s.value);
        recordFont(s.value);
      });
      host.appendChild(btn);
    });
    return host;
  }

  /**
   * Mount "Recent assets" thumbs into parentEl.
   * onPick({ id, url, name }) when a thumb is clicked.
   */
  async function mountFrequentAssets(parentEl, onPick, opts) {
    if (!parentEl || !parentEl.appendChild) return null;
    opts = opts || {};
    let host = parentEl.querySelector('[data-spine-frequent-assets]');
    if (!host) {
      host = global.document.createElement('div');
      host.setAttribute('data-spine-frequent-assets', '1');
      host.style.cssText = [
        'display:flex', 'flex-wrap:wrap', 'gap:6px', 'align-items:flex-start',
        'margin:' + (opts.margin || '8px 0 0'), 'min-height:24px',
      ].join(';');
      if (opts.prepend && parentEl.firstChild) parentEl.insertBefore(host, parentEl.firstChild);
      else parentEl.appendChild(host);
    }
    if (!opts.quiet && !host.dataset.spineKey && window.moreLoad) moreLoad.pane(host, 'Loading assets…');
    let items;
    try {
      items = await resolveFrequentAssets(opts.limit || 8);
    } catch (err) {
      const msg = window.moreLoad
        ? moreLoad.say((err && err.message) || 'Couldn’t load recent assets')
        : 'Couldn’t load recent assets. Try again.';
      if (window.moreLoad) {
        moreLoad.failInline(host, {
          message: msg,
          retry: /** Retry the supplied value. */ function () { mountFrequentAssets(parentEl, onPick, opts); },
        });
      } else host.textContent = msg;
      return host;
    }
    const key = items.map(/** Select item.id. */ function (item) { return item.id; }).join('|');
    if (host.dataset.spineKey === key && (!key || host.childNodes.length)) return host;
    host.dataset.spineKey = key;
    if (!items.length) {
      host.innerHTML = '';
      host.style.display = 'none';
      return host;
    }
    host.style.display = 'flex';
    host.innerHTML = '';
    const label = global.document.createElement('span');
    label.textContent = opts.label || 'Recent assets';
    label.style.cssText = 'font-size:10px;color:var(--text-tertiary,#9C9A91);margin-right:4px;width:100%';
    host.appendChild(label);
    items.forEach(/** Update btn.type, btn.title, btn.style.cssText from items. */ function (item) {
      const btn = global.document.createElement('button');
      btn.type = 'button';
      btn.title = item.name || item.id;
      btn.style.cssText = [
        'width:' + (opts.thumbSize || 40) + 'px',
        'height:' + (opts.thumbSize || 40) + 'px',
        'padding:0', 'border-radius:6px', 'overflow:hidden',
        'border:1px solid rgba(0,0,0,0.12)', 'cursor:pointer',
        'background:#f3f4f6', 'flex-shrink:0',
      ].join(';');
      const img = global.document.createElement('img');
      img.src = item.url;
      img.alt = item.name || '';
      img.loading = 'lazy';
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
      btn.appendChild(img);
      btn.addEventListener('click', /** Handle click for btn; run e.preventDefault and e.stopPropagation. */ function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof onPick === 'function') onPick(item);
        recordAsset(item.id);
      });
      host.appendChild(btn);
    });
    return host;
  }

  const moreSpine = {
    init: init,
    currentTool: currentTool,
    record: record,
    recordColor: recordColor,
    recordFont: recordFont,
    recordAsset: recordAsset,
    frequent: frequent,
    frequentColors: frequentColors,
    frequentFonts: frequentFonts,
    frequentAssets: frequentAssets,
    resolveFrequentAssets: resolveFrequentAssets,
    listCloudAssets: listCloudAssets,
    findCloudAssetByUrl: findCloudAssetByUrl,
    harvestAssetsFromText: harvestAssetsFromText,
    fontShortLabel: fontShortLabel,
    listBrandKits: listBrandKits,
    getBrandKit: getBrandKit,
    saveBrandKit: saveBrandKit,
    updateBrandKit: updateBrandKit,
    deleteBrandKit: deleteBrandKit,
    getActiveTeamId: getActiveTeamId,
    setActiveTeamId: setActiveTeamId,
    rememberProject: rememberProject,
    resumeTarget: resumeTarget,
    getWorkspaceDefaultKit: getWorkspaceDefaultKit,
    setWorkspaceDefaultKit: setWorkspaceDefaultKit,
    mountFrequentColors: mountFrequentColors,
    mountFrequentFonts: mountFrequentFonts,
    mountFrequentAssets: mountFrequentAssets,
    TOOLS: TOOLS,
  };

  global.moreSpine = moreSpine;
})(typeof window !== 'undefined' ? window : globalThis);
