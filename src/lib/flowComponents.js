'use strict';
// Pure, non-executing reusable workflow fragments. No DB or provider access.
const engine=typeof module==='object'&&module.exports ? require('../../js/flow-engine') : globalThis.MoreFlowEngine;
const ID=/^[A-Za-z0-9_-]{1,80}$/;
function clone(value){return JSON.parse(JSON.stringify(value));}
function extract(flow,selected){
 engine.validate(flow,{allowDisconnected:true});
 if(!Array.isArray(selected)||!selected.length||selected.length>100||
    selected.some(id=>typeof id!=='string'||!ID.test(id))||
    new Set(selected).size!==selected.length)throw Error('Invalid component selection');
 const chosen=new Set(selected);
 const nodes=flow.nodes.filter(n=>chosen.has(n.id));
 if(nodes.length!==chosen.size)throw Error('Component selection references missing nodes');
 if(nodes.some(n=>n.type==='trigger'))throw Error('Trigger cannot be part of a reusable component');
 const edges=flow.edges.filter(e=>chosen.has(e.from)&&chosen.has(e.to));
 // Keep only self-contained linear chains for the first release.
 const incoming=new Map(nodes.map(n=>[n.id,0]));
 const outgoing=new Map(nodes.map(n=>[n.id,0]));
 for(const e of edges){incoming.set(e.to,incoming.get(e.to)+1);outgoing.set(e.from,outgoing.get(e.from)+1);}
 const entries=nodes.filter(n=>incoming.get(n.id)===0);
 const exits=nodes.filter(n=>outgoing.get(n.id)===0);
 if(entries.length!==1||exits.length!==1||
    nodes.some(n=>n.type==='condition')||edges.length!==nodes.length-1)
  throw Error('Reusable component must be one linear chain without conditions');
 const reachable=new Set([entries[0].id]);let cursor=entries[0].id;
 while(cursor!==exits[0].id){
  const edge=edges.find(e=>e.from===cursor);
  if(!edge||reachable.has(edge.to))throw Error('Component must be connected');
  reachable.add(edge.to);cursor=edge.to;
 }
 if(reachable.size!==nodes.length)throw Error('Component must be connected');
 const triggerId=flow.nodes.find(node=>node.type==='trigger').id;
 for(const node of nodes)for(const rule of node.config?.field_mappings||[])
  if(rule.source.node_id!==triggerId&&!chosen.has(rule.source.node_id))throw Error('Include the source steps required by component mappings');
 const needsTrigger=nodes.some(node=>node.config?.field_mappings?.some(rule=>rule.source.node_id===triggerId));
 return clone({version:1,nodes,edges,entry:entries[0].id,exit:exits[0].id,...(needsTrigger?{trigger_id:triggerId}:{})});
}
function insert(flow,component,prefix){
 engine.validate(flow,{allowDisconnected:true});
 if(!component||component.version!==1||!Array.isArray(component.nodes)||
    !Array.isArray(component.edges)||!component.nodes.length||component.nodes.length>100)
  throw Error('Invalid reusable component');
 if(typeof prefix!=='string'||!ID.test(prefix)||prefix.length>32)
  throw Error('Invalid component prefix');
 const ids=new Set();
 for(const n of component.nodes){
  if(!n||typeof n.id!=='string'||!ID.test(n.id)||ids.has(n.id)||
     n.type==='trigger')throw Error('Invalid component node');
  ids.add(n.id);
 }
 if(!ids.has(component.entry)||!ids.has(component.exit))throw Error('Invalid component endpoints');
 let syntheticId='component_start';
 while(ids.has(syntheticId))syntheticId='_'+syntheticId;
 if(component.trigger_id!==undefined){
  if(typeof component.trigger_id!=='string'||!ID.test(component.trigger_id)||ids.has(component.trigger_id))throw Error('Invalid component trigger reference');
  syntheticId=component.trigger_id;
 }
 const original={nodes:[{id:syntheticId,type:'trigger',config:{}},...clone(component.nodes)],
  edges:[{from:syntheticId,to:component.entry},...clone(component.edges)]};
 const checked=extract(original,component.nodes.map(n=>n.id));
 if(checked.entry!==component.entry||checked.exit!==component.exit)
  throw Error('Invalid component endpoints');
 const existing=new Set(flow.nodes.map(n=>n.id));
 const mapping=new Map();
 for(const n of component.nodes){
  const id=prefix+'_'+n.id;
  if(id.length>80||existing.has(id))throw Error('Component node ID collision');
  mapping.set(n.id,id);
 }
 if(flow.nodes.length+component.nodes.length>150)throw Error('Workflow exceeds node limit');
 const next=clone(flow);
 const triggerId=flow.nodes.find(node=>node.type==='trigger').id;
 next.nodes.push(...component.nodes.map(n=>{
  const copy={...clone(n),id:mapping.get(n.id)};
  for(const rule of copy.config?.field_mappings||[])rule.source.node_id=rule.source.node_id===syntheticId?triggerId:mapping.get(rule.source.node_id);
  return copy;
 }));
 next.edges.push(...component.edges.map(e=>({...clone(e),from:mapping.get(e.from),to:mapping.get(e.to)})));
 engine.validate(next,{allowDisconnected:true});
 return {flow:next,entry:mapping.get(component.entry),exit:mapping.get(component.exit)};
}
if(typeof module==='object'&&module.exports)module.exports={extract,insert};
else globalThis.MoreFlowComponents={extract,insert};
