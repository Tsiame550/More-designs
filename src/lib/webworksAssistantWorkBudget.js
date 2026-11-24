'use strict';
const {performance}=require('node:perf_hooks');
const timing=require('../../js/webworks-assistant-timing');
const labels={'design-generation':'AI design generation','tool-followup':'AI response after image search','format-repair':'AI response correction','design-correction':'AI design correction',refinement:'AI draft refinement','image-search':'Image search'};
function create(parent,{modelMs=timing.generation,activeModelMs=modelMs===timing.generation?timing.activeGeneration:modelMs,idleMs=timing.modelIdle,imageMs=timing.imageWork,now=()=>performance.now(),onProgress}={}) {
  const limits={model:modelMs,images:imageMs},spent={model:0,images:0},stages=[];
  let providerAttempts=0,headersReceived=false,lastHttpStatus,outputCharacters=0,active;
  function snapshot() {
    return {modelMs:Math.round(spent.model),imageMs:Math.round(spent.images),modelLimitMs:limits.model,providerAttempts,headersReceived,lastHttpStatus,outputCharacters,modelSteps:stages.filter(row=>row.kind==='model').length,stages:stages.slice(-12).map(row=>({phase:row.phase,status:row.status,elapsedMs:Math.round(row.status==='running'?Math.max(0,now()-row.started):row.elapsed)}))};
  }
  function timeout(phase,kind,idle=false) {
    const detail=idle?' stopped sending design text for '+Math.ceil(idleMs/1000)+' seconds.': ' timed out. The request used its '+Math.ceil(limits[kind]/1000)+'-second '+(kind==='model'?'model':'image-search')+' time budget.';
    const diagnostic=kind==='model'&&!outputCharacters?' No design text was received.'+(lastHttpStatus>=400?' Latest provider response: HTTP '+lastHttpStatus+'.':''):'';
    return Object.assign(Error(labels[phase]+detail+diagnostic+' Your design is unchanged.'),{status:504,code:idle?'AI_MODEL_IDLE_TIMEOUT':'AI_STAGE_TIMEOUT',stage:kind==='images'?'image-search':'generation',phase,retryable:true});
  }
  async function run(phase,operation) {
    parent?.throwIfAborted();
    const kind=phase==='image-search'?'images':'model',remaining=limits[kind]-spent[kind];
    if(remaining<=0)throw Object.assign(timeout(phase,kind),{workTrace:snapshot()});
    const controller=new AbortController(),cancel=()=>controller.abort(parent.reason);
    parent?.addEventListener('abort',cancel,{once:true});
    const row={phase,kind,status:'running',started:now(),elapsed:0};stages.push(row);
    let timer,idleTimer,onAbort,failure,stageCharacters=0;
    const deadline=()=>{clearTimeout(timer);timer=setTimeout(()=>controller.abort(timeout(phase,kind)),Math.max(0,limits[kind]-spent[kind]-(now()-row.started)));};
    const state={transport:event=>{
      if(active!==state || controller.signal.aborted)return;
      if(event.type==='attempt')providerAttempts++;
      if(event.type==='headers'){headersReceived=true;if(Number.isInteger(event.status))lastHttpStatus=event.status;}
      if(event.type==='output' && kind==='model' && Number.isInteger(event.characters) && event.characters>0) {
        outputCharacters+=event.characters;stageCharacters+=event.characters;
        // Extend only for actual model-output text, never heartbeats or thoughts.
        if(stageCharacters>=128 && limits.model<activeModelMs){limits.model=activeModelMs;deadline();}
        clearTimeout(idleTimer);idleTimer=setTimeout(()=>controller.abort(timeout(phase,kind,true)),idleMs);
      }
      onProgress?.(snapshot());
    }};
    active=state;deadline();
    try {
      onProgress?.(snapshot());
      const aborted=new Promise((_,reject)=>{onAbort=()=>reject(controller.signal.reason);controller.signal.addEventListener('abort',onAbort,{once:true});});
      const value=await Promise.race([Promise.resolve().then(()=>operation(controller.signal)),aborted]);
      controller.signal.throwIfAborted();if(now()-row.started>=limits[kind]-spent[kind])throw timeout(phase,kind);row.status='completed';return value;
    } catch(error) {row.status='failed';failure=controller.signal.aborted?controller.signal.reason:error;throw failure;}
    finally {
      row.elapsed=Math.max(0,now()-row.started);spent[kind]+=row.elapsed;
      clearTimeout(timer);clearTimeout(idleTimer);parent?.removeEventListener('abort',cancel);if(onAbort)controller.signal.removeEventListener('abort',onAbort);controller.abort();active=null;
      if(failure&&typeof failure==='object')try{Object.defineProperty(failure,'workTrace',{value:snapshot(),configurable:true});}catch(_){}
      onProgress?.(snapshot());
    }
  }
  return {run,snapshot,transport:event=>active?.transport(event)};
}
module.exports={create};
