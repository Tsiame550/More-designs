'use strict';
const assert=require('node:assert/strict'),dns=require('node:dns').promises;
const bulk=require('../src/lib/flowBulk'),revision=require('../src/lib/flowRevision'),credentials=require('../src/lib/flowApiCredentials');
module.exports=async({db,flow,jobs})=>{
 assert.equal(process.env.MORE_FLOW_TEST_ISOLATED,'1');
 const owner='iteration-owner',other='iteration-other',base='app1234567890ABCD',table='tbl1234567890ABCD',field='fld1234567890ABCD';
 const nativeFetch=global.fetch,nativeLookup=dns.lookup,hosts=process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS;
 let calls=0;const bodies=[];
 try{
  process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS='api.airtable.com';
  for(const user of [owner,other])await db.run('INSERT INTO users(id,email) VALUES(?,?)',[user,user+'@example.invalid']);
  const credential=await credentials.create(owner,{name:'Batch writes',hostname:'api.airtable.com',token:'synthetic-iteration-token'});
  const definition={nodes:[{id:'t',type:'trigger',config:{}},{id:'batch',type:'airtable_create',config:{credential_id:credential.id,base_id:base,table_id:table,write_mode:'batch',records:'[]',field_mappings:[{target:{field:'records',path:[],expected_type:'array'},source:{node_id:'t',path:['loop','items']},transform:'identity',required:true}]}}],edges:[{from:'t',to:'batch'}]};
  const automation=(await flow.create(owner,{name:'Grouped orders',trigger_kind:'manual',definition})).automation;
  const iteration={paths:[['orders'],['lines']],group_size:2};
  const root={customer:'PRIVATE_CUSTOMER',orders:[{id:'first',lines:[{Name:'PRIVATE_A',Score:0},{Name:'PRIVATE_B',Enabled:false}]},{id:'empty',lines:[]},{id:'third',lines:[{Name:'PRIVATE_C'}]}]};
  const body={request_key:'iterate',page_key:'page-1',items:[root],sealed:false,iteration,definition_fingerprint:revision.fingerprint(definition)};
  const created=await bulk.create(owner,automation.id,body);
  assert.equal((await bulk.create(owner,automation.id,body)).id,created.id);
  await assert.rejects(bulk.create(owner,automation.id,{...body,iteration:{...iteration,group_size:1}}),error=>error.status===409);
  await assert.rejects(bulk.append(owner,automation.id,created.id,{page_key:'bad',items:[{orders:[{}]}]}),error=>error.status===400);
  await assert.rejects(bulk.append(owner,automation.id,created.id,{page_key:'change-settings',items:[],iteration}),error=>error.status===409);
  let batch=(await bulk.list(owner,automation.id)).batches[0];assert.equal(batch.item_count,2);assert.equal(batch.root_count,1);assert.equal(batch.leaf_count,3);assert.equal(batch.skipped_count,1);assert.equal(batch.sealed,false);
  assert(!JSON.stringify(batch).includes('PRIVATE'));assert.deepEqual(batch.items[0].iteration_paths,[[0,0,0],[0,0,1]]);assert.equal(batch.items[0].origin_page,'page-1');
  const page={page_key:'page-2',items:[{orders:[{lines:[{Name:'PRIVATE_D'},{Name:'PRIVATE_E'}]}]}],sealed:true};
  await Promise.all([bulk.append(owner,automation.id,created.id,page),bulk.append(owner,automation.id,created.id,page)]);
  batch=(await bulk.list(owner,automation.id)).batches[0];assert.equal(batch.item_count,3);assert.equal(batch.leaf_count,5);assert.equal(batch.root_count,2);
  dns.lookup=async()=>[{address:'8.8.8.8'}];
  global.fetch=async(endpoint,options)=>{
   assert.equal(endpoint,'https://api.airtable.com/v0/'+base+'/'+table);assert.equal(options.method,'POST');assert.equal(options.redirect,'error');
   calls++;const body=JSON.parse(options.body);bodies.push(body);
   if(calls===2)return new Response(JSON.stringify({records:[]})); // Ambiguous provider success; do not replay.
   return new Response(JSON.stringify({records:body.records.map((_,index)=>({id:'rec'+String(calls*10+index).padStart(14,'0'),fields:{private:'PRIVATE_RETURNED'}}))}));
  };
  const due=async()=>{
   await db.run("UPDATE flow_bulk_runs SET next_at=NOW()-INTERVAL '1 second' WHERE id=?",[created.id]);
   await db.run("UPDATE jobs SET finished_at=(NOW()-INTERVAL '2 minutes')::text WHERE id IN (SELECT job_id FROM flow_bulk_items WHERE batch_id=?) AND finished_at IS NOT NULL",[created.id]);
  };
  const next=async()=>{
   await due();await Promise.all([bulk.dispatchDue(),bulk.dispatchDue()]);
   const item=await db.get("SELECT j.id FROM flow_bulk_items i JOIN jobs j ON j.id=i.job_id WHERE i.batch_id=? AND j.status='queued'",[created.id]);assert(item);
   await db.run("UPDATE jobs SET status='running',attempts=1 WHERE id=?",[item.id]);return jobs.getJob(item.id);
  };
  const first=await next();await jobs.complete(first.id,await flow.execute(first));assert.equal(calls,1);assert.equal(bodies[0].records.length,2);
  assert.deepEqual(bodies[0].records[0].fields,{Name:'PRIVATE_A',Score:0});assert.deepEqual(bodies[0].records[1].fields,{Name:'PRIVATE_B',Enabled:false});
  assert.equal((await jobs.getJob(first.id)).payload.input,undefined);
  const changed=JSON.parse(JSON.stringify(definition));changed.nodes[1].config.records='[]';changed.nodes[1].config.field_mappings=[];
  await flow.update(automation.id,owner,{name:'New version',trigger_kind:'manual',definition:changed});
  const uncertain=await next();let failure;try{await flow.execute(uncertain);}catch(error){failure=error;}assert(failure);assert.equal(calls,2);
  await jobs.fail(uncertain.id,failure.message,{retry:false,trace:failure.flowTrace});await due();await bulk.dispatchDue();
  batch=(await bulk.list(owner,automation.id)).batches[0];assert.equal(batch.status,'paused');assert.equal(batch.progress.succeeded,1);assert.equal(batch.progress.failed,1);assert.equal(batch.progress.pending,1);
  assert(!JSON.stringify(batch).includes('PRIVATE'));assert.equal((await flow.retryFailed(automation.id,owner,uncertain.id)).status,409);
  await assert.rejects(bulk.control(other,automation.id,created.id,'skip_failed',true),error=>error.status===404);
  await bulk.control(owner,automation.id,created.id,'skip_failed',true);
  const last=await next();await jobs.complete(last.id,await flow.execute(last));assert.equal(calls,3);assert.equal(bodies[2].records.length,2);
  await due();await bulk.dispatchDue();batch=(await bulk.list(owner,automation.id)).batches[0];assert.equal(batch.status,'completed');assert.equal(batch.items[0].job_id,first.id);assert.equal(batch.items[1].job_id,uncertain.id);
  assert(!JSON.stringify(await db.get('SELECT result FROM jobs WHERE id=?',[last.id])).includes('PRIVATE'));
  // Provider collection expansion and its source receipts commit together.
  const sourceDefinition={nodes:[{id:'t',type:'trigger',config:{}},{id:'copy',type:'set',config:{key:'leaf',value:'',field_mappings:[{target:{field:'value',path:[]},source:{node_id:'t',path:['loop','item']},transform:'identity'}]}}],edges:[{from:'t',to:'copy'}]};
  const sourceAutomation=(await flow.create(owner,{name:'Loop imported links',trigger_kind:'manual',definition:sourceDefinition})).automation;
  const imported=await bulk.create(owner,sourceAutomation.id,{request_key:'source-loop',page_key:'initial',items:[],source:{provider:'airtable',credential_id:credential.id,base_id:base,table_id:table,field_ids:[field]},iteration:{paths:[['airtable','fields',field]],group_size:1},definition_fingerprint:revision.fingerprint(sourceDefinition)});
  const sources=require('../src/lib/flowBulkSources');
  await sources.pollDue(1,{allowlist:'api.airtable.com',lookup:nativeLookup===dns.lookup?async()=>[{address:'8.8.8.8'}]:dns.lookup,fetch:async()=>new Response(JSON.stringify({records:[{id:'rec00000000000001',createdTime:'2025-01-01T00:00:00.000Z',fields:{[field]:['linked-a','linked-b']}}]}))});
  const importedBatch=(await bulk.list(owner,sourceAutomation.id)).batches[0];assert.equal(importedBatch.item_count,2);assert.equal(importedBatch.source.records,1);assert.equal(importedBatch.leaf_count,2);
  assert.equal((await db.get('SELECT COUNT(*)::int AS count FROM flow_bulk_source_receipts WHERE batch_id=?',[imported.id])).count,1);
  await bulk.control(owner,sourceAutomation.id,imported.id,'cancel');assert.equal((await db.get('SELECT COUNT(*)::int AS count FROM flow_bulk_items WHERE batch_id=? AND input IS NOT NULL',[imported.id])).count,0);
  console.log('Real PostgreSQL iteration: nested/grouped intake, page idempotency, atomic invalid-path rollback, lineage privacy, pinned batch writes, uncertain-response pause without replay, reviewed continuation and imported collection receipts passed');
 }finally{global.fetch=nativeFetch;dns.lookup=nativeLookup;process.env.MORE_FLOW_HTTP_ALLOWED_HOSTS=hosts;}
};
