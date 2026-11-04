/**
 * geometry.js — Vector geometry kernel for more
 *
 * Converts canvas elements to polygons, runs boolean ops (Martinez clipping),
 * and builds SVG path output. Used by boolean.js, export, and plugins.
 *
 * Requires: MartinezClipping global (js/vendor/martinez-bundle.js)
 */

const Geometry = (/** Initialize the geometry module in its private scope. */ function () {
  'use strict';

  const BOOLEAN_TYPES = new Set(['rect', 'ellipse', 'pen', 'svg', 'polygon', 'star', 'frame']);
  const ELLIPSE_SEGMENTS = 48;
  const ARC_SEGMENTS = 8;
  const BEZIER_STEPS = 12;
  const SVG_PATH_SAMPLES = 64;
  /** Default Douglas–Peucker tolerance as a fraction of shape diagonal */
  const SIMPLIFY_DIAG_RATIO = 0.004;
  const SIMPLIFY_MIN_TOL = 0.35;

  const _clip = /** Compute clip. Returns martinez clipping from globalThis. */ () => globalThis.MartinezClipping;

  /** Close ring. Returns points. */
  function _closeRing(points) {
    if (!points.length) return points;
    const first = points[0];
    const last = points[points.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      return points.concat([[first[0], first[1]]]);
    }
    return points;
  }

  /** Compute perp dist sq. */
  function _perpDistSq(p, a, b) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-12) {
      const ex = p[0] - a[0];
      const ey = p[1] - a[1];
      return ex * ex + ey * ey;
    }
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq));
    const px = a[0] + t * dx;
    const py = a[1] + t * dy;
    const ox = p[0] - px;
    const oy = p[1] - py;
    return ox * ox + oy * oy;
  }

  /** Douglas–Peucker polyline simplification (open ring — closing vertex handled separately). */
  function _douglasPeuckerOpen(points, epsilon) {
    if (!points || points.length <= 2) return points ? points.slice() : [];
    const epsSq = epsilon * epsilon;
    let maxDist = 0;
    let index = 0;
    const end = points.length - 1;
    for (let i = 1; i < end; i++) {
      const d = _perpDistSq(points[i], points[0], points[end]);
      if (d > maxDist) { maxDist = d; index = i; }
    }
    if (maxDist > epsSq) {
      const left  = _douglasPeuckerOpen(points.slice(0, index + 1), epsilon);
      const right = _douglasPeuckerOpen(points.slice(index), epsilon);
      return left.slice(0, -1).concat(right);
    }
    return [points[0], points[end]];
  }

  /** Compute simplify ring. Returns the result of _closeRing. */
  function _simplifyRing(ring, tolerance) {
    if (!ring || ring.length < 4) return ring;
    let open = ring.slice();
    const first = open[0];
    const last = open[open.length - 1];
    const closed = open.length > 1 && first[0] === last[0] && first[1] === last[1];
    if (closed) open.pop();
    if (open.length < 3) return ring;
    const simplified = _douglasPeuckerOpen(open, tolerance);
    if (simplified.length < 3) return ring;
    return _closeRing(simplified);
  }

  /** Compute simplify tolerance for bounds. Returns the result of Math.max. */
  function simplifyToleranceForBounds(bounds) {
    if (!bounds) return SIMPLIFY_MIN_TOL;
    const diag = Math.hypot(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY);
    return Math.max(SIMPLIFY_MIN_TOL, diag * SIMPLIFY_DIAG_RATIO);
  }

  /** Compute simplify multipolygon. Returns a derived array. */
  function simplifyMultipolygon(multipoly, tolerance) {
    if (!multipoly || !multipoly.length) return multipoly;
    const tol = tolerance != null ? tolerance : SIMPLIFY_MIN_TOL;
    return multipoly.map(/** Transform the collection into result values. */ poly => poly.map(/** Compute simplify ring. */ ring => _simplifyRing(ring, tol)));
  }

  /** Compute multipolygon has holes. */
  function multipolygonHasHoles(multipoly) {
    return !!(multipoly && multipoly.some(/** Check poly.length against 1. */ poly => poly.length > 1));
  }

  /** Compute pen needs even odd. Returns the result of multipolygonHasHoles. */
  function penNeedsEvenOdd(el) {
    if (!el) return false;
    if (el.penEvenOdd) return true;
    if (el.points && el.points.some(/** Select p.move to. */ p => p.moveTo)) return true;
    const mp = elementToPaths(el);
    return multipolygonHasHoles(mp);
  }

  /** Map local. Returns an array. */
  function _mapLocal(el, lx, ly) {
    const x = el.x + lx;
    const y = el.y + ly;
    if (!el.rotation && !el.flipH && !el.flipV) return [x, y];

    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    let dx = x - cx;
    let dy = y - cy;
    if (el.flipH) dx = -dx;
    if (el.flipV) dy = -dy;
    if (el.rotation) {
      const r = (el.rotation * Math.PI) / 180;
      const cos = Math.cos(r);
      const sin = Math.sin(r);
      const rdx = dx * cos - dy * sin;
      const rdy = dx * sin + dy * cos;
      dx = rdx;
      dy = rdy;
    }
    return [cx + dx, cy + dy];
  }

  /** Compute rect ring. Returns the result of _closeRing. */
  function _rectRing(el) {
    const w = el.width || 0;
    const h = el.height || 0;
    const r = Math.min(el.borderRadius || 0, w / 2, h / 2);

    if (r <= 0.5) {
      return _closeRing([
        _mapLocal(el, 0, 0),
        _mapLocal(el, w, 0),
        _mapLocal(el, w, h),
        _mapLocal(el, 0, h),
      ]);
    }

    const pts = [];
    const corners = [
      { cx: r,     cy: r,     a0: Math.PI,     a1: Math.PI * 1.5 },
      { cx: w - r, cy: r,     a0: Math.PI * 1.5, a1: Math.PI * 2 },
      { cx: w - r, cy: h - r, a0: 0,            a1: Math.PI * 0.5 },
      { cx: r,     cy: h - r, a0: Math.PI * 0.5, a1: Math.PI },
    ];

    corners.forEach(/** Update s from corners. */ (c, i) => {
      const steps = ARC_SEGMENTS;
      for (let s = 0; s <= steps; s++) {
        if (s === 0 && i > 0) continue;
        const a = c.a0 + ((c.a1 - c.a0) * s) / steps;
        pts.push(_mapLocal(el, c.cx + r * Math.cos(a), c.cy + r * Math.sin(a)));
      }
    });

    return _closeRing(pts);
  }

  /** Compute ellipse ring. Returns the result of _closeRing. */
  function _ellipseRing(el) {
    const w = el.width || 0;
    const h = el.height || 0;
    const cx = w / 2;
    const cy = h / 2;
    const rx = w / 2;
    const ry = h / 2;
    const pts = [];
    for (let i = 0; i < ELLIPSE_SEGMENTS; i++) {
      const a = (2 * Math.PI * i) / ELLIPSE_SEGMENTS - Math.PI / 2;
      pts.push(_mapLocal(el, cx + rx * Math.cos(a), cy + ry * Math.sin(a)));
    }
    return _closeRing(pts);
  }

  /** Compute polygon ring. Returns the result of _closeRing. */
  function _polygonRing(el) {
    const w = el.width || 0;
    const h = el.height || 0;
    const cx = w / 2;
    const cy = h / 2;
    const polyR = (Math.min(w, h) / 2) * 0.95;
    const isStar = el.polygonType === 'star' || el.type === 'star';
    const pts = [];

    if (isStar) {
      const n = el.starPoints || 5;
      const innerR = polyR * ((el.innerRadius != null ? el.innerRadius : 40) / 100);
      const startA = -Math.PI / 2;
      for (let i = 0; i < n * 2; i++) {
        const rr = i % 2 === 0 ? polyR : innerR;
        const a = startA + (Math.PI * i) / n;
        pts.push(_mapLocal(el, cx + rr * Math.cos(a), cy + rr * Math.sin(a)));
      }
    } else {
      const sides = el.sides || 3;
      const startA = -Math.PI / 2;
      for (let i = 0; i < sides; i++) {
        const a = startA + (2 * Math.PI * i) / sides;
        pts.push(_mapLocal(el, cx + polyR * Math.cos(a), cy + polyR * Math.sin(a)));
      }
    }

    return _closeRing(pts);
  }

  /** Compute bezier point. Returns an array. */
  function _bezierPoint(p0, p1, p2, p3, t) {
    const u = 1 - t;
    return [
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ];
  }

  /** Compute sample pen subpath local. Returns pts. */
  function _samplePenSubpathLocal(points) {
    const pts = [];
    points.forEach(/** Update s from points. */ (p, i) => {
      if (i === 0) {
        pts.push([p.x, p.y]);
        return;
      }
      const prev = points[i - 1];
      const p0 = [prev.x, prev.y];
      const p3 = [p.x, p.y];
      const cp1 = [
        (prev.cpOut && prev.cpOut.x != null) ? prev.cpOut.x : prev.x,
        (prev.cpOut && prev.cpOut.y != null) ? prev.cpOut.y : prev.y,
      ];
      const cp2 = [
        (p.cpIn && p.cpIn.x != null) ? p.cpIn.x : p.x,
        (p.cpIn && p.cpIn.y != null) ? p.cpIn.y : p.y,
      ];
      const isLine = cp1[0] === p0[0] && cp1[1] === p0[1] && cp2[0] === p3[0] && cp2[1] === p3[1];
      if (isLine) {
        pts.push([p.x, p.y]);
      } else {
        for (let s = 1; s <= BEZIER_STEPS; s++) {
          const t = s / BEZIER_STEPS;
          pts.push(_bezierPoint(p0, cp1, cp2, p3, t));
        }
      }
    });
    return pts;
  }

  /** Compute pen rings. Returns the value selected by the condition. */
  function _penRings(el) {
    if (!el.points || el.points.length < 2 || !el.penClosed) return null;
    const subpaths = [];
    let current = [];

    el.points.forEach(/** Update current from el.points. */ p => {
      if (p.moveTo && current.length) {
        subpaths.push(current);
        current = [];
      }
      current.push(p);
    });
    if (current.length) subpaths.push(current);

    const rings = subpaths
      .map(/** Close ring. */ pts => _closeRing(_samplePenSubpathLocal(pts).map(/** Map local. */ ([lx, ly]) => _mapLocal(el, lx, ly))))
      .filter(/** Check ring.length against 3. */ ring => ring.length >= 3);
    return rings.length ? rings : null;
  }

  /** Compute pen to multipolygon. Returns a derived array. */
  function _penToMultipolygon(el) {
    const rings = _penRings(el);
    if (!rings) return null;
    if (el.penEvenOdd) return [rings];
    return rings.map(/** Build a result tuple. */ ring => [ring]);
  }

  /** Build SVG path `d` for a pen element (supports compound paths via point.moveTo). */
  function buildPenPathD(points, penClosed, penEvenOdd) {
    if (!points || points.length < 2) return '';
    let d = '';
    points.forEach(/** Update d from points. */ (p, i) => {
      if (i === 0 || p.moveTo) {
        if (i > 0 && penClosed) d += ' Z';
        d += `${i === 0 ? 'M' : ' M'}${p.x},${p.y}`;
      } else {
        const prev = points[i - 1];
        const cp1x = (prev.cpOut && prev.cpOut.x != null) ? prev.cpOut.x : prev.x;
        const cp1y = (prev.cpOut && prev.cpOut.y != null) ? prev.cpOut.y : prev.y;
        const cp2x = (p.cpIn && p.cpIn.x != null) ? p.cpIn.x : p.x;
        const cp2y = (p.cpIn && p.cpIn.y != null) ? p.cpIn.y : p.y;
        if (cp1x === prev.x && cp1y === prev.y && cp2x === p.x && cp2y === p.y) {
          d += ` L${p.x},${p.y}`;
        } else {
          d += ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${p.x},${p.y}`;
        }
      }
    });
    if (penClosed) d += ' Z';
    return d;
  }

  /** Compute path d to rings. Returns the value selected by the condition. */
  function _pathDToRings(d, vb, scaleX, scaleY, el) {
    if (!d || /[CQTAcqta]/.test(d)) return null;
    const vb0 = vb[0] || 0;
    const vb1 = vb[1] || 0;
    const rings = [];
    let current = [];
    const parts = d.trim().split(/(?=[MLZ])/i);

    const _pushVerts = /** Push verts. */ (nums, closeBefore) => {
      for (let i = 0; i + 1 < nums.length; i += 2) {
        if (i > 0 && closeBefore) closeBefore = false;
        if (i === 0 && closeBefore && current.length >= 3) {
          rings.push(_closeRing(current));
          current = [];
        }
        current.push(_mapLocal(el, (nums[i] - vb0) * scaleX, (nums[i + 1] - vb1) * scaleY));
      }
    };

    parts.forEach(/** Update current from parts. */ part => {
      const cmd = part[0]?.toUpperCase();
      if (cmd === 'Z') {
        if (current.length >= 3) rings.push(_closeRing(current));
        current = [];
        return;
      }
      const nums = part.slice(1).trim().split(/[\s,]+/).map(Number).filter(/** Exclude number.is na n. */ n => !Number.isNaN(n));
      if (cmd === 'M') _pushVerts(nums, true);
      else if (cmd === 'L') _pushVerts(nums, false);
    });
    if (current.length >= 3) rings.push(_closeRing(current));
    return rings.length ? rings : null;
  }

  /** Parse simple path d ring. Returns from rings. */
  function _parseSimplePathDRing(d, vb, scaleX, scaleY, el) {
    const rings = _pathDToRings(d, vb, scaleX, scaleY, el);
    if (!rings || rings.length !== 1) return null;
    return rings[0];
  }

  /** Compute rings from path d. */
  function _ringsFromPathD(d, vb, scaleX, scaleY, el) {
    const parsed = _pathDToRings(d, vb, scaleX, scaleY, el);
    if (parsed) return parsed;

    if (typeof document === 'undefined') return null;
    try {
      const temp = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      temp.setAttribute('d', d);
      const len = temp.getTotalLength();
      if (!len) return null;
      const pts = [];
      for (let i = 0; i <= SVG_PATH_SAMPLES; i++) {
        const p = temp.getPointAtLength((len * i) / SVG_PATH_SAMPLES);
        const lx = (p.x - (vb[0] || 0)) * scaleX;
        const ly = (p.y - (vb[1] || 0)) * scaleY;
        pts.push(_mapLocal(el, lx, ly));
      }
      return [_closeRing(pts)];
    } catch {
      return null;
    }
  }

  /** Compute svg to multipolygon. */
  function _svgToMultipolygon(el) {
    if (!el.svgContent) return null;
    try {
      let vb = [0, 0, el.width || 1, el.height || 1];
      const pathEntries = [];

      if (typeof DOMParser !== 'undefined') {
        const doc = new DOMParser().parseFromString(el.svgContent, 'image/svg+xml');
        const svgEl = doc.querySelector('svg');
        const vbAttr = svgEl?.getAttribute('viewBox');
        if (vbAttr) vb = vbAttr.split(/[\s,]+/).map(Number);
        doc.querySelectorAll('path').forEach(/** Apply pathEl.getAttribute and toLowerCase to this entry. */ pathEl => {
          const d = pathEl.getAttribute('d');
          if (!d) return;
          const rule = (pathEl.getAttribute('fill-rule') || '').toLowerCase();
          pathEntries.push({ d, evenodd: rule === 'evenodd' });
        });
      } else {
        const vbMatch = el.svgContent.match(/viewBox=["']([^"']+)["']/i);
        if (vbMatch) vb = vbMatch[1].split(/[\s,]+/).map(Number);
        const re = /<path([^>]*)\sd=["']([^"']+)["']/gi;
        let m;
        while ((m = re.exec(el.svgContent)) !== null) {
          const attrs = m[1];
          const evenodd = /fill-rule=["']evenodd["']/i.test(attrs);
          pathEntries.push({ d: m[2], evenodd });
        }
      }

      if (!pathEntries.length) return null;

      const vbW = vb[2] || el.width || 1;
      const vbH = vb[3] || el.height || 1;
      const scaleX = (el.width || vbW) / vbW;
      const scaleY = (el.height || vbH) / vbH;
      const polygons = [];

      pathEntries.forEach(/** Apply _ringsFromPathD to this entry. */ ({ d, evenodd }) => {
        const rings = _ringsFromPathD(d, vb, scaleX, scaleY, el);
        if (!rings || !rings.length) return;
        if (evenodd || rings.length > 1) polygons.push(rings);
        else rings.forEach(/** Collect this entry in polygons. */ ring => polygons.push([ring]));
      });

      return polygons.length ? polygons : null;
    } catch {
      return null;
    }
  }

  /** @returns {number[][][]|null} Martinez multipolygon for one element */
  function elementToPaths(el) {
    if (!el || !BOOLEAN_TYPES.has(el.type)) return null;

    let rings = null;
    switch (el.type) {
      case 'rect':
      case 'frame':
        rings = [_rectRing(el)];
        break;
      case 'ellipse':
        rings = [_ellipseRing(el)];
        break;
      case 'polygon':
      case 'star':
        rings = [_polygonRing(el)];
        break;
      case 'pen':
        return _penToMultipolygon(el);
      case 'svg':
        return _svgToMultipolygon(el);
      default:
        return null;
    }

    if (!rings || !rings.length) return null;
    return rings.map(/** Build a result tuple. */ ring => [ring]);
  }

  /** Compute paths bounds. Returns an object containing minX, minY, maxX, maxY. */
  function pathsBounds(multipoly) {
    if (!multipoly || !multipoly.length) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    multipoly.forEach(/** Visit each entry while preparing paths bounds. */ poly => {
      poly.forEach(/** Visit each entry while preparing paths bounds. */ ring => {
        ring.forEach(/** Update minX, minY, maxX from ring. */ ([x, y]) => {
          minX = Math.min(minX, x);
          minY = Math.min(minY, y);
          maxX = Math.max(maxX, x);
          maxY = Math.max(maxY, y);
        });
      });
    });
    if (!isFinite(minX)) return null;
    return { minX, minY, maxX, maxY };
  }

  /** Normalize multipoly. Returns geo. */
  function _normalizeMultipoly(geo) {
    if (!geo) return null;
    if (!geo.length) return null;
    if (typeof geo[0][0][0] === 'number') return [geo];
    return geo;
  }

  /** Compute boolean op. Returns the result of clip.xor. */
  function booleanOp(geoA, geoB, operation) {
    const clip = _clip();
    if (!clip) throw new Error('MartinezClipping not loaded');
    const a = _normalizeMultipoly(geoA);
    const b = _normalizeMultipoly(geoB);
    if (!a && !b) return null;
    if (!a) return null;
    if (!b) return a;

    switch (operation) {
      case 'union':     return clip.union(a, b);
      case 'intersect': return clip.intersection(a, b);
      case 'subtract':  return clip.diff(a, b);
      case 'exclude':   return clip.xor(a, b);
      default:
        throw new Error(`Unknown boolean op: ${operation}`);
    }
  }

  /**
   * Run a boolean op across ordered elements (bottom → top layer).
   * Subtract: base minus each shape above.
   */
  function booleanElements(elements, operation) {
    if (!elements || elements.length < 2) return null;

    let acc = elementToPaths(elements[0]);
    if (!acc) return null;

    for (let i = 1; i < elements.length; i++) {
      const next = elementToPaths(elements[i]);
      if (!next) continue;
      acc = booleanOp(acc, next, operation);
      if (!acc || !acc.length) return null;
    }

    return acc;
  }

  /** Compute multipolygon to path d. Returns d. */
  function multipolygonToPathD(multipoly, originX, originY) {
    if (!multipoly || !multipoly.length) return '';
    const ox = originX || 0;
    const oy = originY || 0;
    let d = '';

    multipoly.forEach(/** Visit each entry while preparing multipolygon to path d. */ poly => {
      poly.forEach(/** Update d from poly. */ ring => {
        if (!ring || ring.length < 3) return;
        d += `M${(ring[0][0] - ox).toFixed(2)},${(ring[0][1] - oy).toFixed(2)}`;
        for (let i = 1; i < ring.length; i++) {
          d += ` L${(ring[i][0] - ox).toFixed(2)},${(ring[i][1] - oy).toFixed(2)}`;
        }
        d += ' Z';
      });
    });

    return d;
  }

  /** Compute multipolygon to pen. Returns an object containing x, y, width, height, points, penClosed. */
  function multipolygonToPen(multipoly, fill, bounds, opts = {}) {
    if (!multipoly || !multipoly.length || !bounds) return null;

    if (opts.simplify !== false) {
      const tol = opts.tolerance != null ? opts.tolerance : simplifyToleranceForBounds(bounds);
      multipoly = simplifyMultipolygon(multipoly, tol);
    }

    const ox = Math.floor(bounds.minX);
    const oy = Math.floor(bounds.minY);
    const bw = Math.max(1, Math.ceil(bounds.maxX) - ox);
    const bh = Math.max(1, Math.ceil(bounds.maxY) - oy);
    const points = [];
    let totalRings = 0;
    const hasHoles = multipolygonHasHoles(multipoly);

    multipoly.forEach(/** Visit each entry while preparing multipolygon to pen. */ (poly, pi) => {
      poly.forEach(/** Update totalRings from poly. */ (ring, ri) => {
        if (!ring || ring.length < 3) return;
        totalRings++;
        let verts = ring.slice();
        const first = verts[0];
        const last = verts[verts.length - 1];
        if (verts.length > 1 && first[0] === last[0] && first[1] === last[1]) verts.pop();

        verts.forEach(/** Update pt.moveTo from verts. */ ([x, y], vi) => {
          const pt = { x: +(x - ox).toFixed(2), y: +(y - oy).toFixed(2) };
          if (points.length > 0 && vi === 0 && (pi > 0 || ri > 0)) pt.moveTo = true;
          points.push(pt);
        });
      });
    });

    if (points.length < 3) return null;

    return {
      x: ox,
      y: oy,
      width: bw,
      height: bh,
      points,
      penClosed: true,
      penEvenOdd: hasHoles,
      penFill: fill || '#374151',
      borderWidth: 0,
      fill: fill || '#374151',
    };
  }

  /** Compute multipolygon to svg. Returns an object containing x, y, width, height, svgContent. */
  function multipolygonToSvg(multipoly, fill, bounds) {
    if (!multipoly || !multipoly.length || !bounds) return null;
    const ox = Math.floor(bounds.minX);
    const oy = Math.floor(bounds.minY);
    const bw = Math.ceil(bounds.maxX) - ox;
    const bh = Math.ceil(bounds.maxY) - oy;
    const d = multipolygonToPathD(multipoly, ox, oy);
    if (!d) return null;

    const safeFill = (fill || '#374151').replace(/"/g, "'");
    return {
      x: ox,
      y: oy,
      width: Math.max(1, bw),
      height: Math.max(1, bh),
      svgContent: `<svg xmlns="http://www.w3.org/2000/svg" width="${bw}" height="${bh}" viewBox="0 0 ${bw} ${bh}">
  <path d="${d}" fill="${safeFill}" fill-rule="evenodd" stroke="none"/>
</svg>`,
    };
  }

  /** Resolve color. Returns c. */
  function _resolveColor(c) {
    if (!c || c === 'none' || c === 'transparent') return null;
    if (typeof c === 'string' && c.startsWith('--')) {
      try {
        return getComputedStyle(document.documentElement).getPropertyValue(c).trim() || null;
      } catch {
        return null;
      }
    }
    return c;
  }

  /** Resolve fill. */
  function resolveFill(elements) {
    for (const el of elements) {
      const fill = _resolveColor(el.fill);
      if (fill) return fill;
      const penFill = _resolveColor(el.penFill);
      if (penFill) return penFill;
      if (el.svgContent) {
        const m = el.svgContent.match(/fill="([^"]+)"/);
        if (m) {
          const svgFill = _resolveColor(m[1]);
          if (svgFill) return svgFill;
        }
      }
    }
    return null;
  }

  /** Shift multipolygon from canvas space to coordinates relative to (ox, oy). */
  function pathsToLocal(multipoly, ox, oy) {
    if (!multipoly) return null;
    return multipoly.map(/** Transform the collection into result values. */ poly =>
      poly.map(/** Transform the collection into result values. */ ring => ring.map(/** Build a result tuple. */ ([x, y]) => [x - ox, y - oy]))
    );
  }

  /** Lucide / stroke icons must not be resampled into filled closed rings. */
  function svgLooksStrokeIcon(el) {
    const raw = String((el && el.svgContent) || '');
    if (!raw) return false;
    if (/stroke=["']none["']/i.test(raw) && /fill=["'](?!none)[^"']+["']/i.test(raw)) return false;
    if (/stroke=["']currentColor["']/i.test(raw)) return true;
    const fillNone = /fill=["']none["']/i.test(raw) || el.fill === 'none' || el.fill === 'transparent';
    const hasStroke = /stroke=/i.test(raw) || !!(el && el.strokeColor);
    return !!(fillNone && hasStroke);
  }

  /**
   * Inline SVG for HTML/code export — same path data the boolean engine uses.
   * Returns null if the element cannot be represented as filled vector paths.
   */
  function elementToExportSvg(el) {
    if (!el) return null;
    if (el.type === 'svg' && el.svgContent && svgLooksStrokeIcon(el)) {
      return el.svgContent;
    }
    const mp = elementToPaths(el);
    if (!mp || !mp.length) {
      if (el.type === 'svg' && el.svgContent) return el.svgContent;
      return null;
    }

    const fill = resolveFill([el]) || _resolveColor(el.fill) || '#374151';
    const ox = el.x || 0;
    const oy = el.y || 0;
    const local = pathsToLocal(mp, ox, oy);
    const w = Math.max(1, el.width || 1);
    const h = Math.max(1, el.height || 1);
    const d = multipolygonToPathD(local, 0, 0);
    if (!d) return el.type === 'svg' ? el.svgContent : null;

    const evenodd = el.type === 'pen' ? penNeedsEvenOdd(el) : multipolygonHasHoles(local);
    const fillRule = evenodd ? 'evenodd' : 'nonzero';
    const safeFill = String(fill).replace(/"/g, "'");
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" fill="none">
  <path d="${d}" fill="${safeFill}" fill-rule="${fillRule}"/>
</svg>`;
  }

  /** True if this element can participate in boolean ops (including re-boolean). */
  function canBoolean(el) {
    if (!el || !BOOLEAN_TYPES.has(el.type)) return false;
    if (el.type === 'line' || el.type === 'arrow') return false;
    return !!elementToPaths(el);
  }

  /** Color the canvas and export should paint a Lucide/stroke icon. */
  function iconPaintColor(el) {
    if (!el) return '#111827';
    const fill = el.fill;
    const fillReal = fill && fill !== 'none' && fill !== 'transparent';
    if (svgLooksStrokeIcon(el)) {
      if (fillReal) return fill;
      return el.strokeColor || el.textColor || el.borderColor || '#111827';
    }
    if (fillReal) return fill;
    return el.strokeColor || el.textColor || '#111827';
  }

  /** Border/stroke width in viewBox units, or null to keep the SVG's own width. */
  function iconStrokeWidth(el) {
    if (!el) return null;
    const explicit = Number(el.strokeWidth != null ? el.strokeWidth : el.borderWidth);
    if (!explicit || explicit <= 0) return null;
    const raw = String(el.svgContent || '');
    const m = raw.match(/viewBox=["']([^"']+)["']/i);
    let vb = 24;
    if (m) {
      const parts = m[1].trim().split(/[\s,]+/).map(Number);
      if (parts.length === 4 && parts[2] > 0) vb = parts[2];
    }
    const box = Math.max(el.width || vb, 1);
    return explicit * vb / box;
  }

  /**
   * SVG markup ready to rasterize: currentColor resolved, box size applied,
   * optional stroke width. Width/height on the root match the element so
   * color and size changes produce a new image.
   */
  function prepareIconSvg(raw, el) {
    let svg = String(raw || '');
    if (!svg) return svg;
    const color = iconPaintColor(el || {});
    const w = (el && el.width) || 24;
    const h = (el && el.height) || 24;
    svg = svg.replace(/currentColor/gi, color);
    const sw = iconStrokeWidth(el);
    svg = svg.replace(/<svg\b([^>]*)>/i, /** Complete svg.replace; run String and test. */ function (_, attrs) {
      let a = String(attrs).replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
      if (!/\sxmlns=/i.test(a)) a += ' xmlns="http://www.w3.org/2000/svg"';
      if (sw != null) {
        if (/\sstroke-width\s*=/i.test(a)) {
          a = a.replace(/\sstroke-width\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/i, ' stroke-width="' + sw + '"');
        } else {
          a += ' stroke-width="' + sw + '"';
        }
      }
      return '<svg' + a + ' width="' + w + '" height="' + h + '">';
    });
    return svg;
  }

  return {
    BOOLEAN_TYPES,
    elementToPaths,
    pathsBounds,
    pathsToLocal,
    booleanOp,
    booleanElements,
    svgLooksStrokeIcon,
    iconPaintColor,
    iconStrokeWidth,
    prepareIconSvg,
    multipolygonToPathD,
    multipolygonToPen,
    multipolygonToSvg,
    simplifyMultipolygon,
    simplifyToleranceForBounds,
    multipolygonHasHoles,
    penNeedsEvenOdd,
    buildPenPathD,
    elementToExportSvg,
    canBoolean,
    resolveFill,
  };
})();

globalThis.Geometry = Geometry;
