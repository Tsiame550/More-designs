'use strict';
// MORE Flow background scheduling and persistence (Phase 2).
const crypto = require('crypto');
const { v4: uuid } = require('uuid');
const db = require('./db');
const engine = require('../../js/flow-engine');
const debugView = require('../../js/flow-debug-view');
const safeErrors = require('./flowSafeErrors');
const retryPolicy = require('./flowRetryPolicy');
const jobs = require('./jobs');
const { httpAction } = require('./flowHttpAction');
const flowSlack = require('./flowSlack');
const flowGitHub = require('./flowGitHub');
const flowAirtable = require('./flowAirtable');
const flowNotion = require('./flowNotion');
const apiCredentials = require('./flowApiCredentials');
const admission = require('./flowAdmission');
const calendar = require('./flowCalendar');
const usage = require('./flowUsage');
const revision = require('./flowRevision');
const flowVersions = require('./flowVersions');
const MAX_MINUTES = 60 * 24 * 30;

async function init() {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS flow_automations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      definition JSONB NOT NULL,
      trigger_kind TEXT NOT NULL CHECK(trigger_kind IN ('manual','schedule','webhook','airtable')),
      schedule_minutes INTEGER,
      schedule_rule JSONB,
      webhook_secret_hash TEXT,
      enabled BOOLEAN NOT NULL DEFAULT FALSE,
      next_run_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CHECK (trigger_kind <> 'schedule' OR schedule_minutes BETWEEN 1 AND 43200)
    );
    CREATE INDEX IF NOT EXISTS idx_flow_due ON flow_automations(next_run_at)
      WHERE enabled = TRUE AND trigger_kind = 'schedule';
    -- Keep at most one running job for each automation across all workers.
    CREATE UNIQUE INDEX IF NOT EXISTS idx_flow_one_running
      ON jobs ((payload::jsonb->>'automationId'))
      WHERE type='flow.run' AND status='running';
    -- A caller-supplied delivery key is unique per automation, not globally.
    CREATE UNIQUE INDEX IF NOT EXISTS idx_flow_webhook_dedupe
      ON jobs ((payload::jsonb->>'automationId'),(payload::jsonb->>'idempotencyKey'))
      WHERE type='flow.run' AND payload::jsonb ? 'idempotencyKey';
    -- A failed job may be replayed at most once directly. Retried jobs
    -- receive distinct IDs, keeping the original failure immutable.
    CREATE UNIQUE INDEX IF NOT EXISTS idx_flow_single_retry
      ON jobs ((payload::jsonb->>'retryOf'))
      WHERE type='flow.run' AND payload::jsonb ? 'retryOf';

  `);
  // Existing databases need the same column, without recreating workflows.
  await db.exec('ALTER TABLE flow_automations ADD COLUMN IF NOT EXISTS schedule_rule JSONB;');
  await db.exec(`ALTER TABLE flow_automations DROP CONSTRAINT IF EXISTS flow_automations_trigger_kind_check;
    ALTER TABLE flow_automations ADD CONSTRAINT flow_automations_trigger_kind_check
    CHECK(trigger_kind IN ('manual','schedule','webhook','airtable'));`);
  // Request receipts contain no workflow data or recoverable webhook secrets.
  await db.exec(`CREATE TABLE IF NOT EXISTS flow_fork_requests (
    source_id TEXT NOT NULL REFERENCES flow_automations(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    request_key TEXT NOT NULL,
    request_hash TEXT NOT NULL,
    fork_id TEXT REFERENCES flow_automations(id) ON DELETE SET NULL,
    source_version_id TEXT,
    PRIMARY KEY(source_id,user_id,request_key)
  );`);
  // Read-only provenance: deleting a source preserves the fork's origin label.
  await db.exec(`CREATE TABLE IF NOT EXISTS flow_fork_lineage (
    fork_id TEXT PRIMARY KEY REFERENCES flow_automations(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    source_id TEXT REFERENCES flow_automations(id) ON DELETE SET NULL,
    source_name TEXT NOT NULL,
    source_version_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE INDEX IF NOT EXISTS idx_flow_fork_lineage_source
    ON flow_fork_lineage(user_id,source_id,created_at DESC);`);
  await require('./flowComponentLibrary').init();
  await flowVersions.init();
  await usage.init();
  await admission.init();
  await require('./flowBulk').init(db);
  await require('./flowPauses').init(db);
  await require('./flowOperations').init(db);
  await require('./flowRecovery').init(db);
  await require('./flowEmailTasks').init(db);
}
function validConfig(kind, minutes, rule) {
  if (!['manual','schedule','webhook','airtable'].includes(kind)) throw Error('Invalid trigger');
  if(kind==='schedule'&&rule!=null)return calendar.validate(rule);
  if (kind === 'schedule' && (!Number.isInteger(minutes) || minutes < 1 || minutes > MAX_MINUTES))
    throw Error('Schedule interval must be 1–43200 minutes');
  return null;
}
function validateTrigger(kind,definition){
 if(kind==='airtable')try{require('../../js/flow-airtable-trigger').config(definition);}
 catch(err){err.status=400;throw err;}
}
function safe(row) {
  if (!row) return null;
  const { webhook_secret_hash, ...rest } = row;
  return rest;
}
async function create(userId, input) {
  const kind=input.trigger_kind||'manual',minutes=input.schedule_minutes;
  const rule=validConfig(kind,minutes,input.schedule_rule);
  engine.validate(input.definition);
  validateTrigger(kind,input.definition);
  const id=uuid();
  const secret=kind==='webhook'?crypto.randomBytes(32).toString('hex'):null;
  return db.transaction(async tx=>{
    await tx.run(`INSERT INTO flow_automations
      (id,user_id,name,definition,trigger_kind,schedule_minutes,schedule_rule,webhook_secret_hash,enabled,next_run_at)
      VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [id,userId,String(input.name||'Untitled workflow').slice(0,120),
       JSON.stringify(input.definition),kind,kind==='schedule'&&!rule?minutes:null,
       rule?JSON.stringify(rule):null,
       secret?crypto.createHash('sha256').update(secret).digest('hex'):null,false,null]);
    const row=await tx.get('SELECT * FROM flow_automations WHERE id=? AND user_id=?',[id,userId]);
    await flowVersions.record(tx,row,'created');
    return {automation:safe(row),webhook_secret:secret};
  });
}

