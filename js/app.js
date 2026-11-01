/**
 * app.js — more Design Tool
 * Entry point. Bootstraps all modules in dependency order.
 */

document.addEventListener('DOMContentLoaded', function () {

  // 1. UI utilities first — toast is needed by Canvas and Panel
  UI.init();
  Settings.init();
  if (typeof moreSpine !== 'undefined') moreSpine.init({ tool: 'design' });
  if (typeof BrandKitsUI !== 'undefined' && BrandKitsUI.applyWorkspaceDefaultIfNeeded) {
    BrandKitsUI.applyWorkspaceDefaultIfNeeded().catch(function () {});
  }
  if (typeof Topbar !== 'undefined') Topbar.init();
  if (typeof Plugins !== 'undefined') Plugins.init();
  if (typeof Comments !== 'undefined') Comments.init();
  if (typeof Deploy !== 'undefined') Deploy.init();

  // 2. Remove the hardcoded canvas element from HTML (belt-and-suspenders guard).
  const staleEl = document.getElementById('el-hero-card');
  if (staleEl) staleEl.remove();

  // 3. Wait until we know who is signed in, then restore THEIR autosave.
  // Restoring before auth used the anonymous key and a later cloud load
  // replaced the real canvas with an empty file.
  function waitForDesignUser() {
    return new Promise(function (resolve) {
      const start = Date.now();
      (function tick() {
        try {
          if (typeof ApiBridge !== 'undefined' && ApiBridge.user && ApiBridge.user.id) {
            resolve(ApiBridge.user.id);
            return;
          }
          if (!localStorage.getItem('more_api_token')) {
            resolve(null);
            return;
          }
        } catch (_) {
          resolve(null);
          return;
        }
        if (Date.now() - start > 4000) {
          try { resolve(localStorage.getItem('more_user_id') || null); }
          catch (_) { resolve(null); }
          return;
        }
        setTimeout(tick, 50);
      })();
    });
  }

  waitForDesignUser().then(function () {
    return UI.restoreAutosave();
  }).then(function (restored) {
    State.get('history').past.length = 0;

    // Paint chrome first; heavy canvas/panel work on the next frames.
    function afterPaint(fn) {
      requestAnimationFrame(function () { requestAnimationFrame(fn); });
    }

    // 4. Canvas
    Canvas.init();

    afterPaint(function () {
      if (globalThis.CanvasOverlay) CanvasOverlay.scheduleRender();
    });

    // 5. Panel
    Panel.init();

    if (typeof Components  !== 'undefined') Components.init();
    if (typeof AutoLayout  !== 'undefined') AutoLayout.init();

    // 6. Pages
    State.initPages();
    Pages.init();
    afterPaint(function () { Pages.render(); });

    // 7–9. Selection / zoom / layers — defer so restore doesn't lock input
    afterPaint(function () {
      const firstId = State.getLayerOrder()[0] || null;
      if (firstId) Canvas.selectElement(firstId);
      const _defaultZoom = (typeof Settings !== 'undefined' && Settings.get('defaultZoom')) || 100;
      Canvas.setZoom(_defaultZoom);
      if (window.Icons) {
        Icons.refresh();
        Panel.rebuildLayers();
      }
    });

    // 10. Sync
    setTimeout(function () {
      if (window.Sync) Sync.init();
      if (typeof CanvasFeatures !== 'undefined') CanvasFeatures.init();
    }, 0);

    // 11. Inspect mode
    if (window.Inspect) {
      const inspectBtn = document.getElementById('btn-inspect');
      if (inspectBtn) {
        inspectBtn.addEventListener('click', () => {
          const on = Inspect.toggle();
          inspectBtn.classList.toggle('active', on);
          if (typeof UI !== 'undefined') UI.showToast(on ? 'Inspect mode on' : 'Inspect mode off');
        });
      }
      document.addEventListener('keydown', e => {
        if ((e.ctrlKey||e.metaKey) && e.shiftKey && e.key === 'I') {
          e.preventDefault();
          const on = Inspect.toggle();
          const btn = document.getElementById('btn-inspect');
          if (btn) btn.classList.toggle('active', on);
          if (typeof UI !== 'undefined') UI.showToast(on ? 'Inspect mode on' : 'Inspect mode off');
        }
      });
    }

    // 12. Prototyping
    if (window.Proto) {
      Proto.init();
      document.addEventListener('keydown', e => {
        if (e.key === 'p' && !e.ctrlKey && !e.metaKey && !e.altKey) {
          const tag = document.activeElement?.tagName;
          if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
          const isProto = Proto.isProto();
          Panel.setViewMode(isProto ? 'design' : 'proto');
          document.querySelectorAll('[data-view]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.view === (isProto ? 'design' : 'proto'));
          });
        }
      });
    }

    const darkModeBtn = document.getElementById('btn-dark-mode');
    if (darkModeBtn) {
      darkModeBtn.addEventListener('click', () => {
        const isDark = document.documentElement.classList.toggle('dark');
        const icon = darkModeBtn.querySelector('i[data-lucide]');
        if (icon) { icon.setAttribute('data-lucide', isDark ? 'sun' : 'moon'); lucide.createIcons(); }
      });
    }

    if (typeof VariablesPanel !== 'undefined') {
      VariablesPanel.init();
    }

    TextStyles.init();

    if (typeof Announcements !== 'undefined') Announcements.init();
    if (typeof Assets !== 'undefined') Assets.init();

    console.log('[more] Ready. Restored:', restored);
  });

});
