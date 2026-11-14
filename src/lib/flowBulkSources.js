'use strict';
// Leased provider reads; cursor advancement, record receipts and intake commit together.
const crypto=require('crypto');
const db=require('./db');
const triggerConfig=require('../../js/flow-airtable-trigger');
const error=code=>Object.assign(Error('Airtable bulk source requires attention'),{sourceCode:code});
async function init(database=db){await database.exec(`CREATE TABLE IF NOT EXISTS flow_bulk_sources(
 batch_id TEXT PRIMARY KEY REFERENCES flow_bulk_runs(id) ON DELETE CASCADE,
 provider TEXT NOT NULL CHECK(provider='airtable'), config JSONB NOT NULL, snapshot_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 page_offset TEXT, health TEXT NOT NULL DEFAULT 'waiting', next_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 lease_token TEXT, lease_until TIMESTAMPTZ, pages INTEGER NOT NULL DEFAULT 0, records INTEGER NOT NULL DEFAULT 0,
 failures INTEGER NOT NULL DEFAULT 0, last_success_at TIMESTAMPTZ);
 CREATE TABLE IF NOT EXISTS flow_bulk_source_receipts(
 batch_id TEXT NOT NULL REFERENCES flow_bulk_sources(batch_id) ON DELETE CASCADE,
 record_id TEXT NOT NULL, PRIMARY KEY(batch_id,record_id));`);}
