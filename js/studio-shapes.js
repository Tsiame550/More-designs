/* studio-shapes.js — Vector shapes for modern magazine layouts */
(/** Initialize the studio shapes module in its private scope. */ function (global) {
  'use strict';

  const SHAPE_TOOLS = [
    { id: 'rect', label: 'Rectangle', icon: '▭' },
    { id: 'ellipse', label: 'Ellipse', icon: '○' },
    { id: 'polygon', label: 'Polygon', icon: '⬡' },
    { id: 'line', label: 'Line', icon: '╱' },
    { id: 'arrow', label: 'Arrow', icon: '→' },
    { id: 'star', label: 'Star', icon: '★' },
    { id: 'pen', label: 'Pen', icon: '✒' },
    { id: 'pencil', label: 'Pencil', icon: '✎' },
    { id: 'bezier', label: 'Bezier', icon: '〰' },
  ];

  const LIBRARY = [
    { id: 'badge-circle', name: 'Circle badge', shapeKind: 'ellipse', width: 120, height: 120, fill: '#000000', stroke: 'transparent' },
    { id: 'pill', name: 'Pill label', shapeKind: 'rect', width: 200, height: 48, borderRadius: 24, fill: '#111827', stroke: 'transparent' },
    { id: 'accent-bar', name: 'Accent bar', shapeKind: 'rect', width: 8, height: 120, borderRadius: 4, fill: '#000000', stroke: 'transparent' },
    { id: 'arrow-right', name: 'Arrow right', shapeKind: 'arrow', width: 160, height: 40, fill: '#374151', stroke: 'transparent' },
    { id: 'hexagon', name: 'Hexagon', shapeKind: 'polygon', width: 100, height: 100, sides: 6, fill: '#E5E7EB', stroke: '#000000', strokeWidth: 2 },
    { id: 'star-burst', name: 'Star burst', shapeKind: 'star', width: 96, height: 96, starPoints: 5, fill: '#FBBF24', stroke: 'transparent' },
    { id: 'quote-ring', name: 'Quote ring', shapeKind: 'ellipse', width: 140, height: 140, fill: 'transparent', stroke: '#000000', strokeWidth: 3 },
    { id: 'divider-wave', name: 'Wave line', shapeKind: 'path', width: 320, height: 48, pathData: 'M0,24 C40,4 80,44 120,24 S200,4 240,24 S300,44 320,24', fill: 'none', stroke: '#9CA3AF', strokeWidth: 2 },
  ];

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** Compute star path. */
  function starPath(cx, cy, outerR, innerR, points) {
    const n = points || 5;
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (Math.PI / 2) * -1 + (i * Math.PI) / n;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ',' + y.toFixed(2);
    }
    return d + 'Z';
  }

  /** Compute polygon path. */
  function polygonPath(cx, cy, r, sides) {
    const n = sides || 6;
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ',' + y.toFixed(2);
    }
    return d + 'Z';
  }

  /** Compute arrow path. */
  function arrowPath(w, h) {
    const tip = w * 0.85;
    const shaft = h * 0.35;
    const cy = h / 2;
    return 'M0,' + (cy - shaft / 2) + ' L' + tip + ',' + (cy - shaft / 2) + ' L' + tip + ',0 L' + w + ',' + cy + ' L' + tip + ',' + h + ' L' + tip + ',' + (cy + shaft / 2) + ' L0,' + (cy + shaft / 2) + ' Z';
  }

  /** Compute line path. */
  function linePath(w, h) {
    return 'M0,' + (h / 2) + ' L' + w + ',' + (h / 2);
  }

  /** Compute points to path. Returns d. */
  function pointsToPath(points, smooth) {
    if (!points || !points.length) return '';
    if (!smooth || points.length < 3) {
      return points.map(/** Complete points.map; run p.x.toFixed and p.y.toFixed. */ function (p, i) {
        return (i === 0 ? 'M' : 'L') + p.x.toFixed(1) + ',' + p.y.toFixed(1);
      }).join(' ');
    }
    let d = 'M' + points[0].x.toFixed(1) + ',' + points[0].y.toFixed(1);
    for (let i = 1; i < points.length - 1; i++) {
      const xc = (points[i].x + points[i + 1].x) / 2;
      const yc = (points[i].y + points[i + 1].y) / 2;
      d += ' Q' + points[i].x.toFixed(1) + ',' + points[i].y.toFixed(1) + ' ' + xc.toFixed(1) + ',' + yc.toFixed(1);
    }
    const last = points[points.length - 1];
    d += ' T' + last.x.toFixed(1) + ',' + last.y.toFixed(1);
    return d;
  }

  /** Normalize shape block. Returns b. */
  function normalizeShapeBlock(b) {
    if (!b || b.type !== 'shape') return b;
    if (!b.shapeKind) b.shapeKind = 'rect';
    if (b.stroke == null) b.stroke = b.shapeKind === 'line' || b.shapeKind === 'path' ? '#374151' : 'transparent';
    if (b.strokeWidth == null) b.strokeWidth = b.shapeKind === 'line' || b.shapeKind === 'path' ? 2 : 0;
    if (b.sides == null) b.sides = 6;
    if (b.starPoints == null) b.starPoints = 5;
    if (b.fill == null) b.fill = '#E5E7EB';
    return b;
  }

  /** Read svg path. */
  function getSvgPath(b) {
    b = normalizeShapeBlock(b);
    const w = b.width || 100;
    const h = b.height || 100;
    if (b.pathData) return b.pathData;
    if (b.shapeKind === 'ellipse') {
      return 'M' + (w / 2) + ',0 A' + (w / 2) + ',' + (h / 2) + ' 0 1,1 ' + (w / 2) + ',' + h + ' A' + (w / 2) + ',' + (h / 2) + ' 0 1,1 ' + (w / 2) + ',0 Z';
    }
    if (b.shapeKind === 'polygon') return polygonPath(w / 2, h / 2, Math.min(w, h) / 2 - 2, b.sides);
    if (b.shapeKind === 'star') return starPath(w / 2, h / 2, Math.min(w, h) / 2 - 2, Math.min(w, h) / 4, b.starPoints);
    if (b.shapeKind === 'arrow') return arrowPath(w, h);
    if (b.shapeKind === 'line') return linePath(w, h);
    if (b.shapeKind === 'path' && b.drawPoints) return pointsToPath(b.drawPoints, !!b.pathSmooth);
    return '';
  }

  /** Render shape svg. */
  function renderShapeSvg(b) {
    b = normalizeShapeBlock(b);
    const w = b.width || 1;
    const h = b.height || 1;
    const gradient = b.gradientFill;
    const validColor = /** Compute valid color. Returns the value selected by the condition. */ value => /^#[\da-f]{6}$/i.test(value || '') ? value : '#7253c9';
    const gradientId = 'sg_' + String(b.id || 'shape').replace(/[^a-z0-9]/gi,'') + (gradient ? validColor(gradient.from).slice(1) + validColor(gradient.to).slice(1) + String(Number(gradient.angle)||0).replace(/[^0-9]/g,'') : '');
    const angle = ((Number(gradient && gradient.angle)||0)-90)*Math.PI/180;
    const dx = Math.cos(angle)*50, dy = Math.sin(angle)*50;
    const defs = gradient ? '<defs><linearGradient id="'+gradientId+'" x1="'+(50-dx)+'%" y1="'+(50-dy)+'%" x2="'+(50+dx)+'%" y2="'+(50+dy)+'%"><stop stop-color="'+validColor(gradient.from)+'"/><stop offset="1" stop-color="'+validColor(gradient.to)+'"/></linearGradient></defs>' : '';
    const fill = b.shapeKind === 'line' ? 'none' : (gradient ? 'url(#'+gradientId+')' : esc(b.fill || '#E5E7EB'));
    const stroke = esc(b.stroke || 'transparent');
    const sw = b.strokeWidth != null ? b.strokeWidth : 0;

    if (b.shapeKind === 'rect') {
      const r = b.borderRadius || 0;
      return '<svg class="shape-svg" width="100%" height="100%" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' +
        defs + '<rect x="0" y="0" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/></svg>';
    }

    const d = getSvgPath(b);
    if (!d) {
      return '<svg class="shape-svg" width="100%" height="100%" viewBox="0 0 ' + w + ' ' + h + '">' + defs + '<rect width="100%" height="100%" fill="' + fill + '"/></svg>';
    }
    return '<svg class="shape-svg" width="100%" height="100%" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' +
      defs + '<path d="' + esc(d) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"' +
      (b.shapeKind === 'line' || (b.shapeKind === 'path' && !b.pathData) ? ' stroke-linecap="round" stroke-linejoin="round" fill="none"' : '') +
      '/></svg>';
  }

  /** Compute bounds from drag. Returns an object containing x, y, width, height. */
  function boundsFromDrag(x1, y1, x2, y2, minSize) {
    const min = minSize || 8;
    let x = Math.min(x1, x2);
    let y = Math.min(y1, y2);
    let w = Math.abs(x2 - x1);
    let h = Math.abs(y2 - y1);
    if (w < min) { w = min; if (x2 < x1) x = x1 - min; }
    if (h < min) { h = min; if (y2 < y1) y = y1 - min; }
    return { x: x, y: y, width: w, height: h };
  }

  /** Create from draw. Returns the result of normalizeShapeBlock. */
  function createFromDraw(tool, x1, y1, x2, y2, opts) {
    opts = opts || {};
    const bounds = boundsFromDrag(x1, y1, x2, y2, tool === 'line' ? 4 : 8);
    const base = {
      type: 'shape',
      shapeKind: tool === 'rect' ? 'rect' : tool,
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      fill: opts.fill || '#E5E7EB',
      stroke: opts.stroke || (tool === 'line' ? '#374151' : 'transparent'),
      strokeWidth: opts.strokeWidth != null ? opts.strokeWidth : (tool === 'line' || tool === 'arrow' ? 0 : 0),
      zIndex: opts.zIndex || 1,
      opacity: 1,
      rotation: 0,
      locked: false,
    };
    if (tool === 'rect') base.borderRadius = opts.borderRadius || 0;
    if (tool === 'polygon') base.sides = opts.sides || 6;
    if (tool === 'star') base.starPoints = opts.starPoints || 5;
    if (tool === 'line') {
      base.height = Math.max(4, bounds.height);
      base.strokeWidth = 2;
      base.fill = 'transparent';
    }
    if (tool === 'arrow') {
      base.fill = opts.fill || '#374151';
      base.stroke = 'transparent';
    }
    if (tool === 'ellipse') base.borderRadius = 0;
    return normalizeShapeBlock(base);
  }

  /** Create from path. Returns the result of normalizeShapeBlock. */
  function createFromPath(tool, points, opts) {
    opts = opts || {};
    if (!points || points.length < 2) return null;
    let minX = points[0].x, minY = points[0].y, maxX = points[0].x, maxY = points[0].y;
    points.forEach(/** Update minX, minY, maxX from points. */ function (p) {
      minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y);
    });
    const pad = 4;
    const rel = points.map(/** Build a result with x, y. */ function (p) {
      return { x: p.x - minX + pad, y: p.y - minY + pad };
    });
    const w = Math.max(16, maxX - minX + pad * 2);
    const h = Math.max(16, maxY - minY + pad * 2);
    const block = {
      type: 'shape',
      shapeKind: 'path',
      x: minX - pad,
      y: minY - pad,
      width: w,
      height: h,
      drawPoints: rel,
      pathSmooth: tool === 'pen',
      fill: 'none',
      stroke: opts.stroke || '#374151',
      strokeWidth: tool === 'pencil' ? 2 : 2,
      zIndex: opts.zIndex || 1,
      opacity: 1,
      rotation: 0,
      locked: false,
    };
    if (tool === 'bezier' && rel.length >= 4) {
      block.pathData = 'M' + rel[0].x + ',' + rel[0].y +
        ' C' + rel[1].x + ',' + rel[1].y + ' ' + rel[2].x + ',' + rel[2].y + ' ' + rel[3].x + ',' + rel[3].y;
      block.fill = 'none';
    }
    return normalizeShapeBlock(block);
  }

  /** Create from library item. Returns the result of normalizeShapeBlock. */
  function createFromLibraryItem(item, x, y, zIndex) {
    if (!item) return null;
    const b = {
      type: 'shape',
      shapeKind: item.shapeKind || 'rect',
      x: x != null ? x : 80,
      y: y != null ? y : 80,
      width: item.width || 120,
      height: item.height || 120,
      fill: item.fill || '#E5E7EB',
      stroke: item.stroke != null ? item.stroke : 'transparent',
      strokeWidth: item.strokeWidth != null ? item.strokeWidth : 0,
      borderRadius: item.borderRadius || 0,
      sides: item.sides,
      starPoints: item.starPoints,
      pathData: item.pathData || null,
      zIndex: zIndex || 1,
      opacity: 1,
      rotation: 0,
      locked: false,
    };
    return normalizeShapeBlock(b);
  }

  /** Compute preview svg. Returns the result of renderShapeSvg. */
  function previewSvg(tool, x1, y1, x2, y2) {
    const b = createFromDraw(tool, x1, y1, x2, y2, { fill: 'rgba(123,31,162,0.15)', stroke: '#000000', strokeWidth: 1 });
    return renderShapeSvg(b);
  }

  /** Check whether path tool. */
  function isPathTool(tool) {
    return tool === 'pen' || tool === 'pencil' || tool === 'bezier';
  }

  /** Check whether drag tool. */
  function isDragTool(tool) {
    return tool && !isPathTool(tool);
  }

  /** Compute accepts text. */
  function acceptsText(b) {
    if (!b || b.type !== 'shape') return false;
    const kind = b.shapeKind || 'rect';
    return kind !== 'line' && kind !== 'path';
  }

  global.StudioShapes = {
    SHAPE_TOOLS: SHAPE_TOOLS,
    LIBRARY: LIBRARY,
    normalizeShapeBlock: normalizeShapeBlock,
    renderShapeSvg: renderShapeSvg,
    createFromDraw: createFromDraw,
    createFromPath: createFromPath,
    createFromLibraryItem: createFromLibraryItem,
    previewSvg: previewSvg,
    isPathTool: isPathTool,
    isDragTool: isDragTool,
    acceptsText: acceptsText,
    pointsToPath: pointsToPath,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.StudioShapes;
})(typeof window !== 'undefined' ? window : globalThis);
