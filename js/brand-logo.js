/**
 * MORE cube and wordmark lockup + post-sign-in boot splash
 */
(function () {
  'use strict';

  var MARK =
    '<img class="more-logo-mark" src="/img/more-logo.svg?v=cube-1" alt="" draggable="false">';

  function markup(opts) {
    opts = opts || {};
    var cls = 'more-logo sv-logo' +
      (opts.size ? ' more-logo--' + opts.size : '') +
      (opts.pulse || opts.draw ? ' more-logo--pulse' : '') +
      (opts.onDark ? ' more-logo--on-dark' : '');
    return '<span class="' + cls + '" aria-label="More">' + MARK + '</span>';
  }

  var splashHtml =
    markup({ size: 'xl', pulse: true }) +
    '<span class="sv-sr-only">Preparing More</span>';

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
    if (!el.querySelector('.more-logo')) el.innerHTML = splashHtml;
    return el;
  }

  function show() {
    var el = ensureSplash();
    el.hidden = false;
    el.classList.remove('is-done', 'is-leaving');
    clearTimeout(show._failsafe);
    show._failsafe = setTimeout(function () {
      try { hide(); } catch (_) {}
    }, 12000);
    return el;
  }

  function hide() {
    clearTimeout(show._failsafe);
    var el = document.getElementById('sv-boot-splash');
    if (!el || el.hidden || el.classList.contains('is-done')) return;
    el.classList.add('is-leaving');
    setTimeout(function () {
      el.hidden = true;
      el.classList.add('is-done');
      el.classList.remove('is-leaving');
    }, 280);
  }

  var api = { markup: markup, show: show, hide: hide };
  globalThis.MoreLogo = api;
  globalThis.MoreBoot = api;
  globalThis.moreLogo = api;
  globalThis.moreBoot = api;
})();
