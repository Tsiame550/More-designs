/* MORE Flow version comparisons. Shape and structure only: no node
 * configuration values, credentials, or literal messages are returned. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.MoreFlowVersionDiff=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function ordered(value){
  if(Array.isArray(value))return value.map(ordered);
  if(value&&typeof value==='object')return Object.fromEntries(
   Object.keys(value).sort().map(key=>[key,ordered(value[key])]));
  return value;
 }
 function same(a,b){return JSON.stringify(ordered(a))===JSON.stringify(ordered(b));}
 function compare(current,history){
  const a=current?.definition||{nodes:[],edges:[]};
  const b=history?.definition||{nodes:[],edges:[]};
  const old=new Map((b.nodes||[]).map(node=>[node.id,node]));
  const now=new Map((a.nodes||[]).map(node=>[node.id,node]));
  const added=[...old.keys()].filter(id=>!now.has(id));
  const removed=[...now.keys()].filter(id=>!old.has(id));
  const modified=[...old.keys()].filter(id=>now.has(id)&&!same(now.get(id),old.get(id)));
  const edgeKey=edge=>JSON.stringify([edge.from,edge.to,edge.branch||null]);
  const nowEdges=new Set((a.edges||[]).map(edgeKey));
  const oldEdges=new Set((b.edges||[]).map(edgeKey));
  const connectionsAdded=[...oldEdges].filter(key=>!nowEdges.has(key)).length;
  const connectionsRemoved=[...nowEdges].filter(key=>!oldEdges.has(key)).length;
  const edgeDelta=(b.edges||[]).length-(a.edges||[]).length;
  const triggerChanged=current?.trigger_kind!==history?.trigger_kind;
  const scheduleChanged=!same(
   {minutes:current?.schedule_minutes??null,rule:current?.schedule_rule??null},
   {minutes:history?.schedule_minutes??null,rule:history?.schedule_rule??null});
  const renamed=current?.name!==history?.name;
  return {added:added.length,removed:removed.length,modified:modified.length,
   edgeDelta,connectionsAdded,connectionsRemoved,triggerChanged,scheduleChanged,renamed,
   targetNodes:(b.nodes||[]).length,currentNodes:(a.nodes||[]).length,
   targetEdges:(b.edges||[]).length};
 }
 return {compare};
});
