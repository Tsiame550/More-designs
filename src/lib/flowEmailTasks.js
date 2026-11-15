'use strict';
// One ready-made email-to-task automation per account. Page/cursor/task receipts commit atomically.
const crypto=require('crypto'),db=require('./db'),gmail=require('./flowGmail'),template=require('../../js/email-task-template'),revision=require('./flowRevision');
const error=(message,status=400)=>Object.assign(Error(message),{status});
const id=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(value),history=value=>typeof value==='string'&&/^\d{1,30}$/.test(value);
async function init(database=db){await gmail.init(database);await database.exec(`CREATE TABLE IF NOT EXISTS flow_email_task_automations(
 id TEXT PRIMARY KEY,user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,config JSONB NOT NULL,config_hash TEXT NOT NULL,
 enabled BOOLEAN NOT NULL DEFAULT FALSE,version INTEGER NOT NULL DEFAULT 1,cursor_id TEXT,window_id TEXT,page_token TEXT,
 health TEXT NOT NULL DEFAULT 'paused',next_poll_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),lease_token TEXT,lease_until TIMESTAMPTZ,
 last_checked_at TIMESTAMPTZ,last_success_at TIMESTAMPTZ,created_count INTEGER NOT NULL DEFAULT 0,ignored_count INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS flow_email_task_previews(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 generation TEXT NOT NULL,config_hash TEXT NOT NULL,activated_id TEXT,expires_at TIMESTAMPTZ NOT NULL);
 CREATE TABLE IF NOT EXISTS flow_email_tasks(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 automation_id TEXT NOT NULL,account_key TEXT NOT NULL,message_id TEXT NOT NULL,thread_id TEXT NOT NULL,source_email TEXT NOT NULL,
 title TEXT NOT NULL,sender TEXT NOT NULL,list_name TEXT NOT NULL,state TEXT NOT NULL DEFAULT 'open' CHECK(state IN ('open','done')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
 CREATE INDEX IF NOT EXISTS idx_email_tasks_owner ON flow_email_tasks(user_id,created_at DESC);
 CREATE TABLE IF NOT EXISTS flow_email_task_receipts(automation_id TEXT NOT NULL REFERENCES flow_email_task_automations(id) ON DELETE CASCADE,
 account_key TEXT NOT NULL,message_id TEXT NOT NULL,PRIMARY KEY(automation_id,account_key,message_id));
 CREATE TABLE IF NOT EXISTS flow_email_task_monthly(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,month TEXT NOT NULL,count INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(user_id,month));
 CREATE TABLE IF NOT EXISTS flow_email_task_events(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 automation_id TEXT NOT NULL,code TEXT NOT NULL,task_id TEXT,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());`);}
