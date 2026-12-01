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
  const common=[...old.keys()].filter(id=>now.has(id));
  const modified=common.filter(id=>!same(now.get(id),old.get(id)));
  // Report privacy-preserving categories of change, never the underlying values.
  // Treat only known presentation fields as cosmetic. Unknown node fields
  // remain meaningful so new engine options cannot be mislabeled as layout.
  const behavior=node=>Object.fromEntries(Object.entries(node).filter(
   ([key])=>!['x','y','label'].includes(key)));
  const behaviorChanges=common.filter(id=>!same(behavior(now.get(id)),behavior(old.get(id)))).length;
  const presentationOnly=modified.filter(id=>same(behavior(now.get(id)),behavior(old.get(id)))).length;
  const nodeLabelsChanged=common.filter(id=>
   !same(now.get(id).label??null,old.get(id).label??null)).length;
  const nodeTypesChanged=common.filter(id=>now.get(id).type!==old.get(id).type).length;
  const nodeSettingsChanged=common.filter(id=>
   !same(now.get(id).config??{},old.get(id).config??{})).length;
  const edgeKey=edge=>JSON.stringify([edge.from,edge.to,edge.branch||null]);
  const nowEdges=new Set((a.edges||[]).map(edgeKey));
  const oldEdges=new Set((b.edges||[]).map(edgeKey));
  const connectionsAdded=[...oldEdges].filter(key=>!nowEdges.has(key)).length;
  const connectionsRemoved=[...nowEdges].filter(key=>!oldEdges.has(key)).length;
  // Count rewires where the output port stays the same but the target changes.
  // This remains useful when connectionsAdded === connectionsRemoved.
  const routeKey=edge=>JSON.stringify([edge.from,edge.branch??null]);
  const nowRoutes=new Map((a.edges||[]).map(edge=>[routeKey(edge),edge.to]));
  const oldRoutes=new Map((b.edges||[]).map(edge=>[routeKey(edge),edge.to]));
  const connectionsRewired=[...oldRoutes].filter(([port,to])=>
   nowRoutes.has(port)&&nowRoutes.get(port)!==to).length;
  // Count changes to true/false branch assignment for the same two nodes.
  const pairKey=edge=>JSON.stringify([edge.from,edge.to]);
  const nowBranches=new Map((a.edges||[]).map(edge=>[pairKey(edge),edge.branch??null]));
  const oldBranches=new Map((b.edges||[]).map(edge=>[pairKey(edge),edge.branch??null]));
  const branchLabelsChanged=[...oldBranches].filter(([pair,branch])=>
   nowBranches.has(pair)&&nowBranches.get(pair)!==branch).length;
  const edgeDelta=(b.edges||[]).length-(a.edges||[]).length;
  const triggerChanged=current?.trigger_kind!==history?.trigger_kind;
  const scheduleChanged=!same(
   {minutes:current?.schedule_minutes??null,rule:current?.schedule_rule??null},
   {minutes:history?.schedule_minutes??null,rule:history?.schedule_rule??null});
  const renamed=current?.name!==history?.name;
  const definitionSettings=value=>Object.fromEntries(Object.entries(value).filter(
   ([key])=>!['nodes','edges','name'].includes(key)));
  const definitionSettingsChanged=!same(definitionSettings(a),definitionSettings(b));
  const executionChanged=Boolean(definitionSettingsChanged||added.length||removed.length||behaviorChanges||
   connectionsAdded||connectionsRemoved||triggerChanged||scheduleChanged);
  const unchanged=same(a,b)&&!modified.length&&!added.length&&!removed.length&&
   !connectionsAdded&&!connectionsRemoved&&!triggerChanged&&!scheduleChanged&&!renamed;
  return {executionChanged,unchanged,behaviorChanges,presentationOnly,definitionSettingsChanged,
   added:added.length,removed:removed.length,modified:modified.length,
   nodeLabelsChanged,nodeTypesChanged,nodeSettingsChanged,
   edgeDelta,connectionsAdded,connectionsRemoved,connectionsRewired,branchLabelsChanged,
   triggerChanged,scheduleChanged,renamed,
   targetNodes:(b.nodes||[]).length,currentNodes:(a.nodes||[]).length,
   targetEdges:(b.edges||[]).length};
 }
 return {compare};
});
