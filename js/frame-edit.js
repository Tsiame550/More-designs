/* Disposable selection proxies for native frame contents. No live State writes. */
(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./layer-layout'):root.LayerLayout);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.FrameEdit=api;
})(globalThis,function(layout){
  'use strict';
  const copy=value=>JSON.parse(JSON.stringify(value));
  const deviceKeys=new Set(['x','y','width','height','fontSize','fill','textColor','visible','opacity','text','fontWeight','textWrap','rotation']);
  function find(node,id,path=[]) {
    if(!node || typeof node!=='object')return null;
    if(node.id===id)return {node,path};
    for(const child of node.children || []){const hit=find(child,id,[...path,node]);if(hit)return hit;}
    return null;
  }
  function findOnDevice(node,id,bp,path=[]) {
    if(!node || typeof node!=='object')return null;
    if(node.id===id)return {node,path};
    for(const child of node.responsive?.[bp]?.children || node.children || []){
      const found=findOnDevice(child,id,bp,[...path,node]);if(found)return found;
    }
    return null;
  }
  function layoutTree(node){
    if(!node||typeof node!=='object')return node;
    const output={...node};
    if(node.children)output.children=node.children.map(layoutTree);
    const engine=layout||globalThis.LayerLayout;
    if(node.autoLayout?.enabled&&engine)output.children=engine.layoutChildren(output);
    return output;
  }
  // Pick painted descendants in stacking order, using the same world geometry as frame editing.
  function pick(node,geometry,point,path=[]) {
    if(!node||node.visible===false||node.opacity===0||node.locked||node.mainId)return null;
    const box=geometry.get(node.id);if(!box)return null;
    const angle=-box.worldRotation*Math.PI/180,dx=point.x-box.bounds.x-box.bounds.width/2,dy=point.y-box.bounds.y-box.bounds.height/2;
    const inside=Math.abs(Math.cos(angle)*dx-Math.sin(angle)*dy)<=node.width/2&&Math.abs(Math.sin(angle)*dx+Math.cos(angle)*dy)<=node.height/2;
    if(!inside&&node.clipContent)return null;
    const next=[...path,node];
    for(const child of [...(node.children||[])].reverse()){const hit=pick(child,geometry,point,next);if(hit)return hit;}
    return inside?{node,path}:null;
  }
  function mark(node,id,value) {
    if(!node || typeof node!=='object')return;
    if(node.id===id){if(value)node._editing=true;else delete node._editing;}
    (node.children || []).forEach(child=>mark(child,id,value));
    for(const variant of Object.values(node.responsive || {}))(variant.children || []).forEach(child=>mark(child,id,value));
  }
  function open(elements,rootId,targetId,bp,resolved,geometry) {
    const root=elements[rootId],view=find(resolved,targetId),target=find(root,targetId)||view;
    if(!target || !view || !['frame','group','component'].includes(target.node.type) || !view.node.children?.length)return null;
    if([...target.path,target.node].some(node=>node.locked || node.mainId))return null;
    const box=geometry.get(targetId);if(!box)return null;
    const pose={x:box.bounds.x+box.bounds.width/2,y:box.bounds.y+box.bounds.height/2,rotation:box.worldRotation,width:view.node.width,height:view.node.height};
    const output=copy(elements),initial={},ids=[];
    for(const child of view.node.children) {
      const childBox=geometry.get(child.id);if(!childBox)continue;
      const id=rootId+'__frame__'+child.id;
      if(elements[id])throw Error('A frame editing identifier is already in use.');
      const proxy={...copy(child),id,x:childBox.bounds.x+childBox.bounds.width/2-child.width/2,y:childBox.bounds.y+childBox.bounds.height/2-child.height/2,rotation:childBox.worldRotation,_groupChild:true,_groupId:rootId,_origChildId:child.id};
      delete proxy.responsive;
      initial[id]=copy(proxy);output[id]=proxy;ids.push(id);
    }
    if(!ids.length || view.node.children.some(child=>child.visible!==false && !geometry.has(child.id)))return null;
    mark(output[rootId],targetId,true);
    return {elements:output,ids,session:{rootId,targetId,bp,pose,initial,resolvedRoot:copy(resolved)}};
  }
  function local(proxy,pose) {
    const angle=-pose.rotation*Math.PI/180,dx=proxy.x+proxy.width/2-pose.x,dy=proxy.y+proxy.height/2-pose.y;
    return {...proxy,x:Math.cos(angle)*dx-Math.sin(angle)*dy+pose.width/2-proxy.width/2,y:Math.sin(angle)*dx+Math.cos(angle)*dy+pose.height/2-proxy.height/2,rotation:(proxy.rotation || 0)-pose.rotation};
  }
  function commit(elements,session,resolve=node=>node) {
    const output=copy(elements),root=output[session.rootId],target=(find(root,session.targetId)||findOnDevice(root,session.targetId,session.bp))?.node;
    if(!target){for(const id of Object.keys(session.initial))delete output[id];return output;}
    const changes=new Map(),removed=new Set();
    for(const [id,initial] of Object.entries(session.initial)) {
      const raw=elements[id];delete output[id];
      if(!raw){removed.add(initial._origChildId);continue;}
      const before=local(initial,session.pose),after=local(resolve(raw),session.pose),patch={};
      for(const key of Object.keys(after)) {
        if(key.startsWith('_') || ['id','responsive','children'].includes(key))continue;
        if(JSON.stringify(before[key])===JSON.stringify(after[key]))continue;
        if(['x','y','rotation'].includes(key) && Math.abs(after[key]-before[key])<1e-8)continue;
        patch[key]=copy(after[key]);
      }
      changes.set(initial._origChildId,patch);
    }
    function update(node,variantBp) {
      if(!node || typeof node!=='object')return;
      const patch=changes.get(node.id);
      if(patch)for(const [key,value] of Object.entries(patch)) {
        if(variantBp && deviceKeys.has(key) && variantBp!==session.bp) {
          const original=find(elements[session.rootId],node.id)?.node;
          if(session.bp==='desktop' && original && !Object.hasOwn(original.responsive?.[variantBp] || {},key) && JSON.stringify(node[key])===JSON.stringify(original[key]))node[key]=value;
        } else if(!variantBp && session.bp!=='desktop' && deviceKeys.has(key))node.responsive={...node.responsive,[session.bp]:{...node.responsive?.[session.bp],[key]:value}};
        else node[key]=value;
      }
      if(node.children)node.children=node.children.filter(child=>!removed.has(child.id));
      (node.children || []).forEach(child=>update(child,variantBp));
      for(const [bp,variant] of Object.entries(node.responsive || {})) {
        if(variant.children)variant.children=variant.children.filter(child=>!removed.has(child.id));
        (variant.children || []).forEach(child=>update(child,bp));
      }
    }
    update(root,null);
    if(session.bp!=='desktop' && (removed.size || [...changes.values()].some(patch=>Object.keys(patch).length))) {
      const view=copy(session.resolvedRoot);
      update(view,session.bp);
      root.responsive={...root.responsive,[session.bp]:{...root.responsive?.[session.bp],children:view.children}};
    }
    mark(root,session.targetId,false);
    return output;
  }
  return {open,commit,find,pick,layoutTree};
});
