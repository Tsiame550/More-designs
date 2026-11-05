/**
 * settings.js — more Design Tool
 * Fully functional settings — persisted to localStorage, real UI impact.
 */

const Settings = (/** Initialize the settings module in its private scope. */ function () {

  const STORE_KEY = 'more_settings';

  // ── Defaults ───────────────────────────────────────────────────────────────
  const DEFAULTS = {
    // Profile
    displayName:  '',
    username:     '',
    email:        '',
    bio:          '',
    website:      '',
    location:     '',
    avatarLetter: '',
    avatarColor:  '#1A56DB',
    googleLinked: false,

    // Appearance
    canvasBg:     '#E8E8E8',
    uiDensity:    'default',       // compact | default | comfortable
    reduceMotion: false,

    // Editor
    nudgeSmall:   1,
    nudgeLarge:   10,
    showRulers:   true,
    showGrid:     true,
    snapEnabled:  true,
    snapThreshold: 5,
    gridSize:     8,
    showLabels:   true,
    tooltips:     true,
    tooltipDelay: 300,
    tooltipShortcuts: true,

    // Zoom
    zoomTowardCursor: true,
    defaultZoom:  100,
    zoomStep:     10,

    // Panels
    sidebarWidth: 230,
    panelWidth:   292,

    // Fonts
    uiFont:       'system',        // system | inter | geist | roboto | mono
    googleFonts:  true,

    // Language
    language:     'en-US',

    // Auto-save
    autosave:     true,
    autosaveInterval: 60000,
    saveOnSwitch: true,

    // Units
    defaultUnit:  'px',
    baseFontSize: 16,
    devicePixelRatio: 2,

    // Code generation
    codeLanguage: 'html',
    semanticHTML: true,
    ariaAttrs:    true,
    cssTokens:    true,
    responsive:   true,
    darkMode:     false,
    indentStyle:  '2',             // 2 | 4 | tab
    quoteStyle:   'double',
    trailingCommas: true,
    semicolons:   true,

    // Export defaults
    exportScale:  2,
    exportFormat: 'png',
    exportHidden: false,

    // Collaboration
    showCursorLabel: true,
    showCollabCursors: true,
    showCommentPins: true,
    notifyMentions: true,
    notifyShared:   true,

    // Privacy
    analytics: true,
    crashReports: true,

    // Awards tracker
    awards: {}
  };

  let _prefs = { ...DEFAULTS };
  let _loadedKey = null;
  let modal, nav, content;

  /** Keep browser preferences separate for each signed-in account. */
  function _storageKey() {
    const userId = localStorage.getItem('more_user_id');
    return userId ? STORE_KEY + ':' + userId : STORE_KEY + ':anonymous';
  }

  // ── Persistence ────────────────────────────────────────────────────────────
  /** Load the supplied value. */
  function _load() {
    try {
      _loadedKey = _storageKey();
      let raw = localStorage.getItem(_loadedKey);
      if (!raw) {
        // Migrate editor preferences only; shared legacy profile/security data has no trusted owner.
        const legacy = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
        const safe = { ...legacy };
        ['displayName','username','email','bio','website','location','avatarLetter','avatarColor','googleLinked','passwordHash','hasPassword','awards'].forEach(function omitPersonalField(key) { delete safe[key]; });
        raw = JSON.stringify(safe);
      }
      if (raw) _prefs = { ...DEFAULTS, ...JSON.parse(raw) };
      delete _prefs.passwordHash;
      delete _prefs.hasPassword;
    } catch(e) { _prefs = { ...DEFAULTS }; }
  }

  /** Save the supplied value. Updates browser storage. */
  function _save() {
    try { localStorage.setItem(_storageKey(), JSON.stringify(_prefs)); }
    catch(e) { if (typeof UI !== 'undefined') UI.showToast('Settings could not be saved on this browser.', true); }
  }

  /** Read key. Returns key from _prefs. */
  function get(key)        { if (_loadedKey !== _storageKey()) _load(); return _prefs[key]; }
  /** Set key and value. */
  function set(key, value) { if (_loadedKey !== _storageKey()) _load(); _prefs[key] = value; _save(); _apply(key, value); }

  /** Require a successful authenticated response before reporting account changes. */
  async function _accountRequest(path, method, body) {
    const token = localStorage.getItem('more_api_token');
    if (!token) throw new Error('Please sign in to update your account.');
    const response = await fetch((window._more_API_BASE || 'http://localhost:3001') + path, {
      method,
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(function ignoreNonJson() { return {}; });
    if (!response.ok) throw new Error(data.error || 'Account update failed. Please try again.');
    return data;
  }

  // ── Apply a setting to the live UI ─────────────────────────────────────────
  // Helper: repaint canvas overlay after a setting changes visual state
  /** Compute repaint canvas. */
  function _repaintCanvas() {
    if (globalThis.CanvasOverlay) {
      CanvasOverlay.scheduleRender();
    } else if (globalThis.Canvas) {
      // Canvas not yet initialised — defer until after init
      setTimeout(/** Defer CanvasOverlay.scheduleRender until this scheduled callback. */ () => {
        if (globalThis.CanvasOverlay) CanvasOverlay.scheduleRender();
      }, 100);
    }
  }

  /** Apply key and value. */
  function _apply(key, value) {
    switch (key) {

      case 'canvasBg': {
        // Drive background exclusively via the CSS variable so it cascades to
        // both #canvas-wrapper and #canvas-viewport without any inline-style
        // override fighting it. Setting vp.style.background was wrong — an
        // inline style has higher specificity than var(--bg-canvas) so the
        // first color set would "stick" and further CSS var updates were invisible.
        document.documentElement.style.setProperty('--bg-canvas', value);
        // Also clear any previously-set inline style on the viewport (legacy cleanup)
        const vp = document.getElementById('canvas-viewport');
        if (vp) vp.style.background = '';
        // Live preview swatch on settings.html
        const preview = document.getElementById('settings-bg-preview');
        if (preview) preview.style.background = value;
        _repaintCanvas();
        break;
      }

      case 'uiFont':
        _applyFont(value);
        break;

      case 'uiDensity':
        _applyDensity(value);
        break;

      case 'reduceMotion':
        document.documentElement.style.setProperty(
          '--transition-fast', value ? '0ms' : '80ms');
        document.documentElement.style.setProperty(
          '--transition-base', value ? '0ms' : '140ms');
        document.documentElement.style.setProperty(
          '--transition-slow', value ? '0ms' : '220ms');
        break;

      case 'showRulers':
        if (typeof Canvas !== 'undefined' && Canvas.setRulers) Canvas.setRulers(value);
        else if (value) document.getElementById('btn-rulers')?.click();
        _repaintCanvas();
        break;

      case 'showGrid':
        if (value !== (typeof State !== 'undefined' && State.get('showGrid')))
          document.getElementById('btn-grid')?.click();
        _repaintCanvas();
        break;

      case 'snapEnabled':
        if (value !== (typeof State !== 'undefined' && State.get('snapEnabled')))
          document.getElementById('btn-snap')?.click();
        break;

      case 'showLabels': {
        // Labels are DOM sel-label elements — toggle via data attribute on surface
        const surface = document.getElementById('canvas-surface');
        const target  = surface || document.documentElement;
        if (value === false) {
          target.dataset.labels = 'off';
        } else {
          delete target.dataset.labels;
        }
        _repaintCanvas();
        break;
      }

      case 'gridSize': {
        // Update the CSS variable that controls the grid background-size
        const gs = Math.max(4, parseInt(value) || 8);
        document.documentElement.style.setProperty('--grid-size', gs + 'px');
        break;
      }

      case 'snapThreshold':
        // Canvas reads these via Settings.get() — repaint so grid redraws
        _repaintCanvas();
        break;

      case 'defaultZoom':
        // Applied on next Canvas.zoomReset(); nothing to do immediately
        break;

      case 'sidebarWidth':
        document.documentElement.style.setProperty('--sidebar-width', value + 'px');
        break;

      case 'panelWidth':
        document.documentElement.style.setProperty('--panel-width', value + 'px');
        break;

      case 'nudgeSmall':
      case 'nudgeLarge':
        // Canvas.js reads these via Settings.get() in the keydown handler
        break;

      case 'tooltips':
        document.documentElement.setAttribute('data-tooltips', value ? 'on' : 'off');
        break;

      case 'language':
        document.documentElement.lang = value.split('-')[0];
        // Full i18n would require a translation layer; we apply HTML lang at minimum
        break;

      case 'googleFonts':
        if (value) _loadGoogleFontsLink();
        break;
    }
  }

  /** Apply all. */
  function _applyAll() {
    Object.entries(_prefs).forEach(/** Apply _apply to this entry. */ ([k, v]) => _apply(k, v));
  }

  // ── Font loading ────────────────────────────────────────────────────────────
  const FONT_MAP = {
    system:  '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif',
    inter:   '"Inter", system-ui, sans-serif',
    geist:   '"Geist", "Inter", system-ui, sans-serif',
    roboto:  '"Roboto", system-ui, sans-serif',
    mono:    '"DM Mono", "Fira Code", monospace',
  };

  const GFONT_MAP = {
    inter:  'Inter:wght@300;400;500;600;700',
    roboto: 'Roboto:wght@300;400;500;700',
  };

  /** Apply font. */
  function _applyFont(val) {
    const family = FONT_MAP[val] || FONT_MAP.system;
    document.documentElement.style.setProperty('--font-ui', family);
    document.body.style.fontFamily = family;
    // Load from Google Fonts if needed
    if (GFONT_MAP[val] && _prefs.googleFonts) {
      _loadGFont(GFONT_MAP[val]);
    }
  }

  /** Load g font. */
  function _loadGFont(spec) {
    const id = 'gfont-' + spec.replace(/[^a-z]/gi, '_');
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id   = id;
    link.rel  = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(spec)}&display=swap`;
    document.head.appendChild(link);
  }

  /** Load google fonts link. */
  function _loadGoogleFontsLink() {
    _loadGFont(GFONT_MAP[_prefs.uiFont] || '');
  }

  // ── Density ─────────────────────────────────────────────────────────────────
  const DENSITY = {
    compact:     { topbarH: '38px', sidebarItemH: '26px', spaceMult: '0.8' },
    default:     { topbarH: '46px', sidebarItemH: '30px', spaceMult: '1'   },
    comfortable: { topbarH: '52px', sidebarItemH: '36px', spaceMult: '1.2' },
  };

  /** Apply density. */
  function _applyDensity(val) {
    const d = DENSITY[val] || DENSITY.default;
    document.documentElement.style.setProperty('--topbar-height', d.topbarH);
  }

  // ── Open / close ───────────────────────────────────────────────────────────
  /** Open input. */
  function open(panelId = 'profile') {
    if (!modal) _grab();
    if (!modal) return;
    modal.classList.remove('hidden');
    _switchPanel(panelId);
    _populateAll();
    if (typeof lucide !== 'undefined') lucide.createIcons();
    // Always hide the developer config notice from end users
    const _notice = _v('google-config-notice');
    if (_notice) _notice.style.display = 'none';
    // Fetch real account data from backend
    _fetchAndPopulateProfile();
  }

  // ── Fetch /auth/me and populate all profile fields ──────────────────────────
  // Called both from open() (modal mode) and from init() (standalone settings page).
  /** Fetch and populate profile. Performs a network request. */
  function _fetchAndPopulateProfile() {
    const token = localStorage.getItem('more_api_token');
    if (!token) return;
    const apiBase = window._more_API_BASE || 'http://localhost:3001';
    fetch(apiBase + '/auth/me', {
      headers: { Authorization: 'Bearer ' + token }
    })
    .then(async function requireProfileSuccess(r) { if (!r.ok) throw new Error('Profile update rejected (' + r.status + ')'); return r.json(); })
    .then(/** Continue the fetch and populate profile workflow after completion. */ data => {
      if (!data || !data.user) return;
      const u = data.user;
      // Authoritative fields come from the server — always overwrite local prefs
      if (u.name)     { _prefs.displayName = u.name; }
      if (u.email)    { _prefs.email       = u.email; }
      // Extended profile fields (server may return empty string — still populate)
      if (u.username !== undefined) _prefs.username = u.username;
      if (u.bio      !== undefined) _prefs.bio      = u.bio;
      if (u.website  !== undefined) _prefs.website  = u.website;
      if (u.location !== undefined) _prefs.location = u.location;

      // Update avatar
      if (u.avatar_url) {
        _prefs.googleLinked = true;
        _prefs.avatarUrl    = u.avatar_url;
        const av = document.getElementById('settings-avatar-preview');
        if (av) {
          av.textContent = '';
          av.style.background = 'none';
          av.style.padding = '0';
          const img = document.createElement('img');
          img.src = u.avatar_url;
          img.style.cssText = 'width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;';
          img.onerror = /** Compute img.onerror. */ () => {
            if (img.parentNode === av) av.removeChild(img);
            av.style.background = '';
            av.textContent = (u.name || u.email || '?')[0].toUpperCase();
          };
          av.appendChild(img);
        }
        const badge = document.getElementById('s-google-badge');
        if (badge) {
          badge.textContent = '✓ Connected as ' + (u.email || 'Google Account');
          badge.className = 'settings-badge green';
          badge.style.display = '';
        }
        const hint = document.querySelector('.settings-avatar-hint');
        if (hint) hint.textContent = 'Profile photo from Google';
        _prefs.googleLinked = true;
        _showGoogleButtons();
      }

      // Refresh all form fields with authoritative data
      _populateProfile();
    })
    .catch(/** Ignore this rejected optional operation. */ () => {}); // silently fail if server is down
  }

  /** Close the supplied value. May navigate the current page. */
  function close() {
    if (!modal) _grab();
    // On the dedicated settings page, closing means going back to dashboard
    if (document.querySelector('.sp-layout')) {
      window.location.href = 'dashboard.html';
      return;
    }
    if (modal) modal.classList.add('hidden');
  }

  /** Compute grab. */
  function _grab() {
    modal   = document.getElementById('settings-modal');
    nav     = document.getElementById('settings-nav');
    content = document.getElementById('settings-content');
  }

  // ── Panel switching ─────────────────────────────────────────────────────────
  /** Compute switch panel. */
  function _switchPanel(id) {
    if (!nav || !content) return;
    nav.querySelectorAll('.settings-nav-item').forEach(/** Apply b.classList.remove to this entry. */ b => b.classList.remove('active'));
    content.querySelectorAll('.settings-panel').forEach(/** Apply p.classList.remove to this entry. */ p => p.classList.remove('active'));
    const navBtn = nav.querySelector(`[data-panel="${id}"]`);
    const panel  = document.getElementById(`panel-${id}`);
    if (navBtn) navBtn.classList.add('active');
    if (panel)  panel.classList.add('active');
    // Reveal deep-linked settings inside the compact standalone navigation.
    const category = navBtn?.closest('.settings-category');
    if (category) category.open = true;
    if (content) content.scrollTop = 0;
  }

  // ── Populate all fields from _prefs ────────────────────────────────────────
  /** Compute populate all. */
  function _populateAll() {
    _populateProfile();
    _populateAppearance();
    _populateBackgrounds();
    _populateEditor();
    _populateZoom();
    _populatePanels();
    _populateFonts();
    _populateLanguage();
    _populateAutosave();
    _populateUnits();
    _populateCodegen();
    _populateCodeformat();
    _populateExport();
    _populateAwards();
    _populateStorage();
    _populatePrivacy();
    _populateNudge();
    _populateSnap();
    _populateTooltips();
    _populateNotifications();
    _chk('s-cursor-label', _prefs.showCursorLabel);
    _chk('s-cursor-label-2', _prefs.showCursorLabel);
    _chk('s-collab-cursors', _prefs.showCollabCursors);
    _chk('s-collab-cursors-2', _prefs.showCollabCursors);
    _chk('s-comment-pins', _prefs.showCommentPins);
    _chk('s-show-resolved', _prefs.showResolved === true);
    _set('s-max-undo', _prefs.maxUndo || 100);
  }

  /** Compute v. Returns the result of document.getElementById. */
  function _v(id)         { return document.getElementById(id); }
  /** Set id and val. */
  function _set(id, val)  { const el = _v(id); if (el) el.value = val; }
  /** Compute chk. */
  function _chk(id, val)  { const el = _v(id); if (el) el.checked = !!val; }

  /** Compute populate profile. */
  function _populateProfile() {
    _set('s-display-name', _prefs.displayName);
    _set('s-username',     _prefs.username);
    _set('s-email',        _prefs.email);
    _set('s-bio',          _prefs.bio);
    _set('s-website',      _prefs.website);
    // Guard: never show email in location field
    const loc = (_prefs.location && _prefs.location !== _prefs.email) ? _prefs.location : '';
    _set('s-location', loc);
    // Make email field read-only — it's an auth field, not editable directly
    const emailEl = _v('s-email');
    if (emailEl) { emailEl.readOnly = true; emailEl.style.opacity = '0.7'; emailEl.title = 'Email is set by your account authentication'; }
    // Avatar
    const av = _v('settings-avatar-preview');
    if (av) {
      const letter = _prefs.displayName?.[0]?.toUpperCase()
                  || _prefs.email?.[0]?.toUpperCase()
                  || '?';
      av.textContent = letter;
      av.style.background = _prefs.avatarColor || '#1A56DB';
    }
    // Google badge
    const badge = _v('s-google-badge');
    if (badge) {
      badge.textContent = _prefs.googleLinked
        ? `✓ Connected as ${_prefs.email || 'Google Account'}`
        : 'Not connected';
      badge.className = 'settings-badge ' + (_prefs.googleLinked ? 'green' : '');
    }
  }

  /** Compute populate appearance. */
  function _populateAppearance() {
    // Density
    document.querySelectorAll('.settings-density-btn').forEach(/** Apply b.classList.toggle to this entry. */ b => {
      b.classList.toggle('active', b.dataset.density === _prefs.uiDensity);
    });
    _chk('s-reduce-motion', _prefs.reduceMotion);
  }

  /** Compute populate backgrounds. */
  function _populateBackgrounds() {
    const grid = _v('settings-bg-grid');
    if (!grid) return;
    grid.querySelectorAll('.settings-bg-swatch').forEach(/** Update s.innerHTML from grid.querySelectorAll. */ s => {
      const match = s.dataset.color === _prefs.canvasBg;
      s.classList.toggle('active', match);
      s.innerHTML = match ? '<span class="settings-bg-check">✓</span>' : '';
    });
    const hex = _v('s-bg-custom-hex');
    if (hex) hex.value = _prefs.canvasBg;
    const col = _v('s-bg-custom');
    if (col) col.value = _prefs.canvasBg;
    // Sync live preview
    const preview = _v('settings-bg-preview');
    if (preview) preview.style.background = _prefs.canvasBg;
  }

  /** Compute populate editor. */
  function _populateEditor() {
    _chk('s-show-rulers',   _prefs.showRulers);
    _chk('s-show-grid',     _prefs.showGrid);
    _chk('s-snap-enabled',  _prefs.snapEnabled);
    _chk('s-show-labels',   _prefs.showLabels);
  }

  /** Compute populate zoom. */
  function _populateZoom() {
    _chk('s-zoom-cursor',  _prefs.zoomTowardCursor);
    _set('s-zoom-step',    _prefs.zoomStep);
    _set('s-default-zoom', _prefs.defaultZoom);
  }

  /** Compute populate panels. */
  function _populatePanels() {
    _set('s-sidebar-width', _prefs.sidebarWidth);
    _set('s-panel-width',   _prefs.panelWidth);
  }

  /** Compute populate fonts. */
  function _populateFonts() {
    document.querySelectorAll('.settings-font-btn').forEach(/** Apply b.classList.toggle to this entry. */ b => {
      b.classList.toggle('active', b.dataset.font === _prefs.uiFont);
    });
    _chk('s-google-fonts', _prefs.googleFonts);
  }

  /** Compute populate language. */
  function _populateLanguage() {
    _set('s-language', _prefs.language);
    if (typeof I18n !== 'undefined') {
      I18n.setLocale(I18n.fromSettingsLanguage(_prefs.language));
      I18n.applySettingsSelect();
    }
  }

  /** Compute populate autosave. */
  function _populateAutosave() {
    _chk('s-autosave',        _prefs.autosave);
    _set('s-autosave-interval', _prefs.autosaveInterval);
    _chk('s-save-on-switch',  _prefs.saveOnSwitch);
  }

  /** Compute populate units. */
  function _populateUnits() {
    _set('s-default-unit',      _prefs.defaultUnit);
    _set('s-base-font-size',    _prefs.baseFontSize);
    _set('s-device-pixel-ratio', _prefs.devicePixelRatio);
  }

  /** Compute populate codegen. */
  function _populateCodegen() {
    _set('s-code-language',  _prefs.codeLanguage);
    _chk('s-semantic-html',  _prefs.semanticHTML);
    _chk('s-aria-attrs',     _prefs.ariaAttrs);
    _chk('s-css-tokens',     _prefs.cssTokens);
    _chk('s-responsive',     _prefs.responsive);
    _chk('s-dark-mode',      _prefs.darkMode);
  }

  /** Compute populate codeformat. */
  function _populateCodeformat() {
    _set('s-indent-style',    _prefs.indentStyle);
    _set('s-quote-style',     _prefs.quoteStyle);
    _chk('s-trailing-commas', _prefs.trailingCommas);
    _chk('s-semicolons',      _prefs.semicolons);
  }

  /** Compute populate export. */
  function _populateExport() {
    _set('s-export-scale',  _prefs.exportScale);
    _set('s-export-format', _prefs.exportFormat);
    _chk('s-export-hidden', _prefs.exportHidden);
  }

  /** Compute populate awards. */
  function _populateAwards() {
    const list = _v('awards-list');
    if (!list) return;
    const earned = Object.values(_prefs.awards || {}).filter(Boolean);
    if (earned.length === 0) {
      list.innerHTML = '<p class="awards-empty">No awards yet. Keep designing!</p>';
    } else {
      list.innerHTML = earned.map(/** Build the formatted text. */ a => `
        <div class="award-card earned">
          <div class="award-name">${a.name}</div>
          <div class="award-desc">${a.desc}</div>
          <div class="award-date">${a.date}</div>
        </div>`).join('');
    }
  }

  /** Compute populate storage. */
  function _populateStorage() {
    const used = _getStorageUsed();
    const bar  = _v('s-storage-fill');
    const lbl  = _v('s-storage-label');
    const pct  = Math.min(100, Math.round(used / (5 * 1024 * 1024) * 100));
    if (bar) bar.style.width = pct + '%';
    if (lbl) lbl.textContent = _fmtBytes(used) + ' used of ~5 MB';
  }

  /** Compute populate privacy. */
  function _populatePrivacy() {
    _chk('s-analytics',     _prefs.analytics);
    _chk('s-crash-reports', _prefs.crashReports);
  }

  /** Compute populate nudge. */
  function _populateNudge() {
    _set('s-nudge-small', _prefs.nudgeSmall);
    _set('s-nudge-large', _prefs.nudgeLarge);
  }

  /** Compute populate snap. */
  function _populateSnap() {
    _set('s-grid-size',       _prefs.gridSize);
    _set('s-snap-threshold',  _prefs.snapThreshold);
  }

  /** Compute populate tooltips. */
  function _populateTooltips() {
    _chk('s-tooltips',            _prefs.tooltips);
    _set('s-tooltip-delay',       _prefs.tooltipDelay);
    _chk('s-tooltip-shortcuts',   _prefs.tooltipShortcuts);
  }

  /** Compute populate notifications. */
  function _populateNotifications() {
    _chk('s-notify-mentions', _prefs.notifyMentions);
    _chk('s-notify-shared',   _prefs.notifyShared);
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  // Storage usage is computed by UI._lsUsage() — single source of truth.
  /** Read storage used. Returns total. */
  function _getStorageUsed() {
    if (typeof UI !== 'undefined' && typeof UI._lsUsage === 'function') return UI._lsUsage();
    // Fallback if UI not yet initialised
    let total = 0;
    try { for (const key of Object.keys(localStorage)) total += (localStorage.getItem(key) || '').length * 2; } catch(e) {}
    return total;
  }

  /** Compute fmt bytes. */
  function _fmtBytes(bytes) {
    if (bytes < 1024)        return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(2) + ' MB';
  }

  // ── Google Sign-In ─────────────────────────────────────────────────────────
  /** Initialize google auth. */
  function _initGoogleAuth() {
    const btn = _v('btn-google-signin');
    if (!btn) return;

    btn.addEventListener('click', /** Handle click for btn; update window.location.href. May navigate the current page. */ () => {
      // Use the backend Google OAuth flow (same as the main login button)
      const apiBase = window._more_API_BASE || 'http://localhost:3001';
      window.location.href = apiBase + '/auth/google';
    });

    const disconnectBtn = _v('btn-google-disconnect');
    if (disconnectBtn) {
      disconnectBtn.addEventListener('click', /** Handle click for disconnectBtn; run _save and _populateProfile. */ () => {
        _prefs.googleLinked = false;
        _save();
        _populateProfile();
        _showGoogleButtons();
      });
    }
  }

  /** Show config notice. */
  function _showConfigNotice() {
    // Never show the CLIENT_ID developer notice to end users
    const notice = _v('google-config-notice');
    if (notice) notice.style.display = 'none';
  }

  /** Fetch google profile. Performs a network request. */
  function _fetchGoogleProfile(token) {
    fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: 'Bearer ' + token }
    })
    .then(/** Decode the response JSON. */ r => r.json())
    .then(/** Continue the fetch google profile workflow after completion. */ data => {
      _prefs.googleLinked = true;
      _prefs.email        = data.email || _prefs.email;
      _prefs.displayName  = _prefs.displayName || data.name || '';
      _prefs.avatarColor  = '#10B981';
      _save();
      _populateProfile();
      _showGoogleButtons();
      if (typeof UI !== 'undefined') UI.showToast('Google account connected ✓');
    })
    .catch(/** Handle a rejected fetch google profile operation; run UI.showToast. */ () => {
      if (typeof UI !== 'undefined') UI.showToast('Google sign-in failed');
    });
  }

  /** Show google buttons. */
  function _showGoogleButtons() {
    const signIn     = _v('btn-google-signin');
    const disconnect = _v('btn-google-disconnect');
    const badge      = _v('s-google-badge');
    if (signIn)     signIn.style.display     = _prefs.googleLinked ? 'none'         : '';
    if (disconnect) disconnect.style.display = _prefs.googleLinked ? 'inline-flex'  : 'none';
    if (badge)      badge.style.display      = _prefs.googleLinked ? 'inline-flex'  : 'none';
  }

  // ── Wire all interactive controls ─────────────────────────────────────────
  /** Bind controls. */
  function _bindControls() {

    // ── Profile ──
    const saveProfileBtn = _v('btn-save-profile');
    if (saveProfileBtn) {
      saveProfileBtn.addEventListener('click', /** Handle click for saveProfileBtn; run _v and set. Performs a network request. */ () => {
        const name     = _v('s-display-name')?.value.trim() || '';
        const username = _v('s-username')?.value.trim()     || '';
        const bio      = _v('s-bio')?.value.trim()          || '';
        const website  = _v('s-website')?.value.trim()      || '';
        const location = _v('s-location')?.value.trim()     || '';
        // Note: email field is read-only (comes from auth) — never overwrite
        // with whatever happens to be in the input, to avoid the email-in-location bug.
        set('displayName', name);
        set('username',    username);
        set('bio',         bio);
        set('website',     website);
        set('location',    location);

        // Persist to backend so data survives across devices/browsers
        const token = localStorage.getItem('more_api_token');
        if (token) {
          const apiBase = window._more_API_BASE || 'http://localhost:3001';
          fetch(apiBase + '/auth/me', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify({ name, username, bio, website, location })
          })
          .then(async function requireProfileSuccess(r) { if (!r.ok) throw new Error('Profile update rejected (' + r.status + ')'); return r.json(); })
          .then(/** Continue the bind controls workflow after completion. */ async data => {
            if (data && data.user) {
              // Sync any server-side normalisation back into prefs
              const u = data.user;
              if (u.name)     _prefs.displayName = u.name;
              if (u.username !== undefined) _prefs.username = u.username;
              if (u.bio      !== undefined) _prefs.bio      = u.bio;
              if (u.website  !== undefined) _prefs.website  = u.website;
              if (u.location !== undefined) _prefs.location = u.location;
              _save();
            }
            _populateProfile();
            if (typeof UI !== 'undefined') UI.showToast('Profile saved ✓');
            else await MoreDialog.alert('Profile saved');
          })
          .catch(/** Handle a rejected bind controls operation; run _populateProfile and UI.showToast. */ () => {
            // Offline — saved locally only
            _populateProfile();
            if (typeof UI !== 'undefined') UI.showToast('Saved on this browser only. Cloud profile was not updated.', true);
          });
        } else {
          _populateProfile();
          if (typeof UI !== 'undefined') UI.showToast('Profile saved');
        }
      });
    }

    // Live avatar update
    ['s-display-name','s-email'].forEach(/** Apply _v to this entry. */ id => {
      _v(id)?.addEventListener('input', /** Handle input for _v; run _v and toUpperCase. */ () => {
        const av = _v('settings-avatar-preview');
        if (!av) return;
        const name  = _v('s-display-name')?.value || '';
        const email = _v('s-email')?.value         || '';
        av.textContent = (name[0] || email[0] || '?').toUpperCase();
      });
    });

    // ── Canvas background ──
    _v('settings-bg-grid')?.addEventListener('click', /** Handle click for _v; run e.target.closest and set. */ e => {
      const s = e.target.closest('.settings-bg-swatch');
      if (!s) return;
      set('canvasBg', s.dataset.color);
      _populateBackgrounds();
    });

    _v('btn-apply-custom-bg')?.addEventListener('click', /** Handle click for _v; run _v and color.startsWith. */ () => {
      let color = _v('s-bg-custom-hex')?.value.trim()
               || _v('s-bg-custom')?.value
               || '#2C2C2C';
      if (!color.startsWith('#')) color = '#' + color;
      set('canvasBg', color);
      _populateBackgrounds();
    });

    _v('s-bg-custom')?.addEventListener('input', /** Handle input for _v; run _v. */ e => {
      const hex = _v('s-bg-custom-hex');
      if (hex) hex.value = e.target.value;
    });

    // ── Appearance ──
    document.querySelectorAll('.settings-density-btn').forEach(/** Apply b.addEventListener to this entry. */ b => {
      b.addEventListener('click', /** Handle click for b; run set and _populateAppearance. */ () => {
        set('uiDensity', b.dataset.density);
        _populateAppearance();
      });
    });

    _v('s-reduce-motion')?.addEventListener('change', /** Handle change for _v; run set. */ e => set('reduceMotion', e.target.checked));

    // ── Fonts ──
    document.querySelectorAll('.settings-font-btn').forEach(/** Apply b.addEventListener to this entry. */ b => {
      b.addEventListener('click', /** Handle click for b; run set and _populateFonts. */ () => {
        set('uiFont', b.dataset.font);
        _populateFonts();
        if (typeof UI !== 'undefined') UI.showToast('Font updated');
      });
    });

    _v('s-google-fonts')?.addEventListener('change', /** Handle change for _v; run set. */ e => {
      set('googleFonts', e.target.checked);
    });

    // ── Language ──
    _v('s-language')?.addEventListener('change', /** Handle change for _v; run set and I18n.setLocale. */ e => {
      set('language', e.target.value);
      if (typeof I18n !== 'undefined') {
        I18n.setLocale(I18n.fromSettingsLanguage(e.target.value));
      }
      if (typeof UI !== 'undefined') UI.showToast('Language updated');
    });

    // ── Editor toggles ──
    _v('s-show-rulers')?.addEventListener('change',  /** Handle change for _v; run set. */ e => set('showRulers',  e.target.checked));
    _v('s-show-grid')?.addEventListener('change',    /** Handle change for _v; run set. */ e => set('showGrid',    e.target.checked));
    _v('s-snap-enabled')?.addEventListener('change', /** Handle change for _v; run set. */ e => set('snapEnabled', e.target.checked));
    _v('s-show-labels')?.addEventListener('change',  /** Handle change for _v; run set. */ e => set('showLabels',  e.target.checked));

    // ── Snap ──
    _v('s-grid-size')?.addEventListener('change', /** Handle change for _v; run parseInt and set. */ e => {
      const v = parseInt(e.target.value);
      if (v >= 1 && v <= 256) set('gridSize', v);
    });
    _v('s-snap-threshold')?.addEventListener('change', /** Handle change for _v; run parseInt and set. */ e => {
      const v = parseInt(e.target.value);
      if (v >= 1 && v <= 50) set('snapThreshold', v);
    });

    // ── Nudge ──
    _v('s-nudge-small')?.addEventListener('change', /** Handle change for _v; run parseFloat and set. */ e => {
      const v = parseFloat(e.target.value);
      if (v > 0) set('nudgeSmall', v);
    });
    _v('s-nudge-large')?.addEventListener('change', /** Handle change for _v; run parseFloat and set. */ e => {
      const v = parseFloat(e.target.value);
      if (v > 0) set('nudgeLarge', v);
    });

    // ── Zoom ──
    _v('s-zoom-step')?.addEventListener('change', /** Handle change for _v; run parseInt and set. */ e => {
      const v = parseInt(e.target.value);
      if (v >= 1 && v <= 100) set('zoomStep', v);
    });
    _v('s-default-zoom')?.addEventListener('change', /** Handle change for _v; run set and parseInt. */ e => {
      set('defaultZoom', parseInt(e.target.value) || 100);
    });
    _v('s-zoom-cursor')?.addEventListener('change', /** Handle change for _v; run set. */ e => set('zoomTowardCursor', e.target.checked));

    // ── Panels ──
    _v('s-sidebar-width')?.addEventListener('change', /** Handle change for _v; run parseInt and set. */ e => {
      const v = parseInt(e.target.value);
      if (v >= 160 && v <= 500) { set('sidebarWidth', v); }
    });
    _v('s-panel-width')?.addEventListener('change', /** Handle change for _v; run parseInt and set. */ e => {
      const v = parseInt(e.target.value);
      if (v >= 200 && v <= 600) { set('panelWidth', v); }
    });

    // ── Tooltips ──
    _v('s-tooltips')?.addEventListener('change',          /** Handle change for _v; run set. */ e => set('tooltips',         e.target.checked));
    _v('s-tooltip-delay')?.addEventListener('change',     /** Handle change for _v; run set and parseInt. */ e => set('tooltipDelay',     parseInt(e.target.value)));
    _v('s-tooltip-shortcuts')?.addEventListener('change', /** Handle change for _v; run set. */ e => set('tooltipShortcuts', e.target.checked));

    // ── Auto-save ──
    _v('s-autosave')?.addEventListener('change',         /** Handle change for _v; run set. */ e => set('autosave',         e.target.checked));
    _v('s-autosave-interval')?.addEventListener('change', /** Handle change for _v; run set and parseInt. */ e => set('autosaveInterval', parseInt(e.target.value)));
    _v('s-save-on-switch')?.addEventListener('change',   /** Handle change for _v; run set. */ e => set('saveOnSwitch',     e.target.checked));

    // ── Units ──
    _v('s-default-unit')?.addEventListener('change',       /** Handle change for _v; run set. */ e => set('defaultUnit',       e.target.value));
    _v('s-base-font-size')?.addEventListener('change',     /** Handle change for _v; run set and parseInt. */ e => set('baseFontSize',      parseInt(e.target.value)));
    _v('s-device-pixel-ratio')?.addEventListener('change', /** Handle change for _v; run set and parseInt. */ e => set('devicePixelRatio',  parseInt(e.target.value)));

    // ── Code generation ──
    _v('s-code-language')?.addEventListener('change',  /** Handle change for _v; run set. */ e => set('codeLanguage',  e.target.value));
    _v('s-semantic-html')?.addEventListener('change',  /** Handle change for _v; run set. */ e => set('semanticHTML',  e.target.checked));
    _v('s-aria-attrs')?.addEventListener('change',     /** Handle change for _v; run set. */ e => set('ariaAttrs',     e.target.checked));
    _v('s-css-tokens')?.addEventListener('change',     /** Handle change for _v; run set. */ e => set('cssTokens',     e.target.checked));
    _v('s-responsive')?.addEventListener('change',     /** Handle change for _v; run set. */ e => set('responsive',    e.target.checked));
    _v('s-dark-mode')?.addEventListener('change',      /** Handle change for _v; run set. */ e => set('darkMode',      e.target.checked));

    // ── Code format ──
    _v('s-indent-style')?.addEventListener('change',    /** Handle change for _v; run set. */ e => set('indentStyle',    e.target.value));
    _v('s-quote-style')?.addEventListener('change',     /** Handle change for _v; run set. */ e => set('quoteStyle',     e.target.value));
    _v('s-trailing-commas')?.addEventListener('change', /** Handle change for _v; run set. */ e => set('trailingCommas', e.target.checked));
    _v('s-semicolons')?.addEventListener('change',      /** Handle change for _v; run set. */ e => set('semicolons',     e.target.checked));

    // ── Export ──
    _v('s-export-scale')?.addEventListener('change',  /** Handle change for _v; run set and parseInt. */ e => set('exportScale',  parseInt(e.target.value)));
    _v('s-export-format')?.addEventListener('change', /** Handle change for _v; run set. */ e => set('exportFormat', e.target.value));
    _v('s-export-hidden')?.addEventListener('change', /** Handle change for _v; run set. */ e => set('exportHidden', e.target.checked));

    // ── Notifications ──
    _v('s-notify-mentions')?.addEventListener('change', /** Handle change for _v; run set and UI.showToast. */ e => {
      set('notifyMentions', e.target.checked);
      if (typeof UI !== 'undefined') UI.showToast(e.target.checked ? '🔔 Mention notifications on' : 'Mention notifications off');
    });
    _v('s-notify-shared')?.addEventListener('change', /** Handle change for _v; run set and UI.showToast. */ e => {
      set('notifyShared', e.target.checked);
      if (typeof UI !== 'undefined') UI.showToast(e.target.checked ? '🔔 Share notifications on' : 'Share notifications off');
    });

    // Expose notification dispatcher globally so Comments.js can fire it
    window.Notifications = {
      /** Compute mention. */ mention(from, text) {
        if (!get('notifyMentions')) return;
        _spawnDesktopNotification(`${from} mentioned you`, text);
        if (typeof UI !== 'undefined') UI.showToast(`💬 ${from} mentioned you: "${text.slice(0,40)}"`);
      },
      /** Compute shared. */ shared(from, fileName) {
        if (!get('notifyShared')) return;
        _spawnDesktopNotification('File shared with you', `${from} shared "${fileName}"`);
        if (typeof UI !== 'undefined') UI.showToast(`📎 ${from} shared "${fileName}"`);
      },
    };

    /** Compute spawn desktop notification. */
    function _spawnDesktopNotification(title, body) {
      if (!('Notification' in window)) return;
      if (Notification.permission === 'granted') {
        new Notification(title, { body, icon: '/favicon.ico' });
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then(/** Continue the spawn desktop notification workflow after completion. */ p => {
          if (p === 'granted') new Notification(title, { body });
        });
      }
    }

    // ── Privacy ──
    _v('s-analytics')?.addEventListener('change',     /** Handle change for _v; run set. */ e => set('analytics',    e.target.checked));
    _v('s-crash-reports')?.addEventListener('change', /** Handle change for _v; run set. */ e => set('crashReports', e.target.checked));
    _v('btn-download-data')?.addEventListener('click', /** Handle click for _v; run Blob and document.createElement. */ () => {
      const data = JSON.stringify(_prefs, null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const a    = document.createElement('a');
      a.href     = URL.createObjectURL(blob);
      a.download = 'more-settings.json';
      a.click();
    });

    // ── Storage ──
    _v('btn-clear-cache')?.addEventListener('click', async function clearDisposableCache() {
      try {
        // Cache Storage contains downloaded resources, never account tokens or drafts.
        const names = window.caches ? await caches.keys() : [];
        const disposable = names.filter(function isMoreAssetCache(name) { return /^more-(static|assets)-/.test(name); });
        await Promise.all(disposable.map(function deleteAssetCache(name) { return caches.delete(name); }));
        _populateStorage();
        if (typeof UI !== 'undefined') UI.showToast(disposable.length ? 'Downloaded asset cache cleared. Drafts and login kept.' : 'No temporary asset cache to clear. Drafts and login kept.');
      } catch (error) {
        if (typeof UI !== 'undefined') UI.showToast('Could not clear temporary cache.', true);
      }
    });

    _v('btn-clear-all')?.addEventListener('click', /** Handle click for _v; run MoreDialog.confirm and localStorage.clear. Updates browser storage. */ async () => {
      if (!await MoreDialog.confirm('Delete all local data? This cannot be undone.')) return;
      try {
        localStorage.clear();
        location.reload();
      } catch(e) {}
    });


    // ── Password change — SHA-256 via Web Crypto ──
    _v('btn-change-password')?.addEventListener('click', /** Handle click for _v; run _v and _showMsg. */ async () => {
      const cur  = _v('s-cur-password')?.value;
      const nw   = _v('s-new-password')?.value;
      const conf = _v('s-confirm-password')?.value;
      const msg  = _v('password-msg');

      /** Show msg. */
      function _showMsg(text, ok) {
        if (!msg) return;
        msg.style.display = 'block';
        msg.style.color = ok ? 'var(--success, #16a34a)' : 'var(--danger, #dc2626)';
        msg.textContent = text;
      }

      if (!cur || !nw || !conf) { _showMsg('Please fill all fields.', false); return; }
      if (nw !== conf)           { _showMsg('New passwords do not match.', false); return; }
      if (nw.length < 8)         { _showMsg('Password must be at least 8 characters.', false); return; }
      if (/^\s|\s$/.test(nw))    { _showMsg('Password cannot start or end with a space.', false); return; }

      try {
        await _accountRequest('/auth/me', 'PATCH', { password: nw, currentPassword: cur });
        delete _prefs.passwordHash;
        delete _prefs.hasPassword;
        _save();
        _showMsg('Password updated.', true);
        ['s-cur-password', 's-new-password', 's-confirm-password'].forEach(function clearPassword(id) { _v(id).value = ''; });
      } catch (error) {
        _showMsg(error.message, false);
      }
    });

    _v('btn-signout-all')?.addEventListener('click', async function signOutOtherSessions() {
      try {
        await _accountRequest('/auth/logout-others', 'POST');
        if (typeof UI !== 'undefined') UI.showToast('Other sessions signed out');
      } catch (error) {
        if (typeof UI !== 'undefined') UI.showToast(error.message, true);
      }
    });

    // ── Sign out (same path as the account shell) ──
    _v('btn-signout')?.addEventListener('click', /** Handle click for _v; run MoreDialog.confirm and AccountPages.signOut. May navigate the current page. */ async () => {
      if (!await MoreDialog.confirm('Sign out?')) return;
      if (window.AccountPages && typeof AccountPages.signOut === 'function') {
        AccountPages.signOut();
        return;
      }
      if (window.moreAuthBypass && typeof moreAuthBypass.signOut === 'function') moreAuthBypass.signOut();
      window.location.href = 'login.html';
    });

    _v('btn-delete-account')?.addEventListener('click', /** Handle click for _v; run MoreDialog.prompt and phrase.trim.toLowerCase. Performs a network request and updates browser storage and may navigate the current page. */ async () => {
      const phrase = await MoreDialog.prompt('Type delete my account to permanently delete your more account and cloud data:');
      if (!phrase || phrase.trim().toLowerCase() !== 'delete my account') {
        if (phrase != null) {
          if (typeof UI !== 'undefined' && UI.showToast) UI.showToast('Confirmation text did not match', true);
        }
        return;
      }
      const token = localStorage.getItem('more_api_token');
      const apiBase = window._more_API_BASE || 'http://localhost:3001';
      try {
        if (token) {
          const r = await fetch(apiBase + '/auth/me', {
            method: 'DELETE',
            headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
          });
          if (!r.ok) {
            const d = await r.json().catch(/** Handle a rejected bind controls operation. */ () => ({}));
            throw new Error(d.error || ('Delete failed (' + r.status + ')'));
          }
        }
        localStorage.clear();
        sessionStorage.clear();
        window.location.href = 'index.html';
      } catch (e) {
        if (typeof UI !== 'undefined' && UI.showToast) UI.showToast(e.message || 'Could not delete account', true);
        else await MoreDialog.alert(e.message || 'Could not delete account');
      }
    });

    // ── Session info ──
    const sessionDetail = _v('s-session-detail');
    if (sessionDetail) sessionDetail.textContent = navigator.platform + ' · ' + (navigator.userAgent.match(/Chrome|Firefox|Safari|Edge/)?.[0] || 'Browser');
    const sessionId = _v('s-session-id');
    if (sessionId) sessionId.textContent = (location.hash.match(/room=([a-z0-9]+)/i)?.[1] || 'local').toUpperCase();

    // ── Library ──
    _v('btn-add-library')?.addEventListener('click', /** Handle click for _v; run _v and localStorage.getItem. Updates browser storage. */ () => {
      const url = _v('s-library-url')?.value.trim();
      const msg = _v('library-msg');
      if (!url) { if (msg) { msg.style.display='block'; msg.style.color='var(--danger,#ef4444)'; msg.textContent='Please enter a library URL or ID.'; } return; }
      // Store the library entry
      const libs = JSON.parse(localStorage.getItem('more_libraries') || '[]');
      if (libs.find(/** Match l.url to url. */ l => l.url === url)) {
        if (msg) { msg.style.display='block'; msg.style.color='var(--danger,#ef4444)'; msg.textContent='Library already added.'; }
        return;
      }
      const name = url.split('/').pop().replace(/\.(json|js)$/, '') || 'Custom Library';
      libs.push({ url, name, enabled: true, addedAt: Date.now() });
      localStorage.setItem('more_libraries', JSON.stringify(libs));
      if (msg) { msg.style.display='block'; msg.style.color='var(--success,#10b981)'; msg.textContent=`✓ Library "${name}" added.`; }
      const inp = _v('s-library-url'); if (inp) inp.value = '';
      if (typeof UI !== 'undefined') UI.showToast(`Library added: ${name}`);
    });

    // ── Sharing — room link ──
    const roomLinkEl = _v('s-room-link');
    if (roomLinkEl) roomLinkEl.value = location.origin + location.pathname + location.hash;
    _v('btn-copy-room-link')?.addEventListener('click', /** Handle click for _v. */ () => {
      const url = location.href;
      navigator.clipboard?.writeText(url).then(/** Continue the bind controls workflow after completion. */ () => {
        if (typeof UI !== 'undefined') UI.showToast('Room link copied!');
      });
    });

    // ── Presence panel mirrors cursors panel ──
    _v('s-cursor-label-2')?.addEventListener('change', /** Handle change for _v; run set and _v. */ e => {
      set('showCursorLabel', e.target.checked);
      const mirror = _v('s-cursor-label');
      if (mirror) mirror.checked = e.target.checked;
    });
    _v('s-collab-cursors-2')?.addEventListener('change', /** Handle change for _v; run set and _v. */ e => {
      set('showCollabCursors', e.target.checked);
      const mirror = _v('s-collab-cursors');
      if (mirror) mirror.checked = e.target.checked;
    });

    // ── Cursors panel ──
    _v('s-cursor-label')?.addEventListener('change',   /** Handle change for _v; run set. */ e => set('showCursorLabel',   e.target.checked));
    _v('s-collab-cursors')?.addEventListener('change', /** Handle change for _v; run set. */ e => set('showCollabCursors', e.target.checked));

    // ── Comments ──
    _v('s-comment-pins')?.addEventListener('change',  /** Handle change for _v; run set. */ e => set('showCommentPins', e.target.checked));
    _v('s-show-resolved')?.addEventListener('change', /** Handle change for _v; run set. */ e => set('showResolved',    e.target.checked));

    // ── Accessibility mirrors ──
    _v('s-a11y-motion')?.addEventListener('change', /** Handle change for _v; run set and _v. */ e => {
      set('reduceMotion', e.target.checked);
      const mirror = _v('s-reduce-motion');
      if (mirror) mirror.checked = e.target.checked;
    });
    _v('s-focus-rings')?.addEventListener('change', /** Handle change for _v; run document.documentElement.style.setProperty. */ e => {
      document.documentElement.style.setProperty(
        '--focus-ring-display', e.target.checked ? 'auto' : 'none');
    });

    // ── Performance ──
    _v('s-max-undo')?.addEventListener('change', /** Handle change for _v; run parseInt and _save. */ e => {
      const v = parseInt(e.target.value);
      if (v >= 10 && v <= 500) { _prefs.maxUndo = v; _save(); }
    });

    // ── Updates ──
    _v('btn-check-updates')?.addEventListener('click', /** Handle click for _v; run UI.showToast. */ () => {
      if (typeof UI !== 'undefined') UI.showToast('Automatic update checking is not available. Reload to load the latest deployed app.');
    });

    // ── Google Auth ──
    _initGoogleAuth();
  }

  // ── Award tracking (called from outside) ──────────────────────────────────
  /** Compute grant award. */
  function grantAward(id, name, desc) {
    if (_prefs.awards[id]) return;
    _prefs.awards[id] = { id, name, desc, date: new Date().toLocaleDateString() };
    _save();
    if (typeof UI !== 'undefined')
      UI.showToast(`🏆 Award unlocked: ${name}`);
  }

  // ── Init ───────────────────────────────────────────────────────────────────
  /** Initialize the supplied value. */
  function init() {
    _load();
    // Apply saved preferences to the page immediately — this must happen
    // even on pages that have no settings modal (e.g. app.html, dashboard.html).
    _applyAll();

    _grab();
    if (!modal) {
      // No settings modal on this page — wire up the btn-settings link and stop.
      document.addEventListener('click', /** Handle click for document; run e.target.closest. May navigate the current page. */ e => {
        if (e.target.closest('#btn-settings')) {
          window.location.href = 'settings.html?panel=profile';
        }
      });
      return;
    }

    // On the standalone settings page (settings.html has .sp-layout),
    // open() is never called so we fetch profile data here directly.
    if (document.querySelector('.sp-layout')) {
      _populateAll();
      _fetchAndPopulateProfile();
    }

    // Nav delegation
    nav?.addEventListener('click', /** Handle click for nav; run e.target.closest and _switchPanel. */ e => {
      const item = e.target.closest('.settings-nav-item');
      if (item) _switchPanel(item.dataset.panel);
    });

    // Backdrop / Escape
    modal.addEventListener('click', /** Handle click for modal; run close. */ e => { if (e.target === modal) close(); });
    document.addEventListener('keydown', /** Handle keydown for document; run modal.classList.contains and close. */ e => {
      if (e.key === 'Escape' && !modal.classList.contains('hidden')) close();
    });

    _bindControls();
    _applyAll();

    // Global delegation for open/close buttons
    document.addEventListener('click', /** Handle click for document; run e.target.closest and document.getElementById. May navigate the current page. */ e => {
      if (e.target.closest('#btn-settings')) {
        // On the dedicated settings page just switch panel; elsewhere navigate there
        if (document.getElementById('settings-modal') && !document.querySelector('.sp-layout')) {
          open('profile');
        } else {
          window.location.href = 'settings.html?panel=profile';
        }
      }
      if (e.target.closest('#btn-close-settings')) close();
    });
  }
// ── Admin: Announcements panel ──────────────────────────────────────────────
  const BACKEND_URL = window._more_API_BASE || 'http://localhost:3001';
  const TOKEN_KEY   = 'more_api_token';

  /** Compute ann api. Returns the result of fetch.then. Performs a network request. */
  function _annApi(method, path, body) {
    const token = localStorage.getItem(TOKEN_KEY);
    return fetch(BACKEND_URL + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    }).then(/** Decode the response JSON. */ r => r.json());
  }

  /** Initialize announcements panel. */
  function _initAnnouncementsPanel() {
    const saveBtn = document.getElementById('ann-save-btn');
    if (!saveBtn) return;

    saveBtn.addEventListener('click', /** Handle click for saveBtn; run document.getElementById and _annApi. */ async () => {
      const title    = document.getElementById('ann-title').value.trim();
      const msg      = document.getElementById('ann-msg');
      if (!title) { msg.textContent = 'Title is required.'; return; }

      const body = {
        title,
        body:        document.getElementById('ann-body').value.trim() || null,
        placement:   document.getElementById('ann-placement').value,
        cta_label:   document.getElementById('ann-cta-label').value.trim() || null,
        cta_url:     document.getElementById('ann-cta-url').value.trim() || null,
        bg_color:    document.getElementById('ann-bg').value,
        text_color:  document.getElementById('ann-text-color').value,
        dismissible: document.getElementById('ann-dismissible').checked,
        active:      true,
      };

      msg.textContent = 'Saving...';
      const res = await _annApi('POST', '/admin/announcements', body);
      if (res.announcement) {
        msg.textContent = '✓ Created';
        document.getElementById('ann-title').value = '';
        document.getElementById('ann-body').value  = '';
        _loadAnnouncements();
      } else {
        msg.textContent = res.error || 'Failed';
      }
    });

    _loadAnnouncements();
  }

  /** Load announcements. */
  async function _loadAnnouncements() {
    const list = document.getElementById('ann-list');
    if (!list) return;
    list.innerHTML = (typeof LoadingUI !== 'undefined')
      ? LoadingUI.block('Loading announcements…', { tight: true, inline: true })
      : '<div style="color:var(--text-tertiary);font-size:12px">Loading...</div>';
    const res = await _annApi('GET', '/admin/announcements');
    const anns = res.announcements || [];
    if (!anns.length) {
      list.innerHTML = '<div style="color:var(--text-tertiary);font-size:12px">No announcements yet.</div>';
      return;
    }
    list.innerHTML = anns.map(/** Build the formatted text. */ a => `
      <div style="background:var(--bg-secondary);border-radius:8px;padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div style="flex:1;min-width:0">
          <div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${a.title}</div>
          <div style="font-size:11px;color:var(--text-tertiary)">${a.placement} · ${a.active ? 'active' : 'inactive'}</div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0">
          <button onclick="Settings._annToggle('${a.id}')" style="font-size:11px;padding:3px 8px;border-radius:4px;border:1px solid var(--border);background:none;color:var(--text-secondary);cursor:pointer">${a.active ? 'Pause' : 'Activate'}</button>
          <button onclick="Settings._annDelete('${a.id}')" style="font-size:11px;padding:3px 8px;border-radius:4px;border:1px solid var(--border);background:none;color:var(--text-danger,#e53e3e);cursor:pointer">Delete</button>
        </div>
      </div>
    `).join('');
  }

  /** Compute ann toggle. */
  async function _annToggle(id) {
    await _annApi('POST', `/admin/announcements/${id}/toggle`);
    _loadAnnouncements();
  }

  /** Compute ann delete. */
  async function _annDelete(id) {
    if (!await MoreDialog.confirm('Delete this announcement?')) return;
    await _annApi('DELETE', `/admin/announcements/${id}`);
    _loadAnnouncements();
  }

  /** Show admin nav. */
  function _showAdminNav() {
    const section = document.getElementById('admin-nav-section');
    const btn     = document.getElementById('admin-nav-announcements');
    if (section) section.style.display = '';
    if (btn)     btn.style.display = '';
    _initAnnouncementsPanel();
  }
  return { open, close, set, get, init, _annToggle, _annDelete };

})();

globalThis.Settings = Settings;
