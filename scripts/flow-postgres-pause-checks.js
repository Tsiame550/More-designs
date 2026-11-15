'use strict';
const assert=require('node:assert/strict'),crypto=require('crypto'),dns=require('node:dns').promises;
const {execFileSync}=require('node:child_process');
const pauses=require('../src/lib/flowPauses'),bulk=require('../src/lib/flowBulk');
module.exports=async({db,flow,jobs})=>{
 assert.equal(process.env.MORE_FLOW_TEST_ISOLATED,'1');
 const owner='pause-owner',other='pause-other',nativeFetch=global.fetch,nativeLookup=dns.lookup;
 let server,before=0,after=0;
 const running=async id=>{await db.run("UPDATE jobs SET status='running',attempts=attempts+1 WHERE id=? AND status='queued'",[id]);return jobs.getJob(id);};
 try{
  for(const user of [owner,other])await db.run('INSERT INTO users(id,email) VALUES(?,?)',[user,user+'@example.invalid']);
  const definition={nodes:[{id:'t',type:'trigger',config:{}},{id:'before',type:'http',config:{url:'https://example.invalid/before',method:'GET',output:'first'}},
   {id:'approve',type:'approval',config:{prompt:'Review this invoice',review_fields:[['customer'],['first','id']],deadline_seconds:86400,reminder_seconds:60}},
   {id:'wait',type:'wait',config:{duration_seconds:3600}},{id:'after',type:'http',config:{url:'https://example.invalid/after',body:'{}',field_mappings:[{target:{field:'body',path:['id']},source:{node_id:'before',path:['id']},transform:'identity'}]}}],
   edges:[{from:'t',to:'before'},{from:'before',to:'approve'},{from:'approve',to:'wait'},{from:'wait',to:'after'}]};
  const automation=(await flow.create(owner,{name:'Paused invoice',trigger_kind:'manual',definition})).automation;
  dns.lookup=async()=>[{address:'8.8.8.8'}];global.fetch=async(endpoint,options)=>{
   if(endpoint==='https://example.invalid/before'){before++;return new Response(JSON.stringify({id:'PRIVATE_UPSTREAM_ID'}));}
   assert.equal(endpoint,'https://example.invalid/after');after++;assert.deepEqual(JSON.parse(options.body),{id:'PRIVATE_UPSTREAM_ID'});return new Response(JSON.stringify({private:'PRIVATE_PROVIDER_RETURN'}));
  };
  const admitted=await flow.enqueueRun(automation,{customer:'PRIVATE_CUSTOMER'}),original=await running(admitted.id);
  const waiting=await flow.execute(original);assert.equal(waiting.status,'waiting');assert.equal(before,1);assert.equal(after,0);
  await jobs.complete(original.id,waiting);assert.equal((await jobs.getJob(original.id)).status,'waiting');assert.equal((await jobs.getJob(original.id)).payload.input,undefined);
  const encrypted=await db.get('SELECT checkpoint_ciphertext FROM flow_pauses WHERE job_id=?',[original.id]);assert(encrypted.checkpoint_ciphertext);assert(!encrypted.checkpoint_ciphertext.includes('PRIVATE'));
  let inbox=await pauses.list(owner,automation.id);assert(!JSON.stringify(inbox).includes('PRIVATE'));const approval=inbox.pauses[0];
  assert.equal(approval.can_review,true);assert.deepEqual((await pauses.review(owner,automation.id,approval.id)).fields.map(field=>field.value),['PRIVATE_CUSTOMER','PRIVATE_UPSTREAM_ID']);
  await assert.rejects(pauses.review(other,automation.id,approval.id),error=>error.status===404);
  await assert.rejects(pauses.list(other,automation.id),error=>error.status===404);await assert.rejects(pauses.resolve(other,automation.id,approval.id,'approve'),error=>error.status===404);
  await db.run("UPDATE flow_pauses SET next_reminder_at=NOW()-INTERVAL '1 second' WHERE id=?",[approval.id]);await Promise.all([pauses.tick(),pauses.tick()]);
  assert.equal((await pauses.list(owner,automation.id)).pauses[0].reminders,1);
  const decisions=await Promise.all(Array.from({length:8},()=>pauses.resolve(owner,automation.id,approval.id,'approve')));assert.equal(decisions.filter(value=>!value.duplicate).length,1);
  await assert.rejects(pauses.resolve(owner,automation.id,approval.id,'reject'),error=>error.status===409);
  assert.equal((await jobs.getJob(original.id)).status,'queued');assert.equal((await db.get('SELECT COUNT(*)::int AS count FROM flow_usage_events WHERE job_id=?',[original.id])).count,1);
  const nextAttempt=await running(original.id);
  await jobs.fail(original.id,'OLD_WORKER_FAILURE',{retry:false,expectedAttempt:original.attempts});await jobs.complete(original.id,{status:'success'},{expectedAttempt:original.attempts});assert.equal((await jobs.getJob(original.id)).status,'running');
  const changed=JSON.parse(JSON.stringify(definition));changed.nodes[4].config.url='https://example.invalid/changed';await flow.update(automation.id,owner,{name:'Edited after approval',trigger_kind:'manual',definition:changed});
  assert.equal((await flow.execute(nextAttempt)).status,'waiting');assert.equal(before,1);assert.equal(after,0);
  inbox=await pauses.list(owner,automation.id);const delay=inbox.pauses.find(row=>row.kind==='wait');assert(delay);await assert.rejects(pauses.resolve(owner,automation.id,delay.id,'approve'),error=>error.status===409);
  await pauses.tick();assert.equal((await jobs.getJob(original.id)).status,'waiting');await db.run("UPDATE flow_pauses SET due_at=NOW()-INTERVAL '1 second' WHERE id=?",[delay.id]);await Promise.all([pauses.tick(),pauses.tick()]);
  assert.equal((await jobs.getJob(original.id)).status,'queued');const finalAttempt=await running(original.id);await jobs.complete(original.id,await flow.execute(finalAttempt),{expectedAttempt:finalAttempt.attempts});assert.equal(before,1);assert.equal(after,1);
  const finished=await jobs.getJob(original.id);assert.equal(finished.status,'succeeded');assert(!JSON.stringify(finished.result).includes('PRIVATE'));assert.deepEqual(finished.result.events.map(event=>event.nodeId),['t','before','approve','wait','after']);
  assert.equal((await db.get('SELECT COUNT(*)::int AS count FROM flow_pauses WHERE job_id=? AND checkpoint_ciphertext IS NOT NULL',[original.id])).count,0);
  // Timed runs resume in a fresh Node process, retaining encrypted state and history.
  const simple={nodes:[{id:'t',type:'trigger',config:{}},{id:'set',type:'set',config:{key:'secret',value:'PRIVATE_RESTART'}},{id:'wait',type:'wait',config:{duration_seconds:60}},{id:'done',type:'log',config:{message:'Finished'}}],edges:[{from:'t',to:'set'},{from:'set',to:'wait'},{from:'wait',to:'done'}]};
  const timer=(await flow.create(owner,{name:'Restart timer',trigger_kind:'manual',definition:simple})).automation;
  const timerJob=await flow.enqueueRun(timer,{});assert.equal((await flow.execute(await running(timerJob.id))).status,'waiting');
  await db.run("UPDATE flow_pauses SET due_at=NOW()-INTERVAL '1 second' WHERE job_id=?",[timerJob.id]);await pauses.tick();
  const child=`(async()=>{const db=require('./src/lib/db'),flow=require('./src/lib/flowAutomations'),jobs=require('./src/lib/jobs');await db.init();await db.run("UPDATE jobs SET status='running',attempts=attempts+1 WHERE id=? AND status='queued'",[process.env.PAUSE_TEST_JOB]);const job=await jobs.getJob(process.env.PAUSE_TEST_JOB);await jobs.complete(job.id,await flow.execute(job),{expectedAttempt:job.attempts});await db.close();})().catch(()=>process.exit(1));`;
  execFileSync(process.execPath,['-e',child],{cwd:require('path').resolve(__dirname,'..'),env:{...process.env,PAUSE_TEST_JOB:timerJob.id},stdio:'pipe',timeout:30000});
  assert.equal((await jobs.getJob(timerJob.id)).status,'succeeded');assert.equal((await jobs.getJob(timerJob.id)).result.events.filter(event=>event.nodeId==='set').length,1);
  const gateDefinition={nodes:[{id:'t',type:'trigger',config:{}},{id:'approve',type:'approval',config:{deadline_seconds:3600}},{id:'done',type:'log',config:{message:'Complete'}}],edges:[{from:'t',to:'approve'},{from:'approve',to:'done'}]};
  const gated=(await flow.create(owner,{name:'Approval cases',trigger_kind:'manual',definition:gateDefinition})).automation;
  const pending=async()=>{const job=await flow.enqueueRun(gated,{});await flow.execute(await running(job.id));return (await pauses.list(owner,gated.id)).pauses.find(row=>row.job_id===job.id);};
  const rejected=await pending();await pauses.resolve(owner,gated.id,rejected.id,'reject');assert.equal((await jobs.getJob(rejected.job_id)).status,'cancelled');assert.equal((await db.get('SELECT checkpoint_ciphertext FROM flow_pauses WHERE id=?',[rejected.id])).checkpoint_ciphertext,null);
  const expired=await pending();await db.run("UPDATE flow_pauses SET due_at=NOW()-INTERVAL '1 second' WHERE id=?",[expired.id]);assert.equal((await pauses.resolve(owner,gated.id,expired.id,'approve')).state,'expired');assert.equal((await jobs.getJob(expired.job_id)).status,'cancelled');
  const automatic=await pending();await db.run("UPDATE flow_pauses SET due_at=NOW()-INTERVAL '1 second' WHERE id=?",[automatic.id]);await pauses.tick();assert.equal((await jobs.getJob(automatic.job_id)).status,'cancelled');
  const staleApproval=await pending();await pauses.resolve(owner,gated.id,staleApproval.id,'approve');await db.run("UPDATE flow_pauses SET expires_at=NOW()-INTERVAL '1 second' WHERE id=?",[staleApproval.id]);await pauses.tick();assert.equal((await jobs.getJob(staleApproval.job_id)).status,'cancelled');
  // Bulk sequencing treats waiting as active; cancelling removes retained state.
  const batch=await bulk.create(owner,gated.id,{request_key:'waiting-bulk',page_key:'one',items:[{},{}],sealed:true,definition_fingerprint:require('../src/lib/flowRevision').fingerprint(gateDefinition)});await bulk.dispatchDue();
  let progress=(await bulk.list(owner,gated.id)).batches.find(row=>row.id===batch.id);const item=progress.items[0];await flow.execute(await running(item.job_id));
  await db.run("UPDATE flow_bulk_runs SET next_at=NOW()-INTERVAL '1 second' WHERE id=?",[batch.id]);await bulk.dispatchDue();progress=(await bulk.list(owner,gated.id)).batches.find(row=>row.id===batch.id);assert.equal(progress.progress.waiting,1);assert.equal(progress.progress.pending,1);
  await bulk.control(owner,gated.id,batch.id,'cancel');assert.equal((await jobs.getJob(item.job_id)).status,'cancelled');assert.equal((await db.get('SELECT checkpoint_ciphertext FROM flow_pauses WHERE job_id=?',[item.job_id])).checkpoint_ciphertext,null);
  // Authenticated routes never return checkpoint data and cannot decide for another owner.
  const express=require('express'),jwt=require('../src/lib/jwt'),tokens={};for(const user of [owner,other]){tokens[user]=jwt.sign(user);await db.run('INSERT INTO sessions(id,user_id,jwt_jti,expires_at) VALUES(?,?,?,?)',[crypto.randomUUID(),user,tokens[user].jti,tokens[user].expiresAt]);}
  const app=express();app.use(express.json());app.use('/flow',require('../src/routes/flow'));server=app.listen(0,'127.0.0.1');await require('events').once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port+'/flow/'+gated.id+'/pauses',headers=user=>({'content-type':'application/json',authorization:'Bearer '+tokens[user].token});
  assert.equal((await nativeFetch(base)).status,401);assert.equal((await nativeFetch(base,{headers:headers(other)})).status,404);
  const visible=await nativeFetch(base,{headers:headers(owner)});assert.equal(visible.status,200);const text=await visible.text();assert(!text.includes('PRIVATE'));assert(!text.includes('checkpoint'));
  const apiPause=await pending();
  assert.equal((await nativeFetch(base+'/'+apiPause.id+'/review',{headers:headers(other)})).status,404);
  const reviewResponse=await nativeFetch(base+'/'+apiPause.id+'/review',{headers:headers(owner)});assert.equal(reviewResponse.status,200);assert.equal(reviewResponse.headers.get('cache-control'),'no-store');assert.deepEqual(await reviewResponse.json(),{fields:[]});
  assert.equal((await nativeFetch(base+'/'+apiPause.id+'/resolve',{method:'POST',headers:headers(other),body:JSON.stringify({action:'approve'})})).status,404);
  assert.equal((await nativeFetch(base+'/'+apiPause.id+'/resolve',{method:'POST',headers:headers(owner),body:JSON.stringify({action:'reject'})})).status,200);
  console.log('Real PostgreSQL pauses: encrypted checkpoints, source outputs, owner isolation, concurrent idempotent decisions/timers, reminders/expiry, version pinning, stale-worker fencing, process restart, bulk cancellation and metadata-only routes passed');
 }finally{global.fetch=nativeFetch;dns.lookup=nativeLookup;if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}}
};
