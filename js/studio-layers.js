/* studio-layers.js — Layer panel: hierarchy, visibility, blend, versions */
(function (global) {
  'use strict';

  function megInspectPrompt(label, def, opts) {
    if (typeof global !== 'undefined' && global.StudioInspect && global.StudioInspect.prompt) {
      return global.StudioInspect.prompt(label, def, opts);
    }
    if (typeof window !== 'undefined' && window.StudioInspect && window.StudioInspect.prompt) {
      return window.StudioInspect.prompt(label, def, opts);
    }
    const p = (typeof global !== 'undefined' && global.prompt) || (typeof window !== 'undefined' && window.prompt);
    return Promise.resolve(p ? p(label, def != null ? def : '') : null);
  }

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

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function uid(prefix) {
    return (prefix || 'lv') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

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

  function layerDisplayName(b, blockLabelFn) {
    normalizeLayerFields(b);
    if (b.layerName && b.layerName.trim()) return b.layerName.trim();
    return blockLabelFn ? blockLabelFn(b) : (b.type || 'Layer');
  }

  function labelColor(id) {
    const row = LABEL_COLORS.find(function (c) { return c.id === id; });
    return row ? row.color : 'transparent';
  }

  function nextLabel(id) {
    const i = LABEL_COLORS.findIndex(function (c) { return c.id === (id || ''); });
    return LABEL_COLORS[(i + 1) % LABEL_COLORS.length].id;
  }

  function buildTree(blocks) {
    const nodes = Object.create(null);
    (blocks || []).forEach(function (b) {
      normalizeLayerFields(b);
      nodes[b.id] = { block: b, children: [] };
    });
    const roots = [];
    (blocks || []).forEach(function (b) {
      const node = nodes[b.id];
      if (!node) return;
      if (b.parentId && nodes[b.parentId] && b.parentId !== b.id && !isDescendant({ blocks: blocks }, b.id, b.parentId)) nodes[b.parentId].children.push(node);
      else roots.push(node);
    });
    function sortNodes(list) {
      list.sort(function (a, b) { return (b.block.zIndex || 0) - (a.block.zIndex || 0); });
      list.forEach(function (n) { sortNodes(n.children); });
    }
    sortNodes(roots);
    return roots;
  }

  function flattenTree(nodes, depth, out) {
    depth = depth || 0;
    out = out || [];
    nodes.forEach(function (n) {
      out.push({ node: n, depth: depth });
      if (!n.block.layerCollapsed) flattenTree(n.children, depth + 1, out);
    });
    return out;
  }

  function filterTree(nodes, query, blockLabelFn) {
    if (!query) return flattenTree(nodes);
    const q = query.toLowerCase();
    function walk(list, depth) {
      const out = [];
      list.forEach(function (n) {
        const name = layerDisplayName(n.block, blockLabelFn).toLowerCase();
        const type = (n.block.type || '').toLowerCase();
        const match = name.indexOf(q) >= 0 || type.indexOf(q) >= 0;
        const childMatches = walk(n.children, depth + 1);
        if (match || childMatches.length) {
          out.push({ node: n, depth: depth });
          childMatches.forEach(function (c) { out.push(c); });
        }
      });
      return out;
    }
    return walk(nodes, 0);
  }

  function layerStyleCss(b) {
    normalizeLayerFields(b);
    const parts = [];
    if (b.blendMode && b.blendMode !== 'normal') parts.push('mix-blend-mode:' + b.blendMode);
    return parts.join(';');
  }

  function boundsOfBlocks(blocks) {
    let x1 = Infinity;
    let y1 = Infinity;
    let x2 = -Infinity;
    let y2 = -Infinity;
    blocks.forEach(function (b) {
      x1 = Math.min(x1, b.x || 0);
      y1 = Math.min(y1, b.y || 0);
      x2 = Math.max(x2, (b.x || 0) + (b.width || 0));
      y2 = Math.max(y2, (b.y || 0) + (b.height || 0));
    });
    if (!isFinite(x1)) return { x: 0, y: 0, width: 100, height: 100 };
    return { x: x1, y: y1, width: Math.max(40, x2 - x1), height: Math.max(40, y2 - y1) };
  }

  function createGroupFromBlocks(page, blockIds, createBlock, nextZIndex) {
    if (!page || !blockIds || blockIds.length < 2) return null;
    const blocks = blockIds.map(function (id) {
      return (page.blocks || []).find(function (b) { return b.id === id; });
    }).filter(function (b) {
      return b && !layerState(page, b).locked && !blockIds.some(function (id) {
        return id !== b.id && isDescendant(page, id, b.id);
      });
    });
    if (blocks.length < 2) return null;
    const bounds = boundsOfBlocks(descendants(page, blocks.map(function (b) { return b.id; })));
    const maxZ = blocks.reduce(function (m, b) { return Math.max(m, b.zIndex || 0); }, 0);
    const group = createBlock('group', {
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      layerName: 'Group',
      parentId: blocks.every(function (b) { return b.parentId === blocks[0].parentId; }) ? blocks[0].parentId : null,
      zIndex: maxZ,
    });
    page.blocks.push(group);
    const gid = group.id;
    blocks.forEach(function (b) {
      b.parentId = gid;
      b.groupId = gid;
    });
    reindexZ(page);
    return group;
  }

  // Block coordinates stay in page space, including descendants of groups.
  function descendants(page, ids) {
    const selected = new Set(ids || []);
    let changed = true;
    while (changed) {
      changed = false;
      (page.blocks || []).forEach(function (b) {
        if (selected.has(b.parentId) && !selected.has(b.id)) {
          selected.add(b.id);
          changed = true;
        }
      });
    }
    return (page.blocks || []).filter(function (b) { return selected.has(b.id); });
  }

  function layerState(page, block) {
    const byId = new Map((page.blocks || []).map(function (b) { return [b.id, b]; }));
    const visited = new Set();
    let hidden = false, locked = false;
    let current = block;
    while (current && !visited.has(current.id)) {
      visited.add(current.id);
      hidden = hidden || !!current.layerHidden;
      locked = locked || !!current.locked || !!current.fromMaster;
      current = byId.get(current.parentId);
    }
    return { hidden: hidden, locked: locked };
  }

  function effectiveBlocks(blocks) {
    const page = { blocks: blocks };
    const resolved=blocks.map(function (b) {
      const state = layerState(page, b);
      return Object.assign({}, b, { layerHidden: state.hidden, locked: state.locked });
    });
    const compositor=global.StudioCompositing||(typeof require==='function'?require('./studio-compositing'):null);
    return compositor?compositor.resolve(resolved):resolved;
  }

  function reindexZ(page) {
    function visit(nodes, out) {
      nodes.slice().reverse().forEach(function (n) {
        out.push(n.block);
        visit(n.children, out);
      });
      return out;
    }
    visit(buildTree(page.blocks), []).forEach(function (b, i) { b.zIndex = i + 1; });
  }

  function reorderLayer(page, dragId, targetId, place) {
    if (!page || dragId === targetId) return false;
    const blocks = page.blocks || [];
    const drag = blocks.find(function (b) { return b.id === dragId; });
    const target = blocks.find(function (b) { return b.id === targetId; });
    if (!drag || !target || isDescendant(page, drag.id, target.id)) return false;
    if (layerState(page, drag).locked || layerState(page, target).locked) return false;
    const moving = descendants(page, [dragId]);
    const movingIds = new Set(moving.map(function (b) { return b.id; }));
    const sorted = blocks.slice().sort(function (a, b) { return (a.zIndex || 0) - (b.zIndex || 0); });
    const without = sorted.filter(function (b) { return !movingIds.has(b.id); });
    const targetIds = new Set(descendants(page, [targetId]).map(function (b) { return b.id; }));
    const ti = place === 'after'
      ? without.reduce(function (last, b, i) { return targetIds.has(b.id) ? i : last; }, -1) + 1
      : without.findIndex(function (b) { return b.id === targetId; });
    drag.parentId = target.parentId || null;
    drag.groupId = drag.parentId;
    without.splice.apply(without, [ti, 0].concat(sorted.filter(function (b) { return movingIds.has(b.id); })));
    without.forEach(function (b, i) { b.zIndex = i + 1; });
    reindexZ(page);
    return true;
  }

  function nestUnder(childId, parentId, page) {
    const child = (page.blocks || []).find(function (b) { return b.id === childId; });
    const parent = (page.blocks || []).find(function (b) { return b.id === parentId; });
    if (!child || !parent || parent.type !== 'group' || child.id === parent.id) return false;
    if (layerState(page, child).locked || layerState(page, parent).locked) return false;
    if (isDescendant(page, child.id, parent.id)) return false;
    child.parentId = parent.id;
    child.groupId = parent.id;
    parent.layerCollapsed = false;
    reindexZ(page);
    return true;
  }

  function isDescendant(page, ancestorId, blockId) {
    const visited = new Set();
    let cur = (page.blocks || []).find(function (b) { return b.id === blockId; });
    while (cur && cur.parentId && !visited.has(cur.id)) {
      visited.add(cur.id);
      if (cur.parentId === ancestorId) return true;
      cur = (page.blocks || []).find(function (b) { return b.id === cur.parentId; });
    }
    return false;
  }

  function transformGroup(page, group, props) {
    if (group.type !== 'group') return;
    const x = props.x != null ? props.x : group.x;
    const y = props.y != null ? props.y : group.y;
    const sx = props.width != null ? props.width / Math.max(1, group.width) : 1;
    const sy = props.height != null ? props.height / Math.max(1, group.height) : 1;
    descendants(page, [group.id]).forEach(function (b) {
      if (b.id === group.id || layerState(page, b).locked) return;
      b.x = x + (b.x - group.x) * sx;
      b.y = y + (b.y - group.y) * sy;
      b.width *= sx;
      b.height *= sy;
      if (b.fontSize != null && (sx !== 1 || sy !== 1)) b.fontSize *= Math.min(sx, sy);
    });
  }

  function syncGroupBounds(page) {
    const groups = (page.blocks || []).filter(function (b) { return b.type === 'group'; });
    const done = new Set();
    function update(group, visiting) {
      if (done.has(group.id) || visiting.has(group.id)) return;
      visiting.add(group.id);
      const children = page.blocks.filter(function (b) { return b.parentId === group.id; });
      children.filter(function (b) { return b.type === 'group'; }).forEach(function (b) { update(b, visiting); });
      if (children.length) Object.assign(group, boundsOfBlocks(children));
      visiting.delete(group.id);
      done.add(group.id);
    }
    groups.forEach(function (g) { update(g, new Set()); });
  }

  function duplicateLayers(page, ids, cloneBlock) {
    const sources = descendants(page, ids).sort(function (a, b) { return (a.zIndex || 0) - (b.zIndex || 0); });
    const copies = sources.map(function (b) { return cloneBlock(b); });
    const remap = new Map(sources.map(function (b, i) { return [b.id, copies[i].id]; }));
    const topZ = Math.max.apply(null, [0].concat(page.blocks.map(function (b) { return b.zIndex || 0; })));
    copies.forEach(function (b, i) {
      b.parentId = remap.get(sources[i].parentId) || sources[i].parentId || null;
      b.groupId = b.parentId;
      b.zIndex = topZ + i + 1;
      if (b.threadNext) b.threadNext = remap.get(b.threadNext) || null;
    });
    page.blocks.push.apply(page.blocks, copies);
    reindexZ(page);
    return ids.map(function (id) { return remap.get(id); }).filter(Boolean);
  }

  function snapshotBlock(b) {
    const keys = [
      'x', 'y', 'width', 'height', 'opacity', 'blendMode', 'rotation', 'text', 'src',
      'fontSize', 'fontFamily', 'fontWeight', 'color', 'align', 'fill', 'objectFit',
      'layerName', 'layerHidden', 'layerLabel', 'parentId', 'borderRadius',
    ];
    const snap = {};
    keys.forEach(function (k) {
      if (b[k] != null) snap[k] = b[k];
    });
    return snap;
  }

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

  function restoreLayerVersion(b, versionId) {
    if (!b || !b.layerVersions) return false;
    const v = b.layerVersions.find(function (x) { return x.id === versionId; });
    if (!v || !v.snapshot) return false;
    Object.assign(b, v.snapshot);
    return true;
  }

  async function openVersionModal(b, onRestore) {
    normalizeLayerFields(b);
    if (!b.layerVersions.length) {
      await MoreDialog.alert('No saved versions for this layer yet.');
      return;
    }
    const overlay = global.document.createElement('div');
    overlay.className = 'studio-layer-overlay';
    const rows = b.layerVersions.map(function (v, i) {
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
    function close() { overlay.remove(); }
    overlay.querySelector('.studio-layer-close').addEventListener('click', close);
    overlay.querySelector('.studio-layer-cancel').addEventListener('click', close);
    overlay.querySelectorAll('.studio-layer-version-row').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (onRestore) onRestore(btn.dataset.vid);
        close();
      });
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
  }

  function renderLayerRow(b, depth, opts) {
    opts = opts || {};
    const state = opts.page ? layerState(opts.page, b) : { hidden: b.layerHidden, locked: b.locked };
    const inheritedLock = state.locked && !b.locked;
    const inheritedHidden = state.hidden && !b.layerHidden;
    const selected = (opts.selectedIds || []).indexOf(b.id) >= 0;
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
      '<button type="button" class="layer-eye" data-layer="visible"' + (inheritedHidden ? ' disabled' : '') + ' title="' + (inheritedHidden ? 'Hidden by parent group' : b.layerHidden ? 'Show' : 'Hide') + '">' +
      (state.hidden ? '○' : '●') + '</button>' +
      '<button type="button" class="layer-label-dot" data-layer="label" title="Color label" style="' + dotStyle + '"></button>' +
      (isGroup ? '<button type="button" class="layer-folder" data-layer="collapse" aria-label="' + (b.layerCollapsed ? 'Expand group' : 'Collapse group') + '" aria-expanded="' + !b.layerCollapsed + '">' + (b.layerCollapsed ? '▸' : '▾') + '</button>' : '<span class="layer-type" title="' + esc(b.type) + '">' + typeIcon + '</span>') +
      '<span class="layer-label" data-layer="rename" title="Double-click to rename">' + name + '</span>' +
      (opacity < 100 ? '<span class="layer-meta">' + opacity + '%</span>' : '') +
      '<span class="layer-actions">' +
      '<button type="button" data-layer="up" title="Bring forward">▲</button>' +
      '<button type="button" data-layer="down" title="Send back">▼</button>' +
      '<button type="button" data-layer="nest" title="Nest selected under this">⊞</button>' +
      '<button type="button" data-layer="version" title="Version history">⏱</button>' +
      '<button type="button" data-layer="lock"' + (inheritedLock ? ' disabled' : '') + ' title="' + (inheritedLock ? 'Locked by parent group' : b.locked ? 'Unlock' : 'Lock') + '">' +
      (state.locked
        ? '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 7V5a2.5 2.5 0 015 0v2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>'
        : '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 7V5a2.5 2.5 0 014.8-.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>') +
      '</button>' +
      '</span></div>';
  }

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
    return flat.map(function (row) {
      return renderLayerRow(row.node.block, row.depth, Object.assign({}, opts, { page: page }));
    }).join('');
  }

  function bindLayerList(container, page, handlers) {
    if (!container || !page) return;
    let dragId = null;

    container.querySelectorAll('.layer-item').forEach(function (node) {
      node.addEventListener('keydown', function (e) {
        if (e.target !== node) return;
        if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Enter', ' '].indexOf(e.key) >= 0) e.stopPropagation();
        const rows = Array.from(container.querySelectorAll('.layer-item'));
        const index = rows.indexOf(node);
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const next = rows[index + (e.key === 'ArrowDown' ? 1 : -1)];
          if (next) next.focus();
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handlers.onSelect && handlers.onSelect(node.dataset.id, e.shiftKey || e.ctrlKey || e.metaKey);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          const b = page.blocks.find(function (x) { return x.id === node.dataset.id; });
          if (b && b.type === 'group') {
            e.preventDefault();
            b.layerCollapsed = e.key === 'ArrowLeft';
            handlers.onCommit && handlers.onCommit();
          }
        }
      });
      node.addEventListener('click', function (e) {
        if (e.target.closest('button')) return;
        handlers.onSelect && handlers.onSelect(node.dataset.id, e.shiftKey || e.ctrlKey || e.metaKey);
      });
      node.addEventListener('dblclick', async function (e) {
        const label = e.target.closest('[data-layer="rename"]');
        if (!label) return;
        const b = page.blocks.find(function (x) { return x.id === node.dataset.id; });
        if (!b) return;
        const next = handlers.prompt
          ? await handlers.prompt('Layer name', layerDisplayName(b, handlers.blockLabelFn))
          : await megInspectPrompt('Layer name', layerDisplayName(b, handlers.blockLabelFn));
        if (next == null) return;
        b.layerName = next.trim();
        handlers.onCommit && handlers.onCommit();
      });
      node.addEventListener('dragstart', function (e) {
        dragId = node.dataset.id;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', dragId);
        node.classList.add('dragging');
      });
      node.addEventListener('dragend', function () {
        dragId = null;
        node.classList.remove('dragging');
        container.querySelectorAll('.layer-drop-target').forEach(function (n) {
          n.classList.remove('layer-drop-target');
        });
      });
      node.addEventListener('dragover', function (e) {
        e.preventDefault();
        if (!dragId || dragId === node.dataset.id) return;
        node.classList.add('layer-drop-target');
      });
      node.addEventListener('dragleave', function () {
        node.classList.remove('layer-drop-target');
      });
      node.addEventListener('drop', function (e) {
        e.preventDefault();
        node.classList.remove('layer-drop-target');
        if (!dragId || dragId === node.dataset.id) return;
        const changed = e.altKey ? nestUnder(dragId, node.dataset.id, page)
          : reorderLayer(page, dragId, node.dataset.id, e.clientY < node.getBoundingClientRect().top + node.getBoundingClientRect().height / 2 ? 'after' : 'before');
        if (changed) handlers.onCommit && handlers.onCommit();
      });
    });

    container.querySelectorAll('[data-layer]').forEach(function (btn) {
      if (btn.dataset.layer === 'rename') return;
      btn.setAttribute && btn.setAttribute('aria-label', btn.title || btn.getAttribute('aria-label') || btn.dataset.layer);
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        const id = btn.closest('.layer-item').dataset.id;
        const b = page.blocks.find(function (x) { return x.id === id; });
        if (!b) return;
        const act = btn.dataset.layer;
        if (act === 'visible') {
          b.layerHidden = !b.layerHidden;
          handlers.onCommit && handlers.onCommit();
        } else if (act === 'label') {
          b.layerLabel = nextLabel(b.layerLabel);
          handlers.onCommit && handlers.onCommit();
        } else if (act === 'lock') {
          b.locked = !b.locked;
          handlers.onCommit && handlers.onCommit();
        } else if (act === 'collapse') {
          b.layerCollapsed = !b.layerCollapsed;
          handlers.onCommit && handlers.onCommit();
        } else if (act === 'up' || act === 'down') {
          const siblings = page.blocks.filter(function (x) {
            return (x.parentId || null) === (b.parentId || null);
          }).sort(function (a, b) { return (a.zIndex || 0) - (b.zIndex || 0); });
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

  function layerTools() {
    return [
      {
        id: 'layer-rename',
        label: 'Rename layer',
        category: 'Layers',
        desc: 'Set a custom name for the selected layer.',
        run: async function (ctx) {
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
        run: async function (ctx) {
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
        run: async function (ctx) {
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
        run: async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b) { ctx.toast('Select a layer.'); return; }
          const labels = BLEND_MODES.map(function (m, i) { return (i + 1) + '. ' + m; }).join('\n');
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
        run: async function (ctx) {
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
        run: async function (ctx) {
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
        run: async function (ctx) {
          const b = ctx.selectedBlock();
          if (!b) { ctx.toast('Select a layer.'); return; }
          openVersionModal(b, function (vid) {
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
        run: async function (ctx) {
          if (typeof ctx.groupSelection === 'function') ctx.groupSelection();
          else ctx.toast('Select 2+ layers and use Group.');
        },
      },
    ];
  }

  global.StudioLayers = {
    transformGroup: transformGroup,
    syncGroupBounds: syncGroupBounds,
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
