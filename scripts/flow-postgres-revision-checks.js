'use strict';
/** Queued calendar runs must never substitute an edited definition; retries pin the newly saved one. */
const assert=require('node:assert/strict');
module.exports=async function checks({db,flow,jobs}){
 const original={nodes:[{id:'t',type:'trigger',config:{}},{id:'old',type:'set',config:{key:'original',value:'old'}}],edges:[{from:'t',to:'old'}]};
 const replacement={nodes:[{id:'t',type:'trigger',config:{}},{id:'new',type:'set',config:{key:'replacement',value:'new'}}],edges:[{from:'t',to:'new'}]};
 const created=await flow.create('test-owner-a',{name:'Pinned calendar',definition:original,trigger_kind:'schedule',schedule_rule:{frequency:'daily',time:'08:00',timezone:'Africa/Maseru'}});
 const id=created.automation.id;
 await flow.setEnabled(id,'test-owner-a',true);
 await db.run("UPDATE flow_automations SET next_run_at=NOW()-INTERVAL '1 minute' WHERE id=?",[id]);
 await flow.dispatchDue();
 const queued=await db.get("SELECT id FROM jobs WHERE payload::jsonb->>'automationId'=?",[id]);
 const job=await jobs.getJob(queued.id);
 assert.match(job.payload.definitionFingerprint,/^[a-f0-9]{64}$/);
 await flow.update(id,'test-owner-a',{name:'Pinned calendar changed',definition:replacement,trigger_kind:'schedule',schedule_minutes:5});
 await assert.rejects(()=>flow.execute(job),/Workflow definition changed/);
 await db.run("UPDATE jobs SET status='running',attempts=1 WHERE id=?",[job.id]);
 await jobs.fail(job.id,'Workflow definition changed before execution',{retry:false});
 const retry=await flow.retryFailed(id,'test-owner-a',job.id);assert.equal(retry.status,202);
 const retried=await jobs.getJob(retry.job_id);
 assert.notEqual(retried.payload.definitionFingerprint,job.payload.definitionFingerprint);
 await db.run("UPDATE jobs SET status='running',attempts=1 WHERE id=?",[retried.id]);
 const result=await flow.execute(await jobs.getJob(retried.id));
 await jobs.complete(retried.id,result);
 assert(result.fields.some(field=>field.field==='replacement'));
 assert(!result.fields.some(field=>field.field==='original'));
 // Historical pending jobs have no trustworthy revision; stop them before actions too.
 await assert.rejects(()=>flow.execute({...retried,payload:{automationId:id,input:{}}}),/Workflow definition changed/);
 console.log('Real PostgreSQL: stale queued calendar definitions blocked; explicit retries pin current definitions; legacy jobs fail closed');
};
