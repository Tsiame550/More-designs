/**
 * boolean.js — Vector boolean operations UI + State integration
 *
 * Geometry lives in geometry.js (Martinez polygon clipping).
 */

const BooleanOps = (function () {
  function _state()  { return globalThis.State; }
  function _ui()     { return globalThis.UI; }
  function _canvas() { return globalThis.Canvas; }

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

  function _init() {
    if (!globalThis.Geometry || !globalThis.MartinezClipping) {
      console.warn('[BooleanOps] geometry.js / martinez-bundle.js not loaded');
      setTimeout(_init, 100);
      return;
    }

    document.querySelectorAll('#bool-ops-bar [data-bool-op]').forEach(btn => {
      btn.addEventListener('click', () => _applyOp(btn.dataset.boolOp));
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

  function _orderedElements(ids) {
    const S = _state();
    const order = S.getLayerOrder();
    const rank = new Map(order.map((id, i) => [id, i]));
    return ids
      .map(id => S.getElement(id))
      .filter(el => el && globalThis.Geometry?.canBoolean?.(el))
      .sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
  }

  function _selectionBooleanableCount() {
    const S = _state();
    return (S?.getSelectedIds?.() || []).filter(id => {
      const el = S?.getElement?.(id);
      return el && globalThis.Geometry?.canBoolean?.(el);
    }).length;
  }

  function _hasUnsupportedBooleanTypes(ids) {
    const S = _state();
    return ids.some(id => {
      const el = S?.getElement?.(id);
      return el && (el.type === 'line' || el.type === 'arrow');
    });
  }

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

    elements.forEach(el => S.deleteElement(el.id));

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
    union:     () => _applyOp('union'),
    subtract:  () => _applyOp('subtract'),
    intersect: () => _applyOp('intersect'),
    exclude:   () => _applyOp('exclude'),
  };
})();

globalThis.BooleanOps = BooleanOps;
