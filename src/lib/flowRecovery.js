'use strict';
// Durable action boundaries and explicit owner recovery. No automatic replay of uncertain writes.
const crypto=require('crypto'),db=require('./db'),box=require('./secretBox'),revision=require('./flowRevision');
const engine=require('../../js/flow-engine'),mappings=require('../../js/flow-mappings'),debug=require('../../js/flow-debug-view'),safe=require('./flowSafeErrors');
const EFFECTS=new Set(['http','slack_message','github_issue','airtable_create','notion_page']);
const outputs={http:'http_result',slack_message:'slack_result',github_issue:'github_issue',airtable_create:'airtable_record',notion_page:'notion_page'};
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const requestKey=(job,node)=>'mflow_'+crypto.createHash('sha256').update(job+':'+node).digest('hex');
async function init(database=db){await database.exec(`CREATE TABLE IF NOT EXISTS flow_run_checkpoints(
 job_id TEXT PRIMARY KEY REFERENCES jobs(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 automation_id TEXT NOT NULL,fingerprint TEXT NOT NULL,checkpoint_ciphertext TEXT,
 phase TEXT NOT NULL CHECK(phase IN ('ready','in_flight','completed','suspended','cancelled','expired')),
 node_id TEXT,node_type TEXT,attempt INTEGER NOT NULL,version INTEGER NOT NULL DEFAULT 1,
 result_metadata JSONB,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW()+INTERVAL '7 days');
 CREATE TABLE IF NOT EXISTS flow_action_receipts(
 job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,node_id TEXT NOT NULL,node_type TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('in_flight','succeeded','confirmed','retry_authorized','abandoned')),
 request_key TEXT NOT NULL,attempt INTEGER NOT NULL,started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),finished_at TIMESTAMPTZ,
 PRIMARY KEY(job_id,node_id));
 CREATE TABLE IF NOT EXISTS flow_recovery_decisions(
 job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,request_id TEXT NOT NULL,user_id TEXT NOT NULL,
 action TEXT NOT NULL,request_hash TEXT NOT NULL,node_id TEXT,node_type TEXT,phase TEXT,attempt INTEGER,failure_metadata JSONB,checkpoint_version INTEGER NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),PRIMARY KEY(job_id,request_id));`);}