/* A fork copies only a published, account-owned workflow snapshot.
 * The source remains untouched; the new workflow is always paused. */
function validateForkInput(input){
 if(!input||typeof input!=='object'||Array.isArray(input))
  return {error:'JSON object required'};
 const allowed=new Set(['name','version_id','expected_fingerprint','idempotency_key']);
 if(Object.keys(input).some(key=>!allowed.has(key)))
  return {error:'Only name, version_id, expected_fingerprint and idempotency_key are allowed'};
 if(input.name!==undefined &&
    (typeof input.name!=='string'||!input.name.trim()||input.name.trim().length>120||
     /[\u0000-\u001f\u007f-\u009f]/.test(input.name)))
  return {error:'Fork name must be 1–120 characters on one line'};
 if(input.version_id!==undefined &&
    (typeof input.version_id!=='string'||!input.version_id||
     input.version_id.length>100))
  return {error:'Invalid source version'};
 if(input.expected_fingerprint!==undefined &&
    (typeof input.expected_fingerprint!=='string'||
     !/^[a-f0-9]{64}$/.test(input.expected_fingerprint)))
  return {error:'Invalid source fingerprint'};
 if(input.idempotency_key!==undefined&&
    (typeof input.idempotency_key!=='string'||! /^[A-Za-z0-9_.:-]{1,128}$/.test(input.idempotency_key)))
  return {error:'Invalid fork request key'};
 return {idempotency_key:input.idempotency_key||null,name:input.name?.trim()||null,
  version_id:input.version_id||null,
  expected_fingerprint:input.expected_fingerprint||null};
}
async function fork(sourceId,userId,input){
 const request=validateForkInput(input);
 if(request.error)return {status:400,error:request.error};
 return db.transaction(async tx=>{
  const source=await tx.get(
   'SELECT * FROM flow_automations WHERE id=? AND user_id=? FOR UPDATE',
   [sourceId,userId]);
  if(!source)return {status:404,error:'Workflow not found'};
  // The source lock serializes duplicate requests across workers. Replay
  // precedes freshness checks because a completed request is already committed.
  const requestHash=crypto.createHash('sha256').update(JSON.stringify({
   name:request.name,version_id:request.version_id,
   expected_fingerprint:request.expected_fingerprint})).digest('hex');
  if(request.idempotency_key){
   const receipt=await tx.get(`SELECT * FROM flow_fork_requests
    WHERE source_id=? AND user_id=? AND request_key=?`,
    [sourceId,userId,request.idempotency_key]);
   if(receipt){
    if(receipt.request_hash!==requestHash)
     return {status:409,error:'Fork request key was already used with different options'};
    const existing=receipt.fork_id&&await tx.get(
     'SELECT * FROM flow_automations WHERE id=? AND user_id=?',[receipt.fork_id,userId]);
    if(!existing)return {status:409,error:'The previously created fork was deleted. Start a new fork request.'};
    return {status:200,automation:safe(existing),replayed:true,
     source_automation_id:sourceId,source_version_id:receipt.source_version_id};
   }
  }
  if(request.expected_fingerprint &&
      flowVersions.fingerprint(source)!==request.expected_fingerprint)
    return {status:409,error:'Source changed. Reload it before forking.'};
  let published=flowVersions.snapshot(source);
  if(request.version_id){
   const version=await tx.get(`SELECT snapshot FROM flow_automation_versions
     WHERE id=? AND automation_id=? AND user_id=?`,
     [request.version_id,sourceId,userId]);
   if(!version)return {status:404,error:'Published version not found'};
   published=version.snapshot;
  }
  if(!published||typeof published!=='object'||Array.isArray(published))
   return {status:422,error:'Published snapshot is unavailable'};
  const kind=published.trigger_kind,minutes=published.schedule_minutes;
  const rule=validConfig(kind,minutes,published.schedule_rule);
  engine.validate(published.definition);
  validateTrigger(kind,published.definition);
  const name=(request.name||
   (String(published.name||'Untitled workflow').slice(0,110)+' copy')).slice(0,120);
  const id=uuid();
  const secret=kind==='webhook'?crypto.randomBytes(32).toString('hex'):null;
  await tx.run(`INSERT INTO flow_automations
   (id,user_id,name,definition,trigger_kind,schedule_minutes,schedule_rule,
    webhook_secret_hash,enabled,next_run_at)
   VALUES (?,?,?,?,?,?,?,?,FALSE,NULL)`,
   [id,userId,name,JSON.stringify(published.definition),kind,
    kind==='schedule'&&!rule?minutes:null,rule?JSON.stringify(rule):null,
    secret?crypto.createHash('sha256').update(secret).digest('hex'):null]);
  const created=await tx.get('SELECT * FROM flow_automations WHERE id=? AND user_id=?',
    [id,userId]);
  await flowVersions.record(tx,created,'created');
  await tx.run(`INSERT INTO flow_fork_lineage
   (fork_id,user_id,source_id,source_name,source_version_id)
   VALUES (?,?,?,?,?)`,[id,userId,sourceId,String(source.name||'Untitled workflow').slice(0,120),
    request.version_id]);
  if(request.idempotency_key)await tx.run(`INSERT INTO flow_fork_requests
   (source_id,user_id,request_key,request_hash,fork_id,source_version_id)
   VALUES (?,?,?,?,?,?)`,[sourceId,userId,request.idempotency_key,
    requestHash,id,request.version_id]);
  return {status:201,automation:safe(created),
   source_automation_id:sourceId,source_version_id:request.version_id,
   ...(secret?{webhook_secret:secret}:{})};
 });
}

