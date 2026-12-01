'use strict';
/** Exercise the real worker process on a queued local-only workflow in the disposable database. */
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
module.exports=async function workerChecks({db,request}){
 assert.equal(process.env.MORE_FLOW_TEST_ISOLATED,'1');
 const target=new URL(process.env.DATABASE_URL);
 assert.equal(target.hostname,'127.0.0.1');assert.equal(target.pathname,'/more_flow_test');
 const definition={nodes:[{id:'t',type:'trigger',config:{}},
  {id:'s',type:'set',config:{key:'greeting',value:'Hello {{name}}'}},
  {id:'l',type:'log',config:{message:'{{greeting}}'}}],edges:[{from:'t',to:'s'},{from:'s',to:'l'}]};
 const created=await request('/flow',{method:'POST',body:{name:'Worker lifecycle',definition,trigger_kind:'webhook'}});
 assert.equal(created.status,201);
 const id=created.data.automation.id,secret=created.data.webhook_secret;
 await request('/flow/'+id+'/enabled',{method:'PATCH',body:{enabled:true}});
 const hook='/flow/hooks/'+id+'/'+secret;
 const queued=await request(hook,{owner:null,method:'POST',body:{name:'PRIVATE_WORKER_INPUT'},headers:{'Idempotency-Key':'worker-event'}});
 assert.equal(queued.status,202);const jobId=queued.data.job_id;
 // Other integration fixtures remain pending, so this worker can claim only its own test job.
 await db.run("UPDATE jobs SET available_at_ms=? WHERE status='queued' AND id<>?",[Date.now()+3600000,jobId]);
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'more-flow-worker-'));
 const workerId='isolated-worker-process';let output='',worker;
 try{
  worker=spawn(process.execPath,[path.resolve(__dirname,'../src/worker.js')],{cwd,env:{...process.env,JOBS_WORKER_ID:workerId,JOBS_POLL_MS:'50',JOBS_CONCURRENCY:'1'},stdio:['ignore','pipe','pipe']});
  worker.stdout.on('data',chunk=>{output=(output+chunk).slice(-16384);});
  worker.stderr.on('data',chunk=>{output=(output+chunk).slice(-16384);});
  let spawnError;worker.on('error',error=>{spawnError=error;});
  let completed;
  for(let attempt=0;attempt<200;attempt++){
   if(spawnError)throw spawnError;
   completed=await db.get('SELECT * FROM jobs WHERE id=?',[jobId]);
   if(['succeeded','failed'].includes(completed.status))break;
   if(worker.exitCode!==null)throw Error('Worker exited before processing its job: '+output);
   await new Promise(resolve=>setTimeout(resolve,100));
  }
  assert.equal(completed.status,'succeeded',output);
  const payload=JSON.parse(completed.payload),result=JSON.parse(completed.result);
  assert.equal(payload.idempotencyKey,'worker-event');assert.equal(payload.input,undefined);
  assert.deepEqual(result.events.map(event=>event.nodeId),['t','s','l']);
  assert(result.events.every(event=>event.status==='success'&&!event.snapshot));
  assert(!completed.result.includes('PRIVATE_WORKER_INPUT'));
  assert(!output.includes('PRIVATE_WORKER_INPUT'));
  const history=await request('/flow/'+id+'/runs');
  assert(history.data.runs.some(run=>run.id===jobId&&run.status==='succeeded'));
  const redelivery=await request(hook,{owner:null,method:'POST',body:{},headers:{'Idempotency-Key':'worker-event'}});
  assert.equal(redelivery.data.job_id,jobId);assert.equal(redelivery.data.duplicate,true);
  // Delay completion inside the isolated database to make SIGTERM during active work deterministic.
  await db.exec(`CREATE FUNCTION flow_test_delay_completion() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN IF OLD.status='running' AND NEW.status='succeeded' THEN PERFORM pg_sleep(1); END IF; RETURN NEW; END $$;
    CREATE TRIGGER flow_test_completion_delay BEFORE UPDATE ON jobs FOR EACH ROW EXECUTE FUNCTION flow_test_delay_completion();`);
  const draining=await request(hook,{owner:null,method:'POST',body:{name:'PRIVATE_DRAIN_INPUT'},headers:{'Idempotency-Key':'worker-drain-event'}});
  assert.equal(draining.status,202);
  let active=false;
  for(let attempt=0;attempt<100;attempt++){
    const state=await db.get('SELECT status FROM jobs WHERE id=?',[draining.data.job_id]);
    if(state.status==='running'){active=true;break;}
    await new Promise(resolve=>setTimeout(resolve,20));
  }
  assert(active,'Worker must have an active job before shutdown');
  const exited=new Promise(resolve=>worker.once('exit',(code,signal)=>resolve({code,signal})));
  worker.kill('SIGTERM');
  const timeout=setTimeout(()=>worker.kill('SIGKILL'),5000);
  const outcome=await exited;clearTimeout(timeout);
  assert.equal(outcome.code,0,output);
  const drained=await db.get('SELECT status,payload,result FROM jobs WHERE id=?',[draining.data.job_id]);
  assert.equal(drained.status,'succeeded','Shutdown must let the active job finish');
  assert(!drained.payload.includes('PRIVATE_DRAIN_INPUT'));
  assert(!drained.result.includes('PRIVATE_DRAIN_INPUT'));
  const heartbeat=await db.get('SELECT stopped FROM flow_worker_heartbeats WHERE worker_id=?',[workerId]);
  assert.equal(heartbeat.stopped,true,'Graceful shutdown must persist the stopped heartbeat');
  console.log('Real worker process: API webhook → claim → engine execution → private result → deduplicated redelivery and graceful shutdown passed');
 }finally{
  if(worker&&worker.exitCode===null&&worker.signalCode===null){const exited=new Promise(resolve=>worker.once('exit',resolve));worker.kill('SIGKILL');await exited;}
  fs.rmSync(cwd,{recursive:true,force:true});
 }
};
