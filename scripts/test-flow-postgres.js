'use strict';
/** Real PostgreSQL regression in a disposable Docker container. Never uses the caller's database. */
const assert=require('node:assert/strict');
const {execFileSync,spawnSync}=require('node:child_process');
const crypto=require('node:crypto');
const path=require('node:path');
async function databaseChecks(){
 assert.equal(process.env.MORE_FLOW_TEST_ISOLATED,'1');
 const target=new URL(process.env.DATABASE_URL);
 assert.equal(target.hostname,'127.0.0.1');assert.equal(target.pathname,'/more_flow_test');
 const db=require('../src/lib/db');
 const flow=require('../src/lib/flowAutomations');
 const jobs=require('../src/lib/jobs');
 await db.init();await flow.init();
 for(const id of ['test-owner-a','test-owner-b'])await db.run('INSERT INTO users(id,email) VALUES (?,?)',[id,id+'@example.invalid']);
 const definition={nodes:[{id:'t',type:'trigger',config:{}}],edges:[]};
 const created=await flow.create('test-owner-a',{name:'Isolated webhook',definition,trigger_kind:'webhook'});
 const row=created.automation;
 assert.equal(await flow.update(row.id,'test-owner-b',{name:'Unauthorized',definition}),null);
 assert.equal(await flow.setEnabled(row.id,'test-owner-b',true),null);
 await flow.setEnabled(row.id,'test-owner-a',true);
 const deliveries=await Promise.all(Array.from({length:12},()=>flow.enqueueWebhook(row,{private:'TEST_INPUT_VALUE'},'same-event')));
 assert.equal(new Set(deliveries.map(item=>item.job_id)).size,1);
 assert.equal(deliveries.filter(item=>!item.duplicate).length,1);
 const jobId=deliveries[0].job_id;
 const claims=await Promise.all(Array.from({length:6},(_,i)=>jobs.claimNext('test-worker-'+i,{types:['flow.run']})));
 assert.equal(claims.filter(Boolean).length,1);
 assert.equal(claims.find(Boolean).id,jobId);
 await flow.enqueueWebhook(row,{},'another-event');
 assert.equal(await jobs.claimNext('test-worker-extra',{types:['flow.run']}),null,'A second job of the same automation must wait');
 const completed=await jobs.complete(jobId,{status:'success',events:[]});
 assert.equal(completed.status,'succeeded');
 assert.equal(completed.payload.idempotencyKey,'same-event');
 assert.equal(completed.payload.input,undefined);
 const redelivery=await flow.enqueueWebhook(row,{private:'CHANGED_INPUT'},'same-event');
 assert.equal(redelivery.job_id,jobId);assert.equal(redelivery.duplicate,true);
 const second=await flow.create('test-owner-b',{name:'Separate owner',definition,trigger_kind:'webhook'});
 assert.notEqual((await flow.enqueueWebhook(second.automation,{},'same-event')).job_id,jobId);
 assert.equal((await flow.retryFailed(row.id,'test-owner-b',jobId)).status,404);
 const failure=await flow.enqueueWebhook(row,{name:'Synthetic'},'failed-event');
 await db.run("UPDATE jobs SET status='running',attempts=1 WHERE id=?",[failure.job_id]);
 await jobs.fail(failure.job_id,'TEST_FAILURE',{retry:false});
 assert.equal((await flow.enqueueWebhook(row,{},'failed-event')).job_id,failure.job_id);
 const retries=await Promise.all(Array.from({length:6},()=>flow.retryFailed(row.id,'test-owner-a',failure.job_id)));
 assert.equal(retries.filter(item=>item.status===202).length,1);
 assert.equal(retries.filter(item=>item.status===409).length,5);
 const schedule=await flow.create('test-owner-a',{name:'Concurrent schedule',definition,trigger_kind:'schedule',schedule_minutes:5});
 await flow.setEnabled(schedule.automation.id,'test-owner-a',true);
 await db.run("UPDATE flow_automations SET next_run_at=NOW()-INTERVAL '1 minute' WHERE id=?",[schedule.automation.id]);
 const scheduled=await Promise.all([flow.dispatchDue(),flow.dispatchDue(),flow.dispatchDue()]);
 assert.equal(scheduled.reduce((sum,n)=>sum+n,0),1);
 const count=await db.get("SELECT COUNT(*)::int AS count FROM jobs WHERE payload::jsonb->>'automationId'=?",[schedule.automation.id]);
 assert.equal(count.count,1);
 const capped=await flow.create('test-owner-a',{name:'Queue cap',definition,trigger_kind:'manual'});
 const attempts=await Promise.allSettled(Array.from({length:105},()=>flow.enqueueRun(capped.automation,{})));
 assert.equal(attempts.filter(item=>item.status==='fulfilled').length,100);
 assert.equal(attempts.filter(item=>item.status==='rejected'&&item.reason.status===429).length,5);
 await require('./flow-postgres-revision-checks')({db,flow,jobs});
 await require('./flow-postgres-http-checks')({db,flow,jobs,cappedId:capped.automation.id});
 await require('./flow-postgres-slack-checks')({db});
 await require('./flow-postgres-airtable-checks')({db});
 await require('./flow-postgres-airtable-trigger-checks')({db,flow,jobs});
 await require('./flow-postgres-mapping-checks')({db,flow,jobs});
 await require('./flow-postgres-bulk-checks')({db,flow,jobs});
 await require('./flow-postgres-bulk-source-checks')({db,flow,jobs});
 await require('./flow-postgres-iteration-checks')({db,flow,jobs});
 await require('./flow-postgres-pause-checks')({db,flow,jobs});
 await require('./flow-postgres-operations-checks')({db,flow,jobs});
 await require('./flow-postgres-recovery-checks')({db,flow,jobs});
 await require('./flow-postgres-email-task-checks')({db});
 await require('./flow-postgres-version-checks')({flow});
 await require('./flow-postgres-usage-checks')({db,flow});
 console.log('Real PostgreSQL: concurrent webhook deduplication, terminal redelivery, input cleanup, owner isolation, worker claiming, queue capacity, retry uniqueness and scheduler locking passed');
}
async function main(){
 if(process.argv.includes('--database-child')){
  try{await databaseChecks();process.exit(0);}catch(error){console.error(error);process.exit(1);}
 }
 const env={...process.env};
 for(const key of ['DOCKER_HOST','DOCKER_CONTEXT','DOCKER_TLS','DOCKER_TLS_VERIFY','DOCKER_CERT_PATH'])delete env[key];
 const docker=(args)=>execFileSync('docker',['--host=unix:///var/run/docker.sock',...args],{env,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 const name='more-flow-test-'+crypto.randomBytes(6).toString('hex');
 let started=false;
 try{
  docker(['run','--pull=never','--rm','-d','--name',name,'-e','POSTGRES_PASSWORD=isolated-test-only','-e','POSTGRES_DB=more_flow_test','-p','127.0.0.1::5432','postgres:16']);started=true;
  let ready=false;
  for(let attempt=0;attempt<60;attempt++){
   try{docker(['exec',name,'pg_isready','-h','127.0.0.1','-U','postgres','-d','more_flow_test']);ready=true;break;}catch(_){}
   await new Promise(resolve=>setTimeout(resolve,500));
  }
  assert(ready,'Isolated PostgreSQL did not start');
  const port=docker(['port',name,'5432/tcp']).split(':').pop();
  assert(/^\d+$/.test(port));
  const child=spawnSync(process.execPath,[path.resolve(__filename),'--database-child'],{stdio:'inherit',timeout:120000,env:{...process.env,
   DATABASE_URL:'postgresql://postgres:isolated-test-only@127.0.0.1:'+port+'/more_flow_test',DATABASE_SSL:'false',NODE_ENV:'test',MORE_FLOW_TEST_ISOLATED:'1',MORE_FLOW_MONTHLY_RUN_LIMIT:'',more_AUTH_DISABLED:'0',JWT_SECRET:crypto.randomBytes(48).toString('hex'),JWT_EXPIRES_IN:'1h',MORE_FLOW_HTTP_ALLOWED_HOSTS:'example.invalid'}});
  if(child.error)throw child.error;
  assert.equal(child.status,0,'PostgreSQL integration tests failed');
 }finally{if(started)docker(['rm','-f',name]);}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