async function event(tx,user,automation,code,task=null){await tx.run('INSERT INTO flow_email_task_events(id,user_id,automation_id,code,task_id) VALUES(?,?,?,?,?)',[crypto.randomUUID(),user,automation,code,task]);}
async function status(user){
 const automation=await db.get(`SELECT id,config,enabled,version,health,last_checked_at,last_success_at,created_count,ignored_count FROM flow_email_task_automations WHERE user_id=?`,[user]);
 const usage=await db.get(`SELECT
  (SELECT COUNT(*)::int FROM flow_email_tasks WHERE user_id=? AND state='open') AS open_tasks,
  (SELECT COUNT(*)::int FROM flow_email_tasks WHERE user_id=? AND state='done') AS completed_tasks,
  COALESCE((SELECT count FROM flow_email_task_monthly WHERE user_id=? AND month=to_char(NOW() AT TIME ZONE 'UTC','YYYY-MM')),0) AS monthly_tasks`,[user,user,user]);
 return {connection:await gmail.status(user),automation,usage,limits:{monthly_tasks:1000,open_tasks:1000,resets_at:new Date(Date.UTC(new Date().getUTCFullYear(),new Date().getUTCMonth()+1,1)).toISOString()}};
}
async function preview(user,body){
 const config=template.config(body?.config),connection=await db.get('SELECT generation,health FROM flow_gmail_connections WHERE user_id=?',[user]);if(!connection||connection.health==='reconnect')throw error('Connect Gmail before previewing your automation.',409);
 const sample=body?.example;if(!sample||typeof sample!=='object'||Array.isArray(sample)||['from','to','subject'].some(key=>sample[key]!==undefined&&typeof sample[key]!=='string')||Buffer.byteLength(JSON.stringify(sample))>8192)throw error('Use a short example email address and subject.');
 const result=template.match(config,sample),previewId=crypto.randomUUID();await db.run('DELETE FROM flow_email_task_previews WHERE expires_at<=NOW()');
 await db.run('INSERT INTO flow_email_task_previews(id,user_id,generation,config_hash,expires_at) VALUES(?,?,?,?,?)',[previewId,user,connection.generation,revision.fingerprint(config),new Date(Date.now()+600000).toISOString()]);return {preview_id:previewId,...result,example:true};
}
async function activate(user,body,deps={}){
 const config=template.config(body?.config),configHash=revision.fingerprint(config);if(typeof body?.preview_id!=='string'||!/^[a-f0-9-]{36}$/i.test(body.preview_id))throw error('Preview an example task before turning this on.');
 const receipt=await db.get('SELECT * FROM flow_email_task_previews WHERE id=? AND user_id=?',[body.preview_id,user]);if(!receipt||receipt.config_hash!==configHash)throw error('Your choices changed. Preview the task again.',409);
 if(receipt.activated_id)return {id:receipt.activated_id,duplicate:true};
 if(new Date(receipt.expires_at)<=new Date())throw error('Your preview expired. Preview the task again.',409);
 const profile=await gmail.api(user,'/profile',[['fields','historyId']],deps,receipt.generation);if(!history(profile.data.historyId))throw error('Gmail could not confirm where new emails start. Try again.',503);
 return db.transaction(async tx=>{
  await tx.get('SELECT generation FROM flow_gmail_owners WHERE user_id=? FOR UPDATE',[user]);const connection=await tx.get('SELECT generation FROM flow_gmail_connections WHERE user_id=?',[user]);if(connection?.generation!==receipt.generation)throw error('Your Gmail connection changed. Preview the task again.',409);
  const latest=await tx.get('SELECT * FROM flow_email_task_previews WHERE id=? AND user_id=? FOR UPDATE',[body.preview_id,user]);if(latest?.activated_id)return {id:latest.activated_id,duplicate:true};if(!latest||new Date(latest.expires_at)<=new Date())throw error('Preview the task again.',409);
  const old=await tx.get('SELECT * FROM flow_email_task_automations WHERE user_id=? FOR UPDATE',[user]);if(old?.health==='history_expired'&&body.restart_from_now!==true)throw error('Review Gmail for missed messages, then confirm starting with new emails.',409);
  const automation=old?.id||crypto.randomUUID(),cursor=old?.config_hash===configHash&&old.cursor_id&&body.restart_from_now!==true?old.cursor_id:profile.data.historyId;
  await tx.run(`INSERT INTO flow_email_task_automations(id,user_id,config,config_hash,enabled,cursor_id,health) VALUES(?,?,?,?,TRUE,?,'watching')
   ON CONFLICT(user_id) DO UPDATE SET config=EXCLUDED.config,config_hash=EXCLUDED.config_hash,enabled=TRUE,cursor_id=EXCLUDED.cursor_id,
   window_id=NULL,page_token=NULL,lease_token=NULL,lease_until=NULL,health='watching',next_poll_at=NOW(),version=flow_email_task_automations.version+1`,[automation,user,JSON.stringify(config),configHash,cursor]);
  await tx.run('UPDATE flow_email_task_previews SET activated_id=? WHERE id=?',[automation,body.preview_id]);await event(tx,user,automation,'turned_on');return {id:automation,duplicate:false};
 });
}
async function pause(user){await db.transaction(async tx=>{const row=await tx.get('SELECT id FROM flow_email_task_automations WHERE user_id=? FOR UPDATE',[user]);if(!row)throw error('Set up the email automation first.',404);await tx.run("UPDATE flow_email_task_automations SET enabled=FALSE,health='paused',lease_token=NULL,lease_until=NULL,version=version+1 WHERE user_id=?",[user]);await event(tx,user,row.id,'paused');});return {paused:true};}
function decode(value){return String(value||'').replace(/(\?=)\s+(=\?)/g,'$1$2').replace(/=\?([^?]{1,40})\?([bq])\?([^?]{0,2000})\?=/gi,(whole,charset,encoding,text)=>{try{let bytes;if(encoding.toLowerCase()==='b')bytes=Buffer.from(text,'base64');else{const raw=text.replace(/_/g,' ');bytes=Buffer.from([...raw.matchAll(/=([a-f0-9]{2})|([^=])/gi)].map(match=>match[1]?parseInt(match[1],16):match[2].charCodeAt(0)));}return new TextDecoder(charset).decode(bytes);}catch{return whole;}});}
async function claim(){return db.transaction(async tx=>{
 const row=await tx.get(`SELECT a.*,c.generation,c.email FROM flow_email_task_automations a JOIN flow_gmail_connections c ON c.user_id=a.user_id
  WHERE a.enabled AND a.next_poll_at<=NOW() AND (a.lease_until IS NULL OR a.lease_until<=NOW()) ORDER BY a.next_poll_at FOR UPDATE OF a SKIP LOCKED LIMIT 1`);if(!row)return null;
 const token=crypto.randomUUID();await tx.run("UPDATE flow_email_task_automations SET lease_token=?,lease_until=NOW()+INTERVAL '90 seconds' WHERE id=?",[token,row.id]);return {...row,lease_token:token,account_key:crypto.createHash('sha256').update(row.email).digest('hex')};
 });}
