'use strict';
const assert=require('node:assert/strict');
const bulk=require('../src/lib/flowBulk');
const revision=require('../src/lib/flowRevision');
module.exports=async({db,flow,jobs})=>{
 assert.equal(process.env.MORE_FLOW_TEST_ISOLATED,'1');
 for(const user of ['bulk-owner','bulk-other'])await db.run('INSERT INTO users(id,email) VALUES(?,?)',[user,user+'@example.invalid']);
 const definition={nodes:[{id:'t',type:'trigger',config:{}},{id:'copy',type:'set',config:{key:'copied',value:'{{private}}'}}],edges:[{from:'t',to:'copy'}]};
 const row=(await flow.create('bulk-owner',{name:'Bulk fixture',definition,trigger_kind:'manual'})).automation;
 const body={request_key:'bulk-request',page_key:'one',items:[{private:'PRIVATE_ONE'},{private:'PRIVATE_TWO'}],sealed:false,interval_ms:1000,definition_fingerprint:revision.fingerprint(definition)};
 const [first,duplicate]=await Promise.all([bulk.create(row.user_id,row.id,body),bulk.create(row.user_id,row.id,body)]);
 assert.equal(first.id,duplicate.id);assert.equal(Number(first.duplicate)+Number(duplicate.duplicate),1);
 await assert.rejects(bulk.create(row.user_id,row.id,{...body,items:[{x:1}]}),error=>error.status===409);
 await assert.rejects(bulk.list('bulk-other',row.id),error=>error.status===404);
 await assert.rejects(bulk.control('bulk-other',row.id,first.id,'cancel'),error=>error.status===404);
 await assert.rejects(bulk.append('bulk-other',row.id,first.id,{page_key:'other',items:[]}),error=>error.status===404);
 const secondPage={page_key:'two',items:[{private:'PRIVATE_THREE'}],sealed:true};
 await Promise.all([bulk.append(row.user_id,row.id,first.id,secondPage),bulk.append(row.user_id,row.id,first.id,secondPage)]);
 await assert.rejects(bulk.append(row.user_id,row.id,first.id,{...secondPage,items:[]}),error=>error.status===409);
 assert.equal((await bulk.list(row.user_id,row.id)).batches[0].item_count,3);
 // Publication changes cannot redirect an admitted batch onto a different definition.
 const changed=JSON.parse(JSON.stringify(definition));changed.nodes[1].config.value='changed';
 await flow.update(row.id,row.user_id,{name:row.name,trigger_kind:'manual',definition:changed});
 const due=async()=>{await db.run("UPDATE jobs SET finished_at=(NOW()-INTERVAL '2 minutes')::text WHERE id IN (SELECT job_id FROM flow_bulk_items WHERE batch_id=?) AND finished_at IS NOT NULL",[first.id]);await db.run("UPDATE flow_bulk_runs SET next_at=NOW()-INTERVAL '1 second' WHERE id=?",[first.id]);};
 await Promise.all([bulk.dispatchDue(),bulk.dispatchDue(),bulk.dispatchDue()]);
 let batch=(await bulk.list(row.user_id,row.id)).batches[0];assert.equal(batch.progress.queued,1);assert.equal(batch.progress.pending,2);
 assert(!JSON.stringify(batch).includes('PRIVATE'));assert(!JSON.stringify(batch).includes('definition'));
 const firstJob=await jobs.getJob(batch.items[0].job_id);
 assert.equal(firstJob.payload.definitionFingerprint,revision.fingerprint(definition));
 assert.equal((await db.get('SELECT source FROM flow_usage_events WHERE job_id=?',[firstJob.id])).source,'manual');
 assert.equal((await db.get('SELECT input FROM flow_bulk_items WHERE batch_id=? AND position=0',[first.id])).input,null);
 await due();await bulk.dispatchDue();assert.equal((await bulk.list(row.user_id,row.id)).batches[0].progress.queued,1,'No second item while an earlier item is queued');
 await db.run("UPDATE jobs SET status='running',attempts=1 WHERE id=?",[firstJob.id]);
 const result=await flow.execute(await jobs.getJob(firstJob.id));assert.equal(result.status,'success');await jobs.complete(firstJob.id,result);
 assert.equal((await jobs.getJob(firstJob.id)).payload.input,undefined);
 await due();await bulk.dispatchDue();batch=(await bulk.list(row.user_id,row.id)).batches[0];assert.equal(batch.progress.succeeded,1);assert.equal(batch.progress.queued,1);
 const failedId=batch.items[1].job_id;
 await db.run("UPDATE jobs SET status='running',attempts=1 WHERE id=?",[failedId]);await jobs.fail(failedId,'PRIVATE_PROVIDER_FAILURE',{retry:false});
 await due();await bulk.dispatchDue();batch=(await bulk.list(row.user_id,row.id)).batches[0];assert.equal(batch.status,'paused');assert.equal(batch.progress.pending,1);
 assert.equal((await flow.retryFailed(row.id,row.user_id,failedId)).status,409);
 await assert.rejects(bulk.control(row.user_id,row.id,first.id,'resume'),error=>error.status===409);
 await assert.rejects(bulk.control(row.user_id,row.id,first.id,'skip_failed'),error=>error.status===400);
 await bulk.control(row.user_id,row.id,first.id,'skip_failed',true);await due();await bulk.dispatchDue();
 batch=(await bulk.list(row.user_id,row.id)).batches[0];assert.equal(batch.items[0].job_id,firstJob.id);assert.equal(batch.items[1].job_id,failedId);assert.equal(batch.items[1].failure_acknowledged,true);
 const third=batch.items[2].job_id;assert(third);
 await db.run("UPDATE jobs SET status='running',attempts=1 WHERE id=?",[third]);await jobs.complete(third,await flow.execute(await jobs.getJob(third)));
 await due();await bulk.dispatchDue();assert.equal((await bulk.list(row.user_id,row.id)).batches[0].status,'completed');
 // Cancellation removes pending/queued private input; an in-flight item may finish.
 const cancel=await bulk.create(row.user_id,row.id,{...body,request_key:'cancel',definition_fingerprint:revision.fingerprint(changed),sealed:true});
 await bulk.dispatchDue();await bulk.control(row.user_id,row.id,cancel.id,'cancel');
 const cancelled=(await bulk.list(row.user_id,row.id)).batches.find(item=>item.id===cancel.id);assert.equal(cancelled.status,'cancelled');assert.equal(cancelled.progress.cancelled,2);
 assert.equal((await db.get('SELECT COUNT(*)::int AS count FROM flow_bulk_items WHERE batch_id=? AND input IS NOT NULL',[cancel.id])).count,0);
 for(const item of cancelled.items)if(item.job_id)assert.equal((await jobs.getJob(item.job_id)).payload.input,undefined);
 const expiring=await bulk.create(row.user_id,row.id,{...body,request_key:'expire',definition_fingerprint:revision.fingerprint(changed)});
 await bulk.control(row.user_id,row.id,expiring.id,'pause');await db.run("UPDATE flow_bulk_runs SET expires_at=NOW()-INTERVAL '1 second' WHERE id=?",[expiring.id]);await bulk.dispatchDue();
 assert.equal((await db.get('SELECT status FROM flow_bulk_runs WHERE id=?',[expiring.id])).status,'cancelled');
 assert.equal((await db.get('SELECT COUNT(*)::int AS count FROM flow_bulk_items WHERE batch_id=? AND input IS NOT NULL',[expiring.id])).count,0);
 // Runtime pacing applies even after a fast completion and across dispatchers.
 const paced=await bulk.create(row.user_id,row.id,{...body,request_key:'paced',definition_fingerprint:revision.fingerprint(changed),interval_ms:60000,sealed:true});await bulk.dispatchDue();
 let item=(await bulk.list(row.user_id,row.id)).batches.find(item=>item.id===paced.id).items[0];
 await db.run("UPDATE jobs SET status='running',attempts=1 WHERE id=?",[item.job_id]);await jobs.complete(item.job_id,{status:'success',events:[]});await bulk.dispatchDue();
 assert.equal((await bulk.list(row.user_id,row.id)).batches.find(item=>item.id===paced.id).progress.pending,1);
 await bulk.control(row.user_id,row.id,paced.id,'cancel');
 assert.throws(()=>bulk.validatePage({page_key:'bad',items:[null]}));
 assert.throws(()=>bulk.validatePage({page_key:'bad',items:[{large:'x'.repeat(33000)}]}));
 // Exercise authenticated API routes as well as service ownership.
 const express=require('express'),crypto=require('crypto'),jwt=require('../src/lib/jwt');
 const tokens={};for(const user of ['bulk-owner','bulk-other']){tokens[user]=jwt.sign(user);await db.run('INSERT INTO sessions(id,user_id,jwt_jti,expires_at) VALUES(?,?,?,?)',[crypto.randomUUID(),user,tokens[user].jti,tokens[user].expiresAt]);}
 const app=express();app.use(express.json());app.use('/flow',require('../src/routes/flow'));
 const server=app.listen(0,'127.0.0.1');await require('events').once(server,'listening');
 try{
  const endpoint='http://127.0.0.1:'+server.address().port+'/flow/'+row.id+'/bulk';
  const headers=user=>({'content-type':'application/json',authorization:'Bearer '+tokens[user].token});
  assert.equal((await fetch(endpoint)).status,401);
  assert.equal((await fetch(endpoint,{headers:headers('bulk-other')})).status,404);
  const response=await fetch(endpoint,{headers:headers('bulk-owner')});assert.equal(response.status,200);assert(!(await response.text()).includes('PRIVATE'));
  const apiBody={...body,request_key:'api',definition_fingerprint:revision.fingerprint(changed),sealed:true};
  const accepted=await fetch(endpoint,{method:'POST',headers:headers('bulk-owner'),body:JSON.stringify(apiBody)});assert.equal(accepted.status,202);const apiBatch=await accepted.json();
  const unauthorized=await fetch(endpoint+'/'+apiBatch.id+'/control',{method:'POST',headers:headers('bulk-other'),body:JSON.stringify({action:'cancel'})});assert.equal(unauthorized.status,404);
  const cancel=await fetch(endpoint+'/'+apiBatch.id+'/control',{method:'POST',headers:headers('bulk-owner'),body:JSON.stringify({action:'cancel'})});assert.equal(cancel.status,202);
  const stale=await fetch(endpoint,{method:'POST',headers:headers('bulk-owner'),body:JSON.stringify({...apiBody,request_key:'stale',definition_fingerprint:revision.fingerprint(definition)})});assert.equal(stale.status,409);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
 console.log('Real PostgreSQL bulk: paginated idempotent intake, concurrent admission, pinned versions, pacing, immutable successes/failures, reviewed continuation, cancellation, expiry and owner isolation passed');
};
