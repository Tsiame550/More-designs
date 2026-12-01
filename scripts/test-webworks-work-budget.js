'use strict';
const assert=require('node:assert/strict');
const budgets=require('../src/lib/webworksAssistantWorkBudget');
const service=require('../src/lib/webworksAssistant');
const assets=require('../src/lib/webworksAssistantAssets');
(async()=>{
  // A 71-second sequence fits a 60-second MODEL budget plus image time.
  // It must not be cancelled by the former shared 60-second route clock.
  let clock=0;const budget=budgets.create(undefined,{now:()=>clock});
  await budget.run('design-generation',async()=>{clock+=35000;});
  await budget.run('image-search',async()=>{clock+=16000;});
  await budget.run('tool-followup',async()=>{clock+=20000;});
  assert.equal(clock,71000);assert.equal(budget.snapshot().modelMs,55000);assert.equal(budget.snapshot().imageMs,16000);
  await assert.rejects(budget.run('format-repair',async()=>{clock+=5001;}),error=>{assert.equal(error.code,'AI_STAGE_TIMEOUT');assert.equal(error.phase,'format-repair');assert.equal(error.workTrace.modelSteps,3);return true;});
  let invoked=false;await assert.rejects(budget.run('design-generation',()=>{invoked=true;}),/model time budget/);assert(!invoked,'image work never resets the model budget');
  let searchClock=0;const searches=budgets.create(undefined,{now:()=>searchClock});
  for(let i=0;i<3;i++)await searches.run('image-search',async()=>{searchClock+=16000;});
  assert.equal(searches.snapshot().imageMs,48000);assert.equal(searches.snapshot().modelMs,0,'three sequential searches retain their existing per-search allowance');
  const controller=new AbortController(),reason=Error('Stop stage');
  await assert.rejects(budgets.create(controller.signal).run('image-search',async signal=>{controller.abort(reason);signal.throwIfAborted();}),error=>error===reason);
  let upstream;
  await assert.rejects(budgets.create(undefined,{modelMs:15}).run('design-generation',signal=>{upstream=signal;return new Promise(()=>{});}),error=>{assert.equal(error.status,504);assert.equal(error.phase,'design-generation');return true;});assert(upstream.aborted,'unresponsive transports are bounded too');

  const keys=['NEON_AI_GATEWAY_BASE_URL','NEON_AI_GATEWAY_TOKEN','WEBWORKS_AI_API_KEY','WEBWORKS_AI_MODEL','WEBWORKS_AI_BASE_URL','GEMINI_API_KEY','GEMINI_MODEL','WEBWORKS_AI_VISION'];
  const saved=Object.fromEntries(keys.map(key=>[key,process.env[key]])),savedFetch=global.fetch,savedCreate=budgets.create,savedSearch=assets.search;
  try {
    keys.forEach(key=>delete process.env[key]);process.env.GEMINI_API_KEY='private-budget-key';process.env.GEMINI_MODEL='fixture-model';
    const context={page:{id:'test',width:1440,height:900,breakpoint:'desktop'},scope:{task:'edit',ids:[],replace:false},elements:[],assets:[{id:'picture',name:'Picture',width:600,height:400}]};
    const proposal={kind:'proposal',operation:'insert',message:'An image design.',elements:[{type:'image',props:{assetId:'local:picture',x:0,y:0,width:600,height:400}}]};
    const native=value=>({ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:JSON.stringify(value)}]}]})});
    clock=0;let calls=0,progress;
    budgets.create=(signal,options)=>savedCreate(signal,{...options,now:()=>clock});
    assets.search=async()=>{clock+=16000;return {records:[],results:[{id:'local:picture',name:'Picture'}]};};
    global.fetch=async()=>{calls++;clock+=calls===1?35000:20000;return native(calls===1?{kind:'tool',message:'Find an image.',tool:{name:'search_assets',source:'uploads',query:'Picture'}}:proposal);};
    assert.equal((await service.complete({message:'Make a design with an image.',context,history:[]},undefined,{onProgress:value=>{progress=value;}})).kind,'proposal');
    assert.equal(calls,2);assert.equal(progress.providerAttempts,2);assert.equal(clock,71000);assert.equal(progress.modelMs,55000);assert.equal(progress.imageMs,16000);
    assert.deepEqual(progress.stages.filter(row=>row.elapsedMs).map(row=>row.phase),['design-generation','image-search','tool-followup']);assert(!JSON.stringify(progress).includes('private-budget-key'));
    budgets.create=(signal,options)=>savedCreate(signal,{...options,modelMs:15});calls=0;
    global.fetch=async(_url,options)=>{calls++;upstream=options.signal;return new Promise(()=>{});};
    await assert.rejects(service.complete({message:'Make a design.',context,history:[]}),error=>{assert.equal(error.phase,'design-generation');assert.equal(error.workTrace.modelSteps,1);assert(!JSON.stringify(error).includes('private-budget-key'));return true;});
    assert(upstream.aborted);assert.equal(calls,1,'a real model timeout is not a malformed-JSON repair');
    console.log('AI work budgets: 71s tool sequence with 55s model work, separate image allowance, cumulative model cap, exact timeout phase, transport/Stop cancellation and secret-free trace passed');
  } finally {global.fetch=savedFetch;budgets.create=savedCreate;assets.search=savedSearch;keys.forEach(key=>saved[key]===undefined?delete process.env[key]:process.env[key]=saved[key]);}
})().catch(error=>{console.error(error);process.exitCode=1;});
