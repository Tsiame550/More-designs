'use strict';
const assert=require('node:assert/strict');
const policy=require('../src/lib/webworksAssistantRetry');
const service=require('../src/lib/webworksAssistant');
const timers=require('node:timers/promises');
const response=(status=503,header,details)=>({ok:false,status,headers:{get:()=>header},json:async()=>({error:{status:'UNAVAILABLE',message:'private provider detail',details}})});
const success=()=>({ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:'{"kind":"reply","operation":"reply","message":"Recovered."}'}]}]})});
const retryInfo=retryDelay=>[{'@type':'type.googleapis.com/google.rpc.RetryInfo',retryDelay}];

(async()=>{
  const now=Date.parse('2026-11-21T10:00:00Z');
  assert.equal(policy.retryDelay(response(503,'2'),{},0,now,()=>0).delayMs,2000);
  assert.equal(policy.retryDelay(response(503,new Date(now+5000).toUTCString()),{},0,now,()=>0).delayMs,5000);
  assert.equal(policy.retryDelay(response(503,'invalid'),{},1,now,()=>0).delayMs,2000);
  assert.equal(policy.retryDelay(response(),{error:{details:retryInfo('3.5s')}},0,now,()=>0).delayMs,3500);
  assert.equal(policy.retryDelay(response(503,'2'),[{error:{details:retryInfo('4s')}}],0,now,()=>0).delayMs,4000);
  assert.equal(policy.retryDelay(response(),{error:{details:retryInfo('-1s')}},0,now,()=>0).delayMs,1000);
  assert.equal(policy.retryDelay(response(429),{},0).retryable,false);
  const keys=['NEON_AI_GATEWAY_BASE_URL','NEON_AI_GATEWAY_TOKEN','WEBWORKS_AI_API_KEY','GEMINI_API_KEY','GEMINI_MODEL','GEMINI_AI_MODEL'];
  const saved=Object.fromEntries(keys.map(key=>[key,process.env[key]])),fetchBefore=global.fetch,waitBefore=timers.setTimeout;
  try {
    keys.forEach(key=>delete process.env[key]);process.env.GEMINI_API_KEY='offline-retry-key';process.env.GEMINI_MODEL='gemini-3.1-flash-lite';
    const input={message:'Read the disposable scene.',history:[],context:{scope:{task:'ask',ids:[],replace:false}}};
    let calls=[],waits=[];
    timers.setTimeout=async(delay,_value,{signal}={})=>{signal?.throwIfAborted();waits.push(delay);};
    global.fetch=async(url,options)=>{calls.push({url,body:options.body,headers:options.headers});return calls.length===1?response(503,'2'):calls.length===2?response(503,undefined,retryInfo('4s')):success();};
    assert.equal((await service.complete(input)).message,'Recovered.');assert.equal(calls.length,3);assert.deepEqual(waits,[2000,4000]);
    assert(calls.every(call=>call.url===calls[0].url&&call.body===calls[0].body&&call.headers['x-goog-api-key']==='offline-retry-key'),'all retries use exactly the same provider, model, prompt and credential');

    calls=[];waits=[];global.fetch=async()=>{calls.push(1);return response();};
    await assert.rejects(service.complete(input),error=>{assert.equal(error.providerStatus,503);assert.equal(error.retryable,true);assert(!error.message.includes('private provider detail'));return true;});
    assert.equal(calls.length,3);assert.equal(waits.length,2);assert(waits[0]>=1000&&waits[0]<=1250);assert(waits[1]>=2000&&waits[1]<=2250);
    for(const upstream of [response(503,'90'),response(503,undefined,retryInfo('90s'))]) {
      calls=[];waits=[];global.fetch=async()=>{calls.push(1);return upstream;};
      await assert.rejects(service.complete(input),error=>error.retryable===true&&error.retryAfterSeconds===90);
      assert.equal(calls.length,1,'long provider cooldowns are reported without an early retry');assert.equal(waits.length,0);
    }
    for(const status of [400,401,403,404,429]) {
      calls=[];waits=[];global.fetch=async()=>{calls.push(1);return response(status);};
      await assert.rejects(service.complete(input),error=>error.providerStatus===status&&error.retryable===false);
      assert.equal(calls.length,1);assert.equal(waits.length,0);
    }
    const controller=new AbortController(),reason=Error('Stop during cooldown');calls=[];
    global.fetch=async()=>{calls.push(1);return response();};
    timers.setTimeout=async(_delay,_value,{signal})=>{controller.abort(reason);signal.throwIfAborted();};
    await assert.rejects(service.complete(input,controller.signal),error=>error===reason);assert.equal(calls.length,1);
    calls=[];await assert.rejects(service.complete(input,AbortSignal.abort(reason)),error=>error===reason);assert.equal(calls.length,0);
  } finally {
    global.fetch=fetchBefore;timers.setTimeout=waitBefore;keys.forEach(key=>saved[key]===undefined?delete process.env[key]:process.env[key]=saved[key]);
  }
  console.log('AI provider recovery: spaced bounded retries, Retry-After/RPC cooldowns, unchanged request/model, permanent-error rejection and cancellation passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
