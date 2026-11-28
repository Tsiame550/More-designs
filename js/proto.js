/**
 * Proto.js — Enhanced prototyping: overlays, keyboard triggers, after-delay,
 *             spring easing, swap-component, and cleaner UI.
 */
const Proto = (/** Initialize the proto module in its private scope. */ () => {

  let _mode       = 'design';
  let _dragging   = null;
  let _wire       = null;
  let _svg        = null;
  let _previewWin = null;
  let _keyListeners = [];   // [{key,modifiers,linkId}]

  // ─────────────────────────────────────────────
  // Trigger / Color registry (extended)
  // ─────────────────────────────────────────────
  const TRIGGER_COLORS = {
    click:       '#7c3aed',
    hover:       '#0ea5e9',
    mouseenter:  '#06b6d4',
    mouseleave:  '#64748b',
    dblclick:    '#ec4899',
    keypress:    '#f59e0b',
    after_delay: '#10b981',
    load:        '#3b82f6',
  };

  const TRIGGER_LABELS = {
    click:       'Click',
    hover:       'Hover',
    mouseenter:  'Enter',
    mouseleave:  'Leave',
    dblclick:    'Dbl',
    keypress:    'Key',
    after_delay: 'Delay',
    load:        'Load',
  };

  // ── Mode ───────────────────────────────────────────────────────────

  /** Read mode. Returns mode. */
  function getMode()  { return _mode; }
  /** Check whether proto. */
  function isProto()  { return _mode === 'proto'; }

  /** Set mode. */
  function setMode(m) {
    _mode = m;
    document.body.classList.toggle('proto-mode', m === 'proto');
    const btn = document.getElementById('btn-proto-mode');
    if (btn) btn.classList.toggle('active', m === 'proto');
    if (m === 'proto') {
      _buildWireOverlay();
      _renderAllWires();
    } else {
      _clearWireOverlay();
    }
  }

  /** Toggle the supplied value. */
  function toggle() { setMode(_mode === 'proto' ? 'design' : 'proto'); }

  // ── Wire overlay ───────────────────────────────────────────────────

  /** Build wire overlay. */
  function _buildWireOverlay() {
    const vp = document.getElementById('canvas-viewport');
    if (!vp || document.getElementById('proto-wire-svg')) return;
    _svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    _svg.id = 'proto-wire-svg';
    _svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:7000;overflow:visible;';
    vp.appendChild(_svg);
  }

  /** Clear wire overlay. */
  function _clearWireOverlay() {
    const el = document.getElementById('proto-wire-svg');
    if (el) el.remove();
    _svg = null;
  }

  /** Compute el rect. Returns an object containing x, y, cx, cy, r, b. */
  function _elRect(el, scale, srRect, vpEl) {
    const ox = srRect.left - vpEl.getBoundingClientRect().left + vpEl.scrollLeft;
    const oy = srRect.top  - vpEl.getBoundingClientRect().top  + vpEl.scrollTop;
    return {
      x:  ox + el.x * scale,
      y:  oy + el.y * scale,
      cx: ox + (el.x + el.width  / 2) * scale,
      cy: oy + (el.y + el.height / 2) * scale,
      r:  ox + (el.x + el.width) * scale,
      b:  oy + (el.y + el.height) * scale,
    };
  }

  /** Render all wires. */
  function _renderAllWires() {
    if (!_svg) return;
    _svg.innerHTML = '';

    const links = State.getProtoLinks();
    if (!links.length) return;

    const zoom    = (typeof Canvas !== 'undefined') ? Canvas.getZoom() : 100;
    const scale   = zoom / 100;
    const vp      = document.getElementById('canvas-viewport');
    const surface = document.getElementById('canvas-surface');
    if (!vp || !surface) return;
    const srRect  = surface.getBoundingClientRect();

    // Defs: arrowheads
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const usedColors = new Set(links.map(/** Select trigger colors or build the formatted text. */ l => TRIGGER_COLORS[l.trigger] || '#7c3aed'));
    usedColors.forEach(/** Update defs.innerHTML from usedColors. */ color => {
      const safeId = color.replace('#', 'c');
      defs.innerHTML += `<marker id="arr-${safeId}" markerWidth="9" markerHeight="9" refX="7" refY="3.5" orient="auto">
        <path d="M0,0 L0,7 L9,3.5 z" fill="${color}" opacity="0.9"/>
      </marker>`;
    });
    _svg.appendChild(defs);

    const bySource = {};
    links.forEach(/** Update bySource from links. */ link => {
      (bySource[link.sourceId] = bySource[link.sourceId] || []).push(link);
    });

    links.forEach(/** Update path.style.pointerEvents, path.style.cursor, badgeText from links. */ link => {
      const src = State.getElement(link.sourceId);
      if (!src) return;

      const color  = TRIGGER_COLORS[link.trigger] || '#7c3aed';
      const safeId = color.replace('#', 'c');
      const sRect  = _elRect(src, scale, srRect, vp);
      const siblings  = bySource[link.sourceId];
      const siblIdx   = siblings.indexOf(link);
      const fanOffset = (siblIdx - (siblings.length - 1) / 2) * 20;
      const sx = sRect.r;
      const sy = sRect.cy + fanOffset;

      // ── Overlay action: dashed diamond wire ──
      if (link.action === 'overlay' && link.targetFrameId) {
        const tgt = State.getElement(link.targetFrameId);
        if (!tgt) return;
        const tRect = _elRect(tgt, scale, srRect, vp);
        const tx = tRect.cx;
        const ty = tRect.cy;

        // Draw destination frame highlight
        const highlightRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        highlightRect.setAttribute('x', tRect.x - 3);
        highlightRect.setAttribute('y', tRect.y - 3);
        highlightRect.setAttribute('width', tgt.width * scale + 6);
        highlightRect.setAttribute('height', tgt.height * scale + 6);
        highlightRect.setAttribute('fill', 'none');
        highlightRect.setAttribute('stroke', color);
        highlightRect.setAttribute('stroke-width', '2');
        highlightRect.setAttribute('stroke-dasharray', '6 3');
        highlightRect.setAttribute('rx', '5');
        highlightRect.setAttribute('opacity', '0.6');
        _svg.appendChild(highlightRect);

        // Diamond badge at destination center
        const diamond = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        const ds = 7;
        diamond.setAttribute('points', `${tx},${ty - ds} ${tx + ds},${ty} ${tx},${ty + ds} ${tx - ds},${ty}`);
        diamond.setAttribute('fill', color);
        diamond.setAttribute('opacity', '0.9');
        _svg.appendChild(diamond);

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const cpx = (sx + tx) / 2;
        path.setAttribute('d', `M${sx},${sy} C${cpx},${sy} ${cpx},${ty} ${tx},${ty}`);
        path.setAttribute('stroke', color);
        path.setAttribute('stroke-width', '2');
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke-dasharray', '8 3');
        path.setAttribute('marker-end', `url(#arr-${safeId})`);
        path.setAttribute('opacity', '0.85');
        path.style.pointerEvents = 'stroke';
        path.style.cursor = 'pointer';
        path.addEventListener('click', /** Handle click for path; run State.removeProtoLinkById and _renderAllWires. */ () => {
          State.removeProtoLinkById(link.id);
          _renderAllWires();
          const selId = State.get('selectedElementId');
          if (selId) refreshPanel(selId);
        });
        _svg.appendChild(path);

        _drawTriggerPill(sx - 2, sy, link.trigger, color);
        _drawDot(sx, sy, 5, color, 1.0);

      } else if (link.action === 'navigate' && link.targetFrameId) {
        // ── Navigate: solid bezier ──
        const tgt = State.getElement(link.targetFrameId);
        if (!tgt) return;
        const tRect = _elRect(tgt, scale, srRect, vp);
        const tx = tRect.x;
        const ty = tRect.cy;
        const cpx = (sx + tx) / 2;

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', `M${sx},${sy} C${cpx},${sy} ${cpx},${ty} ${tx},${ty}`);
        path.setAttribute('stroke', color);
        path.setAttribute('stroke-width', '2');
        path.setAttribute('fill', 'none');
        path.setAttribute('marker-end', `url(#arr-${safeId})`);
        path.setAttribute('opacity', '0.85');
        path.style.pointerEvents = 'stroke';
        path.style.cursor = 'pointer';
        path.addEventListener('click', /** Handle click for path; run State.removeProtoLinkById and _renderAllWires. */ () => {
          State.removeProtoLinkById(link.id);
          _renderAllWires();
          const selId = State.get('selectedElementId');
          if (selId) refreshPanel(selId);
        });
        _svg.appendChild(path);

        _drawTriggerPill(sx - 2, sy, link.trigger, color);
        _drawDot(tx, ty, 5, color, 0.45);

      } else {
        // ── Other actions: dashed arc + badge ──
        const endX = sx + 55;
        const endY = sy - 28;
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', `M${sx},${sy} Q${sx + 28},${sy - 8} ${endX},${endY}`);
        path.setAttribute('stroke', color);
        path.setAttribute('stroke-width', '2');
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke-dasharray', '5 3');
        path.setAttribute('marker-end', `url(#arr-${safeId})`);
        path.setAttribute('opacity', '0.8');
        path.style.cursor = 'pointer';
        path.addEventListener('click', /** Handle click for path; run State.removeProtoLinkById and _renderAllWires. */ () => {
          State.removeProtoLinkById(link.id);
          _renderAllWires();
          const selId = State.get('selectedElementId');
          if (selId) refreshPanel(selId);
        });
        _svg.appendChild(path);

        _drawTriggerPill(sx - 2, sy, link.trigger, color);

        const actionIcons = { navigate_page: '⇒', url: '↗', scroll: '↓', back: '←', swap_component: '⇄', after_delay: '⏱', keypress: '⌨' };
        const icon = actionIcons[link.action] || '⚡';
        let badgeText = link.action;
        if (link.action === 'url' && link.url) {
          try { badgeText = new URL(link.url).hostname; } catch(_) { badgeText = 'URL'; }
        }
        if (link.action === 'after_delay' && link.delay) badgeText = `${link.delay}ms`;

        const badge = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        badge.setAttribute('x', endX + 8);
        badge.setAttribute('y', endY + 4);
        badge.setAttribute('font-size', '10');
        badge.setAttribute('fill', color);
        badge.setAttribute('font-family', 'system-ui, sans-serif');
        badge.setAttribute('font-weight', '700');
        badge.setAttribute('opacity', '0.9');
        badge.textContent = `${icon} ${badgeText}`;
        _svg.appendChild(badge);
      }

      _drawDot(sx, sy, 5, color, 1.0);
    });
  }

  /** Draw dot. */
  function _drawDot(cx, cy, r, color, opacity) {
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('cx', cx); dot.setAttribute('cy', cy);
    dot.setAttribute('r', r); dot.setAttribute('fill', color);
    dot.setAttribute('opacity', opacity);
    _svg.appendChild(dot);
  }

  /** Draw trigger pill. */
  function _drawTriggerPill(x, y, trigger, color) {
    const label  = TRIGGER_LABELS[trigger] || trigger;
    const PILL_W = label.length * 5.5 + 10;
    const PILL_H = 14;
    const px = x - PILL_W - 4;
    const py = y - PILL_H / 2;

    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', px); rect.setAttribute('y', py);
    rect.setAttribute('width', PILL_W); rect.setAttribute('height', PILL_H);
    rect.setAttribute('rx', 7); rect.setAttribute('fill', color);
    rect.setAttribute('opacity', '0.92');
    _svg.appendChild(rect);

    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', px + PILL_W / 2);
    text.setAttribute('y', py + 9.5);
    text.setAttribute('font-size', '8.5');
    text.setAttribute('fill', '#fff');
    text.setAttribute('font-family', 'system-ui, sans-serif');
    text.setAttribute('font-weight', '700');
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('letter-spacing', '0.3');
    text.textContent = label.toUpperCase();
    _svg.appendChild(text);
  }

  // ── Link hotspot on element hover ──────────────────────────────────

  /** Bind surface events. */
  function _bindSurfaceEvents() {
    const vp = document.getElementById('canvas-viewport');
    if (!vp) return;
    vp.addEventListener('mouseover', /** Handle mouseover for vp; run isProto and e.target.closest. */ e => {
      if (!isProto()) return;
      const domEl = e.target.closest('.canvas-element');
      if (!domEl) return;
      _showLinkHandle(domEl);
    });
    vp.addEventListener('mouseout', /** Handle mouseout for vp; run isProto and e.target.closest. */ e => {
      if (!isProto()) return;
      const domEl = e.target.closest('.canvas-element');
      if (!domEl) return;
      if (!_dragging) _hideLinkHandle(domEl);
    });
  }

  /** Read dom element id. */
  function _getDOMElementId(domEl) {
    if (!domEl) return null;
    return domEl.dataset.elementId || domEl.dataset.id || domEl.id?.replace(/^el-/, '') || null;
  }

  /** Show link handle. */
  function _showLinkHandle(domEl) {
    if (domEl.querySelector('.proto-link-handle')) return;
    const handle = document.createElement('div');
    handle.className = 'proto-link-handle';
    handle.title = 'Drag to connect to a frame';
    handle.style.cssText = [
      'position:absolute', 'right:-11px', 'top:50%', 'transform:translateY(-50%)',
      'width:22px', 'height:22px', 'border-radius:50%',
      'background:#7c3aed', 'border:2.5px solid #fff',
      'cursor:crosshair', 'z-index:8500',
      'display:flex', 'align-items:center', 'justify-content:center',
      'box-shadow:0 2px 8px rgba(124,58,237,0.5)',
      'transition:transform 0.12s, box-shadow 0.12s',
    ].join(';');
    handle.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
    handle.addEventListener('mouseenter', /** Handle mouseenter for handle; update handle.style.transform and handle.style.boxShadow. */ () => {
      handle.style.transform = 'translateY(-50%) scale(1.2)';
      handle.style.boxShadow = '0 3px 14px rgba(124,58,237,0.7)';
    });
    handle.addEventListener('mouseleave', /** Handle mouseleave for handle; update handle.style.transform and handle.style.boxShadow. */ () => {
      handle.style.transform = 'translateY(-50%) scale(1)';
      handle.style.boxShadow = '0 2px 8px rgba(124,58,237,0.5)';
    });
    handle.addEventListener('mousedown', /** Handle mousedown for handle; run e.stopPropagation and e.preventDefault. */ e => {
      e.stopPropagation();
      e.preventDefault();
      const id = _getDOMElementId(domEl);
      if (id) _startWireDrag(id, e);
    });
    domEl.style.position = 'relative';
    domEl.appendChild(handle);
  }

  /** Hide link handle. */
  function _hideLinkHandle(domEl) {
    domEl.querySelector('.proto-link-handle')?.remove();
  }

  // ── Wire dragging ──────────────────────────────────────────────────

  /** Start wire drag. */
  function _startWireDrag(sourceId, e) {
    _dragging = { sourceId };
    if (!_svg) _buildWireOverlay();

    const vp      = document.getElementById('canvas-viewport');
    const vpR     = vp.getBoundingClientRect();
    const surface = document.getElementById('canvas-surface');
    const srRect  = surface.getBoundingClientRect();
    const scale   = Canvas.getZoom() / 100;
    const src     = State.getElement(sourceId);
    if (!src) return;

    const ox = srRect.left - vpR.left + vp.scrollLeft;
    const oy = srRect.top  - vpR.top  + vp.scrollTop;
    const sx = ox + (src.x + src.width) * scale;
    const sy = oy + (src.y + src.height / 2) * scale;

    _wire = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    _wire.setAttribute('stroke', '#7c3aed');
    _wire.setAttribute('stroke-width', '2.5');
    _wire.setAttribute('fill', 'none');
    _wire.setAttribute('stroke-dasharray', '7 4');
    _wire.setAttribute('opacity', '0.9');
    _svg.appendChild(_wire);

    const cursorDot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    cursorDot.setAttribute('r', '6');
    cursorDot.setAttribute('fill', '#7c3aed');
    cursorDot.setAttribute('opacity', '0.8');
    _svg.appendChild(cursorDot);

    /** Handle move. */
    function onMove(ev) {
      const mx  = ev.clientX - vpR.left + vp.scrollLeft;
      const my  = ev.clientY - vpR.top  + vp.scrollTop;
      const cpx = (sx + mx) / 2;
      _wire.setAttribute('d', `M${sx},${sy} C${cpx},${sy} ${cpx},${my} ${mx},${my}`);
      cursorDot.setAttribute('cx', mx);
      cursorDot.setAttribute('cy', my);

      document.querySelectorAll('.canvas-element.proto-drop-target').forEach(/** Apply el.classList.remove to this entry. */ el => el.classList.remove('proto-drop-target'));
      const hit = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.canvas-element');
      if (hit && _getDOMElementId(hit) !== sourceId) hit.classList.add('proto-drop-target');
    }

    /** Handle up. */
    function onUp(ev) {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.querySelectorAll('.canvas-element.proto-drop-target').forEach(/** Apply el.classList.remove to this entry. */ el => el.classList.remove('proto-drop-target'));
      _wire?.remove(); _wire = null;
      cursorDot.remove();

      const hit = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.canvas-element');
      if (hit) {
        const targetId = _getDOMElementId(hit);
        const targetEl = State.getElement(targetId);
        if (targetEl && targetId !== sourceId) {
          const used = new Set(State.getProtoLinksFrom(sourceId).map(/** Select l.trigger. */ l => l.trigger));
          const trigger = ['click','hover','mouseenter','mouseleave','dblclick'].find(/** Exclude used.has. */ t => !used.has(t)) || 'click';
          State.addProtoLink({ sourceId, targetFrameId: targetId, trigger, action: 'navigate' });
          _renderAllWires();
          if (typeof UI !== 'undefined') UI.showToast(`Linked → ${targetEl.label || targetEl.type}`);
          const selId = State.get('selectedElementId');
          if (selId) refreshPanel(selId);
        }
      }
      _dragging = null;
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  // ── Proto panel ────────────────────────────────────────────────────

  /** Update proto panel. */
  function _updateProtoPanel(id) {
    const panel = document.getElementById('proto-links-panel');
    if (!panel) return;
    const links = State.getProtoLinksFrom(id);

    if (!links.length) {
      panel.innerHTML = `<div style="color:var(--color-text-secondary);font-size:12px;padding:8px 0;line-height:1.65;">
        No interactions yet.<br>
        Go to the <strong>Design</strong> tab → <strong>Interactions</strong>, or drag the
        <span style="display:inline-flex;align-items:center;gap:2px;background:#7c3aed22;color:#7c3aed;border-radius:4px;padding:1px 6px;font-size:10px;font-weight:700;">→ handle</span>
        in Prototype mode.
      </div>`;
      return;
    }

    const triggerLabels = {
      click:'Click', hover:'Hover', mouseenter:'Enter', mouseleave:'Leave',
      dblclick:'Dbl-click', keypress:'Key Press', after_delay:'After Delay', load:'On Load',
    };
    const animLabels = {
      none:'—', fade:'Dissolve', 'slide-left':'← Slide', 'slide-right':'→ Slide',
      'slide-up':'↑ Slide', 'slide-down':'↓ Slide',
      spring:'Spring', 'spring-gentle':'Spring (Gentle)', 'spring-bouncy':'Spring (Bouncy)',
      'ease-in':'Ease In', 'ease-out':'Ease Out', 'ease-in-out':'Ease In-Out',
    };

    /** Compute action label. Returns action from l. */
    function _actionLabel(l) {
      switch (l.action) {
        case 'navigate': {
          const tgt = l.targetFrameId ? State.getElement(l.targetFrameId) : null;
          return tgt ? `→ ${tgt.label || tgt.type}` : '→ (choose frame)';
        }
        case 'overlay': {
          const tgt = l.targetFrameId ? State.getElement(l.targetFrameId) : null;
          return tgt ? `◱ Overlay ${tgt.label || tgt.type}` : '◱ (choose overlay)';
        }
        case 'close_overlay': return '✕ Close overlay';
        case 'navigate_page': {
          const pg = (State.getPages?.() || []).find(/** Match p.id to l.target page id. */ p => p.id === l.targetPageId);
          return pg ? `⇒ ${pg.name}` : '⇒ (choose page)';
        }
        case 'url':          return `↗ ${l.url || 'URL not set'}`;
        case 'scroll':       return `↓ Scroll to element`;
        case 'back':         return `← Go Back`;
        case 'swap_component': return `⇄ Swap variant`;
        case 'after_delay':  return `⏱ After ${l.delay || 0}ms`;
        default:             return l.action;
      }
    }

    panel.innerHTML = links.map(/** Build the formatted text. */ l => {
      const color   = TRIGGER_COLORS[l.trigger] || '#7c3aed';
      const trigLbl = triggerLabels[l.trigger] || l.trigger;
      const actLbl  = _actionLabel(l);
      const animLbl = animLabels[l.animation] || '';
      return `<div style="display:flex;align-items:flex-start;justify-content:space-between;padding:8px 10px;background:var(--color-surface-secondary,#f9fafb);border:1px solid var(--color-border);border-left:3px solid ${color};border-radius:7px;margin-bottom:5px;font-size:11.5px;">
        <div style="display:flex;flex-direction:column;gap:3px;min-width:0;">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
            <span style="background:${color}22;color:${color};border-radius:4px;padding:1px 6px;font-weight:700;font-size:10px;letter-spacing:0.3px;">${trigLbl.toUpperCase()}</span>
            <span style="color:var(--color-text-secondary);font-size:10px;">→</span>
            <span style="font-weight:500;font-size:11px;">${actLbl}</span>
          </div>
          ${animLbl && animLbl !== '—' ? `<div style="color:var(--color-text-secondary);font-size:10px;padding-left:2px;">${animLbl}</div>` : ''}
        </div>
        <button onclick="State.removeProtoLinkById('${l.id}');Proto.refreshPanel('${id}');"
          style="background:none;border:none;cursor:pointer;color:var(--color-text-secondary);font-size:16px;line-height:1;padding:0 0 0 8px;flex-shrink:0;"
          onmouseenter="this.style.color='#ef4444'" onmouseleave="this.style.color=''"
          title="Remove">×</button>
      </div>`;
    }).join('');
  }

  /** Refresh panel. */
  function refreshPanel(id) {
    _updateProtoPanel(id);
    _renderAllWires();
    if (typeof Panel !== 'undefined' && Panel.renderInteractions) {
      Panel.renderInteractions(id);
    }
  }

  // ── Preview (full, with overlay + spring + swap + delay + key) ─────

  /** Open preview. */
  function openPreview() {
    if (typeof State._flushActivePage === 'function') State._flushActivePage();

    const allPages     = State.getPages();
    const activePageId = State.getActivePageId();
    const links        = State.getProtoLinks();

    const pageSnapshots = {};

    pageSnapshots[activePageId] = {
      elements:   State.getAllElements(),
      layerOrder: State.getLayerOrder(),
      name:       allPages.find(/** Match p.id to active page id. */ p => p.id === activePageId)?.name || 'Page',
    };

    const otherPages = allPages.filter(/** Exclude matching p.id and active page id. */ p => p.id !== activePageId);
    otherPages.forEach(/** Update pageSnapshots from otherPages. */ pg => {
      State.switchPage(pg.id);
      pageSnapshots[pg.id] = {
        elements:   State.getAllElements(),
        layerOrder: State.getLayerOrder(),
        name:       pg.name,
      };
    });

    if (otherPages.length > 0) {
      State.switchPage(activePageId);
      if (window.Canvas) { Canvas.renderAll(); Canvas.selectElement(null); }
      if (window.Pages)  Pages.render();
    }

    const allScreens = [];

    allPages.forEach(/** Visit each entry while preparing open preview. */ pg => {
      const snap = pageSnapshots[pg.id];
      if (!snap) return;
      const { elements, layerOrder } = snap;

      const frames = layerOrder
        .map(/** Select elements.id. */ id => elements[id])
        .filter(/** Reuse el and exclude el.visible against false and check el.type against frame or check el.type against rect or check el.type against group. */ el => el && el.visible !== false && (el.type === 'frame' || el.type === 'rect' || el.type === 'group'));

      const screens = frames.length
        ? frames
        : layerOrder.map(/** Select elements.id. */ id => elements[id]).filter(Boolean);

      screens.forEach(/** Collect this entry in allScreens. */ el => {
        allScreens.push({ id: el.id, pageId: pg.id, pageName: pg.name, el, elements, layerOrder });
      });
    });

    const allLinks = links;

    if (!allScreens.length) {
      if (typeof UI !== 'undefined') UI.showToast('Add frames to preview');
      return;
    }

    const firstId = allScreens[0].id;

    /** Escape text before inserting it into generated markup. Returns the transformed text. */
    function _esc(s) {
      return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;');
    }

    /** Compute el css. */
    function elCSS(el, ox, oy) {
      let fill = 'transparent';
      if (el.type !== 'text') {
        if (el.fillType === 'linear' && el.gradient) {
          fill = `linear-gradient(${el.gradient.angle||90}deg,${(el.gradient.stops||[]).map(/** Build the formatted text. */ s=>`${s.color} ${s.position}%`).join(',')})`;
        } else if (el.fillType === 'radial' && el.gradient) {
          fill = `radial-gradient(circle,${(el.gradient.stops||[]).map(/** Build the formatted text. */ s=>`${s.color} ${s.position}%`).join(',')})`;
        } else {
          fill = el.fill || 'transparent';
        }
      }
      const sh = el.shadow?.blur
        ? `${el.shadow.x}px ${el.shadow.y}px ${el.shadow.blur}px ${el.shadow.spread||0}px ${el.shadow.color}`
        : 'none';
      const textCss = el.type === 'text'
        ? `font-family:${_esc(el.fontFamily)};font-size:${el.fontSize}px;font-weight:${el.fontWeight};line-height:${el.lineHeight};letter-spacing:${el.letterSpacing||0}px;color:${_esc(el.textColor||'#111827')};word-break:break-word;white-space:pre-wrap;text-align:${el.textAlign||'left'};`
        : '';
      const overflow = (el.type === 'frame' || el.type === 'rect' || el.type === 'group' || el.clipContent) ? 'hidden' : 'visible';
      return `position:absolute;left:${el.x-ox}px;top:${el.y-oy}px;width:${el.width}px;height:${el.height==='auto'?'auto':el.height+'px'};background:${fill};border-radius:${el.type==='ellipse'?'50%':(el.borderRadius||0)+'px'};border:${el.borderWidth?`${el.borderWidth}px solid ${el.borderColor}`:'none'};box-shadow:${sh};opacity:${(el.opacity??100)/100};transform:${el.rotation?`rotate(${el.rotation}deg)`:'none'};box-sizing:border-box;overflow:${overflow};${textCss}`;
    }

    const linksByEl = {};
    allLinks.forEach(/** Update linksByEl from allLinks. */ link => {
      (linksByEl[link.sourceId] = linksByEl[link.sourceId] || []).push(link);
    });

    /** Render el. */
    function renderEl(el, ox, oy, elements) {
      const style = elCSS(el, ox, oy);
      let inner = '';
      if (el.type === 'text') inner = `<span>${_esc(el.text || 'Text')}</span>`;
      else if (el.type === 'image' && el.src) inner = `<img src="${_esc(el.src)}" style="width:100%;height:100%;object-fit:${el.imageFit||'cover'};" />`;
      else if (el.text) inner = `<span style="padding:${el.padding||0}px;">${_esc(el.text)}</span>`;
      if (el.children?.length) inner = el.children.map(/** Render el. */ c => renderEl(c, el.x, el.y, elements)).join('');

      const elLinks = linksByEl[el.id] || [];
      if (elLinks.length) {
        const linksData = _esc(JSON.stringify(elLinks.map(/** Build a result with trigger, action, target, url, ext, anchor. */ l => ({
          trigger: l.trigger,
          action:  l.action,
          target:  l.targetFrameId || l.targetPageId || '',
          url:     typeof CodeGen!=='undefined'&&CodeGen.safeLinkHref?(CodeGen.safeLinkHref(l.url)||''):(l.url||''),
          ext:     l.externalTarget || '_blank',
          anchor:  l.anchor || '',
          scroll:  l.scrollBehavior || 'smooth',
          scrollTargetId: l.scrollTargetId || '',
          anim:    l.animation || 'none',
          isPage:  l.action === 'navigate_page',
          overlayPos: l.overlayPosition || 'center',
          overlayBg:  l.overlayBackground || 'rgba(0,0,0,0.4)',
          delay:      l.delay || 0,
          key:        l.key || '',
          variantProp: l.variantProp || '',
          variantVal:  l.variantVal || '',
          duration:   l.duration || 300,
          easing:     l.easing || 'ease',
        }))));
        return `<div style="${style}cursor:pointer;pointer-events:auto;" data-el-id="${el.id}" data-proto-links="${linksData}">${inner}</div>`;
      }
      return `<div style="${style}pointer-events:auto;" data-el-id="${el.id}">${inner}</div>`;
    }

    const screensHTML = allScreens.map(/** Build the formatted text. */ ({ id, pageId, pageName, el, elements, layerOrder }) => {
      const ox = el.x, oy = el.y;
      const frameEls = layerOrder.map(/** Select elements.eid. */ eid => elements[eid]).filter(/** Complete layerOrder.map.filter. */ e =>
        e && !e._groupChild && e.id !== el.id
        && (e.x + e.width/2)  >= el.x && (e.y + e.height/2) >= el.y
        && (e.x + e.width/2)  <= el.x + el.width
        && (e.y + e.height/2) <= el.y + el.height
      );
      const content = [el, ...frameEls].map(/** Render el. */ e => renderEl(e, ox, oy, elements)).join('');
      return `<div class="proto-screen" id="screen-${el.id}" data-page-id="${_esc(pageId)}" style="position:relative;display:none;width:${el.width}px;min-height:${el.height}px;background:${el.fill||'#fff'};border-radius:${el.borderRadius||0}px;overflow:visible;">${content}</div>`;
    }).join('');

    const pageGroupsHTML = allPages.map(/** Build the formatted text. */ pg => {
      const pgScreens = allScreens.filter(/** Match s.page id to pg.id. */ s => s.pageId === pg.id);
      if (!pgScreens.length) return '';
      const thumbItems = pgScreens.map(/** Build the formatted text. */ s =>
        `<div class="pg-thumb" data-target="${_esc(s.id)}" onclick="navToScreen('${_esc(s.id)}','none')" title="${_esc(s.el.label || s.el.type || 'Frame')}">
          <div class="pg-thumb-frame" style="aspect-ratio:${s.el.width}/${s.el.height};background:${s.el.fill||'#fff'};border-radius:${Math.min(3,(s.el.borderRadius||0))}px;"></div>
          <span class="pg-thumb-name">${_esc(s.el.label || s.el.type || 'Frame')}</span>
        </div>`
      ).join('');
      return `<div class="pg-group">
        <div class="pg-group-label">${_esc(pg.name)}</div>
        <div class="pg-thumbs">${thumbItems}</div>
      </div>`;
    }).join('');

    const showSidebar = allPages.length > 1 || allScreens.length > 1;

    // Spring easing utility (CSS custom bezier approximations)
    const springEasings = {
      'spring':         'cubic-bezier(0.34, 1.56, 0.64, 1)',
      'spring-gentle':  'cubic-bezier(0.25, 1.25, 0.5, 1)',
      'spring-bouncy':  'cubic-bezier(0.34, 1.85, 0.64, 1)',
      'ease-in':        'ease-in',
      'ease-out':       'ease-out',
      'ease-in-out':    'ease-in-out',
      'fade':           'ease',
      'slide-left':     'cubic-bezier(0.4, 0, 0.2, 1)',
      'slide-right':    'cubic-bezier(0.4, 0, 0.2, 1)',
      'slide-up':       'cubic-bezier(0.4, 0, 0.2, 1)',
      'slide-down':     'cubic-bezier(0.4, 0, 0.2, 1)',
    };

    const doc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>More Preview ${_esc(State.get('fileName') || 'Prototype')}</title>
<link rel="icon" type="image/svg+xml" href="${_esc(location.origin)}/img/more-favicon.svg?v=cube-2">
<style>
*{box-sizing:border-box;margin:0;padding:0;}
body{background:#0a0a12;font-family:-apple-system,BlinkMacSystemFont,'Inter',system-ui,sans-serif;height:100vh;display:flex;flex-direction:column;overflow:hidden;}
#proto-bar{height:48px;background:rgba(15,15,25,0.97);border-bottom:1px solid rgba(255,255,255,0.06);display:flex;align-items:center;padding:0 16px;gap:8px;flex-shrink:0;backdrop-filter:blur(12px);}
.dot{width:9px;height:9px;border-radius:50%;flex-shrink:0;cursor:pointer;transition:opacity 0.15s;}.dot:hover{opacity:0.7;}
.bar-sep{width:1px;height:20px;background:rgba(255,255,255,0.08);margin:0 4px;flex-shrink:0;}
.bar-btn{background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.09);color:#94a3b8;padding:5px 11px;border-radius:6px;cursor:pointer;font-size:11.5px;font-weight:500;transition:all 0.15s;letter-spacing:0.01em;}
.bar-btn:hover{background:rgba(255,255,255,0.11);color:#cbd5e1;border-color:rgba(255,255,255,0.14);}
.bar-btn.on{background:rgba(124,58,237,0.2);color:#c4b5fd;border-color:rgba(124,58,237,0.35);}
#back-btn{display:none;}
#screen-label{color:#475569;font-size:11.5px;font-weight:500;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
#page-label{color:#334155;font-size:11px;padding:2px 8px;background:rgba(255,255,255,0.04);border-radius:4px;border:1px solid rgba(255,255,255,0.06);}
#screen-counter{color:#334155;font-size:11px;margin-left:auto;font-variant-numeric:tabular-nums;}
#proto-body{flex:1;display:flex;overflow:hidden;}
#proto-sidebar{width:176px;min-width:176px;background:rgba(10,10,18,0.98);border-right:1px solid rgba(255,255,255,0.05);overflow-y:auto;transition:width 0.2s,min-width 0.2s;scrollbar-width:thin;scrollbar-color:#1e2035 transparent;padding:8px 0;}
#proto-sidebar.hidden{width:0;min-width:0;overflow:hidden;}
#proto-sidebar::-webkit-scrollbar{width:3px;}
#proto-sidebar::-webkit-scrollbar-thumb{background:#1e2035;border-radius:2px;}
.pg-group{padding:6px 0 2px;}
.pg-group-label{font-size:9px;font-weight:600;color:#334155;text-transform:uppercase;letter-spacing:0.1em;padding:0 10px 5px;}
.pg-thumbs{display:flex;flex-direction:column;gap:1px;padding:0 6px;}
.pg-thumb{padding:5px 6px;border-radius:5px;cursor:pointer;transition:background 0.1s;border:1px solid transparent;}
.pg-thumb:hover{background:rgba(255,255,255,0.05);}
.pg-thumb.active{background:rgba(124,58,237,0.15);border-color:rgba(124,58,237,0.3);}
.pg-thumb-frame{width:100%;max-height:44px;background:#fff;border:1px solid rgba(255,255,255,0.07);border-radius:3px;margin-bottom:4px;}
.pg-thumb-name{font-size:10px;color:#64748b;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.pg-thumb.active .pg-thumb-name{color:#a78bfa;}
#proto-stage{flex:1;display:flex;align-items:center;justify-content:center;overflow:auto;}
#proto-frame{position:relative;border-radius:4px;overflow-y:auto;overflow-x:hidden;box-shadow:0 0 0 1px rgba(255,255,255,0.06),0 40px 120px rgba(0,0,0,0.8);}
*{cursor:default;}
[data-proto-links]{cursor:pointer!important;position:relative;}
[data-proto-links]::after{content:'';position:absolute;inset:0;border-radius:inherit;box-shadow:0 0 0 0 rgba(124,58,237,0);pointer-events:none;transition:box-shadow 0.12s;}
[data-proto-links]:hover::after{box-shadow:0 0 0 2px rgba(124,58,237,0.35);}
#nav-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%) translateY(8px);background:rgba(15,15,25,0.96);color:#cbd5e1;padding:7px 16px;border-radius:20px;font-size:12px;opacity:0;transition:opacity 0.15s,transform 0.15s;pointer-events:none;z-index:9999;border:1px solid rgba(255,255,255,0.08);font-weight:500;}
#nav-toast.show{opacity:1;transform:translateX(-50%) translateY(0);}
body.show-hotspots [data-proto-links]::before{content:'';position:absolute;inset:0;border-radius:inherit;background:rgba(124,58,237,0.12);border:1.5px solid rgba(124,58,237,0.55);pointer-events:none;}
/* Overlay layer */
#overlay-layer{position:absolute;inset:0;z-index:999;display:none;pointer-events:none;}
.proto-overlay-backdrop{position:absolute;inset:0;pointer-events:auto;}
.proto-overlay-frame{position:absolute;pointer-events:auto;border-radius:4px;box-shadow:0 20px 60px rgba(0,0,0,0.5);overflow:hidden;}
</style>
</head>
<body>
<div id="proto-bar">
  <div class="dot" style="background:#ef4444;" title="Close" onclick="window.close()"></div>
  <div class="dot" style="background:#f59e0b;"></div>
  <div class="dot" style="background:#10b981;"></div>
  <div class="bar-sep"></div>
  <button id="back-btn" class="bar-btn" onclick="goBack()">← Back</button>
  <button id="hotspot-btn" class="bar-btn" onclick="toggleHotspots(this)">Hotspots</button>
  ${showSidebar ? '<button id="sidebar-btn" class="bar-btn on" onclick="toggleSidebar(this)">Screens</button>' : ''}
  <div class="bar-sep"></div>
  <span id="page-label"></span>
  <span id="screen-label"></span>
  <span id="screen-counter"></span>
</div>
<div id="proto-body">
  ${showSidebar ? `<div id="proto-sidebar">${pageGroupsHTML}</div>` : ''}
  <div id="proto-stage">
    <div id="proto-frame">
      ${screensHTML}
      <div id="overlay-layer"></div>
    </div>
  </div>
</div>
<div id="nav-toast"></div>
<script>
const _springEasings = ${JSON.stringify(springEasings)};
const _screens=${JSON.stringify(allScreens.map(/** Build a result with id, pageId, pageName, label, width, height. */ s=>({id:s.id,pageId:s.pageId,pageName:s.pageName,label:s.el.label||s.el.type||'Frame',width:s.el.width,height:s.el.height})))};
let _history=['${firstId}'];
let _current='${firstId}';
let _busy=false;
let _delayTimers=[];
let _overlayOpen=false;

// ── Resolve CSS transition for animation type ──
function _animCss(anim, duration) {
  const ms = duration || 300;
  const easing = _springEasings[anim] || 'ease';
  return { ms, easing };
}

function navToScreen(id,anim,dur){showScreen(id,anim,dur);}

function showScreen(id,anim,dur){
  if(_busy&&anim&&anim!=='none')return;
  _clearOverlay();
  var pf=document.getElementById('proto-frame');
  if(pf) pf.scrollTop=0;
  const info=_screens.find(s=>s.id===id);
  const incoming=document.getElementById('screen-'+id);
  if(!incoming)return;
  const outgoing=document.querySelector('.proto-screen[style*="display: block"]')||document.querySelector('.proto-screen[style*="display:block"]');
  const animMap={
    'fade':       {from:'opacity:0',to:'opacity:1'},
    'slide-left': {from:'transform:translateX(100%)',to:'transform:translateX(0)'},
    'slide-right':{from:'transform:translateX(-100%)',to:'transform:translateX(0)'},
    'slide-up':   {from:'transform:translateY(100%)',to:'transform:translateY(0)'},
    'slide-down': {from:'transform:translateY(-100%)',to:'transform:translateY(0)'},
    'spring':     {from:'transform:scale(0.9);opacity:0',to:'transform:scale(1);opacity:1'},
    'spring-gentle':{from:'transform:scale(0.95);opacity:0',to:'transform:scale(1);opacity:1'},
    'spring-bouncy':{from:'transform:scale(0.85);opacity:0',to:'transform:scale(1);opacity:1'},
    'ease-in':    {from:'opacity:0',to:'opacity:1'},
    'ease-out':   {from:'opacity:0',to:'opacity:1'},
    'ease-in-out':{from:'opacity:0',to:'opacity:1'},
  };
  const ms = dur || 300;
  const easing = _springEasings[anim] || 'cubic-bezier(0.4,0,0.2,1)';

  if(anim&&anim!=='none'&&animMap[anim]){
    _busy=true;
    const{from,to}=animMap[anim];
    incoming.style.cssText+=';display:block;transition:none;'+from;
    if(outgoing&&outgoing!==incoming){
      outgoing.style.transition='opacity '+ms+'ms '+easing+',transform '+ms+'ms '+easing;
      if(anim==='fade'||anim.startsWith('ease')){outgoing.style.opacity='0';}
    }
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      incoming.style.transition=to.split(';').map(p=>p.trim().split(':')[0]).filter(Boolean).map(prop=>prop+' '+ms+'ms '+easing).join(',');
      incoming.style.cssText+=';'+to;
      setTimeout(()=>{
        document.querySelectorAll('.proto-screen').forEach(s=>{if(s!==incoming){s.style.display='none';s.style.opacity='';s.style.transform='';s.style.transition='';}});
        incoming.style.transition='';incoming.style.opacity='';incoming.style.transform='';
        _busy=false;
        _bindDelayTriggers();
      },ms+20);
    }));
  }else{
    document.querySelectorAll('.proto-screen').forEach(s=>s.style.display='none');
    incoming.style.display='block';
    _bindDelayTriggers();
  }
  if(info){
    pf.style.width=info.width+'px';pf.style.height=info.height+'px';
    document.getElementById('screen-label').textContent=info.label||id;
    document.getElementById('screen-counter').textContent=(_screens.findIndex(s=>s.id===id)+1)+' / '+_screens.length;
    const pl=document.getElementById('page-label');
    if(pl)pl.textContent=_screens.length>1?(info.pageName||''):'';
  }
  document.getElementById('back-btn').style.display=_history.length>1?'block':'none';
  document.querySelectorAll('.pg-thumb').forEach(t=>t.classList.toggle('active',t.dataset.target===id));
  _current=id;
}

// ── Overlay action ──
function _openOverlay(targetId, pos, bgColor, anim, dur){
  const overlayLayer=document.getElementById('overlay-layer');
  if(!overlayLayer)return;
  _clearOverlay();

  const info=_screens.find(s=>s.id===targetId);
  const srcScreen=document.getElementById('screen-'+targetId);
  if(!info||!srcScreen)return;

  // Backdrop
  const backdrop=document.createElement('div');
  backdrop.className='proto-overlay-backdrop';
  backdrop.style.background=bgColor||'rgba(0,0,0,0.4)';
  backdrop.style.pointerEvents='auto';
  backdrop.addEventListener('click',_clearOverlay);

  // Frame clone
  const frame=document.createElement('div');
  frame.className='proto-overlay-frame';
  frame.style.width=info.width+'px';
  frame.style.height=info.height+'px';
  frame.innerHTML=srcScreen.innerHTML;

  // Position
  const positions={
    center:'top:50%;left:50%;transform:translate(-50%,-50%)',
    top:'top:20px;left:50%;transform:translateX(-50%)',
    bottom:'bottom:20px;left:50%;transform:translateX(-50%)',
    left:'left:20px;top:50%;transform:translateY(-50%)',
    right:'right:20px;top:50%;transform:translateY(-50%)',
  };
  frame.style.cssText+=(';'+((positions[pos])||positions.center));

  // Animation
  const ms=dur||280;
  const easing=_springEasings[anim]||'cubic-bezier(0.34,1.56,0.64,1)';
  frame.style.transition='none';
  frame.style.opacity='0';
  frame.style.transform+=' scale(0.94)';
  overlayLayer.appendChild(backdrop);
  overlayLayer.appendChild(frame);
  overlayLayer.style.display='block';
  overlayLayer.style.pointerEvents='auto';
  _overlayOpen=true;

  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    frame.style.transition='opacity '+ms+'ms '+easing+',transform '+ms+'ms '+easing;
    frame.style.opacity='1';
    const base=(positions[pos]||'').split(';').find(s=>s.includes('transform'));
    frame.style.transform=base?base.split(':')[1]:'none';
  }));

  toast('◱ Overlay opened');
}

function _clearOverlay(){
  const ol=document.getElementById('overlay-layer');
  if(ol){ol.innerHTML='';ol.style.display='none';ol.style.pointerEvents='none';}
  _overlayOpen=false;
}

// ── After-delay triggers ──
function _bindDelayTriggers(){
  _delayTimers.forEach(t=>clearTimeout(t));
  _delayTimers=[];
  const currentScreen=document.getElementById('screen-'+_current);
  if(!currentScreen)return;
  currentScreen.querySelectorAll('[data-proto-links]').forEach(el=>{
    const ls=_links(el);if(!ls)return;
    ls.filter(l=>l.trigger==='after_delay'&&l.delay>0).forEach(l=>{
      const t=setTimeout(()=>_run(l,el),l.delay);
      _delayTimers.push(t);
    });
    // On-load trigger (immediate)
    ls.filter(l=>l.trigger==='load').forEach(l=>{
      const t=setTimeout(()=>_run(l,el),50);
      _delayTimers.push(t);
    });
  });
}

// ── Key triggers ──
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&_overlayOpen){e.preventDefault();_clearOverlay();return;}
  const currentScreen=document.getElementById('screen-'+_current);
  if(!currentScreen)return;
  if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')return;
  currentScreen.querySelectorAll('[data-proto-links]').forEach(el=>{
    const ls=_links(el);if(!ls)return;
    ls.filter(l=>l.trigger==='keypress'&&l.key).forEach(l=>{
      const parts=l.key.split('+');
      const mainKey=parts[parts.length-1].toLowerCase();
      const needCtrl=parts.includes('Ctrl');
      const needAlt=parts.includes('Alt');
      const needShift=parts.includes('Shift');
      const keyMatch=e.key.toLowerCase()===mainKey||e.code.toLowerCase()===mainKey;
      if(keyMatch&&(!needCtrl||e.ctrlKey)&&(!needAlt||e.altKey)&&(!needShift||e.shiftKey)){
        e.preventDefault();
        _run(l,el);
      }
    });
  });
});

function goBack(){
  if(_history.length<=1)return;
  _history.pop();
  const prev=_history[_history.length-1];
  showScreen(prev,'slide-right');toast('← Back');
}

function toggleHotspots(btn){document.body.classList.toggle('show-hotspots');btn.classList.toggle('on');}

function toggleSidebar(btn){
  const sb=document.getElementById('proto-sidebar');
  if(sb){sb.classList.toggle('hidden');btn.classList.toggle('on',!sb.classList.contains('hidden'));}
}

function toast(msg){
  const t=document.getElementById('nav-toast');
  t.textContent=msg;t.classList.add('show');
  clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),1700);
}

