'use strict';
/**
 * MORE Flow account-level cloud-run metering.
 * Counts NEW queued jobs exactly once at admission, not successful outcomes.
 * Does not collect payments, infer prices, or inspect job input/output data.
 */
const db=require('./db');
const {AdmissionError}=require('./flowAdmission');
const SOURCES=new Set(['manual','schedule','webhook','retry','airtable']);
const MAX_LIMIT=10000000;
function configuredLimit(raw=process.env.MORE_FLOW_MONTHLY_RUN_LIMIT){
 if(raw==null||raw==='')return null;
 const value=Number(raw);
 if(!Number.isSafeInteger(value)||value<1||value>MAX_LIMIT)
  throw Error('MORE_FLOW_MONTHLY_RUN_LIMIT must be a whole number between 1 and '+MAX_LIMIT);
 return value;
}
function monthOf(now=new Date()){
 const d=new Date(now);
 if(Number.isNaN(d.getTime()))throw Error('Invalid usage clock');
 return d.toISOString().slice(0,7);
}
function monthArg(value,now=new Date()){
 if(value==null||value==='')return monthOf(now);
 if(typeof value!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(value))
  throw Object.assign(Error('month must use YYYY-MM'),{status:400});
 const [year,month]=value.split('-').map(Number);
 const selected=year*12+month;
 const current=now.getUTCFullYear()*12+now.getUTCMonth()+1;
 if(selected>current||selected<current-11)
  throw Object.assign(Error('Month must be within the last 12 UTC months'),{status:400});
 return value;
}
function retrySeconds(month){
 const [y,m]=month.split('-').map(Number);
 return Math.max(60,Math.ceil((Date.UTC(y,m,1)-Date.now())/1000));
}
async function init(){
 configuredLimit(); // Fail clearly on an invalid opt-in policy configuration.
 await db.exec(`
  CREATE TABLE IF NOT EXISTS flow_usage_monthly (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    month TEXT NOT NULL CHECK(month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
    admitted BIGINT NOT NULL DEFAULT 0 CHECK(admitted >= 0),
    PRIMARY KEY(user_id,month)
  );
  CREATE TABLE IF NOT EXISTS flow_usage_events (
    job_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    automation_id TEXT NOT NULL,
    month TEXT NOT NULL,
    event_day DATE NOT NULL,
    source TEXT NOT NULL CHECK(source IN ('manual','schedule','webhook','retry','airtable')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE INDEX IF NOT EXISTS idx_flow_usage_events_owner_month
   ON flow_usage_events(user_id,month,created_at DESC);
 `);
 await db.exec(`ALTER TABLE flow_usage_events DROP CONSTRAINT IF EXISTS flow_usage_events_source_check;
  ALTER TABLE flow_usage_events ADD CONSTRAINT flow_usage_events_source_check
  CHECK(source IN ('manual','schedule','webhook','retry','airtable'));`);
}
/**
 * Must be invoked after inserting the new job and before transaction commit.
 * Existing webhook idempotency checks run before this function.
 * The database transaction ensures a quota rejection removes the new job and
 * the event, while the conditional upsert serializes concurrent accounts/jobs.
 */
async function record(tx,{jobId,userId,automationId,source,now=new Date()}){
 if(typeof jobId!=='string'||!jobId||
    typeof userId!=='string'||!userId||
    typeof automationId!=='string'||!automationId||
    !SOURCES.has(source))throw Error('Invalid cloud-run meter metadata');
 const month=monthOf(now),limit=configuredLimit();
 const event=await tx.get(`
  INSERT INTO flow_usage_events(job_id,user_id,automation_id,month,event_day,source)
  VALUES (?,?,?,?,?,?) ON CONFLICT(job_id) DO NOTHING RETURNING job_id`,
  [jobId,userId,automationId,month,new Date(now).toISOString().slice(0,10),source]);
 if(!event)return {counted:false,month};
 const updated=await tx.get(`
  INSERT INTO flow_usage_monthly(user_id,month,admitted)
  VALUES (?,?,1)
  ON CONFLICT (user_id,month) DO UPDATE
  SET admitted=flow_usage_monthly.admitted+1
  WHERE (?::bigint IS NULL OR flow_usage_monthly.admitted < ?::bigint)
  RETURNING admitted`,[userId,month,limit,limit]);
 if(!updated){
  const error=new AdmissionError('Monthly cloud-run allowance reached',429);
  error.retryAfter=retrySeconds(month);
  throw error;
 }
 return {counted:true,month,admitted:Number(updated.admitted)};
}
/** Query owner-only aggregate usage, excluding individual job records. */
async function summary(userId,rawMonth,now=new Date()){
 const month=monthArg(rawMonth,now);
 const owned=await db.get('SELECT id FROM users WHERE id=?',[userId]);
 if(!owned)return null;
 const monthly=await db.get('SELECT admitted FROM flow_usage_monthly WHERE user_id=? AND month=?',
  [userId,month]);
 const sources=await db.all(`
  SELECT source,COUNT(*)::int AS count FROM flow_usage_events
  WHERE user_id=? AND month=? GROUP BY source ORDER BY source ASC`,[userId,month]);
 const days=await db.all(`
  SELECT TO_CHAR(event_day,'YYYY-MM-DD') AS day,
    COUNT(*)::int AS count FROM flow_usage_events
  WHERE user_id=? AND month=?
  GROUP BY event_day ORDER BY day ASC`,[userId,month]);
 // Names come only from a currently owned workflow. Retained events still
 // account for deleted workflows without exposing another owner's names.
 const workflows=await db.all(`
  SELECT e.automation_id,a.name,COUNT(*)::int AS count
  FROM flow_usage_events e LEFT JOIN flow_automations a
   ON a.id=e.automation_id AND a.user_id=e.user_id
  WHERE e.user_id=? AND e.month=?
  GROUP BY e.automation_id,a.name ORDER BY count DESC,e.automation_id ASC LIMIT 50`,
  [userId,month]);
 const total=Number(monthly?.admitted||0);
 const limit=month===monthOf(now)?configuredLimit():null;
 return {month,timezone:'UTC',measure:'cloud_runs_queued',total,
  monthly_limit:limit,
  remaining:limit===null?null:Math.max(0,limit-total),
  quota_enforced:limit!==null,
  sources:sources.map(row=>({source:row.source,count:Number(row.count)})),
  daily:days.map(row=>({day:row.day,count:Number(row.count)})),
  workflows:workflows.map(row=>({automation_id:row.automation_id,
   name:row.name??'Deleted workflow',deleted:row.name==null,count:Number(row.count)})),
  workflow_breakdown_limit:50,
  other_workflow_runs:Math.max(0,total-workflows.reduce((sum,row)=>sum+Number(row.count),0)),
  note:'Counts newly queued cloud workflow runs, including retries and failures. Duplicate webhook deliveries do not create another run. Metering starts when this feature is installed; older jobs are not retroactively counted.'};
}
module.exports={init,record,summary,configuredLimit,monthOf,monthArg,SOURCES};
