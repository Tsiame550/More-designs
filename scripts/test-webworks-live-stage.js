'use strict';
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const {runStage,describeFailure}=require('./webworks-live-stage');
const timing=require('../js/webworks-assistant-timing');

(async()=>{
  assert.equal(timing.review,60000);
  assert.equal(timing.imageWork,timing.assetSearch*3);assert(timing.request>=timing.activeGeneration+timing.imageWork);
  assert(timing.total>=timing.request*2+timing.review*2+timing.capture*3+timing.assets*2,'full transaction budget covers all bounded stages');
  const logs=[];
  assert.equal(await runStage('READY',100,async()=>42,line=>logs.push(line)),42);
  assert.match(logs[0],/READY START \(0.1s deadline\)/);
  let cancelled;
  await assert.rejects(runStage('DRAFT REVIEW',15,signal=>{cancelled=signal;return new Promise(()=>{});},()=>{}),error=>{
    assert.equal(error.name,'TimeoutError');assert.equal(error.liveStage.label,'DRAFT REVIEW');assert.equal(error.liveStage.budgetMs,15);
    assert.match(describeFailure(error),/DRAFT REVIEW: provider did not return a complete response after/);
    assert.match(describeFailure(error),/0.015s deadline/);assert(!describeFailure(error).includes('60 seconds'));
    return true;
  });
  assert(cancelled.aborted);
  const failure=Object.assign(Error('fetch failed'),{cause:{code:'UND_ERR_CONNECT_TIMEOUT'}});
  await assert.rejects(runStage('REPLY',100,async()=>{throw failure;},()=>{}),error=>{
    assert.match(describeFailure(error),/REPLY: fetch failed \(Transport UND_ERR_CONNECT_TIMEOUT/);return true;
  });
  const timer=global.setTimeout, interval=global.setInterval, clear=global.clearInterval;
  let heartbeatCleared=false,beat;
  try {
    global.setInterval=fn=>{beat=fn;return 'heartbeat';};
    global.clearInterval=id=>{if(id==='heartbeat')heartbeatCleared=true;else clear(id);};
    await runStage('WAITING',100,async()=>{beat();return 1;},line=>logs.push(line));
    assert(logs.some(line=>/WAITING: waiting for provider/.test(line)));assert(heartbeatCleared);
  } finally {global.setTimeout=timer;global.setInterval=interval;global.clearInterval=clear;}

  // Exercise the actual CLI dispatcher and error printer with no .env read,
  // provider connection or project writes. Simulate either review stage failing.
  for(const failedRound of [0,1]) {
    const script=`
      require.cache[require.resolve('dotenv')]={exports:{config:()=>({})}};
      const timingPath=require.resolve('./js/webworks-assistant-timing');
      require.cache[timingPath]={exports:{...require(timingPath),review:20000}};
      let calls=0;
      require.cache[require.resolve('./src/lib/webworksAssistant')]={exports:{
        config:()=>({token:'offline-secret-key',model:'fixture-model',gemini:true}),
        review:async()=>{
          if(calls++===${failedRound})throw new DOMException('offline-secret-key','TimeoutError');
          return {verdict:'revise',proposal:{kind:'proposal',operation:'edit',message:'Preserve card.',updates:[{id:'button',props:{text:'Get started'}}]}};
        }
      }};
      process.argv.push('--review');require('./scripts/check-webworks-ai');
    `;
    const child=spawnSync(process.execPath,['-e',script],{cwd:path.resolve(__dirname,'..'),encoding:'utf8',timeout:3000});
    assert.equal(child.status,1,child.stderr);
    const label=failedRound===0?'DRAFT CORRECTION REVIEW':'CORRECTED DRAFT REVIEW';
    assert(child.stdout.includes('LIVE '+label+' START (20s deadline)'),child.stdout);
    assert(child.stderr.includes(label+': provider did not return a complete response'),child.stderr);
    assert(child.stderr.includes('(20s deadline)'),child.stderr);
    assert(!child.stderr.includes('60 seconds'));assert(!child.stderr.includes('offline-secret-key'));
    if(failedRound===1)assert(child.stdout.includes('LIVE DRAFT CORRECTION OK'));
  }
  // The live dispatcher follows the same compact review -> generation -> review protocol.
  const compactScript=`
    require.cache[require.resolve('dotenv')]={exports:{config:()=>({})}};
    let calls=0;
    require.cache[require.resolve('./src/lib/webworksAssistant')]={exports:{
      config:()=>({token:'offline-secret-key',model:'fixture-model',gemini:true}),
      review:async()=>++calls===1?{verdict:'revise',correction:'Preserve the card.'}:{verdict:'ready',requirements:[{status:'met'}],coverage:{visual:'unavailable'}},
      complete:async input=>{
        require('node:assert/strict').equal(input.revisionFeedback.correction,'Preserve the card.');
        return {kind:'proposal',operation:'edit',message:'Preserve card.',updates:[{id:'button',props:{text:'Get started'}}]};
      }
    }};
    process.argv.push('--review');require('./scripts/check-webworks-ai');
  `;
  const compactChild=spawnSync(process.execPath,['-e',compactScript],{cwd:path.resolve(__dirname,'..'),encoding:'utf8',timeout:3000});
  assert.equal(compactChild.status,0,compactChild.stderr);assert(compactChild.stdout.includes('DRAFT REFINEMENT START'));assert(compactChild.stdout.includes('LIVE REVIEW OK'));
  console.log('AI live checks: shared stage budgets, bounded hangs, elapsed progress, exact failing review stage/deadline, transport codes and redacted CLI failures passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
