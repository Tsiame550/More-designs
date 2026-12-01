'use strict';
const assert=require('node:assert/strict');
const bulk=require('../src/lib/flowBulk'),sources=require('../src/lib/flowBulkSources'),limits=require('../src/lib/flowProviderLimits');
const credentials=require('../src/lib/flowApiCredentials'),revision=require('../src/lib/flowRevision');
module.exports=async({db,flow,jobs})=>{
 assert.equal(process.env.MORE_FLOW_TEST_ISOLATED,'1');
 const owner='bulk-source-owner',other='bulk-source-other',base='app1234567890ABCD',table='tbl1234567890ABCD',field='fld1234567890ABCD';
 for(const user of [owner,other])await db.run('INSERT INTO users(id,email) VALUES(?,?)',[user,user+'@example.invalid']);
 const originalHosts=process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS;process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS='api.airtable.com';
 try{
  const credential=await credentials.create(owner,{name:'Bulk read',hostname:'api.airtable.com',token:'synthetic-private-token'});
  const source={provider:'airtable',credential_id:credential.id,base_id:base,table_id:table,field_ids:[field]};
  const definition={nodes:[{id:'t',type:'trigger',config:{}},{id:'copy',type:'set',config:{key:'record',value:'{{airtable.record_id}}'}}],edges:[{from:'t',to:'copy'}]};
  const automation=(await flow.create(owner,{name:'Provider bulk',trigger_kind:'manual',definition})).automation;
  const request=key=>({source,items:[],sealed:false,request_key:key,page_key:'initial',definition_fingerprint:revision.fingerprint(definition)});
  const create=key=>bulk.create(owner,automation.id,request(key));
  const record=n=>({id:'rec'+String(n).padStart(14,'0'),createdTime:'2025-01-01T00:00:00.000Z',fields:{[field]:'PRIVATE_RECORD_VALUE',unselected:'PRIVATE_OMITTED'}});
  const reply=(records,offset)=>new Response(JSON.stringify({records,...(offset?{offset}:{})}));
  const deps=fetch=>({allowlist:'api.airtable.com',lookup:async()=>[{address:'8.8.8.8'}],fetch});
  const due=async id=>{await db.run("UPDATE flow_bulk_sources SET next_at=NOW()-INTERVAL '1 second' WHERE batch_id=?",[id]);await db.run('DELETE FROM flow_provider_limits WHERE user_id=?',[owner]);};
  const inputCount=async id=>(await db.get('SELECT COUNT(*)::int AS count FROM flow_bulk_items WHERE batch_id=?',[id])).count;
  const completePending=async id=>{
   for(let i=0;i<30;i++){
    await db.run("UPDATE flow_bulk_runs SET next_at=NOW()-INTERVAL '1 second' WHERE id=?",[id]);
    await db.run("UPDATE jobs SET finished_at=(NOW()-INTERVAL '2 minutes')::text WHERE id IN (SELECT job_id FROM flow_bulk_items WHERE batch_id=?) AND finished_at IS NOT NULL",[id]);
    await bulk.dispatchDue();
    const queued=await db.get("SELECT j.id FROM jobs j JOIN flow_bulk_items i ON i.job_id=j.id WHERE i.batch_id=? AND j.status='queued'",[id]);
    if(!queued)break;await db.run("UPDATE jobs SET status='running',attempts=1 WHERE id=?",[queued.id]);await jobs.complete(queued.id,await flow.execute(await jobs.getJob(queued.id)));
   }
  };
  await assert.rejects(bulk.create(owner,automation.id,{...request('mixed'),items:[{private:'MUST_NOT_DROP'}]}),error=>error.status===400);
  const first=await create('paged');let calls=0;
  await assert.rejects(sources.control(other,automation.id,first.id,'finish_source'),error=>error.status===404);
  await Promise.all(Array.from({length:6},()=>sources.pollDue(1,deps(async(url,opts)=>{
   calls++;const endpoint=new URL(url);assert.equal(endpoint.origin,'https://api.airtable.com');assert.equal(endpoint.searchParams.get('pageSize'),'25');
   assert(endpoint.searchParams.get('filterByFormula').startsWith('CREATED_TIME()'));assert(!endpoint.searchParams.has('offset'));assert.equal(opts.redirect,'error');
   return reply([record(1),record(2)],'PRIVATE_CURSOR');
  }))));
  assert.equal(calls,1);assert.equal(await inputCount(first.id),2);
  let saved=await db.get('SELECT * FROM flow_bulk_sources WHERE batch_id=?',[first.id]);assert.equal(saved.page_offset,'PRIVATE_CURSOR');
  assert.equal((await db.get('SELECT input FROM flow_bulk_items WHERE batch_id=? AND position=0',[first.id])).input.airtable.fields.unselected,undefined);
  assert(!JSON.stringify(await bulk.list(owner,automation.id)).includes('PRIVATE'));
  await due(first.id);await sources.pollDue(1,deps(async()=>{throw Error('Do not fetch while prior input is buffered');}));assert.equal(await inputCount(first.id),2);
  await completePending(first.id);await due(first.id);
  await sources.pollDue(1,deps(async url=>{assert.equal(new URL(url).searchParams.get('offset'),'PRIVATE_CURSOR');return reply([record(2),record(3)]);}));
  assert.equal(await inputCount(first.id),3);assert.equal((await db.get('SELECT sealed FROM flow_bulk_runs WHERE id=?',[first.id])).sealed,true);
  await completePending(first.id);assert.equal((await db.get('SELECT status FROM flow_bulk_runs WHERE id=?',[first.id])).status,'completed');
  assert.equal((await db.get('SELECT records FROM flow_bulk_sources WHERE batch_id=?',[first.id])).records,3);
  await assert.rejects(bulk.append(owner,automation.id,first.id,{page_key:'manual',items:[]}),error=>error.status===409);
  await assert.rejects(bulk.create(other,automation.id,request('other')),error=>error.status===404);
  const otherFlow=(await flow.create(other,{name:'Other',trigger_kind:'manual',definition})).automation;
  await assert.rejects(bulk.create(other,otherFlow.id,request('other-credential')),error=>error.status===400);
  // Pause/cancel invalidates in-flight provider reads without persisting their data.
  const stale=await create('stale');let started,release;const entered=new Promise(resolve=>{started=resolve;});
  await due(stale.id);const flight=sources.pollDue(1,deps(async()=>{started();await new Promise(resolve=>{release=resolve;});return reply([record(4)]);}));await entered;
  await bulk.control(owner,automation.id,stale.id,'cancel');release();await flight;assert.equal(await inputCount(stale.id),0);
  // Iterator recovery preserves receipts; finishing the source explicitly seals intake.
  const restart=await create('restart');await due(restart.id);await sources.pollDue(1,deps(async()=>reply([record(5)],'offset-next')));await completePending(restart.id);await due(restart.id);
  await sources.pollDue(1,deps(async()=>new Response(JSON.stringify({error:{type:'LIST_RECORDS_ITERATOR_NOT_AVAILABLE'}}),{status:422})));
  assert.equal((await db.get('SELECT status FROM flow_bulk_runs WHERE id=?',[restart.id])).status,'paused');
  await sources.control(owner,automation.id,restart.id,'restart_source');await bulk.control(owner,automation.id,restart.id,'resume');await due(restart.id);
  await sources.pollDue(1,deps(async()=>reply([record(5),record(6)],'another-offset')));assert.equal(await inputCount(restart.id),2);
  await sources.control(owner,automation.id,restart.id,'finish_source');assert.equal((await db.get('SELECT sealed FROM flow_bulk_runs WHERE id=?',[restart.id])).sealed,true);
  await completePending(restart.id);
  const exhausted=await create('limit');await db.run('UPDATE flow_bulk_sources SET pages=100 WHERE batch_id=?',[exhausted.id]);await due(exhausted.id);
  await sources.pollDue(1,deps(async()=>reply([record(7)],'more')));assert.equal(await inputCount(exhausted.id),0);
  assert.equal((await db.get('SELECT health FROM flow_bulk_sources WHERE batch_id=?',[exhausted.id])).health,'source_limit');await bulk.control(owner,automation.id,exhausted.id,'cancel');
  // A replacement worker may take an expired lease; the old response must not commit.
  const takeover=await create('takeover');let leaseStarted,leaseRelease;const leaseEntered=new Promise(resolve=>{leaseStarted=resolve;});await due(takeover.id);
  const oldRead=sources.pollDue(1,deps(async()=>{leaseStarted();await new Promise(resolve=>{leaseRelease=resolve;});return reply([record(8)]);}));await leaseEntered;
  await db.run("UPDATE flow_bulk_sources SET lease_until=NOW()-INTERVAL '1 second' WHERE batch_id=?",[takeover.id]);await due(takeover.id);
  await sources.pollDue(1,deps(async()=>reply([record(9)])));leaseRelease();await oldRead;
  assert.equal(await inputCount(takeover.id),1);assert.equal((await db.get('SELECT record_id FROM flow_bulk_source_receipts WHERE batch_id=?',[takeover.id])).record_id,record(9).id);await completePending(takeover.id);
  // Reservations serialize across workers/credentials; tenants do not share budget metadata.
  await db.run('DELETE FROM flow_provider_limits WHERE user_id=?',[owner]);const now=Date.now();
  const reservations=await Promise.all(Array.from({length:12},()=>limits.reserve(owner,base,now)));assert.equal(reservations.filter(delay=>delay===0).length,1);
  assert.equal(await limits.reserve(other,base,now),0);
  await limits.cooldown(owner,base,'120');assert(await limits.reserve(owner,base)>=119000);
  let writes=0;
  const action=require('../src/lib/flowAirtable');
  await assert.rejects(action.createRecord(owner,{config:{credential_id:credential.id,base_id:base,table_id:table,fields:'{"Name":"test"}'}},{},x=>x,
   deps(async()=>{writes++;return reply([]);})),error=>error.status===429);assert.equal(writes,0);
  // A provider 429 is durably shared with reads and writes, without cursor advancement.
  const cooling=await create('rate');await due(cooling.id);await sources.pollDue(1,deps(async()=>new Response('PRIVATE_RATE_BODY',{status:429,headers:{'retry-after':'120'}})));
  saved=await db.get('SELECT * FROM flow_bulk_sources WHERE batch_id=?',[cooling.id]);assert.equal(saved.health,'rate_limited');assert.equal(saved.pages,0);assert.equal(saved.page_offset,null);
  assert(await limits.reserve(owner,base)>=119000);assert(!JSON.stringify(await bulk.list(owner,automation.id)).includes('PRIVATE'));
  await bulk.control(owner,automation.id,cooling.id,'cancel');
  assert.equal(limits.retryAfter('garbage'),30000);assert.equal(limits.retryAfter('9999999'),3600000);assert.equal(limits.retryAfter(new Date(now+90000).toUTCString(),now)>=89000,true);
  console.log('Real PostgreSQL bulk sources: leased Airtable pages, atomic cursor/receipts, dedupe, buffering, version execution, stale-read fencing, iterator restart, shared rate reservations/cooldown and tenant isolation passed');
 }finally{process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS=originalHosts;}
};
