/* Shared Studio layout, production checks, and contextual feature workspace. */
(/** Initialize the studio features module in its private scope. */ function (global) {
  'use strict';
  const clone = /** Clone value. Returns the parsed JSON value. */ value => JSON.parse(JSON.stringify(value));
  const escape = /** Escape text before inserting it into generated markup. Returns the transformed text. */ value => String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const textTypes = new Set(['headline','body','caption','subhead','masthead','deck','kicker','byline','credit','pullquote','sidebar','folio','pagenum','dateline']);
  /** Compute bounds. Returns an object containing x, y, width, height. */
  function bounds(block) {
    const angle = (Number(block.rotation) || 0) * Math.PI / 180;
    const width = Math.abs(block.width * Math.cos(angle)) + Math.abs(block.height * Math.sin(angle));
    const height = Math.abs(block.width * Math.sin(angle)) + Math.abs(block.height * Math.cos(angle));
    return { x: block.x + block.width / 2 - width / 2, y: block.y + block.height / 2 - height / 2, width, height };
  }
  /** Compute selected roots. Returns a derived array. */
  function selectedRoots(page, ids) {
    const set = new Set(ids), byId = new Map(page.blocks.map(/** Build a result tuple. */ block => [block.id, block]));
    return page.blocks.filter(/** Report success. */ block => {
      if (!set.has(block.id)) return false;
      const visited = new Set(); let parent = byId.get(block.parentId);
      while (parent && !visited.has(parent.id)) { if (set.has(parent.id)) return false; visited.add(parent.id); parent = byId.get(parent.parentId); }
      return true;
    });
  }
  /** Compute movable. */
  function movable(page, block) {
    if (!global.StudioLayers) return !block.locked;
    return !StudioLayers.descendants(page, [block.id]).some(/** Select studio layers.layer state.locked. */ child => StudioLayers.layerState(page, child).locked);
  }
  /** Translate page and block and dx and dy. */
  function translate(page, block, dx, dy) {
    const items = global.StudioLayers ? StudioLayers.descendants(page, [block.id]) : [block];
    items.forEach(/** Update item.x, item.y from items. */ item => { item.x += dx; item.y += dy; });
  }
  /** Align page and ids and mode and reference. */
  function align(page, ids, mode, reference) {
    const blocks = selectedRoots(page, ids).filter(/** Compute movable. */ block => movable(page, block));
    if (!blocks.length) return false;
    const boxes = blocks.map(bounds);
    const margin = reference === 'margin' ? Math.max(0, Math.min(Number(page.margin) || 0, page.width / 2, page.height / 2)) : 0;
    const target = reference === 'page' || reference === 'margin' || blocks.length === 1 ? { x: margin, y: margin, width: page.width - 2 * margin, height: page.height - 2 * margin }
      : { x: Math.min(...boxes.map(/** Select b.x. */ b => b.x)), y: Math.min(...boxes.map(/** Select b.y. */ b => b.y)), width: Math.max(...boxes.map(/** Combine b.x and b.width. */ b => b.x + b.width)) - Math.min(...boxes.map(/** Select b.x. */ b => b.x)), height: Math.max(...boxes.map(/** Combine b.y and b.height. */ b => b.y + b.height)) - Math.min(...boxes.map(/** Select b.y. */ b => b.y)) };
    blocks.forEach(/** Update dx, dy from blocks. */ block => {
      const b = bounds(block); let dx = 0, dy = 0;
      if (mode === 'left') dx = target.x - b.x;
      if (mode === 'center') dx = target.x + target.width / 2 - b.x - b.width / 2;
      if (mode === 'right') dx = target.x + target.width - b.x - b.width;
      if (mode === 'top') dy = target.y - b.y;
      if (mode === 'middle') dy = target.y + target.height / 2 - b.y - b.height / 2;
      if (mode === 'bottom') dy = target.y + target.height - b.y - b.height;
      translate(page, block, dx, dy);
    });
    return true;
  }
  /** Distribute page and ids and axis. */
  function distribute(page, ids, axis) {
    const blocks = selectedRoots(page, ids).filter(/** Compute movable. */ block => movable(page, block));
    if (blocks.length < 3) return false;
    const position = axis === 'y' ? 'y' : 'x', size = axis === 'y' ? 'height' : 'width';
    blocks.sort(/** Compare bounds.position with bounds.position. */ (a, b) => bounds(a)[position] - bounds(b)[position]);
    const first = bounds(blocks[0]), last = bounds(blocks[blocks.length - 1]);
    const gap = (last[position] + last[size] - first[position] - blocks.reduce(/** Combine sum and bounds.size. */ (sum, block) => sum + bounds(block)[size], 0)) / (blocks.length - 1);
    let cursor = first[position];
    blocks.forEach(/** Update cursor from blocks. */ block => { const b = bounds(block), delta = cursor - b[position]; translate(page, block, position === 'x' ? delta : 0, position === 'y' ? delta : 0); cursor += b[size] + gap; });
    return true;
  }
  // Measure along a row or column where the artwork overlaps on the other axis.
  function spacing(box, neighbors, axis, marginStart, marginEnd, tolerance) {
    const pos = axis === 'x' ? 'x' : 'y';
    const cross = axis === 'x' ? 'y' : 'x';
    const size = axis === 'x' ? 'width' : 'height';
    const depth = axis === 'x' ? 'height' : 'width';
    const end = item => item[pos] + item[size];
    const middle = box[cross] + box[depth] / 2;
    const row = neighbors.filter(item => item[cross] < box[cross] + box[depth] && item[cross] + item[depth] > box[cross]);
    const preceding = start => row.reduce((best, item) => end(item) <= start && (!best || end(item) > end(best)) ? item : best, null);
    const following = stop => row.reduce((best, item) => item[pos] >= stop && (!best || item[pos] < best[pos]) ? item : best, null);
    const before = preceding(box[pos] + tolerance);
    const after = following(end(box) - tolerance);

    let gaps = [];
    const gap = (start, stop) => ({ axis, start, stop, at: middle });
    let delta = null;
    if (before && after) {
      const target = (end(before) + after[pos] - box[size]) / 2;
      if (target >= end(before)) {
        delta = target - box[pos];
        gaps = [gap(end(before), target), gap(target + box[size], after[pos])];
      }
    } else if (before) {
      const prior = preceding(before[pos]);
      if (prior) {
        const distance = before[pos] - end(prior);
        delta = end(before) + distance - box[pos];
        gaps = [gap(end(prior), before[pos]), gap(end(before), end(before) + distance)];
      }
    } else if (after) {
      const next = following(end(after));
      if (next) {
        const distance = next[pos] - end(after);
        delta = after[pos] - distance - end(box);
        gaps = [gap(after[pos] - distance, after[pos]), gap(end(after), next[pos])];
      }
    }
    const measurements = [
      gap(Math.max(marginStart <= box[pos] ? marginStart : -Infinity, before ? end(before) : -Infinity), box[pos]),
      gap(end(box), Math.min(marginEnd >= end(box) ? marginEnd : Infinity, after ? after[pos] : Infinity)),
    ].filter(item => Number.isFinite(item.start) && Number.isFinite(item.stop) && item.stop > item.start);
    const equal = delta !== null && Math.abs(delta) <= tolerance && gaps[0].stop - gaps[0].start > 0;
    return { delta: equal ? delta : null, gaps: equal ? gaps : [], measurements };
  }

  /** Compute adapt page. Returns output. */
  function adaptPage(page, width, height, mode, { keepLinkedStyles = false } = {}) {
    if (!(width >= 40 && height >= 40 && width <= 8192 && height <= 8192)) throw new Error('Choose a canvas between 40 and 8192 px.');
    const output = clone(page), sx = width / page.width, sy = height / page.height;
    const uniform = Math.min(sx, sy), xScale = mode === 'reflow' ? sx : uniform, yScale = mode === 'reflow' ? sy : uniform;
    const ox = mode === 'reflow' ? 0 : (width - page.width * uniform) / 2, oy = mode === 'reflow' ? 0 : (height - page.height * uniform) / 2;
    output.width = width; output.height = height;
    output.blocks.forEach(/** Update block.x, block.y, block.width from output.blocks. */ block => {
      const background = Math.abs(block.x) < 2 && Math.abs(block.y) < 2 && block.width >= page.width - 2 && block.height >= page.height - 2;
      block.x = block.x * xScale + ox; block.y = block.y * yScale + oy; block.width *= xScale; block.height *= yScale;
      if (mode === 'reflow' && block.type === 'image' && !background) {
        block.height *= xScale / yScale;
      }
      if (background && ['shape','image','divider'].includes(block.type)) { block.x = 0; block.y = 0; block.width = width; block.height = height; }
      const typography = ['fontSize', 'letterSpacing'];
      const shape = ['strokeWidth', 'borderRadius'];
      if (!keepLinkedStyles && uniform !== 1) {
        delete block.typographyStyleId;
        delete block.textStyleId;
        delete block.shapeStyleId;
      }
      const scalable = ['menuRowHeight'];
      if (!block.typographyStyleId && !block.textStyleId) scalable.push(...typography);
      if (!block.shapeStyleId) scalable.push(...shape);
      for (const key of scalable) if (Number.isFinite(block[key])) block[key] *= uniform;
    });
    return output;
  }
  /** Compute cover crop. Returns an object containing x, y, w, h. */
  function coverCrop(block, sourceWidth, sourceHeight, zoom, panX, panY) {
    const frameRatio = block.width / block.height, imageRatio = sourceWidth / sourceHeight;
    const z = Math.max(1, Math.min(5, Number(zoom) || 1));
    const w = Math.min(1, frameRatio / imageRatio) / z, h = Math.min(1, imageRatio / frameRatio) / z;
    return { x: (1 - w) * Math.max(0, Math.min(1, panX)), y: (1 - h) * Math.max(0, Math.min(1, panY)), w, h };
  }
  /** Compute menu rows. Returns a derived array. */
  function menuRows(text) {
    return String(text).split(/\r?\n/).filter(/** Trim the supplied value. */ line => line.trim()).slice(0, 100).map(/** Build a result tuple. */ line => { const [name = '', description = '', price = ''] = line.split('|').map(/** Trim the supplied value. */ value => value.trim()); return [name, description, price]; });
  }
  /** Compute menu html. */
  function menuHtml(block) {
    const rows = block.tableData || [], rowHeight = block.menuRowHeight || 68, size = block.fontSize || 22;
    return '<div class="studio-menu-rows" style="width:100%;font-family:' + escape(block.fontFamily || 'Arial, sans-serif') + ';font-size:' + size + 'px;color:' + escape(block.color || '#20211e') + '">' + rows.map(/** Complete rows.map; run escape. */ row => '<div style="height:' + rowHeight + 'px;display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:18px;border-bottom:1px solid currentColor;padding:10px 0;box-sizing:border-box"><div style="min-width:0"><strong style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + escape(row[0]) + '</strong><span style="font-size:.68em;opacity:.7;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:5px">' + escape(row[1]) + '</span></div><strong style="text-align:right;white-space:nowrap">' + escape(row[2]) + '</strong></div>').join('') + '</div>';
  }
  /** Compute production checks. Returns issues. */
  function storySafeZone(page) {
    if (!page || !(page.height > 0) || Math.abs(page.width / page.height - 9 / 16) > .005) return null;
    const scale = page.height / 1920;
    return { top: 250 * scale, bottom: page.height - 350 * scale };
  }

  function storySafeZoneOverlap(page, block, zone = storySafeZone(page)) {
    if (!zone || block.layerHidden || block.opacity === 0 ||
        ['group', 'adjustment'].includes(block.type)) return false;
    const box = bounds(block);
    const bottom = box.y + box.height;
    if (box.x >= page.width || box.x + box.width <= 0 || bottom <= 0 || box.y >= page.height) return false;
    const background = ['image', 'shape'].includes(block.type) && !String(block.text || '').trim() &&
      box.x <= 1 && box.y <= 1 && box.x + box.width >= page.width - 1 && bottom >= page.height - 1;
    return !background && (box.y < zone.top - .01 || bottom > zone.bottom + .01);
  }

  const pxPerMm = 96 / 25.4;
  function a5Trim(page) {
    const near = (px, mm) => Math.abs(px - mm * pxPerMm) < 1;
    if (near(page.width, 148) && near(page.height, 210)) return { width: 148, height: 210 };
    if (near(page.width, 210) && near(page.height, 148)) return { width: 210, height: 148 };
    return null;
  }

  function printChecks(doc, bleed) {
    return doc.pages.flatMap(page => {
      if (!a5Trim(page)) return [];
      const safe = 5 * pxPerMm;
      const byId = new Map(page.blocks.map(block => [block.id, block]));
      return page.blocks.flatMap(block => {
        if (block.opacity === 0 || global.StudioLayers?.layerState(page, block, byId).hidden || block.layerHidden) return [];
        const box = bounds(block), right = box.x + box.width, bottom = box.y + box.height;
        const label = block.layerName || block.text?.slice(0, 35) || block.type;
        const issue = (code, message) => [{ page: page.id, block: block.id, code, message: (page.name || 'Page') + ' · ' + label + ': ' + message }];
        if (block.text?.trim() && (box.x < safe || box.y < safe || right > page.width - safe || bottom > page.height - safe)) {
          return issue('print-safe-area', 'Keep important text at least 5 mm inside the trim.');
        }
        if (block.type === 'image' && block.src && !block.sourceVector && block.sourceWidth && block.sourceHeight) {
          const crop = block.crop || { w: 1, h: 1 };
          const ppi = Math.min(block.sourceWidth * crop.w / block.width, block.sourceHeight * crop.h / block.height) * 96;
          if (ppi >= 150 && ppi < 300) return issue('print-resolution', 'About ' + Math.round(ppi) + ' ppi. Aim for 300 ppi for sharp print.');
        }
        if (bleed > 0 && ['shape', 'image', 'divider'].includes(block.type)) {
          // Plain full-page backgrounds are extended by the print renderer.
          const autoBleed = Math.abs(block.x) < 2 && Math.abs(block.y) < 2 &&
            block.width >= page.width - 2 && block.height >= page.height - 2;
          const overlaps = right > 0 && bottom > 0 && box.x < page.width && box.y < page.height;
          const shortBleed = (box.x <= 1 && box.x > -bleed + .1) || (box.y <= 1 && box.y > -bleed + .1) ||
            (right >= page.width - 1 && right < page.width + bleed - .1) ||
            (bottom >= page.height - 1 && bottom < page.height + bleed - .1);
          if (!autoBleed && overlaps && shortBleed) return issue('print-bleed', 'Extend edge artwork to the bleed guide.');
        }
        return [];
      });
    });
  }

  function productionChecks(doc) {
    const issues = [];
    (doc.pages || []).forEach(/** Apply forEach to this entry. */ (page, index) => {
      const storyZone = page.safeZone === 'story' ? storySafeZone(page) : null;
      const blocks = page.blocks || [];
      const byId = blocks.some(block => block.parentId) ? new Map(blocks.map(block => [block.id, block])) : undefined;
      blocks.forEach(/** Apply StudioLayers.layerState and slice to this entry. */ block => {
        const state = global.StudioLayers ? StudioLayers.layerState(page, block, byId) : { hidden: block.layerHidden };
        if (state.hidden || block.type === 'group') return;
        const label = block.layerName || (block.text || block.type).slice(0, 35);
        if (storyZone && storySafeZoneOverlap(page, block, storyZone)) issues.push({ page: page.id, block: block.id, code: 'story-safe-zone', message: 'Page ' + (index + 1) + ': ' + label + ' overlaps a Story interface area.' });
        if (block.x < 0 || block.y < 0 || block.x + block.width > page.width + 1 || block.y + block.height > page.height + 1) issues.push({ page: page.id, block: block.id, code: 'outside', message: 'Page ' + (index + 1) + ': ' + label + ' extends beyond the canvas.' });
        if (block.type === 'image' && block.src && !block.sourceVector && block.sourceWidth && block.sourceHeight) {
          const crop = block.crop || { w: 1, h: 1 };
          const ppi = Math.min(block.sourceWidth * crop.w / block.width * 96, block.sourceHeight * crop.h / block.height * 96);
          if (ppi < 150) issues.push({ page: page.id, block: block.id, code: 'resolution', message: 'Page ' + (index + 1) + ': ' + label + ' is about ' + Math.round(ppi) + ' ppi; use a larger photo for print.' });
        }
        const subject=block.layerMask&&block.layerMask.subject;
        if(!block.maskDisabled&&subject&&subject.alphaWidth){const crop=block.crop||{w:1,h:1};const ppi=Math.min(subject.alphaWidth*crop.w/block.width*96,subject.alphaHeight*crop.h/block.height*96);if(ppi<120)issues.push({page:page.id,block:block.id,code:'mask-resolution',message:'Page '+(index+1)+': subject-mask detail may look soft at print size. Review the edges at export size.'});}
        if(!block.maskDisabled&&block.textMask&&block.textMask.width&&block.textMask.width<block.width)issues.push({page:page.id,block:block.id,code:'mask-resolution',message:'Page '+(index+1)+': reapply the text mask at this larger size for sharper lettering.'});
        if (block.menuTable && block.height < (block.tableData || []).length * (block.menuRowHeight || 68)) issues.push({ page: page.id, block: block.id, code: 'overflow', message: 'Page ' + (index + 1) + ': menu rows do not fit their frame.' });
      });
    });
    return issues;
  }
  const api = { clone, bounds, selectedRoots, align, distribute, spacing, adaptPage, coverCrop, menuRows, menuHtml, storySafeZone, storySafeZoneOverlap, a5Trim, pxPerMm, printChecks, productionChecks, textTypes, escape };
  global.StudioFeatures = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
