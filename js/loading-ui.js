/**
 * loading-ui.js — Shared spinners & skeleton loaders for more pages
 */
const LoadingUI = (/** Initialize the loading ui module in its private scope. */ function () {
  'use strict';

  /** Compute spinner. */
  function spinner(size, variant) {
    var cls = 'sv-spinner';
    if (size === 'sm') cls += ' sv-spinner--sm';
    if (size === 'lg') cls += ' sv-spinner--lg';
    if (variant === 'white') cls += ' sv-spinner--white';
    return '<div class="' + cls + '" role="status" aria-hidden="true"></div>';
  }

  /** Block label and opts. */
  function block(label, opts) {
    opts = opts || {};
    var tight = opts.tight ? ' sv-loading--tight' : '';
    var inline = opts.inline ? ' sv-loading--inline' : '';
    var size = opts.size || 'lg';
    return '<div class="sv-loading' + tight + inline + '" role="status" aria-live="polite">' +
      spinner(size) +
      (label ? '<span>' + label + '</span>' : '') +
      '</div>';
  }

  /** Compute skel lines. */
  function skelLines(wide) {
    return '<div class="sv-skel sv-skel-block w80"></div>' +
      '<div class="sv-skel sv-skel-block' + (wide ? ' w60' : ' w40') + '"></div>';
  }

  /** Compute file grid. */
  function fileGrid(count) {
    count = count || 4;
    var items = '';
    for (var i = 0; i < count; i++) {
      items += '<div class="sv-skel-file">' +
        '<div class="sv-skel-file-thumb"></div>' +
        '<div class="sv-skel-file-body">' + skelLines(true) + '</div></div>';
    }
    return '<div class="sv-skel-grid" aria-busy="true" aria-label="Loading">' + items + '</div>';
  }

  /** Compute template grid. */
  function templateGrid(count) {
    count = count || 6;
    var items = '';
    for (var i = 0; i < count; i++) {
      items += '<div class="sv-skel-tmpl">' +
        '<div class="sv-skel-tmpl-thumb"></div>' +
        '<div class="sv-skel-tmpl-body">' + skelLines(true) + '</div></div>';
    }
    return '<div class="sv-skel-tmpl-grid" aria-busy="true" aria-label="Loading templates">' + items + '</div>';
  }

  /** Compute template panel cards. */
  function templatePanelCards(count) {
    count = count || 4;
    var items = '';
    for (var i = 0; i < count; i++) {
      items += '<div class="sv-skel-tpl-mini">' +
        '<div class="sv-skel-tpl-mini-thumb"></div>' +
        '<div class="sv-skel-tpl-mini-body">' + skelLines(false) + '</div></div>';
    }
    return '<div class="sv-skel-tpl-panel" aria-busy="true">' + items + '</div>';
  }

  /** Compute community rows. */
  function communityRows(count) {
    count = count || 3;
    var items = '';
    for (var i = 0; i < count; i++) {
      items += '<div class="sv-skel-community-item">' +
        '<div class="sv-skel sv-skel-community-thumb"></div>' +
        '<div class="sv-skel-community-body">' + skelLines(false) + '</div>' +
        '<div class="sv-skel sv-skel-community-btn"></div></div>';
    }
    return '<div class="sv-skel-community" aria-busy="true">' + items + '</div>';
  }

  /** Compute list rows. */
  function listRows(count, withActions) {
    count = count || 4;
    var items = '';
    for (var i = 0; i < count; i++) {
      items += '<div class="sv-skel-row">' +
        '<div class="sv-skel sv-skel-row-icon"></div>' +
        '<div class="sv-skel-row-body">' + skelLines(true) + '</div>' +
        (withActions ? '<div class="sv-skel sv-skel-row-actions"></div>' : '') +
        '</div>';
    }
    return '<div class="sv-skel-rows" aria-busy="true" aria-label="Loading">' + items + '</div>';
  }

  /** Compute stats strip. */
  function statsStrip() {
    return '<div class="sv-skel-stats" aria-busy="true">' +
      '<div><div class="sv-skel sv-skel-stat-num"></div><div class="sv-skel sv-skel-stat-label"></div></div>' +
      '<div><div class="sv-skel sv-skel-stat-num"></div><div class="sv-skel sv-skel-stat-label"></div></div>' +
      '<div><div class="sv-skel sv-skel-stat-num"></div><div class="sv-skel sv-skel-stat-label"></div></div>' +
      '</div>';
  }

  /** Compute plan card. */
  function planCard() {
    return '<div class="sv-skel-card" aria-busy="true">' +
      '<div style="display:flex;align-items:center;gap:14px;margin-bottom:16px">' +
      '<div class="sv-skel" style="width:56px;height:24px;border-radius:99px"></div>' +
      '<div style="flex:1">' + skelLines(true) + '</div></div>' +
      '<div class="sv-skel sv-skel-block" style="height:8px;margin-bottom:12px"></div>' +
      '<div class="sv-skel sv-skel-block w80" style="height:8px"></div>' +
      '</div>';
  }

  /** Show el and html. */
  function show(el, html) {
    if (!el) return;
    el.innerHTML = html;
    el.setAttribute('aria-busy', 'true');
  }

  /** Compute button loading. */
  function buttonLoading(btn, loading, label) {
    if (!btn) return;
    if (loading) {
      if (!btn.dataset.svLabel) btn.dataset.svLabel = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = spinner('sm', btn.classList.contains('btn-primary') ? 'white' : '') +
        (label ? '<span>' + label + '</span>' : '');
    } else {
      btn.disabled = false;
      if (btn.dataset.svLabel) {
        btn.innerHTML = btn.dataset.svLabel;
        delete btn.dataset.svLabel;
      }
    }
  }

  return {
    spinner: spinner,
    block: block,
    fileGrid: fileGrid,
    templateGrid: templateGrid,
    templatePanelCards: templatePanelCards,
    communityRows: communityRows,
    listRows: listRows,
    statsStrip: statsStrip,
    planCard: planCard,
    show: show,
    buttonLoading: buttonLoading,
  };
})();

