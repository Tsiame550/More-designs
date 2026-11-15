'use strict';
// Encrypted continuations. Decisions and timer transitions queue the same job once.
const crypto=require('crypto'),db=require('./db'),box=require('./secretBox');
const config=require('../../js/flow-pause-config'),revision=require('./flowRevision'),safe=require('./flowSafeErrors');
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
async function init(database=db){await database.exec(`CREATE TABLE IF NOT EXISTS flow_pauses(
 id TEXT PRIMARY KEY,job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
 automation_id TEXT NOT NULL REFERENCES flow_automations(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,node_id TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('approval','wait')),state TEXT NOT NULL DEFAULT 'pending'
 CHECK(state IN ('pending','approved','rejected','elapsed','cancelled','expired')),
 prompt TEXT, fingerprint TEXT NOT NULL,checkpoint_ciphertext TEXT,expected_attempt INTEGER NOT NULL,
 due_at TIMESTAMPTZ NOT NULL,expires_at TIMESTAMPTZ NOT NULL,reminder_seconds INTEGER,next_reminder_at TIMESTAMPTZ,
 reminders INTEGER NOT NULL DEFAULT 0,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),resolved_at TIMESTAMPTZ,
 actor_id TEXT,review_fields JSONB NOT NULL DEFAULT '[]'::jsonb,UNIQUE(job_id,node_id));
 ALTER TABLE flow_pauses ADD COLUMN IF NOT EXISTS review_fields JSONB NOT NULL DEFAULT '[]'::jsonb;
 CREATE INDEX IF NOT EXISTS idx_flow_pauses_due ON flow_pauses(due_at) WHERE state='pending';
 CREATE UNIQUE INDEX IF NOT EXISTS idx_flow_pause_pending_job ON flow_pauses(job_id) WHERE state='pending';`);}
