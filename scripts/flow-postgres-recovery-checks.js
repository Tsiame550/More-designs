'use strict';
const assert=require('node:assert/strict'),crypto=require('crypto'),dns=require('node:dns').promises;
const recovery=require('../src/lib/flowRecovery');
module.exports=async({db,flow,jobs})=>{
 assert.equal(process.env.MORE_FLOW_TEST_ISOLATED,'1');
 const owner='recovery-owner',other='recovery-other',nativeFetch=global.fetch,nativeLookup=dns.lookup,nativeBoundary=recovery.boundary;let server;
 const claim=async id=>{await db.run("UPDATE jobs SET status='running',attempts=attempts+1 WHERE id=? AND status='queued'",[id]);return jobs.getJob(id);};
 const failRun=async job=>{let failure;try{await flow.execute(job);}catch(error){failure=error;}assert(failure);await jobs.fail(job.id,failure.message,{retry:false,trace:failure.flowTrace,expectedAttempt:job.attempts});};
 const decision=(checkpoint,action,extra={})=>({action,expected_version:checkpoint.version,request_id:crypto.randomUUID(),...extra});
 const make=async name=>{
  const definition={nodes:[{id:'t',type:'trigger',config:{}},{id:'one',type:'http',config:{url:'https://example.invalid/one',method:'GET',output:'first'}},
   {id:'two',type:'http',config:{url:'https://example.invalid/two',method:'POST',body:'{}',output:'second',idempotency_mode:'key'}},
   {id:'three',type:'http',config:{url:'https://example.invalid/three',body:'{}',field_mappings:[{target:{field:'body',path:['prior']},source:{node_id:'two',path:['id']},transform:'identity'}]}}],edges:[{from:'t',to:'one'},{from:'one',to:'two'},{from:'two',to:'three'}]};
  const automation=(await flow.create(owner,{name,trigger_kind:'manual',definition})).automation;
  const admitted=await flow.enqueueRun(automation,{customer:'PRIVATE_ORIGINAL_INPUT'});return {automation,job:await claim(admitted.id),definition};
 };
 try{
  for(const user of [owner,other])await db.run('INSERT INTO users(id,email) VALUES(?,?)',[user,user+'@example.invalid']);dns.lookup=async()=>[{address:'8.8.8.8'}];
  let requests={one:0,two:0,three:0},failTwo=true,keys=[],effects=new Set();
  global.fetch=async(endpoint,options)=>{
   const path=new URL(endpoint).pathname.slice(1);assert(['one','two','three'].includes(path));requests[path]++;
   if(path==='one')return new Response('{"id":"PRIVATE_ONE"}');
   if(path==='two'){const key=options.headers['idempotency-key'];assert.match(key,/^mflow_[a-f0-9]{64}$/);keys.push(key);effects.add(key);if(failTwo){failTwo=false;throw Error('PRIVATE_AMBIGUOUS_PROVIDER_ERROR');}return new Response('{"id":"PRIVATE_TWO"}');}
   assert.equal(JSON.parse(options.body).prior,'PRIVATE_TWO');return new Response('{"ok":true}');
  };
  const first=await make('Confirm completed');await failRun(first.job);
  let checkpoint=await recovery.inspect(owner,first.automation.id,first.job.id);assert.equal(checkpoint.phase,'in_flight');assert.equal(checkpoint.node_id,'two');assert.deepEqual(checkpoint.receipts.map(row=>row.state),['succeeded','in_flight']);assert(!JSON.stringify(checkpoint).includes('PRIVATE'));
  assert.equal((await jobs.getJob(first.job.id)).payload.input,undefined);assert.equal((await flow.retryFailed(first.automation.id,owner,first.job.id)).status,409);
  const stored=await db.get('SELECT checkpoint_ciphertext FROM flow_run_checkpoints WHERE job_id=?',[first.job.id]);assert(stored.checkpoint_ciphertext);assert(!stored.checkpoint_ciphertext.includes('PRIVATE'));
  await assert.rejects(recovery.inspect(other,first.automation.id,first.job.id),error=>error.status===404);
  await assert.rejects(recovery.act(other,first.automation.id,first.job.id,decision(checkpoint,'retry_uncertain',{confirm_uncertain:true})),error=>error.status===404);
  await assert.rejects(recovery.act(owner,first.automation.id,first.job.id,decision(checkpoint,'retry_uncertain')),error=>error.status===400);
  await assert.rejects(recovery.act(owner,first.automation.id,first.job.id,decision(checkpoint,'confirm_completed',{confirm_uncertain:true,output:{api_token:'PRIVATE_MUST_NOT_ACCEPT'}})),error=>error.status===400);
  const confirmed=decision(checkpoint,'confirm_completed',{confirm_uncertain:true,output:{id:'PRIVATE_TWO'}});
  const concurrent=await Promise.all(Array.from({length:6},()=>recovery.act(owner,first.automation.id,first.job.id,confirmed)));assert.equal(concurrent.filter(row=>!row.duplicate).length,1);
  await assert.rejects(recovery.act(owner,first.automation.id,first.job.id,{...confirmed,output:{id:'different'}}),error=>error.status===409);
  const changed=JSON.parse(JSON.stringify(first.definition));changed.nodes[3].config.url='https://example.invalid/changed';await flow.update(first.automation.id,owner,{name:'Edited',trigger_kind:'manual',definition:changed});
  const resumed=await claim(first.job.id);await jobs.fail(first.job.id,'Late old worker',{retry:false,expectedAttempt:first.job.attempts});assert.equal((await jobs.getJob(first.job.id)).status,'running');
  await jobs.complete(first.job.id,await flow.execute(resumed),{expectedAttempt:resumed.attempts});assert.deepEqual(requests,{one:1,two:1,three:1});
  assert.equal((await jobs.getJob(first.job.id)).status,'succeeded');assert.equal((await db.get('SELECT admitted FROM flow_usage_monthly WHERE user_id=?',[owner])).admitted,'1');
  assert.equal((await recovery.act(owner,first.automation.id,first.job.id,confirmed)).duplicate,true);
  checkpoint=await recovery.inspect(owner,first.automation.id,first.job.id);assert.equal(checkpoint.receipts[1].state,'confirmed');assert(!JSON.stringify(checkpoint).includes('PRIVATE'));
  assert.equal((await db.get('SELECT checkpoint_ciphertext FROM flow_run_checkpoints WHERE job_id=?',[first.job.id])).checkpoint_ciphertext,null);
  // Explicit uncertain retry reuses the key and skips earlier requests; simulated provider deduplicates effects.
  requests={one:0,two:0,three:0};keys=[];effects.clear();failTwo=true;const second=await make('Retry unknown request');await failRun(second.job);
  const operations=require('../src/lib/flowOperations');let attemptIncident=(await operations.list(owner,{kind:'run_failed',state:'all'})).incidents.find(row=>row.source_id===second.job.id);assert.equal(attemptIncident.source_attempt,1);await operations.act(owner,attemptIncident.id,{action:'resolve',expected_version:attemptIncident.version});
  checkpoint=await recovery.inspect(owner,second.automation.id,second.job.id);const retry=decision(checkpoint,'retry_uncertain',{confirm_uncertain:true});await recovery.act(owner,second.automation.id,second.job.id,retry);
  failTwo=true;const secondAttempt=await claim(second.job.id);await failRun(secondAttempt);const incidents=(await operations.list(owner,{kind:'run_failed',state:'all'})).incidents.filter(row=>row.source_id===second.job.id);assert.equal(incidents.length,2);assert(incidents.some(row=>row.source_attempt===2&&row.state==='open'));assert(incidents.some(row=>row.source_attempt===1&&row.state==='resolved'));
  checkpoint=await recovery.inspect(owner,second.automation.id,second.job.id);await recovery.act(owner,second.automation.id,second.job.id,decision(checkpoint,'retry_uncertain',{confirm_uncertain:true}));const thirdAttempt=await claim(second.job.id);await jobs.complete(second.job.id,await flow.execute(thirdAttempt),{expectedAttempt:thirdAttempt.attempts});assert.deepEqual(requests,{one:1,two:3,three:1});assert(keys.every(key=>key===keys[0]));assert.equal(effects.size,1);
  // Committed completion before interruption has a ready checkpoint; no preceding request repeats.
  requests={one:0,two:0,three:0};failTwo=false;const ready=await make('Ready boundary');recovery.boundary=async(...args)=>{await nativeBoundary(...args);if(args[2]==='after'&&args[3].id==='one')throw Error('Worker stopped after committed action');};await failRun(ready.job);recovery.boundary=nativeBoundary;
  checkpoint=await recovery.inspect(owner,ready.automation.id,ready.job.id);assert.equal(checkpoint.phase,'ready');assert.equal(checkpoint.node_id,'two');
  // Recovery respects queue capacity and rolls back failed decisions.
  const padding=JSON.stringify({automationId:ready.automation.id,testCapacity:true});await db.run(`INSERT INTO jobs(id,type,status,user_id,payload,attempts,max_attempts,available_at_ms,created_at,updated_at)
   SELECT md5(random()::text||g)::uuid::text,'flow.run','queued',?,?,0,1,0,?,? FROM generate_series(1,100) g`,[owner,padding,new Date().toISOString(),new Date().toISOString()]);
  await assert.rejects(recovery.act(owner,ready.automation.id,ready.job.id,decision(checkpoint,'resume')),error=>error.status===429);
  assert.equal((await jobs.getJob(ready.job.id)).status,'failed');await db.run("DELETE FROM jobs WHERE user_id=? AND payload::jsonb->>'testCapacity'='true'",[owner]);
  await recovery.act(owner,ready.automation.id,ready.job.id,decision(checkpoint,'resume'));const readyAttempt=await claim(ready.job.id);await jobs.complete(ready.job.id,await flow.execute(readyAttempt));assert.deepEqual(requests,{one:1,two:1,three:1});
  // Cancellation during an in-flight action permits that action to finish but blocks the next one and cannot recreate private state.
  const bulk=require('../src/lib/flowBulk');const batch=await bulk.create(owner,second.automation.id,{request_key:'cancel-in-flight',page_key:'one',items:[{}],sealed:true,definition_fingerprint:require('../src/lib/flowRevision').fingerprint(second.definition)});await bulk.dispatchDue();
  const item=(await bulk.list(owner,second.automation.id)).batches.find(row=>row.id===batch.id).items[0];const bulkJob=await claim(item.job_id);
  let entered,release,cancelCalls=0;const started=new Promise(resolve=>{entered=resolve;});const previousFetch=global.fetch;
  global.fetch=async endpoint=>{assert.equal(endpoint,'https://example.invalid/one');cancelCalls++;entered();await new Promise(resolve=>{release=resolve;});return new Response('{"id":"PRIVATE_CANCELLED_ACTION"}');};
  const pending=flow.execute(bulkJob).then(()=>null,error=>error);await started;await bulk.control(owner,second.automation.id,batch.id,'cancel');release();const cancelledFailure=await pending;assert(cancelledFailure);await jobs.fail(bulkJob.id,cancelledFailure.message,{retry:false,trace:cancelledFailure.flowTrace});global.fetch=previousFetch;
  assert.equal(cancelCalls,1);assert.equal((await db.get('SELECT checkpoint_ciphertext FROM flow_run_checkpoints WHERE job_id=?',[bulkJob.id])).checkpoint_ciphertext,null);assert.deepEqual((await recovery.inspect(owner,second.automation.id,bulkJob.id)).actions,[]);
  // Expired checkpoints cannot execute; cancel and cleanup erase the private state.
  failTwo=true;const expired=await make('Expired checkpoint');await failRun(expired.job);await db.run("UPDATE flow_run_checkpoints SET expires_at=NOW()-INTERVAL '1 second' WHERE job_id=?",[expired.job.id]);checkpoint=await recovery.inspect(owner,expired.automation.id,expired.job.id);assert.equal(checkpoint.expired,true);
  await assert.rejects(recovery.act(owner,expired.automation.id,expired.job.id,decision(checkpoint,'retry_uncertain',{confirm_uncertain:true})),error=>error.status===410);await recovery.cleanup();assert.equal((await db.get('SELECT checkpoint_ciphertext FROM flow_run_checkpoints WHERE job_id=?',[expired.job.id])).checkpoint_ciphertext,null);
  await recovery.act(owner,expired.automation.id,expired.job.id,decision(checkpoint,'cancel'));assert.equal((await jobs.getJob(expired.job.id)).status,'cancelled');
  // Preserve pre-attempt incident identities on schema upgrade, then surface a later failed attempt separately.
  const legacyId=crypto.randomUUID();await db.run('UPDATE jobs SET attempts=2 WHERE id=?',[expired.job.id]);
  await db.run("INSERT INTO flow_operation_incidents(id,user_id,kind,source_id,dedupe_key,event_key,severity,cause,live,source_active,state) VALUES(?,?,'run_failed',?,?,?,'warning','Step failed',FALSE,FALSE,'resolved')",[legacyId,owner,expired.job.id,'run_failed:'+expired.job.id,'run_failed:'+expired.job.id]);
  await operations.init();assert.equal((await db.get('SELECT source_attempt FROM flow_operation_incidents WHERE id=?',[legacyId])).source_attempt,2);
  await db.run("UPDATE jobs SET status='failed',attempts=2 WHERE id=?",[expired.job.id]);await operations.reconcile(owner);assert.equal((await db.get('SELECT COUNT(*)::int AS count FROM flow_operation_incidents WHERE source_id=?',[expired.job.id])).count,1);
  await db.run('UPDATE jobs SET attempts=3 WHERE id=?',[expired.job.id]);await operations.reconcile(owner);assert.equal((await db.get('SELECT COUNT(*)::int AS count FROM flow_operation_incidents WHERE source_id=?',[expired.job.id])).count,2);
  // Owner-authenticated APIs expose metadata only and reject stale recovery versions.
  failTwo=true;const apiCase=await make('Recovery API');await failRun(apiCase.job);checkpoint=await recovery.inspect(owner,apiCase.automation.id,apiCase.job.id);
  const express=require('express'),jwt=require('../src/lib/jwt'),tokens={};for(const user of [owner,other]){tokens[user]=jwt.sign(user);await db.run('INSERT INTO sessions(id,user_id,jwt_jti,expires_at) VALUES(?,?,?,?)',[crypto.randomUUID(),user,tokens[user].jti,tokens[user].expiresAt]);}
  const app=express();app.use(express.json());app.use('/flow',require('../src/routes/flow'));server=app.listen(0,'127.0.0.1');await require('events').once(server,'listening');
  const endpoint='http://127.0.0.1:'+server.address().port+'/flow/'+apiCase.automation.id+'/runs/'+apiCase.job.id+'/recovery',headers=user=>({'content-type':'application/json',authorization:'Bearer '+tokens[user].token});
  assert.equal((await nativeFetch(endpoint)).status,401);assert.equal((await nativeFetch(endpoint,{headers:headers(other)})).status,404);const visible=await nativeFetch(endpoint,{headers:headers(owner)});assert.equal(visible.status,200);assert.equal(visible.headers.get('cache-control'),'no-store');assert(!(await visible.text()).includes('PRIVATE'));
  const stale=await nativeFetch(endpoint,{method:'POST',headers:headers(owner),body:JSON.stringify({...decision(checkpoint,'cancel'),expected_version:checkpoint.version-1})});assert.equal(stale.status,409);
  const cancel=await nativeFetch(endpoint,{method:'POST',headers:headers(owner),body:JSON.stringify(decision(checkpoint,'cancel'))});assert.equal(cancel.status,202);
  console.log('Real PostgreSQL recovery: encrypted per-action receipts, confirmed outcomes, stable provider keys, pinned resume without replay, concurrent decision dedupe, stale-worker/version fences, queue capacity, expiry/cancellation and authenticated metadata privacy passed');
 }finally{global.fetch=nativeFetch;dns.lookup=nativeLookup;recovery.boundary=nativeBoundary;if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}}
};
