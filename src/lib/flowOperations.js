'use strict';
// Account-scoped, metadata-only incidents. Never probes providers, sends mail or replays runs.
const crypto=require('crypto'),db=require('./db'),safe=require('./flowSafeErrors');
const KINDS=['run_failed','approval_expired','connection','slack_connection','bulk_paused','trigger_attention','approval_pending','wait_overdue','worker_offline'];
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const catalogue={
 run_failed:['Execution failed','Review the safe run history and any completed external effects before deciding how to recover.','runs'],
 approval_expired:['Approval or continuation expired','Remaining work was cancelled. Review the decision deadline and earlier actions before creating a new run.','pauses'],
 connection:['API connection needs attention','Review the saved connection and its permissions. Updating incident state does not reconnect the account.','connections'],
 slack_connection:['Slack connection needs attention','Reconnect Slack or review workspace permissions before running dependent workflows.','slack'],
 bulk_paused:['Bulk processing paused','Review source health and failed item outcomes. Continue only never-started items after checking external effects.','bulk'],
 trigger_attention:['Airtable trigger needs attention','Review trigger health, selected fields, permissions and queue capacity. The saved cursor is retained.','trigger'],
 approval_pending:['Owner approval needs attention','Open Approvals & waits to review configured fields and make an authorized decision.','pauses'],
 wait_overdue:['Timed wait is overdue','Check worker availability and execution history. Do not create another run to bypass a delayed continuation.','pauses'],
 worker_offline:['Worker unavailable with queued work','Restore the background worker. Existing queued work remains durable; do not submit duplicate runs.','health']
};
async function init(database=db){await database.exec(`CREATE TABLE IF NOT EXISTS flow_operations_locks(
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE);
 CREATE TABLE IF NOT EXISTS flow_operation_incidents(
 id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL,source_id TEXT NOT NULL,source_attempt INTEGER,dedupe_key TEXT NOT NULL,event_key TEXT,
 severity TEXT NOT NULL CHECK(severity IN ('info','warning','critical')),cause TEXT NOT NULL,
 live BOOLEAN NOT NULL,source_active BOOLEAN NOT NULL DEFAULT FALSE,
 state TEXT NOT NULL DEFAULT 'open' CHECK(state IN ('open','acknowledged','resolved')),
 version INTEGER NOT NULL DEFAULT 1,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 acknowledged_at TIMESTAMPTZ,acknowledged_by TEXT,resolved_at TIMESTAMPTZ,resolved_by TEXT,resolution TEXT);
 ALTER TABLE flow_operation_incidents ADD COLUMN IF NOT EXISTS source_attempt INTEGER;
 UPDATE flow_operation_incidents i SET source_attempt=j.attempts FROM jobs j WHERE i.kind='run_failed' AND i.source_attempt IS NULL AND i.source_id=j.id AND i.user_id=j.user_id;
 CREATE INDEX IF NOT EXISTS idx_flow_operation_attempt ON flow_operation_incidents(user_id,source_id,source_attempt) WHERE kind='run_failed';
 CREATE UNIQUE INDEX IF NOT EXISTS idx_flow_operation_event ON flow_operation_incidents(user_id,event_key) WHERE event_key IS NOT NULL;
 CREATE UNIQUE INDEX IF NOT EXISTS idx_flow_operation_active ON flow_operation_incidents(user_id,dedupe_key) WHERE state<>'resolved';
 CREATE INDEX IF NOT EXISTS idx_flow_operation_owner ON flow_operation_incidents(user_id,created_at DESC,id DESC);
 CREATE TABLE IF NOT EXISTS flow_operation_workflows(
 incident_id TEXT NOT NULL REFERENCES flow_operation_incidents(id) ON DELETE CASCADE,
 automation_id TEXT NOT NULL,PRIMARY KEY(incident_id,automation_id));
 CREATE INDEX IF NOT EXISTS idx_flow_operation_workflow ON flow_operation_workflows(automation_id,incident_id);
 CREATE TABLE IF NOT EXISTS flow_operation_events(
 id TEXT PRIMARY KEY,incident_id TEXT NOT NULL REFERENCES flow_operation_incidents(id) ON DELETE CASCADE,
 action TEXT NOT NULL,actor_id TEXT,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());`);}