async function save(job,definition,node,continuation){
 const settings=config.config(node),fingerprint=revision.fingerprint(definition);
 const snapshot=JSON.stringify({job_id:job.id,user_id:job.user_id,automation_id:job.payload.automationId,fingerprint,definition,continuation});
 if(Buffer.byteLength(snapshot)>4194304)throw Error('Pause checkpoint exceeds 4 MB');
 const ciphertext=box.encrypt(snapshot);
 return db.transaction(async tx=>{
  const current=await tx.get('SELECT status,attempts FROM jobs WHERE id=? AND user_id=? FOR UPDATE',[job.id,job.user_id]);
  if(current?.status!=='running'||Number(current.attempts)!==Number(job.attempts))throw Error('Execution no longer owns this checkpoint');
  const id=crypto.randomUUID();
  await tx.run(`INSERT INTO flow_pauses(id,job_id,automation_id,user_id,node_id,kind,prompt,fingerprint,checkpoint_ciphertext,
   expected_attempt,due_at,expires_at,reminder_seconds,next_reminder_at,review_fields)
   VALUES(?,?,?,?,?,?,?,?,?,?,NOW()+(? * INTERVAL '1 second'),NOW()+((? + 86400) * INTERVAL '1 second'),?,
    CASE WHEN ?::integer IS NULL THEN NULL ELSE NOW()+(? * INTERVAL '1 second') END,?)`,
   [id,job.id,job.payload.automationId,job.user_id,node.id,settings.kind,settings.prompt,fingerprint,ciphertext,job.attempts,settings.seconds,settings.seconds,settings.reminder,settings.reminder,settings.reminder,JSON.stringify(settings.fields)]);
  const trace=safe.safeRunResult({status:'waiting',events:continuation.events.slice(0,-1).concat({nodeId:node.id,type:node.type,status:'running'})});
  await tx.run(`UPDATE jobs SET status='waiting',payload=((payload::jsonb-'input'-'recovery')||jsonb_build_object('continuation',true))::text,
   result=?,locked_by=NULL,locked_at_ms=NULL,updated_at=? WHERE id=?`,[JSON.stringify(trace),new Date().toISOString(),job.id]);
  await tx.run("UPDATE flow_run_checkpoints SET phase='suspended',checkpoint_ciphertext=NULL,version=version+1,updated_at=NOW() WHERE job_id=?",[job.id]);
  return {id};
 });
}
async function load(job){
 if(!job.payload?.continuation)return null;
 return db.transaction(async tx=>{
  const current=await tx.get('SELECT status,attempts FROM jobs WHERE id=? AND user_id=? FOR UPDATE',[job.id,job.user_id]);
  if(current?.status!=='running'||Number(current.attempts)!==Number(job.attempts))throw Error('Continuation is not owned by this worker');
  const row=await tx.get(`SELECT * FROM flow_pauses WHERE job_id=? AND user_id=? AND state IN ('approved','elapsed')
   AND checkpoint_ciphertext IS NOT NULL ORDER BY created_at DESC LIMIT 1 FOR UPDATE`,[job.id,job.user_id]);
  if(!row||Number(job.attempts)<=row.expected_attempt)throw Error('Continuation is unavailable or already consumed');
  if(new Date(row.expires_at)<=new Date())throw Error('Continuation expired before execution');
  const saved=JSON.parse(box.decrypt(row.checkpoint_ciphertext));
  if(saved.job_id!==job.id||saved.user_id!==job.user_id||saved.automation_id!==job.payload.automationId||saved.fingerprint!==row.fingerprint||revision.fingerprint(saved.definition)!==row.fingerprint)throw Error('Continuation binding is invalid');
  await require('./flowRecovery').install(tx,job,saved.definition,saved.continuation);
  await tx.run('UPDATE flow_pauses SET checkpoint_ciphertext=NULL WHERE id=?',[row.id]);
  return saved;
 });
}
async function list(user,automation){
 const owner=await db.get('SELECT id FROM flow_automations WHERE id=? AND user_id=?',[automation,user]);if(!owner)fail('Automation not found',404);
 const pauses=await db.all(`SELECT p.id,p.job_id,p.node_id,p.kind,p.state,p.prompt,p.fingerprint,p.due_at,p.expires_at,
  p.reminders,p.next_reminder_at,(jsonb_array_length(p.review_fields)>0) AS can_review,p.created_at,p.resolved_at,p.actor_id,j.status AS job_status
  FROM flow_pauses p JOIN jobs j ON j.id=p.job_id WHERE p.user_id=? AND p.automation_id=? ORDER BY p.created_at DESC LIMIT 100`,[user,automation]);
 return {pauses:pauses.map(row=>({...row,needs_attention:row.state==='pending'&&row.kind==='approval'&&row.reminders>0}))};
}
async function review(user,automation,id){
 const row=await db.get("SELECT * FROM flow_pauses WHERE id=? AND user_id=? AND automation_id=?",[id,user,automation]);
 if(!row)fail('Approval not found',404);
 if(row.kind!=='approval'||row.state!=='pending'||!row.checkpoint_ciphertext||new Date(row.due_at)<=new Date())fail('Approval details are no longer available');
 const snapshot=JSON.parse(box.decrypt(row.checkpoint_ciphertext));
 if(snapshot.job_id!==row.job_id||snapshot.user_id!==user||snapshot.automation_id!==automation)throw Error('Checkpoint binding is invalid');
 const fields=[];
 for(const path of row.review_fields){
  let value=snapshot.continuation.data;for(const key of path)value=value&&typeof value==='object'&&Object.prototype.hasOwnProperty.call(value,key)?value[key]:undefined;
  const scalar=value===null||['string','number','boolean'].includes(typeof value);
  fields.push({path,label:path.join(' → '),available:scalar,...(scalar?{value:typeof value==='string'?value.slice(0,256):value}:{})});
 }
 return {fields};
}
async function terminal(tx,job,row,state,actor=null){
 await tx.run('UPDATE flow_pauses SET state=?,resolved_at=NOW(),actor_id=?,checkpoint_ciphertext=NULL WHERE id=?',[state,actor,row.id]);
 await tx.run(`UPDATE jobs SET status='cancelled',payload=(payload::jsonb-'input')::text,error=NULL,
  locked_by=NULL,locked_at_ms=NULL,finished_at=?,updated_at=? WHERE id=? AND status IN ('waiting','queued')`,[new Date().toISOString(),new Date().toISOString(),job.id]);
}
async function resolve(user,automation,id,action){
 if(!['approve','reject','cancel'].includes(action))fail('Choose approve, reject or cancel',400);
 return db.transaction(async tx=>{
  const reference=await tx.get('SELECT job_id FROM flow_pauses WHERE id=? AND user_id=? AND automation_id=?',[id,user,automation]);if(!reference)fail('Pause not found',404);
  const job=await tx.get('SELECT id,status FROM jobs WHERE id=? AND user_id=? FOR UPDATE',[reference.job_id,user]);
  const row=await tx.get('SELECT * FROM flow_pauses WHERE id=? FOR UPDATE',[id]);
  const desired=action==='approve'?'approved':action==='reject'?'rejected':'cancelled';
  if(row.state===desired)return {id,duplicate:true,state:row.state};
  if(row.state!=='pending'||job?.status!=='waiting')fail('Pause is no longer pending');
  if(action!=='cancel'&&row.kind!=='approval')fail('Timed waits cannot be approved or rejected');
  if(new Date(row.expires_at)<=new Date()||row.kind==='approval'&&new Date(row.due_at)<=new Date()){
   await terminal(tx,job,row,'expired');return {id,state:'expired',expired:true};
  }
  if(action!=='approve'){await terminal(tx,job,row,desired,user);return {id,state:desired};}
  await tx.run("UPDATE flow_pauses SET state='approved',resolved_at=NOW(),actor_id=? WHERE id=?",[user,id]);
  await tx.run("UPDATE jobs SET status='queued',available_at_ms=?,updated_at=? WHERE id=? AND status='waiting'",[Date.now(),new Date().toISOString(),job.id]);
  return {id,state:'approved',duplicate:false};
 });
}
async function tick(){
 const candidates=await db.all(`SELECT id,job_id FROM flow_pauses WHERE (state='pending' AND (due_at<=NOW() OR expires_at<=NOW() OR next_reminder_at<=NOW())) OR
  (state IN ('approved','elapsed') AND checkpoint_ciphertext IS NOT NULL AND expires_at<=NOW()) ORDER BY due_at LIMIT 100`);
 for(const candidate of candidates)await db.transaction(async tx=>{
  const job=await tx.get('SELECT id,status FROM jobs WHERE id=? FOR UPDATE',[candidate.job_id]);
  const row=await tx.get('SELECT * FROM flow_pauses WHERE id=? FOR UPDATE',[candidate.id]);
  if(row?.state!=='pending'){if(row&&['approved','elapsed'].includes(row.state)&&row.checkpoint_ciphertext&&new Date(row.expires_at)<=new Date()&&job?.status==='queued')await terminal(tx,job,row,'expired',row.actor_id);return;}
  if(job?.status!=='waiting'){await tx.run("UPDATE flow_pauses SET state='cancelled',resolved_at=NOW(),checkpoint_ciphertext=NULL WHERE id=?",[row.id]);return;}
  const expired=new Date(row.expires_at)<=new Date(),due=new Date(row.due_at)<=new Date();
  if(expired||due&&row.kind==='approval'){await terminal(tx,job,row,'expired');return;}
  if(due&&row.kind==='wait'){
   await tx.run("UPDATE flow_pauses SET state='elapsed',resolved_at=NOW() WHERE id=?",[row.id]);
   await tx.run("UPDATE jobs SET status='queued',available_at_ms=?,updated_at=? WHERE id=? AND status='waiting'",[Date.now(),new Date().toISOString(),job.id]);return;
  }
  if(row.kind==='approval'&&new Date(row.next_reminder_at)<=new Date())await tx.run(`UPDATE flow_pauses SET reminders=reminders+1,
   next_reminder_at=NOW()+(reminder_seconds * INTERVAL '1 second') WHERE id=?`,[row.id]);
 });
 // Delete retained private state on terminal runs, including orphaned resumed executions.
 await db.run(`UPDATE flow_pauses p SET checkpoint_ciphertext=NULL FROM jobs j
  WHERE p.job_id=j.id AND p.checkpoint_ciphertext IS NOT NULL AND
   (j.status IN ('failed','succeeded','cancelled') OR p.expires_at<=NOW())`);
}
module.exports={init,save,load,list,resolve,tick,review};
