/* MORE Flow privacy-first run inspection.
 * Summaries contain only field names and broad data types. Raw values,
 * customer payloads, logs, and provider responses must never be persisted
 * as debug metadata.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.MoreFlowDebugView=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const privateKey=/(?:token|secret|password|passphrase|authorization|api.?key|cookie|credential|private.?key|session|jwt|access.?key)/i;
 const safeField=key=>typeof key==='string'&&
  /^[a-zA-Z_][a-zA-Z0-9_]{0,79}$/.test(key)&&!privateKey.test(key);
 function dataShape(value){
  if(!value||typeof value!=='object'||Array.isArray(value))return [];
  return Object.keys(value).filter(safeField).slice(0,60).map(key=>{
   const entry=value[key];
   const type=entry===null?'null':Array.isArray(entry)?'array':typeof entry;
   return {field:key,type:['number','string','boolean','object','array','null'].includes(type)?type:'other'};
  });
 }
 function summarize(result){
  const events=Array.isArray(result?.events)?result.events:[];
  return {
   status:result?.status==='success'?'success':'failed',
   ...(result?.dryRun===true?{dryRun:true}:{}),
   events:events.slice(0,300).map(event=>({
    nodeId:String(event?.nodeId||'').slice(0,80),
    type:String(event?.type||'').slice(0,40),
    status:event?.status==='success'?'success':event?.status==='error'?'error':'running',
    ...(event?.branch==='true'||event?.branch==='false'?{branch:event.branch}:{}),
    ...(event?.simulated===true?{simulated:true}:{}),
    at:typeof event?.at==='string'?event.at.slice(0,35):null,
    fields:dataShape(event?.snapshot)
   })),
   fields:dataShape(result?.data)
  };
 }
 return {summarize,dataShape};
});
