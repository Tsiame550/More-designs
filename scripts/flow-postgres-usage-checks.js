'use strict';
/** Runs only inside scripts/test-flow-postgres.js's disposable Docker DB. */
const assert=require('node:assert/strict');
module.exports=async function checkUsage({db,flow}){
 assert.equal(process.env.MORE_FLOW_TEST_ISOLATED,'1');
 const usage=require('../src/lib/flowUsage');
 const previous=process.env.MORE_FLOW_MONTHLY_RUN_LIMIT;
 const simple={nodes:[{id:'t',type:'trigger',config:{}}],edges:[]};
 const month=usage.monthOf();
 const before=await usage.summary('test-owner-a',month);
 const baseline=before.total;
 try{
  // The suite may already have queued hundreds of isolated jobs, so enforce
  // a cap relative to the actual metered baseline rather than assuming zero.
  process.env.MORE_FLOW_MONTHLY_RUN_LIMIT=String(baseline+4);
  const hook=await flow.create('test-owner-a',{
   name:'Usage dedup proof',definition:simple,trigger_kind:'webhook'
  });
  const repeated=await Promise.all(Array.from({length:8},()=>
   flow.enqueueWebhook(hook.automation,{sample:'SYNTHETIC_ONLY'},'one-delivery')));
  assert.equal(new Set(repeated.map(row=>row.job_id)).size,1);
  assert.equal(repeated.filter(row=>row.duplicate===false).length,1);
  const u1=await flow.create('test-owner-a',{
   name:'Usage manual A',definition:simple,trigger_kind:'manual'
  });
  const u2=await flow.create('test-owner-a',{
   name:'Usage manual B',definition:simple,trigger_kind:'manual'
  });
  const tries=await Promise.allSettled(Array.from({length:12},(_,i)=>
   flow.enqueueRun(i%2?u1.automation:u2.automation,{example:i})));
  assert.equal(tries.filter(r=>r.status==='fulfilled').length,3,
   'Only three additional jobs should fit under account-wide quota');
  assert.equal(tries.filter(r=>r.status==='rejected'&&r.reason.status===429).length,9);
  const actual=await usage.summary('test-owner-a',month);
  assert.equal(actual.total,baseline+4);
  assert.equal(actual.monthly_limit,baseline+4);
  assert.equal(actual.remaining,0);
  assert.equal(actual.quota_enforced,true);
  const duplicate=await flow.enqueueWebhook(hook.automation,
   {sample:'CHANGED_SYNTHETIC'},'one-delivery');
  assert.equal(duplicate.duplicate,true,'Redelivery bypasses quota without another run');
  assert.equal((await usage.summary('test-owner-a',month)).total,baseline+4);
  // Scheduler catches a 429 inside its transaction. The savepoint must
  // roll back the inserted job AND its usage event before moving next_run_at.
  const scheduled=await flow.create('test-owner-a',{
   name:'Usage limited schedule',definition:simple,trigger_kind:'schedule',
   schedule_minutes:5
  });
  await flow.setEnabled(scheduled.automation.id,'test-owner-a',true);
  await db.run(`UPDATE flow_automations SET next_run_at=NOW()-INTERVAL '1 minute'
   WHERE id=?`,[scheduled.automation.id]);
  assert.equal(await flow.dispatchDue(),1);
  const scheduleJobs=await db.get(`SELECT COUNT(*)::int AS count FROM jobs
   WHERE user_id=? AND type='flow.run'
    AND payload::jsonb->>'automationId'=?`,
   ['test-owner-a',scheduled.automation.id]);
  assert.equal(scheduleJobs.count,0,'Quota-rejected schedule must not queue a job');
  const scheduleUsage=await db.get(`SELECT COUNT(*)::int AS count FROM flow_usage_events
   WHERE user_id=? AND automation_id=?`,
   ['test-owner-a',scheduled.automation.id]);
  assert.equal(scheduleUsage.count,0,'Quota-rejected schedule must not create usage');
  const advanced=await db.get(`SELECT next_run_at>NOW() AS advanced
   FROM flow_automations WHERE id=?`,[scheduled.automation.id]);
  assert.equal(advanced.advanced,true);
  assert.equal((await usage.summary('test-owner-a',month)).total,baseline+4);
  // Failed over-quota transactions must leave neither the job nor the
  // metering event. Source details are metadata, not customer inputs.
  const orphans=await db.get(`SELECT COUNT(*)::int AS count
    FROM flow_usage_events e LEFT JOIN jobs j ON j.id=e.job_id
    WHERE e.user_id=? AND j.id IS NULL`,['test-owner-a']);
  assert.equal(orphans.count,0);
  const manualRows=await db.get(`SELECT COUNT(*)::int AS count FROM jobs
   WHERE user_id=? AND type='flow.run'
    AND payload::jsonb->>'automationId' IN (?,?)`,
    ['test-owner-a',u1.automation.id,u2.automation.id]);
  assert.equal(manualRows.count,3);
  assert.equal(JSON.stringify(actual).includes('SYNTHETIC_ONLY'),false);
  assert(actual.sources.some(row=>row.source==='webhook'));
  assert(actual.sources.some(row=>row.source==='manual'));
  // Every owner receives independent metering. This account has not hit
  // owner A's configurable allowance.
  const separate=await flow.create('test-owner-b',{
   name:'Separate metering',definition:simple,trigger_kind:'manual'
  });
  const other=await flow.enqueueRun(separate.automation,{sample:'separate'});
  assert.ok(other.id);
  assert.equal((await usage.summary('test-owner-b',month)).total,
   Number((await db.get('SELECT admitted FROM flow_usage_monthly WHERE user_id=? AND month=?',
    ['test-owner-b',month])).admitted));
  const ownerBreakdown=await usage.summary('test-owner-a',month);
  assert.equal(ownerBreakdown.workflows.find(item=>item.automation_id===hook.automation.id).count,1);
  assert(!ownerBreakdown.workflows.some(item=>item.automation_id===separate.automation.id));
  await db.run('DELETE FROM flow_automations WHERE id=?',[hook.automation.id]);
  const afterDeletion=await usage.summary('test-owner-a',month);
  const deleted=afterDeletion.workflows.find(item=>item.automation_id===hook.automation.id);
  assert.equal(deleted.deleted,true);
  assert.equal(deleted.name,'Deleted workflow');
  assert.equal(deleted.count,1);
  assert.equal(afterDeletion.total,ownerBreakdown.total);
  const invalidMonth='not-a-month';
  await assert.rejects(()=>usage.summary('test-owner-a',invalidMonth),
   error=>error.status===400);
  console.log('Real PostgreSQL: tenant-isolated monthly run quota, webhook idempotency and transaction rollback passed');
 }finally{
  if(previous===undefined)delete process.env.MORE_FLOW_MONTHLY_RUN_LIMIT;
  else process.env.MORE_FLOW_MONTHLY_RUN_LIMIT=previous;
 }
};
