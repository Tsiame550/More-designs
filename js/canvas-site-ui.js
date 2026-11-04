/**
 * canvas-site-ui.js — Mode badge for live HTML vs freeform pages.
 * Live HTML is never replaced by layers on the same page (see SiteTruth).
 */
'use strict';

const CanvasModeBadge = (/** Initialize the canvas site ui module in its private scope. */ function () {
  let _wired = false;

  /** Check whether html mode. */
  function isHtmlMode() {
    if (typeof SiteTruth !== 'undefined' && SiteTruth.hasLiveHtml) {
      return SiteTruth.hasLiveHtml();
    }
    return typeof State !== 'undefined' && !!State.get('rawPageHtml');
  }

  /** Update the supplied value. */
  function update() {
    const badge = document.getElementById('canvas-mode-badge');
    if (badge) {
      if (isHtmlMode()) {
        badge.textContent = 'Canvas · HTML';
        badge.dataset.mode = 'html';
        badge.title = 'Live site HTML — same fidelity as Preview and Export';
      } else {
        badge.textContent = 'Canvas · freeform';
        badge.dataset.mode = 'freeform';
        badge.title = 'Freeform layers page (not a live HTML site page)';
      }
      badge.hidden = false;
    }

    const previewBadge = document.querySelector('.lcr-badge');
    if (previewBadge && !previewBadge.classList.contains('lcr-badge-flash')) {
      if (isHtmlMode()) {
        previewBadge.dataset.fidelity = 'html';
        previewBadge.title = 'Preview · live HTML (matches canvas)';
      } else {
        previewBadge.dataset.fidelity = 'freeform';
        previewBadge.title = 'Preview · freeform layers';
      }
    }

    hideFidelityBanner();
    if (typeof SiteTruth !== 'undefined' && SiteTruth.syncToolbar) {
      SiteTruth.syncToolbar();
    }
  }

  /** Show fidelity banner. */
  function showFidelityBanner() {
    // Legacy banner retired — dual-canvas lie removed.
    hideFidelityBanner();
  }

  /** Hide fidelity banner. */
  function hideFidelityBanner() {
    const banner = document.getElementById('canvas-fidelity-banner');
    if (!banner) return;
    banner.hidden = true;
    banner.setAttribute('aria-hidden', 'true');
  }

  /** Compute announce layers mode. */
  function announceLayersMode() {
    // No-op: we no longer switch a site page into layers.
    hideFidelityBanner();
    update();
  }

  /** Initialize the supplied value. */
  function init() {
    if (_wired) return;
    _wired = true;

    const dismiss = document.getElementById('canvas-fidelity-dismiss');
    if (dismiss) dismiss.addEventListener('click', hideFidelityBanner);
    const restore = document.getElementById('canvas-fidelity-restore');
    if (restore) {
      restore.addEventListener('click', /** Handle click for restore; run Canvas.restorePassthroughHtml. */ function () {
        if (typeof Canvas !== 'undefined' && Canvas.restorePassthroughHtml) {
          Canvas.restorePassthroughHtml();
        }
      });
    }

    if (typeof State !== 'undefined' && State.on) {
      State.on('rawPageHtml', update);
      State.on('rawPageHtmlDirty', update);
      State.on('activePageId', update);
    }

    if (typeof SiteTruth !== 'undefined' && SiteTruth.healDirtyFlags) {
      SiteTruth.healDirtyFlags();
    }
    update();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    setTimeout(init, 0);
  }

  return { update, showFidelityBanner, hideFidelityBanner, announceLayersMode, init, isHtmlMode };
})();

window.CanvasModeBadge = CanvasModeBadge;