function validate(source){
 if(!source||source.provider!=='airtable'||Object.keys(source).some(key=>!['provider','credential_id','base_id','table_id','field_ids'].includes(key)))throw Object.assign(error('source_invalid'),{status:400});
 try{const config=triggerConfig.config({nodes:[{type:'trigger',config:{airtable_source:{credential_id:source.credential_id,
  base_id:source.base_id,table_id:source.table_id,field_ids:source.field_ids,poll_minutes:1}}}]});
  delete config.poll_minutes;return {provider:'airtable',...config};
 }catch{throw Object.assign(error('source_invalid'),{status:400});}
}
async function attach(tx,user,batch,source){
 const credential=await tx.get("SELECT id,auth_kind,scopes FROM flow_api_credentials WHERE id=? AND user_id=? AND hostname='api.airtable.com'",[source.credential_id,user]);
 if(!credential||credential.auth_kind==='airtable_oauth'&&!credential.scopes?.includes('data.records:read'))throw Object.assign(error('authorization_required'),{status:400});
 await tx.run("INSERT INTO flow_bulk_sources(batch_id,provider,config) VALUES(?,'airtable',?)",[batch,JSON.stringify(source)]);
}
async function claim(){
 return db.transaction(async tx=>{
  // Only fetch another page once previous input is admitted; bound private input buffering.
  const row=await tx.get(`SELECT s.*,b.user_id,b.automation_id FROM flow_bulk_sources s JOIN flow_bulk_runs b ON b.id=s.batch_id
   WHERE b.status='active' AND NOT b.sealed AND b.expires_at>NOW() AND s.next_at<=NOW()
   AND (s.lease_until IS NULL OR s.lease_until<=NOW())
   AND NOT EXISTS(SELECT 1 FROM flow_bulk_items i WHERE i.batch_id=b.id AND i.job_id IS NULL)
   ORDER BY s.next_at FOR UPDATE OF s SKIP LOCKED LIMIT 1`);
  if(!row)return null;const token=crypto.randomUUID();
  await tx.run("UPDATE flow_bulk_sources SET lease_token=?,lease_until=NOW()+INTERVAL '30 seconds' WHERE batch_id=?",[token,row.batch_id]);
  return {...row,lease_token:token};
 });
}
async function read(work,deps){
 const config=work.config,params=[['pageSize','25'],['returnFieldsByFieldId','true'],
  ['filterByFormula','CREATED_TIME()<=DATETIME_PARSE("'+new Date(work.snapshot_at).toISOString()+'")'],
  ...config.field_ids.map(id=>['fields[]',id])];
 if(work.page_offset)params.push(['offset',work.page_offset]);
 const data=await require('./flowAirtableTriggers').provider(work.user_id,config,'/v0/'+config.base_id+'/'+config.table_id,params,deps,262144);
 const offset=data.offset??null;
 if(!Array.isArray(data.records)||data.records.length>25||offset!==null&&(typeof offset!=='string'||!offset||offset.length>1024||/[\u0000-\u0020\u007f]/.test(offset)))throw error('invalid_response');
 if(offset&&offset===work.page_offset)throw error('pagination_stalled');
 const records=[];
 for(const row of data.records){
  if(!/^rec[A-Za-z0-9]{14}$/.test(row.id)||!Number.isFinite(Date.parse(row.createdTime))||Date.parse(row.createdTime)>new Date(work.snapshot_at).getTime()||!row.fields||typeof row.fields!=='object'||Array.isArray(row.fields))throw error('invalid_response');
  const input={airtable:{record_id:row.id,base_id:config.base_id,table_id:config.table_id,created_time:new Date(row.createdTime).toISOString(),
   fields:Object.fromEntries(Object.entries(row.fields).filter(([id])=>config.field_ids.includes(id)))}};
  if(Buffer.byteLength(JSON.stringify(input))>32768)throw error('input_too_large');records.push({id:row.id,input});
 }
 return {offset,records};
}
async function commit(work,page){
 await db.transaction(async tx=>{
  const batch=await tx.get('SELECT * FROM flow_bulk_runs WHERE id=? FOR UPDATE',[work.batch_id]);
  const source=await tx.get('SELECT * FROM flow_bulk_sources WHERE batch_id=? FOR UPDATE',[work.batch_id]);
  if(!batch||batch.status!=='active'||batch.sealed||new Date(batch.expires_at)<=new Date()||source?.lease_token!==work.lease_token||new Date(source.lease_until)<=new Date())return;
  if(source.pages>=100)throw error('source_limit');
  const records=[];
  for(const record of page.records){
   const receipt=await tx.get('SELECT record_id FROM flow_bulk_source_receipts WHERE batch_id=? AND record_id=?',[work.batch_id,record.id]);
   if(!receipt&&!records.some(item=>item.id===record.id))records.push(record);
  }
  if(batch.item_count+records.length>1000||batch.input_bytes+Buffer.byteLength(JSON.stringify(records.map(record=>record.input)))>2097152)throw error('source_limit');
  // Page identity does not expose the private provider cursor to history.
  const pageKey='provider:'+source.pages+':'+crypto.createHash('sha256').update(work.page_offset||'first').digest('hex');
  await require('./flowBulk').addPage(tx,batch,{page_key:pageKey,items:records.map(record=>record.input),sealed:!page.offset});
  for(const record of records)await tx.run('INSERT INTO flow_bulk_source_receipts(batch_id,record_id) VALUES(?,?)',[work.batch_id,record.id]);
  await tx.run(`UPDATE flow_bulk_sources SET page_offset=?,health=?,pages=pages+1,records=records+?,failures=0,
   next_at=NOW()+INTERVAL '1 second',last_success_at=NOW(),lease_token=NULL,lease_until=NULL WHERE batch_id=?`,
   [page.offset,page.offset?'reading':'finished',records.length,work.batch_id]);
 });
}
async function failed(work,err){
 const code=err.sourceCode||err.triggerCode||'unavailable';
 const known=new Set(['source_invalid','authorization_required','permissions_required','rate_limited','iterator_expired','unavailable','response_too_large','pagination_stalled','invalid_response','input_too_large','source_limit']);
 const safe=known.has(code)?code:'unavailable';
 await db.transaction(async tx=>{
  const batch=await tx.get('SELECT * FROM flow_bulk_runs WHERE id=? FOR UPDATE',[work.batch_id]);
  const source=await tx.get('SELECT * FROM flow_bulk_sources WHERE batch_id=? FOR UPDATE',[work.batch_id]);
  if(!batch||batch.status!=='active'||source?.lease_token!==work.lease_token)return;
  const temporary=['rate_limited','unavailable'].includes(safe),attempts=source.failures+1;
  if(!temporary||attempts>=5)await tx.run("UPDATE flow_bulk_runs SET status='paused' WHERE id=?",[work.batch_id]);
  const delay=Math.max(1,Math.min(3600,err.delay||Math.pow(2,Math.min(attempts,6))*15));
  await tx.run(`UPDATE flow_bulk_sources SET health=?,failures=failures+1,next_at=NOW()+(? * INTERVAL '1 second'),lease_token=NULL,lease_until=NULL WHERE batch_id=?`,[safe,delay,work.batch_id]);
 });
}
async function pollDue(limit=3,deps={}){
 for(let i=0;i<limit;i++){
  if(deps.shouldStop?.())break;const work=await claim();if(!work)break;
  try{await commit(work,await read(work,deps));}catch(err){await failed(work,err);}
 }
}
async function control(user,automation,id,action){
 if(!['restart_source','finish_source'].includes(action))throw Object.assign(error('source_invalid'),{status:400});
 await db.transaction(async tx=>{
  const batch=await tx.get('SELECT * FROM flow_bulk_runs WHERE id=? AND automation_id=? AND user_id=? FOR UPDATE',[id,automation,user]);
  if(!batch)throw Object.assign(error('not_found'),{status:404});
  const source=await tx.get('SELECT batch_id FROM flow_bulk_sources WHERE batch_id=? FOR UPDATE',[id]);
  if(!source||!['active','paused'].includes(batch.status)||batch.sealed||new Date(batch.expires_at)<=new Date())throw Object.assign(error('source_invalid'),{status:409});
  const finish=action==='finish_source';
  await tx.run('UPDATE flow_bulk_runs SET sealed=? WHERE id=?',[finish,id]);
  // Keep paused: the owner can review failures before resuming admitted/unstarted work.
  await tx.run(`UPDATE flow_bulk_sources SET page_offset=NULL,health=?,failures=0,next_at=NOW(),lease_token=NULL,lease_until=NULL WHERE batch_id=?`,[finish?'finished':'waiting',id]);
 });return {id};
}
module.exports={init,validate,attach,pollDue,control};
