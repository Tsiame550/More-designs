/* ═══════════════════════════════════════════════════════════════════
   form-runtime.js — Live form bindings for preview, proto, and export
   Expects elements stamped with data-more-id and optional data-sv-variable
═══════════════════════════════════════════════════════════════════ */
(/** Initialize the form runtime module in its private scope. */ function (global) {
  'use strict';

  function stateStyle(element) {
    element = element.querySelector('.sv-validation') || element;
    var host = element.ownerDocument.defaultView;
    var api = host.MoreExportStyles || (global.ExportStyleRuntime && global.ExportStyleRuntime.install(host));
    if (!api) throw new Error('The exported stylesheet runtime is missing.');
    return api.forElement(element);
  }

  var STORE_KEY = '__sv_form_vars';

  /** Read store. Returns an object. */
  function readStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) { return {}; }
  }

  /** Write store. Updates browser storage. */
  function writeStore(data) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (_) {}
  }

  /** Set var. */
  function setVar(name, value) {
    if (!name) return;
    var data = readStore();
    data[name] = value;
    writeStore(data);
    document.querySelectorAll('[data-sv-variable="' + name + '"]').forEach(/** Update el.checked, el.value from document.querySelectorAll. */ function (el) {
      if (el.type === 'checkbox') el.checked = !!value;
      else el.value = value == null ? '' : String(value);
    });
    global.dispatchEvent(new CustomEvent('more-form-var', { detail: { name: name, value: value } }));
  }

  /** Read var. Returns the value selected by the condition. */
  function getVar(name) {
    var data = readStore();
    return Object.prototype.hasOwnProperty.call(data, name) ? data[name] : '';
  }

  /** Bind fields. */
  function bindFields() {
    document.querySelectorAll('[data-sv-variable]').forEach(/** Update el.dataset.svBound, el.checked, el.value from document.querySelectorAll. */ function (el) {
      if (el.dataset.svBound) return;
      el.dataset.svBound = '1';
      var name = el.getAttribute('data-sv-variable');
      if (!name) return;
      var initial = getVar(name);
      if (el.type === 'checkbox') el.checked = !!initial;
      else if (initial !== '' && initial != null) el.value = String(initial);

      var save = /** Save the supplied value. */ function () {
        var val = el.type === 'checkbox' ? el.checked : el.value;
        setVar(name, val);
      };
      el.addEventListener('input', save);
      el.addEventListener('change', save);
    });
  }

  /** Compute sv cls. */
  function svCls(el) {
    if (typeof CodeGen !== 'undefined' && CodeGen.elementClass) return CodeGen.elementClass(el);
    if (!el || !el.label) return 'sv-element';
    var base = String(el.label).toLowerCase()
      .replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/^-+|-+$/g, '') || 'element';
    if (!el.id) return 'sv-' + base;
    var suffix = String(el.id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(-12);
    return 'sv-' + (suffix ? base + '-' + suffix : base);
  }

  /** Connect button links. */
  function wireButtonLinks() {
    document.querySelectorAll('button[data-sv-link-url]').forEach(/** Update btn.dataset.svLinkBound from document.querySelectorAll. */ function (btn) {
      if (btn.dataset.svLinkBound) return;
      btn.dataset.svLinkBound = '1';
      btn.addEventListener('click', /** Handle click for btn; run btn.getAttribute and e.preventDefault. */ function (e) {
        var url = btn.getAttribute('data-sv-link-url');
        if (!url) return;
        e.preventDefault();
        e.stopPropagation();
        var target = btn.getAttribute('data-sv-link-target') || '_blank';
        if (global.parent && global.parent !== global) {
          global.parent.postMessage({ type: 'lcr:open-url', url: url, target: target }, '*');
        } else {
          global.open(url, target === '_self' ? '_self' : '_blank');
        }
      });
    });
  }

  /** Connect proto links. */
  function wireProtoLinks(links, elementById) {
    if (!links || !links.length) return;
    var evtMap = { click: 'click', submit: 'submit', change: 'change', invalid: 'invalid' };

    links.forEach(/** Update formEl from links. */ function (link) {
      var src = elementById[link.sourceId];
      if (!src) return;
      var cls = svCls(src);
      var evt = evtMap[link.trigger] || 'click';

      if (link.trigger === 'submit') {
        var formEl = null;
        if (src.type === 'form-container') {
          formEl = document.querySelector('form.' + cls);
        } else if (src.type === 'form-button' && (src.buttonType === 'submit' || !src.buttonType)) {
          var btn = document.querySelector('.' + cls + ' button, button.' + cls);
          if (btn) {
            btn.addEventListener('click', /** Handle click for btn; run btn.closest and e.preventDefault. */ function (e) {
              var f = btn.closest('form');
              if (f) { e.preventDefault(); runSubmitAction(f, link, elementById); }
            });
          }
          return;
        }
        if (!formEl) formEl = document.querySelector('.' + cls);
        if (!formEl || formEl.tagName !== 'FORM') return;
        formEl.addEventListener('submit', /** Handle submit for formEl; run e.preventDefault and runSubmitAction. */ function (e) {
          e.preventDefault();
          runSubmitAction(formEl, link, elementById);
        });
        return;
      }

      var target = document.querySelector('.' + cls);
      if (!target) return;

      target.addEventListener(evt, /** Complete target.addEventListener; run e.preventDefault and document.querySelector. */ function (e) {
        if (link.action === 'show_validation') {
          e.preventDefault();
          var vid = link.validationTargetId;
          var vel = vid && elementById[vid] ? document.querySelector('.' + svCls(elementById[vid])) : null;
          if (vel) stateStyle(vel).display = 'flex';
          return;
        }
        if (link.action === 'hide_validation') {
          e.preventDefault();
          var hid = link.validationTargetId;
          var hel = hid && elementById[hid] ? document.querySelector('.' + svCls(elementById[hid])) : null;
          if (hel) stateStyle(hel).display = 'none';
          return;
        }
        if (link.action === 'set_variable') {
          e.preventDefault();
          var field = target.querySelector('input,textarea,select') || target;
          var vname = link.variableName || (src.field || src.name);
          if (vname) setVar(vname, field.type === 'checkbox' ? field.checked : field.value);
          return;
        }
        if (link.action === 'navigate_page' && link.targetPageId) {
          e.preventDefault();
          var slug = link.targetPageSlug || link.targetPageId;
          if (global.moreNavigatePage) global.moreNavigatePage(slug);
          else if (global.parent) global.parent.postMessage({ type: 'lcr:navigate-page', pageId: slug }, '*');
          return;
        }
        if (link.action === 'url' && link.url) {
          e.preventDefault();
          if (global.parent) global.parent.postMessage({ type: 'lcr:open-url', url: link.url }, '*');
          else global.open(link.url, link.externalTarget || '_blank');
        }
      });
    });
  }

  /** Compute run submit action. */
  function runSubmitAction(formEl, link, elementById) {
    if (link.validate !== false && formEl && !formEl.checkValidity()) {
      formEl.reportValidity();
      if (link.validationTargetId && elementById[link.validationTargetId]) {
        var vel = document.querySelector('.' + svCls(elementById[link.validationTargetId]));
        if (vel) stateStyle(vel).display = 'flex';
      }
      return;
    }
    if (link.action === 'navigate_page' && link.targetPageId) {
      var slug = link.targetPageSlug || link.targetPageId;
      if (global.moreNavigatePage) global.moreNavigatePage(slug);
      else if (global.parent) global.parent.postMessage({ type: 'lcr:navigate-page', pageId: slug }, '*');
      return;
    }
    if (link.action === 'show_validation' && link.validationTargetId && elementById[link.validationTargetId]) {
      var showEl = document.querySelector('.' + svCls(elementById[link.validationTargetId]));
      if (showEl) stateStyle(showEl).display = 'flex';
      return;
    }
    if (link.action === 'url' && link.url) {
      if (global.parent) global.parent.postMessage({ type: 'lcr:open-url', url: link.url }, '*');
      else global.open(link.url, link.externalTarget || '_blank');
      return;
    }
    if (global.parent) {
      global.parent.postMessage({ type: 'lcr:form-submit', id: formEl.id || formEl.className || 'form' }, '*');
    }
  }

  /** Initialize config. */
  function init(config) {
    config = config || {};
    if (config.variables) {
      Object.keys(config.variables).forEach(/** Apply setVar to this entry. */ function (k) { setVar(k, config.variables[k]); });
    }
    bindFields();
    wireButtonLinks();
    if (config.protoLinks && config.elementById) {
      wireProtoLinks(config.protoLinks, config.elementById);
    }
  }

  global.moreFormRuntime = {
    init: init,
    setVar: setVar,
    getVar: getVar,
    bindFields: bindFields,
    wireButtonLinks: wireButtonLinks,
    wireProtoLinks: wireProtoLinks,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', /** Handle DOMContentLoaded for document; run bindFields and wireButtonLinks. */ function () { bindFields(); wireButtonLinks(); });
  } else {
    bindFields();
    wireButtonLinks();
  }
})(typeof window !== 'undefined' ? window : globalThis);