function seal(job,definition,continuation){
 if(Buffer.byteLength(JSON.stringify(definition))>262144)throw Error('Checkpoint-enabled cloud definitions must fit within 256 KB');
 const fingerprint=revision.fingerprint(definition),snapshot=JSON.stringify({job_id:job.id,user_id:job.user_id,automation_id:job.payload.automationId,fingerprint,definition,continuation});
 if(Buffer.byteLength(snapshot)>4194304)throw Error('Recovery checkpoint exceeds 4 MB');return {fingerprint,ciphertext:box.encrypt(snapshot)};
}
async function store(tx,job,definition,continuation,phase,node=null,{resetExpiry=false}={}){
 const encrypted=phase==='completed'?{fingerprint:revision.fingerprint(definition),ciphertext:null}:seal(job,definition,continuation);
 const result=phase==='completed'?debug.summarize({status:'success',events:continuation.events,data:continuation.data}):null;
 const next=definition.nodes.find(item=>item.id===continuation.current);
 await tx.run(`INSERT INTO flow_run_checkpoints(job_id,user_id,automation_id,fingerprint,checkpoint_ciphertext,phase,node_id,node_type,attempt,result_metadata)
  VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(job_id) DO UPDATE SET fingerprint=EXCLUDED.fingerprint,checkpoint_ciphertext=EXCLUDED.checkpoint_ciphertext,
  phase=EXCLUDED.phase,node_id=EXCLUDED.node_id,node_type=EXCLUDED.node_type,attempt=EXCLUDED.attempt,result_metadata=EXCLUDED.result_metadata,
  updated_at=NOW(),version=flow_run_checkpoints.version+1,expires_at=CASE WHEN ? THEN NOW()+INTERVAL '7 days' ELSE flow_run_checkpoints.expires_at END`,
  [job.id,job.user_id,job.payload.automationId,encrypted.fingerprint,encrypted.ciphertext,phase,node?.id??next?.id??null,node?.type??next?.type??null,job.attempts,result?JSON.stringify(result):null,resetExpiry]);
 await tx.run("UPDATE jobs SET payload=((payload::jsonb-'input')||jsonb_build_object('recoverable',true))::text WHERE id=?",[job.id]);
}
async function install(tx,job,definition,continuation){await store(tx,job,definition,continuation,continuation.current===null?'completed':'ready',null,{resetExpiry:true});}
async function boundary(job,definition,phase,node,state){
 await db.transaction(async tx=>{
  const current=await tx.get('SELECT status,attempts FROM jobs WHERE id=? AND user_id=? FOR UPDATE',[job.id,job.user_id]);
  if(current?.status!=='running'||Number(current.attempts)!==Number(job.attempts))throw Error('Worker attempt no longer owns this execution');
  const parent=await tx.get('SELECT b.status FROM flow_bulk_items i JOIN flow_bulk_runs b ON b.id=i.batch_id WHERE i.job_id=?',[job.id]);
  if(parent&&['cancelled','completed'].includes(parent.status)){
   if(phase==='before')throw Error('Bulk work was cancelled; remaining actions stopped');
   if(EFFECTS.has(node.type))await tx.run("UPDATE flow_action_receipts SET state='succeeded',finished_at=NOW() WHERE job_id=? AND node_id=? AND attempt=?",[job.id,node.id,job.attempts]);
   await tx.run("UPDATE flow_run_checkpoints SET checkpoint_ciphertext=NULL,phase='cancelled',version=version+1,updated_at=NOW() WHERE job_id=?",[job.id]);return;
  }
  if(phase==='before'){
   if(EFFECTS.has(node.type)){
    const prior=await tx.get('SELECT state FROM flow_action_receipts WHERE job_id=? AND node_id=? FOR UPDATE',[job.id,node.id]);
    if(prior&&prior.state!=='retry_authorized')throw Error('Action already has a receipt. Explicit recovery is required before another request');
    await tx.run(`INSERT INTO flow_action_receipts(job_id,node_id,node_type,state,request_key,attempt) VALUES(?,?,?,'in_flight',?,?)
     ON CONFLICT(job_id,node_id) DO UPDATE SET state='in_flight',attempt=EXCLUDED.attempt,started_at=NOW(),finished_at=NULL`,[job.id,node.id,node.type,requestKey(job.id,node.id),job.attempts]);
   }
   await store(tx,job,definition,state,EFFECTS.has(node.type)?'in_flight':'ready',node);
  }else{
   if(EFFECTS.has(node.type))await tx.run("UPDATE flow_action_receipts SET state='succeeded',finished_at=NOW() WHERE job_id=? AND node_id=? AND attempt=?",[job.id,node.id,job.attempts]);
   await store(tx,job,definition,state,state.current===null?'completed':'ready');
  }
 });
}
function decrypt(job,row){
 if(!row.checkpoint_ciphertext)throw Error('Checkpoint state is unavailable');
 const value=JSON.parse(box.decrypt(row.checkpoint_ciphertext));
 if(value.job_id!==job.id||value.user_id!==job.user_id||value.automation_id!==job.payload.automationId||value.fingerprint!==row.fingerprint||revision.fingerprint(value.definition)!==row.fingerprint)throw Error('Recovery checkpoint binding is invalid');return value;
}
async function load(job){
 return db.transaction(async tx=>{
  const current=await tx.get('SELECT status,attempts FROM jobs WHERE id=? AND user_id=? FOR UPDATE',[job.id,job.user_id]);
  const row=await tx.get('SELECT * FROM flow_run_checkpoints WHERE job_id=? AND user_id=? FOR UPDATE',[job.id,job.user_id]);
  if(current?.status!=='running'||Number(current.attempts)!==Number(job.attempts)||!row||new Date(row.expires_at)<=new Date())throw Error('Recovery checkpoint is unavailable or expired');
  if(row.phase==='completed')return {finished:true,result:safe.safeRunResult(row.result_metadata)};
  if(row.phase!=='ready')throw Error('Recovery was not authorized for this action');
  const saved=decrypt(job,row);await tx.run('UPDATE flow_run_checkpoints SET attempt=? WHERE job_id=?',[job.attempts,job.id]);return saved;
 });
}
async function owned(user,automation,id){
 const owner=await db.get('SELECT id FROM flow_automations WHERE id=? AND user_id=?',[automation,user]);if(!owner)fail('Automation not found',404);
 const job=await db.get("SELECT id,status,attempts FROM jobs WHERE id=? AND user_id=? AND type='flow.run' AND payload::jsonb->>'automationId'=?",[id,user,automation]);if(!job)fail('Execution not found',404);return job;
}
async function inspect(user,automation,id){
 const job=await owned(user,automation,id),row=await db.get('SELECT phase,node_id,node_type,fingerprint,version,expires_at,updated_at FROM flow_run_checkpoints WHERE job_id=? AND user_id=?',[id,user]);
 if(!row)return {available:false,reason:'No durable checkpoint is available for this execution',actions:[],receipts:[]};
 const parent=await db.get('SELECT b.status FROM flow_bulk_items i JOIN flow_bulk_runs b ON b.id=i.batch_id WHERE i.job_id=?',[id]);
 const expired=new Date(row.expires_at)<=new Date(),actions=job.status!=='failed'||parent&&['cancelled','completed'].includes(parent.status)?[]:expired?['cancel']:row.phase==='completed'?['finalize','cancel']:row.phase==='ready'?['resume','cancel']:row.phase==='in_flight'?['retry_uncertain','confirm_completed','cancel']:['cancel'];
 const receipts=await db.all('SELECT node_id,node_type,state,request_key,attempt,started_at,finished_at FROM flow_action_receipts WHERE job_id=? ORDER BY started_at,node_id',[id]);
 const decisions=await db.all('SELECT action,node_id,node_type,phase,attempt,checkpoint_version,created_at FROM flow_recovery_decisions WHERE job_id=? ORDER BY created_at DESC LIMIT 50',[id]);
 return {available:true,job_status:job.status,...row,expired,actions,receipts,decisions};
}
function output(value,depth=0){
 if(depth>12)fail('Confirmed output exceeds the nesting limit',400);
 if(value===null||typeof value==='boolean'||typeof value==='string')return value;
 if(typeof value==='number'){if(!Number.isFinite(value))fail('Confirmed output must contain finite numbers',400);return value;}
 if(Array.isArray(value))return value.map(item=>output(item,depth+1));
 if(!value||typeof value!=='object')fail('Confirmed output must be JSON',400);
 const result={};for(const [key,item] of Object.entries(value)){if(['__proto__','prototype','constructor'].includes(key)||/token|secret|password|authorization|cookie|credential|api.?key|private.?key|session|jwt/i.test(key))fail('Confirmed output contains an unsafe or private field',400);result[key]=output(item,depth+1);}return result;
}
function confirm(saved,node,value){
 const cloned=output(value);if(Buffer.byteLength(JSON.stringify(cloned))>16384)fail('Confirmed output exceeds 16 KB',400);
 if(node.type!=='http'&&(!cloned||typeof cloned!=='object'||Array.isArray(cloned)))fail('Provide the normalized provider result object',400);
 if(node.type==='airtable_create'){
  let resolved,render;try{const mapped=mappings.apply(node,{data:saved.continuation.data,outputs:new Map(saved.continuation.outputs)},engine.interpolate);resolved=mapped.node.config;render=value=>mapped.interpolate(value,saved.continuation.data);}catch{fail('Original Airtable request could not be verified',400);}
  if(cloned.base_id!==render(resolved.base_id||'').trim()||cloned.table_id!==render(resolved.table_id||'').trim())fail('Confirmed Airtable destination must match the original request',400);
  const batch=node.config?.write_mode==='batch';
  if(batch){let records;try{records=JSON.parse(render(resolved.records||'[]'));}catch{}if(!Array.isArray(records)||!Array.isArray(cloned.records)||records.length!==cloned.records.length)fail('Confirm every record in the original batch, or cancel and review partial effects',400);}
  if(batch?(!Array.isArray(cloned.records)||cloned.records.length<1||cloned.records.length>10||cloned.count!==cloned.records.length||cloned.records.some((r,i)=>!/^rec[A-Za-z0-9]{14}$/.test(r?.id)||r.index!==i)||new Set(cloned.records.map(r=>r.id)).size!==cloned.records.length):!/^rec[A-Za-z0-9]{14}$/.test(cloned.id))fail('Provide the normalized Airtable result and record IDs',400);
 }
 if(node.type==='github_issue'&&(!Number.isSafeInteger(cloned.number)||cloned.number<1||typeof cloned.url!=='string'||!cloned.url.startsWith('https://github.com/')))fail('Provide the normalized GitHub issue number and URL',400);
 if(node.type==='slack_message'&&(cloned.ok!==true||typeof cloned.channel!=='string'||typeof cloned.ts!=='string'))fail('Provide the normalized Slack channel and timestamp',400);
 if(node.type==='notion_page'&&(typeof cloned.id!=='string'||!/^[a-f0-9-]{32,36}$/i.test(cloned.id)||typeof cloned.url!=='string'))fail('Provide the normalized Notion page ID and URL',400);
 const state=saved.continuation,key=node.config?.output||outputs[node.type];
 if(!/^[A-Za-z_]\w*$/.test(key)||['__proto__','prototype','constructor'].includes(key))fail('Invalid action output field',400);
 state.data[key]=cloned;
 const referenced=saved.definition.nodes.some(item=>item.config?.field_mappings?.some(rule=>rule.source.node_id===node.id));
 if(referenced){const values=new Map(state.outputs);values.set(node.id,cloned);state.outputs=[...values];}
 if(Buffer.byteLength(JSON.stringify(state.data))>1048576||state.outputs.reduce((sum,item)=>sum+Buffer.byteLength(JSON.stringify(item[1])),0)>2097152)fail('Confirmed output exceeds execution state limits',400);
 state.events.push({nodeId:node.id,type:node.type,status:'success',at:new Date().toISOString()});state.steps++;
 state.current=saved.definition.edges.find(edge=>edge.from===node.id)?.to??null;return state;
}
async function act(user,automation,id,body={}){
 const actions=['resume','finalize','retry_uncertain','confirm_completed','cancel'];
 if(Object.keys(body).some(key=>!['action','expected_version','request_id','confirm_uncertain','output'].includes(key)))fail('Unknown recovery field',400);
 if(!actions.includes(body.action)||!Number.isInteger(body.expected_version)||body.expected_version<1||typeof body.request_id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(body.request_id))fail('Provide a recovery action, version and request_id',400);
 const digest=revision.fingerprint({action:body.action,expected_version:body.expected_version,confirm_uncertain:body.confirm_uncertain===true,...(Object.prototype.hasOwnProperty.call(body,'output')?{output:body.output}:{})});
 await owned(user,automation,id);
 return db.transaction(async tx=>{
  const prior=await tx.get('SELECT action,request_hash FROM flow_recovery_decisions WHERE job_id=? AND request_id=?',[id,body.request_id]);if(prior){if(prior.action!==body.action||prior.request_hash!==digest)fail('Request ID already used for a different decision');return {job_id:id,duplicate:true};}
  const parent=await tx.get('SELECT b.id FROM flow_bulk_items i JOIN flow_bulk_runs b ON b.id=i.batch_id AND b.user_id=? WHERE i.job_id=?',[user,id]);
  if(parent){const batch=await tx.get('SELECT status FROM flow_bulk_runs WHERE id=? FOR UPDATE',[parent.id]);if(['cancelled','completed'].includes(batch.status))fail('This bulk run no longer accepts item recovery');}
  const job=await tx.get('SELECT * FROM jobs WHERE id=? AND user_id=? FOR UPDATE',[id,user]);
  const duplicate=await tx.get('SELECT action,request_hash FROM flow_recovery_decisions WHERE job_id=? AND request_id=?',[id,body.request_id]);
  if(duplicate){if(duplicate.action!==body.action||duplicate.request_hash!==digest)fail('Request ID already used for another decision');return {job_id:id,duplicate:true};}
  const row=await tx.get('SELECT * FROM flow_run_checkpoints WHERE job_id=? AND user_id=? FOR UPDATE',[id,user]);
  if(job?.status!=='failed'||!row)fail('Only failed checkpointed executions can be recovered');
  if(row.version!==body.expected_version)fail('Checkpoint changed. Refresh before recovering');
  job.payload=typeof job.payload==='string'?JSON.parse(job.payload):job.payload;
  if(body.action!=='cancel'&&new Date(row.expires_at)<=new Date())fail('Recovery checkpoint has expired',410);
  if(body.action==='cancel'){
   await tx.run("UPDATE flow_run_checkpoints SET phase='cancelled',checkpoint_ciphertext=NULL,version=version+1,updated_at=NOW() WHERE job_id=?",[id]);
   await tx.run("UPDATE flow_action_receipts SET state='abandoned' WHERE job_id=? AND state IN ('in_flight','retry_authorized')",[id]);
   await tx.run("UPDATE jobs SET status='cancelled',payload=(payload::jsonb-'input')::text,updated_at=? WHERE id=?",[new Date().toISOString(),id]);
  }else{
   const admission=await tx.get('SELECT id FROM flow_automations WHERE id=? AND user_id=? FOR UPDATE NOWAIT',[automation,user]);if(!admission)fail('Automation not found',404);
   await require('./flowAdmission').checkCapacity(tx,automation);
   const allowed=body.action==='resume'&&row.phase==='ready'||body.action==='finalize'&&row.phase==='completed'||['retry_uncertain','confirm_completed'].includes(body.action)&&row.phase==='in_flight';if(!allowed)fail('Recovery action does not match the checkpoint');
   if(row.phase==='in_flight'&&body.confirm_uncertain!==true)fail('Review external effects and explicitly confirm the uncertain outcome',400);
   if(body.action==='confirm_completed'){
    const saved=decrypt(job,row),node=saved.definition.nodes.find(item=>item.id===row.node_id);if(!node||!EFFECTS.has(node.type))fail('Uncertain action is invalid');
    if(!Object.prototype.hasOwnProperty.call(body,'output'))fail('Confirmed completion requires its normalized output',400);
    const state=confirm(saved,node,body.output);await store(tx,job,saved.definition,state,state.current===null?'completed':'ready');
    await tx.run("UPDATE flow_action_receipts SET state='confirmed',finished_at=NOW() WHERE job_id=? AND node_id=?",[id,node.id]);
   }else{
    await tx.run("UPDATE flow_run_checkpoints SET phase=CASE WHEN phase='in_flight' THEN 'ready' ELSE phase END,version=version+1,updated_at=NOW() WHERE job_id=?",[id]);
    if(body.action==='retry_uncertain')await tx.run("UPDATE flow_action_receipts SET state='retry_authorized' WHERE job_id=? AND node_id=?",[id,row.node_id]);
   }
   await tx.run("UPDATE jobs SET status='queued',error=NULL,finished_at=NULL,locked_by=NULL,locked_at_ms=NULL,available_at_ms=?,updated_at=?,payload=((payload::jsonb-'input')||jsonb_build_object('recovery',true,'recoverable',true))::text WHERE id=?",[Date.now(),new Date().toISOString(),id]);
  }
  let failureMetadata=null;try{failureMetadata=typeof job.result==='string'?JSON.parse(job.result):job.result;}catch{}
  await tx.run('INSERT INTO flow_recovery_decisions(job_id,request_id,user_id,action,request_hash,checkpoint_version,node_id,node_type,phase,attempt,failure_metadata) VALUES(?,?,?,?,?,?,?,?,?,?,?)',[id,body.request_id,user,body.action,digest,row.version,row.node_id,row.node_type,row.phase,job.attempts,JSON.stringify(safe.safeRunResult(failureMetadata))]);
  return {job_id:id,duplicate:false};
 }).catch(error=>{if(error.code==='55P03')fail('Workflow admission is busy. Retry later',429);throw error;});
}
async function cleanup(){await db.run(`UPDATE flow_run_checkpoints c SET checkpoint_ciphertext=NULL,
 phase=CASE WHEN c.expires_at<=NOW() THEN 'expired' ELSE c.phase END FROM jobs j WHERE c.job_id=j.id AND c.checkpoint_ciphertext IS NOT NULL
 AND (j.status IN ('succeeded','cancelled') OR c.expires_at<=NOW() OR EXISTS(SELECT 1 FROM flow_bulk_items i JOIN flow_bulk_runs b ON b.id=i.batch_id WHERE i.job_id=c.job_id AND b.status IN ('cancelled','completed')))`);}
module.exports={init,install,boundary,load,inspect,act,cleanup,requestKey,confirmedContinuation:confirm};