/**
 * Read-only, account-scoped fork family: origin and immediate descendants.
 * No snapshot bodies or secrets are returned. Deleted sources retain only
 * their original name, never a navigable source ID.
 */
async function forkFamily(userId,id){
 const owned=await db.get('SELECT id FROM flow_automations WHERE id=? AND user_id=?',
  [id,userId]);
 if(!owned)return null;
 const origin=await db.get(`SELECT l.source_name,l.source_version_id,l.created_at,
  source.id AS source_id,source.name AS current_source_name
  FROM flow_fork_lineage l
  LEFT JOIN flow_automations source ON source.id=l.source_id
   AND source.user_id=l.user_id
  WHERE l.fork_id=? AND l.user_id=?`,[id,userId]);
 const children=await db.all(`SELECT child.id,child.name,child.enabled,
  l.source_version_id,l.created_at
  FROM flow_fork_lineage l
  JOIN flow_automations child ON child.id=l.fork_id
   AND child.user_id=l.user_id
  WHERE l.source_id=? AND l.user_id=?
  ORDER BY l.created_at DESC,child.id DESC LIMIT 26`,[id,userId]);
 const hasMore=children.length>25;
 return {origin:origin?{
  source_id:origin.source_id||null,
  // Keep the name recorded at copy time; a later rename must not rewrite provenance.
  source_name:origin.source_name,
  current_source_name:origin.source_id?origin.current_source_name:null,
  source_version_id:origin.source_version_id||null,
  source_available:Boolean(origin.source_id),created_at:origin.created_at
 }:null,children:children.slice(0,25),children_limit:25,children_has_more:hasMore};
}

