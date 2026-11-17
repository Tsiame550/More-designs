/* Shared, pure validation for Webworks AI proposals. Never executes model code. */
(function (root, factory) {
  const actions = typeof module === 'object' && module.exports ? require('./layer-actions') : root.LayerActions;
  const api = factory(actions);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.WebworksAssistantPlan = api;
})(typeof globalThis === 'object' ? globalThis : this, function (actions) {
  'use strict';
  const copy = value => JSON.parse(JSON.stringify(value));
  const types = new Set(['text', 'rect', 'frame', 'ellipse']);
  const numbers = { x: [-20000, 20000], y: [-20000, 20000], width: [1, 20000], height: [1, 20000], fontSize: [8, 240], fontWeight: [100, 900], lineHeight: [0.8, 3], letterSpacing: [-10, 40], borderRadius: [0, 1000], borderWidth: [0, 64], opacity: [0, 100], rotation: [-360, 360] };
  function props(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('The proposed properties could not be read.');
    const out = {};
    for (const [key, value] of Object.entries(input)) {
      if (numbers[key]) {
        const [min, max] = numbers[key];
        if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw Error('The proposed ' + key + ' is outside the supported range.');
      } else if (['fill', 'textColor', 'borderColor'].includes(key)) {
        if (typeof value !== 'string' || !/^(#[\da-f]{3,8}|transparent)$/i.test(value) || (value !== 'transparent' && ![4, 5, 7, 9].includes(value.length))) throw Error('The proposal contains an unsupported color.');
      } else if (['text', 'label'].includes(key)) {
        if (typeof value !== 'string' || value.length > (key === 'text' ? 12000 : 160)) throw Error('The proposed text is too long.');
      } else if (key === 'fontFamily') {
        if (typeof value !== 'string' || !/^[\w ,'-]{1,160}$/.test(value)) throw Error('The proposed font could not be used.');
      } else if (key === 'textAlign') {
        if (!['left', 'center', 'right', 'justify'].includes(value)) throw Error('The proposed text alignment could not be used.');
      } else throw Error('The proposal includes an unsupported change: ' + key + '.');
      out[key] = value;
    }
    return out;
  }
  function fingerprint(snap) { return JSON.stringify(snap); }
  function operationsFor(scope = {}) {
    if (['ask', 'review'].includes(scope.task)) return [];
    return ['edit', 'delete', ...actions.operations, ...(!scope.ids?.length ? ['insert', ...(scope.replace === true ? ['replace'] : [])] : [])];
  }
  function validateShape(plan) {
    if (!plan || plan.kind !== 'proposal') throw Error('This reply does not contain a design preview.');
    if (!['edit', 'delete', 'insert', 'replace', ...actions.operations].includes(plan.operation)) throw Error('The AI returned an incomplete proposal: operation must be a supported editing action.');
    for (const key of ['updates','elements','deleteIds']) if (plan[key] !== undefined && !Array.isArray(plan[key])) throw Error('The proposal contains an unreadable ' + key + ' list.');
    if (actions.operations.includes(plan.operation)) {
      if (plan.updates?.length || plan.elements?.length || plan.deleteIds?.length || plan.height != null || plan.placement != null) throw Error('A layer action must contain only its action options and empty unused arrays.');
      actions.validate(plan.operation, plan.action);
      return;
    }
    if (plan.action != null) throw Error('Use a layer action operation for action options.');
    if (plan.placement !== undefined && (plan.operation !== 'insert' || !['front', 'back'].includes(plan.placement))) throw Error('Insertion placement must be front or back.');
    if (plan.operation === 'delete') {
      if (!plan.deleteIds?.length || plan.deleteIds.length > 120 || plan.deleteIds.some(id => typeof id !== 'string' || !id.trim()) || new Set(plan.deleteIds).size !== plan.deleteIds.length || plan.updates?.length || plan.elements?.length || plan.height != null) throw Error('The deletion plan is incomplete. Specify only the exact layer IDs to remove.');
      return;
    }
    if (plan.deleteIds?.length) throw Error('Use the delete operation to remove layers.');
    if (plan.operation === 'edit') {
      if (!Array.isArray(plan.updates) || !plan.updates.length || plan.updates.length > 120 || plan.elements?.length) throw Error('The edit plan is incomplete. Ask for another preview.');
    } else if (!Array.isArray(plan.elements) || !plan.elements.length || plan.elements.length > 120 || plan.updates?.length) {
      throw Error('The composition is incomplete. Ask for another preview.');
    }
    if (plan.operation !== 'edit') {
      let count = 0;
      function validateLayer(raw, depth) {
        if (++count > 120 || depth > 6 || !raw || !types.has(raw.type)) throw Error('This composition contains unsupported or too many layers.');
        const p = props(raw.props);
        for (const key of ['x','y','width','height']) if (p[key] == null) throw Error('The composition is missing layer dimensions.');
        if (raw.children !== undefined) {
          if (!Array.isArray(raw.children) || (raw.children.length && raw.type !== 'frame')) throw Error('Only frames can contain new child layers.');
          raw.children.forEach(child => validateLayer(child, depth + 1));
        }
      }
      plan.elements.forEach(raw => validateLayer(raw, 0));
    }
  }
  function prepare(plan, snap, scope, prefix) {
    if (!plan || plan.kind !== 'proposal') throw Error('This reply does not contain a design preview.');
    if (snap.html) throw Error('This page uses imported HTML. You can ask for a review; native design edits are not available for this page yet.');
    if (snap.breakpoint && snap.breakpoint !== 'desktop') throw Error('Switch to Desktop to make changes to the base design.');
    validateShape(plan);
    if (plan.operation === 'replace' && (!scope.replace || scope.ids.length)) throw Error('Page replacement needs your explicit permission and whole-page scope.');
    if (scope.task === 'review' || scope.task === 'ask') throw Error('This request is read-only. No edits were made.');
    const draft = copy(snap), index = new Map(), permitted = new Set(), visits = new WeakMap();
    if (actions.operations.includes(plan.operation)) {
      const result = actions.apply(plan.operation, plan.action, draft, scope, prefix);
      return { draft, operation: plan.operation, ...result };
    }
    function walk(nodes, locked, selected, path = new Set(), parentId = null) {
      for (const raw of nodes) {
        const node = typeof raw === 'string' ? draft.elements[raw] : raw;
        if (!node || typeof node.id !== 'string') continue;
        if (path.has(node.id)) throw Error('The layer hierarchy contains a cycle. Request a fresh preview.');
        const inScope = selected || scope.ids.includes(node.id);
        const protectedLayer = locked || !!node.locked || !!node.mainId || !!node._isMain || !!node._groupChild;
        let entry = index.get(node.id);
        if (!entry) { entry = {node,locked:false,parents:new Set()}; index.set(node.id,entry); }
        if (entry.node !== node) entry.ambiguous = true;
        entry.locked = entry.locked || protectedLayer;
        if (parentId) entry.parents.add(parentId);
        if (inScope) permitted.add(node.id);
        const mode = 1 << ((protectedLayer ? 1 : 0) | (inScope ? 2 : 0));
        if ((visits.get(node) || 0) & mode) continue;
        visits.set(node,(visits.get(node) || 0) | mode);
        walk(node.children || [], protectedLayer, inScope, new Set([...path,node.id]), node.id);
      }
    }
    walk(Object.values(draft.elements), false, false);
    if (scope.ids.some(id => !index.has(id))) throw Error('Your selection changed. Ask for a fresh preview.');
    const changes = [], removedIds = new Set();
    if (plan.operation === 'delete') {
      const activeOriginals = new Set([...index.values()].filter(entry => entry.node._groupChild).map(entry => entry.node._origChildId));
      function editingGroup(id, seen = new Set()) {
        if (seen.has(id)) return false;
        seen.add(id);
        const entry = index.get(id);
        return activeOriginals.has(id) || entry.node._editing || entry.node._groupChild || [...entry.parents].some(parent => editingGroup(parent,seen));
      }
      function collect(id) {
        if (removedIds.has(id)) return;
        const entry = index.get(id);
        if (!entry || entry.ambiguous) throw Error('A deletion target could not be identified. Request a fresh preview.');
        if (scope.ids.length && !permitted.has(id)) throw Error('The deletion goes outside your selected scope.');
        if (editingGroup(id)) throw Error('Exit group editing before deleting these layers.');
        if (entry.locked) throw Error('The deletion includes a locked or linked layer. Unlock or detach it first.');
        removedIds.add(id);
        for (const child of entry.node.children || []) collect(typeof child === 'string' ? child : child.id);
      }
      plan.deleteIds.forEach(collect);
      const targets = new Set(plan.deleteIds);
      function covered(id, seen = new Set()) {
        if (seen.has(id)) return false;
        seen.add(id);
        return [...index.get(id).parents].some(parent => targets.has(parent) || covered(parent,seen));
      }
      for (const id of plan.deleteIds.filter(id => !covered(id))) {
        const node = index.get(id).node;
        changes.push({label:'Remove ' + (node.label || node.type),detail:'Delete layer' + (node.children?.length ? ' and its descendants' : '')});
      }
      const cleaned = new WeakSet();
      function prune(node) {
        if (cleaned.has(node)) return;
        cleaned.add(node);
        if (Array.isArray(node.children)) {
          node.children = node.children.filter(child => !removedIds.has(typeof child === 'string' ? child : child.id));
          node.children.filter(child => child && typeof child === 'object').forEach(prune);
        }
      }
      for (const [id,node] of Object.entries(draft.elements)) {
        if (removedIds.has(id) || removedIds.has(node.id)) delete draft.elements[id];
        else prune(node);
      }
      draft.order = draft.order.filter(id => !removedIds.has(id));
      if (Array.isArray(draft.links)) draft.links = draft.links.filter(link => !['sourceId','targetFrameId','scrollTargetId','validationTargetId'].some(key => removedIds.has(link[key])));
    } else if (plan.operation === 'edit') {
      const seen = new Set();
      for (const update of plan.updates) {
        const entry = index.get(update.id);
        if (!entry || entry.ambiguous || seen.has(update.id)) throw Error('A target in this preview could not be identified.');
        if (scope.ids.length && !permitted.has(update.id)) throw Error('The proposal goes outside your selected scope.');
        if (entry.locked || entry.node._groupChild || entry.node.mainId || entry.node._isMain) throw Error('The preview includes a locked or linked layer. Unlock or detach it first.');
        const patch = props(update.props), changed = Object.keys(patch).filter(key => JSON.stringify(entry.node[key]) !== JSON.stringify(patch[key]));
        if (changed.length) { Object.assign(entry.node, patch); changes.push({ label: entry.node.label || entry.node.type, detail: changed.map(key => ({ text: 'Copy', fontSize: 'Type size', fontWeight: 'Type weight', lineHeight: 'Line spacing', letterSpacing: 'Letter spacing', fontFamily: 'Typeface', textColor: 'Text color', fill: 'Fill color', x: 'Horizontal position', y: 'Vertical position', width: 'Width', height: 'Height', borderRadius: 'Corners', borderWidth: 'Border width', borderColor: 'Border color', textAlign: 'Alignment', rotation: 'Rotation', opacity: 'Opacity', label: 'Layer name' }[key] || key)).join(', ') }); }
        seen.add(update.id);
      }
    } else {
      if (scope.ids.length) throw Error('Choose Whole page to add a new composition. Selected-element scope supports edits only.');
      if (plan.operation === 'replace') {
        if ([...index.values()].some(entry => entry.locked)) throw Error('The page contains locked layers. Unlock them before replacing it.');
        draft.elements = {}; draft.order = []; draft.links = [];
      }
      let count = 0;
      function build(raw) {
        ++count;
        const p = raw.props; // validateShape has checked every layer before copying.
        const node = Object.assign({ id: prefix + '-' + count, type: raw.type, label: raw.type, fill: raw.type === 'text' ? 'transparent' : '#f4f3f7', textColor: '#252330', opacity: 100, rotation: 0, borderWidth: 0, fontFamily: 'Inter, system-ui', fontSize: 16, fontWeight: 400, lineHeight: 1.4, textWrap: true, clipContent: false }, p);
        if (raw.children?.length) {
          node.children = raw.children.map(build);
        }
        return node;
      }
      const roots = plan.elements.map(build);
      for (const node of roots) {
        if (draft.elements[node.id]) throw Error('This preview has an invalid layer identifier.');
        draft.elements[node.id] = node;
      }
      draft.order = plan.placement === 'back' ? [...roots.map(node => node.id), ...draft.order] : [...draft.order, ...roots.map(node => node.id)];
      changes.push({ label: (plan.operation === 'replace' ? 'Replace page with ' : 'Add ') + count + ' editable layers', detail: roots.map(n => n.label).slice(0, 4).join(', ') });
    }
    if (plan.height != null) {
      if (scope.ids.length || typeof plan.height !== 'number' || !Number.isFinite(plan.height) || plan.height < 100 || plan.height > 20000 || (plan.operation !== 'replace' && plan.height < snap.height)) throw Error('The proposed page height does not fit this request.');
      if (draft.height !== plan.height) { draft.height = plan.height; changes.push({ label: 'Page height', detail: plan.height + ' px' }); }
    }
    if (!changes.length) throw Error('This proposal does not change the current design.');
    return { draft, changes, operation: plan.operation, removedIds:[...removedIds] };
  }
  return { prepare, fingerprint, validateShape, operationsFor };
});
