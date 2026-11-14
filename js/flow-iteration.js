/* Bounded collection iteration shared by bulk intake and its local preview. No I/O. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.MoreFlowIteration=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const own=(value,key)=>Object.prototype.hasOwnProperty.call(value,key);
 const bytes=value=>new TextEncoder().encode(JSON.stringify(value)).byteLength;
 function assert(value,message){if(!value)throw Object.assign(Error(message),{status:400});}
 function config(value){
  if(value===undefined||value===null)return {paths:[],group_size:1};
  assert(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(key=>['paths','group_size'].includes(key)),'Invalid collection iteration configuration');
  const paths=value.paths??[],size=value.group_size??1;
  assert(Array.isArray(paths)&&paths.length<=3&&paths.every(path=>Array.isArray(path)&&path.length<=8&&path.every(key=>typeof key==='string'&&key.length>0&&key.length<=128&&!/[\u0000-\u001f\u007f-\u009f]/.test(key)&&!['__proto__','prototype','constructor'].includes(key))),'Choose up to three collection paths with at most eight safe keys each');
  assert(Number.isInteger(size)&&size>=1&&size<=10&&(paths.length>0||size===1),'Collection group size must be 1–10 and needs an iteration path');
  return {paths:paths.map(path=>[...path]),group_size:size};
 }
 function expand(inputs,settings){
  const options=config(settings),items=[],lineage=[];let leaves=0,skipped=0,visits=0,totalBytes=2;
  assert(Array.isArray(inputs)&&inputs.length<=100,'Use at most 100 root inputs per page');
  function add(input,paths){
   const size=bytes(input);assert(size<=32768,'Expanded loop input exceeds 32 KB; reduce the root context or group size');
   totalBytes+=size+(items.length?1:0);assert(totalBytes<=2097152,'Expanded loop input exceeds 2 MB');items.push(input);lineage.push(paths);
  }
  for(let root=0;root<inputs.length;root++){
   const original=inputs[root];assert(original&&typeof original==='object'&&!Array.isArray(original),'Each root input must be a JSON object');
   if(!options.paths.length){leaves++;add(original,[[root]]);continue;}
   assert(!own(original,'loop'),'Root input already contains reserved loop context');
   let group=[];
   function flush(){
    if(!group.length)return;
    const loop={items:group.map(frame=>frame.item),contexts:group.map(frame=>({indexes:frame.indexes,parents:frame.parents})),size:group.length};
    if(options.group_size===1){loop.item=group[0].item;loop.indexes=group[0].indexes;loop.parents=group[0].parents;}
    add({...original,loop},group.map(frame=>[root,...frame.indexes]));group=[];
   }
   function walk(current,level,indexes,parents){
    assert(++visits<=4000,'Collection traversal exceeds 4000 visits');
    if(level===options.paths.length){assert(++leaves<=1000,'Iteration exceeds 1000 leaf items per page');group.push({item:current,indexes,parents});if(group.length===options.group_size)flush();return;}
    let collection=current;
    for(const key of options.paths[level]){assert(collection!==null&&typeof collection==='object'&&own(collection,key),'Collection path is missing at level '+(level+1));collection=collection[key];}
    assert(Array.isArray(collection),'Collection path must select an array at level '+(level+1));
    if(!collection.length){skipped++;return;}
    for(let i=0;i<collection.length;i++)walk(collection[i],level+1,[...indexes,i],level?[...parents,current]:parents);
   }
   walk(original,0,[],[]);flush();
  }
  return {items,lineage,leaves,skipped,roots:inputs.length,bytes:totalBytes};
 }
 function preview(inputs,settings){const result=expand(inputs,settings);return {roots:result.roots,leaves:result.leaves,jobs:result.items.length,skipped:result.skipped};}
 return {config,expand,preview};
});
