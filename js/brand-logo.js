/**
 * MORE cube and wordmark lockup + post-sign-in boot splash
 */
(/** Initialize the brand logo module in its private scope. */ function () {
  'use strict';

  var MARK =
    '<img class="more-logo-mark" src="/img/more-logo.svg?v=cube-1" alt="" draggable="false">';

  /** Compute markup. */
  function markup(opts) {
    opts = opts || {};
    var cls = 'more-logo sv-logo' +
      (opts.size ? ' more-logo--' + opts.size : '') +
      (opts.pulse || opts.draw ? ' more-logo--pulse' : '') +
      (opts.onDark ? ' more-logo--on-dark' : '');
    return '<span class="' + cls + '" aria-label="More">' + MARK + '</span>';
  }

  var splashHtml =
    '<div class="more-boot-content">' +
      '<svg class="more-boot-cube" viewBox="0 0 64 64" width="56" height="56" aria-hidden="true" focusable="false"><path class="more-cube-top" fill="#fb493d" d="M32 3 58 17 32 32 6 17z"/><path class="more-cube-left" fill="#2769f0" d="M6 17 32 32v29L6 46z"/><path class="more-cube-right" fill="#ffc72c" d="M32 32 58 17v29L32 61z"/></svg>' +
      '<span class="more-boot-caption">Opening your workspace…</span>' +
    '</div>';

  /** Ensure splash. Returns el. */
  function ensureSplash() {
    var el = document.getElementById('sv-boot-splash');
    if (!el) {
      el = document.createElement('div');
      el.id = 'sv-boot-splash';
      el.className = 'sv-boot-splash';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', 'Preparing More');
    if (!el.querySelector('.more-boot-content')) el.innerHTML = splashHtml;
    return el;
  }

  /** Show the supplied value. Returns el. */
  function show() {
    var el = ensureSplash();
    el.hidden = false;
    el.classList.remove('is-done', 'is-leaving');
    document.documentElement.classList.remove('sv-skip-boot');
    el.setAttribute('aria-busy', 'true');
    clearTimeout(hide._transition);
    // The destination owns completion; slow networks must not dismiss the splash.
    return el;
  }

  /** Hide the supplied value. */
  function hide() {
    var el = document.getElementById('sv-boot-splash');
    if (!el || el.hidden || el.classList.contains('is-done') || el.classList.contains('is-leaving')) return;
    el.setAttribute('aria-busy', 'false');
    el.classList.add('is-leaving');
    hide._transition = setTimeout(/** Defer el.classList.add and el.classList.remove until this scheduled callback. */ function () {
      el.hidden = true;
      el.classList.add('is-done');
      el.classList.remove('is-leaving');
    }, window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 280);
  }

  var api = { markup: markup, show: show, hide: hide };
  globalThis.MoreLogo = api;
  globalThis.MoreBoot = api;
  globalThis.moreLogo = api;
  globalThis.moreBoot = api;
})();
