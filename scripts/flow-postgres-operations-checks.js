'use strict';
const assert=require('node:assert/strict'),crypto=require('crypto');
const operations=require('../src/lib/flowOperations'),credentials=require('../src/lib/flowApiCredentials'),pauses=require('../src/lib/flowPauses');
module.exports=async({db,flow,jobs})=>{
 assert.equal(process.env.MORE_FLOW_TEST_ISOLATED,'1');
 const owner='operations-owner',other='operations-other',originalHosts=process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS;let server;
 const heartbeatRows=await db.all('SELECT worker_id,stopped FROM flow_worker_heartbeats');
 try{
  for(const user of [owner,other])await db.run('INSERT INTO users(id,email) VALUES(?,?)',[user,user+'@example.invalid']);
  process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS='api.airtable.com';
  const credential=await credentials.create(owner,{name:'Shared Airtable',hostname:'api.airtable.com',token:'PRIVATE_OPERATIONS_TOKEN'});
  const definition={nodes:[{id:'t',type:'trigger',config:{}},{id:'record',type:'airtable_create',config:{credential_id:credential.id,base_id:'app1234567890ABCD',table_id:'tbl1234567890ABCD',fields:'{"Name":"Example"}'}}],edges:[{from:'t',to:'record'}]};
  const first=(await flow.create(owner,{name:'Invoices',trigger_kind:'manual',definition})).automation;
  const second=(await flow.create(owner,{name:'Customers',trigger_kind:'manual',definition})).automation;
  const slack=(await flow.create(owner,{name:'Team alerts',trigger_kind:'manual',definition:{nodes:[{id:'t',type:'trigger',config:{}},{id:'slack',type:'slack_message',config:{channel:'C123',message:'Example'}}],edges:[{from:'t',to:'slack'}]}})).automation;
  const otherAutomation=(await flow.create(other,{name:'Other owner',trigger_kind:'manual',definition:{nodes:[{id:'t',type:'trigger',config:{}}],edges:[]}})).automation;
  const failRun=async automation=>{const job=await flow.enqueueRun(automation,{private:'PRIVATE_CUSTOMER_INPUT'});await db.run("UPDATE jobs SET status='running',attempts=1 WHERE id=?",[job.id]);await jobs.fail(job.id,'PRIVATE_PROVIDER_RAW_ERROR',{retry:false});return job;};
  const failed=await failRun(first);
  await db.run("UPDATE flow_api_credentials SET connection_health='reconnect_required',health_error_code='PRIVATE_RAW_CODE' WHERE id=?",[credential.id]);
  await Promise.all(Array.from({length:5},()=>operations.reconcile(owner)));
  let all=await operations.list(owner,{state:'all'});assert(!JSON.stringify(all).includes('PRIVATE'));assert.equal(all.incidents.filter(row=>row.kind==='run_failed').length,1);
  const connection=all.incidents.find(row=>row.kind==='connection');assert(connection);assert.equal(connection.affected_count,2);assert.deepEqual(new Set(connection.workflows.map(row=>row.automation_id)),new Set([first.id,second.id]));
  assert(all.incidents.some(row=>row.kind==='slack_connection'&&row.workflows[0].automation_id===slack.id));
  const incident=all.incidents.find(row=>row.source_id===failed.id);
  assert.equal((await operations.detail(owner,incident.id)).run.id,failed.id);assert(!JSON.stringify((await operations.detail(owner,incident.id)).run).includes('PRIVATE'));assert.equal(connection.connection_name,'Shared Airtable');
  const acknowledge=await operations.act(owner,incident.id,{action:'acknowledge',expected_version:incident.version});assert.equal(acknowledge.state,'acknowledged');
  const repeated=await operations.act(owner,incident.id,{action:'acknowledge',expected_version:incident.version});assert.equal(repeated.duplicate,true);
  assert.equal((await operations.detail(owner,incident.id)).events.length,2);
  const resolved=await operations.act(owner,incident.id,{action:'resolve',expected_version:acknowledge.version});assert.equal(resolved.state,'resolved');
  await operations.reconcile(owner);assert.equal((await operations.list(owner,{state:'all',kind:'run_failed'})).incidents.filter(row=>row.source_id===failed.id).length,1);
  assert.equal((await operations.detail(owner,incident.id)).incident.state,'resolved');
  const reopened=await operations.act(owner,incident.id,{action:'reopen',expected_version:resolved.version});assert.equal(reopened.state,'open');
  await assert.rejects(operations.act(owner,incident.id,{action:'resolve',expected_version:resolved.version}),error=>error.status===409);
  await operations.act(owner,incident.id,{action:'resolve',expected_version:reopened.version});
  await assert.rejects(operations.act(owner,connection.id,{action:'resolve',expected_version:connection.version}),error=>error.status===409);
  await operations.act(owner,connection.id,{action:'acknowledge',expected_version:connection.version});
  await db.run("UPDATE flow_api_credentials SET connection_health='healthy' WHERE id=?",[credential.id]);await operations.reconcile(owner);
  assert.equal((await operations.detail(owner,connection.id)).incident.state,'resolved');assert((await operations.detail(owner,connection.id)).events.some(event=>event.action==='recovered'));
  await db.run("UPDATE flow_api_credentials SET connection_health='degraded' WHERE id=?",[credential.id]);await operations.reconcile(owner);
  const episodes=(await operations.list(owner,{state:'all',kind:'connection'})).incidents;assert.equal(episodes.length,2);assert.notEqual(episodes[0].id,episodes[1].id);
  assert.equal((await operations.list(owner,{automation_id:second.id})).incidents.filter(row=>row.kind==='connection').length,1);
  const secondEpisode=episodes.find(row=>row.state!=='resolved');await operations.act(owner,secondEpisode.id,{action:'acknowledge',expected_version:secondEpisode.version});
  await db.run("UPDATE flow_api_credentials SET connection_health='reconnect_required' WHERE id=?",[credential.id]);await operations.reconcile(owner);assert.equal((await operations.detail(owner,secondEpisode.id)).incident.state,'open');assert((await operations.detail(owner,secondEpisode.id)).events.some(event=>event.action==='escalated'));
  await assert.rejects(operations.detail(other,incident.id),error=>error.status===404);await assert.rejects(operations.act(other,incident.id,{action:'acknowledge',expected_version:1}),error=>error.status===404);
  await assert.rejects(operations.list(other,{automation_id:first.id}),error=>error.status===404);assert.equal((await operations.list(other)).incidents.length,0);
  const raceJob=await failRun(second);const raceIncident=(await operations.list(owner,{kind:'run_failed'})).incidents.find(row=>row.source_id===raceJob.id);
  const race=await Promise.allSettled(['acknowledge','resolve'].map(action=>operations.act(owner,raceIncident.id,{action,expected_version:raceIncident.version})));assert.equal(race.filter(row=>row.status==='fulfilled').length,1);assert.equal((await operations.detail(owner,raceIncident.id)).events.length,2);
  // Pending approvals recover automatically; expired decisions remain reviewable incidents.
  const gateDefinition={nodes:[{id:'t',type:'trigger',config:{}},{id:'approval',type:'approval',config:{prompt:'Review',deadline_seconds:3600}}],edges:[{from:'t',to:'approval'}]};
  const gated=(await flow.create(owner,{name:'Approval workflow',trigger_kind:'manual',definition:gateDefinition})).automation;
  const gateJob=await flow.enqueueRun(gated,{});await db.run("UPDATE jobs SET status='running',attempts=1 WHERE id=?",[gateJob.id]);await flow.execute(await jobs.getJob(gateJob.id));
  const pause=(await pauses.list(owner,gated.id)).pauses[0];assert((await operations.list(owner)).incidents.some(row=>row.kind==='approval_pending'&&row.source_id===pause.id));
  await db.run("UPDATE flow_pauses SET due_at=NOW()-INTERVAL '1 second' WHERE id=?",[pause.id]);await pauses.tick();
  all=await operations.list(owner,{state:'all'});assert(all.incidents.some(row=>row.kind==='approval_pending'&&row.source_id===pause.id&&row.state==='resolved'));assert(all.incidents.some(row=>row.kind==='approval_expired'&&row.source_id===pause.id));
  const bulk=require('../src/lib/flowBulk');const batch=await bulk.create(owner,first.id,{request_key:'ops-paused',page_key:'one',items:[{}],sealed:true,definition_fingerprint:require('../src/lib/flowRevision').fingerprint(definition)});await bulk.control(owner,first.id,batch.id,'pause');
  assert((await operations.list(owner)).incidents.some(row=>row.kind==='bulk_paused'&&row.source_id===batch.id));await bulk.control(owner,first.id,batch.id,'cancel');assert(!(await operations.list(owner)).incidents.some(row=>row.kind==='bulk_paused'&&row.source_id===batch.id));
  const timerDef={nodes:[{id:'t',type:'trigger',config:{}},{id:'wait',type:'wait',config:{duration_seconds:3600}}],edges:[{from:'t',to:'wait'}]};const timer=(await flow.create(owner,{name:'Timer',trigger_kind:'manual',definition:timerDef})).automation;const timerJob=await flow.enqueueRun(timer,{});await db.run("UPDATE jobs SET status='running',attempts=1 WHERE id=?",[timerJob.id]);await flow.execute(await jobs.getJob(timerJob.id));await db.run("UPDATE flow_pauses SET due_at=NOW()-INTERVAL '2 minutes' WHERE job_id=?",[timerJob.id]);assert((await operations.list(owner)).incidents.some(row=>row.kind==='wait_overdue'));await pauses.tick();assert(!(await operations.list(owner)).incidents.some(row=>row.kind==='wait_overdue'));
  // Monitor detects offline workers without invoking the existing opt-in mail service.
  await db.run('UPDATE flow_worker_heartbeats SET stopped=TRUE');const queued=await flow.enqueueRun(second,{});await db.run('UPDATE jobs SET available_at_ms=0 WHERE id=?',[queued.id]);
  assert((await operations.list(owner)).incidents.some(row=>row.kind==='worker_offline'));
  await require('../src/lib/flowWorkerHealth').heartbeat('operations-test-worker',1);await operations.reconcile(owner);assert.equal((await operations.list(owner,{kind:'worker_offline'})).incidents.length,0);
  // Stable timestamps plus UUID cursor ordering: no duplicates across pages.
  const stamp=(await db.get('SELECT NOW() AS stamp')).stamp;await db.run('UPDATE flow_operation_incidents SET created_at=? WHERE user_id=?',[stamp,owner]);
  const ids=[];let cursor;do{const page=await operations.list(owner,{state:'all',limit:2,...(cursor?{cursor}:{})});ids.push(...page.incidents.map(row=>row.id));cursor=page.next_cursor;}while(cursor);
  assert.equal(new Set(ids).size,ids.length);assert.equal(ids.length,(await db.get('SELECT COUNT(*)::int AS count FROM flow_operation_incidents WHERE user_id=?',[owner])).count);
  for(const filter of [{state:'bad'},{cursor:'broken'},{kind:'raw_query'},{limit:10000},{severity:'private'}])assert.throws(()=>operations.filters(filter));
  // Owner-authenticated API projection and optimistic action conflicts.
  const express=require('express'),jwt=require('../src/lib/jwt'),tokens={};for(const user of [owner,other]){tokens[user]=jwt.sign(user);await db.run('INSERT INTO sessions(id,user_id,jwt_jti,expires_at) VALUES(?,?,?,?)',[crypto.randomUUID(),user,tokens[user].jti,tokens[user].expiresAt]);}
  const app=express();app.use(express.json());app.use('/flow',require('../src/routes/flow'));server=app.listen(0,'127.0.0.1');await require('events').once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port+'/flow/operations',headers=user=>({'content-type':'application/json',authorization:'Bearer '+tokens[user].token});
  assert.equal((await fetch(base)).status,401);const response=await fetch(base,{headers:headers(owner)});assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');const text=await response.text();assert(!text.includes('PRIVATE'));assert(!text.includes('checkpoint'));assert(!text.includes('payload'));
  assert.equal((await fetch(base+'/'+incident.id,{headers:headers(other)})).status,404);assert.equal((await fetch(base+'/'+incident.id+'/action',{method:'POST',headers:headers(other),body:JSON.stringify({action:'reopen',expected_version:5})})).status,404);
  assert.equal((await fetch(base+'?cursor=broken',{headers:headers(owner)})).status,400);
  console.log('Real PostgreSQL operations: account-wide causes/affected workflows, concurrent dedupe/actions, acknowledgment/history, review resolution, live recovery/recurrence, approvals/expiry, worker outage, stable pagination and authenticated privacy/isolation passed');
 }finally{
  process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS=originalHosts;for(const row of heartbeatRows)await db.run('UPDATE flow_worker_heartbeats SET stopped=? WHERE worker_id=?',[row.stopped,row.worker_id]);await db.run('DELETE FROM flow_worker_heartbeats WHERE worker_id=?',['operations-test-worker']);
  if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
 }
};
