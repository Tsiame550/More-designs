'use strict';
/** Bounded polling, leased across workers; event admission and cursor movement are atomic. */
const crypto=require('node:crypto');
const dns=require('node:dns').promises;
const db=require('./db');
const credentials=require('./flowApiCredentials');
const {allowedUrl,isPrivate}=require('./flowHttpAction');
const {readText}=require('./flowResponse');
const {config}=require('../../js/flow-airtable-trigger');
const {fingerprint}=require('./flowRevision');
const OVERLAP_MS=300000,LAG_MS=10000;
const messages={
 authorization_required:'Reconnect the Airtable connection to resume polling.',
 permissions_required:'Allow record reading in the Airtable connection and check base access.',
 source_invalid:'Check the saved base, table and selected fields.',
 rate_limited:'Airtable rate limited polling. The saved position will be retried.',
 unavailable:'Airtable could not be reached. The saved position will be retried.',
 iterator_expired:'Airtable pagination expired. Restarting this window without duplicate jobs.',
 response_too_large:'Selected field data is too large. Reduce the fields included in this trigger.',
 backpressure:'The workflow queue or monthly allowance is full. Polling will resume without skipping this page.',
 pagination_stalled:'Airtable pagination did not progress. The saved position will be retried.'
};
function failure(code,delay=60){return Object.assign(Error(messages[code]||messages.unavailable),{triggerCode:code,delay});}
function sourceHash(value){return fingerprint({credential_id:value.credential_id,base_id:value.base_id,
 table_id:value.table_id});}
