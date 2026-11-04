/**
 * eyedropper.js — more Design Tool
 *
 * Color eyedropper (color picker from canvas).
 * Lets the user sample any pixel color from the canvas or screen.
 *
 * Strategy:
 *   1. Uses the native EyeDropper API (Chrome 95+ / Edge 95+) when available.
 *      This is the most accurate — works on anything on screen.
 *   2. Falls back to html2canvas rendering of the canvas surface,
 *      letting the user click on it to sample a color.
 *
 * Features:
 *   - Toolbar button (eyedropper icon) and keyboard shortcut I (eye)
 *   - On pick: copies hex to clipboard AND applies to selected element's fill
 *   - Toast confirmation with a color preview swatch
 *   - Updates the color input and swatch in the panel automatically
 *
 * Public API:
 *   Eyedropper.activate()  — start eyedropper session
 *   Eyedropper.init()      — set up toolbar button + keyboard shortcut
 *
 * Integration:
 *   1. Add this file to app.html before </body>
 *   2. The toolbar button is auto-injected by init() after the eye/image tool area.
 *   3. Keyboard shortcut: E (without Ctrl/Shift/Alt) when nothing is focused.
 */

const Eyedropper = (/** Initialize the eyedropper module in its private scope. */ () => {

  // ─────────────────────────────────────────────
  // State
  // ─────────────────────────────────────────────
  let _active   = false;
  let _overlay  = null;  // fallback canvas overlay
  let _cursor   = null;  // magnifier cursor element

  // ─────────────────────────────────────────────
  // Helpers
  // ─────────────────────────────────────────────

  /** Convert to hex. */
  function _toHex(r, g, b) {
    return '#' + [r, g, b].map(/** Compute pad start. */ v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  /** Compute contrast text. Returns the value selected by the condition. */
  function _contrastText(hex) {
    // Returns black or white depending on background luminance
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    // Relative luminance
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.5 ? '#000000' : '#FFFFFF';
  }

  // ─────────────────────────────────────────────
  // Apply sampled color
  // ─────────────────────────────────────────────

  /** Apply color. */
  function _applyColor(hex) {
    // 1. Apply to selected element's fill
    const selectedId = (typeof State !== 'undefined') && State.get('selectedElementId');
    if (selectedId && typeof State.updateElement === 'function') {
      State.updateElement(selectedId, { fill: hex, fillType: 'solid' });
    }
    if (typeof moreSpine !== 'undefined' && moreSpine.recordColor) {
      moreSpine.recordColor(hex);
    }

    // 2. Update panel color inputs if visible
    const colorHexInputs = document.querySelectorAll('#fill-color-hex, #fill-hex, [id*="fill-hex"], [id*="color-hex"]');
    colorHexInputs.forEach(/** Update inp.value from colorHexInputs. */ inp => {
      if (inp && !inp.closest('#fr-panel') && !inp.closest('#ks-modal')) {
        inp.value = hex;
      }
    });
    const colorSwatches = document.querySelectorAll('.fill-color-swatch, [id*="fill-swatch"], [id*="color-swatch"]');
    colorSwatches.forEach(/** Update sw.style.background from colorSwatches. */ sw => {
      if (sw) sw.style.background = hex;
    });

    // 3. Copy to clipboard
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(hex).catch(/** Ignore this rejected optional operation. */ () => {});
    } else {
      const tmp = document.createElement('input');
      tmp.value = hex;
      document.body.appendChild(tmp);
      tmp.select();
      document.execCommand('copy');
      tmp.remove();
    }

    // 4. Toast with color preview
    _showColorToast(hex);
  }

  /** Show color toast. */
  function _showColorToast(hex) {
    // Remove any existing eyedropper toast
    const existing = document.getElementById('eyedropper-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'eyedropper-toast';
    toast.style.cssText = `
      position:fixed;
      bottom:24px;left:50%;transform:translateX(-50%);
      z-index:99999;
      display:flex;align-items:center;gap:10px;
      padding:10px 16px;
      background:#1F2937;
      border-radius:10px;
      box-shadow:0 4px 20px rgba(0,0,0,0.3);
      font-family:var(--font-sans,system-ui,sans-serif);
      font-size:13px;font-weight:600;
      color:#F9FAFB;
      pointer-events:none;
      animation: eyedropper-in 200ms cubic-bezier(.22,1,.36,1) both;
    `;

    // Inject keyframe if not already present
    if (!document.getElementById('eyedropper-toast-styles')) {
      const style = document.createElement('style');
      style.id = 'eyedropper-toast-styles';
      style.textContent = `
        @keyframes eyedropper-in {
          from { opacity:0; transform:translateX(-50%) translateY(8px); }
          to   { opacity:1; transform:translateX(-50%) translateY(0); }
        }
      `;
      document.head.appendChild(style);
    }

    toast.innerHTML = `
      <div style="
        width:20px;height:20px;border-radius:4px;
        background:${hex};
        border:2px solid rgba(255,255,255,0.2);
        flex-shrink:0;
      "></div>
      <span style="font-family:monospace;">${hex}</span>
      <span style="font-size:11px;color:#9CA3AF;font-family:inherit;font-weight:400;">copied to clipboard</span>
    `;

    document.body.appendChild(toast);
    setTimeout(/** Defer show color toast work until this scheduled callback. */ () => { toast.style.opacity = '0'; toast.style.transition = 'opacity 300ms'; }, 2000);
    setTimeout(/** Defer toast.remove until this scheduled callback. */ () => toast.remove(), 2400);
  }

  // ─────────────────────────────────────────────
  // Native EyeDropper API (Chrome/Edge 95+)
  // ─────────────────────────────────────────────

  /** Compute native eyedropper. */
  async function _nativeEyedropper() {
    try {
      const dropper = new window.EyeDropper();
      const result = await dropper.open();
      if (result?.sRGBHex) {
        _applyColor(result.sRGBHex.toUpperCase());
      }
    } catch (e) {
      // User cancelled — that's fine
      if (e.name !== 'AbortError') {
        console.warn('[Eyedropper] Native EyeDropper failed:', e);
      }
    }
    _deactivate();
  }

  // ─────────────────────────────────────────────
  // Fallback: canvas-based sampler
  // ─────────────────────────────────────────────

  /** Compute canvas fallback. */
  function _canvasFallback() {
    // Build a magnifier overlay on the canvas surface
    const surface = document.getElementById('canvas-surface') ||
                    document.getElementById('canvas-viewport') ||
                    document.body;

    _overlay = document.createElement('div');
    _overlay.id = 'eyedropper-overlay';
    _overlay.style.cssText = `
      position:fixed;inset:0;z-index:9999;
      cursor:crosshair;
    `;

    // Magnifier ring
    _cursor = document.createElement('div');
    _cursor.id = 'eyedropper-cursor';
    _cursor.style.cssText = `
      position:fixed;
      width:48px;height:48px;
      border-radius:50%;
      border:3px solid #fff;
      box-shadow:0 0 0 2px #000, 0 4px 12px rgba(0,0,0,0.4);
      pointer-events:none;
      transform:translate(-50%,-50%);
      z-index:10000;
      overflow:hidden;
      display:none;
    `;
    // Crosshair inside
    _cursor.innerHTML = `
      <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;">
        <div style="width:1px;height:100%;background:rgba(0,0,0,0.5);position:absolute;left:50%;"></div>
        <div style="height:1px;width:100%;background:rgba(0,0,0,0.5);position:absolute;top:50%;"></div>
      </div>
    `;

    document.body.appendChild(_overlay);
    document.body.appendChild(_cursor);

    // Hint banner
    const hint = document.createElement('div');
    hint.style.cssText = `
      position:fixed;top:56px;left:50%;transform:translateX(-50%);
      z-index:10001;
      background:#1F2937;color:#F9FAFB;
      padding:8px 16px;border-radius:8px;
      font-family:var(--font-sans,system-ui);
      font-size:12px;font-weight:500;
      pointer-events:none;
      box-shadow:0 4px 12px rgba(0,0,0,0.3);
    `;
    hint.textContent = '🎨 Click to sample a color — Escape to cancel';
    document.body.appendChild(hint);
    _overlay._hint = hint;

    // Use html2canvas to rasterize canvas surface
    /** Start capture. */
    function startCapture() {
      const captureTarget = document.getElementById('canvas-surface') || document.body;
      window.html2canvas(captureTarget, {
        scale:      1,
        useCORS:    true,
        allowTaint: false,
        logging:    false,
      }).then(/** Continue the start capture workflow after completion. */ rasterCanvas => {
        const ctx = rasterCanvas.getContext('2d');

        // Track the captured surface position
        const rect = captureTarget.getBoundingClientRect();

        _overlay.addEventListener('mousemove', /** Handle mousemove for _overlay; run ctx.getImageData and _toHex. */ e => {
          _cursor.style.left = e.clientX + 'px';
          _cursor.style.top  = e.clientY + 'px';
          _cursor.style.display = 'block';

          // Sample pixel under cursor
          const sx = Math.round((e.clientX - rect.left));
          const sy = Math.round((e.clientY - rect.top));
          if (sx >= 0 && sy >= 0 && sx < rasterCanvas.width && sy < rasterCanvas.height) {
            const [r, g, b] = ctx.getImageData(sx, sy, 1, 1).data;
            const hex = _toHex(r, g, b);
            _cursor.style.background = hex;
            _cursor.style.color = _contrastText(hex);
          }
        });

        _overlay.addEventListener('click', /** Handle click for _overlay; run ctx.getImageData and _applyColor. */ e => {
          const sx = Math.round((e.clientX - rect.left));
          const sy = Math.round((e.clientY - rect.top));
          if (sx >= 0 && sy >= 0 && sx < rasterCanvas.width && sy < rasterCanvas.height) {
            const [r, g, b] = ctx.getImageData(sx, sy, 1, 1).data;
            _applyColor(_toHex(r, g, b));
          }
          _deactivate();
        });

        _overlay.addEventListener('mouseleave', /** Handle mouseleave for _overlay; update _cursor.style.display. */ () => {
          _cursor.style.display = 'none';
        });
      }).catch(/** Handle a rejected start capture operation; run _deactivate and UI.showToast. */ err => {
        console.warn('[Eyedropper] html2canvas failed, loading from CDN…', err);
        _deactivate();
        if (typeof UI !== 'undefined' && UI.showToast) {
          UI.showToast('Eyedropper unavailable in this browser');
        }
      });
    }

    // Load html2canvas if not already loaded
    if (window.html2canvas) {
      startCapture();
    } else {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
      s.onload = startCapture;
      s.onerror = /** Compute s.onerror. */ () => {
        _deactivate();
        if (typeof UI !== 'undefined' && UI.showToast) UI.showToast('Could not load eyedropper library');
      };
      document.head.appendChild(s);
    }

    // Escape cancels
    _overlay._escHandler = /** Compute overlay. esc handler. */ (e) => { if (e.key === 'Escape') _deactivate(); };
    document.addEventListener('keydown', _overlay._escHandler);
  }

  // ─────────────────────────────────────────────
  // Activate / deactivate
  // ─────────────────────────────────────────────

  /** Compute activate. */
  function activate() {
    if (_active) { _deactivate(); return; }
    _active = true;

    // Update toolbar button state
    const btn = document.getElementById('tool-eyedropper');
    if (btn) btn.setAttribute('aria-pressed', 'true');

    if (window.EyeDropper) {
      // Use native API — much better UX (works on full screen)
      _nativeEyedropper();
    } else {
      _canvasFallback();
    }
  }

  /** Compute deactivate. */
  function _deactivate() {
    _active = false;

    const btn = document.getElementById('tool-eyedropper');
    if (btn) btn.setAttribute('aria-pressed', 'false');

    if (_overlay) {
      if (_overlay._escHandler) document.removeEventListener('keydown', _overlay._escHandler);
      if (_overlay._hint) _overlay._hint.remove();
      _overlay.remove();
      _overlay = null;
    }
    if (_cursor) { _cursor.remove(); _cursor = null; }
  }

  // ─────────────────────────────────────────────
  // Toolbar injection + keyboard shortcut
  // ─────────────────────────────────────────────

  /** Initialize the supplied value. */
  function init() {
    // Inject toolbar button
    const tryInject = /** Compute try inject. */ () => {
      const center = document.getElementById('tb-center');
      const existing = document.getElementById('tool-eyedropper');
      if (existing) {
        if (center && existing.parentElement !== center) center.appendChild(existing);
        return;
      }

      // Find a good anchor in the toolbar — try after the image/inspect buttons
      const tb = document.getElementById('topbar');
      if (!tb) { setTimeout(tryInject, 300); return; }

      const btn = document.createElement('button');
      btn.id = 'tool-eyedropper';
      btn.className = 'tb-btn tb-icon-btn';
      btn.title = 'Eyedropper — sample color from canvas (E)';
      btn.setAttribute('aria-pressed', 'false');
      btn.dataset.tool = 'eyedropper';
      btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m2 22 1-1h3l9-9"/>
        <path d="M3 21v-3l9-9"/>
        <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8-1.6 1.6"/>
      </svg>`;

      btn.addEventListener('click', activate);

      // Insert into center quick-tools strip, else draw-tools group.
      if (center) {
        center.appendChild(btn);
      } else {
        const componentBtn = document.getElementById('tool-component');
        const drawGroup = componentBtn?.closest('.tb-group')
          || document.querySelector('#topbar .tb-group[aria-label="Draw tools"]');
        if (drawGroup) drawGroup.appendChild(btn);
        else if (componentBtn?.parentNode) componentBtn.parentNode.insertBefore(btn, componentBtn.nextSibling);
      }

      if (window.lucide) lucide.createIcons();
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', tryInject);
    } else {
      setTimeout(tryInject, 400); // After other toolbar injections
    }

    // Keyboard shortcut: E key
    document.addEventListener('keydown', /** Handle keydown for document; run e.preventDefault and activate. */ e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
      if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        activate();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { activate, init };

})();