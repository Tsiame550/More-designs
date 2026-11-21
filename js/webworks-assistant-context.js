/* Live scene context and bounded visual capture for the design assistant. */
(function (root, factory) {
  const actions = typeof module === 'object' && module.exports ? require('./layer-actions') : root.LayerActions;
  const plans = typeof module === 'object' && module.exports ? require('./webworks-assistant-plan') : root.WebworksAssistantPlan;
  const timing = typeof module === 'object' && module.exports ? require('./webworks-assistant-timing') : root.WebworksAssistantTiming;
  const api = factory(root, actions, plans, timing);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.WebworksAssistantContext = api;
})(typeof globalThis === 'object' ? globalThis : this, function (root, actions, plans, timing) {
  'use strict';
  const MAX_LAYERS = 180;
  const MAX_CONTEXT = 140000;
  const fields = [
    'id','type','label','text','x','y','width','height','rotation','fill','textColor',
    'fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','textAlign',
    'borderRadius','borderColor','borderWidth','opacity','visible','locked','mainId','_isMain','_groupChild','_editing',
    'layout','direction','gap','padding','alignItems','justifyContent','clipContent','imageFit',
    'flipH','flipV','alSizing','alCounterSizing','assetId','alt','imageOffsetX','imageOffsetY',
    'placeholder','fieldLabel','helperText','inputType','required','disabled',
  ];
  const number = value => Number.isFinite(Number(value)) ? Number(value) : 0;
  const intersects = (a, b) => a && b && a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

  function build(snap, options = {}) {
    snap=plans.displaySnapshot(snap);
    const rows = [], seen = new Set(), childRefs = new Set();
    const elements = snap.elements || {};
    let geometry;
    if (!snap.breakpoint || snap.breakpoint === 'desktop') {
      try { geometry = actions.describe(snap); } catch (_) { /* Partial/legacy scenes still provide their readable layer context. */ }
    }
    const scanned = new Set();
    function scan(el) {
      if (!el || scanned.has(el)) return;
      scanned.add(el);
      for (const child of el.children || []) {
        childRefs.add(typeof child === 'string' ? child : child.id);
        if (typeof child === 'object') scan(child);
      }
    }
    Object.values(elements).forEach(scan);
    function visit(raw, parentId, parentBounds, relative, inheritedLock, layoutManaged = false) {
      if (!raw || seen.has(raw.id) || rows.length >= 20000) return;
      seen.add(raw.id);
      const el = options.resolve ? options.resolve(raw) || raw : raw;
      const row = {};
      for (const key of fields) {
        if (el[key] == null) continue;
        const value = el[key];
        if (typeof value === 'string') {
          row[key] = value.slice(0, key === 'text' ? 2000 : 240);
          if (row[key].length < value.length) row.contentTruncated = true;
        } else if (typeof value === 'number' || typeof value === 'boolean') row[key] = value;
      }
      row.id = raw.id;
      row.parentId = parentId || null;
      row.coordinateSpace = relative ? 'parent' : 'page';
      row.layoutManaged = layoutManaged;
      if (el.autoLayout && typeof el.autoLayout === 'object') {
        row.autoLayout = {};
        for (const key of ['enabled','direction','gap','align','justify','spacingMode','columns']) {
          const value = el.autoLayout[key];
          if (typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value)) || typeof value === 'string') row.autoLayout[key] = typeof value === 'string' ? value.slice(0,80) : value;
        }
        if (el.autoLayout.padding && typeof el.autoLayout.padding === 'object') row.autoLayout.padding = Object.fromEntries(['top','right','bottom','left'].filter(key => Number.isFinite(el.autoLayout.padding[key])).map(key => [key,el.autoLayout.padding[key]]));
      }
      row.bounds = {
        x: number(el.x) + (relative ? parentBounds.x : 0),
        y: number(el.y) + (relative ? parentBounds.y : 0),
        width: Math.max(0, number(el.width)), height: Math.max(0, number(el.height)),
      };
      const fallbackBounds = row.bounds, visualGeometry = geometry?.get(raw.id);
      if (visualGeometry) { row.bounds = visualGeometry.bounds; row.worldRotation = visualGeometry.worldRotation; }
      row.boundsMode = visualGeometry ? 'visual' : 'unrotated';
      row.locked = !!(inheritedLock || raw.locked || raw.mainId || raw._isMain || raw._groupChild || raw._editing || el.locked || el.mainId || el._isMain || el._groupChild || el._editing);
      row.zIndex = rows.length;
      row.childIds = (el.children || []).map(child => typeof child === 'string' ? child : child.id).filter(Boolean);
      rows.push(row);
      for (const child of el.children || []) {
        const reference = typeof child === 'string';
        visit(reference ? elements[child] : child, row.id, fallbackBounds, !reference, row.locked, !!el.autoLayout?.enabled);
      }
    }
    const order = snap.order || Object.keys(elements);
    order.filter(id => !childRefs.has(id)).forEach(id => visit(elements[id], null, null, false, false));
    order.forEach(id => visit(elements[id], null, null, false, false));
    const index = new Map(rows.map(row => [row.id, row]));
    const selectedIds = (options.selectedIds || options.scope?.ids || []).slice(0, 120);
    const selected = new Set(selectedIds), ancestors = new Set(), descendants = new Set();
    for (const id of selected) {
      let parent = index.get(id)?.parentId;
      while (parent && !ancestors.has(parent)) { ancestors.add(parent); parent = index.get(parent)?.parentId; }
      const queue = [...(index.get(id)?.childIds || [])];
      while (queue.length) {
        const child = queue.pop();
        if (descendants.has(child)) continue;
        descendants.add(child); queue.push(...(index.get(child)?.childIds || []));
      }
    }
    const selection = selectedIds.map(id => index.get(id)).filter(Boolean).map(row => ({id:row.id,label:row.label || row.type,parentId:row.parentId,bounds:row.bounds}));
    const request = String(options.request || '').toLowerCase();
    const named = row => [row.id, row.label].some(value => typeof value === 'string' && value.length >= 3 && request.includes(value.toLowerCase()));
    function priority(row) {
      if (selected.has(row.id)) return 0;
      if (descendants.has(row.id)) return 1;
      if (ancestors.has(row.id)) return 2;
      if (named(row)) return 3;
      if (selection.some(s => intersects(row.bounds, {x:s.bounds.x-160,y:s.bounds.y-160,width:s.bounds.width+320,height:s.bounds.height+320}))) return 4;
      return intersects(row.bounds, options.viewport) ? 5 : 6;
    }
    const ranked = rows.map(row => ({row,priority:priority(row)})).sort((a,b) => a.priority-b.priority || a.row.zIndex-b.row.zIndex);
    const chosen = [];
    let used = 0;
    for (const {row} of ranked) {
      const size = JSON.stringify(row).length;
      if (chosen.length >= MAX_LAYERS || used + size > MAX_CONTEXT) break;
      chosen.push(row); used += size;
    }
    let context = {
      page:{id:snap.page,name:options.pageName || 'Page',width:snap.width,height:snap.height,importedHtml:!!snap.html,breakpoint:snap.breakpoint},
      pages:(options.pages || []).slice(0,80).map(page => ({id:page.id,name:String(page.name || 'Page').slice(0,160)})), scope:options.scope,
      selection, viewport:options.viewport || null,
      elements:chosen, scene:{totalLayers:rows.length,includedLayers:chosen.length,rootOrder:order.slice(0,200),coordinateUnits:'canvas pixels; page-relative bounds are visual when boundsMode is visual, otherwise unrotated'},
      assets:(options.assets || []).slice(0,40).map(asset => ({id:asset.id,name:String(asset.name || '').slice(0,160),width:number(asset.width),height:number(asset.height)})),
      truncated:chosen.length < rows.length || rows.some(row => row.contentTruncated),
    };
    if (snap.html && root.DOMParser) {
      const doc = new root.DOMParser().parseFromString(snap.html,'text/html');
      doc.querySelectorAll('script,style,noscript,template').forEach(el => el.remove());
      context.importedDocument = {title:doc.title.slice(0,200),text:(doc.body.textContent || '').replace(/\s+/g,' ').trim().slice(0,6000),source:'HTML text only; visual capture unavailable'};
    }
    context = plans.scopeContext(context);
    while (context.elements.length && JSON.stringify(context).length > 170000) {
      context.elements.pop(); context.truncated = true;
      context = plans.scopeContext(context);
    }
    context.scene.includedLayers = context.elements.length;
    return context;
  }

  let renderer;
  function loadRenderer() {
    if (root.html2canvas) return Promise.resolve(root.html2canvas);
    if (!renderer) renderer = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/js/vendor/html2canvas/html2canvas.min.js';
      script.onload = () => root.html2canvas ? resolve(root.html2canvas) : reject(Error('Capture renderer unavailable'));
      script.onerror = () => reject(Error('Capture renderer unavailable'));
      document.head.append(script);
    }).catch(error => { renderer = null; throw error; });
    return renderer;
  }
  function bounded(promise, signal, deadline) {
    signal?.throwIfAborted();
    return new Promise((resolve,reject) => {
      let settled = false;
      const finish = (done,value) => {
        if (settled) return;
        settled = true; clearTimeout(timer); signal?.removeEventListener('abort',abort); done(value);
      };
      const abort = () => finish(reject,signal.reason || Error('Capture stopped'));
      const timer = setTimeout(() => finish(reject,Error('Canvas capture timed out')),Math.max(0,deadline-Date.now()));
      signal?.addEventListener('abort',abort,{once:true});
      Promise.resolve(promise).then(value => finish(resolve,value),error => finish(reject,error));
    });
  }

  async function capture(snap, context, signal) {
    const unavailable = reason => ({status:'unavailable',reason,images:[]});
    if (snap.html) return unavailable('imported-html');
    if (!root.CanvasOverlay?.capture) return unavailable('renderer-unavailable');
    const surface = document.getElementById('canvas-surface');
    if (!surface) return unavailable('renderer-unavailable');
    const whole = {x:0,y:0,width:snap.width,height:snap.height};
    const views = [{label:'Whole canvas',bounds:whole}];
    const images = [];
    const deadline = Date.now()+timing.capture;
    if (context.selection.length) {
      const boxes = context.selection.map(row => row.bounds);
      const x = Math.max(0, Math.min(...boxes.map(b => b.x))-64);
      const y = Math.max(0, Math.min(...boxes.map(b => b.y))-64);
      const right = Math.min(snap.width, Math.max(...boxes.map(b => b.x+b.width))+64);
      const bottom = Math.min(snap.height, Math.max(...boxes.map(b => b.y+b.height))+64);
      if (right > x && bottom > y && (right-x < snap.width*.8 || bottom-y < snap.height*.8)) views.push({label:'Selection and surroundings',bounds:{x,y,width:right-x,height:bottom-y}});
    }
    try {
      const html2canvas = await bounded(loadRenderer(),signal,deadline);
      signal?.throwIfAborted();
      for (const view of views) {
        signal?.throwIfAborted();
        const native = root.CanvasOverlay.capture(view.bounds);
        if (!native) return unavailable('renderer-unavailable');
        const bounds = view.bounds;
        const scale = Math.min(1,1536/Math.max(bounds.width,bounds.height));
        const canvas = await bounded(html2canvas(surface, {
          x:bounds.x,y:bounds.y,width:bounds.width,height:bounds.height,scale,
          backgroundColor:'#ffffff',logging:false,useCORS:true,allowTaint:false,imageTimeout:2000,
          ignoreElements:el => el.tagName === 'IFRAME' || el.matches('.sv-sel-chrome,#sv-multi-sel,.sel-label,.sel-handle,.rot-handle,.sv-motion-badge,#canvas-empty'),
          onclone(doc) {
            const clone = doc.getElementById('canvas-surface');
            doc.body.append(clone);
            Object.assign(clone.style,{position:'absolute',left:'0',top:'0',width:snap.width+'px',height:snap.height+'px',transform:'none',boxShadow:'none'});
            clone.classList.add('wa-canvas-capture');
            const style = doc.createElement('style');
            style.textContent = '.wa-canvas-capture::before,.wa-canvas-capture::after{display:none!important}.wa-canvas-capture *{animation:none!important;transition:none!important;caret-color:transparent!important}';
            doc.head.append(style);
            const old = clone.querySelector('#canvas-overlay');
            const layer = doc.createElement('canvas');
            layer.width = native.width; layer.height = native.height;
            layer.getContext('2d').drawImage(native,0,0);
            Object.assign(layer.style,{position:'absolute',left:bounds.x+'px',top:bounds.y+'px',width:bounds.width+'px',height:bounds.height+'px',zIndex:'4000',pointerEvents:'none'});
            if (old) old.replaceWith(layer); else clone.append(layer);
          },
        }),signal,deadline);
        signal?.throwIfAborted();
        const data = canvas.toDataURL('image/jpeg',.82).split(',')[1];
        if (!data || data.length > 1400000) return unavailable('image-too-large');
        images.push({label:view.label,mimeType:'image/jpeg',data,width:canvas.width,height:canvas.height,bounds});
      }
      return {status:surface.querySelector('iframe,video')?'partial':'available',reason:surface.querySelector('iframe,video')?'embedded-content':undefined,images};
    } catch (error) {
      if (signal?.aborted) throw error;
      if (images.length) return {status:'partial',reason:'capture-incomplete',images};
      return unavailable('capture-failed');
    }
  }
  /** Detached preview content: the native painter plus existing DOM form controls. */
  function renderSnapshot(snap, maxSide = 4096) {
    snap=plans.displaySnapshot(snap);
    const page=document.createElement('div'); page.className='wa-preview-page';
    Object.assign(page.style,{width:snap.width+'px',height:snap.height+'px'});
    const bitmap=root.CanvasOverlay.capture({x:0,y:0,width:snap.width,height:snap.height},maxSide,snap);
    bitmap.className='wa-preview-bitmap'; bitmap.setAttribute('aria-hidden','true'); page.append(bitmap);
    const accessible=document.createElement('div'); accessible.className='wa-preview-text';
    const seen=new Set();
    function mount(el,host) {
      if (!el || el.visible===false || seen.has(el.id)) return;
      seen.add(el.id);
      const wrapper=document.createElement('div'); wrapper.className='wa-preview-layer';
      Object.assign(wrapper.style,{left:(el.x || 0)+'px',top:(el.y || 0)+'px',width:el.width+'px',height:el.height+'px',transform:'rotate('+(el.rotation || 0)+'deg) scale('+(el.flipH?-1:1)+','+(el.flipV?-1:1)+')',opacity:(el.opacity ?? 100)/100,overflow:el.clipContent?'hidden':'visible'});
      host.append(wrapper);
      if (root.Forms?.isFormType(el.type)) { wrapper.inert=true; root.Forms.renderFormElement(wrapper,el); }
      if (el.text) { const text=document.createElement('p'); text.textContent=el.text; accessible.append(text); }
      for (const child of el.children || []) mount(typeof child==='string'?snap.elements[child]:child,typeof child==='string'?page:wrapper);
    }
    snap.order.forEach(id=>mount(snap.elements[id],page)); page.append(accessible);
    return page;
  }
  async function captureDraft(snap, context, signal) {
    snap=plans.displaySnapshot(snap);
    const images=[], deadline=Date.now()+timing.capture, whole={x:0,y:0,width:snap.width,height:snap.height};
    if (!root.CanvasOverlay?.capture) return {status:'unavailable',reason:'renderer-unavailable',images};
    const views=[{label:'Proposed whole canvas',bounds:whole}];
    if (context.selection?.length) {
      const boxes=context.selection.map(row=>row.bounds), x=Math.max(0,Math.min(...boxes.map(b=>b.x))-64), y=Math.max(0,Math.min(...boxes.map(b=>b.y))-64);
      const right=Math.min(snap.width,Math.max(...boxes.map(b=>b.x+b.width))+64), bottom=Math.min(snap.height,Math.max(...boxes.map(b=>b.y+b.height))+64);
      if (right>x && bottom>y && (right-x<snap.width*.8 || bottom-y<snap.height*.8)) views.push({label:'Proposed changes in detail',bounds:{x,y,width:right-x,height:bottom-y}});
    }
    let holder;
    try {
      const rows=[];
      function collect(el) { if (!el || rows.includes(el)) return; rows.push(el); (el.children || []).forEach(child=>collect(typeof child==='string'?snap.elements[child]:child)); }
      snap.order.forEach(id=>collect(snap.elements[id]));
      const hasForms=rows.some(el=>String(el.type).startsWith('form-'));
      const forms=hasForms && !!root.Forms?.renderFormElement, embedded=rows.some(el=>['video','iframe','html'].includes(el.type)) || hasForms && !forms;
      let html2canvas,page;
      if (forms) {
        html2canvas=await bounded(loadRenderer(),signal,deadline);
        holder=document.createElement('div'); holder.inert=true;
        Object.assign(holder.style,{position:'fixed',left:'-100000px',top:'0',pointerEvents:'none'});
        page=renderSnapshot(snap,1536); page.id='wa-review-capture';
        holder.append(page); document.body.append(holder);
      }
      for (const view of views) {
        signal?.throwIfAborted();
        const bounds=view.bounds, scale=Math.min(1,1536/Math.max(bounds.width,bounds.height));
        let canvas=root.CanvasOverlay.capture(bounds,1536,snap);
        if (forms) canvas=await bounded(html2canvas(page,{x:bounds.x,y:bounds.y,width:bounds.width,height:bounds.height,scale,backgroundColor:'#ffffff',logging:false,useCORS:true,allowTaint:false,imageTimeout:1500,onclone(doc){
          const clone=doc.getElementById('wa-review-capture'); doc.body.append(clone); Object.assign(clone.style,{position:'absolute',left:'0',top:'0',transform:'none',boxShadow:'none'});
        }}),signal,deadline);
        else {
          const opaque=document.createElement('canvas'); opaque.width=canvas.width; opaque.height=canvas.height;
          const ctx=opaque.getContext('2d'); ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,opaque.width,opaque.height); ctx.drawImage(canvas,0,0); canvas=opaque;
        }
        const data=canvas.toDataURL('image/jpeg',.82).split(',')[1];
        if (!data || data.length>1400000) throw Error('Draft image is too large');
        images.push({label:view.label,mimeType:'image/jpeg',data,width:canvas.width,height:canvas.height,bounds});
      }
      return {status:embedded?'partial':'available',reason:embedded?'embedded-content':undefined,images};
    } catch (error) {
      if (signal?.aborted) throw error;
      return {status:images.length?'partial':'unavailable',reason:images.length?'capture-incomplete':'capture-failed',images};
    } finally { holder?.remove(); }
  }
  return {build,capture,captureDraft,renderSnapshot};
});