async function read(work,deps){
 let end=work.window_id;if(!end){const profile=await gmail.api(work.user_id,'/profile',[['fields','historyId']],deps,work.generation);end=profile.data.historyId;if(!history(end))throw Object.assign(error('Gmail could not confirm recent email.',503),{gmailCode:'unavailable'});}
 if(!history(work.cursor_id)||BigInt(end)<BigInt(work.cursor_id))throw Object.assign(error('Gmail history needs a fresh start.',409),{gmailCode:'history_expired'});
 const params=[['startHistoryId',work.cursor_id],['historyTypes','messageAdded'],['labelId','INBOX'],['maxResults','25'],['fields','history(id,messagesAdded(message(id))),nextPageToken,historyId']];if(work.page_token)params.push(['pageToken',work.page_token]);
 let page;try{page=(await gmail.api(work.user_id,'/history',params,deps,work.generation)).data;}catch(err){if(err.gmailCode==='not_found')err.gmailCode='history_expired';if(err.gmailCode==='invalid_request'&&work.page_token)err.gmailCode='page_expired';throw err;}
 const entries=page.history??[];if(!Array.isArray(entries)||entries.length>25||page.nextPageToken!==undefined&&(typeof page.nextPageToken!=='string'||page.nextPageToken.length>2048||/[\u0000-\u0020\u007f]/.test(page.nextPageToken)))throw error('Unexpected Gmail page.',503);
 const ids=new Set();for(const entry of entries){if(!history(entry.id)||!Array.isArray(entry.messagesAdded||[])||(entry.messagesAdded||[]).length>1000)throw error('Unexpected Gmail history.',503);if(BigInt(entry.id)<=BigInt(work.cursor_id)||BigInt(entry.id)>BigInt(end))continue;for(const added of entry.messagesAdded||[]){if(!id(added.message?.id))throw error('Unexpected Gmail message.',503);ids.add(added.message.id);if(ids.size>1000)throw error('Gmail page exceeds the supported size.',503);}}
 const pending=[];for(const messageId of ids)if(!await db.get('SELECT message_id FROM flow_email_task_receipts WHERE automation_id=? AND account_key=? AND message_id=?',[work.id,work.account_key,messageId]))pending.push(messageId);
 const messages=[];for(const messageId of pending.slice(0,5)){
  let data;try{data=(await gmail.api(work.user_id,'/messages/'+messageId,[['format','metadata'],['metadataHeaders','Subject'],['metadataHeaders','From'],['metadataHeaders','To'],['fields','id,threadId,labelIds,payload(headers)']],deps,work.generation)).data;}catch(err){if(err.gmailCode==='not_found'){messages.push({messageId,skip:true});continue;}throw err;}
  if(data.id!==messageId||!id(data.threadId)||!Array.isArray(data.labelIds)||!Array.isArray(data.payload?.headers)||data.payload.headers.length>100)throw error('Gmail returned unexpected email details.',503);
  const headers={};for(const header of data.payload.headers){const name=String(header.name).toLowerCase();if(['from','to','subject'].includes(name)&&typeof header.value==='string'&&header.value.length<=4000)headers[name]=decode(header.value);}
  const match=template.match(work.config,{from:headers.from,to:headers.to,subject:headers.subject});messages.push({messageId,threadId:data.threadId,...match,skip:!data.labelIds.includes('INBOX')||data.labelIds.includes('TRASH')||data.labelIds.includes('SPAM')||!match.matches});
 }
 return {messages,end,next:page.nextPageToken||null,partial:pending.length>5};
}
async function commit(work,page){return db.transaction(async tx=>{
 const row=await tx.get('SELECT * FROM flow_email_task_automations WHERE id=? FOR UPDATE',[work.id]),connection=await tx.get('SELECT generation FROM flow_gmail_connections WHERE user_id=?',[work.user_id]);
 if(!row?.enabled||row.version!==work.version||row.lease_token!==work.lease_token||new Date(row.lease_until)<=new Date()||connection?.generation!==work.generation)return;
 let created=0,ignored=0,blocked=null;
 const month=new Date().toISOString().slice(0,7);await tx.run('INSERT INTO flow_email_task_monthly(user_id,month) VALUES(?,?) ON CONFLICT DO NOTHING',[work.user_id,month]);
 const usage=await tx.get('SELECT count FROM flow_email_task_monthly WHERE user_id=? AND month=? FOR UPDATE',[work.user_id,month]);const open=await tx.get("SELECT COUNT(*)::int AS count FROM flow_email_tasks WHERE user_id=? AND state='open'",[work.user_id]);
 for(const message of page.messages){
  if(await tx.get('SELECT message_id FROM flow_email_task_receipts WHERE automation_id=? AND account_key=? AND message_id=?',[work.id,work.account_key,message.messageId]))continue;
  if(!message.skip&&(usage.count+created>=1000||open.count+created>=1000)){blocked=usage.count+created>=1000?'monthly_limit':'task_list_full';break;}
  if(!message.skip){const task=crypto.randomUUID();await tx.run(`INSERT INTO flow_email_tasks(id,user_id,automation_id,account_key,message_id,thread_id,source_email,title,sender,list_name) VALUES(?,?,?,?,?,?,?,?,?,?)`,[task,work.user_id,work.id,work.account_key,message.messageId,message.threadId,work.email,message.title,message.sender,message.list_name]);await event(tx,work.user_id,work.id,'task_created',task);created++;}else ignored++;
  await tx.run('INSERT INTO flow_email_task_receipts(automation_id,account_key,message_id) VALUES(?,?,?)',[work.id,work.account_key,message.messageId]);
 }
 const partial=page.partial||blocked,continuing=partial||!!page.next,health=blocked||(continuing?'catching_up':'watching');
 await tx.run('UPDATE flow_email_task_monthly SET count=count+? WHERE user_id=? AND month=?',[created,work.user_id,month]);
 await tx.run(`UPDATE flow_email_task_automations SET cursor_id=?,window_id=?,page_token=?,health=?,last_checked_at=NOW(),last_success_at=NOW(),
  created_count=created_count+?,ignored_count=ignored_count+?,lease_token=NULL,lease_until=NULL,next_poll_at=NOW()+(? * INTERVAL '1 second') WHERE id=?`,[continuing?row.cursor_id:page.end,continuing?page.end:null,partial?row.page_token:page.next,health,created,ignored,continuing&&!blocked?1:60,work.id]);
 if(blocked&&row.health!==blocked)await event(tx,work.user_id,work.id,blocked);
 });}