async function update(id,userId,input) {
  return db.transaction(async tx=>{
    const row=await tx.get(
      'SELECT * FROM flow_automations WHERE id=? AND user_id=? FOR UPDATE',[id,userId]);
    if(!row)return null;
    const kind=input.trigger_kind||'manual',minutes=input.schedule_minutes;
    const rule=validConfig(kind,minutes,input.schedule_rule);
    engine.validate(input.definition);
    validateTrigger(kind,input.definition);
    const desired={
      name:String(input.name||'Untitled workflow').slice(0,120),
      definition:input.definition,trigger_kind:kind,
      schedule_minutes:kind==='schedule'&&!rule?minutes:null,
      schedule_rule:rule
    };
    // Do not pause an active workflow for an unchanged save, but ensure
    // older pre-history workflows receive a baseline on their next save.
    if(flowVersions.fingerprint(desired)===flowVersions.fingerprint(row)){
      await flowVersions.record(tx,row,'saved');
      return safe(row);
    }
    // Capture the currently published state before changing it. This also
    // seeds history for workflows created before version history existed.
    // The recorder deduplicates when the current state is already saved.
    await flowVersions.record(tx,row,'saved');
    // Edits are atomic with version snapshots, and always pause live triggers.
    // A webhook secret survives only if the trigger remains a webhook.
    await tx.run(`UPDATE flow_automations SET name=?,definition=?,
      trigger_kind=?,schedule_minutes=?,schedule_rule=?,webhook_secret_hash=?,
      enabled=FALSE,next_run_at=NULL,updated_at=NOW()
      WHERE id=? AND user_id=?`,
      [desired.name,JSON.stringify(desired.definition),kind,desired.schedule_minutes,
       rule?JSON.stringify(rule):null,
       kind==='webhook'?row.webhook_secret_hash:null,id,userId]);
    const saved=await tx.get('SELECT * FROM flow_automations WHERE id=? AND user_id=?',[id,userId]);
    await flowVersions.record(tx,saved,'saved');
    return safe(saved);
  });
}
/**
 * Restore only a version owned by the account. The required expected
 * fingerprint is an optimistic concurrency guard: a stale editor cannot
 * overwrite somebody else's more recent save.
 */
