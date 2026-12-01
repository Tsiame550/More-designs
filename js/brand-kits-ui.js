/**
 * brand-kits-ui.js — Design canvas brand kits (create / edit / apply).
 * Uses moreSpine brand-kit API; applies into State.tokens + brandKitId.
 */
(/** Initialize the brand kits ui module in its private scope. */ function (global) {
  'use strict';

  const COLOR_FIELDS = [
    { key: 'accent', label: 'Accent', token: '--color-accent' },
    { key: 'surface', label: 'Surface', token: '--color-surface' },
    { key: 'text', label: 'Text', token: '--color-text-primary' },
    { key: 'textSecondary', label: 'Secondary', token: '--color-text-secondary' },
    { key: 'border', label: 'Border', token: '--color-border' },
  ];

  const FONT_FIELDS = [
    { key: 'heading', label: 'Heading', token: '--font-heading' },
    { key: 'body', label: 'Body', token: '--font-body' },
  ];

  let _stylesInjected = false;
  let _activeKitId = null;
  let _hydrateGen = 0;

  /** Compute toast. */
  function _toast(msg, err) {
    if (typeof UI !== 'undefined' && UI.showToast) UI.showToast(msg, !!err);
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function _esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** Compute spine ready. */
  function _spineReady() {
    return typeof moreSpine !== 'undefined' && !!moreSpine.listBrandKits;
  }

  /** Ensure init. */
  function _ensureInit() {
    if (typeof moreSpine !== 'undefined' && moreSpine.init) {
      moreSpine.init({ tool: 'design' });
    }
  }

  /** Compute inject styles. */
  function _injectStyles() {
    if (_stylesInjected || !global.document) return;
    _stylesInjected = true;
    const s = global.document.createElement('style');
    s.id = 'brand-kits-ui-styles';
    s.textContent = [
      '.bk-strip{padding:10px 12px;border-bottom:1px solid var(--color-border,var(--border,#e5e7eb));background:var(--color-surface,var(--surface,#fff));}',
      '.bk-strip-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;}',
      '.bk-strip-title{font-size:11px;font-weight:600;color:var(--color-text-primary,var(--text-primary,#111));}',
      '.bk-strip-active{font-size:10px;color:var(--color-text-secondary,var(--text-secondary,#6b7280));}',
      '.bk-strip-actions{display:flex;gap:6px;flex-wrap:wrap;}',
      '.bk-btn{height:28px;padding:0 10px;border-radius:6px;border:1px solid var(--color-border,var(--border,#e5e7eb));background:var(--color-surface,var(--surface,#fff));font-size:11px;cursor:pointer;color:var(--color-text-primary,var(--text-primary,#111));}',
      '.bk-btn:hover{background:var(--color-bg-hover,var(--surface-2,#f3f4f6));}',
      '.bk-btn-primary{background:var(--color-accent,var(--accent,#1A56DB));border-color:transparent;color:#fff;}',
      '.bk-btn-primary:hover{filter:brightness(1.05);}',
      '.bk-overlay{position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px;}',
      '.bk-modal{width:min(440px,96vw);max-height:min(84vh,720px);background:var(--color-surface,#fff);border-radius:12px;border:1px solid var(--color-border,#e5e7eb);box-shadow:0 20px 50px rgba(0,0,0,.2);display:flex;flex-direction:column;overflow:hidden;}',
      '.bk-modal-head{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--color-border,#e5e7eb);}',
      '.bk-modal-head strong{font-size:14px;}',
      '.bk-modal-body{flex:1;overflow:auto;padding:12px 16px;}',
      '.bk-modal-foot{padding:12px 16px;border-top:1px solid var(--color-border,#e5e7eb);display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;}',
      '.bk-close{border:none;background:none;font-size:20px;line-height:1;cursor:pointer;color:var(--color-text-secondary,#6b7280);padding:0 4px;}',
      '.bk-row{display:flex;align-items:center;gap:10px;padding:10px;border:1px solid var(--color-border,#e5e7eb);border-radius:8px;margin-bottom:8px;background:var(--color-surface,#fff);}',
      '.bk-row.is-active{border-color:var(--color-accent,#1A56DB);box-shadow:0 0 0 1px var(--color-accent,#1A56DB);}',
      '.bk-swatches{display:flex;gap:3px;flex-shrink:0;}',
      '.bk-swatch{width:14px;height:14px;border-radius:3px;border:1px solid rgba(0,0,0,.12);}',
      '.bk-row-meta{flex:1;min-width:0;}',
      '.bk-row-meta strong{display:block;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.bk-row-meta small{font-size:10px;color:var(--color-text-secondary,#6b7280);}',
      '.bk-row-actions{display:flex;gap:4px;flex-shrink:0;}',
      '.bk-row-actions button{height:26px;padding:0 8px;font-size:10px;border-radius:5px;border:1px solid var(--color-border,#e5e7eb);background:#fff;cursor:pointer;}',
      '.bk-empty{text-align:center;padding:28px 12px;font-size:12px;color:var(--color-text-secondary,#6b7280);}',
      '.bk-form label{display:block;font-size:10px;font-weight:600;color:var(--color-text-secondary,#6b7280);margin:10px 0 4px;}',
      '.bk-form input[type=text],.bk-form input[type=color]{width:100%;box-sizing:border-box;border:1px solid var(--color-border,#e5e7eb);border-radius:6px;padding:6px 8px;font-size:12px;}',
      '.bk-form input[type=color]{padding:2px;height:32px;cursor:pointer;}',
      '.bk-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;}',
      '.bk-form-pair{display:flex;gap:6px;align-items:center;}',
      '.bk-form-pair input[type=color]{width:36px;flex-shrink:0;}',
      '.bk-form-pair input[type=text]{flex:1;}',
    ].join('\n');
    global.document.head.appendChild(s);
  }

  /** Normalize kit. Returns an object containing id, label, colors, fonts, logos, extra. */
  function _normalizeKit(kit) {
    if (!kit) return null;
    const colors = Object.assign({}, kit.colors || {});
    // Studio aliases → design keys
    if (!colors.accent && colors.accent == null) { /* keep */ }
    if (!colors.surface && colors.pageBg) colors.surface = colors.pageBg;
    if (!colors.text && (colors.headline || colors.body)) colors.text = colors.headline || colors.body;
    if (!colors.textSecondary && colors.body && colors.headline) colors.textSecondary = colors.body;
    const fonts = Object.assign({}, kit.fonts || {});
    if (!fonts.heading && fonts.headline) fonts.heading = fonts.headline;
    if (!fonts.body && fonts.headline && !fonts.body) fonts.body = fonts.headline;
    return {
      id: kit.id,
      label: kit.label || 'Untitled kit',
      colors: colors,
      fonts: fonts,
      logos: Array.isArray(kit.logos) ? kit.logos : [],
      extra: kit.extra || {},
      teamId: kit.teamId || null,
      fromSpine: !!kit.fromSpine || !String(kit.id || '').startsWith('custom-'),
    };
  }

  /** Compute kit from current tokens. Returns an object containing label, colors, fonts, logos, extra. */
  function kitFromCurrentTokens(label) {
    const tokens = (typeof State !== 'undefined' && State.get('tokens')) || {};
    const colors = tokens.colors || {};
    const typo = tokens.typography || {};
    return {
      label: label || 'My brand',
      colors: {
        accent: colors['--color-accent'] || '#1A56DB',
        surface: colors['--color-surface'] || '#FFFFFF',
        text: colors['--color-text-primary'] || '#111827',
        textSecondary: colors['--color-text-secondary'] || '#6B7280',
        border: colors['--color-border'] || '#E5E7EB',
        // Studio-compatible mirrors
        pageBg: colors['--color-surface'] || '#FFFFFF',
        headline: colors['--color-text-primary'] || '#111827',
        body: colors['--color-text-secondary'] || '#6B7280',
      },
      fonts: {
        heading: typo['--font-heading'] || 'Inter, system-ui, sans-serif',
        body: typo['--font-body'] || 'Inter, system-ui, sans-serif',
        headline: typo['--font-heading'] || 'Inter, system-ui, sans-serif',
      },
      logos: [],
      extra: { product: 'design' },
    };
  }

  /** Apply kit to design. */
  function applyKitToDesign(kit) {
    if (!kit || typeof State === 'undefined') return false;
    const n = _normalizeKit(kit);
    const tokens = JSON.parse(JSON.stringify(State.get('tokens') || {}));
    if (!tokens.colors) tokens.colors = {};
    if (!tokens.typography) tokens.typography = {};

    COLOR_FIELDS.forEach(/** Update tokens.colors from COLOR_FIELDS. */ function (f) {
      const v = n.colors[f.key];
      if (v && typeof v === 'string') tokens.colors[f.token] = v;
    });
    if (n.colors.pageBg) tokens.colors['--color-surface'] = n.colors.pageBg;
    if (n.colors.headline) tokens.colors['--color-text-primary'] = n.colors.headline;
    if (n.colors.body) tokens.colors['--color-text-secondary'] = n.colors.body;

    FONT_FIELDS.forEach(/** Update tokens.typography from FONT_FIELDS. */ function (f) {
      const v = n.fonts[f.key] || (f.key === 'heading' ? n.fonts.headline : null);
      if (v) tokens.typography[f.token] = v;
    });

    State.set('tokens', tokens);
    State.set('brandKitId', n.id || null);
    State.set('brandKitLabel', n.label || '');
    _activeKitId = n.id || null;

    if (typeof moreSpine !== 'undefined') {
      Object.keys(n.colors || {}).forEach(/** Apply moreSpine.recordColor to this entry. */ function (k) {
        if (n.colors[k] && moreSpine.recordColor) moreSpine.recordColor(n.colors[k]);
      });
      Object.keys(n.fonts || {}).forEach(/** Apply moreSpine.recordFont to this entry. */ function (k) {
        if (n.fonts[k] && moreSpine.recordFont) moreSpine.recordFont(n.fonts[k]);
      });
    }

    // Soft-apply accent/text to selected element when useful
    const id = State.get('selectedElementId');
    const el = id && State.getElement && State.getElement(id);
    if (el && typeof State.updateElement === 'function') {
      const patch = {};
      if (el.type === 'text' && n.colors.text) {
        patch.textColor = n.colors.text;
        if (n.fonts.heading || n.fonts.body) {
          patch.fontFamily = (el.fontSize && el.fontSize >= 20)
            ? (n.fonts.heading || n.fonts.headline)
            : (n.fonts.body || n.fonts.heading);
        }
      } else if (n.colors.accent && (el.type === 'rect' || el.type === 'ellipse' || el.type === 'frame')) {
        patch.fill = n.colors.accent;
      }
      if (Object.keys(patch).length) State.updateElement(id, patch);
    }

    if (typeof Canvas !== 'undefined' && Canvas.renderAll) Canvas.renderAll();
    return true;
  }

  /** Compute list kits. Returns an array. */
  async function listKits() {
    _ensureInit();
    if (!_spineReady()) return [];
    try {
      const kits = await moreSpine.listBrandKits();
      return (kits || []).map(_normalizeKit).filter(Boolean);
    } catch (_) {
      return [];
    }
  }

  /** Create kit. Returns the result of _normalizeKit. */
  async function createKit(payload) {
    _ensureInit();
    if (!_spineReady()) throw new Error('Sign in to save brand kits');
    const kit = await moreSpine.saveBrandKit(payload);
    if (!kit) throw new Error('Could not save brand kit');
    return _normalizeKit(kit);
  }

  /** Update kit. Returns the result of _normalizeKit. */
  async function updateKit(id, patch) {
    _ensureInit();
    if (!_spineReady()) throw new Error('Sign in to update brand kits');
    const kit = await moreSpine.updateBrandKit(id, patch);
    if (!kit) throw new Error('Could not update brand kit');
    return _normalizeKit(kit);
  }

  /** Delete kit. */
  async function deleteKit(id) {
    _ensureInit();
    if (!_spineReady()) throw new Error('Sign in to delete brand kits');
    await moreSpine.deleteBrandKit(id);
    if (_activeKitId === id) {
      _activeKitId = null;
      if (typeof State !== 'undefined') {
        State.set('brandKitId', null);
        State.set('brandKitLabel', '');
      }
    }
  }

  /** Render tokens strip. */
  function renderTokensStrip() {
    _injectStyles();
    const activeLabel = (typeof State !== 'undefined' && State.get('brandKitLabel')) || '';
    const activeId = (typeof State !== 'undefined' && State.get('brandKitId')) || _activeKitId;
    _activeKitId = activeId;
    return (
      '<div class="bk-strip" id="bk-tokens-strip">' +
        '<div class="bk-strip-head">' +
          '<div>' +
            '<div class="bk-strip-title">Brand kits</div>' +
            '<div class="bk-strip-active" id="bk-active-label">' +
              (activeLabel ? ('Active: ' + _esc(activeLabel)) : 'No kit applied') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="bk-strip-actions">' +
          '<button type="button" class="bk-btn bk-btn-primary" id="bk-open-manage">Manage kits</button>' +
          '<button type="button" class="bk-btn" id="bk-save-current">Save current</button>' +
        '</div>' +
      '</div>'
    );
  }

  /** Bind tokens strip. */
  function bindTokensStrip(panel, opts) {
    opts = opts || {};
    const manage = panel && panel.querySelector('#bk-open-manage');
    const saveBtn = panel && panel.querySelector('#bk-save-current');
    if (manage) {
      manage.addEventListener('click', /** Handle click for manage; run openManager. */ function () {
        openManager({
          onChange: /** Handle change. */ function () {
            if (typeof opts.onApplied === 'function') opts.onApplied();
          },
        });
      });
    }
    if (saveBtn) {
      saveBtn.addEventListener('click', /** Handle click for saveBtn; run MoreDialog.prompt and kitFromCurrentTokens. */ async function () {
        const label = await MoreDialog.prompt('Brand kit name', (typeof State !== 'undefined' && State.get('brandKitLabel')) || 'My brand');
        if (label == null) return;
        try {
          const payload = kitFromCurrentTokens(label.trim() || 'My brand');
          const kit = await createKit(payload);
          applyKitToDesign(kit);
          _toast('Saved brand kit “' + kit.label + '”');
          if (typeof opts.onApplied === 'function') opts.onApplied();
        } catch (e) {
          _toast(e.message || 'Could not save brand kit', true);
        }
      });
    }
  }

  /** Compute swatches html. */
  function _swatchesHtml(colors) {
    const keys = ['accent', 'surface', 'text', 'textSecondary', 'border', 'headline', 'pageBg', 'body'];
    const seen = {};
    const bits = [];
    keys.forEach(/** Update seen.v from keys. */ function (k) {
      const v = colors && colors[k];
      if (!v || seen[v] || !/^#|^rgb/i.test(v)) return;
      seen[v] = 1;
      bits.push('<span class="bk-swatch" style="background:' + _esc(v) + '" title="' + _esc(v) + '"></span>');
    });
    return bits.slice(0, 5).join('') || '<span class="bk-swatch" style="background:#e5e7eb"></span>';
  }

  /** Compute form html. */
  function _formHtml(kit, teams) {
    kit = kit || { label: '', colors: {}, fonts: {} };
    const colors = kit.colors || {};
    const fonts = kit.fonts || {};
    const teamsList = Array.isArray(teams) ? teams : [];
    const activeTeam = (typeof moreSpine !== 'undefined' && moreSpine.getActiveTeamId)
      ? moreSpine.getActiveTeamId()
      : '';
    const selectedTeam = kit.teamId || activeTeam || '';
    const teamOpts = ['<option value=\"\">Personal (just me)</option>'].concat(
      teamsList.map(/** Complete teamsList.map; run _esc. */ function (t) {
        return '<option value=\"' + _esc(t.id) + '\"' +
          (t.id === selectedTeam ? ' selected' : '') + '>' +
          _esc(t.name || 'Team') + '</option>';
      })
    ).join('');
    return (
      '<div class="bk-form" id="bk-form">' +
        '<label>Name</label>' +
        '<input type="text" id="bk-form-label" value="' + _esc(kit.label || '') + '" placeholder="My brand"/>' +
        '<label>Share with</label>' +
        '<select id="bk-form-team" style="width:100%;box-sizing:border-box;border:1px solid var(--color-border,#e5e7eb);border-radius:6px;padding:6px 8px;font-size:12px;">' +
          teamOpts +
        '</select>' +
        '<label>Colors</label>' +
        '<div class="bk-form-grid">' +
          COLOR_FIELDS.map(/** Complete COLOR_FIELDS.map; run test and _esc. */ function (f) {
            const v = colors[f.key] || colors[f.key === 'surface' ? 'pageBg' : ''] || '#888888';
            const hex = /^#[0-9a-fA-F]{6}$/.test(v) ? v : '#888888';
            return (
              '<div><label style="margin-top:0">' + _esc(f.label) + '</label>' +
              '<div class="bk-form-pair">' +
                '<input type="color" data-color-key="' + f.key + '" value="' + _esc(hex) + '"/>' +
                '<input type="text" data-color-text="' + f.key + '" value="' + _esc(v) + '"/>' +
              '</div></div>'
            );
          }).join('') +
        '</div>' +
        '<label>Fonts</label>' +
        FONT_FIELDS.map(/** Complete FONT_FIELDS.map; run _esc. */ function (f) {
          const v = fonts[f.key] || fonts[f.key === 'heading' ? 'headline' : ''] || '';
          return (
            '<label style="font-weight:500">' + _esc(f.label) + '</label>' +
            '<input type="text" data-font-key="' + f.key + '" value="' + _esc(v) + '" placeholder="Inter, system-ui"/>'
          );
        }).join('') +
        '<input type="hidden" id="bk-form-id" value="' + _esc(kit.id || '') + '"/>' +
      '</div>'
    );
  }

  /** Read form. Returns an object containing id, label, colors, fonts, logos, teamId. */
  function _readForm(root) {
    const label = (root.querySelector('#bk-form-label') && root.querySelector('#bk-form-label').value.trim()) || 'My brand';
    const id = root.querySelector('#bk-form-id') && root.querySelector('#bk-form-id').value;
    const teamSel = root.querySelector('#bk-form-team');
    const teamId = teamSel && teamSel.value ? teamSel.value : null;
    const colors = {};
    root.querySelectorAll('[data-color-text]').forEach(/** Update v, colors.k from root.querySelectorAll. */ function (inp) {
      const k = inp.getAttribute('data-color-text');
      let v = inp.value.trim();
      if (v && !/^#|^rgb/i.test(v) && /^[0-9a-fA-F]{3,8}$/.test(v)) v = '#' + v;
      if (v) colors[k] = v;
    });
    // Keep Studio-friendly mirrors
    if (colors.surface) colors.pageBg = colors.surface;
    if (colors.text) colors.headline = colors.text;
    if (colors.textSecondary) colors.body = colors.textSecondary;
    const fonts = {};
    root.querySelectorAll('[data-font-key]').forEach(/** Update fonts.k from root.querySelectorAll. */ function (inp) {
      const k = inp.getAttribute('data-font-key');
      const v = inp.value.trim();
      if (v) fonts[k] = v;
    });
    if (fonts.heading) fonts.headline = fonts.heading;
    return {
      id: id || undefined,
      label: label,
      colors: colors,
      fonts: fonts,
      logos: [],
      teamId: teamId,
      extra: { product: 'design' },
    };
  }

  /** Connect form color sync. */
  function _wireFormColorSync(root) {
    root.querySelectorAll('[data-color-key]').forEach(/** Apply picker.addEventListener to this entry. */ function (picker) {
      picker.addEventListener('input', /** Handle input for picker; run root.querySelector and picker.getAttribute. */ function () {
        const text = root.querySelector('[data-color-text="' + picker.getAttribute('data-color-key') + '"]');
        if (text) text.value = picker.value;
      });
    });
    root.querySelectorAll('[data-color-text]').forEach(/** Apply text.addEventListener to this entry. */ function (text) {
      text.addEventListener('change', /** Handle change for text; run test and root.querySelector. */ function () {
        let v = text.value.trim();
        if (/^#[0-9a-fA-F]{6}$/.test(v)) {
          const picker = root.querySelector('[data-color-key="' + text.getAttribute('data-color-text') + '"]');
          if (picker) picker.value = v;
        }
      });
    });
  }

  /** Open manager. */
  function openManager(opts) {
    opts = opts || {};
    if (!_spineReady()) {
      _toast('Brand kits unavailable', true);
      return;
    }
    _injectStyles();
    _ensureInit();

    const overlay = global.document.createElement('div');
    overlay.className = 'bk-overlay';
    overlay.innerHTML =
      '<div class="bk-modal" role="dialog" aria-label="Brand kits">' +
        '<div class="bk-modal-head"><strong>Brand kits</strong>' +
          '<button type="button" class="bk-close" data-bk-close aria-label="Close">×</button></div>' +
        '<div class="bk-modal-body" id="bk-modal-body"></div>' +
        '<div class="bk-modal-foot" id="bk-modal-foot">' +
          '<button type="button" class="bk-btn" data-bk-close>Close</button>' +
          '<button type="button" class="bk-btn bk-btn-primary" id="bk-new-kit">New kit</button>' +
        '</div>' +
      '</div>';
    global.document.body.appendChild(overlay);

    let _teams = [];
    let _defaultKitByTeam = {};

    /** Close the supplied value. */
    function close() {
      overlay.remove();
      if (typeof opts.onChange === 'function') opts.onChange();
    }
    overlay.querySelectorAll('[data-bk-close]').forEach(/** Apply b.addEventListener to this entry. */ function (b) {
      b.addEventListener('click', close);
    });
    overlay.addEventListener('click', /** Handle click for overlay; run close. */ function (e) {
      if (e.target === overlay) close();
    });

    const body = overlay.querySelector('#bk-modal-body');
    const foot = overlay.querySelector('#bk-modal-foot');

    /** Load teams. Returns the result of API.teams.list.then.catch. */
    function loadTeams() {
      if (typeof API === 'undefined' || !API.teams || !API.teams.list) {
        return Promise.resolve([]);
      }
      return API.teams.list().then(/** Reuse teams. */ function (data) {
        _teams = (data && data.teams) || [];
        _defaultKitByTeam = {};
        _teams.forEach(/** Update _defaultKitByTeam from _teams. */ function (t) {
          if (t.default_brand_kit_id) _defaultKitByTeam[t.id] = t.default_brand_kit_id;
        });
        return _teams;
      }).catch(/** Handle a rejected load teams operation. */ function () {
        _teams = [];
        return [];
      });
    }

    /** Show list. */
    function showList() {
      foot.innerHTML =
        '<button type="button" class="bk-btn" data-bk-close>Close</button>' +
        '<button type="button" class="bk-btn bk-btn-primary" id="bk-new-kit">New kit</button>';
      foot.querySelector('[data-bk-close]').addEventListener('click', close);
      foot.querySelector('#bk-new-kit').addEventListener('click', /** Handle click for foot.querySelector; run showEditor. */ function () {
        showEditor(null);
      });

      if (window.moreLoad) moreLoad.pane(body, 'Loading kits…');
      else body.innerHTML = '<div class="bk-empty">Loading…</div>';
      Promise.all([listKits(), loadTeams()]).then(/** Continue the show list workflow after completion. */ function (results) {
        const kits = results[0] || [];
        if (!kits.length) {
          body.innerHTML =
            '<div class="bk-empty">No brand kits yet.<br>Save your current tokens or create one.</div>';
          return;
        }
        body.innerHTML = kits.map(/** Complete kits.map; run _teams.find and _esc. */ function (k) {
          const active = k.id === _activeKitId ? ' is-active' : '';
          const team = k.teamId && _teams.find(/** Match t.id to k.team id. */ function (t) { return t.id === k.teamId; });
          const isDefault = k.teamId && _defaultKitByTeam[k.teamId] === k.id;
          const scope = team
            ? ('Team · ' + team.name + (isDefault ? ' · default' : ''))
            : 'Personal';
          return (
            '<div class="bk-row' + active + '" data-kit-id="' + _esc(k.id) + '">' +
              '<div class="bk-swatches">' + _swatchesHtml(k.colors) + '</div>' +
              '<div class="bk-row-meta"><strong>' + _esc(k.label) + '</strong>' +
                '<small>' + (active ? 'Active · ' : '') + _esc(scope) + '</small></div>' +
              '<div class="bk-row-actions">' +
                '<button type="button" data-act="apply">Apply</button>' +
                (k.teamId ? '<button type="button" data-act="default">' + (isDefault ? 'Default ✓' : 'Set default') + '</button>' : '') +
                '<button type="button" data-act="edit">Edit</button>' +
                '<button type="button" data-act="delete">Delete</button>' +
              '</div>' +
            '</div>'
          );
        }).join('');

        body.querySelectorAll('.bk-row').forEach(/** Apply row.getAttribute and kits.find to this entry. */ function (row) {
          const id = row.getAttribute('data-kit-id');
          const kit = kits.find(/** Match k.id to id. */ function (k) { return k.id === id; });
          row.querySelector('[data-act="apply"]').addEventListener('click', /** Handle click for row.querySelector; run applyKitToDesign and _toast. */ function () {
            if (applyKitToDesign(kit)) {
              _toast('Applied “' + kit.label + '”');
              if (typeof opts.onChange === 'function') opts.onChange();
              showList();
            }
          });
          const defBtn = row.querySelector('[data-act="default"]');
          if (defBtn) {
            defBtn.addEventListener('click', /** Handle click for defBtn; run moreSpine.setWorkspaceDefaultKit and Error. */ async function () {
              try {
                const res = await moreSpine.setWorkspaceDefaultKit(kit.teamId, kit.id);
                if (!res) throw new Error('Could not set default');
                if (moreSpine.setActiveTeamId) moreSpine.setActiveTeamId(kit.teamId);
                _toast('“' + kit.label + '” is the workspace default');
                showList();
              } catch (e) {
                _toast((e && e.message) || 'Could not set default', true);
              }
            });
          }
          row.querySelector('[data-act="edit"]').addEventListener('click', /** Handle click for row.querySelector; run showEditor. */ function () {
            showEditor(kit);
          });
          row.querySelector('[data-act="delete"]').addEventListener('click', /** Handle click for row.querySelector; run MoreDialog.confirm and deleteKit. */ async function () {
            if (!await MoreDialog.confirm('Delete brand kit “' + kit.label + '”?')) return;
            try {
              await deleteKit(kit.id);
              _toast('Deleted “' + kit.label + '”');
              showList();
            } catch (e) {
              _toast(e.message || 'Delete failed', true);
            }
          });
        });
      }).catch(/** Handle a rejected show list operation; run moreLoad.say and moreLoad.failInline. */ function (err) {
        const msg = window.moreLoad
          ? moreLoad.say((err && err.message) || 'Couldn’t load kits')
          : 'Couldn’t load kits. Try again.';
        if (window.moreLoad) moreLoad.failInline(body, { message: msg, retry: showList });
        else body.innerHTML = '<div class="bk-empty">' + msg + '</div>';
      });
    }

    /** Show editor. */
    function showEditor(kit) {
      const isNew = !kit || !kit.id;
      loadTeams().then(/** Continue the show editor workflow after completion. */ function () {
        body.innerHTML = _formHtml(kit || kitFromCurrentTokens('My brand'), _teams);
        _wireFormColorSync(body);
        foot.innerHTML =
          '<button type="button" class="bk-btn" id="bk-form-back">Back</button>' +
          '<button type="button" class="bk-btn bk-btn-primary" id="bk-form-save">' +
            (isNew ? 'Create' : 'Save') + '</button>';
        foot.querySelector('#bk-form-back').addEventListener('click', showList);
        foot.querySelector('#bk-form-save').addEventListener('click', /** Handle click for foot.querySelector; run _readForm and createKit. */ async function () {
          const payload = _readForm(body);
          try {
            let saved;
            if (isNew) saved = await createKit(payload);
            else saved = await updateKit(payload.id, payload);
            _toast((isNew ? 'Created' : 'Updated') + ' “' + saved.label + '”');
            showList();
          } catch (e) {
            _toast(e.message || 'Save failed', true);
          }
        });
      });
    }

    showList();
  }

  /**
   * Apply the active workspace default kit when the document has none.
   */
  async function applyWorkspaceDefaultIfNeeded() {
    if (typeof State === 'undefined') return false;
    if (State.get('brandKitId')) return false;
    if (!_spineReady() || !moreSpine.getWorkspaceDefaultKit) return false;
    try {
      const kit = await moreSpine.getWorkspaceDefaultKit();
      if (!kit) return false;
      return applyKitToDesign(kit);
    } catch (_) {
      return false;
    }
  }

  /** Synchronize active from state. */
  function syncActiveFromState() {
    if (typeof State === 'undefined') return;
    _activeKitId = State.get('brandKitId') || null;
  }

  /**
   * On open: if the save envelope has brandKitId, fetch the live kit and
   * hydrate Design tokens (kit is source of truth for brand colors/fonts).
   */
  async function hydrateOnOpen(brandKitId) {
    const id = brandKitId
      || (typeof State !== 'undefined' && State.get('brandKitId'))
      || null;
    if (!id) return false;
    _ensureInit();
    const gen = ++_hydrateGen;
    let kit = null;
    try {
      if (typeof moreSpine !== 'undefined' && moreSpine.getBrandKit) {
        kit = await moreSpine.getBrandKit(id);
      } else if (_spineReady()) {
        const kits = await moreSpine.listBrandKits();
        kit = (kits || []).find(/** Reuse k and match k.id to id. */ function (k) { return k && k.id === id; }) || null;
      }
    } catch (_) {
      kit = null;
    }
    if (gen !== _hydrateGen) return false;
    if (!kit) {
      _activeKitId = id;
      return false;
    }
    return applyKitToDesign(kit);
  }

  const BrandKitsUI = {
    renderTokensStrip: renderTokensStrip,
    bindTokensStrip: bindTokensStrip,
    openManager: openManager,
    applyKitToDesign: applyKitToDesign,
    kitFromCurrentTokens: kitFromCurrentTokens,
    listKits: listKits,
    syncActiveFromState: syncActiveFromState,
    hydrateOnOpen: hydrateOnOpen,
    applyWorkspaceDefaultIfNeeded: applyWorkspaceDefaultIfNeeded,
  };

  global.BrandKitsUI = BrandKitsUI;
})(typeof window !== 'undefined' ? window : globalThis);
