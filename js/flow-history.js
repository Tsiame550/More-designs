/* MORE Flow undo/redo snapshots. Shared by browser and Node tests. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.MoreFlowHistory=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function create(initial,limit=80){
  let past=[],future=[],current=JSON.stringify(initial);
  const capacity=Math.max(1,Math.min(200,Number(limit)||80));
  function record(nextValue){
   const next=JSON.stringify(nextValue);
   if(next===current)return false;
   past.push(current);
   if(past.length>capacity)past.shift();
   current=next;future=[];return true;
  }
  function undo(){
   if(!past.length)return null;
   future.push(current);
   current=past.pop();
   return JSON.parse(current);
  }
  function redo(){
   if(!future.length)return null;
   past.push(current);
   current=future.pop();
   return JSON.parse(current);
  }
  function reset(value){past=[];future=[];current=JSON.stringify(value);}
  return {record,undo,redo,reset,
   get canUndo(){return past.length>0;},
   get canRedo(){return future.length>0;}};
 }
 return {create};
});
