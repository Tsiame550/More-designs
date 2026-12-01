'use strict';
// Durable, sequential bulk runs. Item/job linkage is committed with admission.
const crypto=require('crypto');
const db=require('./db');
const engine=require('../../js/flow-engine');
const revision=require('./flowRevision');
const iteration=require('../../js/flow-iteration');
const fail=(message,status=400)=>{const error=Error(message);error.status=status;throw error;};
const key=value=>typeof value==='string'&&/^[A-Za-z0-9_.:-]{1,100}$/.test(value);
const hash=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
async function init(database=db){
 await require('./flowProviderLimits').init(database);
 await database.exec(`CREATE TABLE IF NOT EXISTS flow_bulk_runs (
  id TEXT PRIMARY KEY, automation_id TEXT NOT NULL REFERENCES flow_automations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, request_key TEXT NOT NULL,
  request_hash TEXT NOT NULL, definition JSONB NOT NULL, fingerprint TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('active','paused','completed','cancelled')),
  sealed BOOLEAN NOT NULL DEFAULT FALSE, item_count INTEGER NOT NULL DEFAULT 0,
  input_bytes INTEGER NOT NULL DEFAULT 0, interval_ms INTEGER NOT NULL,
  next_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW()+INTERVAL '7 days',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(automation_id,request_key));
 CREATE TABLE IF NOT EXISTS flow_bulk_items (
  batch_id TEXT NOT NULL REFERENCES flow_bulk_runs(id) ON DELETE CASCADE, position INTEGER NOT NULL,
  input JSONB, failure_acknowledged BOOLEAN NOT NULL DEFAULT FALSE, job_id TEXT REFERENCES jobs(id) ON DELETE RESTRICT,
  PRIMARY KEY(batch_id,position), UNIQUE(job_id));
 CREATE TABLE IF NOT EXISTS flow_bulk_pages (
  batch_id TEXT NOT NULL REFERENCES flow_bulk_runs(id) ON DELETE CASCADE,
  page_key TEXT NOT NULL, request_hash TEXT NOT NULL, PRIMARY KEY(batch_id,page_key));
 CREATE INDEX IF NOT EXISTS idx_flow_bulk_due ON flow_bulk_runs(next_at) WHERE status='active';`);
 await database.exec(`ALTER TABLE flow_bulk_runs ADD COLUMN IF NOT EXISTS iteration JSONB NOT NULL DEFAULT '{"paths":[],"group_size":1}'::jsonb;
 ALTER TABLE flow_bulk_runs ADD COLUMN IF NOT EXISTS root_count INTEGER NOT NULL DEFAULT 0;
 ALTER TABLE flow_bulk_runs ADD COLUMN IF NOT EXISTS leaf_count INTEGER NOT NULL DEFAULT 0;
 ALTER TABLE flow_bulk_runs ADD COLUMN IF NOT EXISTS skipped_count INTEGER NOT NULL DEFAULT 0;
 ALTER TABLE flow_bulk_items ADD COLUMN IF NOT EXISTS iteration_paths JSONB;
 ALTER TABLE flow_bulk_items ADD COLUMN IF NOT EXISTS origin_page TEXT;`);
 await require('./flowBulkSources').init(database);
}
function validatePage(body){
 if(!body||!key(body.page_key)||!Array.isArray(body.items)||body.items.length>100||
  body.items.some(item=>!item||typeof item!=='object'||Array.isArray(item)))fail('Provide a page_key and up to 100 JSON object items');
 if(body.sealed!==undefined&&typeof body.sealed!=='boolean')fail('sealed must be boolean');
 if(Buffer.byteLength(JSON.stringify(body.items))>262144||body.items.some(item=>Buffer.byteLength(JSON.stringify(item))>32768))fail('Page exceeds 256 KB or an item exceeds 32 KB');
}
async function owned(tx,user,automation,id){
 const row=await tx.get('SELECT * FROM flow_bulk_runs WHERE id=? AND automation_id=? AND user_id=? FOR UPDATE',[id,automation,user]);
 if(!row)fail('Bulk run not found',404);return row;
}
async function addPage(tx,row,body){
 const digest=hash({items:body.items,sealed:body.sealed===true});
 const prior=await tx.get('SELECT request_hash FROM flow_bulk_pages WHERE batch_id=? AND page_key=?',[row.id,body.page_key]);
 if(prior){if(prior.request_hash!==digest)fail('Page key already used for different items',409);return;}
 if(row.status!=='active'||row.sealed||new Date(row.expires_at)<=new Date())fail('Bulk run no longer accepts pages',409);
 const expanded=iteration.expand(body.items,row.iteration);
 const size=Buffer.byteLength(JSON.stringify(expanded.items));
 if(Number(row.root_count||0)+expanded.roots>1000||Number(row.leaf_count||row.item_count||0)+expanded.leaves>1000)fail('Bulk run exceeds 1000 roots or leaf items');
 if(row.item_count+expanded.items.length>1000||row.input_bytes+size>2097152)fail('Bulk run exceeds 1000 items or 2 MB');
 for(let i=0;i<expanded.items.length;i++)await tx.run('INSERT INTO flow_bulk_items(batch_id,position,input,iteration_paths,origin_page) VALUES(?,?,?,?,?)',[row.id,row.item_count+i,JSON.stringify(expanded.items[i]),JSON.stringify(expanded.lineage[i]),body.page_key]);
 await tx.run('INSERT INTO flow_bulk_pages(batch_id,page_key,request_hash) VALUES(?,?,?)',[row.id,body.page_key,digest]);
 await tx.run('UPDATE flow_bulk_runs SET item_count=item_count+?, input_bytes=input_bytes+?, sealed=?,root_count=root_count+?,leaf_count=leaf_count+?,skipped_count=skipped_count+? WHERE id=?',[expanded.items.length,size,body.sealed===true,expanded.roots,expanded.leaves,expanded.skipped,row.id]);
}
async function create(user,automation,body){
 if(body?.source){if(body.items!==undefined&&(!Array.isArray(body.items)||body.items.length)||body.sealed===true)fail('Provider imports require empty items and unsealed intake');body={...body,source:require('./flowBulkSources').validate(body.source),items:[],sealed:false};}
 const loop=iteration.config(body?.iteration);
 validatePage(body);if(!key(body.request_key))fail('A request_key is required');
 const interval=body.interval_ms??1000;
 if(!Number.isInteger(interval)||interval<1000||interval>60000)fail('Item interval must be 1000–60000 ms');
 return db.transaction(async tx=>{
  const source=await tx.get('SELECT * FROM flow_automations WHERE id=? AND user_id=? FOR UPDATE',[automation,user]);
  if(!source)fail('Automation not found',404);
  const digest=hash({items:body.items,sealed:body.sealed===true,interval,page_key:body.page_key,...(body.source?{source:body.source}:{}),...(body.iteration?{iteration:loop}:{})});
  const old=await tx.get('SELECT id,request_hash FROM flow_bulk_runs WHERE automation_id=? AND request_key=?',[automation,body.request_key]);
  if(old){if(old.request_hash!==digest)fail('Request key already used for different input',409);return {id:old.id,duplicate:true};}
  // Serialize the account bound across different workflows, after the workflow lock.
  await tx.get('SELECT id FROM users WHERE id=? FOR UPDATE',[user]);
  const count=await tx.get("SELECT COUNT(*)::int AS count FROM flow_bulk_runs WHERE user_id=? AND status IN ('active','paused')",[user]);
  if(count.count>=5)fail('Finish or cancel an existing bulk run first',429);
  engine.validate(source.definition);const fingerprint=revision.fingerprint(source.definition);
  if(body.definition_fingerprint!==fingerprint)fail('Published workflow changed. Refresh before starting bulk execution',409);
  const id=crypto.randomUUID();
  await tx.run(`INSERT INTO flow_bulk_runs(id,automation_id,user_id,request_key,request_hash,definition,fingerprint,status,interval_ms)
   VALUES(?,?,?,?,?,?,?,'active',?)`,[id,automation,user,body.request_key,digest,JSON.stringify(source.definition),fingerprint,interval]);
  if(body.iteration)await tx.run('UPDATE flow_bulk_runs SET iteration=? WHERE id=?',[JSON.stringify(loop),id]);
  if(body.source)await require('./flowBulkSources').attach(tx,user,id,body.source);
  await addPage(tx,await owned(tx,user,automation,id),body);return {id,duplicate:false};
 });
}
async function append(user,automation,id,body){validatePage(body);await db.transaction(async tx=>{const row=await owned(tx,user,automation,id);if(body.iteration!==undefined)fail('Iteration is fixed when the bulk run is created',409);if(await tx.get('SELECT batch_id FROM flow_bulk_sources WHERE batch_id=?',[id]))fail('Provider bulk runs do not accept manual pages',409);await addPage(tx,row,body);});return {id};}
async function control(user,automation,id,action,acknowledge=false){
 if(!['pause','resume','cancel','skip_failed'].includes(action))fail('Unknown bulk action');
 await db.transaction(async tx=>{
  const row=await owned(tx,user,automation,id);
  if(['cancelled','completed'].includes(row.status))fail('Bulk run is already terminal',409);
  if(action==='skip_failed'&&acknowledge!==true)fail('Explicitly acknowledge that failed items may already have external effects');
  if(action==='resume'||action==='skip_failed'){
   if(new Date(row.expires_at)<=new Date())fail('Bulk inputs have expired',410);
   // Resume starts only never-admitted items; failed/uncertain jobs remain immutable.
   const failed=await tx.get(`SELECT COUNT(*)::int AS count FROM flow_bulk_items i JOIN jobs j ON j.id=i.job_id
    WHERE i.batch_id=? AND NOT i.failure_acknowledged AND j.status IN ('failed','cancelled')`,[id]);
   if(failed.count&&action!=='skip_failed')fail('Review failed items and use acknowledged continuation to start only remaining items',409);
  }
  if(action==='skip_failed')await tx.run("UPDATE flow_bulk_items SET failure_acknowledged=TRUE WHERE batch_id=? AND job_id IN (SELECT id FROM jobs WHERE status IN ('failed','cancelled'))",[id]);
  await tx.run('UPDATE flow_bulk_sources SET lease_token=NULL,lease_until=NULL WHERE batch_id=?',[id]);
  const state=action==='cancel'?'cancelled':action==='pause'?'paused':'active';
  await tx.run('UPDATE flow_bulk_runs SET status=? WHERE id=?',[state,id]);
  if(action==='cancel'){
   await tx.run("UPDATE flow_bulk_sources SET page_offset=NULL,health='cancelled' WHERE batch_id=?",[id]);
   // A running provider action may already have taken effect. Let it finish.
   await tx.run(`UPDATE jobs SET status='cancelled',payload=jsonb_build_object('automationId',payload::jsonb->>'automationId')::text,
    finished_at=?,updated_at=? WHERE status IN ('queued','waiting') AND id IN (SELECT job_id FROM flow_bulk_items WHERE batch_id=?)`,[new Date().toISOString(),new Date().toISOString(),id]);
   await tx.run("UPDATE flow_pauses SET state=CASE WHEN state='pending' THEN 'cancelled' ELSE state END,checkpoint_ciphertext=NULL,resolved_at=COALESCE(resolved_at,NOW()) WHERE job_id IN (SELECT job_id FROM flow_bulk_items WHERE batch_id=?)",[id]);
   await tx.run("UPDATE flow_run_checkpoints SET checkpoint_ciphertext=NULL,phase='cancelled',version=version+1 WHERE job_id IN (SELECT job_id FROM flow_bulk_items WHERE batch_id=?)",[id]);
   await tx.run('UPDATE flow_bulk_items SET input=NULL WHERE batch_id=?',[id]);
  }
 });return {id};
}
async function list(user,automation){
 const owner=await db.get('SELECT id FROM flow_automations WHERE id=? AND user_id=?',[automation,user]);if(!owner)fail('Automation not found',404);
 const rows=await db.all(`SELECT id,status,sealed,item_count,interval_ms,created_at,expires_at,iteration,root_count,leaf_count,skipped_count FROM flow_bulk_runs WHERE user_id=? AND automation_id=? ORDER BY created_at DESC LIMIT 20`,[user,automation]);
 for(const row of rows){
  row.source=await txlessSource(row.id);
  row.items=await db.all(`SELECT i.position,i.job_id,i.failure_acknowledged,i.iteration_paths,i.origin_page,COALESCE(j.status,CASE WHEN b.status='cancelled' THEN 'cancelled' ELSE 'pending' END) AS status
   FROM flow_bulk_items i JOIN flow_bulk_runs b ON b.id=i.batch_id LEFT JOIN jobs j ON j.id=i.job_id WHERE i.batch_id=? ORDER BY i.position`,[row.id]);
  row.progress={};for(const item of row.items)row.progress[item.status]=(row.progress[item.status]||0)+1;
 }
 return {batches:rows};
}
async function txlessSource(id){return db.get('SELECT provider,health,pages,records,last_success_at,next_at FROM flow_bulk_sources WHERE batch_id=?',[id]);}
async function dispatchDue(){
 // Lock order matches admission: workflow first, then batch. No open transaction while executing a provider.
 const candidates=await db.all("SELECT id,automation_id FROM flow_bulk_runs WHERE (status='active' AND next_at<=NOW()) OR (status='paused' AND expires_at<=NOW()) ORDER BY next_at LIMIT 20");
 for(const candidate of candidates)try{await db.transaction(async tx=>{
  const automation=await tx.get('SELECT * FROM flow_automations WHERE id=? FOR UPDATE',[candidate.automation_id]);if(!automation)return;
  const row=await tx.get('SELECT * FROM flow_bulk_runs WHERE id=? FOR UPDATE',[candidate.id]);
  if(!row||!['active','paused'].includes(row.status))return;
  if(new Date(row.expires_at)>new Date()&&(row.status!=='active'||new Date(row.next_at)>new Date()))return;
  if(new Date(row.expires_at)<=new Date()){
   await tx.run("UPDATE flow_bulk_runs SET status='cancelled' WHERE id=?",[row.id]);
   await tx.run("UPDATE flow_bulk_sources SET page_offset=NULL,health='cancelled',lease_token=NULL,lease_until=NULL WHERE batch_id=?",[row.id]);
   await tx.run("UPDATE jobs SET status='cancelled',payload=jsonb_build_object('automationId',payload::jsonb->>'automationId')::text,finished_at=?,updated_at=? WHERE status IN ('queued','waiting') AND id IN (SELECT job_id FROM flow_bulk_items WHERE batch_id=?)",[new Date().toISOString(),new Date().toISOString(),row.id]);
   await tx.run("UPDATE flow_pauses SET state=CASE WHEN state='pending' THEN 'cancelled' ELSE state END,checkpoint_ciphertext=NULL,resolved_at=COALESCE(resolved_at,NOW()) WHERE job_id IN (SELECT job_id FROM flow_bulk_items WHERE batch_id=?)",[row.id]);
   await tx.run("UPDATE flow_run_checkpoints SET checkpoint_ciphertext=NULL,phase='cancelled',version=version+1 WHERE job_id IN (SELECT job_id FROM flow_bulk_items WHERE batch_id=?)",[row.id]);
   await tx.run('UPDATE flow_bulk_items SET input=NULL WHERE batch_id=?',[row.id]);return;
  }
  const counts=await tx.get(`SELECT COUNT(*) FILTER(WHERE j.status IN ('queued','running','waiting'))::int AS active,
   MAX(j.finished_at) AS last_finished, COUNT(*) FILTER(WHERE j.status IN ('failed','cancelled') AND NOT i.failure_acknowledged)::int AS failed FROM flow_bulk_items i JOIN jobs j ON j.id=i.job_id WHERE i.batch_id=?`,[row.id]);
  if(counts.failed){await tx.run("UPDATE flow_bulk_runs SET status='paused' WHERE id=?",[row.id]);return;}
  if(counts.active)return;
  const next=counts.last_finished?new Date(counts.last_finished).getTime()+row.interval_ms:0;
  if(next>Date.now()){await tx.run('UPDATE flow_bulk_runs SET next_at=? WHERE id=?',[new Date(next).toISOString(),row.id]);return;}
  const item=await tx.get('SELECT * FROM flow_bulk_items WHERE batch_id=? AND job_id IS NULL ORDER BY position LIMIT 1 FOR UPDATE',[row.id]);
  if(!item){if(row.sealed)await tx.run("UPDATE flow_bulk_runs SET status='completed' WHERE id=?",[row.id]);return;}
  const job=await require('./flowAutomations').enqueueRun(automation,item.input,tx,{bulkRunId:row.id});
  await tx.run('UPDATE flow_bulk_items SET job_id=?,input=NULL WHERE batch_id=? AND position=?',[job.id,row.id,item.position]);
  await tx.run("UPDATE flow_bulk_runs SET next_at=NOW()+(? * INTERVAL '1 millisecond') WHERE id=?",[row.interval_ms,row.id]);
 });}catch(error){
  // Quota/backpressure keeps unstarted input durable; no partial item admission.
  if(error.status!==429)throw error;
  await db.run("UPDATE flow_bulk_runs SET next_at=NOW()+INTERVAL '1 minute' WHERE id=? AND status='active'",[candidate.id]);
 }
}
async function definitionFor(job){
 const row=await db.get(`SELECT b.definition,b.fingerprint FROM flow_bulk_runs b JOIN flow_bulk_items i ON i.batch_id=b.id
  WHERE i.job_id=? AND b.user_id=? AND b.automation_id=?`,[job.id,job.user_id,job.payload.automationId]);
 return row;
}
module.exports={init,create,append,control,list,dispatchDue,definitionFor,validatePage,addPage};