async function restoreVersion(id,userId,versionId,expectedFingerprint) {
  if(typeof expectedFingerprint!=='string'||!/^[a-f0-9]{64}$/.test(expectedFingerprint))
    return {status:400,error:'Reload version history before restoring.'};
  return db.transaction(async tx=>{
    const row=await tx.get(
      'SELECT * FROM flow_automations WHERE id=? AND user_id=? FOR UPDATE',[id,userId]);
    if(!row)return {status:404,error:'Automation not found'};
    if(flowVersions.fingerprint(row)!==expectedFingerprint)
      return {status:409,error:'Workflow changed. Refresh version history before restoring.'};
    const version=await tx.get(`SELECT snapshot FROM flow_automation_versions
      WHERE id=? AND automation_id=? AND user_id=?`,[versionId,id,userId]);
    if(!version)return {status:404,error:'Workflow version not found'};
    const snapshot=version.snapshot;
    if(!snapshot||typeof snapshot!=='object'||Array.isArray(snapshot))
      return {status:422,error:'Stored version is unavailable'};
    const kind=snapshot.trigger_kind,minutes=snapshot.schedule_minutes;
    const rule=validConfig(kind,minutes,snapshot.schedule_rule);
    engine.validate(snapshot.definition);
    validateTrigger(kind,snapshot.definition);
    const desired={
      name:String(snapshot.name||'Untitled workflow').slice(0,120),
      definition:snapshot.definition,trigger_kind:kind,
      schedule_minutes:kind==='schedule'&&!rule?minutes:null,
      schedule_rule:rule
    };
    if(flowVersions.fingerprint(desired)===flowVersions.fingerprint(row))
      return {status:200,automation:safe(row),already_current:true};
    // Capture current published state first, even if it already has a save
    // entry, so the user can undo this specific restore.
    await flowVersions.record(tx,row,'before_restore',{force:true});
    let webhookSecret=null;
    let secretHash=null;
    if(kind==='webhook'){
      if(row.trigger_kind==='webhook'&&row.webhook_secret_hash)
        secretHash=row.webhook_secret_hash;
      else{
        // Never persist or expose webhook secrets in version history. When a
        // historical webhook is restored from another trigger, rotate a new
        // secret and show it only in this restore response.
        webhookSecret=crypto.randomBytes(32).toString('hex');
        secretHash=crypto.createHash('sha256').update(webhookSecret).digest('hex');
      }
    }
    await tx.run(`UPDATE flow_automations SET name=?,definition=?,
      trigger_kind=?,schedule_minutes=?,schedule_rule=?,webhook_secret_hash=?,
      enabled=FALSE,next_run_at=NULL,updated_at=NOW()
      WHERE id=? AND user_id=?`,
      [desired.name,JSON.stringify(desired.definition),kind,desired.schedule_minutes,
       rule?JSON.stringify(rule):null,secretHash,id,userId]);
    const restored=await tx.get(
      'SELECT * FROM flow_automations WHERE id=? AND user_id=?',[id,userId]);
    await flowVersions.record(tx,restored,'restored',{force:true,sourceVersionId:versionId});
    return {status:200,automation:safe(restored),
      ...(webhookSecret?{webhook_secret:webhookSecret}:{}),
      restored_version_id:versionId};
  });
}
async function setEnabled(id,userId,enabled) {
  const row=await db.get('SELECT * FROM flow_automations WHERE id=? AND user_id=?',[id,userId]);
  if (!row) return null;
  if(row.trigger_kind==='airtable')return safe(await require('./flowAirtableTriggers').setEnabled(id,userId,enabled));
  const next=enabled && row.trigger_kind==='schedule'
    ? row.schedule_rule
      ? calendar.nextOccurrence(row.schedule_rule)
      : new Date(Date.now()+row.schedule_minutes*60000).toISOString()
    : null;
  await db.run('UPDATE flow_automations SET enabled=?,next_run_at=?,updated_at=NOW() WHERE id=? AND user_id=?',
    [Boolean(enabled),next,id,userId]);
  return safe(await db.get('SELECT * FROM flow_automations WHERE id=?',[id]));
}
/**
 * Enqueue a Flow job under the same admission lock used by webhooks and
 * scheduling. Scheduled producers already hold the automation FOR UPDATE
 * lock and pass the active transaction instead of nesting another one.
 */