function _run(linkData,el){
  const{trigger,action,target,url,ext,anchor,scroll,anim,isPage,scrollTargetId,overlayPos,overlayBg,delay,key,variantProp,variantVal,duration,easing}=linkData;
  const ms=duration||300;
  const resolvedAnim=anim||'none';
  switch(action){
    case'navigate':{
      if(!target){toast('⚠ No frame selected');return;}
      const info=_screens.find(s=>s.id===target);
      if(!info){toast('⚠ Frame not found');return;}
      const _currentScreen=document.getElementById('screen-'+_current);
      const _targetInScreen=_currentScreen&&_currentScreen.querySelector('[data-el-id="'+target+'"]');
      if(_targetInScreen){
        var _pf=document.getElementById('proto-frame');
        if(_pf){var _elTop=_targetInScreen.getBoundingClientRect().top-_pf.getBoundingClientRect().top+_pf.scrollTop;_pf.scrollTo({top:_elTop,behavior:resolvedAnim==='none'?'instant':'smooth'});}
        else _targetInScreen.scrollIntoView({behavior:'smooth',block:'start'});
        toast('↓ '+(info.label||target));return;
      }
      _history.push(target);showScreen(target,resolvedAnim,ms);toast('→ '+(info.label||target));break;
    }
    case'overlay':{
      if(!target){toast('⚠ No overlay frame selected');return;}
      if(_overlayOpen){_clearOverlay();return;}
      _openOverlay(target,overlayPos,overlayBg,resolvedAnim,ms);break;
    }
    case'close_overlay':_clearOverlay();break;
    case'navigate_page':{
      if(!target){toast('⚠ No page selected');return;}
      const pageScreens=_screens.filter(s=>s.pageId===target);
      if(!pageScreens.length){toast('⚠ No frames on that page');return;}
      _history.push(pageScreens[0].id);showScreen(pageScreens[0].id,resolvedAnim,ms);
      toast('⇒ '+(pageScreens[0].pageName||target));break;
    }
    case'url':{
      if(!url){toast('⚠ No URL');return;}
      window.open(url,ext||'_blank');toast('↗ Opening…');break;
    }
    case'scroll':{
      var _scrollEl=null;
      if(scrollTargetId) _scrollEl=document.querySelector('[data-el-id="'+scrollTargetId+'"]');
      if(!_scrollEl&&anchor) _scrollEl=document.querySelector(anchor.startsWith('#')?anchor:'#'+anchor);
      if(_scrollEl){
        var _frame=document.getElementById('proto-frame');
        if(_frame){var _elTop=_scrollEl.getBoundingClientRect().top-_frame.getBoundingClientRect().top+_frame.scrollTop;_frame.scrollTo({top:_elTop,behavior:scroll||'smooth'});}
        else _scrollEl.scrollIntoView({behavior:scroll||'smooth',block:'start'});
      }else toast('⚠ Element not found');break;
    }
    case'swap_component':{
      // Toggle a CSS class / data attribute to simulate variant swap
      if(variantProp&&variantVal){
        el.dataset[variantProp]=variantVal;
        el.setAttribute('data-variant-'+variantProp,variantVal);
        toast('⇄ Swapped to '+variantVal);
      }else{
        el.classList.toggle('proto-swapped');
        toast('⇄ Variant swapped');
      }
      break;
    }
    case'back':goBack();break;
    default:toast('⚠ '+action);
  }
}

