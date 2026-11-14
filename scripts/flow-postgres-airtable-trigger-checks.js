'use strict';
/** Durable Airtable polling against real PostgreSQL; provider reads are synthetic. */
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const express=require('express');
const {once}=require('node:events');
module.exports=async function checks({db,flow,jobs}){
 assert.equal(process.env.MORE_FLOW_TEST_ISOLATED,'1');
 const database=new URL(process.env.DATABASE_URL);assert.equal(database.hostname,'127.0.0.1');assert.equal(database.pathname,'/more_flow_test');
 const triggers=require('../src/lib/flowAirtableTriggers');
 const credentials=require('../src/lib/flowApiCredentials');
 const versions=require('../src/lib/flowVersions');
 const savedHosts=process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS,savedLimit=process.env.MORE_FLOW_MONTHLY_RUN_LIMIT;
 const nativeFetch=global.fetch;let server;
 process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS='api.airtable.com,example.invalid';process.env.MORE_FLOW_MONTHLY_RUN_LIMIT='';
 const owner='airtable-trigger-owner',other='airtable-trigger-other';
 const base='app1234567890ABCD',table='tbl1234567890ABCD',field='fld1234567890ABCD',ignored='fldABCDEFGHIJKLMN';
 const lookup=async()=>[{address:'8.8.8.8'}];
 const reply=(records,offset)=>new Response(JSON.stringify({records,...(offset?{offset}:{})}));
 const item=n=>({id:'rec'+String(n).padStart(14,'0'),createdTime:new Date(Date.now()-30000).toISOString(),
  fields:{[field]:'PRIVATE_RECORD_VALUE_'+n,[ignored]:'NOT_SELECTED'}});
 const state=id=>db.get('SELECT * FROM flow_airtable_pollers WHERE automation_id=?',[id]);
 const due=id=>db.run("UPDATE flow_airtable_pollers SET next_poll_at=NOW()-INTERVAL '1 second' WHERE automation_id=?",[id]);
 const payload=row=>typeof row.payload==='string'?JSON.parse(row.payload):row.payload;
 const queued=id=>db.all("SELECT * FROM jobs WHERE type='flow.run' AND payload::jsonb->>'automationId'=? ORDER BY id",[id]);
 const pause=id=>flow.setEnabled(id,owner,false);
 let pat;
 const definition=()=>({name:'Watch records',nodes:[{id:'start',type:'trigger',config:{airtable_source:{
  credential_id:pat.id,base_id:base,table_id:table,field_ids:[field],poll_minutes:1}}},
  {id:'log',type:'log',config:{message:'{{airtable.fields.'+field+'}}'}}],edges:[{from:'start',to:'log'}]});
 const watch=async()=>{
  const result=await flow.create(owner,{name:'Watch records',trigger_kind:'airtable',definition:definition()});
  await flow.setEnabled(result.automation.id,owner,true);
  await db.run("UPDATE flow_airtable_pollers SET baseline_at=NOW()-INTERVAL '10 minutes',cursor_at=NOW()-INTERVAL '10 minutes',next_poll_at=NOW() WHERE automation_id=?",[result.automation.id]);
  return result.automation.id;
 };
 const deps=fetch=>({rateLimiter:{acquire:async()=>{},cooldown:async()=>{}},lookup,allowlist:'api.airtable.com',fetch});
 try{
  await triggers.init();
  for(const id of [owner,other])await db.run('INSERT INTO users(id,email) VALUES(?,?)',[id,id+'@example.invalid']);
  pat=await credentials.create(owner,{name:'Trigger PAT',hostname:'api.airtable.com',token:'SYNTHETIC_TRIGGER_PAT'});
  const initial=await flow.create(owner,{name:'Fresh watch',trigger_kind:'airtable',definition:definition()});
  await flow.setEnabled(initial.automation.id,owner,true);
  let requests=0;
  await triggers.pollDue(1,deps(async()=>{requests++;throw Error('First activation must not import history');}));
  assert.equal(requests,0);assert.equal((await queued(initial.automation.id)).length,0);
  await pause(initial.automation.id);
  // Fresh OAuth grants require explicit record-read consent before activation.
  const oauth=await credentials.create(owner,{name:'Write-only OAuth fixture',hostname:'api.airtable.com',token:'SYNTHETIC_OAUTH_FIXTURE'});
  await db.run("UPDATE flow_api_credentials SET auth_kind='airtable_oauth',scopes=? WHERE id=?",[['data.records:write','schema.bases:read'],oauth.id]);
  const missingRead=definition();missingRead.nodes[0].config.airtable_source.credential_id=oauth.id;
  const missing=await flow.create(owner,{name:'Missing scope',trigger_kind:'airtable',definition:missingRead});
  await assert.rejects(()=>flow.setEnabled(missing.automation.id,owner,true),error=>error.status===400&&/record reading/.test(error.message));

  // A page boundary with tied creation timestamps never skips a record.
  const id=await watch(),records=[item(1),item(2),item(3)];
  records[1].createdTime=records[0].createdTime;records[2].createdTime=records[0].createdTime;
  const cursorBefore=(await state(id)).cursor_at;
  const pageOne=deps(async(endpoint,options)=>{
   requests++;const url=new URL(endpoint);
   assert.equal(url.origin+url.pathname,'https://api.airtable.com/v0/'+base+'/'+table);
   assert.equal(url.searchParams.get('returnFieldsByFieldId'),'true');assert.equal(url.searchParams.get('pageSize'),'25');
   assert.deepEqual(url.searchParams.getAll('fields[]'),[field]);assert.match(url.searchParams.get('filterByFormula'),/CREATED_TIME\(\)/);
   assert.equal(options.method,'GET');assert.equal(options.redirect,'error');
   return reply([records[0]],'PRIVATE_ITERATOR');
  });
  const concurrent=await Promise.all(Array.from({length:6},()=>triggers.pollDue(1,pageOne)));
  assert.equal(concurrent.reduce((sum,n)=>sum+n,0),1);assert.equal(requests,1);
  assert.equal((await state(id)).cursor_at.toISOString(),cursorBefore.toISOString());
  const fixedEnd=(await state(id)).window_end.toISOString();
  const firstJob=(await queued(id))[0],input=payload(firstJob).input;
  assert.equal(input.airtable.fields[field],'PRIVATE_RECORD_VALUE_1');assert.equal(input.airtable.fields[ignored],undefined);
  await db.run("UPDATE jobs SET status='running',attempts=1 WHERE id=?",[firstJob.id]);
  const result=await flow.execute({...firstJob,payload:payload(firstJob)});
  assert(!JSON.stringify(result).includes('PRIVATE_RECORD_VALUE'));
  await jobs.complete(firstJob.id,result);
  assert.equal('input' in payload(await db.get('SELECT payload FROM jobs WHERE id=?',[firstJob.id])),false);
  // Dedupe receipts outlive run-history cleanup.
  await db.run('DELETE FROM jobs WHERE id=?',[firstJob.id]);
  await due(id);
  await triggers.pollDue(1,deps(async()=>new Response(JSON.stringify({error:{type:'LIST_RECORDS_ITERATOR_NOT_AVAILABLE'}}),{status:422})));
  assert.equal((await state(id)).page_offset,null);assert.equal((await state(id)).window_end.toISOString(),fixedEnd);
  await due(id);assert.equal(await triggers.pollDue(1,pageOne),0);
  await due(id);
  assert.equal(await triggers.pollDue(1,deps(async(endpoint)=>{
   const url=new URL(endpoint);assert.equal(url.searchParams.get('offset'),'PRIVATE_ITERATOR');
   assert(url.searchParams.get('filterByFormula').includes(fixedEnd));return reply(records.slice(1));
  })),2);
  assert.equal((await state(id)).health,'healthy');assert.equal(Number((await state(id)).delivered),3);
  await due(id);assert.equal(await triggers.pollDue(1,deps(async()=>reply(records))),0);
  assert.equal((await queued(id)).length,2);
  assert.equal((await db.get("SELECT COUNT(*)::int AS count FROM flow_usage_events WHERE automation_id=? AND source='airtable'",[id])).count,3);
  const health=await triggers.status(owner,id);
  for(const secret of ['PRIVATE_ITERATOR','PRIVATE_RECORD_VALUE','SYNTHETIC_TRIGGER_PAT','lease_token'])assert(!JSON.stringify(health).includes(secret));
  assert.equal(await triggers.status(other,id),null);
  // Pause/resume retains its position; late in-flight results after pause cannot enqueue.
  await due(id);let started,release;
  const ready=new Promise(resolve=>{started=resolve;});
  const held=triggers.pollDue(1,deps(async()=>{started();await new Promise(resolve=>{release=resolve;});return reply([item(4)]);}));
  await ready;const savedCursor=(await state(id)).cursor_at.toISOString();await pause(id);release();assert.equal(await held,0);
  await flow.setEnabled(id,owner,true);assert.equal((await state(id)).cursor_at.toISOString(),savedCursor);
  assert.equal(await triggers.pollDue(1,deps(async()=>reply([item(4)]))),1);
  await pause(id);

  // A crashed worker's lease can be reclaimed; its late result cannot commit.
  const crash=await watch();let crashStarted,crashRelease;
  const crashReady=new Promise(resolve=>{crashStarted=resolve;});const lateRecord=item(5);
  const crashed=triggers.pollDue(1,deps(async()=>{crashStarted();await new Promise(resolve=>{crashRelease=resolve;});return reply([lateRecord]);}));
  await crashReady;await db.run("UPDATE flow_airtable_pollers SET lease_until=NOW()-INTERVAL '1 second' WHERE automation_id=?",[crash]);
  assert.equal(await triggers.pollDue(1,deps(async()=>reply([lateRecord]))),1);
  crashRelease();assert.equal(await crashed,0);assert.equal((await queued(crash)).length,1);await pause(crash);

  // Queue backpressure commits accepted events, retries the remainder of the
  // same page, and does not consume duplicate usage after history deletion.
  const pressure=await watch();
  const pressureRow=await db.get('SELECT * FROM flow_automations WHERE id=?',[pressure]);
  for(let n=0;n<98;n++)await flow.enqueueRun(pressureRow,{});
  const pressureRecords=[item(10),item(11),item(12)];
  const pressureCursor=(await state(pressure)).cursor_at.toISOString();
  assert.equal(await triggers.pollDue(1,deps(async()=>reply(pressureRecords))),2);
  assert.equal((await queued(pressure)).length,100);assert.equal((await state(pressure)).health,'backpressure');
  assert.equal((await state(pressure)).cursor_at.toISOString(),pressureCursor);
  await db.run("DELETE FROM jobs WHERE payload::jsonb->>'automationId'=?",[pressure]);
  await due(pressure);assert.equal(await triggers.pollDue(1,deps(async()=>reply(pressureRecords))),1);
  assert.equal(Number((await state(pressure)).delivered),3);assert.equal((await queued(pressure)).length,1);await pause(pressure);

  // Monthly quota rejections roll back the rejected event/receipt, not the
  // already committed events; raising the allowance resumes that same page.
  const quota=await watch();
  const monthly=await db.get('SELECT admitted FROM flow_usage_monthly WHERE user_id=? AND month=?',[owner,new Date().toISOString().slice(0,7)]);
  process.env.MORE_FLOW_MONTHLY_RUN_LIMIT=String(Number(monthly.admitted)+2);
  const quotaRecords=[item(20),item(21),item(22)];
  assert.equal(await triggers.pollDue(1,deps(async()=>reply(quotaRecords))),2);
  assert.equal((await state(quota)).health,'backpressure');assert.equal((await queued(quota)).length,2);
  assert.equal((await db.get('SELECT COUNT(*)::int AS count FROM flow_airtable_receipts WHERE automation_id=?',[quota])).count,2);
  process.env.MORE_FLOW_MONTHLY_RUN_LIMIT='';await due(quota);
  assert.equal(await triggers.pollDue(1,deps(async()=>reply(quotaRecords))),1);assert.equal((await queued(quota)).length,3);await pause(quota);

  // Provider errors and oversized data never advance the saved cursor.
  const failure=await watch(),oldCursor=(await state(failure)).cursor_at.toISOString();
  await triggers.pollDue(1,deps(async()=>new Response('PRIVATE_RATE_ERROR',{status:429,headers:{'retry-after':'120'}})));
  assert.equal((await state(failure)).last_error,'rate_limited');assert.equal((await state(failure)).cursor_at.toISOString(),oldCursor);
  assert.equal((await queued(failure)).length,0);
  await due(failure);const large=item(30);large.fields[field]='x'.repeat(129*1024);
  await triggers.pollDue(1,deps(async()=>reply([large])));
  assert.equal((await state(failure)).last_error,'response_too_large');assert.equal((await state(failure)).cursor_at.toISOString(),oldCursor);
  const smaller=(await db.get('SELECT definition FROM flow_automations WHERE id=?',[failure])).definition;
  smaller.nodes[0].config.airtable_source.field_ids=[ignored];
  await flow.update(failure,owner,{name:'Reduced fields',trigger_kind:'airtable',definition:smaller});
  await flow.setEnabled(failure,owner,true);
  assert.equal((await state(failure)).cursor_at.toISOString(),oldCursor,'Reducing fields must retain the oversized pending event');
  assert.equal(await triggers.pollDue(1,deps(async()=>reply([large]))),1);
  assert.equal(payload((await queued(failure))[0]).input.airtable.fields[field],undefined);
  assert.equal(payload((await queued(failure))[0]).input.airtable.fields[ignored],'NOT_SELECTED');
  await due(failure);await triggers.pollDue(1,deps(async()=>new Response('PRIVATE_PERMISSION_ERROR',{status:403})));
  assert.equal((await triggers.status(owner,failure)).status,'blocked');await pause(failure);

  // Trigger definitions participate in history/forks; restored and copied
  // workflows remain paused, and a source change resets the watch explicitly.
  const historical=await flow.create(owner,{name:'Historical watch',trigger_kind:'airtable',definition:definition()});
  const historyId=historical.automation.id;
  const before=(await versions.list(owner,historyId)).versions[0].id;
  const changed=definition();changed.nodes[0].config.airtable_source.field_ids=[ignored];
  await flow.update(historyId,owner,{name:'Changed watch',trigger_kind:'airtable',definition:changed});
  const restore=await flow.restoreVersion(historyId,owner,before,(await versions.list(owner,historyId)).current_fingerprint);
  assert.equal(restore.status,200);assert.equal(restore.automation.trigger_kind,'airtable');assert.equal(restore.automation.enabled,false);
  assert.deepEqual(restore.automation.definition.nodes[0].config.airtable_source.field_ids,[field]);
  const copied=await flow.fork(historyId,owner,{name:'Copied watch'});
  assert.equal(copied.automation.trigger_kind,'airtable');assert.equal(copied.automation.enabled,false);assert.equal(await state(copied.automation.id),null);
  await flow.setEnabled(historyId,owner,true);const originalBaseline=(await state(historyId)).baseline_at;
  await flow.update(historyId,owner,{name:'Changed source',trigger_kind:'airtable',definition:changed});
  await flow.setEnabled(historyId,owner,true);assert.equal((await state(historyId)).baseline_at.toISOString(),originalBaseline.toISOString());
  changed.nodes[0].config.airtable_source.table_id='tblABCDEFGHIJKLMN';
  await flow.update(historyId,owner,{name:'Different table',trigger_kind:'airtable',definition:changed});
  await flow.setEnabled(historyId,owner,true);assert((await state(historyId)).baseline_at>originalBaseline);await pause(historyId);

  // Actual HTTP routes verify owner isolation and schema-only discovery.
  const jwt=require('../src/lib/jwt'),sessions={};
  for(const user of [owner,other]){sessions[user]=jwt.sign(user);await db.run('INSERT INTO sessions(id,user_id,jwt_jti,expires_at) VALUES(?,?,?,?)',
   [crypto.randomUUID(),user,sessions[user].jti,sessions[user].expiresAt]);}
  const app=express();app.use(express.json());app.use('/flow/airtable',require('../src/routes/flowAirtable'));app.use('/flow',require('../src/routes/flow'));
  server=app.listen(0,'127.0.0.1');await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  const headers=user=>({'content-type':'application/json',authorization:'Bearer '+sessions[user].token});
  assert.equal((await nativeFetch(origin+'/flow/'+id+'/trigger-status')).status,401);
  assert.equal((await nativeFetch(origin+'/flow/'+id+'/trigger-status',{headers:headers(other)})).status,404);
  assert.equal((await nativeFetch(origin+'/flow/'+id+'/trigger-status',{headers:headers(owner)})).status,200);
  global.fetch=async(endpoint,options)=>{
   assert.equal(endpoint,'https://api.airtable.com/v0/meta/bases/'+base+'/tables');assert.equal(options.method,'GET');
   return new Response(JSON.stringify({tables:[{id:table,fields:[{id:field,name:'Name',type:'singleLineText',options:{private:'PRIVATE_SCHEMA'}}]}]}));
  };
  // Resolve only the fixed provider hostname locally for the schema path.
  const fields=await triggers.fields(owner,{credential_id:pat.id,base_id:base,table_id:table},{lookup,fetch:global.fetch});
  assert.deepEqual(fields.fields,[{id:field,name:'Name',type:'singleLineText'}]);assert(!JSON.stringify(fields).includes('PRIVATE_SCHEMA'));
  assert.equal(await triggers.fields(other,{credential_id:pat.id,base_id:base,table_id:table},{lookup,fetch:global.fetch}),null);
  assert.equal((await nativeFetch(origin+'/flow/airtable/fields',{method:'POST',headers:headers(other),body:JSON.stringify({credential_id:pat.id,base_id:base,table_id:table})})).status,404);
  const missingAccess=await nativeFetch(origin+'/flow/'+missing.automation.id+'/enabled',{method:'PATCH',headers:headers(owner),body:JSON.stringify({enabled:true})});
  assert.equal(missingAccess.status,400);
  console.log('Real PostgreSQL Airtable triggers: paged cursors, overlap/dedupe after job cleanup, leases, pause/recovery, partial queue/quota admission, privacy, history/forks and route isolation passed');
 }finally{
  global.fetch=nativeFetch;
  if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
  if(savedHosts===undefined)delete process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS;else process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS=savedHosts;
  if(savedLimit===undefined)delete process.env.MORE_FLOW_MONTHLY_RUN_LIMIT;else process.env.MORE_FLOW_MONTHLY_RUN_LIMIT=savedLimit;
 }
};
