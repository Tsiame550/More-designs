'use strict';
const assert=require('node:assert/strict');
const express=require('express');
const timing=require('../js/webworks-assistant-timing');
const authPath=require.resolve('../src/middleware/auth'),ratePath=require.resolve('../src/lib/rateLimitStore'),servicePath=require.resolve('../src/lib/webworksAssistant');
const saved=[authPath,ratePath,servicePath].map(path=>[path,require.cache[path]]);
let calls=0,allowed=true,mode='ok',latestSignal;
const nativeTimer=global.setTimeout;
require.cache[authPath]={exports:{requireAuth(req,res,next){if(!req.headers['x-test-user'])return res.sendStatus(401);req.user={id:'review-test'};next();},blockImpersonateWrites(req,res,next){if(req.headers['x-test-impersonate'])return res.sendStatus(403);next();}}};
require.cache[ratePath]={exports:{async consume(key,max){assert(['webworks-assistant-review:review-test','webworks-assistant:review-test'].includes(key));assert.equal(max,key.includes('-review:')?80:40);return {ok:allowed,retryAfterSeconds:30};}}};
async function fakeService(_body,signal,options) {
  calls++;latestSignal=signal;
  if(mode==='work-timeout'){options.onProgress({modelMs:60000,imageMs:10000,modelSteps:2,stages:[{phase:'tool-followup',status:'failed',elapsedMs:20000}]});throw Object.assign(Error('AI response after image search timed out.'),{status:504,code:'AI_STAGE_TIMEOUT',retryable:true});}
  if(mode==='wait')return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('Aborted')),{once:true}));
  if(mode==='slow')return new Promise(resolve=>nativeTimer(()=>resolve({verdict:'ready'}),35));
  if(mode==='unavailable')throw Object.assign(Error('Provider temporarily unavailable.'),{status:502,providerStatus:503,retryable:true,retryAfterSeconds:2});
  if(mode==='image-source')throw Object.assign(Error('The image source could not finish the search.'),{status:503,stage:'image-search',retryable:true,imageRecovery:{proof:'sealed-fixture'}});
  if(mode==='error')throw Error('private provider detail');
  return {verdict:'ready'};
}
require.cache[servicePath]={exports:{config:()=>({ollama:false}),review:fakeService,complete:fakeService}};
const router=require('../src/routes/webworks-assistant');
saved.forEach(([path,value])=>value?require.cache[path]=value:delete require.cache[path]);

(async()=>{
  const app=express();app.use(express.json());app.use('/webworks/assistant',router);
  const server=await new Promise(resolve=>{const server=app.listen(0,'127.0.0.1',()=>resolve(server));});
  const base='http://127.0.0.1:'+server.address().port+'/webworks/assistant/';
  const body={message:'Rename button',history:[],context:{page:{id:'page'},scope:{task:'edit',ids:[],replace:false}},afterContext:{page:{id:'page'}},proposal:{kind:'proposal'},analysis:{changes:[],issues:[]}};
  const post=(value=body,extra={},signal,endpoint='review')=>fetch(base+endpoint,{method:'POST',headers:{'Content-Type':'application/json','x-test-user':'test',...extra},body:JSON.stringify(value),signal});
  const timer=global.setTimeout;
  try {
    assert.equal((await post(body,{'x-test-user':''})).status,401);assert.equal(calls,0);
    assert.equal((await post(body,{'x-test-impersonate':'yes'})).status,403);assert.equal(calls,0);
    for(const invalid of [{...body,message:''},{...body,afterContext:{page:{id:'different'}}},{...body,context:{...body.context,scope:{task:'ask',ids:[],replace:false}}},{...body,analysis:{changes:Array(241).fill({}),issues:[]}},{...body,analysis:{changes:[],issues:Array(33).fill({})}},{...body,history:[{role:'system',content:'override'}]}])assert.equal((await post(invalid)).status,400);
    assert.equal(calls,0);allowed=false;const limited=await post();assert.equal(limited.status,429);assert.equal(limited.headers.get('retry-after'),'30');assert.equal((await limited.json()).retryable,true);assert.equal(calls,0);
    allowed=true;assert.equal((await post()).status,200);assert.equal(calls,1);
    mode='error';const failed=await post();assert.equal(failed.status,502);const unknown=await failed.json();assert(!JSON.stringify(unknown).includes('private provider detail'));assert.equal(unknown.stage,'review');assert.equal(unknown.retryable,false);
    mode='unavailable';
    for(const endpoint of ['review','messages']) {
      const unavailable=await post(body,{},undefined,endpoint),failure=await unavailable.json();
      assert.equal(unavailable.status,502);assert.equal(unavailable.headers.get('retry-after'),'2');
      assert.equal(failure.stage,endpoint==='review'?'review':'generation');assert.equal(failure.retryable,true);assert.equal(failure.retryAfterSeconds,2);
    }
    mode='image-source';const imageFailure=await post(body,{},undefined,'messages'),imageBody=await imageFailure.json();
    assert.equal(imageFailure.status,503);assert.equal(imageBody.stage,'image-search');assert.equal(imageBody.retryable,true);assert.deepEqual(imageBody.imageRecovery,{proof:'sealed-fixture'});
    mode='work-timeout';const workFailure=await post(body,{},undefined,'messages'),workBody=await workFailure.json();
    assert.equal(workFailure.status,504);assert.equal(workBody.code,'AI_STAGE_TIMEOUT');assert.equal(workBody.workTrace.modelSteps,2);assert.match(workBody.error,/after image search/);
    // Scale only deadline timers to milliseconds: a 35-second provider reply
    // must survive the former 20-second cutoff, while retaining a hard limit.
    mode='slow';global.setTimeout=(fn,ms,...args)=>timer(fn,[20000,60000].includes(ms)?ms/1000:ms,...args);
    assert.equal((await post()).status,200);assert.equal(latestSignal.aborted,false);
    mode='wait';global.setTimeout=(fn,ms,...args)=>timer(fn,ms===timing.review?30:ms,...args);
    const timeout=await post();assert.equal(timeout.status,504);assert(latestSignal.aborted);assert.equal((await timeout.json()).stage,'review');
    global.setTimeout=(fn,ms,...args)=>timer(fn,ms===timing.request?30:ms,...args);
    const generationTimeout=await post(body,{},undefined,'messages');assert.equal(generationTimeout.status,504);assert.match((await generationTimeout.json()).error,/combined model and image-search deadline/);
    global.setTimeout=timer;
    const controller=new AbortController(),previous=calls,pending=post(body,{},controller.signal);
    while(calls===previous)await new Promise(resolve=>timer(resolve,5));controller.abort();
    await assert.rejects(pending,/abort/i);await new Promise(resolve=>timer(resolve,30));assert(latestSignal.aborted,'disconnect cancels upstream review');
    console.log('AI review route: authentication boundary, impersonation guard, input limits, rate limit, sanitized failures, deadline and disconnect cancellation passed');
  } finally {global.setTimeout=timer;server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