async function enqueueRun(row,input,tx=null,extra={}) {
  const payload={automationId:row.id,input,...extra};
  return admission.admit({
    automationId:row.id,kind:'manual',tx,
    operation:connection=>insertJob(connection,row,payload,
      extra.bulkRunId?'manual':tx?'schedule':extra.retryOf?'retry':'manual')
  });
}
async function enqueueEvent(row,input,eventKey,tx){
  if(!tx)throw Error('Trigger admission requires the workflow transaction');
  return admission.admit({automationId:row.id,kind:'airtable',duplicateKey:eventKey,tx,
    operation:connection=>insertJob(connection,row,{automationId:row.id,input,idempotencyKey:eventKey},'airtable')});
}

/** Insert only after admission has accepted the job. */
async function insertJob(tx,row,payload,source) {
  // Admission already holds the automation row lock. Capture the definition
  // that actually exists at admission, including for an explicit retry.
  const saved=await tx.get('SELECT definition FROM flow_automations WHERE id=? AND user_id=?',[row.id,row.user_id]);
  if(!saved)throw Error('Automation not found');
  payload={...payload,definitionFingerprint:payload.bulkRunId?(await tx.get('SELECT fingerprint FROM flow_bulk_runs WHERE id=? AND automation_id=? AND user_id=?',[payload.bulkRunId,row.id,row.user_id]))?.fingerprint:revision.fingerprint(saved.definition)};
  const id=uuid(), now=new Date().toISOString();
  await tx.run(`INSERT INTO jobs
    (id,type,status,user_id,file_id,payload,attempts,max_attempts,available_at_ms,created_at,updated_at)
    VALUES (?,'flow.run','queued',?,NULL,?,0,1,?,?,?)`,
    [id,row.user_id,JSON.stringify(payload),Date.now(),now,now]);
  // The new job and its usage record commit atomically. A duplicate webhook
  // exits admission before insertion and therefore is never counted twice.
  await usage.record(tx,{jobId:id,userId:row.user_id,automationId:row.id,source});
  return {id};
}

/**
 * Webhook delivery deduplication is checked before the queue/rate budget
 * inside a single locked transaction, so repeated events remain idempotent
 * even during periods of high load.
 */
async function enqueueWebhook(row,input,idempotencyKey) {
  if (idempotencyKey != null &&
      (typeof idempotencyKey !== 'string' || !/^[A-Za-z0-9_.:-]{1,128}$/.test(idempotencyKey))) {
    const error = new Error('Idempotency-Key must be 1-128 ASCII letters, numbers, _, ., : or -');
    error.status = 400;
    throw error;
  }
  const payload={automationId:row.id,input};
  if(idempotencyKey != null)payload.idempotencyKey=idempotencyKey;
  const result=await admission.admit({
    automationId:row.id,kind:'webhook',duplicateKey:idempotencyKey,
    operation:connection=>insertJob(connection,row,payload,'webhook')
  });
  return {job_id:result.id,duplicate:result.duplicate===true};
}

