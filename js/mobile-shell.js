/**
 * mobile-shell.js — Phone companion shell for More.
 *
 * Phone: clean access to Writer, Photo, Photolab, Codebridge (+ account pages).
 * Excluded canvases: Design (app), Studio, Formbuilder editor, Present.
 * Tablet / desktop: unchanged.
 */
(/** Initialize the mobile shell module in its private scope. */ function (global) {
  'use strict';

  var PHONE_MAX = 700;
  var CANVAS_PAGES = {
    'app.html': 'design',
    'studio.html': 'studio',
    'formbuilder.html': 'forms',
    'present.html': 'present',
    'flowmap.html': 'studio'
  };

  var ALLOWED_EDITORS = {
    'writer.html': 'writer',
    'photolab.html': 'photolab',
    'codebridge.html': 'codebridge',
    'dashboard.html': 'home',
    'library.html': 'photo',
    'settings.html': 'home',
    'notifications.html': 'home',
    'profile.html': 'home',
    'team.html': 'home',
    'billing.html': 'home',
    'support.html': 'home',
    'docs.html': 'home',
    'trash.html': 'home',
    'community.html': 'home'
  };

  var NAV = [
    { id: 'home', label: 'Home', href: 'dashboard.html', hash: '' },
    { id: 'writer', label: 'Writer', href: 'dashboard.html#writer', hash: 'writer' },
    { id: 'photo', label: 'Photo', href: 'dashboard.html#photo', hash: 'photo' },
    { id: 'photolab', label: 'Photolab', href: 'dashboard.html#photolab', hash: 'photolab' },
    { id: 'codebridge', label: 'Code', href: 'dashboard.html#codebridge', hash: 'codebridge' }
  ];

  /** Compute page name. */
  function pageName() {
    var path = (global.location.pathname || '').split('/').pop() || '';
    return path.split('?')[0] || 'index.html';
  }

  /** Check whether phone. */
  function isPhone() {
    try {
      if (global.sessionStorage && global.sessionStorage.getItem('more_force_mobile') === '1') return true;
      if (global.sessionStorage && global.sessionStorage.getItem('more_force_mobile') === '0') return false;
    } catch (_) { /* ignore */ }
    var w = Math.min(global.innerWidth || 9999, (global.screen && global.screen.width) || 9999);
    var ua = String(global.navigator && global.navigator.userAgent || '');
    var phoneUa = /iPhone|iPod|Android.*Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
    var tabletUa = /iPad|Android(?!.*Mobile)|Tablet/i.test(ua);
    if (tabletUa && w >= 700) return false;
    if (phoneUa && w < 900) return true;
    return w <= PHONE_MAX;
  }

  /** Mark shell. */
  function markShell() {
    var root = global.document && global.document.documentElement;
    if (root) root.classList.add('more-phone');
    if (global.document && global.document.body) global.document.body.classList.add('more-phone');
  }

  /** Compute gate canvas. */
  function gateCanvas() {
    var page = pageName();
    var kind = CANVAS_PAGES[page];
    if (!kind) return false;
    try {
      var reason = encodeURIComponent(kind);
      global.location.replace('dashboard.html?canvas=' + reason + '#' + (kind === 'forms' ? 'writer' : 'home'));
    } catch (_) {
      global.location.href = 'dashboard.html#home';
    }
    return true;
  }

  /** Compute svg. */
  function svg(name) {
    var paths = {
      home: '<path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
      writer: '<path d="M5 20h4L19 10a2 2 0 0 0 0-2.8l-1.2-1.2a2 2 0 0 0-2.8 0L5 16v4z"/><path d="M14 7l3 3"/>',
      photo: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M3 16l5-4 3 3 3-2 4 3"/>',
      photolab: '<rect x="4" y="6" width="16" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M8 6V5h8v1"/>',
      codebridge: '<path d="M8 7 4 12l4 5M16 7l4 5-4 5M13 5l-2 14"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || paths.home) + '</svg>';
  }

  /** Compute active nav id. */
  function activeNavId() {
    var page = pageName();
    if (page === 'writer.html') return 'writer';
    if (page === 'photolab.html') {
      try {
        if (/video=1|mode=video/i.test(global.location.search || '')) return 'photolab';
      } catch (_) { /* ignore */ }
      return 'photo';
    }
    if (page === 'codebridge.html') return 'codebridge';
    if (page === 'library.html') return 'photo';
    if (page === 'dashboard.html') {
      var hash = (global.location.hash || '').replace(/^#/, '');
      if (hash === 'writer' || hash === 'photo' || hash === 'photolab' || hash === 'codebridge') return hash;
      return 'home';
    }
    return 'home';
  }

  /** Compute inject dock. */
  function injectDock() {
    if (!global.document || global.document.getElementById('more-phone-dock')) return;
    var dock = global.document.createElement('nav');
    dock.id = 'more-phone-dock';
    dock.className = 'more-phone-dock';
    dock.setAttribute('aria-label', 'More on phone');
    var active = activeNavId();
    dock.innerHTML = NAV.map(/** Complete NAV.map; run svg. */ function (item) {
      var on = item.id === active ? ' is-on' : '';
      return '<a class="more-phone-dock-item' + on + '" href="' + item.href + '" data-nav="' + item.id + '">' +
        svg(item.id) + '<span>' + item.label + '</span></a>';
    }).join('');
    global.document.body.appendChild(dock);
  }

  /** Compute strip canvas links. */
  function stripCanvasLinks() {
    if (!global.document) return;
    var nodes = global.document.querySelectorAll('a[href="app.html"], a[href="formbuilder.html"], a[href="present.html"]');
    for (var i = 0; i < nodes.length; i++) {
      var a = nodes[i];
      a.setAttribute('hidden', '');
      a.classList.add('more-phone-hide');
      a.setAttribute('aria-hidden', 'true');
    }
  }

  /** Show canvas notice. */
  function showCanvasNotice() {
    try {
      var params = new URLSearchParams(global.location.search || '');
      var canvas = params.get('canvas');
      if (!canvas) return;
      var labels = {
        design: 'Design canvas',
        studio: 'Studio',
        forms: 'Form builder canvas',
        present: 'Present canvas'
      };
      var label = labels[canvas] || 'That canvas';
      var el = global.document.getElementById('more-phone-banner');
      if (!el) {
        el = global.document.createElement('div');
        el.id = 'more-phone-banner';
        el.className = 'more-phone-banner';
        el.setAttribute('role', 'status');
        var host = global.document.querySelector('.main') || global.document.body;
        host.insertBefore(el, host.firstChild);
      }
      el.textContent = label + ' needs a larger screen. Use Writer, Photo, Photolab, or Codebridge here.';
      params.delete('canvas');
      var next = params.toString();
      var url = global.location.pathname + (next ? '?' + next : '') + (global.location.hash || '');
      if (global.history && global.history.replaceState) global.history.replaceState({}, '', url);
    } catch (_) { /* ignore */ }
  }

  /** Build home. */
  function buildHome(root) {
    if (!root || root.querySelector('.more-phone-home')) return;
    var wrap = global.document.createElement('div');
    wrap.className = 'more-phone-home';
    wrap.innerHTML =
      '<header class="more-phone-hero">' +
        '<p class="more-phone-kicker">More</p>' +
        '<h1>Continue on your phone</h1>' +
        '<p class="more-phone-lede">Writer, Photo, Photolab, and Codebridge — clear pages, no design canvases.</p>' +
      '</header>' +
      '<div class="more-phone-dest">' +
        card('writer', 'Writer', 'Documents and notes', 'dashboard.html#writer') +
        card('photo', 'Photo', 'Your images, ready to open', 'dashboard.html#photo') +
        card('photolab', 'Photolab', 'Adjust, crop, and grade', 'dashboard.html#photolab') +
        card('codebridge', 'Codebridge', 'HTML, CSS, JS with preview', 'dashboard.html#codebridge') +
      '</div>' +
      '<div class="more-phone-links">' +
        '<a href="settings.html">Settings</a>' +
        '<a href="notifications.html">Notifications</a>' +
        '<a href="support.html">Help</a>' +
      '</div>';
    root.insertBefore(wrap, root.firstChild);
  }

  /** Compute card. */
  function card(id, title, sub, href) {
    return '<a class="more-phone-card" href="' + href + '" data-dest="' + id + '">' +
      '<span class="more-phone-card-icon">' + svg(id) + '</span>' +
      '<span class="more-phone-card-text"><strong>' + title + '</strong><span>' + sub + '</span></span>' +
      '<span class="more-phone-card-go" aria-hidden="true">→</span></a>';
  }

  /** Compute enhance dashboard. */
  function enhanceDashboard() {
    var doc = global.document;
    if (!doc) return;

    // Tool tabs: keep only phone-allowed destinations
    var tabs = doc.querySelectorAll('.tool-tabs .tool-tab');
    for (var i = 0; i < tabs.length; i++) {
      var tab = tabs[i];
      var onclick = tab.getAttribute('onclick') || '';
      var keep = /switchTool\('(photolab|writer|codebridge|studio)'/.test(onclick) ||
        /switchTool\('photo'/.test(onclick);
      var isWebworks = /app\.html/.test(onclick) || /Webworks/i.test(tab.textContent || '');
      var isLib = /switchTool\('library'/.test(onclick);
      var isDesign = /switchTool\('design'/.test(onclick);
      if (isWebworks || isLib || isDesign || !keep) {
        if (!/switchTool\('(photolab|writer|codebridge|photo|studio)'/.test(onclick)) {
          tab.setAttribute('hidden', '');
          tab.classList.add('more-phone-hide');
        }
      }
    }

    // Ensure Photo + Photolab + Writer + Codebridge tabs exist / visible
    ensureToolTab('photo', 'Photo', 1);
    ensureToolTab('photolab', 'Photolab', 2);
    ensureToolTab('writer', 'Writer', 3);
    ensureToolTab('codebridge', 'Codebridge', 4);

    var designView = doc.getElementById('view-design');
    if (designView) {
      designView.classList.add('more-phone-design-host');
      buildHome(designView);
      var clutter = designView.querySelectorAll('.search-wrap, .toolbar, .sec-header, #files-loading, #files-grid, #files-empty, #tmpl-section');
      for (var c = 0; c < clutter.length; c++) clutter[c].classList.add('more-phone-hide');
    }

    // Photo view: clean image shelf (library assets), not a canvas
    ensurePhotoView();

    // Clean copy on allowed hubs
    setHero('view-photolab', 'Photolab', 'Open a project to adjust photos and short clips.');
    setHero('view-writer', 'Writer', 'Write and edit documents. Forms stay on larger screens.');
    setHero('view-codebridge', 'Codebridge', 'Edit HTML, CSS, and JavaScript with a live preview.');

    // Hide forms block under Writer on phone (canvas-adjacent)
    var writerView = doc.getElementById('view-writer');
    if (writerView) {
      var kids = writerView.querySelectorAll('.studio-body .sec-header, .studio-body > p, #formbuilder-grid, #formbuilder-empty');
      for (var k = 0; k < kids.length; k++) {
        var node = kids[k];
        var title = (node.textContent || '').trim();
        if (node.id === 'formbuilder-grid' || node.id === 'formbuilder-empty' ||
            title === 'Forms' || /Forms are part of Writer/i.test(title) ||
            (node.classList.contains('sec-header') && /Forms/.test(title))) {
          node.classList.add('more-phone-hide');
        }
      }
    }

    // The library remains desktop-only; Studio supports responsive design editing.
    ['view-library'].forEach(/** Apply doc.getElementById and v.classList.add to this entry. */ function (id) {
      var v = doc.getElementById(id);
      if (v) v.classList.add('more-phone-hide');
    });

    showCanvasNotice();
    patchSwitchTool();
  }

  /** Set hero. */
  function setHero(viewId, title, lede) {
    var view = global.document.getElementById(viewId);
    if (!view) return;
    var h = view.querySelector('.studio-hero h1');
    var p = view.querySelector('.studio-hero p');
    if (h) h.textContent = title;
    if (p) p.textContent = lede;
  }

  /** Ensure tool tab. */
  function ensureToolTab(tool, label, index) {
    var nav = global.document.querySelector('.tool-tabs');
    if (!nav) return;
    var existing = nav.querySelector('.tool-tab[data-phone-tool="' + tool + '"]') ||
      nav.querySelector('.tool-tab[onclick*="\'' + tool + '\'"]');
    if (existing) {
      existing.removeAttribute('hidden');
      existing.classList.remove('more-phone-hide');
      existing.setAttribute('data-phone-tool', tool);
      return;
    }
    var btn = global.document.createElement('button');
    btn.className = 'tool-tab';
    btn.setAttribute('data-phone-tool', tool);
    btn.setAttribute('type', 'button');
    btn.onclick = /** Compute btn.onclick. */ function () {
      if (typeof global.switchTool === 'function') global.switchTool(tool, btn);
      else global.location.hash = tool;
    };
    btn.innerHTML = svg(tool) + ' ' + label;
    var kids = nav.children;
    if (kids[index]) nav.insertBefore(btn, kids[index]);
    else nav.appendChild(btn);
  }

  /** Ensure photo view. */
  function ensurePhotoView() {
    var doc = global.document;
    if (doc.getElementById('view-photo')) return;
    var main = doc.getElementById('main-area');
    if (!main) return;
    var view = doc.createElement('div');
    view.id = 'view-photo';
    view.className = 'tool-panel tool-workspace';
    view.style.display = 'none';
    view.innerHTML =
      '<div class="studio-hero">' +
        '<h1>Photo</h1>' +
        '<p>Your images in one place. Open any photo in Photolab to edit.</p>' +
      '</div>' +
      '<div class="studio-body">' +
        '<div class="sec-header"><span class="sec-title">Your photos</span>' +
          '<button type="button" class="btn-new" id="more-phone-photo-upload">+ Upload</button></div>' +
        '<div class="file-grid" id="photo-grid"></div>' +
        '<div class="empty" id="photo-empty" style="display:none">' +
          '<div class="empty-icon">📷</div>' +
          '<div class="empty-title">No photos yet</div>' +
          '<div class="empty-sub">Upload an image, then open it in Photolab.</div>' +
        '</div>' +
        '<div class="more-phone-photo-actions">' +
          '<button type="button" class="btn-new" id="more-phone-open-photolab">Open Photolab</button>' +
        '</div>' +
      '</div>';
    main.appendChild(view);

    var uploadBtn = doc.getElementById('more-phone-photo-upload');
    if (uploadBtn) {
      uploadBtn.addEventListener('click', /** Handle click for uploadBtn; run doc.getElementById and input.click. */ function () {
        var input = doc.getElementById('library-upload-input');
        if (input) {
          input.onchange = /** Compute input.onchange. Performs a network request. */ function () {
            if (typeof global.libraryUpload === 'function') {
              /* libraryUpload wires its own onchange via click — fall through */
            }
            var f = input.files && input.files[0];
            if (!f) return;
            var token = '';
            try { token = global.localStorage.getItem('more_api_token') || ''; } catch (_) { /* ignore */ }
            var api = (typeof global.API === 'string' && global.API) || '';
            var fd = new FormData();
            fd.append('file', f);
            input.value = '';
            fetch(api + '/assets', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd })
              .then(/** Continue the ensure photo view workflow after completion. */ function (r) {
                if (!r.ok) throw new Error();
                renderPhotoGrid();
                if (typeof global.toast === 'function') global.toast('Uploaded');
              })
              .catch(/** Handle a rejected ensure photo view operation; run global.toast. */ function () {
                if (typeof global.toast === 'function') global.toast('Upload failed');
              });
          };
          input.click();
          return;
        }
        if (typeof global.libraryUpload === 'function') global.libraryUpload();
        else global.location.href = 'photolab.html';
      });
    }
    var openLab = doc.getElementById('more-phone-open-photolab');
    if (openLab) {
      openLab.addEventListener('click', /** Handle click for openLab; run doc.querySelector and global.switchTool. */ function () {
        if (typeof global.switchTool === 'function') {
          var tab = doc.querySelector('.tool-tab[data-phone-tool="photolab"]') ||
            doc.querySelector('.tool-tab[onclick*="photolab"]');
          global.switchTool('photolab', tab || openLab);
        } else global.location.hash = 'photolab';
      });
    }
  }

  /** Render photo grid. Performs a network request. */
  function renderPhotoGrid() {
    var grid = global.document.getElementById('photo-grid');
    var empty = global.document.getElementById('photo-empty');
    if (!grid) return;
    var assets = [];
    try {
      if (typeof global.libraryLoad === 'function') { /* may already have loaded */ }
    } catch (_) { /* ignore */ }
    // Pull from library-assets DOM if already rendered, else fetch
    var libAssets = global.document.getElementById('library-assets');
    if (libAssets && libAssets.children.length) {
      grid.innerHTML = libAssets.innerHTML;
      if (empty) empty.style.display = grid.children.length ? 'none' : 'block';
      return;
    }
    var token = '';
    try { token = global.localStorage.getItem('more_api_token') || ''; } catch (_) { /* ignore */ }
    var api = (typeof global.API === 'string' && global.API) || '';
    if (!api) {
      try {
        var h = global.location.hostname;
        api = (h === 'localhost' || h === '127.0.0.1') ? 'http://localhost:3001' : '';
        var m = global.document.querySelector('meta[name="more-api"]');
        if (m) api = m.content;
      } catch (_) { /* ignore */ }
    }
    if (!api || !token) {
      grid.innerHTML = '';
      if (empty) empty.style.display = 'block';
      return;
    }
    fetch(api + '/assets?type=image', { headers: { Authorization: 'Bearer ' + token } })
      .then(/** Decode the response JSON or build a result with. */ function (r) { return r.ok ? r.json() : {}; })
      .then(/** Continue the render photo grid workflow after completion. */ function (d) {
        assets = (d && (d.assets || d.items || d.files)) || [];
        if (!Array.isArray(assets)) assets = [];
        if (!assets.length) {
          grid.innerHTML = '';
          if (empty) empty.style.display = 'block';
          return;
        }
        if (empty) empty.style.display = 'none';
        grid.innerHTML = assets.map(/** Complete assets.map; run String. */ function (a) {
          var url = a.url || a.src || '';
          var name = a.name || 'Photo';
          var safeUrl = String(url).replace(/"/g, '&quot;');
          var safeName = String(name).replace(/</g, '&lt;');
          return '<button type="button" class="file-card more-phone-photo-card" data-src="' + safeUrl + '" data-name="' + safeName.replace(/"/g, '&quot;') + '">' +
            '<div class="file-thumb"><img src="' + safeUrl + '" alt="" loading="lazy"/></div>' +
            '<div class="file-info"><div class="file-name">' + safeName + '</div>' +
            '<div class="file-meta">Edit in Photolab</div></div></button>';
        }).join('');
        grid.querySelectorAll('.more-phone-photo-card').forEach(/** Apply card.addEventListener to this entry. */ function (card) {
          card.addEventListener('click', /** Handle click for card; run global.sessionStorage.setItem and card.getAttribute. Updates browser storage. */ function () {
            try {
              if (global.sessionStorage) {
                global.sessionStorage.setItem('more_photolab_open', JSON.stringify({
                  src: card.getAttribute('data-src'),
                  name: card.getAttribute('data-name') || 'Photo'
                }));
              }
            } catch (_) { /* ignore */ }
            if (typeof global.createToolFile === 'function') {
              global.createToolFile('photolab', card.getAttribute('data-name') || 'Untitled photo');
            } else {
              global.location.href = 'dashboard.html#photolab';
            }
          });
        });
      })
      .catch(/** Handle a rejected render photo grid operation. */ function () {
        grid.innerHTML = '';
        if (empty) empty.style.display = 'block';
      });
  }

  /** Compute patch switch tool. */
  function patchSwitchTool() {
    if (typeof global.switchTool !== 'function' || global.switchTool._morePhone) return;
    var orig = global.switchTool;
    global.switchTool = /** Compute global.switch tool. */ function (tool, el) {
      if (tool === 'library' || tool === 'design') {
        if (tool === 'design') {
          showHomeOnly();
          if (el && el.classList) {
            global.document.querySelectorAll('.tool-tab').forEach(/** Apply t.classList.remove to this entry. */ function (t) { t.classList.remove('active'); });
            el.classList.add('active');
          }
          updateDock('home');
          return;
        }
        tool = 'photo';
      }
      if (tool === 'photo') {
        showPhotoOnly(el);
        updateDock('photo');
        renderPhotoGrid();
        try { global.history.replaceState({}, '', '#photo'); } catch (_) { global.location.hash = 'photo'; }
        return;
      }
      orig.call(this, tool, el);
      updateDock(tool === 'codebridge' ? 'codebridge' : tool);
      // Keep design home card hidden when other tools show
      var home = global.document.querySelector('.more-phone-home');
      if (home) home.style.display = 'none';
    };
    global.switchTool._morePhone = true;

    // Hash routing for photo + home
    if (typeof global.applyHashTool === 'function' && !global.applyHashTool._morePhone) {
      var applyOrig = global.applyHashTool;
      global.applyHashTool = /** Compute global.apply hash tool. */ function () {
        var tool = (global.location.hash || '').replace('#', '');
        if (tool === 'photo') {
          var tab = global.document.querySelector('.tool-tab[data-phone-tool="photo"]');
          global.switchTool('photo', tab);
          return;
        }
        if (!tool || tool === 'home') {
          showHomeOnly();
          updateDock('home');
          return;
        }
        if (tool === 'design' || tool === 'library') {
          showHomeOnly();
          updateDock('home');
          try { global.history.replaceState({}, '', 'dashboard.html'); } catch (_) { /* ignore */ }
          return;
        }
        applyOrig();
        var home = global.document.querySelector('.more-phone-home');
        if (home && tool && tool !== 'design') home.style.display = 'none';
      };
      global.applyHashTool._morePhone = true;
    }
  }

  /** Show home only. */
  function showHomeOnly() {
    var ids = ['design', 'photolab', 'writer', 'codebridge', 'photo', 'studio', 'library'];
    ids.forEach(/** Update v.style.display, home.style.display from ids. */ function (id) {
      var v = global.document.getElementById('view-' + id);
      if (!v) return;
      if (id === 'design') {
        v.style.display = 'block';
        var home = v.querySelector('.more-phone-home');
        if (home) home.style.display = '';
      } else {
        v.style.display = 'none';
      }
    });
    var sidebar = global.document.getElementById('sidebar');
    if (sidebar) sidebar.style.display = 'none';
  }

  /** Show photo only. */
  function showPhotoOnly(el) {
    var ids = ['design', 'photolab', 'writer', 'codebridge', 'photo', 'studio', 'library'];
    ids.forEach(/** Update v.style.display from ids. */ function (id) {
      var v = global.document.getElementById('view-' + id);
      if (!v) return;
      v.style.display = id === 'photo' ? 'flex' : 'none';
    });
    global.document.querySelectorAll('.tool-tab').forEach(/** Apply t.classList.remove to this entry. */ function (t) { t.classList.remove('active'); });
    if (el && el.classList) el.classList.add('active');
    var sidebar = global.document.getElementById('sidebar');
    if (sidebar) sidebar.style.display = 'none';
  }

  /** Update dock. */
  function updateDock(id) {
    var dock = global.document.getElementById('more-phone-dock');
    if (!dock) return;
    dock.querySelectorAll('.more-phone-dock-item').forEach(/** Apply a.classList.toggle and a.getAttribute to this entry. */ function (a) {
      a.classList.toggle('is-on', a.getAttribute('data-nav') === id);
    });
  }

  /** Compute enhance editor. */
  function enhanceEditor(page) {
    stripCanvasLinks();
    injectDock();
    // Photolab: Photo nav item = stills; keep clean
    if (page === 'photolab.html') {
      var designLink = global.document.querySelector('.app-nav a[href="app.html"]');
      if (designLink) {
        designLink.setAttribute('hidden', '');
        designLink.classList.add('more-phone-hide');
      }
    }
    if (page === 'writer.html') {
      var designNav = global.document.querySelector('.wr-nav a[href="app.html"]');
      if (designNav) {
        designNav.setAttribute('hidden', '');
        designNav.classList.add('more-phone-hide');
      }
    }
  }

  /** Compute boot. Returns an object containing active, page. */
  function boot() {
    if (!isPhone()) return { active: false };
    markShell();
    var page = pageName();
    if (CANVAS_PAGES[page]) {
      gateCanvas();
      return { active: true, gated: true };
    }
    /** Compute run. */
    function run() {
      markShell();
      injectDock();
      if (page === 'dashboard.html') enhanceDashboard();
      else if (ALLOWED_EDITORS[page]) enhanceEditor(page);
      else stripCanvasLinks();
    }
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', run);
    } else {
      run();
    }
    // Re-run once after dashboard scripts define switchTool
    if (page === 'dashboard.html') {
      global.setTimeout(/** Complete global.setTimeout; run enhanceDashboard and replace. */ function () {
        enhanceDashboard();
        var hash = (global.location.hash || '').replace('#', '');
        if (!hash || hash === 'home' || hash === 'design') showHomeOnly();
        else if (typeof global.applyHashTool === 'function') global.applyHashTool();
        updateDock(activeNavId());
      }, 0);
      global.setTimeout(/** Complete global.setTimeout; run replace and renderPhotoGrid. */ function () {
        if ((global.location.hash || '').replace('#', '') === 'photo') renderPhotoGrid();
      }, 400);
    }
    return { active: true, page: page };
  }

  var api = {
    isPhone: isPhone,
    boot: boot,
    NAV: NAV,
    PHONE_MAX: PHONE_MAX
  };
  global.MoreMobileShell = api;

  // Auto-boot
  boot();
})(typeof window !== 'undefined' ? window : this);