async function audit(tx,id,action,actor=null){await tx.run('INSERT INTO flow_operation_events(id,incident_id,action,actor_id) VALUES(?,?,?,?)',[crypto.randomUUID(),id,action,actor]);}
async function workflows(tx,user,id,ids){
 await tx.run('DELETE FROM flow_operation_workflows WHERE incident_id=?',[id]);
 if(ids.length)await tx.run(`INSERT INTO flow_operation_workflows(incident_id,automation_id)
  SELECT ?,a.id FROM flow_automations a WHERE a.user_id=? AND a.id=ANY(?::text[]) ON CONFLICT DO NOTHING`,[id,user,[...new Set(ids)]]);
}
async function observe(tx,user,observation){
 const key=observation.event_key||observation.kind+':'+observation.source_id;
 const existing=await tx.get(`SELECT * FROM flow_operation_incidents WHERE user_id=? AND
  ${observation.live?"dedupe_key=? AND state<>'resolved'":"event_key=?"} FOR UPDATE`,[user,key]);
 if(existing){
  if(existing.state==='resolved')return existing.id;
  const changed=existing.cause!==observation.cause||existing.severity!==observation.severity;
  const rank={info:0,warning:1,critical:2},escalated=existing.state==='acknowledged'&&rank[observation.severity]>rank[existing.severity];
  await tx.run('UPDATE flow_operation_incidents SET last_seen_at=NOW(),source_active=?,cause=?,severity=?,state=?,acknowledged_at=CASE WHEN ? THEN NULL ELSE acknowledged_at END,acknowledged_by=CASE WHEN ? THEN NULL ELSE acknowledged_by END,version=version+? WHERE id=?',[observation.live,observation.cause,observation.severity,escalated?'open':existing.state,escalated,escalated,changed?1:0,existing.id]);
  if(escalated)await audit(tx,existing.id,'escalated');
  if(observation.live)await workflows(tx,user,existing.id,observation.workflows);
  return existing.id;
 }
 const id=crypto.randomUUID();
 await tx.run(`INSERT INTO flow_operation_incidents(id,user_id,kind,source_id,dedupe_key,event_key,severity,cause,live,source_active,source_attempt)
  VALUES(?,?,?,?,?,?,?,?,?,?,?)`,[id,user,observation.kind,observation.source_id,key,observation.live?null:key,observation.severity,observation.cause,observation.live,observation.live,observation.source_attempt??null]);
 await workflows(tx,user,id,observation.workflows);await audit(tx,id,'created');return id;
}
const HEALTH=new Set(['reconnect_required','degraded','authorization_required','permissions_required','refresh_unavailable','rate_limited','configuration_error','backpressure','unavailable','iterator_expired','response_too_large','source_invalid','pagination_stalled','iteration_invalid','input_too_large','source_limit']);
const health=value=>HEALTH.has(value)?value:'review_required';
async function reconcile(user){
 // Commit FK checks before taking the account monitor lock. Do not lock users or workflows:
 // producers lock workflows then usage rows, so the inbox must not reverse that lock order.
 await db.run('INSERT INTO flow_operations_locks(user_id) VALUES(?) ON CONFLICT DO NOTHING',[user]);
 return db.transaction(async tx=>{
  await tx.get('SELECT user_id FROM flow_operations_locks WHERE user_id=? FOR UPDATE',[user]);
  const cutoff=new Date(Date.now()-30*86400000).toISOString().slice(0,10),coverage={historical_more:false,incomplete_kinds:[]};
  const failed=await tx.all(`SELECT j.id,j.error,j.attempts,a.id AS automation_id FROM jobs j JOIN flow_automations a ON a.id=j.payload::jsonb->>'automationId' AND a.user_id=j.user_id
   WHERE j.user_id=? AND j.type='flow.run' AND j.status='failed' AND LEFT(COALESCE(j.finished_at,j.created_at),10)>=?
   AND NOT EXISTS(SELECT 1 FROM flow_operation_incidents i WHERE i.user_id=j.user_id AND (i.event_key=('run_failed:'||j.id||CASE WHEN j.attempts>1 THEN ':'||j.attempts::text ELSE '' END) OR (i.kind='run_failed' AND i.source_id=j.id AND i.source_attempt=j.attempts)))
   ORDER BY j.created_at,j.id LIMIT 101`,[user,cutoff]);
  coverage.historical_more=failed.length>100;
  for(const row of failed.slice(0,100))await observe(tx,user,{kind:'run_failed',source_id:row.id,source_attempt:row.attempts,event_key:'run_failed:'+row.id+(row.attempts>1?':'+row.attempts:''),live:false,severity:'warning',cause:safe.genericError(row.error),workflows:[row.automation_id]});
  const expired=await tx.all(`SELECT p.id,p.automation_id FROM flow_pauses p JOIN flow_automations a ON a.id=p.automation_id AND a.user_id=p.user_id
   WHERE p.user_id=? AND p.state='expired' AND p.created_at>=?::date AND NOT EXISTS(
    SELECT 1 FROM flow_operation_incidents i WHERE i.user_id=p.user_id AND i.event_key='approval_expired:'||p.id)
   ORDER BY p.created_at,p.id LIMIT 101`,[user,cutoff]);
  coverage.historical_more=coverage.historical_more||expired.length>100;
  for(const row of expired.slice(0,100))await observe(tx,user,{kind:'approval_expired',source_id:row.id,live:false,severity:'warning',cause:'deadline_expired',workflows:[row.automation_id]});
  const scans=[
   ['connection',`WITH refs AS (
    SELECT a.id AS workflow_id,COALESCE(n->'config'->>'credential_id',n->'config'->'airtable_source'->>'credential_id') AS credential_id
    FROM flow_automations a CROSS JOIN LATERAL jsonb_array_elements(a.definition->'nodes') n WHERE a.user_id=?
    UNION SELECT b.automation_id,COALESCE(n->'config'->>'credential_id',n->'config'->'airtable_source'->>'credential_id') FROM flow_bulk_runs b CROSS JOIN LATERAL jsonb_array_elements(b.definition->'nodes') n WHERE b.user_id=? AND b.status IN ('active','paused')
    UNION SELECT b.automation_id,s.config->>'credential_id' FROM flow_bulk_sources s JOIN flow_bulk_runs b ON b.id=s.batch_id
    WHERE b.user_id=? AND b.status IN ('active','paused')
   ) SELECT CASE WHEN r.credential_id ~ '^[A-Za-z0-9-]{1,80}$' THEN r.credential_id ELSE 'invalid:'||md5(r.credential_id) END AS id,CASE WHEN r.credential_id !~ '^[A-Za-z0-9-]{1,80}$' THEN 'configuration_error' WHEN c.id IS NULL THEN 'missing' ELSE c.connection_health END AS cause,array_agg(DISTINCT r.workflow_id) AS workflows
    FROM refs r LEFT JOIN flow_api_credentials c ON c.id=r.credential_id AND c.user_id=?
    WHERE r.credential_id IS NOT NULL AND r.credential_id<>'' AND (c.id IS NULL OR c.connection_health IN ('reconnect_required','degraded'))
    GROUP BY r.credential_id,c.id,c.connection_health LIMIT 1001`,[user,user,user,user]],
   ['slack_connection',`SELECT 'slack' AS id,COALESCE(c.connection_health,'missing') AS cause,array_agg(DISTINCT a.id) AS workflows
    FROM flow_automations a CROSS JOIN LATERAL jsonb_array_elements(a.definition->'nodes') n LEFT JOIN flow_slack_connections c ON c.user_id=a.user_id
    WHERE a.user_id=? AND n->>'type'='slack_message' AND (c.user_id IS NULL OR c.connection_health IN ('degraded','reconnect_required'))
    GROUP BY c.connection_health LIMIT 1001`,[user]],
   ['bulk_paused',`SELECT b.id,COALESCE(s.health,'review_required') AS cause,ARRAY[b.automation_id] AS workflows FROM flow_bulk_runs b
    LEFT JOIN flow_bulk_sources s ON s.batch_id=b.id WHERE b.user_id=? AND b.status='paused' LIMIT 1001`,[user]],
   ['trigger_attention',`SELECT p.automation_id AS id,COALESCE(p.last_error,p.health) AS cause,ARRAY[p.automation_id] AS workflows
    FROM flow_airtable_pollers p JOIN flow_automations a ON a.id=p.automation_id AND a.user_id=p.user_id
    WHERE p.user_id=? AND a.enabled=TRUE AND (p.health IN ('blocked','backpressure') OR p.last_error IS NOT NULL) LIMIT 1001`,[user]],
   ['approval_pending',`SELECT p.id,CASE WHEN p.due_at<=NOW() THEN 'deadline_due' WHEN p.reminders>0 THEN 'reminder_due' ELSE 'decision_required' END AS cause,ARRAY[p.automation_id] AS workflows
    FROM flow_pauses p JOIN jobs j ON j.id=p.job_id JOIN flow_automations a ON a.id=p.automation_id AND a.user_id=p.user_id
    WHERE p.user_id=? AND p.kind='approval' AND p.state='pending' AND j.status='waiting' LIMIT 1001`,[user]],
   ['wait_overdue',`SELECT p.id,'timer_overdue' AS cause,ARRAY[p.automation_id] AS workflows FROM flow_pauses p JOIN jobs j ON j.id=p.job_id
    JOIN flow_automations a ON a.id=p.automation_id AND a.user_id=p.user_id
    WHERE p.user_id=? AND p.kind='wait' AND p.state='pending' AND j.status='waiting' AND p.due_at<NOW()-INTERVAL '1 minute' LIMIT 1001`,[user]],
   ['worker_offline',`SELECT a.id,'worker_offline' AS cause,ARRAY[a.id] AS workflows FROM flow_automations a WHERE a.user_id=? AND
    NOT EXISTS(SELECT 1 FROM flow_worker_heartbeats h WHERE NOT h.stopped AND h.updated_at>NOW()-INTERVAL '45 seconds') AND
    EXISTS(SELECT 1 FROM jobs j WHERE j.user_id=a.user_id AND j.type='flow.run' AND j.payload::jsonb->>'automationId'=a.id AND j.status='queued' AND j.available_at_ms<?)
    LIMIT 1001`,[user,Date.now()-60000]]
  ];
  for(const [kind,sql,params] of scans){
   const rows=await tx.all(sql,params),seen=[];
   if(rows.length>1000)coverage.incomplete_kinds.push(kind);
   for(const row of rows.slice(0,1000)){
    const cause=kind==='connection'||kind==='slack_connection'?row.cause==='missing'?'missing':health(row.cause):['approval_pending','wait_overdue','worker_offline'].includes(kind)?row.cause:health(row.cause);
    const severity=kind==='worker_offline'||['missing','reconnect_required','authorization_required'].includes(cause)?'critical':kind==='approval_pending'&&cause==='decision_required'?'info':'warning';
    seen.push(await observe(tx,user,{kind,source_id:row.id,live:true,severity,cause,workflows:row.workflows||[]}));
   }
   if(rows.length<=1000){
    const cleared=await tx.all(`UPDATE flow_operation_incidents SET source_active=FALSE,state='resolved',resolved_at=NOW(),resolution='recovered',version=version+1
     WHERE user_id=? AND kind=? AND live=TRUE AND state<>'resolved' AND NOT (id=ANY(?::text[])) RETURNING id`,[user,kind,seen]);
    for(const row of cleared)await audit(tx,row.id,'recovered');
   }
  }
  return coverage;
 });
}
function filters(input={}){
 const state=input.state??'active',kind=input.kind??'',severity=input.severity??'',automation=input.automation_id??'',limit=Number(input.limit??25);
 if(!['active','open','acknowledged','resolved','all'].includes(state)||kind&&!KINDS.includes(kind)||severity&&!['info','warning','critical'].includes(severity)||automation&&!UUID.test(automation)||!Number.isInteger(limit)||limit<1||limit>50)fail('Invalid operations inbox filter');
 let cursor=null;if(input.cursor){try{if(typeof input.cursor!=='string'||input.cursor.length>512)throw Error();cursor=JSON.parse(Buffer.from(input.cursor,'base64url').toString());if(!UUID.test(cursor.id)||typeof cursor.at!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(cursor.at)||!Number.isFinite(Date.parse(cursor.at)))throw Error();}catch{fail('Invalid operations cursor');}}
 return {state,kind,severity,automation,limit,cursor};
}
function present(row){const entry=catalogue[row.kind]||['Operation needs review','Review the workflow state before running it again.','runs'];return {...row,title:entry[0],detail:entry[1],recovery:entry[2]};}
async function list(user,input={}){
 const filter=filters(input);if(filter.automation&&!await db.get('SELECT id FROM flow_automations WHERE id=? AND user_id=?',[filter.automation,user]))fail('Automation not found',404);
 const coverage=await reconcile(user),clauses=['i.user_id=?'],params=[user];
 if(filter.state==='active')clauses.push("i.state<>'resolved'");else if(filter.state!=='all'){clauses.push('i.state=?');params.push(filter.state);}
 for(const [field,value] of [['kind',filter.kind],['severity',filter.severity]])if(value){clauses.push('i.'+field+'=?');params.push(value);}
 if(filter.automation){clauses.push('EXISTS(SELECT 1 FROM flow_operation_workflows w WHERE w.incident_id=i.id AND w.automation_id=?)');params.push(filter.automation);}
 if(filter.cursor){clauses.push('(i.created_at,i.id)<(?::timestamptz,?)');params.push(filter.cursor.at,filter.cursor.id);}
 const rows=await db.all(`SELECT i.id,i.kind,i.source_id,i.source_attempt,i.severity,i.cause,i.live,i.source_active,i.state,i.version,i.created_at,i.last_seen_at,
  i.acknowledged_at,i.acknowledged_by,i.resolved_at,i.resolved_by,i.resolution,c.name AS connection_name,c.hostname AS connection_host,to_char(i.created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS sort_at
  FROM flow_operation_incidents i LEFT JOIN flow_api_credentials c ON i.kind='connection' AND c.id=i.source_id AND c.user_id=i.user_id WHERE ${clauses.join(' AND ')} ORDER BY i.created_at DESC,i.id DESC LIMIT ?`,[...params,filter.limit+1]);
 const more=rows.length>filter.limit,result=rows.slice(0,filter.limit),last=result.at(-1);
 for(const row of result){
  row.workflows=await db.all(`SELECT w.automation_id,a.name FROM flow_operation_workflows w LEFT JOIN flow_automations a ON a.id=w.automation_id AND a.user_id=? WHERE w.incident_id=? ORDER BY w.automation_id LIMIT 10`,[user,row.id]);
  row.affected_count=Number((await db.get('SELECT COUNT(*)::int AS count FROM flow_operation_workflows WHERE incident_id=?',[row.id])).count);
 }
 const counts=await db.all('SELECT state,COUNT(*)::int AS count FROM flow_operation_incidents WHERE user_id=? GROUP BY state',[user]);
 const next=more&&last?Buffer.from(JSON.stringify({at:last.sort_at,id:last.id})).toString('base64url'):null;
 return {incidents:result.map(({sort_at,...row})=>present(row)),next_cursor:next,counts:Object.fromEntries(counts.map(row=>[row.state,row.count])),coverage:{...coverage,lookback_days:30},checked_at:new Date().toISOString()};
}
async function detail(user,id){
 const incident=await db.get('SELECT id,kind,state,version,source_id,source_attempt FROM flow_operation_incidents WHERE id=? AND user_id=?',[id,user]);if(!incident)fail('Incident not found',404);
 const events=await db.all('SELECT id,action,actor_id,created_at FROM flow_operation_events WHERE incident_id=? ORDER BY created_at DESC,id DESC LIMIT 50',[id]);
 const workflows=await db.all(`SELECT w.automation_id,a.name FROM flow_operation_workflows w LEFT JOIN flow_automations a ON a.id=w.automation_id AND a.user_id=? WHERE w.incident_id=? ORDER BY w.automation_id LIMIT 100`,[user,id]);
 let run=null;
 if(incident.kind==='run_failed'){const row=await db.get("SELECT id,status,error,result,created_at,finished_at,attempts FROM jobs WHERE id=? AND user_id=? AND type='flow.run'",[incident.source_id,user]);if(row){let result=null;try{result=typeof row.result==='string'?JSON.parse(row.result):row.result;}catch{}run={id:row.id,status:row.status,attempts:row.attempts,error:row.error?safe.genericError(row.error):null,result:safe.safeRunResult(result),created_at:row.created_at,finished_at:row.finished_at};}}
 return {incident,events,workflows,run};
}
async function act(user,id,body={}){
 if(!['acknowledge','resolve','reopen'].includes(body.action)||!Number.isInteger(body.expected_version)||body.expected_version<1)fail('Provide an action and expected_version');
 await reconcile(user);
 return db.transaction(async tx=>{
  const row=await tx.get('SELECT * FROM flow_operation_incidents WHERE id=? AND user_id=? FOR UPDATE',[id,user]);if(!row)fail('Incident not found',404);
  const state=body.action==='acknowledge'?'acknowledged':body.action==='resolve'?'resolved':'open';
  if(row.state===state)return {id,state,version:row.version,duplicate:true};
  if(row.version!==body.expected_version)fail('Incident changed. Refresh before updating it',409);
  if(body.action==='resolve'&&row.live&&row.source_active)fail('The source condition is still active. Complete recovery before resolving it',409);
  if(body.action==='reopen'&&row.live)fail('Live conditions reopen as new incidents when they recur',409);
  if(body.action==='acknowledge'&&row.state==='resolved')fail('Reopen this reviewed incident before acknowledging it',409);
  await tx.run(`UPDATE flow_operation_incidents SET state=?,version=version+1,
   acknowledged_at=CASE WHEN ?='acknowledged' THEN NOW() ELSE acknowledged_at END,
   acknowledged_by=CASE WHEN ?='acknowledged' THEN ? ELSE acknowledged_by END,
   resolved_at=CASE WHEN ?='resolved' THEN NOW() ELSE NULL END,resolved_by=CASE WHEN ?='resolved' THEN ? ELSE NULL END,
   resolution=CASE WHEN ?='resolved' THEN 'reviewed' ELSE NULL END WHERE id=?`,[state,state,state,user,state,state,user,state,id]);
  await audit(tx,id,body.action==='acknowledge'?'acknowledged':body.action==='resolve'?'reviewed':'reopened',user);
  return {id,state,version:row.version+1,duplicate:false};
 });
}
async function checkAll(){
 const accounts=await db.all("SELECT DISTINCT user_id FROM flow_automations UNION SELECT DISTINCT user_id FROM flow_operation_incidents WHERE state<>'resolved'");
 for(const account of accounts)try{await reconcile(account.user_id);}catch{ /* Keep incident history; later scans retry without logging source data. */ }
}
module.exports={init,list,detail,act,reconcile,checkAll,filters,KINDS};
