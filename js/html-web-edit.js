/**
 * html-web-edit.js — Founder-facing Web inspector for HTML passthrough templates.
 * Selection + attribute edits stay in rawPageHtml (preview fidelity preserved).
 */
'use strict';

const HtmlWebEdit = (function () {
  let _selection = null;
  let _wired = false;

  function isPassthrough() {
    if (typeof SiteTruth !== 'undefined' && SiteTruth.hasLiveHtml) {
      return SiteTruth.hasLiveHtml();
    }
    return typeof State !== 'undefined' && !!State.get('rawPageHtml');
  }

  function getSelection() {
    return _selection;
  }

  function clearSelection(opts) {
    const silent = opts && opts.silent;
    _selection = null;
    if (!silent) renderPanel();
    _notifyIframeClear();
  }

  function _notifyIframeClear() {
    try {
      const iframe = document.getElementById('canvas-passthrough');
      if (iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage({ type: 'more:html-deselect' }, '*');
      }
    } catch (_) { /* cross-origin / empty */ }
  }

  function _parseHtml(html) {
    if (!html) return null;
    const parser = new DOMParser();
    let doc;
    if (/<html[\s>]/i.test(html)) {
      doc = parser.parseFromString(html, 'text/html');
    } else {
      doc = parser.parseFromString(
        '<!DOCTYPE html><html><head></head><body>' + html + '</body></html>',
        'text/html'
      );
    }
    return doc;
  }

  function _serializeDoc(doc) {
    if (!doc || !doc.documentElement) return '';
    const html = doc.documentElement.outerHTML;
    return html.indexOf('<!DOCTYPE') === 0 ? html : '<!DOCTYPE html>' + html;
  }

  function _commitHtml(next) {
    if (!next || typeof State === 'undefined') return false;
    // State.on('rawPageHtml') → Canvas.renderAll → _syncPassthrough.
    // Do not also call invalidatePassthrough (was double-reloading the iframe).
    State.set('rawPageHtml', next);
    State.set('rawPageHtmlDirty', false);
    const pg = State.getActivePage && State.getActivePage();
    if (pg) {
      pg.rawPageHtml = next;
      pg.rawPageHtmlDirty = false;
      if (pg.slug && typeof TemplateNav !== 'undefined' && TemplateNav.syncBundlePageHtml) {
        TemplateNav.syncBundlePageHtml(pg.slug, next);
      }
    }
    if (typeof CanvasPreview !== 'undefined' && CanvasPreview.syncNow) {
      CanvasPreview.syncNow();
    }
    if (typeof TemplateImages !== 'undefined' && TemplateImages.renderPanel) {
      TemplateImages.renderPanel();
    }
    if (typeof CanvasModeBadge !== 'undefined' && CanvasModeBadge.update) {
      CanvasModeBadge.update();
    }
    return true;
  }

  /**
   * Stamp stable data-sv-edit ids and ensure images have data-more-image slots.
   * Idempotent: keeps existing ids; fills gaps only.
   */
  function prepareTemplateHtml(html) {
    if (!html) return html;
    const doc = _parseHtml(html);
    if (!doc || !doc.body) return html;

    let maxId = 0;
    doc.body.querySelectorAll('[data-sv-edit]').forEach(function (el) {
      const n = parseInt(el.getAttribute('data-sv-edit'), 10);
      if (!isNaN(n) && n > maxId) maxId = n;
    });

    let photoN = 0;
    doc.body.querySelectorAll('img[data-more-image]').forEach(function () { photoN += 1; });

    const STAMP = /^(H[1-6]|P|SPAN|A|BUTTON|LABEL|LI|IMG|INPUT|TEXTAREA|SELECT|STRONG|EM|FIGCAPTION|TD|TH|ARTICLE)$/i;

    function isCardLike(el) {
      if (!el || el.nodeType !== 1) return false;
      if ((el.tagName || '').toUpperCase() === 'ARTICLE') return true;
      const cls = typeof el.className === 'string'
        ? el.className
        : (el.getAttribute && el.getAttribute('class')) || '';
      return /(?:^|[\s_-])(card|tile|panel|feat)(?:[\s_-]|$)/i.test(cls)
        || /feat-card|pricing-card|info-card|product-card/i.test(cls);
    }

    doc.body.querySelectorAll('*').forEach(function (el) {
      const tag = el.tagName;
      const should =
        STAMP.test(tag)
        || isCardLike(el)
        || el.hasAttribute('data-more-nav')
        || el.hasAttribute('data-more-image')
        || el.hasAttribute('data-more-field');

      if (!should) return;

      if (!el.hasAttribute('data-sv-edit')) {
        maxId += 1;
        el.setAttribute('data-sv-edit', String(maxId));
      }

      if (tag === 'IMG' && !el.hasAttribute('data-more-image')) {
        photoN += 1;
        el.setAttribute('data-more-image', 'photo-' + photoN);
      }
    });

    return _serializeDoc(doc);
  }

  function _findByEditId(doc, editId) {
    if (!doc || editId == null || editId === '') return null;
    return doc.querySelector('[data-sv-edit="' + String(editId).replace(/"/g, '') + '"]');
  }

  function _labelForInput(doc, input) {
    if (!input) return null;
    const id = input.getAttribute('id');
    if (id) {
      const byFor = doc.querySelector('label[for="' + id.replace(/"/g, '') + '"]');
      if (byFor) return byFor;
    }
    return input.closest('label');
  }

  function setSelectionFromMessage(data) {
    if (!isPassthrough() || !data) {
      clearSelection();
      return;
    }
    _selection = {
      editId: data.editId != null ? String(data.editId) : '',
      tag: (data.tag || '').toLowerCase(),
      kind: data.kind || 'other',
      text: data.text || '',
      nav: data.nav || '',
      imageSlot: data.imageSlot || '',
      placeholder: data.placeholder || '',
      name: data.name || '',
      labelText: data.labelText || '',
      href: data.href || '',
      fontFamily: data.fontFamily || '',
      fontSize: data.fontSize != null && data.fontSize !== '' ? data.fontSize : '',
      fontWeight: data.fontWeight || '',
      color: data.color || '',
      backgroundColor: data.backgroundColor || '',
    };

    // Hide misleading canvas-layer props while editing live HTML
    if (typeof State !== 'undefined' && State.setSelectedIds) {
      State.setSelectedIds([]);
    }
    renderPanel();
  }

  function _pageSlugOptions(selected) {
    const pages = (typeof State !== 'undefined' && State.get) ? (State.get('pages') || []) : [];
    const opts = ['<option value="">— none —</option>'];
    pages.forEach(function (p) {
      if (!p || !p.slug) return;
      const sel = p.slug === selected ? ' selected' : '';
      const label = (p.name || p.slug) + ' (' + p.slug + ')';
      opts.push('<option value="' + p.slug.replace(/"/g, '&quot;') + '"' + sel + '>' +
        label.replace(/</g, '&lt;') + '</option>');
    });
    return opts.join('');
  }

  function _kindLabel(sel) {
    if (!sel) return 'Page';
    if (sel.kind === 'image') return 'Image';
    if (sel.kind === 'link') return 'Link / button';
    if (sel.kind === 'form') return 'Form field';
    if (sel.kind === 'text') return 'Text';
    return (sel.tag || 'Element').toUpperCase();
  }

  function _setWebFirstTabs(on) {
    document.body.classList.toggle('web-passthrough-mode', !!on);
    const propTab = document.querySelector('#ptab-properties span');
    if (propTab) propTab.textContent = on ? 'Web' : 'Properties';
    const codeTab = document.getElementById('ptab-code');
    if (codeTab) {
      codeTab.classList.toggle('panel-tab-secondary', !!on);
      codeTab.classList.toggle('web-advanced-tab', !!on);
    }
    const moreMenu = document.getElementById('panel-more-menu');
    if (moreMenu) {
      let codeItem = moreMenu.querySelector('[data-panel="code"]');
      if (on && !codeItem) {
        codeItem = document.createElement('button');
        codeItem.type = 'button';
        codeItem.className = 'panel-more-item';
        codeItem.setAttribute('data-panel', 'code');
        codeItem.setAttribute('role', 'menuitem');
        codeItem.innerHTML = '<i data-lucide="code-2"></i> Code';
        moreMenu.insertBefore(codeItem, moreMenu.firstChild);
        codeItem.addEventListener('click', function (e) {
          e.stopPropagation();
          if (typeof Panel !== 'undefined' && Panel.setPanelTab) Panel.setPanelTab('code');
          moreMenu.classList.remove('open');
        });
        if (window.Icons) Icons.refresh();
      } else if (!on && codeItem) {
        codeItem.remove();
      }
    }
    if (on && typeof Panel !== 'undefined' && Panel.setPanelTab) {
      Panel.setPanelTab('properties');
    }
  }

  function _responsiveOverrideHtml(sel) {
    if (typeof HtmlResponsive === 'undefined') return '';
    const bpId = (typeof State !== 'undefined' && State.get)
      ? (State.get('activeBreakpointId') || 'desktop')
      : 'desktop';
    const bp = HtmlResponsive.bpMeta(bpId);
    const bpName = (bp && bp.name) || bpId;

    if (bpId === 'desktop') {
      return (
        '<div class="web-edit-block" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border-subtle,#eee)">' +
          '<label class="prop-label">Responsive</label>' +
          '<p class="web-edit-hint">Switch to Tablet or Mobile in the breakpoint bar, then set overrides for this element.</p>' +
        '</div>'
      );
    }

    const ov = HtmlResponsive.getOverride(sel.editId, bpId);
    const hideChecked = ov.hide ? ' checked' : '';
    const maxW = ov.maxWidth != null ? ov.maxWidth : '';
    const fontSz = ov.fontSize != null ? ov.fontSize : '';
    const pad = ov.padding || '';
    const flex = ov.flexDirection || '';
    const align = ov.textAlign || '';
    const hasAny = Object.keys(ov).length > 0;

    return (
      '<div class="web-edit-block" id="web-responsive-block" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border-subtle,#eee)">' +
        '<label class="prop-label">At ' + _escapeHtml(bpName) +
        (hasAny ? ' · override' : '') + '</label>' +
        '<p class="web-edit-hint" style="margin-bottom:8px">Ships as @media CSS on export. Desktop HTML stays unchanged.</p>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:12px;margin-bottom:8px;">' +
          '<input type="checkbox" id="web-r-hide"' + hideChecked + '/> Hide on ' + _escapeHtml(bpName) +
        '</label>' +
        '<div class="prop-grid-2" style="gap:8px;">' +
          '<div class="prop-field">' +
            '<label class="prop-label">Max width</label>' +
            '<input type="number" id="web-r-maxw" class="prop-input" min="0" placeholder="px" value="' +
            _escapeAttr(maxW) + '"/>' +
          '</div>' +
          '<div class="prop-field">' +
            '<label class="prop-label">Font size</label>' +
            '<input type="number" id="web-r-fontsize" class="prop-input" min="8" max="96" placeholder="px" value="' +
            _escapeAttr(fontSz) + '"/>' +
          '</div>' +
        '</div>' +
        '<div class="prop-field prop-field-full" style="margin-top:8px">' +
          '<label class="prop-label">Padding</label>' +
          '<input type="text" id="web-r-padding" class="prop-input" style="width:100%" placeholder="e.g. 12px 16px" value="' +
          _escapeAttr(pad) + '"/>' +
        '</div>' +
        '<div class="prop-grid-2" style="gap:8px;margin-top:8px">' +
          '<div class="prop-field">' +
            '<label class="prop-label">Flex</label>' +
            '<select id="web-r-flex" class="prop-select" style="width:100%">' +
              '<option value=""' + (flex === '' ? ' selected' : '') + '>—</option>' +
              '<option value="column"' + (flex === 'column' ? ' selected' : '') + '>Stack (column)</option>' +
              '<option value="row"' + (flex === 'row' ? ' selected' : '') + '>Row</option>' +
            '</select>' +
          '</div>' +
          '<div class="prop-field">' +
            '<label class="prop-label">Align</label>' +
            '<select id="web-r-align" class="prop-select" style="width:100%">' +
              '<option value=""' + (align === '' ? ' selected' : '') + '>—</option>' +
              '<option value="left"' + (align === 'left' ? ' selected' : '') + '>Left</option>' +
              '<option value="center"' + (align === 'center' ? ' selected' : '') + '>Center</option>' +
              '<option value="right"' + (align === 'right' ? ' selected' : '') + '>Right</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="btn-secondary" id="web-r-clear" style="width:100%;margin-top:8px"' +
        (hasAny ? '' : ' disabled') + '>Clear ' + _escapeHtml(bpName) + ' override</button>' +
      '</div>'
    );
  }

  function _sectionInsertHtml() {
    if (typeof HtmlSections === 'undefined' || !HtmlSections.listKinds) return '';
    const btns = HtmlSections.listKinds().map(function (k) {
      return '<button type="button" class="btn-secondary web-section-btn" data-section="' +
        k.id + '">' + k.label + '</button>';
    }).join('');
    return (
      '<div class="web-edit-block" style="margin-top:14px">' +
        '<label class="prop-label">Add section</label>' +
        '<div class="web-section-grid">' + btns + '</div>' +
      '</div>' +
      '<div class="web-edit-block" style="margin-top:12px">' +
        '<button type="button" class="btn-secondary" id="web-dup-freeform" style="width:100%">' +
        'Duplicate as freeform…</button>' +
        '<p class="web-edit-hint" style="margin-top:6px">' +
        'Creates a <em>new</em> page of drawable boxes. This live HTML page stays the site.</p>' +
      '</div>'
    );
  }

  function _styleEditHtml(sel) {
    if (!sel || sel.kind === 'image') return '';
    const fonts = [
      'Inter', 'Geist', 'system-ui', 'Arial', 'Helvetica', 'Georgia',
      'Times New Roman', 'Courier New', 'Verdana', 'Trebuchet MS',
    ];
    const current = (sel.fontFamily || '').trim();
    if (current && fonts.indexOf(current) < 0) fonts.unshift(current);

    const fontOpts = fonts.map(function (f) {
      const selAttr = f === current ? ' selected' : '';
      return '<option value="' + _escapeAttr(f) + '"' + selAttr + '>' + _escapeHtml(f) + '</option>';
    }).join('');

    const weights = [
      { v: '', label: '—' },
      { v: '300', label: 'Light' },
      { v: '400', label: 'Regular' },
      { v: '500', label: 'Medium' },
      { v: '600', label: 'Semibold' },
      { v: '700', label: 'Bold' },
      { v: '800', label: 'Extra bold' },
    ];
    const fw = String(sel.fontWeight || '');
    const weightOpts = weights.map(function (w) {
      let selected = false;
      if (w.v === fw) selected = true;
      else if (w.v === '400' && (fw === 'normal' || fw === '400')) selected = true;
      else if (w.v === '700' && (fw === 'bold' || fw === '700')) selected = true;
      return '<option value="' + w.v + '"' + (selected ? ' selected' : '') + '>' + w.label + '</option>';
    }).join('');

    const showType = sel.kind === 'text' || sel.kind === 'link' || sel.kind === 'form' || sel.kind === 'other';
    if (!showType) return '';

    const colorVal = sel.color && /^#[0-9a-fA-F]{6}$/.test(sel.color) ? sel.color : '#111111';
    const bgVal = sel.backgroundColor && /^#[0-9a-fA-F]{6}$/.test(sel.backgroundColor)
      ? sel.backgroundColor : '#ffffff';
    const sizeVal = sel.fontSize !== '' && sel.fontSize != null ? sel.fontSize : '';

    return (
      '<div class="web-edit-block" id="web-style-block" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border-subtle,#eee)">' +
        '<label class="prop-label">Style</label>' +
        '<div class="prop-field prop-field-full" style="margin-top:6px">' +
          '<label class="prop-label">Font</label>' +
          '<select id="web-edit-font" class="prop-select" style="width:100%">' +
            '<option value="">— inherit —</option>' + fontOpts +
          '</select>' +
          '<div id="web-spine-fonts"></div>' +
        '</div>' +
        '<div class="prop-grid-2" style="gap:8px;margin-top:8px">' +
          '<div class="prop-field">' +
            '<label class="prop-label">Size</label>' +
            '<input type="number" id="web-edit-fontsize" class="prop-input" min="8" max="200" step="1" ' +
            'placeholder="px" value="' + _escapeAttr(sizeVal) + '"/>' +
          '</div>' +
          '<div class="prop-field">' +
            '<label class="prop-label">Weight</label>' +
            '<select id="web-edit-weight" class="prop-select" style="width:100%">' + weightOpts + '</select>' +
          '</div>' +
        '</div>' +
        '<div class="prop-grid-2" style="gap:8px;margin-top:8px">' +
          '<div class="prop-field">' +
            '<label class="prop-label">Color</label>' +
            '<div style="display:flex;gap:6px;align-items:center">' +
              '<input type="color" id="web-edit-color" value="' + _escapeAttr(colorVal) + '" ' +
              'style="width:36px;height:28px;padding:0;border:1px solid var(--border);border-radius:6px;background:transparent;cursor:pointer"/>' +
              '<input type="text" id="web-edit-color-text" class="prop-input" style="flex:1" ' +
              'value="' + _escapeAttr(sel.color || '') + '" placeholder="#111"/>' +
            '</div>' +
            '<div id="web-spine-text-colors"></div>' +
          '</div>' +
          '<div class="prop-field">' +
            '<label class="prop-label">Fill</label>' +
            '<div style="display:flex;gap:6px;align-items:center">' +
              '<input type="color" id="web-edit-bg" value="' + _escapeAttr(bgVal) + '" ' +
              'style="width:36px;height:28px;padding:0;border:1px solid var(--border);border-radius:6px;background:transparent;cursor:pointer"/>' +
              '<input type="text" id="web-edit-bg-text" class="prop-input" style="flex:1" ' +
              'value="' + _escapeAttr(sel.backgroundColor || '') + '" placeholder="none"/>' +
            '</div>' +
            '<div id="web-spine-bg-colors"></div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderPanel() {
    const section = document.getElementById('prop-section-web');
    const body = document.getElementById('prop-section-web-body');
    const nameEl = document.getElementById('prop-el-name');
    const header = document.querySelector('.prop-element-header');

    if (!section || !body) return;

    if (!isPassthrough()) {
      section.style.display = 'none';
      body.innerHTML = '';
      _selection = null;
      return;
    }

    // Hide canvas-layer property sections; Web strip only
    [
      'prop-section-content', 'prop-section-form', 'prop-section-motion',
      'prop-section-layout', 'prop-section-frame-clip', 'prop-section-autolayout',
      'prop-section-constraints', 'prop-section-component', 'prop-section-interactions',
      'prop-section-pen', 'prop-section-fill', 'prop-section-border',
      'prop-section-shadow', 'prop-section-typography', 'prop-section-codegen',
      'prop-section-quickcode',
    ].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });

    const mkBtn = document.getElementById('btn-make-component');
    if (mkBtn) mkBtn.style.display = 'none';

    section.style.display = '';

    const parts = [];

    if (!_selection || !_selection.editId) {
      if (nameEl) nameEl.textContent = 'Template page';
      if (header) header.style.display = '';
      parts.push(
        '<p class="web-edit-hint">Click anything on the page to select it. ' +
        'Double-click text to edit. Ctrl+click a button to open its page.</p>'
      );
      parts.push(_sectionInsertHtml());
      body.innerHTML = parts.join('');
      _wirePanelControls();
      return;
    }

    const sel = _selection;
    if (nameEl) nameEl.textContent = _kindLabel(sel);
    if (header) header.style.display = '';

    parts.push('<div class="web-edit-meta"><code>&lt;' + sel.tag + '&gt;</code></div>');

    if (sel.kind === 'text' || sel.kind === 'link') {
      parts.push(
        '<div class="prop-field prop-field-full">' +
          '<label class="prop-label">Text</label>' +
          '<textarea id="web-edit-text" class="prop-textarea" rows="3">' +
          _escapeHtml(sel.text) + '</textarea>' +
        '</div>'
      );
    }

    if (sel.kind === 'image' && sel.imageSlot) {
      parts.push(
        '<div class="prop-field prop-field-full" style="margin-top:8px">' +
          '<button type="button" class="btn-secondary" id="web-edit-replace-img" style="width:100%">' +
          'Replace image…</button>' +
          '<p class="web-edit-hint" style="margin-top:6px">Slot: ' + _escapeHtml(sel.imageSlot) + '</p>' +
        '</div>'
      );
    }

    if (sel.nav || sel.kind === 'link') {
      parts.push(
        '<div class="prop-field prop-field-full" style="margin-top:8px">' +
          '<label class="prop-label">Goes to page</label>' +
          '<select id="web-edit-nav" class="prop-select" style="width:100%">' +
          _pageSlugOptions(sel.nav) + '</select>' +
          '<button type="button" class="btn-secondary" id="web-edit-go" ' +
          'style="width:100%;margin-top:6px"' + (sel.nav ? '' : ' disabled') + '>' +
          'Open page</button>' +
        '</div>'
      );
    }

    if (sel.kind === 'form') {
      parts.push(
        '<div class="prop-field prop-field-full" style="margin-top:8px">' +
          '<label class="prop-label">Label</label>' +
          '<input type="text" id="web-edit-label" class="prop-input" style="width:100%" value="' +
          _escapeAttr(sel.labelText) + '"/>' +
        '</div>' +
        '<div class="prop-field prop-field-full" style="margin-top:8px">' +
          '<label class="prop-label">Placeholder</label>' +
          '<input type="text" id="web-edit-placeholder" class="prop-input" style="width:100%" value="' +
          _escapeAttr(sel.placeholder) + '"/>' +
        '</div>' +
        '<div class="prop-field prop-field-full" style="margin-top:8px">' +
          '<label class="prop-label">Field name</label>' +
          '<input type="text" id="web-edit-name" class="prop-input" style="width:100%" value="' +
          _escapeAttr(sel.name) + '"/>' +
        '</div>'
      );
    }

    parts.push(_styleEditHtml(sel));

    parts.push(
      '<p class="web-edit-hint" style="margin-top:12px">' +
      'Edits update the live page and Preview without converting to layers.</p>'
    );
    parts.push(_responsiveOverrideHtml(sel));
    parts.push(_sectionInsertHtml());

    body.innerHTML = parts.join('');
    _wirePanelControls();
  }

  function _escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function _escapeAttr(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;');
  }

  function _mutateSelection(mutator) {
    if (!_selection || !_selection.editId) return false;
    const html = State.get('rawPageHtml');
    const doc = _parseHtml(html);
    const el = _findByEditId(doc, _selection.editId);
    if (!el) {
      if (typeof UI !== 'undefined' && UI.showToast) {
        UI.showToast('Could not find that element — click it again', true);
      }
      return false;
    }
    mutator(el, doc);
    const next = _serializeDoc(doc);
    if (!_commitHtml(next)) return false;
    return true;
  }

  function _wirePanelControls() {
    const textEl = document.getElementById('web-edit-text');
    if (textEl) {
      const applyText = function () {
        const val = textEl.value;
        _mutateSelection(function (el) {
          el.textContent = val;
        });
        if (_selection) _selection.text = val;
      };
      textEl.addEventListener('change', applyText);
      textEl.addEventListener('blur', applyText);
    }

    const navEl = document.getElementById('web-edit-nav');
    if (navEl) {
      navEl.addEventListener('change', function () {
        const slug = navEl.value;
        _mutateSelection(function (el) {
          if (slug) el.setAttribute('data-more-nav', slug);
          else el.removeAttribute('data-more-nav');
        });
        if (_selection) _selection.nav = slug;
        const go = document.getElementById('web-edit-go');
        if (go) go.disabled = !slug;
      });
    }

    const goBtn = document.getElementById('web-edit-go');
    if (goBtn) {
      goBtn.addEventListener('click', function () {
        if (_selection && _selection.nav && typeof TemplateNav !== 'undefined') {
          TemplateNav.navigateToSlug(_selection.nav);
        }
      });
    }

    const imgBtn = document.getElementById('web-edit-replace-img');
    if (imgBtn && _selection && _selection.imageSlot) {
      imgBtn.addEventListener('click', function () {
        if (typeof TemplateImages !== 'undefined' && TemplateImages.replaceSlotFromFile) {
          TemplateImages.replaceSlotFromFile(_selection.imageSlot);
        }
      });
    }

    const labelEl = document.getElementById('web-edit-label');
    if (labelEl) {
      const apply = function () {
        const val = labelEl.value;
        _mutateSelection(function (el, doc) {
          const lab = _labelForInput(doc, el);
          if (lab) {
            // Keep inputs inside the label; only replace direct text
            let set = false;
            lab.childNodes.forEach(function (n) {
              if (n.nodeType === 3 && n.textContent.trim()) {
                n.textContent = val;
                set = true;
              }
            });
            if (!set) {
              lab.insertBefore(doc.createTextNode(val + ' '), lab.firstChild);
            }
          }
        });
        if (_selection) _selection.labelText = val;
      };
      labelEl.addEventListener('change', apply);
      labelEl.addEventListener('blur', apply);
    }

    const phEl = document.getElementById('web-edit-placeholder');
    if (phEl) {
      const apply = function () {
        const val = phEl.value;
        _mutateSelection(function (el) {
          if (val) el.setAttribute('placeholder', val);
          else el.removeAttribute('placeholder');
        });
        if (_selection) _selection.placeholder = val;
      };
      phEl.addEventListener('change', apply);
      phEl.addEventListener('blur', apply);
    }

    const nameField = document.getElementById('web-edit-name');
    if (nameField) {
      const apply = function () {
        const val = nameField.value;
        _mutateSelection(function (el) {
          if (val) el.setAttribute('name', val);
          else el.removeAttribute('name');
        });
        if (_selection) _selection.name = val;
      };
      nameField.addEventListener('change', apply);
      nameField.addEventListener('blur', apply);
    }

    _wireStyleControls();

    document.querySelectorAll('.web-section-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (typeof HtmlSections !== 'undefined' && HtmlSections.insert) {
          HtmlSections.insert(btn.getAttribute('data-section'));
        }
      });
    });

    const layersBtn = document.getElementById('web-dup-freeform')
      || document.getElementById('web-edit-as-layers');
    if (layersBtn) {
      layersBtn.addEventListener('click', function () {
        if (typeof SiteTruth !== 'undefined' && SiteTruth.duplicateAsFreeform) {
          SiteTruth.duplicateAsFreeform();
        } else if (typeof Canvas !== 'undefined' && Canvas.convertPassthroughToLayers) {
          Canvas.convertPassthroughToLayers();
        }
      });
    }

    _wireResponsiveControls();
  }

  function _wireStyleControls() {
    if (!_selection || !_selection.editId) return;

    function spineEnsure() {
      if (typeof moreSpine !== 'undefined' && moreSpine.init) {
        moreSpine.init({ tool: 'design' });
      }
    }
    function spineRecordColor(hex) {
      if (!hex || hex === 'transparent' || hex === 'none') return;
      spineEnsure();
      if (typeof moreSpine !== 'undefined' && moreSpine.recordColor) {
        moreSpine.recordColor(hex);
      }
    }
    function spineRecordFont(stack) {
      if (!stack) return;
      spineEnsure();
      if (typeof moreSpine !== 'undefined' && moreSpine.recordFont) {
        moreSpine.recordFont(stack);
      }
    }

    let _styleCommitTimer = null;
    let _pendingStyle = null;

    function _previewStyleInIframe(prop, value) {
      try {
        const iframe = document.getElementById('canvas-passthrough');
        if (!iframe || !iframe.contentWindow || !_selection || !_selection.editId) return;
        iframe.contentWindow.postMessage({
          type: 'more:html-preview-style',
          editId: _selection.editId,
          prop: prop,
          value: value == null ? '' : value,
        }, '*');
      } catch (_) { /* ignore */ }
    }

    function _commitStyle(prop, value, selKey) {
      _mutateSelection(function (el) {
        if (value === '' || value == null) el.style.removeProperty(prop);
        else el.style.setProperty(prop, value);
      });
      if (_selection && selKey) _selection[selKey] = value;
      try {
        const iframe = document.getElementById('canvas-passthrough');
        if (iframe && iframe.contentWindow && _selection && _selection.editId) {
          setTimeout(function () {
            try {
              iframe.contentWindow.postMessage({
                type: 'more:html-reselect',
                editId: _selection.editId,
              }, '*');
            } catch (_) { /* ignore */ }
          }, 40);
        }
      } catch (_) { /* ignore */ }
    }

    function setStyle(prop, value, selKey, immediate) {
      if (_selection && selKey) _selection[selKey] = value;
      _previewStyleInIframe(prop, value);
      if (immediate) {
        if (_styleCommitTimer) {
          clearTimeout(_styleCommitTimer);
          _styleCommitTimer = null;
        }
        _pendingStyle = null;
        _commitStyle(prop, value, selKey);
        return;
      }
      _pendingStyle = { prop: prop, value: value, selKey: selKey };
      if (_styleCommitTimer) clearTimeout(_styleCommitTimer);
      _styleCommitTimer = setTimeout(function () {
        _styleCommitTimer = null;
        const p = _pendingStyle;
        _pendingStyle = null;
        if (p) _commitStyle(p.prop, p.value, p.selKey);
      }, 180);
    }

    const fontEl = document.getElementById('web-edit-font');
    if (fontEl) {
      fontEl.addEventListener('change', function () {
        const v = fontEl.value;
        setStyle('font-family', v ? ('"' + v + '", system-ui, sans-serif') : '', 'fontFamily', true);
        if (_selection) _selection.fontFamily = v;
        if (v) spineRecordFont(v);
      });
    }

    const sizeEl = document.getElementById('web-edit-fontsize');
    if (sizeEl) {
      const applySize = function () {
        const raw = sizeEl.value.trim();
        if (raw === '') {
          setStyle('font-size', '', 'fontSize');
          return;
        }
        const n = Number(raw);
        if (isNaN(n)) return;
        setStyle('font-size', n + 'px', 'fontSize');
        if (_selection) _selection.fontSize = n;
      };
      sizeEl.addEventListener('change', applySize);
      sizeEl.addEventListener('blur', applySize);
    }

    const weightEl = document.getElementById('web-edit-weight');
    if (weightEl) {
      weightEl.addEventListener('change', function () {
        setStyle('font-weight', weightEl.value, 'fontWeight');
      });
    }

    function wireColorPair(pickerId, textId, cssProp, selKey) {
      const picker = document.getElementById(pickerId);
      const text = document.getElementById(textId);
      if (!picker && !text) return;
      const apply = function (fromPicker, record) {
        let v = fromPicker && picker ? picker.value : (text ? text.value.trim() : '');
        if (fromPicker && text) text.value = v;
        if (!fromPicker && picker && /^#[0-9a-fA-F]{6}$/.test(v)) picker.value = v;
        if (!fromPicker && v && !/^#|^rgb|^hsl/i.test(v) && /^[0-9a-fA-F]{3,8}$/.test(v)) {
          v = '#' + v;
          if (text) text.value = v;
        }
        setStyle(cssProp, v, selKey, !!record);
        if (record) spineRecordColor(v);
      };
      if (picker) {
        picker.addEventListener('input', function () { apply(true, false); });
        picker.addEventListener('change', function () { apply(true, true); });
      }
      if (text) {
        text.addEventListener('change', function () { apply(false, true); });
        text.addEventListener('blur', function () { apply(false, true); });
      }
    }

    wireColorPair('web-edit-color', 'web-edit-color-text', 'color', 'color');
    wireColorPair('web-edit-bg', 'web-edit-bg-text', 'background-color', 'backgroundColor');

    spineEnsure();
    const fontHost = document.getElementById('web-spine-fonts');
    if (fontHost && typeof moreSpine !== 'undefined' && moreSpine.mountFrequentFonts) {
      moreSpine.mountFrequentFonts(fontHost, function (stack) {
        const sel = document.getElementById('web-edit-font');
        if (!sel || !stack) return;
        const short = (moreSpine.fontShortLabel && moreSpine.fontShortLabel(stack)) || String(stack).split(',')[0].trim();
        let opt = Array.from(sel.options).find(function (o) {
          return o.value === stack || o.value === short;
        });
        if (!opt) {
          opt = document.createElement('option');
          opt.value = short;
          opt.textContent = short;
          sel.appendChild(opt);
        }
        sel.value = opt.value;
        setStyle('font-family', '"' + opt.value + '", system-ui, sans-serif', 'fontFamily');
        if (_selection) _selection.fontFamily = opt.value;
        spineRecordFont(stack);
      }, { label: 'Often used', limit: 8, margin: '4px 0 0' });
    }

    function mountColorHost(hostId, cssProp, selKey, pickerId, textId) {
      const host = document.getElementById(hostId);
      if (!host || typeof moreSpine === 'undefined' || !moreSpine.mountFrequentColors) return;
      moreSpine.mountFrequentColors(host, function (hex) {
        const picker = document.getElementById(pickerId);
        const text = document.getElementById(textId);
        if (picker && /^#[0-9a-fA-F]{6}$/.test(hex)) picker.value = hex;
        if (text) text.value = hex;
        setStyle(cssProp, hex, selKey);
        spineRecordColor(hex);
      }, { label: 'Often used', limit: 8, margin: '4px 0 0' });
    }
    mountColorHost('web-spine-text-colors', 'color', 'color', 'web-edit-color', 'web-edit-color-text');
    mountColorHost('web-spine-bg-colors', 'background-color', 'backgroundColor', 'web-edit-bg', 'web-edit-bg-text');
  }

  function _wireResponsiveControls() {
    if (typeof HtmlResponsive === 'undefined') return;
    if (!_selection || !_selection.editId) return;
    const bpId = (typeof State !== 'undefined' && State.get)
      ? (State.get('activeBreakpointId') || 'desktop')
      : 'desktop';
    if (bpId === 'desktop') return;
    const editId = _selection.editId;

    function applyFromFields() {
      const cleaned = {};
      const hideEl = document.getElementById('web-r-hide');
      if (hideEl && hideEl.checked) cleaned.hide = true;

      const maxEl = document.getElementById('web-r-maxw');
      if (maxEl) {
        const v = maxEl.value.trim();
        if (v !== '' && !isNaN(Number(v))) cleaned.maxWidth = Number(v);
      }
      const fsEl = document.getElementById('web-r-fontsize');
      if (fsEl) {
        const v = fsEl.value.trim();
        if (v !== '' && !isNaN(Number(v))) cleaned.fontSize = Number(v);
      }
      const padEl = document.getElementById('web-r-padding');
      if (padEl && padEl.value.trim()) cleaned.padding = padEl.value.trim();
      const flexEl = document.getElementById('web-r-flex');
      if (flexEl && flexEl.value) cleaned.flexDirection = flexEl.value;
      const alignEl = document.getElementById('web-r-align');
      if (alignEl && alignEl.value) cleaned.textAlign = alignEl.value;

      const map = HtmlResponsive.getMap();
      if (!map[bpId]) map[bpId] = {};
      if (!Object.keys(cleaned).length) delete map[bpId][String(editId)];
      else map[bpId][String(editId)] = cleaned;
      HtmlResponsive.setMap(map);
      renderPanel();
    }

    ['web-r-hide', 'web-r-flex', 'web-r-align'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', applyFromFields);
    });
    ['web-r-maxw', 'web-r-fontsize', 'web-r-padding'].forEach(function (id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', applyFromFields);
      el.addEventListener('blur', applyFromFields);
    });

    const clearBtn = document.getElementById('web-r-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        HtmlResponsive.clearOverride(editId, bpId);
        renderPanel();
      });
    }
  }

  function onPassthroughEnter() {
    if (typeof State !== 'undefined' && State.setSelectedIds) {
      State.setSelectedIds([]);
    }
    if (!document.body.classList.contains('web-passthrough-mode')) {
      _setWebFirstTabs(true);
    }
    renderPanel();
    if (typeof CanvasModeBadge !== 'undefined' && CanvasModeBadge.update) {
      CanvasModeBadge.update();
    }
  }

  function onPassthroughExit() {
    _selection = null;
    _setWebFirstTabs(false);
    const section = document.getElementById('prop-section-web');
    if (section) section.style.display = 'none';
    const mkBtn = document.getElementById('btn-make-component');
    if (mkBtn) mkBtn.style.display = '';
    // Refresh layer properties for whatever is still selected — do not
    // hardcode "Nothing selected" (that lied while freeform selection lived on).
    const id = (typeof State !== 'undefined' && State.get) ? State.get('selectedElementId') : null;
    const ids = (id && typeof State.getSelectedIds === 'function') ? State.getSelectedIds() : [];
    if (ids.length > 1 && typeof State.setSelectedIds === 'function') {
      State.setSelectedIds(ids);
    } else if (id && typeof State.selectElement === 'function') {
      State.selectElement(id);
    } else {
      const nameEl = document.getElementById('prop-el-name');
      if (nameEl) nameEl.textContent = 'Nothing selected';
    }
    if (typeof CanvasModeBadge !== 'undefined' && CanvasModeBadge.update) {
      CanvasModeBadge.update();
    }
  }

  /** Called from Panel when a canvas layer is selected. */
  function onLayerSelected() {
    if (_selection) {
      _selection = null;
      _notifyIframeClear();
    }
    const section = document.getElementById('prop-section-web');
    if (section) section.style.display = 'none';
  }

  function handleMessage(data) {
    if (!data || typeof data !== 'object') return false;
    if (data.type === 'more:html-select') {
      setSelectionFromMessage(data);
      return true;
    }
    return false;
  }

  function init() {
    if (_wired) return;
    _wired = true;
    if (typeof State !== 'undefined' && State.on) {
      State.on('rawPageHtml', function () {
        if (isPassthrough()) renderPanel();
        else onPassthroughExit();
      });
      State.on('rawPageHtmlDirty', function () {
        if (isPassthrough()) onPassthroughEnter();
        else onPassthroughExit();
      });
      State.on('activePageId', function () {
        clearSelection({ silent: true });
        if (isPassthrough()) renderPanel();
        else onPassthroughExit();
      });
      State.on('activeBreakpointId', function () {
        if (isPassthrough()) renderPanel();
      });
      State.on('htmlResponsive', function () {
        if (isPassthrough() && document.getElementById('web-responsive-block')) {
          // Avoid full re-render mid-typing; panel already refreshed on apply
        }
      });
      State.on('selectedElementId', function (id) {
        if (id && isPassthrough()) {
          // Layer selection while passthrough shouldn't show layer props
          onLayerSelected();
          renderPanel();
        } else if (id) {
          onLayerSelected();
        }
      });
    }
    if (isPassthrough()) renderPanel();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    setTimeout(init, 0);
  }

  return {
    isPassthrough,
    getSelection,
    clearSelection,
    setSelectionFromMessage,
    prepareTemplateHtml,
    commitHtml: _commitHtml,
    renderPanel,
    onPassthroughEnter,
    onPassthroughExit,
    onLayerSelected,
    handleMessage,
    init,
  };
})();

window.HtmlWebEdit = HtmlWebEdit;