function _links(el){try{return el?.dataset?.protoLinks?JSON.parse(el.dataset.protoLinks):null;}catch(_){return null;}}

const frame=document.getElementById('proto-frame');
frame.addEventListener('click',e=>{
  if(_overlayOpen&&!e.target.closest('.proto-overlay-frame')){return;}
  const el=e.target.closest('[data-proto-links]');if(!el)return;
  const ls=_links(el);if(!ls)return;
  ls.filter(l=>!l.trigger||l.trigger==='click').forEach(l=>_run(l,el));
});
frame.addEventListener('dblclick',e=>{
  const el=e.target.closest('[data-proto-links]');if(!el)return;
  const ls=_links(el);if(!ls)return;
  ls.filter(l=>l.trigger==='dblclick').forEach(l=>_run(l,el));
});
frame.addEventListener('mouseenter',e=>{
  const el=e.target.closest('[data-proto-links]');if(!el)return;
  const ls=_links(el);if(!ls)return;
  ls.filter(l=>l.trigger==='hover'||l.trigger==='mouseenter').forEach(l=>_run(l,el));
},true);
frame.addEventListener('mouseleave',e=>{
  const el=e.target.closest('[data-proto-links]');if(!el)return;
  const ls=_links(el);if(!ls)return;
  ls.filter(l=>l.trigger==='mouseleave').forEach(l=>_run(l,el));
},true);

