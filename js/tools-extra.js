/**
 * tools-extra.js — more Design Tool
 *
 * Adds three missing canvas tools:
 *   1. Line / Arrow  (tool: 'line')   keyboard: L
 *   2. Polygon / Star (tool: 'polygon') keyboard: shift+S
 *   3. Slice          (tool: 'slice')  keyboard: S
 *
 * Each tool follows the exact same patterns as existing tools in canvas.js:
 *   - finishDraw() creates the element via State.addElement()
 *   - applyElementStyles() renders it from el properties
 *   - panel.js _renderFillSection() shows its controls
 *   - keyboard shortcuts registered in the same keydown block
 *
 * This file is self-contained. canvas.js, panel.js and app.html each need
 * small additions (see comments at bottom).
 */

var ToolsExtra = (/** Initialize the tools extra module in its private scope. */ () => {

  // ─────────────────────────────────────────────────────────────────
  // § 1  SVG rendering helpers (used by canvas renderElement patches)
  // ─────────────────────────────────────────────────────────────────

  /**
   * Build the SVG <path> d-string for a regular polygon.
   * @param {number} cx  centre x (in element-local coords, i.e. half width)
   * @param {number} cy  centre y
   * @param {number} r   radius
   * @param {number} sides  3–20
   * @param {number} startAngle  degrees, 0 = top
   */
  function polygonPath(cx, cy, r, sides, startAngle) {
    startAngle = ((startAngle || -90) * Math.PI) / 180;
    let d = '';
    for (let i = 0; i < sides; i++) {
      const a = startAngle + (2 * Math.PI * i) / sides;
      const x = cx + r * Math.cos(a);
      const y = cy + r * Math.sin(a);
      d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2);
    }
    return d + 'Z';
  }

  /**
   * Build the SVG <path> d-string for a star.
   * @param {number} cx,cy   centre
   * @param {number} outerR  outer radius
   * @param {number} innerR  inner radius (tip depth)
   * @param {number} points  number of star points
   */
  function starPath(cx, cy, outerR, innerR, points) {
    const startAngle = -Math.PI / 2;
    let d = '';
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = startAngle + (Math.PI * i) / points;
      const x = cx + r * Math.cos(a);
      const y = cy + r * Math.sin(a);
      d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2);
    }
    return d + 'Z';
  }

  /**
   * Render a polygon or star element into its .el-inner DOM node.
   * Called from the canvas.js switch statement patch.
   */
  function renderPolygon(inner, el) {
    inner.style.background = 'transparent';
    inner.style.border     = 'none';
    inner.style.overflow   = 'visible';

    const w    = el.width  || 100;
    const h    = el.height || 100;
    const cx   = w / 2;
    const cy   = h / 2;
    const r    = Math.min(cx, cy) * 0.95;
    const fill = el.fill || '#E5E7EB';
    const stroke     = el.borderColor || 'none';
    const strokeW    = el.borderWidth  || 0;

    inner.innerHTML = '';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width',  '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.style.overflow = 'visible';

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');

    if (el.polygonType === 'star') {
      const pts   = el.starPoints  || 5;
      const inner_r = el.innerRadius != null ? (r * el.innerRadius / 100) : r * 0.4;
      path.setAttribute('d', starPath(cx, cy, r, inner_r, pts));
    } else {
      const sides = el.sides || 3;
      path.setAttribute('d', polygonPath(cx, cy, r, sides, -90));
    }

    path.setAttribute('fill',         fill);
    path.setAttribute('stroke',       strokeW ? stroke : 'none');
    path.setAttribute('stroke-width', strokeW);
    svg.appendChild(path);
    inner.appendChild(svg);
  }

  /**
   * Render a line/arrow element into its .el-inner DOM node.
   * The element stores x1/y1/x2/y2 relative to its own bounding box
   * (always 0,h/2 → w,h/2 for horizontal; computed from drag direction).
   */
  function renderLine(inner, el) {
    inner.style.background = 'transparent';
    inner.style.border     = 'none';
    inner.style.overflow   = 'visible';

    const w  = el.width  || 100;
    const h  = el.height || 2;
    const stroke     = el.fill || el.strokeColor || '#111827';
    const strokeW    = el.strokeWidth || el.borderWidth || 2;
    const arrowStart = el.arrowStart || false;
    const arrowEnd   = el.arrowEnd === true || (el.arrowEnd === undefined && el.type === 'arrow');

    inner.innerHTML = '';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width',  '100%');
    svg.setAttribute('height', '100%');
    // Extra viewBox padding so arrowheads aren't clipped
    const pad = 12;
    svg.setAttribute('viewBox', `${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}`);
    svg.style.overflow = 'visible';

    // Arrowhead marker
    if (arrowEnd || arrowStart) {
      const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');

      const makeMarker = /** Create marker. Returns marker. */ (id, orient) => {
        const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
        marker.setAttribute('id', id);
        marker.setAttribute('markerWidth',  '8');
        marker.setAttribute('markerHeight', '8');
        marker.setAttribute('refX', orient === 'start' ? '2' : '6');
        marker.setAttribute('refY', '4');
        marker.setAttribute('orient', 'auto');
        const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        poly.setAttribute('points', orient === 'start' ? '8,1 8,7 2,4' : '2,1 2,7 8,4');
        poly.setAttribute('fill', stroke);
        marker.appendChild(poly);
        return marker;
      };

      if (arrowEnd)   defs.appendChild(makeMarker(`arrow-end-${el.id}`,   'end'));
      if (arrowStart) defs.appendChild(makeMarker(`arrow-start-${el.id}`, 'start'));
      svg.appendChild(defs);
    }

    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    // The line always goes from left-centre to right-centre of the bounding box.
    // Rotation handles angle via CSS transform on the outer dom node.
    line.setAttribute('x1', '0');
    line.setAttribute('y1', h / 2);
    line.setAttribute('x2', w);
    line.setAttribute('y2', h / 2);
    line.setAttribute('stroke',       stroke);
    line.setAttribute('stroke-width', strokeW);
    line.setAttribute('stroke-linecap', el.lineCap || 'round');
    if (el.strokeDash) line.setAttribute('stroke-dasharray', el.strokeDash);
    if (arrowEnd)   line.setAttribute('marker-end',   `url(#arrow-end-${el.id})`);
    if (arrowStart) line.setAttribute('marker-start', `url(#arrow-start-${el.id})`);
    svg.appendChild(line);
    inner.appendChild(svg);
  }

  /**
   * Render a slice element — a dashed overlay rectangle with a label.
   * Slice elements are never exported to code as real elements; they mark
   * a region for asset export.
   */
  function renderSlice(inner, el) {
    // Slice is a pure overlay — no child content, no text editing.
    // Transparent fill, dashed border only visible when selected.
    inner.style.background     = 'transparent';
    // Border shown always so user can find it — but very subtle when unselected
    inner.style.border         = '1.5px dashed rgba(245,158,11,0.4)';
    inner.style.overflow       = 'visible';
    inner.style.display        = 'flex';
    inner.style.alignItems     = 'flex-start';
    inner.style.justifyContent = 'flex-start';
    inner.style.padding        = '4px 6px';
    inner.style.boxSizing      = 'border-box';
    // Prevent canvas.js from treating this as an editable container
    inner.style.userSelect     = 'none';

    const scale = el.sliceScale || 1;
    const w = Math.round(el.width  || 0);
    const h = Math.round(el.height || 0);
    inner.innerHTML = `
      <div style="
        font-size:9px;
        font-weight:600;
        color:#B45309;
        background:#FEF3C7;
        border:1px solid #FDE68A;
        border-radius:3px;
        padding:1px 5px;
        white-space:nowrap;
        letter-spacing:0.03em;
        pointer-events:none;
        user-select:none;
      ">${el.label || 'Slice'} · ${w}×${h} @${scale}x</div>
    `;

    // Block double-click-to-edit: canvas.js fires text-edit on dblclick
    // on any .canvas-element. Stop it here so slice stays read-only.
    const dom = inner.closest('.canvas-element');
    if (dom && !dom._sliceNoeditBound) {
      dom._sliceNoeditBound = true;
      dom.addEventListener('dblclick', /** Handle dblclick for dom; run e.stopImmediatePropagation and e.preventDefault. */ e => {
        e.stopImmediatePropagation();
        e.preventDefault();
      }, true); // capture phase — fires before canvas.js handler
    }
  }

  // ─────────────────────────────────────────────────────────────────
  // § 2  Panel sections for the three new tools
  // ─────────────────────────────────────────────────────────────────

  /**
   * Inject the Line / Arrow panel section.
   * Called from panel.js when selectedElement.type === 'line'.
   */
  function buildLinePanel(el, container) {
    container.innerHTML = `
      <div class="panel-section" id="line-section">
        <div class="panel-section-title">Line</div>

        <div class="prop-row">
          <label class="prop-label">Stroke colour</label>
          <div class="prop-input-group">
            <div class="color-swatch" id="line-color-swatch"
                 style="background:${el.fill || '#111827'};width:22px;height:22px;border-radius:4px;border:1px solid #E5E7EB;cursor:pointer;flex-shrink:0;"
                 title="Click to pick"></div>
            <input class="prop-input" id="line-color-hex" value="${el.fill || '#111827'}" style="font-family:monospace;" />
          </div>
        </div>

        <div class="prop-row">
          <label class="prop-label">Width (px)</label>
          <input class="prop-input" id="line-stroke-width" type="number" min="1" max="64" value="${el.strokeWidth || el.borderWidth || 2}" />
        </div>

        <div class="prop-row">
          <label class="prop-label">Cap</label>
          <select class="prop-input" id="line-cap">
            <option value="round"  ${(el.lineCap||'round')==='round'  ?'selected':''}>Round</option>
            <option value="square" ${(el.lineCap||'')==='square'?'selected':''}>Square</option>
            <option value="butt"   ${(el.lineCap||'')==='butt'  ?'selected':''}>Butt</option>
          </select>
        </div>

        <div class="prop-row">
          <label class="prop-label">Dash</label>
          <input class="prop-input" id="line-dash" placeholder="e.g. 6 3" value="${el.strokeDash || ''}" />
        </div>

        <div class="prop-row">
          <label class="prop-label">Arrowheads</label>
          <div style="display:flex;gap:8px;align-items:center;">
            <label style="display:flex;align-items:center;gap:4px;font-size:11px;">
              <input type="checkbox" id="line-arrow-start" ${el.arrowStart?'checked':''}> Start
            </label>
            <label style="display:flex;align-items:center;gap:4px;font-size:11px;">
              <input type="checkbox" id="line-arrow-end" ${el.arrowEnd===true?'checked':''}> End
            </label>
          </div>
        </div>
      </div>
    `;

    // Wire events
    const update = /** Update patch. */ (patch) => {
      if (typeof State !== 'undefined') State.updateElement(el.id, patch);
    };

    container.querySelector('#line-color-hex').addEventListener('change', /** Handle change for container.querySelector; run update and container.querySelector. */ e => {
      update({ fill: e.target.value });
      container.querySelector('#line-color-swatch').style.background = e.target.value;
    });
    container.querySelector('#line-color-swatch').addEventListener('click', /** Handle click for container.querySelector; run container.querySelector.focus and container.querySelector. */ () => {
      container.querySelector('#line-color-hex').focus();
      container.querySelector('#line-color-hex').select();
    });
    container.querySelector('#line-stroke-width').addEventListener('change', /** Handle change for container.querySelector; run update. */ e =>
      update({ strokeWidth: +e.target.value, borderWidth: +e.target.value }));
    container.querySelector('#line-cap').addEventListener('change', /** Handle change for container.querySelector; run update. */ e =>
      update({ lineCap: e.target.value }));
    container.querySelector('#line-dash').addEventListener('change', /** Handle change for container.querySelector; run update. */ e =>
      update({ strokeDash: e.target.value.trim() || null }));
    container.querySelector('#line-arrow-start').addEventListener('change', /** Handle change for container.querySelector; run update. */ e =>
      update({ arrowStart: e.target.checked }));
    container.querySelector('#line-arrow-end').addEventListener('change', /** Handle change for container.querySelector; run update. */ e =>
      update({ arrowEnd: e.target.checked }));
  }

  /**
   * Inject the Polygon / Star panel section.
   */
  function buildPolygonPanel(el, container) {
    const isStar = el.polygonType === 'star';
    container.innerHTML = `
      <div class="panel-section" id="polygon-section">
        <div class="panel-section-title">Shape</div>

        <div class="prop-row">
          <label class="prop-label">Type</label>
          <select class="prop-input" id="poly-type">
            <option value="polygon" ${!isStar?'selected':''}>Polygon</option>
            <option value="star"    ${isStar ?'selected':''}>Star</option>
          </select>
        </div>

        <div class="prop-row" id="poly-sides-row" ${isStar?'style="display:none"':''}>
          <label class="prop-label">Sides</label>
          <input class="prop-input" id="poly-sides" type="number" min="3" max="20" value="${el.sides || 3}" />
        </div>

        <div class="prop-row" id="star-points-row" ${!isStar?'style="display:none"':''}>
          <label class="prop-label">Points</label>
          <input class="prop-input" id="star-points" type="number" min="3" max="20" value="${el.starPoints || 5}" />
        </div>

        <div class="prop-row" id="inner-radius-row" ${!isStar?'style="display:none"':''}>
          <label class="prop-label">Inner radius %</label>
          <input class="prop-input" id="inner-radius" type="number" min="5" max="95" value="${el.innerRadius != null ? el.innerRadius : 40}" />
        </div>

        <div class="prop-row">
          <label class="prop-label">Fill</label>
          <div class="prop-input-group">
            <div class="color-swatch" id="poly-fill-swatch"
                 style="background:${el.fill||'#E5E7EB'};width:22px;height:22px;border-radius:4px;border:1px solid #E5E7EB;cursor:pointer;flex-shrink:0;"></div>
            <input class="prop-input" id="poly-fill-hex" value="${el.fill||'#E5E7EB'}" style="font-family:monospace;" />
          </div>
        </div>

        <div class="prop-row">
          <label class="prop-label">Stroke</label>
          <div class="prop-input-group">
            <div class="color-swatch" id="poly-stroke-swatch"
                 style="background:${el.borderColor||'#E5E7EB'};width:22px;height:22px;border-radius:4px;border:1px solid #E5E7EB;cursor:pointer;flex-shrink:0;"></div>
            <input class="prop-input" id="poly-stroke-hex" value="${el.borderColor||'transparent'}" style="font-family:monospace;" />
          </div>
        </div>

        <div class="prop-row">
          <label class="prop-label">Stroke width</label>
          <input class="prop-input" id="poly-stroke-w" type="number" min="0" max="20" value="${el.borderWidth||0}" />
        </div>
      </div>
    `;

    const update = /** Update patch. */ (patch) => {
      if (typeof State !== 'undefined') State.updateElement(el.id, patch);
    };
    const sidesRow  = container.querySelector('#poly-sides-row');
    const starPtsRow = container.querySelector('#star-points-row');
    const innerRRow  = container.querySelector('#inner-radius-row');

    container.querySelector('#poly-type').addEventListener('change', /** Handle change for container.querySelector; run update. */ e => {
      const isStar = e.target.value === 'star';
      sidesRow.style.display  = isStar ? 'none' : '';
      starPtsRow.style.display = isStar ? '' : 'none';
      innerRRow.style.display  = isStar ? '' : 'none';
      update({ polygonType: e.target.value });
    });
    container.querySelector('#poly-sides').addEventListener('change', /** Handle change for container.querySelector; run update. */ e =>
      update({ sides: +e.target.value }));
    container.querySelector('#star-points').addEventListener('change', /** Handle change for container.querySelector; run update. */ e =>
      update({ starPoints: +e.target.value }));
    container.querySelector('#inner-radius').addEventListener('change', /** Handle change for container.querySelector; run update. */ e =>
      update({ innerRadius: +e.target.value }));
    container.querySelector('#poly-fill-hex').addEventListener('change', /** Handle change for container.querySelector; run update and container.querySelector. */ e => {
      update({ fill: e.target.value });
      container.querySelector('#poly-fill-swatch').style.background = e.target.value;
    });
    container.querySelector('#poly-stroke-hex').addEventListener('change', /** Handle change for container.querySelector; run update and container.querySelector. */ e => {
      update({ borderColor: e.target.value });
      container.querySelector('#poly-stroke-swatch').style.background = e.target.value;
    });
    container.querySelector('#poly-stroke-w').addEventListener('change', /** Handle change for container.querySelector; run update. */ e =>
      update({ borderWidth: +e.target.value }));
  }

  /**
   * Inject the Slice panel section.
   */
  function buildSlicePanel(el, container) {
    container.innerHTML = `
      <div class="panel-section" id="slice-section">
        <div class="panel-section-title">Slice</div>

        <div class="prop-row">
          <label class="prop-label">Export scale</label>
          <select class="prop-input" id="slice-scale">
            <option value="1" ${(el.sliceScale||1)===1?'selected':''}>@1x</option>
            <option value="2" ${(el.sliceScale||1)===2?'selected':''}>@2x</option>
            <option value="3" ${(el.sliceScale||1)===3?'selected':''}>@3x</option>
          </select>
        </div>

        <div class="prop-row">
          <label class="prop-label">Format</label>
          <select class="prop-input" id="slice-format">
            <option value="png"  ${(el.sliceFormat||'png')==='png' ?'selected':''}>PNG</option>
            <option value="jpg"  ${(el.sliceFormat||'')==='jpg'  ?'selected':''}>JPG</option>
            <option value="webp" ${(el.sliceFormat||'')==='webp' ?'selected':''}>WebP</option>
            <option value="svg"  ${(el.sliceFormat||'')==='svg'  ?'selected':''}>SVG</option>
          </select>
        </div>

        <div class="prop-row">
          <label class="prop-label">Size</label>
          <span class="prop-label" style="font-size:11px;color:var(--text-secondary);">
            ${Math.round(el.width)} × ${Math.round(el.height)} px
            → ${Math.round(el.width * (el.sliceScale||1))} × ${Math.round(el.height * (el.sliceScale||1))} px output
          </span>
        </div>

        <div class="prop-row">
          <button class="btn btn-primary" id="slice-export-btn" style="width:100%;margin-top:4px;">
            Export slice
          </button>
        </div>

        <p style="font-size:10px;color:var(--text-tertiary);margin:6px 0 0;line-height:1.5;">
          Slice marks a region for export. It is invisible in code export output.
        </p>
      </div>
    `;

    const update = /** Update patch. */ (patch) => {
      if (typeof State !== 'undefined') State.updateElement(el.id, patch);
    };
    container.querySelector('#slice-scale').addEventListener('change', /** Handle change for container.querySelector; run update. */ e =>
      update({ sliceScale: +e.target.value }));
    container.querySelector('#slice-format').addEventListener('change', /** Handle change for container.querySelector; run update. */ e =>
      update({ sliceFormat: e.target.value }));

    container.querySelector('#slice-export-btn').addEventListener('click', /** Handle click for container.querySelector; run exportSlice. */ () =>
      exportSlice(el));
  }

  // ─────────────────────────────────────────────────────────────────
  // § 3  Slice export (rasterise to canvas, trigger download)
  // ─────────────────────────────────────────────────────────────────

  /** Export slice. */
  function exportSlice(el) {
    const scale  = el.sliceScale  || 1;
    const format = el.sliceFormat || 'png';
    const pw     = Math.round(el.width  * scale);
    const ph     = Math.round(el.height * scale);
    const mimeMap = { jpg: 'image/jpeg', webp: 'image/webp', png: 'image/png' };
    const mime    = mimeMap[format] || 'image/png';
    const ext     = format === 'svg' ? 'png' : format;
    const stem    = (el.label || 'slice').toLowerCase().replace(/\s+/g, '-');

    const zoom = (typeof Canvas !== 'undefined' && Canvas.getZoom()) || 100;
    const zf   = zoom / 100;

    // Hide the slice element entirely before capture so nothing bleeds through
    const sliceDom = document.querySelector(`[data-element-id="${el.id}"]`);
    if (sliceDom) {
      sliceDom.style.visibility = 'hidden';
      sliceDom.style.display    = 'none'; // belt-and-suspenders for html2canvas
    }

    const cropX = Math.round(el.x * zf);
    const cropY = Math.round(el.y * zf);
    const cropW = Math.round(el.width  * zf);
    const cropH = Math.round(el.height * zf);

    /** Restore the supplied value. */
    function restore() {
      if (sliceDom) {
        sliceDom.style.visibility = '';
        sliceDom.style.display    = '';
      }
    }

    /** Compute finish. */
    function finish(dataUrl) {
      restore();
      const a  = document.createElement('a');
      a.href   = dataUrl;
      a.download = `${stem}@${scale}x.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      (typeof UI !== 'undefined' && UI.showToast ? UI.showToast(`Slice exported — ${pw}×${ph}px ${ext.toUpperCase()}`) : console.info('Slice exported'));
    }

    // ── Load html2canvas from CDN (cached after first load) ──────────
    /** Compute do capture. */
    async function doCapture() {
      const surface = document.getElementById('canvas-surface');
      if (!surface) { restore(); (typeof UI !== 'undefined' && UI.showToast ? UI.showToast('Cannot find canvas surface') : await MoreDialog.alert('Cannot find canvas surface')); return; }

      window.html2canvas(surface, {
        x:           cropX,
        y:           cropY,
        width:       cropW,
        height:      cropH,
        scale:       scale,
        useCORS:     true,
        allowTaint:  false,
        logging:     false,
        // Ignore the slice overlay and selection UI
        ignoreElements: /** Compute ignore elements. */ node => {
          // Skip the slice element and all its children
          if (node.dataset && node.dataset.elementId === el.id) return true;
          if (node.closest && node.closest(`[data-element-id="${el.id}"]`)) return true;
          // Skip selection UI and canvas guides
          if (node.classList && (
            node.classList.contains('sel-handle') ||
            node.classList.contains('sel-label')  ||
            node.classList.contains('sel-box')    ||
            node.classList.contains('snap-guide') ||
            node.classList.contains('draw-ghost')
          )) return true;
          if (node.id === 'marquee-rect') return true;
          return false;
        },
      }).then(/** Continue the do capture workflow after completion. */ canvas => {
        finish(canvas.toDataURL(mime, 0.92));
      }).catch(/** Handle a rejected do capture operation; run restore and UI.showToast. */ async err => {
        restore();
        console.error('[Slice] html2canvas failed:', err);
        (typeof UI !== 'undefined' && UI.showToast ? UI.showToast('Slice export failed — see console') : await MoreDialog.alert('Slice export failed'));
      });
    }

    if (window.html2canvas) {
      doCapture();
    } else {
      const s   = document.createElement('script');
      s.src     = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
      s.onload  = doCapture;
      s.onerror = /** Compute s.onerror. */ async () => { restore(); (typeof UI !== 'undefined' && UI.showToast ? UI.showToast('Could not load html2canvas') : await MoreDialog.alert('Could not load html2canvas')); };
      document.head.appendChild(s);
    }
  }

  // ─────────────────────────────────────────────────────────────────
  // § 4  Default element configs (used in canvas.js finishDraw patch)
  // ─────────────────────────────────────────────────────────────────

  const DEFAULTS = {
    line: {
      fill:        '#111827',
      strokeWidth: 2,
      strokeColor: '#111827',
      borderWidth: 0,
      arrowEnd:    false,
      lineCap:     'round',
      height:      2,
    },
    arrow: {
      fill:        '#111827',
      strokeWidth: 2,
      strokeColor: '#111827',
      borderWidth: 0,
      arrowEnd:    true,
      arrowStart:  false,
      lineCap:     'round',
      height:      2,
    },
    polygon: {
      fill:        '#E5E7EB',
      borderWidth: 0,
      sides:       3,
      polygonType: 'polygon',
    },
    star: {
      fill:        '#FCD34D',
      borderWidth: 0,
      polygonType: 'star',
      starPoints:  5,
      innerRadius: 40,
    },
    slice: {
      fill:        'transparent',
      borderWidth: 0,
      sliceScale:  1,
      sliceFormat: 'png',
      zIndex: 999,
    },
  };

  const LABELS = {
    line:    'Line',
    arrow:   'Arrow',
    polygon: 'Polygon',
    star:    'Star',
    slice:   'Slice',
  };

  // ─────────────────────────────────────────────────────────────────
  // § 5  Patch canvas.js at runtime
  // ─────────────────────────────────────────────────────────────────
  // We cannot edit canvas.js's internal closure directly, so we patch
  // the two public surfaces that Canvas exposes:
  //   a) State event listener to re-render on element change (already wired)
  //   b) We inject rendering by patching applyElementStyles via MutationObserver
  //      on newly-created .canvas-element nodes.
  //
  // Actually, the cleanest approach: canvas.js's renderElement() calls
  // applyElementStyles() which calls the switch(el.type) block.
  // The unknown cases fall through to nothing — the element gets a DOM node
  // but its inner is empty.
  //
  // We patch by observing newly-added .el-inner nodes and rendering into them
  // when their parent .canvas-element has a data-type we own.

  /** Compute patch render. */
  function _patchRender() {
    const OWNED = new Set(['line', 'arrow', 'polygon', 'star', 'slice']);

    /** Render owned. */
    function renderOwned(domEl) {
      const type = domEl.dataset && domEl.dataset.type;
      if (!OWNED.has(type)) return;
      const id = domEl.dataset.id;
      if (!id) return;
      const el = (typeof State !== 'undefined') && State.getElement(id);
      if (!el) return;
      const inner = domEl.querySelector('.el-inner');
      if (!inner) return;

      if (type === 'line' || type === 'arrow') renderLine(inner, el);
      else if (type === 'polygon' || type === 'star') renderPolygon(inner, el);
      else if (type === 'slice')  renderSlice(inner, el);
    }

    // MutationObserver watches for new/mutated canvas elements
    const observer = new MutationObserver(/** Complete MutationObserver; run node.classList.contains and renderOwned. */ mutations => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.classList.contains('canvas-element')) renderOwned(node);
          node.querySelectorAll && node.querySelectorAll('.canvas-element').forEach(renderOwned);
        }
        // Also handle attribute changes (data-type set after creation)
        if (m.type === 'attributes' && m.attributeName === 'data-type') {
          renderOwned(m.target);
        }
      }
    });

    // Also re-render on State element changes
    if (typeof State !== 'undefined') {
      State.on('elements', /** Handle elements for State; run document.querySelectorAll. */ () => {
        document.querySelectorAll('.canvas-element').forEach(renderOwned);
      });
    }

    // Start observing once the canvas surface exists
    /** Start observing. */
    function startObserving() {
      const surface = document.getElementById('canvas-surface');
      if (surface) {
        observer.observe(surface, { childList: true, subtree: true, attributes: true });
        // Render any already-present owned elements
        surface.querySelectorAll('.canvas-element').forEach(renderOwned);
      } else {
        setTimeout(startObserving, 200);
      }
    }
    startObserving();
  }

  // ─────────────────────────────────────────────────────────────────
  // § 6  Patch canvas.js finishDraw and keyboard shortcuts
  // ─────────────────────────────────────────────────────────────────

  /** Compute patch finish draw. */
  function _patchFinishDraw() {
    // We intercept by listening to State.on('elements') after a draw completes.
    // The cleaner approach: wrap the existing finishDraw via the tool flow.
    //
    // canvas.js's finishDraw uses typeMap + defaults lookup. For unknown tools
    // it falls back to typeMap[tool] || tool. So 'line', 'arrow', 'polygon',
    // 'star', 'slice' will already create an element with the right type —
    // we just need to ensure the defaults are merged in.
    //
    // We do this by patching State.addElement to inject our defaults when
    // the element type is one we own.

    if (typeof State === 'undefined') return;
    const origAdd = State.addElement.bind(State);

    State.addElement = /** Compute state.add element. Returns the result of origAdd. */ function(opts) {
      const type = opts.type;
      if (DEFAULTS[type]) {
        opts = Object.assign({}, DEFAULTS[type], opts);
        // Line/arrow: height is always thin
        if (type === 'line' || type === 'arrow') {
          if (!opts.height || opts.height < 4) opts.height = 4;
        }
      }
      return origAdd(opts);
    };
  }

  /** Compute patch keyboard shortcuts. */
  function _patchKeyboardShortcuts() {
    document.addEventListener('keydown', /** Handle keydown for document; run e.preventDefault and setTool. */ function(e) {
      // Don't fire during text edit
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' ||
          e.target.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const setTool = /** Set tool. */ (t) => {
        if (typeof Panel !== 'undefined' && Panel.setTool) Panel.setTool(t);
        else if (typeof State !== 'undefined') State.set('tool', t);
      };

      if (!e.shiftKey) {
        if (e.key === 'l' || e.key === 'L') { e.preventDefault(); setTool('line');    return; }
        if (e.key === 'a' || e.key === 'A') { e.preventDefault(); setTool('arrow');   return; }
        if (e.key === 's' || e.key === 'S') { e.preventDefault(); setTool('slice');   return; }
      }
      if (e.shiftKey) {
        if (e.key === 'S') { e.preventDefault(); setTool('star');    return; }
        if (e.key === 'O') { e.preventDefault(); setTool('polygon'); return; }
      }
    });
  }

  // ─────────────────────────────────────────────────────────────────
  // § 7  Patch panel.js to show our sections
  // ─────────────────────────────────────────────────────────────────

  /** Compute patch panel. */
  function _patchPanel() {
    if (typeof State === 'undefined') return;

    const OWNED = new Set(['line', 'arrow', 'polygon', 'star', 'slice']);

    /** Refresh extra panel. */
    function _refreshExtraPanel() {
      const container = document.getElementById('panel-extra-tools');
      if (!container) return;

      const id = State.get('selectedElementId');
      const el = id && State.getElement(id);

      // Always clear first — ensures panel is empty when nothing owned is selected
      container.innerHTML = '';

      if (!el || !OWNED.has(el.type)) return;

      if (el.type === 'line' || el.type === 'arrow')       buildLinePanel(el, container);
      else if (el.type === 'polygon' || el.type === 'star') buildPolygonPanel(el, container);
      else if (el.type === 'slice')                         buildSlicePanel(el, container);
    }

    // Fire on selection change AND element property change (so panel values stay in sync)
    State.on('selectedElementId', /** Handle selectedElementId for State; run setTimeout. */ () => setTimeout(_refreshExtraPanel, 0));
    State.on('elements',          /** Handle elements for State; run setTimeout. */ () => setTimeout(_refreshExtraPanel, 0));
  }

  // ─────────────────────────────────────────────────────────────────
  // § 8  Register tools in the toolbar dropdown (like pen dropdown)
  // ─────────────────────────────────────────────────────────────────

  /** Compute inject toolbar buttons. */
  function _injectToolbarButtons() {
    // Wait for DOM
    const tryInject = /** Compute try inject. */ () => {
      // Insert after the pen group separator
      const sep = document.querySelector('.tb-sep[data-sep="after-draw"]');
      if (!sep) { setTimeout(tryInject, 200); return; }

      // Don't double-inject
      if (document.getElementById('tool-line')) return;

      const buttons = [
        { id: 'tool-line',    tool: 'line',    title: 'Line (L)',        icon: 'minus'        },
        { id: 'tool-arrow',   tool: 'arrow',   title: 'Arrow (A)',       icon: 'move-right'   },
        { id: 'tool-polygon', tool: 'polygon', title: 'Polygon (Shift+O)', icon: 'triangle'   },
        { id: 'tool-star',    tool: 'star',    title: 'Star (Shift+S)',  icon: 'star'         },
        { id: 'tool-slice',   tool: 'slice',   title: 'Slice (S)',       icon: 'scissors'     },
      ];

      buttons.reverse().forEach(/** Update btn.className, btn.id, btn.dataset.tool from buttons.reverse. */ ({ id, tool, title, icon }) => {
        const btn = document.createElement('button');
        btn.className   = 'tb-btn tb-icon-btn';
        btn.id          = id;
        btn.dataset.tool = tool;
        btn.title       = title;
        btn.setAttribute('aria-pressed', 'false');
        btn.innerHTML   = `<i data-lucide="${icon}"></i>`;
        // Insert before the sep (so they appear before the existing component/image buttons)
        sep.parentNode.insertBefore(btn, sep);
      });

      // Wire click → setTool (panel.js listens to [data-tool] clicks in its init)
      buttons.forEach(/** Apply document.getElementById and btn.addEventListener to this entry. */ ({ tool }) => {
        const btn = document.getElementById('tool-' + tool);
        if (btn) btn.addEventListener('click', /** Handle click for btn; run Panel.setTool. */ () => {
          if (typeof Panel !== 'undefined' && Panel.setTool) Panel.setTool(tool);
          else if (typeof State !== 'undefined') State.set('tool', tool);
        });
      });

      // Refresh Lucide icons
      if (window.lucide) lucide.createIcons();
      else if (window.Icons && Icons.refresh) Icons.refresh();
    };

    // Run after DOMContentLoaded
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', tryInject);
    } else {
      tryInject();
    }
  }

  // ─────────────────────────────────────────────────────────────────
  // § 9  Init
  // ─────────────────────────────────────────────────────────────────

  /** Initialize the supplied value. */
  function init() {
    // Inject slice CSS — transparent by default, visible border on selection
    if (!document.getElementById('tools-extra-styles')) {
      const style = document.createElement('style');
      style.id = 'tools-extra-styles';
      style.textContent = `
        /* Slice: fully transparent, subtle dashed border */
        .canvas-element[data-type="slice"] .el-inner {
          background: transparent !important;
          border: 1.5px dashed rgba(245,158,11,0.35) !important;
        }
        /* Slice label only visible when selected */
        .canvas-element[data-type="slice"] .el-inner > div {
          opacity: 0;
          transition: opacity 80ms ease;
        }
        .canvas-element.selected[data-type="slice"] .el-inner {
          border-color: #F59E0B !important;
        }
        .canvas-element.selected[data-type="slice"] .el-inner > div {
          opacity: 1;
        }
      `;
      document.head.appendChild(style);
    }
    _patchFinishDraw();
    _patchRender();
    _patchPanel();
    _patchKeyboardShortcuts();
    _injectToolbarButtons();

    // Extend panel.js's _labelForTool equivalent
    if (typeof Panel !== 'undefined' && Panel._extendIconMap) {
      Panel._extendIconMap({
        line:    'minus',
        arrow:   'move-right',
        polygon: 'triangle',
        star:    'star',
        slice:   'scissors',
      });
    }
  }

  // Auto-init — runs after all other modules since it's last in JS_FILES
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return {
    init,
    renderLine,
    renderPolygon,
    renderSlice,
    buildLinePanel,
    buildPolygonPanel,
    buildSlicePanel,
    exportSlice,
    polygonPath,
    starPath,
    DEFAULTS,
  };

})();