// Replay one failed run with its original input. Only the owner may request it.
// The unique index prevents duplicate enqueue from double-clicks or racing clients.
// This starts the currently saved workflow definition, not a historical snapshot.
async function retryFailed(automationId, userId, runId) {
  const row = await db.get(
    'SELECT id FROM flow_automations WHERE id=? AND user_id=?',
    [automationId,userId]
  );
  if (!row) return {status:404,error:'Automation not found'};
  const original = await db.get(
    "SELECT id,status,finished_at FROM jobs WHERE id=? AND user_id=? AND type='flow.run' AND payload::jsonb->>'automationId'=?",
    [runId,userId,automationId]
  );
  if (!original) return {status:404,error:'Execution not found'};
  if (original.status !== 'failed') return {status:409,error:'Only failed executions can be retried'};
  // Retry permissions expire independently from payload cleanup. Do not
  // replay old provider side effects even if legacy input is still stored.
  const retryWindow = retryPolicy.evaluate(original.finished_at);
  if (!retryWindow.allowed) return {
    status:410,error:retryWindow.reason==='expired'
      ? 'The failed-run retry window has expired.'
      : 'This failed run has no verifiable completion time and cannot be retried.'
  };
  // Only authorized, still-failed runs within their retry window may fetch
  // the retained original input. Keep the expiry check ahead of this read.
  const stored = await db.get(
    "SELECT payload FROM jobs WHERE id=? AND user_id=? AND status='failed' AND type='flow.run' AND payload::jsonb->>'automationId'=?",
    [runId,userId,automationId]
  );
  if (!stored) return {status:409,error:'Execution is no longer retryable'};
  let payload;
  try {
    payload = typeof stored.payload === 'string' ? JSON.parse(stored.payload) : stored.payload;
  } catch (_) {
    return {status:422,error:'Original run input is not available'};
  }
  if(payload?.recoverable)return {status:409,error:'Use controlled checkpoint recovery to preserve completed actions.'};
  if(payload?.continuation)return {status:409,error:'This execution has a durable continuation. Review completed effects before creating a new run.'};
  if(payload?.bulkRunId)return {status:409,error:'Bulk items cannot be replayed automatically. Review external effects before submitting a new item.'};
  if (!payload || !payload.input || typeof payload.input !== 'object' || Array.isArray(payload.input)) {
    return {status:422,error:'Original run input is not available'};
  }
  try {
    const job = await enqueueRun(
      {id:automationId,user_id:userId},payload.input,null,{retryOf:runId}
    );
    return {status:202,job_id:job.id};
  } catch (err) {
    if (err.code === '23505') return {status:409,error:'This failed run has already been retried'};
    throw err;
  }
}
async function dispatchDue(limit=30) {
  let count=0;
  // Each due row is locked, advanced and enqueued atomically.
  await db.transaction(async tx=>{
    const rows=await tx.all(`SELECT * FROM flow_automations WHERE enabled=TRUE
      AND trigger_kind='schedule' AND next_run_at <= NOW()
      ORDER BY next_run_at LIMIT ? FOR UPDATE SKIP LOCKED`,[limit]);
    for(const row of rows){
      const minutes=row.schedule_minutes;
      // If the queue is full, skip this interval rather than growing without
      // bound. Advance next_run_at so a saturated schedule cannot block others.
      // The scheduler catches 429 and advances the clock. Protect that
      // recovery path with a savepoint so a newly inserted job/usage event
      // is NEVER committed if metering rejects its monthly allowance.
      await tx.run('SAVEPOINT flow_schedule_admission');
      try {
        await enqueueRun(row,{},tx);
        await tx.run('RELEASE SAVEPOINT flow_schedule_admission');
      } catch (error) {
        await tx.run('ROLLBACK TO SAVEPOINT flow_schedule_admission');
        await tx.run('RELEASE SAVEPOINT flow_schedule_admission');
        if (!(error instanceof admission.AdmissionError) || error.status !== 429) throw error;
        console.warn('[flow scheduler] skipped run due to admission limit', row.id);
      }
      if(row.schedule_rule) {
        const next=calendar.nextOccurrence(row.schedule_rule,Date.now(),row.next_run_at);
        await tx.run('UPDATE flow_automations SET next_run_at=?,updated_at=NOW() WHERE id=?',
          [next,row.id]);
      } else {
        await tx.run(`UPDATE flow_automations SET next_run_at=
          GREATEST(next_run_at + (? * INTERVAL '1 minute'), NOW() + (? * INTERVAL '1 minute')),
          updated_at=NOW() WHERE id=?`,[minutes,minutes,row.id]);
      }
      count++;
    }
  });
  return count;
}
async function execute(job) {
  const {automationId,input}=job.payload||{};
  const row=await db.get('SELECT * FROM flow_automations WHERE id=? AND user_id=?',[automationId,job.user_id]);
  if(!row) throw Error('Automation not found');
  // Legacy jobs without a fingerprint cannot establish their approved version.
  // Stop before all actions; never silently substitute a newly saved definition.
  const pinned=job.payload.bulkRunId?await require('./flowBulk').definitionFor(job):null;
  if(job.payload.bulkRunId&&!pinned)throw Error('Bulk execution reference is invalid');
  const recovery=require('./flowRecovery');
  const recovered=job.payload.recovery?await recovery.load(job):null;
  if(recovered?.finished)return recovered.result;
  const resumed=!recovered&&job.payload.continuation?await require('./flowPauses').load(job):null;
  const definition=recovered?.definition||resumed?.definition||pinned?.definition||row.definition;
  if(!resumed&&!recovered&&(!job.payload.definitionFingerprint||job.payload.definitionFingerprint!==(pinned?.fingerprint||revision.fingerprint(definition))))
    throw Error('Workflow definition changed before execution. Review and explicitly retry.');
  const result=await engine.run(definition,input||{}, {
    snapshots: false,
    continuation:recovered?.continuation||resumed?.continuation,
    checkpoint:(phase,node,state)=>recovery.boundary(job,definition,phase,node,state),
    suspend:(node,continuation)=>require('./flowPauses').save(job,definition,node,continuation),
    httpAction: (node,data,interpolate) => httpAction(node,data,interpolate,{
      idempotencyKey:recovery.requestKey(job.id,node.id),
      authorizationFor:(id,hostname)=>apiCredentials.bearerHeader(row.user_id,id,hostname),
      authorizationOutcome:(id,_hostname,authorization,status)=>apiCredentials.recordAccessOutcome(row.user_id,id,authorization,status)
    }),
    slackMessage: (node, data, interpolate) =>
      flowSlack.sendMessage(row.user_id, node, data, interpolate),
    githubIssue: (node, data, interpolate) =>
      flowGitHub.createIssue(row.user_id, node, data, interpolate),
    airtableCreate: (node, data, interpolate) =>
      flowAirtable.createRecord(row.user_id,node,data,interpolate),
    notionPage: (node, data, interpolate) =>
      flowNotion.createPage(row.user_id,node,data,interpolate)
  });
  if(result.status==='waiting')return {status:'waiting'};
  if (result.status !== 'success') {
    const error = new Error(safeErrors.genericError(result.error));
    // Persist only step metadata on failure. Snapshots and workflow inputs can
    // contain tokens or private values and must not appear in error diagnostics.
    error.flowTrace = safeErrors.safeTrace(result);
    throw error;
  }
  // Persist shape-only diagnostics. Runtime data is needed during execution
  // but should never be retained as a job result.
  return debugView.summarize(result);
}
function webhookMatches(row,secret) {
  if(!row?.webhook_secret_hash || !/^[a-f0-9]{64}$/.test(secret||'')) return false;
  const a=Buffer.from(row.webhook_secret_hash,'hex');
  const b=crypto.createHash('sha256').update(secret).digest();
  return a.length===b.length && crypto.timingSafeEqual(a,b);
}
module.exports={init,create,fork,forkFamily,validateForkInput,update,restoreVersion,setEnabled,enqueueRun,enqueueEvent,enqueueWebhook,retryFailed,dispatchDue,execute,safe,webhookMatches};
