/* Phone navigation and canvas routing shared by More's workspaces. */
(function (global) {
  'use strict';

  var PHONE_MAX = 700;
  var canvasPages = {
    'app.html': 'design',
    'megstudio.html': 'studio',
    'studio.html': 'studio',
    'formbuilder.html': 'forms',
    'present.html': 'present',
    'flowmap.html': 'studio'
  };
  var nav = [
    ['work', 'Work', 'dashboard.html', 'M3 7h7l2 2h9v11H3z'],
    ['chat', 'AI chat', 'dashboard.html#chat', 'M3 4h18v13H9l-6 4zM7 9h10M7 13h7'],
    ['templates', 'Templates', 'templates.html', 'M3 3h18v18H3zM3 8h18M9 8v13'],
    ['library', 'Library', 'dashboard.html#library', 'M4 4h4v16H4zM11 4h4v16h-4zM18 5l3 14'],
    ['codebridge', 'Code', 'dashboard.html#codebridge', 'M8 7l-4 5 4 5m8-10 4 5-4 5M13 5l-2 14']
  ];

  function isPhone() {
    try {
      var override = global.sessionStorage.getItem('more_force_mobile');
      if (override === '1' || override === '0') return override === '1';
    } catch (_) {}
    var width = Math.min(global.innerWidth, global.screen.width || global.innerWidth);
    var ua = String(global.navigator.userAgent || '');
    if (/iPad|Android(?!.*Mobile)|Tablet/i.test(ua) && width >= PHONE_MAX) return false;
    return width <= PHONE_MAX || (/iPhone|iPod|Android.*Mobile|IEMobile/i.test(ua) && width < 900);
  }

  function updateDock(id) {
    global.document.querySelectorAll('.more-phone-dock-item').forEach(function (link) {
      var active = link.dataset.nav === id;
      link.classList.toggle('is-on', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  global.MoreMobileShell = { isPhone: isPhone, updateDock: updateDock };
  if (!isPhone()) return;

  var doc = global.document;
  var page = global.location.pathname.split('/').pop();
  if (Object.hasOwn(canvasPages, page)) {
    global.location.replace('/dashboard.html?canvas=' + canvasPages[page]);
    return;
  }

  doc.documentElement.classList.add('more-phone');
  doc.addEventListener('DOMContentLoaded', function () {
    doc.body.classList.add('more-phone');
    doc.querySelectorAll('a[href]').forEach(function (link) {
      if (link.origin === global.location.origin && Object.hasOwn(canvasPages, link.pathname.split('/').pop())) {
        link.classList.add('more-phone-hide');
      }
    });

    var active = {
      'dashboard.html': 'work',
      'writer.html': 'work',
      'photolab.html': 'work',
      'templates.html': 'templates',
      'community.html': 'library',
      'library.html': 'library',
      'codebridge.html': 'codebridge'
    }[page];
    if (!active || !global.localStorage.getItem('more_api_token')) return;

    var dock = doc.createElement('nav');
    dock.className = 'more-phone-dock';
    dock.setAttribute('aria-label', 'Workspace');
    nav.forEach(function (item) {
      var link = doc.createElement('a');
      link.className = 'more-phone-dock-item';
      link.dataset.nav = item[0];
      link.href = page === 'dashboard.html' && item[2].startsWith('dashboard.html')
        ? (item[2].slice('dashboard.html'.length) || '#home') : item[2];
      link.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="' +
        item[3] + '"/></svg><span>' + item[1] + '</span>';
      dock.appendChild(link);
    });
    doc.body.classList.add('more-phone-has-dock');
    doc.body.appendChild(dock);
    if (page === 'dashboard.html') {
      global.applyHashTool();
      global.addEventListener('hashchange', function () {
        global.applyHashTool();
        global.scrollTo(0, 0);
      });
    } else {
      updateDock(active);
    }
  });
})(window);
