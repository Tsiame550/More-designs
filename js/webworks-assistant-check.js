/* Bounded draft differences and advisory visual checks. Never changes a scene. */
(function (root, factory) {
  const actions = typeof module === 'object' && module.exports ? require('./layer-actions') : root.LayerActions;
  const api = factory(actions);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.WebworksAssistantCheck = api;
})(typeof globalThis === 'object' ? globalThis : this, function (actions) {
  'use strict';
  const MAX_CHANGES = 240, MAX_ISSUES = 32, MAX_COMPARISONS = 40000;
  const summaryFields = ['type','label','text','x','y','width','height','rotation','fill','textColor','fontSize','fontWeight','lineHeight','textWrap','opacity','visible','clipContent'];
  const appearance = new Set(['fill','fillType','gradient','opacity','clipContent','visible','textColor']);
  const equal = (a,b) => a === b || JSON.stringify(a) === JSON.stringify(b);
  const idOf = value => typeof value === 'string' ? value : value.id;
  function index(snap) {
    const nodes = new Map(), geometry = actions.describe(snap), seen = new Set();
    function visit(raw,parentId,zIndex) {
      const node = typeof raw === 'string' ? snap.elements[raw] : raw;
      if (!node || seen.has(node.id)) return;
      seen.add(node.id);
      nodes.set(node.id,{node,parentId:parentId || null,zIndex,...geometry.get(node.id)});
      (node.children || []).forEach((child,index)=>visit(child,node.id,index));
    }
    const children = new Set();
    function scan(node) { for (const child of node.children || []) { children.add(idOf(child)); if (typeof child === 'object') scan(child); } }
    Object.values(snap.elements).forEach(scan);
    snap.order.forEach((id,index)=>{if(!children.has(id))visit(snap.elements[id],null,index);});
    Object.values(snap.elements).forEach(node=>visit(node,null,snap.order.indexOf(node.id)));
    return nodes;
  }
  function summary(entry) {
    if (!entry) return null;
    const result = {parentId:entry.parentId,zIndex:entry.zIndex,childIds:(entry.node.children || []).map(idOf)};
    for (const key of summaryFields) {
      const value = entry.node[key];
      if (value !== undefined) result[key] = typeof value === 'string' ? value.slice(0,key==='text'?2000:160) : value;
    }
    result.bounds = entry.bounds;
    return result;
  }
  function outside(box,limit) {
    if (!box || !limit) return 0;
    return Math.max(0,limit.x-box.x)+Math.max(0,limit.y-box.y)+Math.max(0,box.x+box.width-limit.x-limit.width)+Math.max(0,box.y+box.height-limit.y-limit.height);
  }
  function intersection(a,b) {
    if (!a || !b) return 0;
    return Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
  }
  function contains(a,b) { return outside(b,a) < 0.5; }
  function color(value) {
    if (typeof value !== 'string' || !/^#[\da-f]{3,8}$/i.test(value)) return null;
    let hex = value.slice(1);
    if (hex.length===3 || hex.length===4) hex = [...hex].map(c=>c+c).join('');
    if (![6,8].includes(hex.length) || (hex.length===8 && hex.slice(6).toLowerCase()!=='ff')) return null;
    return [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  }
  function luminance(rgb) { return rgb.map(c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4).reduce((sum,c,i)=>sum+c*[0.2126,0.7152,0.0722][i],0); }
  function ancestors(entry,nodes) {
    const output = [], seen = new Set();
    let parent = nodes.get(entry.parentId);
    while (parent && !seen.has(parent.node.id)) { seen.add(parent.node.id); output.push(parent); parent=nodes.get(parent.parentId); }
    return output;
  }
  function visible(entry,nodes) { return [entry,...ancestors(entry,nodes)].every(row=>row.node.visible!==false && (row.node.opacity ?? 100)>0); }
  function clipped(entry,parent) {
    if (!entry.bounds || !parent.bounds) return 0;
    const cx=entry.bounds.x+entry.bounds.width/2, cy=entry.bounds.y+entry.bounds.height/2;
    const px=parent.bounds.x+parent.bounds.width/2, py=parent.bounds.y+parent.bounds.height/2;
    const angle=(entry.worldRotation || 0)*Math.PI/180, inverse=-(parent.worldRotation || 0)*Math.PI/180;
    let overflow=0;
    for (const sx of [-1,1]) for (const sy of [-1,1]) {
      const x=cx+sx*entry.node.width/2*Math.cos(angle)-sy*entry.node.height/2*Math.sin(angle)-px;
      const y=cy+sx*entry.node.width/2*Math.sin(angle)+sy*entry.node.height/2*Math.cos(angle)-py;
      const localX=x*Math.cos(inverse)-y*Math.sin(inverse), localY=x*Math.sin(inverse)+y*Math.cos(inverse);
      overflow=Math.max(overflow,Math.abs(localX)-parent.node.width/2,Math.abs(localY)-parent.node.height/2);
    }
    return Math.max(0,overflow);
  }
  function surface(entry,nodes,order) {
    const node=entry.node;
    if (node.fillType && !['solid','none'].includes(node.fillType)) return null;
    if (node.type!=='text' && node.fillType!=='none' && node.fill && !['none','transparent'].includes(node.fill)) return color(node.fill);
    const siblings = entry.parentId ? (nodes.get(entry.parentId)?.node.children || []).map(idOf) : order;
    const at=siblings.indexOf(node.id);
    for (let i=at-1;i>=0;i--) {
      const sibling=nodes.get(siblings[i]);
      if (!sibling || !visible(sibling,nodes) || sibling.node.type==='text' || !intersection(entry.bounds,sibling.bounds)) continue;
      if (!contains(sibling.bounds,entry.bounds) || sibling.node.fillType && sibling.node.fillType!=='solid' || ['image','video','svg'].includes(sibling.node.type) || (sibling.node.opacity ?? 100)!==100) return null;
      if (color(sibling.node.fill)) return color(sibling.node.fill);
      if (sibling.node.fill && sibling.node.fill!=='transparent') return null;
    }
    const parent=nodes.get(entry.parentId);
    return parent ? surface(parent,nodes,order) : color('#ffffff');
  }
  function contrast(entry,nodes,order) {
    if (!entry.node.text?.trim() || entry.node.textSpans?.length || [entry,...ancestors(entry,nodes)].some(row=>(row.node.opacity ?? 100)!==100)) return null;
    const foreground=color(entry.node.textColor || '#111827'), background=surface(entry,nodes,order);
    if (!foreground || !background) return null;
    const a=luminance(foreground), b=luminance(background), ratio=(Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
    const large=(entry.node.fontSize || 14)>=24 || ((entry.node.fontSize || 14)>=18.66 && (entry.node.fontWeight || 400)>=700);
    return {ratio,minimum:large?3:4.5};
  }
  function analyze(before,after,options = {}) {
    const old=index(before), next=index(after), changes=[], affected=new Set(), issues=[];
    const counts={added:0,removed:0,updated:0};
    for (const id of new Set([...old.keys(),...next.keys()])) {
      const a=old.get(id), b=next.get(id);
      const fields = !a || !b ? [] : [...new Set([...Object.keys(a.node),...Object.keys(b.node)])].filter(key=>key!=='children' && !equal(a.node[key],b.node[key]));
      if (a && b && (!equal((a.node.children || []).map(idOf),(b.node.children || []).map(idOf)))) fields.push('children');
      if (a && b && a.parentId!==b.parentId) fields.push('parentId');
      if (a && b && a.zIndex!==b.zIndex) fields.push('zIndex');
      if (a && b && !equal(a.bounds,b.bounds)) fields.push('worldBounds');
      if (a && b && !fields.length) continue;
      const kind=!a?'added':!b?'removed':'updated'; counts[kind]++;
      changes.push({id,kind,fields,before:summary(a),after:summary(b)});
      if (b) affected.add(id);
    }
    const rawChanged=new Map(changes.map(change=>[change.id,change]));
    if (before.width!==after.width || before.height!==after.height) next.forEach((_entry,id)=>affected.add(id));
    for (const [id,entry] of next) if (ancestors(entry,next).some(parent=>rawChanged.get(parent.node.id)?.fields.some(field=>appearance.has(field)))) affected.add(id);
    // A separate text label can inherit its visual background from a changed
    // sibling without receiving a property patch of its own.
    const changedSurfaces=[...affected].map(id=>next.get(id)).filter(entry=>entry.node.type!=='text');
    let surfaceComparisons=0;
    for (const [id,entry] of next) {
      if (!entry.node.text?.trim()) continue;
      for (const surface of changedSurfaces) {
        if (++surfaceComparisons>MAX_COMPARISONS) break;
        if (surface.parentId===entry.parentId && intersection(entry.bounds,surface.bounds)) {affected.add(id);break;}
      }
      if (surfaceComparisons>MAX_COMPARISONS) break;
    }
    const issue=(code,ids,message,evidence) => { if (issues.length<MAX_ISSUES) issues.push({code,layerIds:ids,layerLabels:ids.map(id=>(next.get(id) || old.get(id))?.node.label || (next.get(id) || old.get(id))?.node.type || 'Layer'),message,evidence,advisory:true}); };
    const textSize=(entry)=>{
      if (!options.measureText || !entry?.node.text?.trim() || entry.node.textSpans?.length || String(entry.node.type).startsWith('form-')) return null;
      try { return options.measureText(entry.node); } catch (_) { return null; }
    };
    for (const id of [...affected].slice(0,MAX_CHANGES)) {
      const entry=next.get(id), previous=old.get(id);
      if (!visible(entry,next)) continue;
      const amount=outside(entry.bounds,{x:0,y:0,width:after.width,height:after.height});
      const oldAmount=previous?outside(previous.bounds,{x:0,y:0,width:before.width,height:before.height}):0;
      if (amount>Math.max(1,oldAmount+0.5)) issue('outside-canvas',[id],'Layer extends beyond the page.',{overflow:Math.round(amount)});
      for (const parent of ancestors(entry,next).filter(row=>row.node.clipContent)) {
        const amount=clipped(entry,parent), oldParent=old.get(parent.node.id);
        const oldAmount=previous && oldParent && ancestors(previous,old).some(row=>row.node.id===parent.node.id)?clipped(previous,oldParent):0;
        if (amount>Math.max(1,oldAmount+0.5)) issue('clipped-by-container',[id,parent.node.id],'Content may be clipped by its container.',{overflow:Math.round(amount)});
      }
      const value=contrast(entry,next,after.order), oldValue=previous?contrast(previous,old,before.order):null;
      const changedStyle=rawChanged.get(id)?.fields.some(field=>['fill','textColor','fontSize','fontWeight'].includes(field));
      if (value && value.ratio<value.minimum && (!oldValue || value.ratio<oldValue.ratio-0.05 || changedStyle)) issue('low-contrast',[id],'Text may be difficult to read against its solid background.',{ratio:+value.ratio.toFixed(2),minimum:value.minimum});
      const size=textSize(entry), previousSize=textSize(previous);
      if (size && Number.isFinite(size.width) && Number.isFinite(size.height)) {
        const overflow=Math.max(0,size.width-entry.node.width,size.height-entry.node.height);
        const oldOverflow=previousSize?Math.max(0,previousSize.width-previous.node.width,previousSize.height-previous.node.height):0;
        if (overflow>Math.max(1,oldOverflow+0.5)) issue('text-overflow',[id],'Text may exceed its box using estimated font metrics.',{width:Math.ceil(size.width),height:Math.ceil(size.height)});
      }
    }
    let comparisons=0;
    const seenPairs=new Set(), siblings=new Map();
    for (const entry of next.values()) {
      const list=siblings.get(entry.parentId) || []; list.push(entry); siblings.set(entry.parentId,list);
    }
    outer: for (const id of [...affected].slice(0,MAX_CHANGES)) {
      const a=next.get(id);
      if (!visible(a,next)) continue;
      for (const b of siblings.get(a.parentId) || []) {
        if (++comparisons>MAX_COMPARISONS) break outer;
        if (a===b || !visible(b,next)) continue;
        const key=[id,b.node.id].sort().join('\u0000');
        if (seenPairs.has(key)) continue;
        seenPairs.add(key);
        const overlap=intersection(a.bounds,b.bounds), minArea=Math.min((a.bounds?.width || 0)*(a.bounds?.height || 0),(b.bounds?.width || 0)*(b.bounds?.height || 0));
        if (!overlap || !minArea || overlap/minArea<0.05) continue;
        // Containing backgrounds and separate labels commonly form intentional UI.
        if ((a.node.type!=='text' && contains(a.bounds,b.bounds)) || (b.node.type!=='text' && contains(b.bounds,a.bounds))) continue;
        const oldA=old.get(id), oldB=old.get(b.node.id), oldOverlap=oldA && oldB && oldA.parentId===oldB.parentId?intersection(oldA.bounds,oldB.bounds):0;
        if (overlap>oldOverlap+1) issue('overlap',[id,b.node.id],'Sibling layers overlap more than before; this may be intentional.',{area:Math.round(overlap)});
      }
    }
    const truncated=changes.length>MAX_CHANGES || affected.size>MAX_CHANGES || comparisons>MAX_COMPARISONS || surfaceComparisons>MAX_COMPARISONS || issues.length>=MAX_ISSUES || [...affected].some(id=>!next.get(id)?.bounds);
    const report={counts,page:{before:{width:before.width,height:before.height},after:{width:after.width,height:after.height}},changes:changes.slice(0,MAX_CHANGES),changedIds:changes.filter(change=>change.after).map(change=>change.id).slice(0,MAX_CHANGES),issues,truncated,textMetrics:options.measureText?'estimated':'unavailable'};
    while (report.changes.length && JSON.stringify(report).length>120000) { report.changes.pop(); report.truncated=true; }
    return report;
  }
  return {analyze};
});
