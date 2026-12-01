'use strict';

/**
 * Read-only beta preflight for MORE Flow.
 *
 * Run with DATABASE_URL configured: npm run check:flow-beta
 * Never bootstraps schemas, changes preferences, dispatches work or sends mail.
 */
require('dotenv').config();
const {Pool}=require('pg');

const REQUIRED_TABLES=[
  'users','jobs','flow_automations','flow_worker_heartbeats',
  'flow_webhook_rate','flow_alert_preferences','flow_alert_history'
];
const REQUIRED_INDEXES=[
  'idx_flow_one_running','idx_flow_webhook_dedupe',
  'idx_flow_one_active_alert','idx_flow_alert_history_owner'
];

async function run({connect=process.env.DATABASE_URL,PoolClass=Pool,log=console.log}={}){
  if(!connect)throw Error('DATABASE_URL is required (no database was accessed)');
  // An explicit read-only transaction prevents accidental writes if new
  // diagnostics are added later.
  const pool=new PoolClass({connectionString:connect,connectionTimeoutMillis:5000});
  let client;
  const checks=[];
  const add=(name,ok,detail='')=>{
    checks.push({name,ok,detail});
    log((ok?'PASS ':'FAIL ')+name+(detail?' — '+detail:''));
  };
  try{
    client=await pool.connect();
    await client.query('BEGIN READ ONLY');
    const tables=await client.query(`SELECT c.relname AS name FROM pg_class c
      JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname=current_schema() AND c.relkind IN ('r','p')
        AND c.relname = ANY($1::text[])`,[REQUIRED_TABLES]);
    const present=new Set(tables.rows.map(r=>r.name));
    for(const table of REQUIRED_TABLES)add('table '+table,present.has(table));
    const indexes=await client.query(`SELECT indexname FROM pg_indexes
      WHERE schemaname=current_schema() AND indexname = ANY($1::text[])`,
      [REQUIRED_INDEXES]);
    const found=new Set(indexes.rows.map(r=>r.indexname));
    for(const index of REQUIRED_INDEXES)add('index '+index,found.has(index));

    if(present.has('jobs')){
      const duplicates=await client.query(`SELECT COUNT(*)::int AS count FROM (
        SELECT payload::jsonb->>'automationId' AS automation
        FROM jobs WHERE type='flow.run' AND status='running'
        GROUP BY payload::jsonb->>'automationId' HAVING COUNT(*)>1
      ) duplicate_automations`);
      add('one running job per automation',Number(duplicates.rows[0].count)===0,
        'violating automations: '+duplicates.rows[0].count);
      const queue=await client.query(`SELECT
        COUNT(*) FILTER (WHERE type='flow.run' AND status='queued')::int AS queued,
        COUNT(*) FILTER (WHERE type='flow.run' AND status='running')::int AS running
        FROM jobs`);
      log('Flow queue: '+queue.rows[0].queued+' queued, '+queue.rows[0].running+' running');
    }
    if(present.has('flow_worker_heartbeats')){
      const workers=await client.query(`SELECT COUNT(*) FILTER (
        WHERE stopped=FALSE AND updated_at>NOW()-INTERVAL '45 seconds'
      )::int AS live FROM flow_worker_heartbeats`);
      add('live worker heartbeat',Number(workers.rows[0].live)>0,
        'healthy workers: '+workers.rows[0].live);
    }
    if(present.has('flow_alert_history')){
      const incidents=await client.query(`SELECT COUNT(*) FILTER (
        WHERE email_status='sending' AND COALESCE(email_started_at,created_at::timestamptz)<NOW()-INTERVAL '10 minutes'
      )::int AS maybe_stuck FROM flow_alert_history`);
      add('no potentially stranded email sends',Number(incidents.rows[0].maybe_stuck)===0,
        'inspect sending status count: '+incidents.rows[0].maybe_stuck);
    }
    await client.query('ROLLBACK');
  }catch(error){
    if(client)try{await client.query('ROLLBACK');}catch(_){}
    throw error;
  }finally{
    if(client)client.release();
    await pool.end();
  }
  return checks.every(c=>c.ok);
}

if(require.main===module){
  run().then(ok=>{process.exitCode=ok?0:1;})
    .catch(error=>{console.error('Flow beta preflight failed:',error.message);process.exitCode=1;});
}
module.exports={run,REQUIRED_TABLES,REQUIRED_INDEXES};
