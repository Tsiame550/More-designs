/* studio-layers.js — Layer panel: hierarchy, visibility, blend, versions */
(/** Initialize the studio layers module in its private scope. */ function (global) {
  'use strict';

  const LABEL_COLORS = [
    { id: '', label: 'None', color: 'transparent' },
    { id: 'red', label: 'Red', color: '#EF4444' },
    { id: 'orange', label: 'Orange', color: '#F97316' },
    { id: 'yellow', label: 'Yellow', color: '#EAB308' },
    { id: 'green', label: 'Green', color: '#22C55E' },
    { id: 'blue', label: 'Blue', color: '#3B82F6' },
    { id: 'violet', label: 'Violet', color: '#8B5CF6' },
    { id: 'gray', label: 'Gray', color: '#9CA3AF' },
  ];

  const BLEND_MODES = [
    'normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten',
    'color-dodge', 'color-burn', 'hard-light', 'soft-light', 'difference', 'exclusion',
  ];

  /** Escape text before inserting it into generated markup. Returns the transformed text. */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** Compute uid. */
  function uid(prefix) {
    return (prefix || 'lv') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  /** Normalize layer fields. Returns b. */
  function normalizeLayerFields(b) {
    if (!b) return b;
    if (b.layerName == null) b.layerName = '';
    if (b.layerHidden == null) b.layerHidden = false;
    if (b.blendMode == null) b.blendMode = 'normal';
    if (b.layerLabel == null) b.layerLabel = '';
    if (b.parentId == null) b.parentId = null;
    if (b.layerCollapsed == null) b.layerCollapsed = false;
    if (!Array.isArray(b.layerVersions)) b.layerVersions = [];
    return b;
  }

  /** Compute layer display name. Returns the value selected by the condition. */
  function layerDisplayName(b, blockLabelFn) {
    normalizeLayerFields(b);
    if (b.layerName && b.layerName.trim()) return b.layerName.trim();
    return blockLabelFn ? blockLabelFn(b) : (b.type || 'Layer');
  }

  /** Compute label color. Returns the value selected by the condition. */
  function labelColor(id) {
    const row = LABEL_COLORS.find(/** Match c.id to id. */ function (c) { return c.id === id; });
    return row ? row.color : 'transparent';
  }

  /** Compute next label. Returns id from LABEL_COLORS. */
  function nextLabel(id) {
    const i = LABEL_COLORS.findIndex(/** Complete LABEL_COLORS.findIndex. */ function (c) { return c.id === (id || ''); });
    return LABEL_COLORS[(i + 1) % LABEL_COLORS.length].id;
  }

  /** Build tree. Returns roots. */
  function buildTree(blocks) {
    const nodes = Object.create(null);
    (blocks || []).forEach(/** Update nodes from the current entry. */ function (b) {
      normalizeLayerFields(b);
      nodes[b.id] = { block: b, children: [] };
    });
    const roots = [];
    (blocks || []).forEach(/** Apply isDescendant to this entry. */ function (b) {
      const node = nodes[b.id];
      if (!node) return;
      if (b.parentId && nodes[b.parentId] && b.parentId !== b.id && !isDescendant({ blocks: blocks }, b.id, b.parentId)) nodes[b.parentId].children.push(node);
      else roots.push(node);
    });
    /** Sort nodes. */
    function sortNodes(list) {
      list.sort(/** Complete list.sort. */ function (a, b) { return (b.block.zIndex || 0) - (a.block.zIndex || 0); });
      list.forEach(/** Apply sortNodes to this entry. */ function (n) { sortNodes(n.children); });
    }
    sortNodes(roots);
    return roots;
  }

  /** Flatten tree. Returns out. */
  function flattenTree(nodes, depth, out) {
    depth = depth || 0;
    out = out || [];
    nodes.forEach(/** Apply flattenTree to this entry. */ function (n) {
      out.push({ node: n, depth: depth });
      if (!n.block.layerCollapsed) flattenTree(n.children, depth + 1, out);
    });
    return out;
  }

  /** Filter tree. Returns the result of walk. */
  function filterTree(nodes, query, blockLabelFn) {
    if (!query) return flattenTree(nodes);
    const q = query.toLowerCase();
    /** Walk list and depth. Returns out. */
    function walk(list, depth) {
      const out = [];
      list.forEach(/** Apply layerDisplayName.toLowerCase and layerDisplayName to this entry. */ function (n) {
        const name = layerDisplayName(n.block, blockLabelFn).toLowerCase();
        const type = (n.block.type || '').toLowerCase();
        const match = name.indexOf(q) >= 0 || type.indexOf(q) >= 0;
        const childMatches = walk(n.children, depth + 1);
        if (match || childMatches.length) {
          out.push({ node: n, depth: depth });
          childMatches.forEach(/** Collect this entry in out. */ function (c) { out.push(c); });
        }
      });
      return out;
    }
    return walk(nodes, 0);
  }

  /** Compute layer style css. Returns the result of parts.join. */
  function layerStyleCss(b) {
    normalizeLayerFields(b);
    const parts = [];
    if (b.blendMode && b.blendMode !== 'normal') parts.push('mix-blend-mode:' + b.blendMode);
    return parts.join(';');
  }

  /** Compute bounds of blocks. Returns an object containing x, y, width, height. */
  function boundsOfBlocks(blocks) {
    let x1 = Infinity;
    let y1 = Infinity;
    let x2 = -Infinity;
    let y2 = -Infinity;
    blocks.forEach(/** Update x1, y1, x2 from blocks. */ function (b) {
      x1 = Math.min(x1, b.x || 0);
      y1 = Math.min(y1, b.y || 0);
      x2 = Math.max(x2, (b.x || 0) + (b.width || 0));
      y2 = Math.max(y2, (b.y || 0) + (b.height || 0));
    });
    if (!isFinite(x1)) return { x: 0, y: 0, width: 100, height: 100 };
    return { x: x1, y: y1, width: Math.max(40, x2 - x1), height: Math.max(40, y2 - y1) };
  }

  /** Create group from blocks. Returns group. */
  function createGroupFromBlocks(page, blockIds, createBlock, nextZIndex) {
    if (!page || !blockIds || blockIds.length < 2) return null;
    const blocks = blockIds.map(/** Find the supplied value. */ function (id) {
      return (page.blocks || []).find(/** Match b.id to id. */ function (b) { return b.id === id; });
    }).filter(/** Reuse b and exclude layer state.locked and exclude block ids.some. */ function (b) {
      return b && !layerState(page, b).locked && !blockIds.some(/** Exclude matching id and b.id and check whether descendant. */ function (id) {
        return id !== b.id && isDescendant(page, id, b.id);
      });
    });
    if (blocks.length < 2) return null;
    const bounds = boundsOfBlocks(descendants(page, blocks.map(/** Select b.id. */ function (b) { return b.id; })));
    const maxZ = blocks.reduce(/** Compute max. */ function (m, b) { return Math.max(m, b.zIndex || 0); }, 0);
    const group = createBlock('group', {
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      layerName: 'Group',
      parentId: blocks.every(/** Match b.parent id to blocks.parent id. */ function (b) { return b.parentId === blocks[0].parentId; }) ? blocks[0].parentId : null,
      zIndex: maxZ,
    });
    page.blocks.push(group);
    const gid = group.id;
    blocks.forEach(/** Update b.parentId, b.groupId from blocks. */ function (b) {
      b.parentId = gid;
      b.groupId = gid;
    });
    reindexZ(page);
    return group;
  }

  // Block coordinates stay in page space, including descendants of groups.
  /** Compute descendants. Returns the result of filter. */
  function descendants(page, ids) {
    const selected = new Set(ids || []);
    let changed = true;
    while (changed) {
      changed = false;
      (page.blocks || []).forEach(/** Update changed from the current entry. */ function (b) {
        if (selected.has(b.parentId) && !selected.has(b.id)) {
          selected.add(b.id);
          changed = true;
        }
      });
    }
    return (page.blocks || []).filter(/** Check membership in selected. */ function (b) { return selected.has(b.id); });
  }

  /** Compute layer state. Returns an object containing hidden, locked. */
  function layerState(page, block, byId) {
    let hidden = !!block?.layerHidden;
    let locked = !!block?.locked || !!block?.fromMaster;
    if (!block?.parentId || (hidden && locked)) return { hidden, locked };
    byId ||= new Map((page.blocks || []).map(item => [item.id, item]));
    const visited = new Set([block.id]);
    let parent = byId.get(block.parentId);
    while (parent && !visited.has(parent.id)) {
      visited.add(parent.id);
      hidden ||= !!parent.layerHidden;
      locked ||= !!parent.locked || !!parent.fromMaster;
      if (hidden && locked) break;
      parent = byId.get(parent.parentId);
    }
    return { hidden, locked };
  }

  /** Compute effective blocks. Returns the value selected by the condition. */
  function effectiveBlocks(blocks) {
    const page = { blocks: blocks };
    const byId = blocks.some(block => block.parentId) ? new Map(blocks.map(block => [block.id, block])) : undefined;
    const resolved=blocks.map(/** Compute assign. */ function (b) {
      const state = layerState(page, b, byId);
      return Object.assign({}, b, { layerHidden: state.hidden, locked: state.locked });
    });
    const compositor=global.StudioCompositing||(typeof require==='function'?require('./studio-compositing'):null);
    return compositor?compositor.resolve(resolved):resolved;
  }

  /** Compute reindex z. */
  function reindexZ(page) {
    /** Visit nodes and out. Returns out. */
    function visit(nodes, out) {
      nodes.slice().reverse().forEach(/** Apply visit to this entry. */ function (n) {
        out.push(n.block);
        visit(n.children, out);
      });
      return out;
    }
    visit(buildTree(page.blocks), []).forEach(/** Update b.zIndex from visit. */ function (b, i) { b.zIndex = i + 1; });
  }

  /** Reorder layer. */
  function reorderLayer(page, dragId, targetId, place) {
    if (!page || dragId === targetId) return false;
    const blocks = page.blocks || [];
    const drag = blocks.find(/** Match b.id to drag id. */ function (b) { return b.id === dragId; });
    const target = blocks.find(/** Match b.id to target id. */ function (b) { return b.id === targetId; });
    if (!drag || !target || isDescendant(page, drag.id, target.id)) return false;
    if (layerState(page, drag).locked || layerState(page, target).locked) return false;
    const moving = descendants(page, [dragId]);
    const movingIds = new Set(moving.map(/** Select b.id. */ function (b) { return b.id; }));
    const sorted = blocks.slice().sort(/** Complete blocks.slice.sort. */ function (a, b) { return (a.zIndex || 0) - (b.zIndex || 0); });
    const without = sorted.filter(/** Exclude moving ids.has. */ function (b) { return !movingIds.has(b.id); });
    const targetIds = new Set(descendants(page, [targetId]).map(/** Select b.id. */ function (b) { return b.id; }));
    const ti = place === 'after'
      ? without.reduce(/** Reuse i or reuse last. */ function (last, b, i) { return targetIds.has(b.id) ? i : last; }, -1) + 1
      : without.findIndex(/** Match b.id to target id. */ function (b) { return b.id === targetId; });
    drag.parentId = target.parentId || null;
    drag.groupId = drag.parentId;
    without.splice.apply(without, [ti, 0].concat(sorted.filter(/** Check membership in moving ids. */ function (b) { return movingIds.has(b.id); })));
    without.forEach(/** Update b.zIndex from without. */ function (b, i) { b.zIndex = i + 1; });
    reindexZ(page);
    return true;
  }

  /** Compute nest under. */
  function nestUnder(childId, parentId, page) {
    const child = (page.blocks || []).find(/** Match b.id to child id. */ function (b) { return b.id === childId; });
    const parent = (page.blocks || []).find(/** Match b.id to parent id. */ function (b) { return b.id === parentId; });
    if (!child || !parent || parent.type !== 'group' || child.id === parent.id) return false;
    if (layerState(page, child).locked || layerState(page, parent).locked) return false;
    if (isDescendant(page, child.id, parent.id)) return false;
    child.parentId = parent.id;
    child.groupId = parent.id;
    parent.layerCollapsed = false;
    reindexZ(page);
    return true;
  }

  /** Check whether descendant. */
  function isDescendant(page, ancestorId, blockId) {
    const visited = new Set();
    let cur = (page.blocks || []).find(/** Match b.id to block id. */ function (b) { return b.id === blockId; });
    while (cur && cur.parentId && !visited.has(cur.id)) {
      visited.add(cur.id);
      if (cur.parentId === ancestorId) return true;
      cur = (page.blocks || []).find(/** Match b.id to cur.parent id. */ function (b) { return b.id === cur.parentId; });
    }
    return false;
  }

  /** Transform group. */
  function transformGroup(page, group, props) {
    if (group.type !== 'group') return;
    const x = props.x != null ? props.x : group.x;
    const y = props.y != null ? props.y : group.y;
    const sx = props.width != null ? props.width / Math.max(1, group.width) : 1;
    const sy = props.height != null ? props.height / Math.max(1, group.height) : 1;
    descendants(page, [group.id]).forEach(/** Update b.x, b.y, b.width from descendants. */ function (b) {
      if (b.id === group.id || layerState(page, b).locked) return;
      b.x = x + (b.x - group.x) * sx;
      b.y = y + (b.y - group.y) * sy;
      b.width *= sx;
      b.height *= sy;
      if (b.fontSize != null && !b.typographyStyleId && !b.textStyleId && (sx !== 1 || sy !== 1)) b.fontSize *= Math.min(sx, sy);
    });
  }

  function canSpaceStack(page, group, children) {
    return group?.type === 'group' && group.autoLayout === 'vertical' && !page.editLocked &&
      !group.layerHidden && !layerState(page, group).locked && children.length >= 2 &&
      children.every(child => !layerState(page, child).locked &&
        !child.layerHidden && !child.rotation && child.type !== 'group');
  }

  /** Synchronize group bounds. */
  function syncGroupBounds(page) {
    const groups = (page.blocks || []).filter(/** Check b.type against group. */ function (b) { return b.type === 'group'; });
    const done = new Set();
    /** Update group and visiting. */
    function update(group, visiting) {
      if (done.has(group.id) || visiting.has(group.id)) return;
      visiting.add(group.id);
      const children = page.blocks.filter(/** Match b.parent id to group.id. */ function (b) { return b.parentId === group.id; });
      children.filter(/** Check b.type against group. */ function (b) { return b.type === 'group'; }).forEach(/** Apply update to this entry. */ function (b) { update(b, visiting); });
      if (canSpaceStack(page, group, children)) {
        const ordered = [...children].sort((a, b) => a.y - b.y || a.x - b.x);
        const gap = Number.isFinite(group.layoutGap) ? Math.max(0, group.layoutGap) : 24;
        let y = ordered[0]?.y;
        for (const child of ordered) {
          child.y = y;
          y += child.height + gap;
        }
      }
      if (children.length) Object.assign(group, boundsOfBlocks(children));
      visiting.delete(group.id);
      done.add(group.id);
    }
    groups.forEach(/** Apply update and Set to this entry. */ function (g) { update(g, new Set()); });
  }

  /** Duplicate layers. Returns a derived array. */
  function duplicateLayers(page, ids, cloneBlock) {
    const sources = descendants(page, ids).sort(/** Complete descendants.sort. */ function (a, b) { return (a.zIndex || 0) - (b.zIndex || 0); });
    const copies = sources.map(/** Clone block. */ function (b) { return cloneBlock(b); });
    const remap = new Map(sources.map(/** Build a result tuple. */ function (b, i) { return [b.id, copies[i].id]; }));
    const topZ = Math.max.apply(null, [0].concat(page.blocks.map(/** Complete page.blocks.map. */ function (b) { return b.zIndex || 0; })));
    copies.forEach(/** Update b.parentId, b.groupId, b.zIndex from copies. */ function (b, i) {
      b.parentId = remap.get(sources[i].parentId) || sources[i].parentId || null;
      b.groupId = b.parentId;
      b.zIndex = topZ + i + 1;
      if (b.threadNext) b.threadNext = remap.get(b.threadNext) || null;
    });
    page.blocks.push.apply(page.blocks, copies);
    reindexZ(page);
    return ids.map(/** Read the supplied value. */ function (id) { return remap.get(id); }).filter(Boolean);
  }

  /** Capture block. Returns snap. */
  function snapshotBlock(b) {
    const keys = [
      'x', 'y', 'width', 'height', 'opacity', 'blendMode', 'rotation', 'text', 'src',
      'fontSize', 'fontFamily', 'fontWeight', 'color', 'align', 'fill', 'objectFit',
      'layerName', 'layerHidden', 'layerLabel', 'parentId', 'borderRadius',
    ];
    const snap = {};
    keys.forEach(/** Update snap.k from keys. */ function (k) {
      if (b[k] != null) snap[k] = b[k];
    });
    return snap;
  }

  /** Save layer version. Returns from b.layerVersions. */
  function saveLayerVersion(b) {
    normalizeLayerFields(b);
    b.layerVersions.unshift({
      id: uid('lv'),
      at: new Date().toISOString(),
      label: layerDisplayName(b),
      snapshot: snapshotBlock(b),
    });
    if (b.layerVersions.length > 12) b.layerVersions.length = 12;
    return b.layerVersions[0];
  }

  /** Restore layer version. */
  function restoreLayerVersion(b, versionId) {
    if (!b || !b.layerVersions) return false;
    const v = b.layerVersions.find(/** Match x.id to version id. */ function (x) { return x.id === versionId; });
    if (!v || !v.snapshot) return false;
    Object.assign(b, v.snapshot);
    return true;
  }

  /** Open version modal. */
  async function openVersionModal(b, onRestore) {
    normalizeLayerFields(b);
    if (!b.layerVersions.length) {
      await MoreDialog.alert('No saved versions for this layer yet.');
      return;
    }
    const overlay = global.document.createElement('div');
    overlay.className = 'studio-layer-overlay';
    const rows = b.layerVersions.map(/** Complete b.layerVersions.map; run toLocaleString and Date. */ function (v, i) {
      const when = v.at ? new Date(v.at).toLocaleString() : 'Version ' + (i + 1);
      return '<button type="button" class="studio-layer-version-row" data-vid="' + esc(v.id) + '">' +
        '<span>' + esc(v.label || 'Layer') + '</span>' +
        '<small>' + esc(when) + '</small></button>';
    }).join('');
    overlay.innerHTML =
      '<div class="studio-layer-modal">' +
      '<div class="studio-layer-head"><strong>Layer versions</strong><button type="button" class="studio-layer-close">×</button></div>' +
      '<div class="studio-layer-versions">' + rows + '</div>' +
      '<div class="studio-layer-actions"><button type="button" class="tb-btn studio-layer-cancel">Close</button></div></div>';
    global.document.body.appendChild(overlay);
    /** Close the supplied value. */
    function close() { overlay.remove(); }
    overlay.querySelector('.studio-layer-close').addEventListener('click', close);
    overlay.querySelector('.studio-layer-cancel').addEventListener('click', close);
    overlay.querySelectorAll('.studio-layer-version-row').forEach(/** Apply btn.addEventListener to this entry. */ function (btn) {
      btn.addEventListener('click', /** Handle click for btn; run onRestore and close. */ function () {
        if (onRestore) onRestore(btn.dataset.vid);
        close();
      });
    });
    overlay.addEventListener('click', /** Handle click for overlay; run close. */ function (e) { if (e.target === overlay) close(); });
  }

  /** Render layer row. */
  function renderLayerRow(b, depth, opts) {
    opts = opts || {};
    const state = opts.page ? layerState(opts.page, b) : { hidden: b.layerHidden, locked: b.locked };
    const inheritedLock = state.locked && !b.locked;
    const inheritedHidden = state.hidden && !b.layerHidden;
    const selected = (opts.selectedIds || []).indexOf(b.id) >= 0;
    const bulkHint = selected && (opts.selectedIds || []).length > 1;
    const color = labelColor(b.layerLabel);
    const dotStyle = color && color !== 'transparent' ? 'background:' + color : 'border:1px solid var(--border-md)';
    const indent = depth * 14;
    const isGroup = b.type === 'group';
    const name = esc(layerDisplayName(b, opts.blockLabelFn));
    const opacity = b.opacity != null ? Math.round(b.opacity * 100) : 100;
    const typeIcon = { image: '▧', shape: '◇', divider: '—', barcode: '▥', table: '▦', chart: '▥' }[b.type] || 'T';
    return '<div class="layer-item' +
      (selected ? ' active' : '') +
      (state.locked ? ' locked' : '') +
      (state.hidden ? ' layer-hidden' : '') +
      (isGroup ? ' layer-group' : '') +
      '" role="treeitem" tabindex="0" aria-selected="' + selected + '" aria-level="' + (depth + 1) + (isGroup ? '" aria-expanded="' + !b.layerCollapsed : '') + '" aria-label="' + name + '" data-id="' + esc(b.id) + '" data-depth="' + depth + '" draggable="true" style="padding-left:' + (6 + indent) + 'px">' +
      '<button type="button" class="layer-eye" data-layer="visible"' + (inheritedHidden ? ' disabled' : '') + ' title="' + (inheritedHidden ? 'Hidden by parent group' : (b.layerHidden ? 'Show' : 'Hide') + (bulkHint ? '. Shift click to ' + (b.layerHidden ? 'show' : 'hide') + ' selected layers.' : '')) + '">' +
      (state.hidden ? '○' : '●') + '</button>' +
      '<button type="button" class="layer-label-dot" data-layer="label" title="Color label" style="' + dotStyle + '"></button>' +
      (isGroup ? '<button type="button" class="layer-folder" data-layer="collapse" aria-label="' + (b.layerCollapsed ? 'Expand group' : 'Collapse group') + '" title="' + (b.layerCollapsed ? 'Expand group' : 'Collapse group') + ' (Alt click includes nested groups)" aria-expanded="' + !b.layerCollapsed + '">' + (b.layerCollapsed ? '▸' : '▾') + '</button>' : '<span class="layer-type" title="' + esc(b.type) + '">' + typeIcon + '</span>') +
      '<span class="layer-label" data-layer="rename" title="Double click or press F2 to rename">' + name + '</span>' +
      (opacity < 100 ? '<span class="layer-meta">' + opacity + '%</span>' : '') +
      '<span class="layer-actions">' +
      '<button type="button" data-layer="up" title="Bring forward">▲</button>' +
      '<button type="button" data-layer="down" title="Send back">▼</button>' +
      '<button type="button" data-layer="nest" title="Nest selected under this">⊞</button>' +
      '<button type="button" data-layer="version" title="Version history">⏱</button>' +
      '<button type="button" data-layer="lock"' + (inheritedLock ? ' disabled' : '') + ' title="' + (inheritedLock ? 'Locked by parent group' : (b.locked ? 'Unlock' : 'Lock') + (bulkHint ? '. Shift click to ' + (b.locked ? 'unlock' : 'lock') + ' selected layers.' : '')) + '">' +
      (state.locked
        ? '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 7V5a2.5 2.5 0 015 0v2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>'
        : '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 7V5a2.5 2.5 0 014.8-.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>') +
      '</button>' +
      '</span></div>';
  }

  /** Render layer list html. Returns the result of flat.map.join. */
  function renderLayerListHtml(page, opts) {
    opts = opts || {};
    if (!page || !(page.blocks || []).length) {
      return '<div class="empty-panel">' + (opts.emptyMessage || 'No layers on this page.') + '</div>';
    }
    const tree = buildTree(page.blocks);
    const flat = opts.search
      ? filterTree(tree, opts.search, opts.blockLabelFn)
      : flattenTree(tree);
    if (!flat.length) {
      return '<div class="empty-panel">No layers match your search.</div>';
    }
    return flat.map(/** Render layer row. */ function (row) {
      return renderLayerRow(row.node.block, row.depth, Object.assign({}, opts, { page: page }));
    }).join('');
  }

  // Keep the range anchor across panel redraws without storing editor state in the design.
  const selectionAnchors = new WeakMap();
  const inlineRenames = new WeakMap();
  /** Bind layer list. */
  function bindLayerList(container, page, handlers) {
    if (!container || !page) return;
    const previousRename=inlineRenames.get(container);if(previousRename)previousRename(false,false);
    let dragId = null;
    let typedPrefix='',lastTypedAt=0;
    let anchor=selectionAnchors.get(container);
    if(!anchor || anchor.page!==page){anchor={page,id:null};selectionAnchors.set(container,anchor);}
    if(container.setAttribute)container.setAttribute('aria-multiselectable','true');
    function selectRow(id,event,origin) {
      const visible=Array.from(container.querySelectorAll('.layer-item')).map(row=>row.dataset.id);
      const selected=handlers.getSelectedIds?handlers.getSelectedIds():Array.from(container.querySelectorAll('.layer-item')).filter(row=>row.getAttribute('aria-selected')==='true').map(row=>row.dataset.id);
      const additive=event.ctrlKey || event.metaKey;
      if(!event.shiftKey) {
        anchor.id=id;
        if(!additive && selected.length===1 && selected[0]===id)return;
        handlers.onSelect && handlers.onSelect(id,additive);return;
      }
      // A collapsed or filtered-out anchor cannot select invisible intermediate rows.
      const startId=visible.includes(anchor.id) && selected.includes(anchor.id)?anchor.id:selected.find(value=>visible.includes(value)) || (visible.includes(origin)?origin:id);
      anchor.id=startId;
      const start=visible.indexOf(startId),end=visible.indexOf(id);
      if(start<0 || end<0)return;
      const range=visible.slice(Math.min(start,end),Math.max(start,end)+1);
      handlers.onSelect && handlers.onSelect(additive?Array.from(new Set(selected.concat(range))):range,false);
    }


    /** Edit one name in place. Stale rows never write into a replacement document or layer. */
    function renameRow(node) {
      const label=node.querySelector('[data-layer="rename"]');
      const block=page.blocks.find(item=>item.id===node.dataset.id);
      if(!label || !block || block.fromMaster)return;
      const existing=label.querySelector('input');if(existing){existing.focus();return;}
      const previous=inlineRenames.get(container);if(previous)previous(false,false);
      const originalName=block.layerName, initialText=label.textContent, wasDraggable=node.draggable;
      const input=global.document.createElement('input');
      input.type='text';input.maxLength=200;input.value=initialText;
      input.setAttribute('aria-label','Layer name');input.setAttribute('data-layer-name-input','');
      input.style.cssText='width:100%;min-width:0;border:0;outline:0;background:transparent;padding:0;font:inherit;color:inherit;user-select:text';
      let finished=false, pointerDestination=null;
      const watchPointer=event=>{
        const row=event.target.closest('.layer-item');
        pointerDestination=row && row!==node && container.contains(row) && !event.target.closest('button,input')
          ? {id:row.dataset.id,shiftKey:event.shiftKey,ctrlKey:event.ctrlKey,metaKey:event.metaKey} : null;
      };
      global.document.addEventListener('mousedown',watchPointer,true);
      function finish(save,restoreFocus=true) {
        if(finished)return false;finished=true;
        global.document.removeEventListener('mousedown',watchPointer,true);
        if(inlineRenames.get(container)===finish)inlineRenames.delete(container);
        const valid=node.isConnected && container.contains(node) && page.blocks.includes(block) && block.layerName===originalName && selectionAnchors.get(container)?.page===page;
        const raw=input.value.trim(), next=raw.slice(0,200);
        label.textContent=initialText;node.draggable=wasDraggable;
        if(save && valid && raw!==initialText && next!==String(originalName||'').trim()){
          block.layerName=next;label.textContent=layerDisplayName(block,handlers.blockLabelFn);
          handlers.onCommit && handlers.onCommit();
        }
        if(restoreFocus){
          const row=Array.from(container.querySelectorAll('.layer-item')).find(item=>item.dataset.id===block.id);
          if(row)row.focus({preventScroll:true});
        }
        return valid;
      }
      inlineRenames.set(container,finish);node.draggable=false;
      label.replaceChildren(input);
      ['mousedown','click','dblclick'].forEach(type=>input.addEventListener(type,event=>event.stopPropagation()));
      input.addEventListener('keydown',event=>{
        event.stopPropagation();
        if(event.key==='Enter' && !event.isComposing){event.preventDefault();finish(true);}
        else if(event.key==='Escape'){event.preventDefault();finish(false);}
      });
      input.addEventListener('blur',()=>{
        const destination=pointerDestination;
        // Let removals/replacements settle before validating a blur; DOM removal can fire blur first.
        queueMicrotask(()=>{
          const valid=finish(true,false);
          if(valid && destination && container.isConnected){
            selectRow(destination.id,destination);
            const row=Array.from(container.querySelectorAll('.layer-item')).find(item=>item.dataset.id===destination.id);
            if(row)row.focus({preventScroll:true});
          }
        });
      });
      input.focus({preventScroll:true});input.select();
    }


    /** Expand/collapse a subtree as one undoable action without changing its artwork flags. */
    function setGroupCollapsed(group, collapsed, nested) {
      const groups=nested?descendants(page,[group.id]).filter(block=>block.type==='group'):[group];
      let changed=false;
      groups.forEach(block=>{if(!!block.layerCollapsed!==collapsed){block.layerCollapsed=collapsed;changed=true;}});
      if(changed)handlers.onCommit && handlers.onCommit();
    }

    container.querySelectorAll('.layer-item').forEach(/** Apply node.addEventListener to this entry. */ function (node) {
      node.addEventListener('keydown', /** Handle keydown for node; run indexOf and e.stopPropagation. */ function (e) {
        if (e.target !== node) return;
        if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter', ' '].indexOf(e.key) >= 0) {e.stopPropagation();typedPrefix='';}
        if(e.key==='F2'){e.preventDefault();e.stopPropagation();renameRow(node);return;}
        const rows = Array.from(container.querySelectorAll('.layer-item'));
        const index = rows.indexOf(node);
        if(e.key==='Home' || e.key==='End') {
          e.preventDefault();
          const target=e.key==='Home'?rows[0]:rows[rows.length-1];
          if(target) {
            const id=target.dataset.id;
            if(e.shiftKey)selectRow(id,e,node.dataset.id);
            const replacement=Array.from(container.querySelectorAll('.layer-item')).find(row=>row.dataset.id===id);
            if(replacement)replacement.focus();
          }
        } else if(!e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing && !(e.shiftKey && e.code==='Digit2') && e.key.length===1 && e.key!==' ') {
          // Prefix typing moves focus only. Repeating a character cycles matching visible rows.
          e.preventDefault();e.stopPropagation();
          const key=e.key.toLocaleLowerCase(),now=Date.now();
          if(now-lastTypedAt>750)typedPrefix='';
          const cycling=typedPrefix && Array.from(typedPrefix).every(char=>char===key);
          typedPrefix=cycling?key:typedPrefix+key;lastTypedAt=now;
          function find(prefix) {
            const offset=prefix.length>1?0:1;
            for(let step=offset;step<rows.length+offset;step++) {
              const candidate=rows[(index+step)%rows.length];
              const label=candidate.querySelector('[data-layer="rename"]');
              if(label && label.textContent.trim().toLocaleLowerCase().startsWith(prefix))return candidate;
            }
            return null;
          }
          let target=find(typedPrefix);
          if(!target && typedPrefix.length>1){typedPrefix=key;target=find(key);}
          if(target)target.focus();
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const next = rows[index + (e.key === 'ArrowDown' ? 1 : -1)];
          if (next) {
            if(e.shiftKey) {
              const id=next.dataset.id;selectRow(id,e,node.dataset.id);
              const replacement=Array.from(container.querySelectorAll('.layer-item')).find(row=>row.dataset.id===id);
              if(replacement)replacement.focus();
            } else next.focus();
          }
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectRow(node.dataset.id,e);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          if(e.altKey)e.preventDefault();
          const b = page.blocks.find(/** Match x.id to node.dataset.id. */ function (x) { return x.id === node.dataset.id; });
          if (b && b.type === 'group') {
            e.preventDefault();
            setGroupCollapsed(b,e.key==='ArrowLeft',e.altKey);
          }
        }
      });
      node.addEventListener('click', /** Handle click for node; run e.target.closest and handlers.onSelect. */ function (e) {
        if (e.target.closest('button,input') || node.querySelector('[data-layer-name-input]')) return;
        typedPrefix='';selectRow(node.dataset.id,e);
      });
      node.addEventListener('dblclick', function (event) {
        if(event.target.closest('input') || !event.target.closest('[data-layer="rename"]'))return;
        event.preventDefault();event.stopPropagation();renameRow(node);
      });
      node.addEventListener('dragstart', /** Handle dragstart for node; run e.dataTransfer.setData and node.classList.add. */ function (e) {
        if(node.querySelector('[data-layer-name-input]')){e.preventDefault();return;}
        dragId = node.dataset.id;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', dragId);
        node.classList.add('dragging');
      });
      node.addEventListener('dragend', /** Handle dragend for node; run node.classList.remove and container.querySelectorAll. */ function () {
        dragId = null;
        node.classList.remove('dragging');
        container.querySelectorAll('.layer-drop-target').forEach(/** Apply n.classList.remove to this entry. */ function (n) {
          n.classList.remove('layer-drop-target');
        });
      });
      node.addEventListener('dragover', /** Handle dragover for node; run e.preventDefault and node.classList.add. */ function (e) {
        e.preventDefault();
        if (!dragId || dragId === node.dataset.id) return;
        node.classList.add('layer-drop-target');
      });
      node.addEventListener('dragleave', /** Handle dragleave for node; run node.classList.remove. */ function () {
        node.classList.remove('layer-drop-target');
      });
      node.addEventListener('drop', /** Handle drop for node; run e.preventDefault and node.classList.remove. */ function (e) {
        e.preventDefault();
        node.classList.remove('layer-drop-target');
        if (!dragId || dragId === node.dataset.id) return;
        const changed = e.altKey ? nestUnder(dragId, node.dataset.id, page)
          : reorderLayer(page, dragId, node.dataset.id, e.clientY < node.getBoundingClientRect().top + node.getBoundingClientRect().height / 2 ? 'after' : 'before');
        if (changed) handlers.onCommit && handlers.onCommit();
      });
    });

    /** Apply one shared state, keeping inherited protection and a single document undo step. */
    function toggleLayers(clicked, field, event) {
      const stateKey=field==='locked'?'locked':'hidden';
      const inherited=block=>layerState(page,block)[stateKey] && !block[field];
      if(inherited(clicked))return;
      const selected=handlers.getSelectedIds?handlers.getSelectedIds():Array.from(container.querySelectorAll('.layer-item')).filter(row=>row.getAttribute('aria-selected')==='true').map(row=>row.dataset.id);
      const ids=new Set(event.shiftKey && selected.includes(clicked.id)?selected:[clicked.id]);
      const value=!clicked[field];
      // Snapshot eligibility: changing a parent must not make later children editable mid-operation.
      const targets=page.blocks.filter(block=>ids.has(block.id) && !inherited(block));
      let changed=false;
      targets.forEach(block=>{if(!!block[field]!==value){block[field]=value;changed=true;}});
      if(changed)handlers.onCommit && handlers.onCommit();
    }

    container.querySelectorAll('[data-layer]').forEach(/** Apply btn.setAttribute and btn.getAttribute to this entry. */ function (btn) {
      if (btn.dataset.layer === 'rename') return;
      btn.setAttribute && btn.setAttribute('aria-label', btn.title || btn.getAttribute('aria-label') || btn.dataset.layer);
      btn.addEventListener('click', /** Handle click for btn; run e.stopPropagation and btn.closest. */ function (e) {
        e.stopPropagation();
        const id = btn.closest('.layer-item').dataset.id;
        const b = page.blocks.find(/** Match x.id to id. */ function (x) { return x.id === id; });
        if (!b) return;
        const act = btn.dataset.layer;
        if (act === 'visible') {
          toggleLayers(b,'layerHidden',e);
        } else if (act === 'label') {
          b.layerLabel = nextLabel(b.layerLabel);
          handlers.onCommit && handlers.onCommit();
        } else if (act === 'lock') {
          toggleLayers(b,'locked',e);
        } else if (act === 'collapse') {
          if(b.type==='group')setGroupCollapsed(b,!b.layerCollapsed,e.altKey);
        } else if (act === 'up' || act === 'down') {
          const siblings = page.blocks.filter(/** Complete page.blocks.filter. */ function (x) {
            return (x.parentId || null) === (b.parentId || null);
          }).sort(/** Complete page.blocks.filter.sort. */ function (a, b) { return (a.zIndex || 0) - (b.zIndex || 0); });
          const index = siblings.indexOf(b);
          const target = siblings[index + (act === 'up' ? 1 : -1)];
          if (target && reorderLayer(page, b.id, target.id, act === 'up' ? 'after' : 'before')) {
            handlers.onCommit && handlers.onCommit();
          }
        } else if (act === 'nest') {
          if (handlers.nestSelectionUnder) handlers.nestSelectionUnder(id);
        } else if (act === 'version') {
          if (handlers.openVersions) handlers.openVersions(b);
        }
      });
    });
  }

  /** Compute layer tools. Returns an array. */
  function layerTools() {
    return [
      {
        id: 'layer-rename',
        label: 'Rename layer',
        category: 'Layers',
        desc: 'Set a custom name for the selected layer.',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b) { ctx.toast('Select a layer.'); return; }
          const next = await ctx.prompt('Layer name', layerDisplayName(b));
          if (next == null) return;
          b.layerName = next.trim();
          ctx.commit();
        },
      },
      {
        id: 'layer-hide',
        label: 'Hide / show layer',
        category: 'Layers',
        desc: 'Toggle visibility of the selected layer.',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b) { ctx.toast('Select a layer.'); return; }
          b.layerHidden = !b.layerHidden;
          ctx.commit();
        },
      },
      {
        id: 'layer-opacity',
        label: 'Layer opacity',
        category: 'Layers',
        desc: 'Set opacity (0–100%).',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b) { ctx.toast('Select a layer.'); return; }
          const v = await ctx.prompt('Opacity %', String(Math.round((b.opacity != null ? b.opacity : 1) * 100)));
          if (v == null) return;
          b.opacity = Math.max(0.05, Math.min(1, (parseFloat(v) || 100) / 100));
          ctx.commit();
        },
      },
      {
        id: 'layer-blend',
        label: 'Blend mode',
        category: 'Layers',
        desc: 'Set mix-blend-mode on the selected layer.',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b) { ctx.toast('Select a layer.'); return; }
          const labels = BLEND_MODES.map(/** Complete BLEND_MODES.map. */ function (m, i) { return (i + 1) + '. ' + m; }).join('\n');
          const pick = await ctx.prompt('Blend mode (number):\n' + labels, '1');
          if (!pick) return;
          b.blendMode = BLEND_MODES[parseInt(pick, 10) - 1] || 'normal';
          ctx.commit();
        },
      },
      {
        id: 'layer-label',
        label: 'Color label',
        category: 'Layers',
        desc: 'Cycle layer color label.',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b) { ctx.toast('Select a layer.'); return; }
          b.layerLabel = nextLabel(b.layerLabel);
          ctx.commit();
        },
      },
      {
        id: 'layer-version-save',
        label: 'Save layer version',
        category: 'Layers',
        desc: 'Snapshot the selected layer for version history.',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b) { ctx.toast('Select a layer.'); return; }
          saveLayerVersion(b);
          ctx.commit();
          ctx.toast('Layer version saved.');
        },
      },
      {
        id: 'layer-version-restore',
        label: 'Layer version history',
        category: 'Layers',
        desc: 'Restore a previous snapshot of this layer.',
        run: /** Compute run. */ async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b) { ctx.toast('Select a layer.'); return; }
          openVersionModal(b, /** Complete openVersionModal; run restoreLayerVersion and ctx.commit. */ function (vid) {
            restoreLayerVersion(b, vid);
            ctx.commit();
            ctx.toast('Layer version restored.');
          });
        },
      },
      {
        id: 'layer-create-group',
        label: 'Create layer group',
        category: 'Layers',
        desc: 'Nest selected layers under a new parent group.',
        run: /** Compute run. */ async function (ctx) {
          if (typeof ctx.groupSelection === 'function') ctx.groupSelection();
          else ctx.toast('Select 2+ layers and use Group.');
        },
      },
    ];
  }

  global.StudioLayers = {
    transformGroup: transformGroup,
    syncGroupBounds: syncGroupBounds,
    canSpaceStack,
    descendants: descendants,
    layerState: layerState,
    effectiveBlocks: effectiveBlocks,
    duplicateLayers: duplicateLayers,
    LABEL_COLORS: LABEL_COLORS,
    BLEND_MODES: BLEND_MODES,
    normalizeLayerFields: normalizeLayerFields,
    layerDisplayName: layerDisplayName,
    buildTree: buildTree,
    layerStyleCss: layerStyleCss,
    createGroupFromBlocks: createGroupFromBlocks,
    reorderLayer: reorderLayer,
    nestUnder: nestUnder,
    saveLayerVersion: saveLayerVersion,
    restoreLayerVersion: restoreLayerVersion,
    openVersionModal: openVersionModal,
    renderLayerListHtml: renderLayerListHtml,
    bindLayerList: bindLayerList,
    layerTools: layerTools,
    reindexZ: reindexZ,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.StudioLayers;
})(typeof window !== 'undefined' ? window : globalThis);
