'use strict';
/**
 * Optional PostgreSQL smoke test. Every test record is synthetic and all
 * writes occur inside one transaction that is ALWAYS rolled back.
 * MORE_FLOW_BETA_SMOKE=1 npm run test:flow-db
 */
require('dotenv').config();
const {randomUUID}=require('node:crypto');
const {Pool}=require('pg');

async function run({connectionString=process.env.DATABASE_URL,
  enabled=process.env.MORE_FLOW_BETA_SMOKE==='1',PoolClass=Pool,log=console.log}={}){
  if(!enabled)throw Error('Set MORE_FLOW_BETA_SMOKE=1 to opt in');
  if(!connectionString)throw Error('DATABASE_URL is required');
  const pool=new PoolClass({connectionString,connectionTimeoutMillis:5000});
  const user=randomUUID(),automation=randomUUID(),a=randomUUID(),b=randomUUID(),alertId=randomUUID();
  const now=new Date().toISOString();
  const payload=key=>JSON.stringify({automationId:automation,input:{},idempotencyKey:key});
  let client,began=false,rolledBack=false;
  try{
    client=await pool.connect();
    await client.query('BEGIN');began=true;
    // Never touch existing user records. The synthetic user and its dependent
    // automation are visible only inside this uncommitted transaction.
    await client.query('INSERT INTO users(id,email) VALUES ($1,$2)',
      [user,'flow-smoke-'+user+'@example.invalid']);
    await client.query(`INSERT INTO flow_automations
      (id,user_id,name,definition,trigger_kind,enabled)
      VALUES ($1,$2,'Rollback smoke',$3::jsonb,'manual',FALSE)`,
      [automation,user,JSON.stringify({nodes:[{id:'start',type:'trigger',config:{}}],edges:[]})]);
    // Two synthetic owners: prove owner-scoped lookups cannot cross accounts.
    // This exercises the SQL predicates used by the protected API endpoints.
    const outsider=randomUUID(), outsiderFlow=randomUUID(), outsiderJob=randomUUID();
    await client.query('INSERT INTO users(id,email) VALUES ($1,$2)',
      [outsider,'flow-isolation-'+outsider+'@example.invalid']);
    await client.query(`INSERT INTO flow_automations
      (id,user_id,name,definition,trigger_kind,enabled)
      VALUES ($1,$2,'Other owner smoke',$3::jsonb,'manual',FALSE)`,
      [outsiderFlow,outsider,JSON.stringify({nodes:[{id:'start',type:'trigger',config:{}}],edges:[]})]);
    await client.query(`INSERT INTO jobs
      (id,type,status,user_id,file_id,payload,attempts,max_attempts,
       available_at_ms,created_at,updated_at)
      VALUES ($1,'flow.run','failed',$2,NULL,$3,1,1,$4,$5,$5)`,
      [outsiderJob,outsider,JSON.stringify({automationId:outsiderFlow,input:{}}),Date.now(),now]);
    const ownerLookup=await client.query(
      'SELECT id FROM flow_automations WHERE id=$1 AND user_id=$2',[outsiderFlow,user]);
    if(ownerLookup.rowCount!==0)throw Error('Cross-account workflow lookup exposed another owner');
    const historyLookup=await client.query(
      `SELECT id FROM jobs WHERE user_id=$1 AND type='flow.run'
       AND payload::jsonb->>'automationId'=$2`,[user,outsiderFlow]);
    if(historyLookup.rowCount!==0)throw Error('Cross-account history lookup exposed another owner');
    const retryLookup=await client.query(
      `SELECT id FROM jobs WHERE id=$1 AND user_id=$2 AND type='flow.run'
       AND payload::jsonb->>'automationId'=$3`,[outsiderJob,user,outsiderFlow]);
    if(retryLookup.rowCount!==0)throw Error('Cross-account retry lookup exposed another owner');
    const ownedLookup=await client.query(
      'SELECT id FROM flow_automations WHERE id=$1 AND user_id=$2',[automation,user]);
    if(ownedLookup.rowCount!==1)throw Error('Legitimate owner could not access their workflow');
    // Check credentials using a synthetic metadata-only encrypted value.
    // Never create or expose a real API token in a smoke test.
    const credentialId=randomUUID();
    await client.query(`INSERT INTO flow_api_credentials
      (id,user_id,name,hostname,token_ciphertext)
      VALUES ($1,$2,'Isolation smoke','example.invalid','synthetic-only')`,
      [credentialId,outsider]);
    const connection=await client.query(
      'SELECT id FROM flow_api_credentials WHERE user_id=$1 AND id=$2',
      [user,credentialId]);
    if(connection.rowCount!==0)
      throw Error('Cross-account API connection lookup exposed another owner');
    log('PASS: owner-scoped workflow, history and retry SQL isolation');

    const insertJob=(id,key)=>client.query(`INSERT INTO jobs
      (id,type,status,user_id,file_id,payload,attempts,max_attempts,
       available_at_ms,created_at,updated_at)
      VALUES ($1,'flow.run','queued',$2,NULL,$3,0,1,$4,$5,$5)
      ON CONFLICT DO NOTHING RETURNING id`,
      [id,user,payload(key),Date.now(),now]);
    if((await insertJob(a,'delivery-a')).rowCount!==1)throw Error('First job insert failed');
    if((await insertJob(randomUUID(),'delivery-a')).rowCount!==0)
      throw Error('Duplicate webhook key accepted');
    if((await insertJob(b,'delivery-b')).rowCount!==1)throw Error('Second job insert failed');
    if((await client.query(`UPDATE jobs SET status='running',
      locked_by='flow-smoke',locked_at_ms=$2,attempts=attempts+1
      WHERE id=$1 AND status='queued' RETURNING id`,[a,Date.now()])).rowCount!==1)
      throw Error('Job claim failed');
    await client.query('SAVEPOINT duplicate_claim');
    let collision=false;
    try{await client.query("UPDATE jobs SET status='running' WHERE id=$1",[b]);}
    catch(error){if(error.code!=='23505')throw error;collision=true;}
    await client.query('ROLLBACK TO SAVEPOINT duplicate_claim');
    if(!collision)throw Error('Concurrent runs were not prevented');
    if((await client.query(`UPDATE jobs SET status='succeeded',
      finished_at=$2,updated_at=$2 WHERE id=$1 AND status='running'
      RETURNING id`,[a,now])).rowCount!==1)throw Error('Job completion failed');
    if((await client.query("UPDATE jobs SET status='running' WHERE id=$1 RETURNING id",[b])).rowCount!==1)
      throw Error('Second job did not start after completion');

    // A completed retry must retain its source ID and block a second retry.
    // Use synthetic records only. No workflow engine or provider is invoked.
    const retrySource=randomUUID(), retryJob=randomUUID();
    const retryPayload=JSON.stringify({automationId:automation,retryOf:retrySource});
    const insertRetry=id=>client.query(`INSERT INTO jobs
      (id,type,status,user_id,file_id,payload,attempts,max_attempts,
       available_at_ms,created_at,updated_at)
      VALUES ($1,'flow.run','succeeded',$2,$3,$4,1,1,$5,$6,$6)
      RETURNING id`,[id,user,null,retryPayload,Date.now(),now]);
    if((await insertRetry(retryJob)).rowCount!==1)
      throw Error('Completed retry insert failed');
    await client.query('SAVEPOINT duplicate_retry');
    let retryCollision=false;
    try { await insertRetry(randomUUID()); }
    catch(error){if(error.code!=='23505')throw error;retryCollision=true;}
    await client.query('ROLLBACK TO SAVEPOINT duplicate_retry');
    if(!retryCollision)throw Error('Duplicate completed retry was accepted');
    log('PASS: completed retry lineage preserves duplicate protection');

    // Crash recovery: only an aged Flow lock without a live heartbeat is
    // failed, never queued/replayed. Restrict updates to synthetic job IDs.
    const orphanAutomation=randomUUID(), orphanId=randomUUID();
    const oldLock=Date.now()-10*60*1000, staleHeartbeat=new Date(Date.now()-2*60*1000).toISOString();
    await client.query(`INSERT INTO flow_automations
      (id,user_id,name,definition,trigger_kind,enabled)
      VALUES ($1,$2,'Recovery smoke',$3::jsonb,'manual',FALSE)`,
      [orphanAutomation,user,JSON.stringify({nodes:[{id:'start',type:'trigger',config:{}}],edges:[]})]);
    await client.query(`INSERT INTO jobs
      (id,type,status,user_id,file_id,payload,attempts,max_attempts,
       available_at_ms,created_at,updated_at,locked_by,locked_at_ms)
      VALUES ($1,'flow.run','running',$2,NULL,$3,1,1,$4,$5,$5,'smoke-disconnected',$6)`,
      [orphanId,user,JSON.stringify({automationId:orphanAutomation,input:{}}),Date.now(),now,oldLock]);
    // The other synthetic running job has an equally old lock but an
    // up-to-date heartbeat, and therefore must remain running.
    await client.query("UPDATE jobs SET locked_by='flow-smoke',locked_at_ms=$2 WHERE id=$1",[b,oldLock]);
    await client.query(`INSERT INTO flow_worker_heartbeats
      (worker_id,updated_at,stopped,concurrency)
      VALUES ('flow-smoke',NOW(),FALSE,1)`);
    const recover=id=>client.query(`
      UPDATE jobs AS j SET status='failed',
        error='Worker disconnected before completion. Review effects before retrying.',
        finished_at=$2,updated_at=$2,locked_at_ms=NULL,locked_by=NULL
      WHERE j.id=$1 AND j.type='flow.run' AND j.status='running'
        AND j.locked_at_ms IS NOT NULL AND j.locked_at_ms < $3
        AND NOT EXISTS (
          SELECT 1 FROM flow_worker_heartbeats h
          WHERE h.worker_id=j.locked_by AND h.stopped=FALSE
            AND h.updated_at > $4::timestamptz
        )
      RETURNING j.id`,[id,now,Date.now()-5*60*1000,staleHeartbeat]);
    if((await recover(orphanId)).rowCount!==1)
      throw Error('Abandoned Flow job was not failed');
    if((await recover(b)).rowCount!==0)
      throw Error('Running job with live heartbeat was incorrectly failed');
    const orphanState=await client.query('SELECT status,locked_by FROM jobs WHERE id=$1',[orphanId]);
    if(orphanState.rows[0]?.status!=='failed' || orphanState.rows[0].locked_by!==null)
      throw Error('Recovered job did not release its lock');
    const healthyState=await client.query('SELECT status FROM jobs WHERE id=$1',[b]);
    if(healthyState.rows[0]?.status!=='running')
      throw Error('Healthy worker job was modified');
    log('PASS: orphaned Flow run failed; healthy worker preserved; no replay');

    const insertAlert=id=>client.query(`INSERT INTO flow_alert_history
      (id,automation_id,user_id,code,severity,title,detail)
      VALUES ($1,$2,$3,'worker_offline','warning','Smoke alert','Smoke only')
      ON CONFLICT DO NOTHING RETURNING id`,[id,automation,user]);
    if((await insertAlert(alertId)).rowCount!==1)throw Error('Alert insert failed');
    if((await insertAlert(randomUUID())).rowCount!==0)throw Error('Duplicate alert accepted');
    await client.query('UPDATE flow_alert_history SET active=FALSE,resolved_at=NOW() WHERE id=$1',[alertId]);
    if((await insertAlert(randomUUID())).rowCount!==1)
      throw Error('New incident rejected after resolution');
    log('PASS: webhook deduplication, claim/complete, concurrency, incident lifecycle');
  }finally{
    if(client&&began){await client.query('ROLLBACK');rolledBack=true;}
    if(client)client.release();
    await pool.end();
  }
  if(!rolledBack)throw Error('Rollback unconfirmed');
  log('PASS: transaction rolled back; no synthetic records committed.');
  return true;
}
if(require.main===module){
  run().catch(error=>{console.error('Flow DB smoke:',error.message);process.exitCode=1;});
}
module.exports={run};