function validateDefinition(definition){try{return config(definition);}catch(err){err.status=400;throw err;}}
async function init(){
 await db.exec(`CREATE TABLE IF NOT EXISTS flow_airtable_pollers(
  automation_id TEXT PRIMARY KEY REFERENCES flow_automations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_hash TEXT NOT NULL,
  baseline_at TIMESTAMPTZ NOT NULL,
  cursor_at TIMESTAMPTZ NOT NULL,
  window_end TIMESTAMPTZ,
  page_offset TEXT,
  next_poll_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  lease_token TEXT,
  lease_until TIMESTAMPTZ,
  health TEXT NOT NULL DEFAULT 'waiting',
  last_error TEXT,
  last_polled_at TIMESTAMPTZ,
  last_success_at TIMESTAMPTZ,
  delivered BIGINT NOT NULL DEFAULT 0
 );
 CREATE INDEX IF NOT EXISTS idx_flow_airtable_polls_due ON flow_airtable_pollers(next_poll_at);
 CREATE TABLE IF NOT EXISTS flow_airtable_receipts(
  automation_id TEXT NOT NULL REFERENCES flow_automations(id) ON DELETE CASCADE,
  event_key TEXT NOT NULL,
  record_created_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY(automation_id,event_key)
 );
 CREATE INDEX IF NOT EXISTS idx_flow_airtable_receipts_prune ON flow_airtable_receipts(automation_id,record_created_at);`);
}
async function assertConnection(userId,value,store=db){
 const row=await store.get('SELECT id,auth_kind,scopes FROM flow_api_credentials WHERE user_id=? AND id=? AND hostname=?',
  [userId,value.credential_id,'api.airtable.com']);
 if(!row)throw Object.assign(failure('authorization_required'),{status:400});
 if(row.auth_kind==='airtable_oauth'&&!row.scopes?.includes('data.records:read'))
  throw Object.assign(failure('permissions_required'),{status:400});
 return row;
}
async function setEnabled(id,userId,enabled){
 return db.transaction(async tx=>{
  const row=await tx.get('SELECT * FROM flow_automations WHERE id=? AND user_id=? FOR UPDATE',[id,userId]);
  if(!row)return null;
  if(row.trigger_kind!=='airtable')throw Object.assign(failure('source_invalid'),{status:409});
  if(enabled){
   const value=validateDefinition(row.definition);await assertConnection(userId,value,tx);
   const hash=sourceHash(value),previous=await tx.get('SELECT * FROM flow_airtable_pollers WHERE automation_id=? FOR UPDATE',[id]);
   if(!previous||previous.source_hash!==hash){
    await tx.run('DELETE FROM flow_airtable_receipts WHERE automation_id=?',[id]);
    await tx.run(`INSERT INTO flow_airtable_pollers(automation_id,user_id,source_hash,baseline_at,cursor_at)
      VALUES(?,?,?,NOW(),NOW()) ON CONFLICT(automation_id) DO UPDATE SET source_hash=EXCLUDED.source_hash,
      baseline_at=EXCLUDED.baseline_at,cursor_at=EXCLUDED.cursor_at,window_end=NULL,page_offset=NULL,
      next_poll_at=NOW(),lease_token=NULL,lease_until=NULL,health='waiting',last_error=NULL,
      last_polled_at=NULL,last_success_at=NULL,delivered=0`,[id,userId,hash]);
   }else if(!row.enabled){
    await tx.run("UPDATE flow_airtable_pollers SET next_poll_at=NOW(),lease_token=NULL,lease_until=NULL WHERE automation_id=?",[id]);
   }
  }else{
   await tx.run('UPDATE flow_airtable_pollers SET lease_token=NULL,lease_until=NULL WHERE automation_id=?',[id]);
  }
  await tx.run('UPDATE flow_automations SET enabled=?,next_run_at=NULL,updated_at=NOW() WHERE id=? AND user_id=?',
   [Boolean(enabled),id,userId]);
  return tx.get('SELECT * FROM flow_automations WHERE id=? AND user_id=?',[id,userId]);
 });
}
async function provider(userId,value,path,params,deps={},limit=2*1024*1024,requireRecordReads=true){
 if(requireRecordReads)await assertConnection(userId,value);
 const url=allowedUrl('https://api.airtable.com'+path,deps.allowlist);
 for(const [key,item] of params)url.searchParams.append(key,item);
 const addresses=await (deps.lookup||dns.lookup)(url.hostname,{all:true,verbatim:true});
 if(!addresses.length||addresses.some(item=>isPrivate(item.address)))throw failure('unavailable');
 let authorization;
 try{authorization=await credentials.bearerHeader(userId,value.credential_id,'api.airtable.com',deps);}
 catch(err){throw failure(err.status===401||err.status===404?'authorization_required':'unavailable');}
 const limiter=deps.rateLimiter||require('./flowProviderLimits');
 await limiter.acquire(userId,value.base_id);
 let response;
 try{response=await (deps.fetch||fetch)(url.href,{method:'GET',headers:{authorization,accept:'application/json'},
  redirect:'error',signal:AbortSignal.timeout(8000)});}catch{throw failure('unavailable');}
 if(!response.ok){
  let data;try{data=JSON.parse(await readText(response));}catch{}
  await credentials.recordAccessOutcome(userId,value.credential_id,authorization,response.status);
  if(response.status===401)throw failure('authorization_required');
  if(response.status===403)throw failure('permissions_required');
  if(response.status===429){await limiter.cooldown(userId,value.base_id,response.headers.get('retry-after'));throw failure('rate_limited',Math.ceil(require('./flowProviderLimits').retryAfter(response.headers.get('retry-after'))/1000));}
  if(response.status===422&&data?.error?.type==='LIST_RECORDS_ITERATOR_NOT_AVAILABLE')throw failure('iterator_expired');
  throw failure([404,422].includes(response.status)?'source_invalid':'unavailable');
 }
 let data;
 try{data=JSON.parse(await readText(response,limit));}catch(err){throw failure(/size limit/.test(err.message)?'response_too_large':'unavailable');}
 await credentials.recordAccessOutcome(userId,value.credential_id,authorization,response.status);
 return data;
}
async function fields(userId,input,deps={}){
 const value=validateDefinition({nodes:[{type:'trigger',config:{airtable_source:{...input,
  field_ids:['fld00000000000000'],poll_minutes:1}}}]});
 // Schema discovery needs metadata access, not the record-read scope.
 const row=await db.get('SELECT id FROM flow_api_credentials WHERE user_id=? AND id=? AND hostname=?',[userId,value.credential_id,'api.airtable.com']);
 if(!row)return null;
 const data=await provider(userId,value,'/v0/meta/bases/'+value.base_id+'/tables',[],deps,1024*1024,false);
 const table=data.tables?.find(item=>item.id===value.table_id);
 if(!table||!Array.isArray(table.fields))throw failure('source_invalid');
 const result=table.fields.slice(0,500).filter(item=>/^fld[A-Za-z0-9]{14}$/.test(item.id)&&typeof item.name==='string')
  .map(item=>({id:item.id,name:item.name.replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,160),type:typeof item.type==='string'?item.type.slice(0,80):'unknown'}));
 return {fields:result,truncated:table.fields.length>500};
}
async function claim(){
 return db.transaction(async tx=>{
  const found=await tx.get(`SELECT a.id,a.user_id,a.definition,p.source_hash FROM flow_airtable_pollers p
    JOIN flow_automations a ON a.id=p.automation_id AND a.user_id=p.user_id
    JOIN users u ON u.id=a.user_id WHERE a.enabled=TRUE AND a.trigger_kind='airtable' AND u.suspended=0
    AND p.next_poll_at<=NOW() AND (p.lease_until IS NULL OR p.lease_until<=NOW())
    ORDER BY p.next_poll_at,a.id LIMIT 1 FOR UPDATE OF a,p SKIP LOCKED`);
  if(!found)return null;
  let value;
  try{value=validateDefinition(found.definition);if(sourceHash(value)!==found.source_hash)throw failure('source_invalid');}
  catch{
   await tx.run("UPDATE flow_airtable_pollers SET health='blocked',last_error='source_invalid',next_poll_at=NOW()+INTERVAL '5 minutes' WHERE automation_id=?",[found.id]);
   return {skip:true};
  }
  const token=crypto.randomUUID();
  const state=await tx.get(`UPDATE flow_airtable_pollers SET lease_token=?,lease_until=NOW()+INTERVAL '60 seconds'
    WHERE automation_id=? RETURNING *`,[token,found.id]);
  const start=Math.max(new Date(state.baseline_at).getTime(),new Date(state.cursor_at).getTime()-OVERLAP_MS);
  const end=state.window_end?new Date(state.window_end).getTime():Date.now()-LAG_MS;
  return {row:found,value,state,token,start,end};
 });
}
async function readPage(work,deps={}){
 const {value,state,start,end}=work;
 const formula='AND(CREATED_TIME()>=DATETIME_PARSE("'+new Date(start).toISOString()+'"),CREATED_TIME()<=DATETIME_PARSE("'+new Date(end).toISOString()+'"))';
 const params=[['pageSize','25'],['returnFieldsByFieldId','true'],['filterByFormula',formula],
  ...value.field_ids.map(id=>['fields[]',id])];
 if(state.page_offset)params.push(['offset',state.page_offset]);
 const data=await provider(work.row.user_id,value,'/v0/'+value.base_id+'/'+value.table_id,params,deps);
 const offset=data.offset??null;
 if(!Array.isArray(data.records)||data.records.length>25||offset!==null&&
  (typeof offset!=='string'||!offset||offset.length>1024||/[\u0000-\u0020\u007f]/.test(offset)))throw failure('unavailable');
 if(offset&&offset===state.page_offset)throw failure('pagination_stalled');
 const baseline=new Date(state.baseline_at).getTime();
 const records=[];
 for(const record of data.records){
  const time=typeof record.createdTime==='string'?Date.parse(record.createdTime):NaN;
  if(!/^rec[A-Za-z0-9]{14}$/.test(record.id)||!Number.isFinite(time)||
   !record.fields||typeof record.fields!=='object'||Array.isArray(record.fields)||time<start||time>end)throw failure('unavailable');
  if(time<=baseline)continue;
  const selected=Object.fromEntries(Object.entries(record.fields).filter(([id])=>value.field_ids.includes(id)));
  const input={airtable:{record_id:record.id,base_id:value.base_id,table_id:value.table_id,
   created_time:new Date(time).toISOString(),fields:selected}};
  if(Buffer.byteLength(JSON.stringify(input))>128*1024)throw failure('response_too_large');
  const eventKey=crypto.createHash('sha256').update(work.row.source_hash+':'+record.id).digest('hex');
  records.push({eventKey,time:new Date(time).toISOString(),input});
 }
 return {records,offset};
}
async function commitPage(work,page){
 return db.transaction(async tx=>{
  const automation=await tx.get('SELECT * FROM flow_automations WHERE id=? AND user_id=? FOR UPDATE',[work.row.id,work.row.user_id]);
  const state=await tx.get('SELECT * FROM flow_airtable_pollers WHERE automation_id=? FOR UPDATE',[work.row.id]);
  if(!automation?.enabled||automation.trigger_kind!=='airtable'||!state||state.lease_token!==work.token||
   new Date(state.lease_until).getTime()<=Date.now()||sourceHash(config(automation.definition))!==work.row.source_hash||
   fingerprint(automation.definition)!==fingerprint(work.row.definition))return 0;
  let delivered=0,blocked=null;
  for(const record of page.records){
   await tx.run('SAVEPOINT airtable_event');
   try{
    const receipt=await tx.get(`INSERT INTO flow_airtable_receipts(automation_id,event_key,record_created_at)
     VALUES(?,?,?) ON CONFLICT DO NOTHING RETURNING event_key`,[automation.id,record.eventKey,record.time]);
    if(receipt){
     const admission=await require('./flowAutomations').enqueueEvent(automation,record.input,'airtable:'+record.eventKey,tx);
     if(!admission.duplicate)delivered++;
    }
    await tx.run('RELEASE SAVEPOINT airtable_event');
   }catch(err){
    await tx.run('ROLLBACK TO SAVEPOINT airtable_event');await tx.run('RELEASE SAVEPOINT airtable_event');
    if(err.status!==429)throw err;
    blocked=err;break;
   }
  }
  const pending=Boolean(blocked||page.offset),offset=blocked?state.page_offset:page.offset;
  const delay=blocked?Math.min(3600,blocked.retryAfter||60)*1000:page.offset?1000:work.value.poll_minutes*60000;
  await tx.run(`UPDATE flow_airtable_pollers SET cursor_at=?,window_end=?,page_offset=?,next_poll_at=?,
    lease_token=NULL,lease_until=NULL,health=?,last_error=?,last_polled_at=NOW(),
    last_success_at=CASE WHEN ? THEN NOW() ELSE last_success_at END,delivered=delivered+?
    WHERE automation_id=?`,[pending?state.cursor_at:new Date(work.end).toISOString(),
    pending?new Date(work.end).toISOString():null,offset,new Date(Date.now()+delay).toISOString(),
    blocked?'backpressure':page.offset?'catching_up':'healthy',blocked?'backpressure':null,!blocked||delivered>0,delivered,automation.id]);
  if(!pending)await tx.run('DELETE FROM flow_airtable_receipts WHERE automation_id=? AND record_created_at<?',
   [automation.id,new Date(work.end-OVERLAP_MS).toISOString()]);
  return delivered;
 });
}
async function failed(work,err){
 const code=Object.hasOwn(messages,err.triggerCode)?err.triggerCode:err.status===429?'backpressure':'unavailable';
 const delay=code==='backpressure'?Math.min(3600,err.retryAfter||60):err.delay||60;
 await db.run(`UPDATE flow_airtable_pollers SET lease_token=NULL,lease_until=NULL,health=?,last_error=?,
   next_poll_at=?,last_polled_at=NOW(),page_offset=CASE WHEN ?='iterator_expired' THEN NULL ELSE page_offset END
   WHERE automation_id=? AND lease_token=?`,[code==='backpressure'?'backpressure':
   ['authorization_required','permissions_required','source_invalid','response_too_large'].includes(code)?'blocked':'retrying',
   code,new Date(Date.now()+delay*1000).toISOString(),code,work.row.id,work.token]);
}
async function pollDue(limit=3,deps={}){
 let delivered=0;
 for(let i=0;i<Math.min(10,Math.max(1,limit));i++){
  if(deps.shouldStop?.())break;
  const work=await claim();if(!work)break;
  if(work.skip)continue;
  try{
   if(work.end<=new Date(work.state.cursor_at).getTime()&&!work.state.window_end){
    await db.run("UPDATE flow_airtable_pollers SET lease_token=NULL,lease_until=NULL,next_poll_at=NOW()+INTERVAL '30 seconds' WHERE automation_id=? AND lease_token=?",[work.row.id,work.token]);
    continue;
   }
   const page=await readPage(work,deps);delivered+=await commitPage(work,page);
  }catch(err){await failed(work,err);}
 }
 return delivered;
}
async function status(userId,id){
 const row=await db.get('SELECT trigger_kind,enabled FROM flow_automations WHERE id=? AND user_id=?',[id,userId]);
 if(!row)return null;
 if(row.trigger_kind!=='airtable')return {kind:row.trigger_kind};
 const state=await db.get(`SELECT baseline_at,cursor_at,window_end,next_poll_at,health,last_error,
  last_polled_at,last_success_at,delivered,lease_until FROM flow_airtable_pollers WHERE automation_id=? AND user_id=?`,[id,userId]);
 return {kind:'airtable',enabled:row.enabled,status:!row.enabled?'paused':
  state?.lease_until&&new Date(state.lease_until)>new Date()?'polling':state?.health||'waiting',
  message:messages[state?.last_error]||(!row.enabled?'Enable to start or resume watching for new records.':state?.window_end?'Catching up from the saved position.':'Watching for new records.'),
  baseline_at:state?.baseline_at||null,cursor_at:state?.cursor_at||null,next_poll_at:state?.next_poll_at||null,
  last_polled_at:state?.last_polled_at||null,last_success_at:state?.last_success_at||null,
  catching_up:!!state?.window_end,delivered:Number(state?.delivered||0)};
}
module.exports={init,validateDefinition,setEnabled,fields,pollDue,status,sourceHash,provider};