async function failed(work,err){const code=['reconnect','not_connected','changed','rate_limited','history_expired','page_expired'].includes(err.gmailCode)?err.gmailCode:'unavailable';
 await db.transaction(async tx=>{const row=await tx.get('SELECT health FROM flow_email_task_automations WHERE id=? AND lease_token=? FOR UPDATE',[work.id,work.lease_token]);if(!row)return;
 await tx.run(`UPDATE flow_email_task_automations SET page_token=CASE WHEN ?='page_expired' THEN NULL ELSE page_token END,enabled=CASE WHEN ?='history_expired' THEN FALSE ELSE enabled END,health=?,lease_token=NULL,lease_until=NULL,last_checked_at=NOW(),next_poll_at=NOW()+(? * INTERVAL '1 second') WHERE id=?`,[code,code,code,Math.max(60,Math.min(3600,err.delay||60)),work.id]);if(row.health!==code)await event(tx,work.user_id,work.id,code);});}
async function pollDue(limit=3,deps={}){for(let i=0;i<limit;i++){if(deps.shouldStop?.())break;const work=await claim();if(!work)break;try{await commit(work,await read(work,deps));}catch(err){await failed(work,err);}}}
async function tasks(user,input={}){
 const state=input.state||'open';if(!['open','done','all'].includes(state))throw error('Choose open or completed tasks.');let cursor=null;
 if(input.cursor)try{if(typeof input.cursor!=='string'||input.cursor.length>512)throw Error();cursor=JSON.parse(Buffer.from(input.cursor,'base64url').toString());if(typeof cursor.at!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(cursor.at)||typeof cursor.id!=='string'||!/^[a-f0-9-]{36}$/i.test(cursor.id))throw Error();}catch{throw error('Refresh your task list and try again.');}
 const params=[user];if(state!=='all')params.push(state);if(cursor)params.push(cursor.at,cursor.id);
 const rows=await db.all(`SELECT id,title,sender,list_name,state,source_email,thread_id,created_at,to_char(created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS sort_at FROM flow_email_tasks WHERE user_id=? ${state==='all'?'':'AND state=?'} ${cursor?'AND (created_at,id)<(?::timestamptz,?)':''} ORDER BY created_at DESC,id DESC LIMIT 51`,params);
 const visible=rows.slice(0,50),last=visible.at(-1);return {tasks:visible.map(({thread_id,source_email,sort_at,...row})=>({...row,email_url:'https://mail.google.com/mail/?authuser='+encodeURIComponent(source_email)+'#all/'+encodeURIComponent(thread_id)})),next_cursor:rows.length>50?Buffer.from(JSON.stringify({at:last.sort_at,id:last.id})).toString('base64url'):null};
}
async function updateTask(user,task,state){
 if(!['open','done'].includes(state))throw error('Choose open or completed.');
 return db.transaction(async tx=>{
  // Serialize reopening against worker admission so neither can exceed open capacity.
  await tx.get('SELECT id FROM flow_email_task_automations WHERE user_id=? FOR UPDATE',[user]);
  const row=await tx.get('SELECT id,state FROM flow_email_tasks WHERE id=? AND user_id=? FOR UPDATE',[task,user]);
  if(!row)throw error('Task not found.',404);
  if(row.state===state)return {id:row.id};
  if(state==='open'){
   const open=await tx.get("SELECT COUNT(*)::int AS count FROM flow_email_tasks WHERE user_id=? AND state='open'",[user]);
   if(open.count>=1000)throw error('Your task inbox has 1,000 open tasks. Complete or delete another task before reopening this one.',409);
  }
  await tx.run('UPDATE flow_email_tasks SET state=?,updated_at=NOW() WHERE id=? AND user_id=?',[state,task,user]);
  return {id:row.id};
 });
}
async function deleteTask(user,task){const row=await db.get('DELETE FROM flow_email_tasks WHERE id=? AND user_id=? RETURNING id',[task,user]);if(!row)throw error('Task not found.',404);return row;}
async function activity(user){return {events:await db.all(`SELECT e.id,e.code,e.created_at,e.task_id,t.title FROM flow_email_task_events e LEFT JOIN flow_email_tasks t ON t.id=e.task_id AND t.user_id=e.user_id WHERE e.user_id=? ORDER BY e.created_at DESC,e.id DESC LIMIT 30`,[user])};}
module.exports={init,status,preview,activate,pause,pollDue,tasks,updateTask,deleteTask,activity,decode};
