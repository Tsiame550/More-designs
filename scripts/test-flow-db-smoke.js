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