globalThis.LoadingUI = LoadingUI;

/**
 * Thin boot/pane/grid wrapper — one contract, same LoadingUI primitives.
 */
const moreLoad = (/** Initialize the loading ui module in its private scope. */ function () {
  'use strict';

  /** Resolve host. Returns host. */
  function resolve(host) {
    if (!host) return document.querySelector('[data-load-root]');
    if (typeof host === 'string') return document.querySelector(host);
    return host;
  }

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, /** Complete String.replace; select c. */ function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /** Compute layer for. Returns layer. */
  function layerFor(el) {
    if (!el) return null;
    var layer = el.querySelector(':scope > .sv-boot') || el.querySelector('.sv-boot');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'sv-boot';
      layer.setAttribute('data-sv-boot', '');
      layer.setAttribute('role', 'status');
      el.appendChild(layer);
    }
    return layer;
  }

  /** Compute boot. */
  function boot(host, label) {
    var el = resolve(host);
    if (!el) return;
    var layer = layerFor(el);
    layer.hidden = false;
    layer.removeAttribute('hidden');
    layer.removeAttribute('data-fail');
    if (typeof LoadingUI !== 'undefined') {
      LoadingUI.show(layer, LoadingUI.block(label || 'Opening…'));
    }
    el.setAttribute('aria-busy', 'true');
  }

  /** Compute done. */
  function done(host) {
    var el = resolve(host);
    if (!el) return;
    var layer = el.querySelector('.sv-boot');
    if (layer) {
      layer.hidden = true;
      layer.setAttribute('hidden', '');
    }
    el.removeAttribute('aria-busy');
  }

  /** Compute fail. */
  function fail(host, opts) {
    opts = opts || {};
    var el = resolve(host);
    if (!el) return;
    var layer = layerFor(el);
    var home = opts.home || 'dashboard.html';
    var msg = opts.message || 'Couldn’t open';
    layer.hidden = false;
    layer.removeAttribute('hidden');
    layer.setAttribute('data-fail', '1');
    layer.innerHTML = '<div class="sv-boot-fail" role="alert">' +
      '<p>' + esc(msg) + '</p>' +
      (opts.retry ? '<button type="button" class="sv-boot-retry">Try again</button>' : '') +
      '<a class="sv-boot-home" href="' + esc(home) + '">Dashboard</a></div>';
    if (opts.retry) {
      var btn = layer.querySelector('.sv-boot-retry');
      if (btn) btn.addEventListener('click', /** Handle click for btn; run opts.retry. */ function () { opts.retry(); });
    }
    el.removeAttribute('aria-busy');
  }

  /** Compute say. */
  function say(msg) {
    var text = String(msg || 'That didn’t work').replace(/\s+/g, ' ').trim();
    if (/try again/i.test(text)) return text;
    return text.replace(/[.!?]+$/, '') + '. Try again.';
  }

  /** Compute fail inline. */
  function failInline(el, opts) {
    opts = opts || {};
    var node = resolve(el);
    if (!node) return;
    var msg = opts.message || 'Couldn’t load';
    node.removeAttribute('aria-busy');
    node.innerHTML = '<div class="sv-inline-fail" role="alert"><p>' + esc(msg) + '</p>' +
      (opts.retry ? '<button type="button" class="sv-boot-retry">Try again</button>' : '') + '</div>';
    if (opts.retry) {
      var btn = node.querySelector('.sv-boot-retry');
      if (btn) btn.addEventListener('click', /** Handle click for btn; run opts.retry. */ function () { opts.retry(); });
    }
  }

  /** Compute grid. */
  function grid(el, kind, count) {
    var node = resolve(el);
    if (!node || typeof LoadingUI === 'undefined') return;
    var html = kind === 'templates' ? LoadingUI.templateGrid(count) : LoadingUI.fileGrid(count);
    LoadingUI.show(node, html);
  }

  /** Compute pane. */
  function pane(el, label) {
    var node = resolve(el);
    if (!node || typeof LoadingUI === 'undefined') return;
    LoadingUI.show(node, LoadingUI.block(label || 'Loading…', { tight: true }));
  }

  /** Compute action. */
  function action(el, loading, label) {
    var node = resolve(el);
    if (!node || typeof LoadingUI === 'undefined') return;
    var spin = node.tagName === 'BUTTON' || node.tagName === 'LABEL' ||
      node.classList.contains('btn-new') || node.classList.contains('card-new') ||
      node.classList.contains('btn-confirm') || node.classList.contains('btn-primary');
    if (spin) {
      LoadingUI.buttonLoading(node, loading, label);
      return;
    }
    if (loading) {
      node.setAttribute('aria-busy', 'true');
      node.classList.add('sv-action-busy');
    } else {
      node.removeAttribute('aria-busy');
      node.classList.remove('sv-action-busy');
    }
  }

  return { boot: boot, done: done, fail: fail, failInline: failInline, say: say, grid: grid, pane: pane, action: action };
})();

globalThis.moreLoad = moreLoad;
