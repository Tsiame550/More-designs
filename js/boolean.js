/**
 * boolean.js — Vector boolean operations UI + State integration
 *
 * Geometry lives in geometry.js (Martinez polygon clipping).
 */

const BooleanOps = (/** Initialize the boolean module in its private scope. */ function () {
  /** Compute state. Returns state from globalThis. */
  function _state()  { return globalThis.State; }
  /** Compute ui. Returns ui from globalThis. */
  function _ui()     { return globalThis.UI; }
  /** Compute canvas. Returns canvas from globalThis. */
  function _canvas() { return globalThis.Canvas; }

  /** Synchronize visibility. */
  function _syncVisibility() {
    const bar = document.getElementById('bool-ops-bar');
    if (!bar) return;
    const S = _state();
    const ids = S?.getSelectedIds?.() || [];
    const shapeCount = _selectionBooleanableCount();
    const visible = shapeCount >= 2;
    bar.classList.toggle('bool-bar-visible', visible);
    document.getElementById('topbar')?.classList.toggle('topbar-two-rows', visible);
  }

  /** Handle key down. */
  function _onKeyDown(e) {
    if (!(e.ctrlKey || e.metaKey) || !e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (document.activeElement?.isContentEditable) return;
    const key = e.key.toLowerCase();
    if (key === 'u') { e.preventDefault(); _applyOp('union'); }
    if (key === 's') { e.preventDefault(); _applyOp('subtract'); }
    if (key === 'i') { e.preventDefault(); _applyOp('intersect'); }
    if (key === 'x') { e.preventDefault(); _applyOp('exclude'); }
  }

  /** Initialize the supplied value. */
  function _init() {
    if (!globalThis.Geometry || !globalThis.MartinezClipping) {
      console.warn('[BooleanOps] geometry.js / martinez-bundle.js not loaded');
      setTimeout(_init, 100);
      return;
    }

    document.querySelectorAll('#bool-ops-bar [data-bool-op]').forEach(/** Apply btn.addEventListener to this entry. */ btn => {
      btn.addEventListener('click', /** Handle click for btn; run _applyOp. */ () => _applyOp(btn.dataset.boolOp));
    });

    const S = _state();
    if (!S) {
      setTimeout(_init, 0);
      return;
    }
    S.on('selectedElementId', _syncVisibility);
    S.on('elements', _syncVisibility);
    document.addEventListener('keydown', _onKeyDown);
    _syncVisibility();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _init);
  } else {
    _init();
  }

  /** Compute ordered elements. Returns the result of ids.map.filter.sort. */
  function _orderedElements(ids) {
    const S = _state();
    const order = S.getLayerOrder();
    const rank = new Map(order.map(/** Build a result tuple. */ (id, i) => [id, i]));
    return ids
      .map(/** Read element. */ id => S.getElement(id))
      .filter(/** Reuse el and check whether boolean. */ el => el && globalThis.Geometry?.canBoolean?.(el))
      .sort(/** Complete ids.map.filter.sort. */ (a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
  }

  /** Compute selection booleanable count. Returns length from filter. */
  function _selectionBooleanableCount() {
    const S = _state();
    return (S?.getSelectedIds?.() || []).filter(/** Reuse el and check whether boolean. */ id => {
      const el = S?.getElement?.(id);
      return el && globalThis.Geometry?.canBoolean?.(el);
    }).length;
  }

  /** Check whether unsupported boolean types. Returns whether the condition matches. */
  function _hasUnsupportedBooleanTypes(ids) {
    const S = _state();
    return ids.some(/** Reuse el and check el.type against line or check el.type against arrow. */ id => {
      const el = S?.getElement?.(id);
      return el && (el.type === 'line' || el.type === 'arrow');
    });
  }

  /** Apply op. */
  function _applyOp(operation) {
    const S = _state();
    const UI = _ui();
    const Canvas = _canvas();
    if (!S || !UI || !globalThis.Geometry) return;

    const selectedIds = S.getSelectedIds();
    const elements = _orderedElements(selectedIds);
    if (elements.length < 2) {
      if (_hasUnsupportedBooleanTypes(selectedIds) && elements.length >= 1) {
        UI.showToast('Lines and arrows cannot be used in boolean ops');
      } else {
        UI.showToast('Select 2+ shapes for Boolean operations');
      }
      return;
    }

    let result;
    try {
      result = Geometry.booleanElements(elements, operation);
    } catch (err) {
      console.error('[BooleanOps]', err);
      UI.showToast('Boolean operation failed');
      return;
    }

    if (!result || !result.length) {
      UI.showToast('Result is empty');
      return;
    }

    const bounds = Geometry.pathsBounds(result);
    if (!bounds) {
      UI.showToast('Result is empty');
      return;
    }

    const fillColor = Geometry.resolveFill(elements) || '#374151';
    const penOut = Geometry.multipolygonToPen(result, fillColor, bounds);

    elements.forEach(/** Apply S.deleteElement to this entry. */ el => S.deleteElement(el.id));

    const labels = { union: 'Union', subtract: 'Subtract', intersect: 'Intersect', exclude: 'Exclude' };
    let newEl;

    if (penOut) {
      newEl = S.addElement({
        type: 'pen',
        label: labels[operation],
        ...penOut,
      });
    } else {
      const svgOut = Geometry.multipolygonToSvg(result, fillColor, bounds);
      if (!svgOut) {
        UI.showToast('Could not build result path');
        return;
      }
      newEl = S.addElement({
        type: 'svg',
        label: labels[operation],
        x: svgOut.x,
        y: svgOut.y,
        width: svgOut.width,
        height: svgOut.height,
        fill: fillColor,
        fillType: 'solid',
        opacity: 100,
        svgContent: svgOut.svgContent,
      });
    }

    if (newEl) {
      Canvas?.renderAll?.();
      if (penOut && operation === 'union' && typeof Canvas?.enterPenEditMode === 'function') {
        Canvas.enterPenEditMode(newEl.id);
      } else {
        Canvas?.selectElement?.(newEl.id);
      }
      UI.showToast('✓ ' + operation + ' complete');
    }
  }

  return {
    union:     /** Compute union. Returns the result of _applyOp. */ () => _applyOp('union'),
    subtract:  /** Compute subtract. Returns the result of _applyOp. */ () => _applyOp('subtract'),
    intersect: /** Compute intersect. Returns the result of _applyOp. */ () => _applyOp('intersect'),
    exclude:   /** Compute exclude. Returns the result of _applyOp. */ () => _applyOp('exclude'),
  };
})();

globalThis.BooleanOps = BooleanOps;
