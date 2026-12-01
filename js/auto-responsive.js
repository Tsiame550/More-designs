/**
 * auto-responsive.js — Derives tablet / mobile layout from the desktop artboard.
 *
 * Freeform (hand-drawn) designs have no flow: every element is absolutely
 * positioned against the desktop frame. Switching breakpoint used to only
 * resize the artboard, leaving the user to re-place every element by hand.
 * This module computes that layout instead.
 *
 * Pipeline (pure, no DOM writes):
 *   1. Cluster  — elements that visually overlap become one unit, so a caption
 *                 sitting on a hero image never gets separated from it.
 *                 A cluster whose bottom-most member covers it acts as a
 *                 container: its inner units are re-flowed recursively.
 *   2. Row      — units on the same horizontal band form a row.
 *   3. Fit      — per row: keep side by side, wrap to a 2-up grid, or stack,
 *                 depending on how narrow the columns would get.
 *   4. Flow     — rows are stacked top-down, so text that reflows taller
 *                 pushes later rows instead of overlapping them.
 *
 * Output is a patch map { elementId: { x, y, width, height, fontSize?, … } }
 * that CanvasFeatures merges *under* the user's manual breakpoint overrides.
 */
const AutoResponsive = (/** Initialize the auto responsive module in its private scope. */ () => {
  'use strict';

  const CFG = {
    clusterOverlap:   0.35,  // intersection ÷ smaller area → same unit
    containerCover:   0.72,  // member covering this much of the cluster is its background
    fullBleed:        0.90,  // width ÷ design width → spans the artboard edge to edge
    rowOverlap:       0.50,  // vertical overlap ÷ shorter unit → same row
    minColumnWidth:   240,   // thinner than this once scaled → row stacks
    stackBelowWidth:  600,   // artboards this narrow always stack multi-unit rows
    gridMinWidth:     620,   // wide enough to wrap equal columns 2-up
    gridSimilarity:   1.35,  // max ÷ min column width to qualify as "equal"
    promoteFrac:      0.22,  // block this wide (÷ design span) fills the column
    smallScaleFloor:  0.55,  // narrow blocks never shrink past this
    controlMaxHeight: 96,    // shorter than this and not text → a control, not a block
    padCapFrac:       0.10,  // container padding ÷ its width, so slack never eats mobile
    padCapMin:        12,
    padCapMaxY:       64,
    minGap:           0,
    maxGap:           72,
    fontFloor:        16,    // px — body copy stays readable on mobile
    fontDamp:         0.45,  // exponent: headings shrink, body barely moves
    minContainerH:    64,
    minControlH:      44,
    maxDepth:         4,
  };

  /** Clamp v and lo and hi. Returns the result of Math.min. */
  function _clamp(v, lo, hi) { return Math.min(Math.max(v, lo), hi); }

  // ── Text measurement ──────────────────────────────────────────────
  // Real glyph widths when a 2D context exists, table-free estimate in Node.
  let _ctx2d, _ctxTried = false;

  /** Measure text. */
  function _measureText(text, el, fontSize) {
    if (!_ctxTried) {
      _ctxTried = true;
      try {
        const c = typeof document !== 'undefined' && document.createElement('canvas');
        _ctx2d = c && c.getContext ? c.getContext('2d') : null;
      } catch (e) { _ctx2d = null; }
    }
    const tracking = (+el.letterSpacing || 0) * text.length;
    if (_ctx2d) {
      _ctx2d.font = (el.italic ? 'italic ' : '') + (el.fontWeight || 400) + ' ' +
                    fontSize + 'px ' + (el.fontFamily || 'Inter, system-ui');
      return _ctx2d.measureText(text).width + tracking;
    }
    const perChar = ((+el.fontWeight || 400) >= 600 ? 0.56 : 0.52) * fontSize;
    return text.length * perChar + tracking;
  }

  /** Check whether text. */
  function _hasText(el) {
    return !!(el && typeof el.text === 'string' && el.text.trim());
  }

  /** Height needed for el.text at the given box width and font size. */
  function textHeight(el, width, fontSize) {
    if (!_hasText(el) || !(fontSize > 0)) return 0;
    const raw = +el.lineHeight || 1.5;
    const lh  = raw > 4 ? raw / fontSize : raw;      // px line-height vs multiplier
    const pad = +el.padding || 0;
    const avail = Math.max(8, width - pad * 2);
    let lines = 0;
    String(el.text).split('\n').forEach(/** Update lines from String.split. */ para => {
      if (!para) { lines += 1; return; }
      lines += Math.max(1, Math.ceil(_measureText(para, el, fontSize) / avail));
    });
    return Math.ceil(lines * fontSize * lh + pad * 2);
  }

  /**
   * Dampened type scale. Headings shrink with the artboard; body copy holds
   * its size so mobile never ends up with 9px paragraphs.
   */
  function scaleFont(fontSize, k) {
    const base = +fontSize || 0;
    if (!base || !(k > 0) || k >= 1) return base;
    const floor = Math.min(base, CFG.fontFloor);
    return Math.max(floor, Math.round(base * Math.pow(k, CFG.fontDamp)));
  }

  // ── Element collection ────────────────────────────────────────────

  /** Compute items. Returns out. */
  function _items(elements, layerOrder) {
    const ids = (layerOrder && layerOrder.length) ? layerOrder : Object.keys(elements || {});
    const out = [];
    ids.forEach(/** Collect this entry in out. */ (id, z) => {
      const el = elements[id];
      if (!el || el._groupChild || el._isMain || el.visible === false) return;
      const w = +el.width, h = +el.height;
      if (!(w > 0) || !(h > 0)) return;
      out.push({ id, el, z, x: +el.x || 0, y: +el.y || 0, w, h });
    });
    return out;
  }

  /** Compute overlap ratio. */
  function _overlapRatio(a, b) {
    const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ix <= 0 || iy <= 0) return 0;
    return (ix * iy) / Math.max(1, Math.min(a.w * a.h, b.w * b.h));
  }

  /** Union-find over overlapping rects, swept in y so typical pages stay ~linear. */
  function _clusters(items) {
    const parent = items.map(/** Reuse i. */ (_, i) => i);
    const find = /** Find i. Returns i. */ i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const union = /** Compute union. */ (a, b) => { a = find(a); b = find(b); if (a !== b) parent[b] = a; };

    const order = items.map(/** Reuse i. */ (_, i) => i).sort(/** Compare items.a.y with items.b.y. */ (a, b) => items[a].y - items[b].y);
    for (let oi = 0; oi < order.length; oi++) {
      const A = items[order[oi]];
      for (let oj = oi + 1; oj < order.length; oj++) {
        const B = items[order[oj]];
        if (B.y >= A.y + A.h) break;   // y-sorted: nothing after this overlaps A
        if (_overlapRatio(A, B) >= CFG.clusterOverlap) union(order[oi], order[oj]);
      }
    }

    const groups = new Map();
    items.forEach(/** Apply find to this entry. */ (it, i) => {
      const root = find(i);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(it);
    });
    return Array.from(groups.values());
  }

  /** Compute bbox. Returns an object containing x, y, w, h. */
  function _bbox(list) {
    let x = Infinity, y = Infinity, r = -Infinity, b = -Infinity;
    list.forEach(/** Update x, y, r from list. */ it => {
      x = Math.min(x, it.x); y = Math.min(y, it.y);
      r = Math.max(r, it.x + it.w); b = Math.max(b, it.y + it.h);
    });
    return { x, y, w: Math.max(1, r - x), h: Math.max(1, b - y) };
  }

  /** Nested frame/group children → absolute items so they reflow, not just scale. */
  function _childItems(parent) {
    const kids = (parent.el && parent.el.children) || [];
    const out = [];
    kids.forEach(/** Collect this entry in out. */ (c, z) => {
      if (!c || c.visible === false) return;
      const w = +c.width, h = +c.height;
      if (!(w > 0) || !(h > 0)) return;
      out.push({
        id: c.id || (parent.id + '__c' + z),
        el: c,
        z,
        x: parent.x + (+c.x || 0),
        y: parent.y + (+c.y || 0),
        w,
        h,
      });
    });
    return out;
  }

  /** Compute container unit. Returns an object containing kind, nested, item, inner, pad, x. */
  function _containerUnit(bg, innerItems, depth, nested) {
    const ib = _bbox(innerItems);
    return {
      kind: 'container',
      nested: !!nested,
      item: bg,
      inner: _units(innerItems, depth + 1),
      pad: {
        l: Math.max(0, ib.x - bg.x),
        t: Math.max(0, ib.y - bg.y),
        r: Math.max(0, (bg.x + bg.w) - (ib.x + ib.w)),
        b: Math.max(0, (bg.y + bg.h) - (ib.y + ib.h)),
      },
      x: bg.x, y: bg.y, w: bg.w, h: bg.h,
    };
  }

  /**
   * Turn clusters into layout units:
   *   single    — one element
   *   container — a background member (or frame with children) re-flowed inside
   *   rigid     — overlapping shapes with no clear background: scale as one
   */
  function _units(items, depth) {
    return _clusters(items).map(/** Build a result with kind, members, x, y, w, h. */ members => {
      if (members.length === 1) {
        const it = members[0];
        const nested = (depth < CFG.maxDepth) ? _childItems(it) : [];
        if (nested.length) return _containerUnit(it, nested, depth, true);
        return {
          kind: 'single', item: it, isText: it.el.type === 'text',
          x: it.x, y: it.y, w: it.w, h: it.h,
        };
      }

      const box = _bbox(members);
      const bg = members
        .slice()
        .sort(/** Compare a.z with b.z. */ (a, b) => a.z - b.z)
        .find(/** Complete members.slice.sort.find. */ m => (m.w * m.h) >= CFG.containerCover * (box.w * box.h));

      const inner = bg ? members.filter(/** Exclude matching m and bg. */ m => m !== bg) : [];
      if (bg && inner.length && depth < CFG.maxDepth) {
        // A page-level image can overlap a frame that already owns text. Reflow
        // both sets together; treating only the sibling as content would scale
        // the frame's children separately and let the image cover their text.
        const nested = _childItems(bg);
        return _containerUnit(bg, [...nested, ...inner], depth, nested.length > 0);
      }
      return { kind: 'rigid', members, x: box.x, y: box.y, w: box.w, h: box.h };
    });
  }

  // ── Rows ──────────────────────────────────────────────────────────

  /** Compute rows. Returns rows. */
  function _rows(units, designWidth) {
    const sorted = units.slice().sort(/** Compare a.y with b.y or compare a.x with b.x. */ (a, b) => (a.y - b.y) || (a.x - b.x));
    const rows = [];
    sorted.forEach(/** Update row.y, row.h from sorted. */ u => {
      const full = u.w >= designWidth * CFG.fullBleed;
      const row  = rows[rows.length - 1];
      if (row && !full && !row.full) {
        const overlap = Math.min(row.y + row.h, u.y + u.h) - Math.max(row.y, u.y);
        if (overlap > 0 && overlap >= CFG.rowOverlap * Math.min(row.h, u.h)) {
          const bottom = Math.max(row.y + row.h, u.y + u.h);
          row.y = Math.min(row.y, u.y);
          row.h = bottom - row.y;
          row.units.push(u);
          return;
        }
      }
      rows.push({ y: u.y, h: u.h, full, units: [u] });
    });
    return rows;
  }

  /** Compute similar widths. */
  function _similarWidths(units) {
    let min = Infinity, max = 0;
    units.forEach(/** Update min, max from units. */ u => { min = Math.min(min, u.w); max = Math.max(max, u.w); });
    return max / Math.max(1, min) <= CFG.gridSimilarity;
  }

  // ── Placement ─────────────────────────────────────────────────────

  /** Compute layout. */
  function _layout(units, ctx) {
    const rows = _rows(units, ctx.designSpan + ctx.designLeft);
    let cursor = ctx.originY;
    let prevBase = null;

    rows.forEach(/** Update cursor, prevBase from rows. */ row => {
      if (prevBase !== null) {
        cursor += _clamp(Math.round(Math.max(0, row.y - prevBase) * ctx.scale), CFG.minGap, CFG.maxGap);
      }
      cursor += _placeRow(row, cursor, ctx);
      prevBase = row.y + row.h;
    });
    return cursor - ctx.originY;
  }

  /** Compute place row. Returns the result of _placeInline. */
  function _placeRow(row, y, ctx) {
    const n = row.units.length;
    if (n > 1) {
      const tooThin = row.units.some(/** Complete row.units.some. */ u => u.w * ctx.scale < CFG.minColumnWidth);
      if (ctx.availWidth < CFG.stackBelowWidth || tooThin) {
        if (n >= 3 && ctx.availWidth >= CFG.gridMinWidth && _similarWidths(row.units)) {
          return _placeGrid(row, y, ctx);
        }
        return _placeStack(row, y, ctx);
      }
    }
    return _placeInline(row, y, ctx);
  }

  /** Side by side: relative offsets preserved, uniformly scaled. */
  function _placeInline(row, y, ctx) {
    // A row holding one unit has room to grow, so lone buttons and cards keep
    // a usable size instead of shrinking with the artboard.
    const alone = row.units.length === 1;
    let bottom = y;
    row.units.forEach(/** Update x, bottom from row.units. */ u => {
      const box = _fullBleed(u, ctx);
      const w = box ? box.w : _fitWidth(u, ctx, alone);
      let x = box ? box.x : ctx.originX + (u.x - ctx.designLeft) * ctx.scale;
      if (!box) x = _clamp(x, ctx.originX, ctx.originX + ctx.availWidth - w);
      const top = y + (u.y - row.y) * ctx.scale;
      bottom = Math.max(bottom, top + _emit(u, x, top, w / u.w, ctx));
    });
    return bottom - y;
  }

  /** One per line, in reading order. */
  function _placeStack(row, y, ctx) {
    const ordered = row.units.slice().sort(/** Compare a.x with b.x or compare a.y with b.y. */ (a, b) => (a.x - b.x) || (a.y - b.y));
    const gap = ctx.availWidth < 480 ? 14 : 20;
    let cursor = y;
    ordered.forEach(/** Update cursor from ordered. */ (u, i) => {
      if (i) cursor += gap;
      const box = _stackBox(u, ctx);
      cursor += _emit(u, box.x, cursor, box.w / u.w, ctx);
    });
    return cursor - y;
  }

  /** Equal columns wrapped 2-up — keeps tablet card grids from going one-up. */
  function _placeGrid(row, y, ctx) {
    const ordered = row.units.slice().sort(/** Compare a.x with b.x or compare a.y with b.y. */ (a, b) => (a.x - b.x) || (a.y - b.y));
    const gap  = ctx.availWidth < 700 ? 16 : 24;
    const colW = Math.floor((ctx.availWidth - gap) / 2);
    let cursor = y, lineH = 0;
    ordered.forEach(/** Update cursor, lineH from ordered. */ (u, i) => {
      const col = i % 2;
      if (col === 0 && i) { cursor += lineH + gap; lineH = 0; }
      const x = ctx.originX + col * (colW + gap);
      lineH = Math.max(lineH, _emit(u, x, cursor, colW / u.w, ctx));
    });
    return cursor + lineH - y;
  }

  /** Compute full bleed. Returns an object containing x, w. */
  function _fullBleed(u, ctx) {
    const designWidth = ctx.designLeft + ctx.designSpan;
    if (u.w < designWidth * CFG.fullBleed) return null;
    return { x: ctx.fullBleedX, w: ctx.fullBleedW };
  }

  /**
   * Target width for a unit that has the column to itself: content blocks fill
   * it, small controls fall back to a scale floor so they stay tappable.
   */
  function _fitWidth(u, ctx, allowGrow) {
    const natural = u.w * ctx.scale;
    if (!allowGrow) return Math.min(ctx.availWidth, natural);
    // Buttons, chips and icons keep their drawn size — stretching one across the
    // column is worse than leaving it alone.
    if (!u.isText && u.h < CFG.controlMaxHeight) return Math.min(ctx.availWidth, u.w);
    if (u.w / Math.max(1, ctx.designSpan) >= CFG.promoteFrac) return ctx.availWidth;
    return Math.min(ctx.availWidth, Math.max(natural, u.w * CFG.smallScaleFloor));
  }

  /** Compute stack box. Returns an object containing x, w. */
  function _stackBox(u, ctx) {
    const box = _fullBleed(u, ctx);
    if (box) return box;

    const w = _fitWidth(u, ctx, true);
    const centerFrac = (u.x + u.w / 2 - ctx.designLeft) / Math.max(1, ctx.designSpan);
    const centered = Math.abs(centerFrac - 0.5) < 0.12;
    return { x: centered ? ctx.originX + (ctx.availWidth - w) / 2 : ctx.originX, w };
  }

  // ── Emit ──────────────────────────────────────────────────────────

  /** Writes patches for a unit placed at (x, y) with scale k. Returns its height. */
  function _emit(u, x, y, k, ctx) {
    if (u.kind === 'single') return _emitItem(u.item, x, y, u.item.w * k, k, ctx);

    if (u.kind === 'rigid') {
      let bottom = y;
      u.members.forEach(/** Update bottom from u.members. */ m => {
        const mx = x + (m.x - u.x) * k;
        const my = y + (m.y - u.y) * k;
        bottom = Math.max(bottom, my + _emitItem(m, mx, my, m.w * k, k, ctx));
      });
      return Math.max(Math.round(u.h * k), bottom - y);
    }

    // container
    const bg = u.item;
    const w  = bg.w * k;
    // Slack between the background edge and its content is capped: a hero whose
    // copy only fills the left half must still use the width on mobile.
    const capX = Math.max(CFG.padCapMin, w * CFG.padCapFrac);
    const pl = Math.min(u.pad.l * k, capX), pr = Math.min(u.pad.r * k, capX);
    const pt = Math.min(u.pad.t * k, CFG.padCapMaxY), pb = Math.min(u.pad.b * k, CFG.padCapMaxY);
    const innerAvail = Math.max(40, w - pl - pr);
    const innerSpan  = Math.max(1, bg.w - u.pad.l - u.pad.r);
    const innerH = _layout(u.inner, {
      out:        ctx.out,
      depth:      ctx.depth + 1,
      scale:      innerAvail / innerSpan,
      pageScale:  ctx.pageScale,
      originX:    x + pl,
      originY:    y + pt,
      availWidth: innerAvail,
      designLeft: bg.x + u.pad.l,
      designSpan: innerSpan,
      fullBleedX: x,
      fullBleedW: w,
    });

    const h = Math.max(CFG.minContainerH, Math.round(bg.h * k), Math.ceil(innerH + pt + pb));
    _emitItem(bg, x, y, w, k, ctx, h, { skipChildren: !!u.nested });
    if (u.nested) _attachNestedChildren(bg, ctx.out[bg.id], ctx);
    return h;
  }

  /** Convert inner absolute patches back to parent-relative `children`. */
  function _attachNestedChildren(parentItem, parentPatch, ctx) {
    const kids = parentItem.el && parentItem.el.children;
    if (!kids || !kids.length || !parentPatch) return;
    parentPatch.children = kids.map(/** Reuse out. */ (c, i) => {
      const id = c.id || (parentItem.id + '__c' + i);
      const p = ctx.out[id];
      const out = Object.assign({}, c);
      if (p) {
        out.x = Math.round(p.x - parentPatch.x);
        out.y = Math.round(p.y - parentPatch.y);
        out.width = p.width;
        out.height = p.height;
        if (p.fontSize != null) out.fontSize = p.fontSize;
        if (p.textWrap != null) out.textWrap = p.textWrap;
        if (p.padding != null) out.padding = p.padding;
        if (p.borderRadius != null) out.borderRadius = p.borderRadius;
        if (p.children) out.children = p.children;
        delete ctx.out[id];
      }
      return out;
    });
  }

  /** Photos and animations keep their aspect ratio; boxes never grow taller. */
  const ASPECT_TYPES = { image: 1, video: 1, lottie: 1, svg: 1, icon: 1 };

  /** Compute height factor. Returns the result of Math.min. */
  function _heightFactor(el, k) {
    if (el && /^form-(input|select|button|textarea)$/.test(el.type)) return Math.max(Math.min(k, 1), CFG.minControlH / Math.max(1, +el.height || 1));
    if (ASPECT_TYPES[el && el.type] || (el && el.src)) return k;
    return Math.min(k, 1);
  }

  /** Emit item. Returns height from patch. */
  function _emitItem(it, x, y, w, k, ctx, forcedHeight, opts) {
    const el = it.el;
    const patch = {
      x:     Math.round(x),
      y:     Math.round(y),
      width: Math.max(1, Math.round(w)),
    };
    let h = forcedHeight != null ? forcedHeight : it.h * _heightFactor(el, k);

    if (_hasText(el)) {
      patch.textWrap = true;
      // Type scales with the artboard, not with the element's local stretch, so
      // a promoted block does not end up with oversized copy.
      const fs = scaleFont(el.fontSize, ctx.pageScale);
      if (fs && fs !== el.fontSize) patch.fontSize = fs;
      if (forcedHeight == null) h = Math.max(h, textHeight(el, w, fs || el.fontSize));
    }
    patch.height = Math.max(1, Math.round(h));

    if (+el.padding > 0)      patch.padding      = Math.max(2, Math.round(el.padding * Math.max(k, 0.5)));
    if (+el.borderRadius > 0) patch.borderRadius = Math.max(1, Math.round(el.borderRadius * Math.max(k, 0.6)));
    if (!(opts && opts.skipChildren) && el.children && el.children.length) {
      patch.children = _scaleChildren(el.children, k, ctx.pageScale, 0);
    }

    ctx.out[it.id] = patch;
    return patch.height;
  }

  /** Frames / groups / components carry nested children — scale them with the parent. */
  function _scaleChildren(children, k, pageScale, depth) {
    return children.map(/** Reuse out. */ c => {
      const out = Object.assign({}, c);
      if (typeof c.x      === 'number') out.x      = Math.round(c.x * k);
      if (typeof c.y      === 'number') out.y      = Math.round(c.y * k);
      if (typeof c.width  === 'number') out.width  = Math.max(1, Math.round(c.width * k));
      if (typeof c.height === 'number') out.height = Math.max(1, Math.round(c.height * _heightFactor(c, k)));
      if (+c.fontSize > 0) {
        const fs = scaleFont(c.fontSize, pageScale);
        out.fontSize = fs;
        if (_hasText(c) && typeof out.width === 'number') {
          out.textWrap = true;
          out.height = Math.max(out.height || 1, textHeight(c, out.width, fs));
        }
      }
      if (+c.padding > 0)      out.padding      = Math.max(2, Math.round(c.padding * Math.max(k, 0.5)));
      if (+c.borderRadius > 0) out.borderRadius = Math.max(1, Math.round(c.borderRadius * Math.max(k, 0.6)));
      if (c.children && c.children.length && depth < CFG.maxDepth) {
        out.children = _scaleChildren(c.children, k, pageScale, depth + 1);
      }
      return out;
    });
  }

  // ── Public entry ──────────────────────────────────────────────────

  /**
   * @param {object} input
   *   elements    — id → element map (desktop base geometry)
   *   layerOrder  — paint order; also the reading order fallback
   *   baseWidth   — desktop artboard width (default 1440)
   *   targetWidth — breakpoint artboard width
   * @returns {{ map: object, height: number }}
   */
  function computeLayout(input) {
    const out = {};
    const elements    = (input && input.elements) || {};
    const targetWidth = +((input && input.targetWidth) || 0);
    const baseWidth   = +((input && input.baseWidth) || 1440) || 1440;
    const items = _items(elements, input && input.layerOrder);
    if (!items.length || !(targetWidth > 0)) return { map: out, height: 0 };

    let left = Infinity, right = -Infinity, top = Infinity;
    items.forEach(/** Update left, right, top from items. */ it => {
      left  = Math.min(left, it.x);
      right = Math.max(right, it.x + it.w);
      top   = Math.min(top, it.y);
    });

    // A single element parked far off-canvas must not shrink the whole page.
    const inFrame = items.filter(/** Complete items.filter. */ it => it.x + it.w <= baseWidth + 1).length;
    const designWidth = inFrame >= items.length * 0.9
      ? baseWidth
      : Math.max(baseWidth, Math.min(right, baseWidth * 2));
    if (targetWidth >= designWidth) return { map: out, height: 0 };

    const designLeft = _clamp(Math.max(0, left), 0, designWidth * 0.15);
    const rough = targetWidth / designWidth;
    const pad = _clamp(Math.round(designLeft * rough),
                       targetWidth < 480 ? 16 : 24,
                       Math.max(16, Math.floor(targetWidth * 0.08)));
    const availWidth = Math.max(40, targetWidth - pad * 2);
    const designSpan = Math.max(1, designWidth - designLeft * 2);

    const ctx = {
      out,
      depth:      0,
      scale:      availWidth / designSpan,
      pageScale:  rough,
      originX:    pad,
      originY:    Math.round(Math.max(0, top === Infinity ? 0 : top) * rough),
      availWidth,
      designLeft,
      designSpan,
      fullBleedX: 0,
      fullBleedW: targetWidth,
    };

    const height = _layout(_units(items, 0), ctx);
    return { map: out, height: Math.ceil(ctx.originY + height) };
  }

  return { computeLayout, scaleFont, textHeight, CFG };
})();

if (typeof globalThis !== 'undefined') globalThis.AutoResponsive = AutoResponsive;
if (typeof module !== 'undefined' && module.exports) module.exports = AutoResponsive;
