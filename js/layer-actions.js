/* Deterministic layer actions on disposable drafts. No DOM, network or history. */
(function (root, factory) {
  const layout = typeof module === 'object' && module.exports ? require('./layer-layout') : root.LayerLayout;
  const api = factory(layout);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LayerActions = api;
})(typeof globalThis === 'object' ? globalThis : this, function (layout) {
  'use strict';
  const operations = ['move', 'resize', 'scale', 'align', 'distribute', 'duplicate', 'group', 'ungroup', 'reorder', 'reparent'];
  const copy = value => JSON.parse(JSON.stringify(value));
  const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const idOf = child => typeof child === 'string' ? child : child.id;
  const fields = {
    move: ['dx', 'dy'], resize: ['width', 'height'], scale: ['factor', 'scaleAppearance'],
    align: ['direction', 'reference'], distribute: ['axis'], duplicate: ['dx', 'dy'],
    group: ['label'], ungroup: [], reorder: ['direction'], reparent: ['parentId'],
  };

  function finite(value, min, max, name) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw Error('The action needs a valid ' + name + '.');
  }
  function choice(value, values, name) {
    if (!values.includes(value)) throw Error('Choose a supported ' + name + ': ' + values.join(', ') + '.');
  }
  function validate(operation, action) {
    if (!operations.includes(operation) || !action || typeof action !== 'object' || Array.isArray(action)) throw Error('The layer action could not be read.');
    const ids = action.ids;
    if (!Array.isArray(ids) || !ids.length || ids.length > 120 || ids.some(id => typeof id !== 'string' || !id.trim()) || new Set(ids).size !== ids.length) throw Error('Specify the exact unique layer IDs for this action.');
    for (const key of Object.keys(action)) if (key !== 'ids' && !fields[operation].includes(key)) throw Error('Unsupported ' + operation + ' option: ' + key + '.');
    if (operation === 'move' || operation === 'duplicate') {
      if (operation === 'move' && action.dx == null && action.dy == null) throw Error('A move needs dx or dy in canvas pixels.');
      for (const key of ['dx', 'dy']) if (action[key] !== undefined) finite(action[key], -20000, 20000, key);
    }
    if (operation === 'resize') {
      if (ids.length !== 1 || (action.width == null && action.height == null)) throw Error('Resize one layer with a width or height.');
      for (const key of ['width', 'height']) if (action[key] !== undefined) finite(action[key], 1, 20000, key);
    }
    if (operation === 'scale') {
      finite(action.factor, 0.01, 10, 'scale factor');
      if (action.scaleAppearance !== undefined && typeof action.scaleAppearance !== 'boolean') throw Error('scaleAppearance must be true or false.');
    }
    if (operation === 'align') {
      choice(action.direction, ['left', 'center-h', 'right', 'top', 'center-v', 'bottom'], 'alignment');
      if (action.reference !== undefined) choice(action.reference, ['auto', 'artboard', 'selection'], 'alignment reference');
    }
    if (operation === 'distribute') choice(action.axis, ['h', 'v'], 'distribution axis');
    if (operation === 'group' && action.label !== undefined && (typeof action.label !== 'string' || !action.label.trim() || action.label.length > 160)) throw Error('Use a short group label.');
    if (operation === 'reorder') choice(action.direction, ['front', 'back', 'forward', 'backward'], 'stacking direction');
    if (operation === 'reparent' && typeof action.parentId !== 'string') throw Error('Specify a container parentId, or an empty string for the page.');
  }

  function rotate(x, y, angle) {
    const radians = angle * Math.PI / 180, c = Math.cos(radians), s = Math.sin(radians);
    return { x: x * c - y * s, y: x * s + y * c };
  }
  function bounds(pose, node) {
    const radians = pose.angle * Math.PI / 180;
    const width = Math.abs(node.width * Math.cos(radians)) + Math.abs(node.height * Math.sin(radians));
    const height = Math.abs(node.width * Math.sin(radians)) + Math.abs(node.height * Math.cos(radians));
    return { x: pose.x - width / 2, y: pose.y - height / 2, width, height };
  }
  function union(boxes) {
    const x = Math.min(...boxes.map(box => box.x)), y = Math.min(...boxes.map(box => box.y));
    return { x, y, width: Math.max(...boxes.map(box => box.x + box.width)) - x, height: Math.max(...boxes.map(box => box.y + box.height)) - y };
  }

  /** Index nested object children and legacy page-coordinate ID references. */
  function graph(draft) {
    const entries = new Map(), references = new Set(), scanned = new WeakSet();
    function scan(node) {
      if (!node || scanned.has(node)) return;
      scanned.add(node);
      for (const child of node.children || []) {
        references.add(idOf(child));
        if (typeof child === 'object') scan(child);
      }
    }
    Object.values(draft.elements).forEach(scan);
    function walk(raw, parent, path = new Set()) {
      const reference = typeof raw === 'string', node = reference ? draft.elements[raw] : raw;
      if (!node || typeof node.id !== 'string') throw Error('The layer hierarchy has a missing target. Request a fresh preview.');
      if (path.has(node.id)) throw Error('The layer hierarchy contains a cycle.');
      if (entries.has(node.id)) throw Error('The layer hierarchy has ambiguous IDs or multiple parents.');
      const entry = { node, parent, reference, children: [] };
      entries.set(node.id, entry);
      entry.children = (node.children || []).map(child => walk(child, entry, new Set([...path, node.id])));
      return entry;
    }
    const roots = [...new Set([...draft.order, ...Object.keys(draft.elements)])].filter(id => !references.has(id));
    roots.forEach(id => walk(draft.elements[id], null));
    for (const node of Object.values(draft.elements)) if (entries.has(node.id) && entries.get(node.id).node !== node) throw Error('The layer hierarchy has ambiguous IDs.');
    // A reference cycle with no root must not disappear from validation.
    if (Object.values(draft.elements).some(node => !entries.has(node.id))) throw Error('The layer hierarchy is disconnected or cyclic.');
    return entries;
  }
  function world(entry) {
    const n = entry.node, x = n.x + n.width / 2, y = n.y + n.height / 2, angle = n.rotation || 0;
    const flipH = !!n.flipH, flipV = !!n.flipV;
    if (!entry.parent || entry.reference) return { x, y, angle, flipH, flipV };
    const parent = world(entry.parent), point = rotate((x - entry.parent.node.width / 2) * (parent.flipH ? -1 : 1), (y - entry.parent.node.height / 2) * (parent.flipV ? -1 : 1), parent.angle);
    return { x: parent.x + point.x, y: parent.y + point.y, angle: parent.angle + (parent.flipH !== parent.flipV ? -angle : angle), flipH: parent.flipH !== flipH, flipV: parent.flipV !== flipV };
  }
  function setWorld(entry, pose) {
    const n = entry.node;
    let patch;
    if (!entry.parent || entry.reference) patch = { x: pose.x - n.width / 2, y: pose.y - n.height / 2, rotation: pose.angle, flipH: !!pose.flipH, flipV: !!pose.flipV };
    else {
      const parent = world(entry.parent), point = rotate(pose.x - parent.x, pose.y - parent.y, -parent.angle);
      patch = { x: point.x * (parent.flipH ? -1 : 1) + entry.parent.node.width / 2 - n.width / 2, y: point.y * (parent.flipV ? -1 : 1) + entry.parent.node.height / 2 - n.height / 2, rotation: (pose.angle - parent.angle) * (parent.flipH !== parent.flipV ? -1 : 1), flipH: parent.flipH !== !!pose.flipH, flipV: parent.flipV !== !!pose.flipV };
    }
    for (const [key, value] of Object.entries(patch)) {
      const changed = typeof value === 'boolean' ? value !== !!n[key] : Math.abs(value - (n[key] || 0)) > 1e-8;
      if (changed) n[key] = value;
    }
  }
  function descendants(entry) { return [entry, ...entry.children.flatMap(descendants)]; }
  function ancestors(entry) { return entry.parent ? [entry.parent, ...ancestors(entry.parent)] : []; }
  function translate(entry, dx, dy) {
    const pose = world(entry);
    setWorld(entry, { ...pose, x: pose.x + dx, y: pose.y + dy });
    for (const child of descendants(entry).slice(1)) if (child.reference) { child.node.x += dx; child.node.y += dy; }
  }

  function apply(operation, action, draft, scope, prefix) {
    validate(operation, action);
    const before = JSON.stringify(draft), entries = graph(draft), permitted = new Set();
    const originalGeometry = new Map([...entries.values()].map(entry => [entry.node.id, JSON.stringify(['x', 'y', 'width', 'height', 'rotation'].map(key => entry.node[key]))]));
    const activeOriginals = new Set([...entries.values()].filter(entry => entry.node._groupChild).map(entry => entry.node._origChildId));
    for (const id of scope.ids) {
      if (!entries.has(id)) throw Error('Your selection changed. Request a fresh preview.');
      descendants(entries.get(id)).forEach(entry => permitted.add(entry.node.id));
    }
    function editable(entry, subtree = false) {
      if (!entry) throw Error('An action target could not be identified. Request a fresh preview.');
      for (const item of subtree ? descendants(entry) : [entry]) {
        if (scope.ids.length && !permitted.has(item.node.id)) throw Error('The action goes outside your selected scope. Choose Whole page.');
        if ([item, ...ancestors(item)].some(row => row.node.locked || row.node.mainId || row.node._isMain)) throw Error('The action includes a locked or linked layer. Unlock or detach it first.');
        if ([item, ...ancestors(item)].some(row => row.node._editing || row.node._groupChild || activeOriginals.has(row.node.id))) throw Error('Exit group editing before changing these layers.');
      }
    }
    let targets = action.ids.map(id => entries.get(id));
    targets.forEach(entry => editable(entry, true));
    const wanted = new Set(action.ids);
    targets = targets.filter(entry => !ancestors(entry).some(parent => wanted.has(parent.node.id)));
    for (const entry of targets.flatMap(descendants)) {
      for (const key of ['x', 'y', 'width', 'height']) finite(entry.node[key], key === 'width' || key === 'height' ? 0 : -100000, 100000, 'layer ' + key);
      if (entry.node.rotation !== undefined) finite(entry.node.rotation, -100000, 100000, 'layer rotation');
    }
    const changedLayouts = new Set(), removedIds = [], result = {};
    let count = 0;
    const usedIds = new Set([...entries.keys(), ...(draft.links || []).map(link => link.id)]);
    function freshId() {
      if (typeof prefix !== 'string' || !/^[\w-]{1,160}$/.test(prefix)) throw Error('The preview identity could not be allocated.');
      const id = prefix + '-action-' + ++count;
      if (usedIds.has(id)) throw Error('This preview has an invalid layer identifier.');
      usedIds.add(id);
      return id;
    }
    function siblings(parent) { return parent ? parent.node.children : draft.order; }
    function layoutChange(parent) {
      if (parent?.node.autoLayout?.enabled) { editable(parent, true); changedLayouts.add(parent); }
    }
    function freePosition(entry) {
      if (entry.parent?.node.autoLayout?.enabled) throw Error('This layer is positioned by auto layout. Reorder it or change its container layout instead.');
    }
    function remove(entry) {
      const list = siblings(entry.parent), index = list.findIndex(child => idOf(child) === entry.node.id);
      if (index < 0) throw Error('The target is missing from its container order.');
      list.splice(index, 1);
      delete draft.elements[entry.node.id];
      draft.order = draft.order.filter(id => id !== entry.node.id);
    }
    function attach(entry, parent, at) {
      entry.parent = parent; entry.reference = false;
      if (has(entry.node, 'parentId')) entry.node.parentId = parent?.node.id || null;
      if (parent) parent.node.children.splice(at ?? parent.node.children.length, 0, entry.node);
      else {
        Object.defineProperty(draft.elements, entry.node.id, { value: entry.node, enumerable: true, configurable: true, writable: true });
        draft.order.splice(at ?? draft.order.length, 0, entry.node.id);
      }
    }
    const boxes = () => targets.map(entry => bounds(world(entry), entry.node));

    if (operation === 'move') {
      targets.forEach(freePosition);
      targets.forEach(entry => translate(entry, action.dx || 0, action.dy || 0));
    } else if (operation === 'resize') {
      const entry = targets[0];
      if (entry.parent?.node.autoLayout?.enabled) editable(entry.parent, true);
      for (const key of ['width', 'height']) if (action[key] !== undefined) entry.node[key] = action[key];
      // Fill sizing would override the requested dimension on the next layout pass.
      if (entry.parent?.node.autoLayout?.enabled) { entry.node.alSizing = 'fixed'; entry.node.alCounterSizing = 'fixed'; }
      layoutChange(entry); layoutChange(entry.parent);
    } else if (operation === 'scale') {
      targets.forEach(freePosition);
      const origin = union(boxes()), factor = action.factor;
      const rows = targets.flatMap(descendants).map(entry => ({ entry, pose: world(entry) }));
      for (const { entry } of rows) {
        const n = entry.node;
        n.width *= factor; n.height *= factor;
        if (action.scaleAppearance !== false) {
          for (const key of ['fontSize', 'letterSpacing', 'borderWidth', 'borderRadius', 'cornerRadius', 'strokeWidth', 'padding', 'paddingX', 'paddingY']) if (typeof n[key] === 'number') n[key] *= factor;
          for (const span of n.textSpans || []) if (typeof span.fontSize === 'number') span.fontSize *= factor;
        }
        if (n.autoLayout) {
          for (const key of ['gap', 'rowGap', 'columnGap', 'padding', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft']) if (typeof n.autoLayout[key] === 'number') n.autoLayout[key] *= factor;
          if (n.autoLayout.padding && typeof n.autoLayout.padding === 'object') for (const key of Object.keys(n.autoLayout.padding)) n.autoLayout.padding[key] *= factor;
        }
        for (const point of n.points || []) {
          point.x *= factor; point.y *= factor;
          for (const key of ['cpIn', 'cpOut']) if (point[key]) { point[key].x *= factor; point[key].y *= factor; }
        }
      }
      for (const { entry, pose } of rows) setWorld(entry, { ...pose, x: origin.x + (pose.x - origin.x) * factor, y: origin.y + (pose.y - origin.y) * factor });
    } else if (operation === 'align') {
      targets.forEach(freePosition);
      const reference = action.reference || 'auto', artboard = reference === 'artboard' || (reference === 'auto' && targets.length === 1);
      const box = artboard ? { x: 0, y: 0, width: draft.width, height: draft.height } : union(boxes());
      const horizontal = ['left', 'center-h', 'right'].includes(action.direction), axis = horizontal ? 'x' : 'y', size = horizontal ? 'width' : 'height';
      const edge = ['left', 'top'].includes(action.direction) ? 0 : ['right', 'bottom'].includes(action.direction) ? 1 : 0.5;
      const desired = box[axis] + box[size] * edge;
      targets.forEach(entry => {
        const b = bounds(world(entry), entry.node), delta = desired - (b[axis] + b[size] * edge);
        translate(entry, horizontal ? delta : 0, horizontal ? 0 : delta);
      });
    } else if (operation === 'distribute') {
      if (targets.length < 3) throw Error('Select at least three independent layers to distribute.');
      targets.forEach(freePosition);
      const horizontal = action.axis === 'h', axis = horizontal ? 'x' : 'y', size = horizontal ? 'width' : 'height';
      const items = targets.map(entry => ({ entry, box: bounds(world(entry), entry.node) })).sort((a, b) => a.box[axis] - b.box[axis]);
      const begin = items[0].box[axis], end = Math.max(...items.map(item => item.box[axis] + item.box[size]));
      const gap = (end - begin - items.reduce((sum, item) => sum + item.box[size], 0)) / (items.length - 1);
      let cursor = begin;
      for (const item of items) {
        const delta = cursor - item.box[axis];
        translate(item.entry, horizontal ? delta : 0, horizontal ? 0 : delta);
        cursor += item.box[size] + gap;
      }
    } else if (operation === 'reorder') {
      const parents = new Set(targets.map(entry => entry.parent));
      if (parents.size !== 1) throw Error('Reorder layers within one shared container.');
      const parent = targets[0].parent; layoutChange(parent);
      const list = siblings(parent), selected = new Set(targets.map(entry => entry.node.id));
      if (action.direction === 'front' || action.direction === 'back') {
        const picked = list.filter(child => selected.has(idOf(child))), rest = list.filter(child => !selected.has(idOf(child)));
        list.splice(0, list.length, ...(action.direction === 'front' ? [...rest, ...picked] : [...picked, ...rest]));
      } else {
        const forward = action.direction === 'forward';
        for (let i = forward ? list.length - 2 : 1; forward ? i >= 0 : i < list.length; i += forward ? -1 : 1) {
          const next = i + (forward ? 1 : -1);
          if (selected.has(idOf(list[i])) && !selected.has(idOf(list[next]))) [list[i], list[next]] = [list[next], list[i]];
        }
      }
    } else if (operation === 'reparent') {
      const parent = action.parentId ? entries.get(action.parentId) : null;
      if (action.parentId) {
        editable(parent);
        if (!['frame', 'group', 'component', 'form-container'].includes(parent.node.type) || parent.node.buttonType) throw Error('Choose an editable container as the new parent.');
        if (!Array.isArray(parent.node.children)) parent.node.children = [];
        if (targets.some(entry => entry === parent || ancestors(parent).includes(entry))) throw Error('A container cannot be moved into itself or its descendants.');
      }
      for (const entry of targets) {
        if (entry.parent === parent) continue;
        const pose = world(entry); layoutChange(entry.parent); layoutChange(parent);
        remove(entry); attach(entry, parent); setWorld(entry, pose);
        entry.node.alSizing = 'fixed'; entry.node.alCounterSizing = 'fixed';
      }
      result.selectionIds = targets.map(entry => entry.node.id);
    } else if (operation === 'group') {
      if (targets.length < 2 || new Set(targets.map(entry => entry.parent)).size !== 1) throw Error('Group at least two sibling layers in one container.');
      const parent = targets[0].parent; layoutChange(parent);
      const list = siblings(parent);
      targets.sort((a, b) => list.findIndex(child => idOf(child) === a.node.id) - list.findIndex(child => idOf(child) === b.node.id));
      const at = list.findIndex(child => idOf(child) === targets.at(-1).node.id) - targets.length + 1;
      const poses = targets.map(entry => world(entry));
      const parentPose = parent ? world(parent) : { x: 0, y: 0, angle: 0 };
      const localBoxes = targets.map((entry, i) => {
        const p = poses[i], relative = parent ? rotate(p.x - parentPose.x, p.y - parentPose.y, -parentPose.angle) : p;
        return bounds({ x: relative.x * (parentPose.flipH ? -1 : 1) + (parent ? parent.node.width / 2 : 0), y: relative.y * (parentPose.flipV ? -1 : 1) + (parent ? parent.node.height / 2 : 0), angle: (p.angle - parentPose.angle) * (parentPose.flipH !== parentPose.flipV ? -1 : 1) }, entry.node);
      });
      const box = union(localBoxes);
      const group = { node: { id: freshId(), type: 'group', label: action.label || 'Group', ...box, rotation: 0, opacity: 100, fill: 'transparent', borderWidth: 0, children: [] }, parent, reference: false, children: targets };
      targets.forEach(remove); attach(group, parent, at);
      targets.forEach((entry, i) => { attach(entry, group); setWorld(entry, poses[i]); });
      result.selectionIds = [group.node.id];
    } else if (operation === 'ungroup') {
      if (targets.some(entry => entry.node.type !== 'group' || !entry.children.length)) throw Error('Choose nonempty groups to ungroup.');
      result.selectionIds = [];
      for (const entry of targets) {
        const parent = entry.parent; layoutChange(parent);
        const list = siblings(parent), at = list.findIndex(child => idOf(child) === entry.node.id);
        const children = entry.children.map(child => ({ child, pose: world(child) }));
        remove(entry); removedIds.push(entry.node.id);
        children.forEach(({ child, pose }, i) => {
          delete draft.elements[child.node.id]; draft.order = draft.order.filter(id => id !== child.node.id);
          attach(child, parent, at + i); setWorld(child, pose); result.selectionIds.push(child.node.id);
        });
      }
      if (draft.links) draft.links = draft.links.filter(link => !['sourceId', 'targetFrameId', 'scrollTargetId', 'validationTargetId'].some(key => removedIds.includes(link[key])));
    } else if (operation === 'duplicate') {
      if (targets.flatMap(descendants).length > 120) throw Error('Duplicate at most 120 layers in one preview.');
      const ids = new Map(), names = new Map(), usedNames = new Set([...entries.values()].map(entry => entry.node.formName).filter(Boolean));
      function clone(entry, parent) {
        const n = copy(entry.node), original = n.id;
        n.id = freshId(); ids.set(original, n.id);
        if (n.type === 'form-container') {
          const oldName = n.formName || 'form-' + original;
          let name = oldName + '-copy', suffix = 2;
          while (usedNames.has(name)) name = oldName + '-copy-' + suffix++;
          usedNames.add(name); names.set(oldName, name); n.formName = name;
        }
        const result = { node: n, parent, reference: false, children: [] };
        result.children = entry.children.map(child => clone(child, result));
        n.children = result.children.map(child => child.node);
        return result;
      }
      const copies = targets.map(entry => clone(entry, entry.parent));
      const originalRows = targets.flatMap(descendants), copiedRows = copies.flatMap(descendants);
      copiedRows.forEach((entry, i) => setWorld(entry, world(originalRows[i])));
      function remap(entry) {
        const n = entry.node;
        for (const key of ['mainId', 'parentId', 'targetFrameId', 'scrollTargetId', 'validationTargetId']) if (ids.has(n[key])) n[key] = ids.get(n[key]);
        if (names.has(n.formRef)) n.formRef = names.get(n.formRef);
        if (n.slots) n.slots = Object.fromEntries(Object.entries(n.slots).map(([id, value]) => [ids.get(id) || id, value]));
        for (const variant of n.variants || []) if (variant.childOverrides) variant.childOverrides = Object.fromEntries(Object.entries(variant.childOverrides).map(([id, value]) => [ids.get(id) || id, value]));
        entry.children.forEach(remap);
      }
      copies.forEach((entry, i) => {
        remap(entry); const parent = targets[i].parent; layoutChange(parent);
        const at = siblings(parent).findIndex(child => idOf(child) === targets[i].node.id) + 1;
        attach(entry, parent, at); translate(entry, action.dx ?? 20, action.dy ?? 20);
        entry.node.label = (entry.node.label || entry.node.type) + ' Copy';
      });
      if (draft.links) {
        const links = draft.links.filter(link => ids.has(link.sourceId)).map(link => {
          const cloned = copy(link); cloned.id = freshId();
          for (const key of ['sourceId', 'targetFrameId', 'scrollTargetId', 'validationTargetId']) if (ids.has(cloned[key])) cloned[key] = ids.get(cloned[key]);
          return cloned;
        });
        draft.links.push(...links);
      }
      result.selectionIds = copies.map(entry => entry.node.id);
    }

    // Use the editor's own solver so flow containers agree in preview and Apply.
    const reflow = entry => {
      const current = graph(draft).get(entry.node.id);
      for (const child of descendants(current).slice(1)) if (child.reference) {
        const pose = world(child), list = child.parent.node.children;
        list[list.findIndex(raw => idOf(raw) === child.node.id)] = child.node;
        child.reference = false; setWorld(child, pose);
        delete draft.elements[child.node.id]; draft.order = draft.order.filter(id => id !== child.node.id);
      }
      current.node.children = layout.layoutChildren(current.node);
      changedLayouts.delete(entry);
    };
    [...changedLayouts].sort((a, b) => ancestors(b).length - ancestors(a).length).forEach(reflow);
    for (const entry of graph(draft).values()) {
      if (originalGeometry.get(entry.node.id) === JSON.stringify(['x', 'y', 'width', 'height', 'rotation'].map(key => entry.node[key]))) continue;
      for (const key of ['x', 'y', 'width', 'height']) finite(entry.node[key], key === 'width' || key === 'height' ? 0 : -100000, 100000, 'resulting ' + key);
      if (entry.node.rotation !== undefined) finite(entry.node.rotation, -100000, 100000, 'resulting rotation');
    }
    if (JSON.stringify(draft) === before) throw Object.assign(Error('This proposal does not change the current design.'), {code:'NO_DESIGN_CHANGE'});
    return { ...result, removedIds, changes: [{ label: ({ move: 'Move layers', resize: 'Resize layer', scale: 'Scale layers', align: 'Align layers', distribute: 'Distribute layers', duplicate: 'Duplicate layers', group: 'Group layers', ungroup: 'Ungroup layers', reorder: 'Change layer order', reparent: 'Move layers to container' })[operation], detail: targets.map(entry => entry.node.label || entry.node.type).slice(0, 4).join(', ') }] };
  }

  /** Supply the model with the same visual bounds used by deterministic actions. */
  function describe(snap) {
    const output = new Map();
    for (const [id, entry] of graph(snap)) {
      const pose = world(entry), box = bounds(pose, entry.node);
      if ([pose.angle, ...Object.values(box)].every(Number.isFinite)) output.set(id, { bounds:box, worldRotation:pose.angle });
    }
    return output;
  }
  return { operations, validate, apply, describe };
});