document.querySelectorAll('.proto-screen').forEach(function(screen){
  var maxBottom=0;
  Array.from(screen.children).forEach(function(child){
    var b=child.offsetTop+(child.offsetHeight||0);
    if(b>maxBottom)maxBottom=b;
  });
  if(maxBottom>screen.offsetHeight)screen.style.minHeight=maxBottom+'px';
});

showScreen('${firstId}');
window.addEventListener('beforeunload',e=>{e.preventDefault();e.returnValue='Refreshing breaks this preview. Reopen from the editor.';});
</script>
</body>
</html>`;

    const blob = new Blob([doc], { type: 'text/html' });
    const url  = URL.createObjectURL(blob);
    _previewWin = window.open(url, '_blank', `width=${allScreens[0]?.el?.width+220||1440},height=${allScreens[0]?.el?.height+100||980}`);
  }

  /** Initialize the supplied value. */
  function init() {
    _bindSurfaceEvents();

    const style = document.createElement('style');
    style.textContent = `
      .canvas-element.proto-drop-target {
        outline: 2.5px dashed #7c3aed !important;
        outline-offset: 3px;
      }
    `;
    document.head.appendChild(style);

    const btn = document.getElementById('btn-proto-mode');
    if (btn) btn.addEventListener('click', toggle);

    State.on('protoLinks', /** Handle protoLinks for State; run isProto and _renderAllWires. */ () => {
      if (isProto()) _renderAllWires();
      const id = State.get('selectedElementId');
      if (id) _updateProtoPanel(id);
    });
    State.on('elements', /** Handle elements for State; run isProto and _renderAllWires. */ () => { if (isProto()) _renderAllWires(); });
    State.on('selectedElementId', /** Handle selectedElementId for State; run _updateProtoPanel. */ id => { if (id) _updateProtoPanel(id); });

    window.addEventListener('message', /** Handle message for window; run State.getPages.find and State.getPages. */ e => {
      if (!e.data || e.data.type !== 'proto-navigate-page') return;
      const { pageId } = e.data;
      if (pageId && State.getPages().find(/** Match p.id to page id. */ p => p.id === pageId)) State.switchPage(pageId);
    });
  }

  return { init, toggle, getMode, isProto, refreshPanel, openPreview };

})();

globalThis.Proto = Proto;