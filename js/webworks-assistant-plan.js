/* Shared, pure validation for Webworks AI proposals. Never executes model code. */
(function (root, factory) {
  const actions = typeof module === 'object' && module.exports ? require('./layer-actions') : root.LayerActions;
  const api = factory(actions, root, typeof module === 'object' && module.exports ? require('./auto-responsive') : null);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.WebworksAssistantPlan = api;
})(typeof globalThis === 'object' ? globalThis : this, function (actions, root, responsiveEngine) {
  'use strict';
  const copy = value => JSON.parse(JSON.stringify(value));
  const types = new Set(['text', 'rect', 'frame', 'ellipse', 'image']);
  const numbers = { x: [-20000, 20000], y: [-20000, 20000], width: [1, 20000], height: [1, 20000], fontSize: [8, 240], fontWeight: [100, 900], lineHeight: [0.8, 3], letterSpacing: [-10, 40], borderRadius: [0, 1000], borderWidth: [0, 64], opacity: [0, 100], rotation: [-360, 360] };
  // CSS absolute weights have a numeric equivalent. Relative keywords need
  // inheritance context and must not be guessed. Keep other numeric props strict.
  function normalizeFontWeight(value) {
    if (typeof value !== 'string') return value;
    const weight = value.trim().toLowerCase();
    if (weight === 'normal') return 400;
    if (weight === 'bold') return 700;
    return /^\d+(?:\.\d+)?$/.test(weight) ? Number(weight) : value;
  }
  function props(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('The proposed properties could not be read.');
    const out = {};
    for (const [key, raw] of Object.entries(input)) {
      const value = key === 'fontWeight' ? normalizeFontWeight(raw) : raw;
      if (numbers[key]) {
        const [min, max] = numbers[key];
        if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw Error('The proposed ' + key + ' is outside the supported range. Use a number from ' + min + ' to ' + max + (key === 'fontWeight' ? '; normal (400) and bold (700) are also accepted.' : '.'));
      } else if (['fill', 'textColor', 'borderColor'].includes(key)) {
        if (typeof value !== 'string' || !/^(#[\da-f]{3,8}|transparent)$/i.test(value) || (value !== 'transparent' && ![4, 5, 7, 9].includes(value.length))) throw Error('The proposal contains an unsupported color.');
      } else if (key === 'assetId') {
        if (typeof value !== 'string' || !/^(local:[\w-]{1,100}|upload:[\w-]{1,100}|media:(photos|logos):[a-z0-9-]{1,80})$/.test(value)) throw Error('Use a returned image assetId.');
      } else if (key === 'imageFit') {
        if (!['cover','contain','fill','none'].includes(value)) throw Error('Unsupported image fit.');
      } else if (['imageOffsetX','imageOffsetY'].includes(key)) {
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100) throw Error('Image crop position must be between 0 and 100.');
      } else if (key === 'alt') {
        if (typeof value !== 'string' || value.length > 1000) throw Error('Image alternative text is too long.');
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
  function operationsFor(scope = {}, breakpoint = 'desktop') {
    if (['ask', 'review'].includes(scope.task)) return [];
    return ['edit', 'delete', ...actions.operations, 'batch', ...(!scope.ids?.length ? ['insert', ...(scope.replace === true ? ['replace'] : [])] : [])];
  }
  /** Describe edit permission separately from the wider scene shown for context. */
  function scopeContext(context) {
    if (!Array.isArray(context.elements)) return context;
    const roots = new Set(context.scope?.ids || []), index = new Map(context.elements.map(row => [row.id,row]));
    const editablePage = ['edit','create'].includes(context.scope?.task) && !context.page?.importedHtml && (!context.page?.breakpoint || ['desktop','tablet','mobile'].includes(context.page.breakpoint));
    function within(id, seen = new Set()) {
      if (!roots.size || roots.has(id)) return true;
      if (seen.has(id)) return false;
      seen.add(id);
      const parent = index.get(id)?.parentId;
      return !!parent && within(parent,seen);
    }
    function protectedLayer(id, seen = new Set()) {
      if (seen.has(id)) return true;
      seen.add(id);
      const row = index.get(id);
      return !!row && (!!row.locked || !!row.mainId || !!row._isMain || !!row._groupChild || !!row._editing || (!!row.parentId && protectedLayer(row.parentId,seen)));
    }
    const elements = context.elements.map(row => {
      const inScope = within(row.id), locked = protectedLayer(row.id);
      return {...row,inScope,locked,editable:editablePage && inScope && !locked};
    });
    return {...context,elements,editScope:{
      mode:roots.size?'selection':'page',rootIds:[...roots],
      editableIds:elements.filter(row=>row.editable).map(row=>row.id),
      contextOnlyIds:elements.filter(row=>!row.inScope).map(row=>row.id),
      protectedIds:elements.filter(row=>row.locked).map(row=>row.id),
      complete:!context.truncated && [...roots].every(id=>index.has(id)),
    }};
  }
  /** Preflight known literal targets before returning a model proposal. New
   * result aliases are checked by validateShape and the full snapshot planner. */
  function validateTargets(plan, context) {
    if (!Array.isArray(context.elements)) return;
    const scoped = scopeContext(context), index = new Map(scoped.elements.map(row=>[row.id,row]));
    const steps = plan.operation === 'batch' ? plan.steps : [plan];
    steps.forEach((step, position) => {
      for (const id of targetIds(step)) {
        if (plan.operation === 'batch' && id.startsWith('$')) continue;
        const row = index.get(id), label = row?.label || row?.type || id;
        const prefix = plan.operation === 'batch' ? 'Step '+(position+1)+': ' : '';
        if (!row) throw Object.assign(Error(prefix+'Target '+id+' is not included in the current scene. Use current context IDs or ask for a fresh selection.'),{code:'UNKNOWN_TARGET'});
        if (row.locked) throw Object.assign(Error(prefix+'Layer "'+label+'" is locked, linked or in group editing. Preserve it or ask the user to unlock, detach or finish group editing.'),{code:'PROTECTED_TARGET'});
        if (!row.inScope) throw Object.assign(Error(prefix+'Layer "'+label+'" ('+id+') is outside the selected scope and is context only. Use editScope.editableIds. If the requested result needs this separate layer, return a reply asking for Whole page or a selection containing all involved layers; do not silently omit a required change.'),{code:'OUTSIDE_SCOPE'});
        const patch=step.updates?.find(update=>update.id===id)?.props;
        if(patch && row.type!=='image' && ['assetId','imageFit','imageOffsetX','imageOffsetY','alt'].some(key=>key in patch))throw Error('Image properties require an existing image layer. Choose Whole page to insert a new image instead.');
      }
    });
  }
  const aliasName = /^[a-z][a-z0-9_-]{0,31}$/i;
  const referencePattern = /^\$([a-z][a-z0-9_-]{0,31})(?::(\d{1,3}(?:\/\d{1,3}){0,6}))?$/i;
  const stepFields = new Set(['operation', 'updates', 'elements', 'deleteIds', 'action', 'height', 'placement', 'as']);
  function noChange() { return Object.assign(Error('This proposal does not change the current design.'), {code:'NO_DESIGN_CHANGE'}); }
  function targetIds(step) {
    return [...(step.updates || []).map(update => update?.id), ...(step.deleteIds || []), ...(step.action?.ids || []), ...(step.action?.parentId ? [step.action.parentId] : [])];
  }
  function layerCount(layers) { return (layers || []).reduce((count, layer) => count + 1 + layerCount(layer.children), 0); }
  function validateBatch(plan) {
    if (!Array.isArray(plan.steps) || plan.steps.length < 2 || plan.steps.length > 12) throw Error('A combined proposal needs 2–12 ordered steps.');
    if (plan.updates?.length || plan.elements?.length || plan.deleteIds?.length || plan.action != null || plan.height != null || plan.placement != null) throw Error('A combined proposal contains only steps and empty unused arrays.');
    const aliases = new Set();
    let targets = 0, inserted = 0;
    plan.steps.forEach((step, index) => {
      try {
        if (!step || typeof step !== 'object' || Array.isArray(step) || ['batch','reply','replace'].includes(step.operation)) throw Error('Use a single editing operation in each step; page replacement must be a separate proposal.');
        if (Object.keys(step).some(key => !stepFields.has(key))) throw Error('The step contains unsupported options.');
        validateShape({...step, kind:'proposal'});
        for (const id of targetIds(step)) {
          if (typeof id !== 'string' || !id.trim()) throw Error('Specify exact existing layer IDs or earlier result references.');
          if (id.startsWith('$')) {
            const match = id.match(referencePattern);
            if (!match || !aliases.has(match[1])) throw Error('A result reference must name an earlier step alias.');
          }
        }
        if (step.as !== undefined) {
          if (typeof step.as !== 'string' || !aliasName.test(step.as) || aliases.has(step.as) || step.operation === 'delete') throw Error('Use a unique short alias on a step that produces layers.');
          aliases.add(step.as);
        }
        targets += targetIds(step).length;
        inserted += layerCount(step.elements);
        if (targets > 360 || inserted > 120) throw Error('The combined proposal is too large. Use at most 360 targets and 120 new layers.');
      } catch (error) { throw Error('Step ' + (index + 1) + ': ' + error.message); }
    });
  }
  function validateShape(plan) {
    if (!plan || plan.kind !== 'proposal') throw Error('This reply does not contain a design preview.');
    if (!['edit', 'delete', 'insert', 'replace', 'batch', ...actions.operations].includes(plan.operation)) throw Error('The AI returned an incomplete proposal: operation must be a supported editing action.');
    for (const key of ['updates','elements','deleteIds']) if (plan[key] !== undefined && !Array.isArray(plan[key])) throw Error('The proposal contains an unreadable ' + key + ' list.');
    if (plan.operation === 'batch') { validateBatch(plan); return; }
    if (plan.steps !== undefined && (!Array.isArray(plan.steps) || plan.steps.length)) throw Error('Use batch for a proposal containing steps.');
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
      const ids = new Set();
      for (const update of plan.updates) {
        if (!update || typeof update.id !== 'string' || !update.id.trim() || ids.has(update.id)) throw Error('Specify unique existing layer IDs for each edit.');
        ids.add(update.id); props(update.props);
      }
    } else if (!Array.isArray(plan.elements) || !plan.elements.length || plan.elements.length > 120 || plan.updates?.length) {
      throw Error('The composition is incomplete. Ask for another preview.');
    }
    if (plan.operation !== 'edit') {
      let count = 0;
      function validateLayer(raw, depth) {
        if (++count > 120 || depth > 6 || !raw || !types.has(raw.type)) throw Error('This composition contains unsupported or too many layers.');
        const p = props(raw.props);
        if (raw.type === 'image' && !p.assetId) throw Error('New images require a returned assetId.');
        if (raw.type !== 'image' && ['assetId','imageFit','imageOffsetX','imageOffsetY','alt'].some(key=>key in p)) throw Error('Image properties require an image layer.');
        for (const key of ['x','y','width','height']) if (p[key] == null) throw Error('The composition is missing layer dimensions.');
        if (raw.children !== undefined) {
          if (!Array.isArray(raw.children) || (raw.children.length && raw.type !== 'frame')) throw Error('Only frames can contain new child layers.');
          raw.children.forEach(child => validateLayer(child, depth + 1));
        }
      }
      plan.elements.forEach(raw => validateLayer(raw, 0));
    }
  }
  /** Read identities without changing object children or legacy ID-reference storage. */
  function layerIndex(snap) {
    const index = new Map(), visited = new WeakSet();
    function visit(raw, path = new Set()) {
      const node = typeof raw === 'string' ? snap.elements[raw] : raw;
      if (!node || typeof node.id !== 'string') throw Error('A layer in this proposal could not be identified.');
      if (path.has(node.id)) throw Error('The layer hierarchy contains a cycle.');
      if (index.has(node.id) && index.get(node.id) !== node) throw Error('The layer hierarchy has ambiguous IDs.');
      if (visited.has(node)) return;
      visited.add(node); index.set(node.id, node);
      for (const child of node.children || []) visit(child, new Set([...path, node.id]));
    }
    Object.values(snap.elements).forEach(node => visit(node));
    return index;
  }
  function prepareBatch(plan, snap, scope, prefix, assets) {
    const initial = layerIndex(snap), restricted = scope.ids.length > 0, authorized = new Set();
    function authorize(id) {
      const node = initial.get(id);
      if (!node) throw Error('Your selection changed. Ask for a fresh preview.');
      if (authorized.has(id)) return;
      authorized.add(id);
      for (const child of node.children || []) authorize(typeof child === 'string' ? child : child.id);
    }
    scope.ids.forEach(authorize);
    let draft = copy(snap), selectionIds, created = 0, stepCount = 0, expandedTargets = 0;
    const aliases = new Map(), changes = [];
    function resolve(id, index) {
      if (!id.startsWith('$')) return [id];
      const match = id.match(referencePattern), roots = match && aliases.get(match[1]);
      if (!roots) throw Error('A result reference could not be resolved.');
      let ids = roots;
      if (match[2]) {
        const [root, ...path] = match[2].split('/').map(Number);
        let node = index.get(roots[root]);
        for (const position of path) {
          const child = node?.children?.[position];
          node = index.get(typeof child === 'string' ? child : child?.id);
        }
        ids = node ? [node.id] : [];
      }
      if (!ids.length || ids.some(value => !index.has(value))) throw Error('A referenced result is missing or was removed by an earlier step.');
      return ids;
    }
    function scalar(id, index) {
      const ids = resolve(id, index);
      if (ids.length !== 1) throw Error('This target needs one layer. Use an indexed result reference.');
      return ids[0];
    }
    for (let i = 0; i < plan.steps.length; i++) {
      try {
        const step = copy(plan.steps[i]), index = layerIndex(draft);
        const as = step.as; delete step.as;
        if (step.updates) step.updates.forEach(update => { update.id = scalar(update.id, index); });
        if (step.deleteIds) step.deleteIds = step.deleteIds.flatMap(id => resolve(id, index));
        if (step.action) {
          step.action.ids = step.action.ids.flatMap(id => resolve(id, index));
          if (step.action.parentId) step.action.parentId = scalar(step.action.parentId, index);
        }
        expandedTargets += targetIds(step).length;
        if (expandedTargets > 360) throw Error('The combined proposal targets too many layers after resolving results. Use at most 360 targets.');
        const ids = [...authorized].filter(id => index.has(id));
        if (restricted && !ids.length) throw Error('The selected layers were removed. This step cannot expand to Whole page.');
        const stepScope = {...scope, ids:restricted ? ids : []};
        let result;
        try { result = prepare({...step, kind:'proposal'}, draft, stepScope, prefix + '-step-' + (i + 1), assets); }
        catch (error) { if (error.code !== 'NO_DESIGN_CHANGE') throw error; }
        if (result) {
          const after = layerIndex(result.draft), newIds = [...after.keys()].filter(id => !index.has(id));
          created += newIds.length;
          if (created > 120) throw Error('The combined proposal creates too many layers. Use at most 120 including copied descendants.');
          if (restricted) newIds.forEach(id => authorized.add(id));
          draft = result.draft; changes.push(...result.changes); stepCount++;
          if (result.selectionIds || result.createdIds) selectionIds = result.selectionIds || result.createdIds;
        }
        if (as) {
          const results = result?.selectionIds || result?.createdIds || step.action?.ids || step.updates?.map(update => update.id);
          if (!results?.length) throw Error('This step has no layer results to name.');
          aliases.set(as, results.slice());
        }
      } catch (error) { throw Error('Step ' + (i + 1) + ': ' + error.message + ' No changes were applied.'); }
    }
    // Dictionary/property order is not a design change; array order still is.
    const canonical = value => JSON.stringify(value, (_key, entry) => entry && typeof entry === 'object' && !Array.isArray(entry) ? Object.fromEntries(Object.keys(entry).sort().map(key => [key,entry[key]])) : entry);
    if (!stepCount || canonical(draft) === canonical(snap)) throw noChange();
    const final = layerIndex(draft);
    return {draft, changes, operation:'batch', stepCount, requestedStepCount:plan.steps.length, removedIds:[...initial.keys()].filter(id => !final.has(id)), ...(selectionIds ? {selectionIds:selectionIds.filter(id => final.has(id))} : {})};
  }
  // Existing layout/appearance edits follow the editor's per-device routing.
  const deviceKeys = new Set(['x','y','width','height','fontSize','fill','textColor','visible','opacity','text','fontWeight','textWrap','rotation']);
  function displaySnapshot(snap) { return snap.deviceElements ? {...snap,elements:snap.deviceElements} : snap; }
  function prepareDevice(plan,snap,scope,prefix,assets) {
    if (['ask','review'].includes(scope.task)) throw Error('This request is read-only. No edits were made.');
    if (!operationsFor(scope,snap.breakpoint).includes(plan.operation)) throw Error('This operation is outside the current scope.');
    if (!snap.deviceElements) throw Error('The active device layout is missing. Refresh the canvas and retry.');
    if(plan.operation==='batch')return prepareBatch(plan,snap,scope,prefix,assets);
    const view=displaySnapshot(snap);
    const prepared=prepare(plan,{...view,breakpoint:'desktop'},scope,prefix,assets);
    const bp=snap.breakpoint;
    const shared=['delete','duplicate','group','ungroup','reorder','reparent','replace'].includes(plan.operation);
    const baseDraft=shared?prepare({...plan,height:undefined},{...snap,breakpoint:'desktop',deviceElements:undefined,width:snap.desktopWidth || 1440},scope,prefix,assets).draft:snap;
    const beforeIndex=layerIndex(view),baseIndex=layerIndex(baseDraft),originalIndex=layerIndex(snap);
    function copiedChildren(rows,children) {
      return rows.map((row,index)=>{
        if(typeof row==='string')return children[index]?.id || row;
        const child=children.find(child=>child.id===row.id) || children[index];
        if(!child)return null;
        return {...row,id:child.id,...(row.children?{children:copiedChildren(row.children,child.children || [])}:{})};
      }).filter(Boolean);
    }
    function merge(before,after,base) {
      if (!originalIndex.has(after.id)) {
        const node=copy(base || after);
        node.responsive={...node.responsive,[bp]:{...node.responsive?.[bp]}};
        for(const key of ['x','y','width','height','fontSize','textWrap','rotation'])if(after[key]!==undefined)node.responsive[bp][key]=copy(after[key]);
        if(after.children){node.children=after.children.map(child=>typeof child==='string'?child:merge(beforeIndex.get(child.id),child,baseIndex.get(child.id)));node.responsive[bp].children=copy(after.children);}
        for(const override of Object.values(node.responsive))if(override.children)override.children=copiedChildren(override.children,node.children || []);
        return node;
      }
      const node=copy(base);
      for(const key of Object.keys(after)) {
        if(['children','responsive','id','type'].includes(key) || JSON.stringify(before?.[key])===JSON.stringify(after[key]))continue;
        if(deviceKeys.has(key)) {
          node.responsive={...node.responsive,[bp]:{...node.responsive?.[bp],[key]:copy(after[key])}};
        } else node[key]=copy(after[key]);
      }
      if(after.children)node.children=after.children.map(child=>{
        if(typeof child==='string')return child;
        return merge(beforeIndex.get(child.id),child,baseIndex.get(child.id));
      });
      if(after.children && JSON.stringify(before?.children)!==JSON.stringify(after.children))node.responsive={...node.responsive,[bp]:{...node.responsive?.[bp],children:copy(after.children)}};
      return node;
    }
    const elements={};
    for(const [id,node] of Object.entries(prepared.draft.elements))elements[id]=merge(beforeIndex.get(id),node,baseIndex.get(id));
    if(shared) {
      const live=layerIndex(prepared.draft),parents=new Map(),seen=new WeakSet();
      for(const node of live.values())for(const child of node.children || [])parents.set(typeof child==='string'?child:child.id,node.id);
      function clean(node) {
        if(!node || typeof node!=='object' || seen.has(node))return;seen.add(node);
        for(const override of Object.values(node.responsive || {}))if(override.children) {
          override.children=override.children.filter(child=>parents.get(typeof child==='string'?child:child.id)===node.id);
          override.children.forEach(clean);
        }
        (node.children || []).forEach(clean);
      }
      Object.values(elements).forEach(clean);
    }
    prepared.draft={...prepared.draft,breakpoint:bp,elements};
    if(root.CanvasFeatures?.resolveSnapshot)prepared.draft.deviceElements=root.CanvasFeatures.resolveSnapshot(prepared.draft).elements;
    else {
      const engine=responsiveEngine || root.AutoResponsive;
      const map=snap.autoFit===false?{}:engine.computeLayout({elements,layerOrder:prepared.draft.order,baseWidth:snap.desktopWidth || 1440,targetWidth:snap.width}).map;
      prepared.draft.deviceElements=Object.fromEntries(Object.entries(elements).map(([id,node])=>[id,{...node,...map[id],...node.responsive?.[bp]}]));
    }
    return prepared;
  }
  function prepare(plan, snap, scope, prefix, assets = {}) {
    if (!plan || plan.kind !== 'proposal') throw Error('This reply does not contain a design preview.');
    if (snap.html) throw Error('This page uses imported HTML. You can ask for a review; native design edits are not available for this page yet.');
    if (['tablet','mobile'].includes(snap.breakpoint)) return prepareDevice(plan,snap,scope,prefix,assets);
    if (snap.breakpoint && snap.breakpoint !== 'desktop') throw Error('Unsupported design breakpoint.');
    validateShape(plan);
    if (plan.operation === 'replace' && (!scope.replace || scope.ids.length)) throw Error('Page replacement needs your explicit permission and whole-page scope.');
    if (scope.task === 'review' || scope.task === 'ask') throw Error('This request is read-only. No edits were made.');
    if (plan.operation === 'batch') return prepareBatch(plan, snap, scope, prefix, assets);
    function imagePatch(patch, type, previous) {
      if (['assetId','imageFit','imageOffsetX','imageOffsetY','alt'].some(key=>key in patch) && type !== 'image') throw Error('Image properties require an image layer.');
      if (!patch.assetId) return patch;
      const asset=Object.hasOwn(assets,patch.assetId) && assets[patch.assetId];
      if (!asset || typeof asset.src !== 'string' || !/^data:image\/(png|jpeg|webp|gif|avif);base64,/.test(asset.src)) throw Error('The requested image is unavailable. Search again or choose another upload.');
      return {...patch,src:asset.src,assetSource:copy(asset.source || {}),alt:patch.alt ?? asset.name ?? '',imageFit:patch.imageFit || previous?.imageFit || (asset.kind==='logo'?'contain':'cover')};
    }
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
        const protectedLayer = locked || !!node.locked || !!node.mainId || !!node._isMain || !!node._groupChild || !!node._editing;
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
    const changes = [], removedIds = new Set(), createdIds = [];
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
        const patch = imagePatch(props(update.props),entry.node.type,entry.node), changed = Object.keys(patch).filter(key => JSON.stringify(entry.node[key]) !== JSON.stringify(patch[key]));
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
        if (index.has(prefix + '-' + count)) throw Error('This preview has an invalid layer identifier.');
        const p = imagePatch(props(raw.props),raw.type);
        const node = Object.assign({ id: prefix + '-' + count, type: raw.type, label: raw.type, fill: raw.type === 'text' ? 'transparent' : '#f4f3f7', textColor: '#252330', opacity: 100, rotation: 0, borderWidth: 0, fontFamily: 'Inter, system-ui', fontSize: 16, fontWeight: 400, lineHeight: 1.4, textWrap: true, clipContent: false }, p);
        if (raw.type==='image') { node.fill='transparent';node.imageOffsetX=p.imageOffsetX ?? 50;node.imageOffsetY=p.imageOffsetY ?? 50; }
        if (raw.children?.length) {
          node.children = raw.children.map(build);
        }
        return node;
      }
      const roots = plan.elements.map(build);
      createdIds.push(...roots.map(node => node.id));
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
    if (!changes.length) throw noChange();
    return { draft, changes, operation: plan.operation, removedIds:[...removedIds], ...(createdIds.length ? {createdIds} : {}) };
  }
  return { prepare, displaySnapshot, fingerprint, validateShape, operationsFor, scopeContext, validateTargets };
});
