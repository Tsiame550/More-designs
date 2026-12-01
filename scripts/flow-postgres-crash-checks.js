'use strict';
/** Crash recovery runs in disposable PostgreSQL with local actions only; no provider write is replayed. */
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
module.exports=async function crashChecks({db,request}){
 assert.equal(process.env.MORE_FLOW_TEST_ISOLATED,'1');
 const target=new URL(process.env.DATABASE_URL);
 assert.equal(target.hostname,'127.0.0.1');assert.equal(target.pathname,'/more_flow_test');
 const jobs=require('../src/lib/jobs');
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'more-flow-crash-')),workers=[];
 const applicationName='flow-isolated-crash-worker';
 function launch(id,application){
  const database=new URL(process.env.DATABASE_URL);database.searchParams.set('application_name',application);
  const child=spawn(process.execPath,[path.resolve(__dirname,'../src/worker.js')],{cwd,env:{...process.env,DATABASE_URL:database.href,JOBS_WORKER_ID:id,JOBS_POLL_MS:'50',JOBS_CONCURRENCY:'1'},stdio:['ignore','pipe','pipe']});
  const record={child,output:'',error:null};workers.push(record);
  child.on('error',error=>{record.error=error;});
  for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{record.output=(record.output+data).slice(-16384);});
  return record;
 }
 async function waitStatus(id,status,record){
  for(let attempt=0;attempt<200;attempt++){
   if(record.error)throw record.error;
   const row=await db.get('SELECT * FROM jobs WHERE id=?',[id]);
   if(row.status===status)return row;
   if(record.child.exitCode!==null||record.child.signalCode!==null)throw Error('Worker exited early: '+record.output);
   await new Promise(resolve=>setTimeout(resolve,50));
  }
  throw Error('Worker did not reach '+status+': '+record.output);
 }
 try{
  // Hold completion long enough to kill the process deterministically. This function/trigger exists only in the test DB.
  await db.exec(`CREATE OR REPLACE FUNCTION flow_test_delay_completion() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN IF OLD.status='running' AND NEW.status='succeeded' THEN PERFORM pg_sleep(30); END IF; RETURN NEW; END $$;`);
  const definition={nodes:[{id:'start',type:'trigger',config:{}},{id:'log',type:'log',config:{message:'{{name}}'}}],edges:[{from:'start',to:'log'}]};
  const created=await request('/flow',{method:'POST',body:{name:'Crash recovery',definition,trigger_kind:'webhook'}});
  assert.equal(created.status,201);const id=created.data.automation.id;
  await request('/flow/'+id+'/enabled',{method:'PATCH',body:{enabled:true}});
  const hook='/flow/hooks/'+id+'/'+created.data.webhook_secret;
  const queued=await request(hook,{owner:null,method:'POST',body:{name:'PRIVATE_CRASH_INPUT'},headers:{'Idempotency-Key':'crash-event'}});
  assert.equal(queued.status,202);const jobId=queued.data.job_id;
  const original=launch('isolated-crashed-worker',applicationName);
  await waitStatus(jobId,'running',original);
  // The completion query must actually be waiting before the crash is injected.
  let waiting=false;
  for(let attempt=0;attempt<100;attempt++){
   const active=await db.get("SELECT pid FROM pg_stat_activity WHERE application_name=? AND state='active' AND query LIKE '%status = ''succeeded''%'",[applicationName]);
   if(active){waiting=true;break;}
   await new Promise(resolve=>setTimeout(resolve,20));
  }
  assert(waiting,'The original worker must be inside the delayed completion query');
  const killed=new Promise(resolve=>original.child.once('exit',resolve));original.child.kill('SIGKILL');await killed;
  // Terminate only this test worker's DB backends to roll back its in-flight completion.
  await db.all('SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE application_name=?',[applicationName]);
  const abandoned=await db.get('SELECT status,attempts FROM jobs WHERE id=?',[jobId]);
  assert.equal(abandoned.status,'running');assert.equal(abandoned.attempts,1);
  // Advance persisted timestamps, rather than waiting five real minutes for the recovery grace period.
  await db.run('UPDATE jobs SET locked_at_ms=? WHERE id=?',[Date.now()-600000,jobId]);
  assert.equal(await jobs.failOrphanedFlowJobs(),0,'A fresh worker heartbeat must protect old running jobs');
  assert.equal((await db.get('SELECT status FROM jobs WHERE id=?',[jobId])).status,'running');
  await db.run("UPDATE flow_worker_heartbeats SET updated_at=NOW()-INTERVAL '10 minutes' WHERE worker_id=?",['isolated-crashed-worker']);
  await db.exec('DROP TRIGGER flow_test_completion_delay ON jobs; DROP FUNCTION flow_test_delay_completion();');
  const replacement=launch('isolated-replacement-worker','flow-isolated-replacement');
  const recovered=await waitStatus(jobId,'failed',replacement);
  assert.equal(recovered.attempts,1,'Orphan recovery must not execute the job again');
  assert.match(recovered.error,/Worker disconnected/);
  let count=await db.get("SELECT COUNT(*)::int AS count FROM jobs WHERE payload::jsonb->>'automationId'=?",[id]);
  assert.equal(count.count,1,'Recovery must not enqueue a replacement');
  const redelivery=await request(hook,{owner:null,method:'POST',body:{},headers:{'Idempotency-Key':'crash-event'}});
  assert.equal(redelivery.data.job_id,jobId);assert.equal(redelivery.data.duplicate,true);
  const history=await request('/flow/'+id+'/runs');
  assert(!JSON.stringify(history.data).includes('PRIVATE_CRASH_INPUT'));
  assert(history.data.runs.some(run=>run.id===jobId&&run.error==='Worker execution interrupted'));
  const retry=await request('/flow/'+id+'/runs/'+jobId+'/retry',{method:'POST',body:{}});
  assert.equal(retry.status,409,'Whole-run replay must not repeat checkpointed actions');
  const checkpoint=await request('/flow/'+id+'/runs/'+jobId+'/recovery');assert.equal(checkpoint.status,200);assert.equal(checkpoint.data.phase,'completed');
  const decision={action:'finalize',expected_version:checkpoint.data.version,request_id:require('crypto').randomUUID()};
  const finalize=await request('/flow/'+id+'/runs/'+jobId+'/recovery',{method:'POST',body:decision});assert.equal(finalize.status,202);assert.equal(finalize.data.job_id,jobId);
  await waitStatus(jobId,'succeeded',replacement);assert.equal((await db.get('SELECT attempts FROM jobs WHERE id=?',[jobId])).attempts,2);
  const duplicate=await request('/flow/'+id+'/runs/'+jobId+'/recovery',{method:'POST',body:decision});assert.equal(duplicate.status,202);assert.equal(duplicate.data.duplicate,true);
  count=await db.get("SELECT COUNT(*)::int AS count FROM jobs WHERE payload::jsonb->>'automationId'=?",[id]);assert.equal(count.count,1);
  assert(workers.every(record=>!record.output.includes('PRIVATE_CRASH_INPUT')));
  console.log('Real worker crash: SIGKILL, stale orphan failure without replay, safe history, deduplicated redelivery and explicit checkpoint finalization without replay passed');
 }finally{
  for(const {child} of workers)if(child.exitCode===null&&child.signalCode===null){const exited=new Promise(resolve=>child.once('exit',resolve));child.kill('SIGKILL');await exited;}
  fs.rmSync(cwd,{recursive:true,force:true});
 }
};
