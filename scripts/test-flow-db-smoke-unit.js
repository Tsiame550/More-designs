'use strict';
/** Verify rollback-only SQL workflow without contacting PostgreSQL. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const source=fs.readFileSync(path.join(__dirname,'test-flow-db-smoke.js'),'utf8');
const original=Module._load;
const calls=[];
let released=false,ended=false,dupJobs=0,retryJobs=0,recovered=0,ownerQueries=0,alertCount=0,alertResolved=false;
class FakePool {
  async connect(){return {
    async query(sql){
      calls.push(sql);
      if(sql.includes('SELECT id FROM flow_automations WHERE id=$1 AND user_id=$2'))
        return {rowCount:++ownerQueries===1?0:1};
      if(sql.includes('SELECT id FROM jobs WHERE user_id=$1 AND type='))
        return {rowCount:0};
      if(sql.includes('SELECT id FROM jobs WHERE id=$1 AND user_id=$2'))
        return {rowCount:0};
      if(sql.includes('SELECT id FROM flow_api_credentials WHERE user_id=$1'))
        return {rowCount:0};
      if(sql.includes('UPDATE jobs AS j SET status=\'failed\'')){
        recovered++;
        return {rowCount:recovered===1?1:0};
      }
      if(sql.includes('SELECT status,locked_by FROM jobs'))return {rows:[{status:'failed',locked_by:null}]};
      if(sql.includes('SELECT status FROM jobs WHERE id='))return {rows:[{status:'running'}]};
      if(sql.includes("UPDATE jobs SET status='running' WHERE id=$1")&&
         calls.includes('SAVEPOINT duplicate_claim')&&!calls.includes('ROLLBACK TO SAVEPOINT duplicate_claim')){
        const e=Error('Expected constraint');e.code='23505';throw e;
      }
      if(sql.includes('INSERT INTO jobs')){
        // The cross-account and orphan recovery fixtures are not queued
        // webhook jobs used for deduplication checks.
        if(sql.includes("VALUES ($1,'flow.run','failed'") ||
           sql.includes("VALUES ($1,'flow.run','running'"))
          return {rowCount:1};
        if(sql.includes("VALUES ($1,'flow.run','succeeded'")){
          ++retryJobs;
          if(retryJobs===2){const e=Error('Duplicate retry');e.code='23505';throw e;}
          return {rowCount:1};
        }
        ++dupJobs;return {rowCount:dupJobs===2?0:1};
      }
      if(sql.includes('INSERT INTO flow_alert_history')){
        ++alertCount;return {rowCount:alertCount===2&&!alertResolved?0:1};
      }
      if(sql.includes("SET active=FALSE"))alertResolved=true;
      return {rowCount:1};
    },
    release(){released=true;}
  };}
  async end(){ended=true;}
}
Module._load=function(request,parent,isMain){
  if((parent?.filename||'').endsWith('test-flow-db-smoke.js')){
    if(request==='dotenv')return {config(){}};
    if(request==='pg')return {Pool:FakePool};
  }
  return original.call(this,request,parent,isMain);
};
let smoke;
try{smoke=require('./test-flow-db-smoke');}
finally{Module._load=original;}
(async()=>{
  await assert.rejects(smoke.run({enabled:false,connectionString:'fake',PoolClass:FakePool}),/opt in/);
  const result=await smoke.run({enabled:true,connectionString:'fake',PoolClass:FakePool,log:()=>{}});
  assert.equal(result,true);
  assert.equal(calls[0],'BEGIN');
  assert.ok(calls.includes('SAVEPOINT duplicate_claim'));
  assert.ok(calls.includes('ROLLBACK TO SAVEPOINT duplicate_claim'));
  assert.ok(calls.includes('SAVEPOINT duplicate_retry'));
  assert.ok(calls.includes('ROLLBACK TO SAVEPOINT duplicate_retry'));
  assert.equal(retryJobs,2);
  assert.equal(dupJobs,3,'Only queued webhook jobs count toward duplicate assertions');
  assert.equal(recovered,2);
  assert.equal(ownerQueries,2);
  assert.ok(calls.some(sql=>sql.includes('flow_worker_heartbeats')));
  assert.ok(calls.some(sql=>sql.includes('NOT EXISTS (')));
  assert.equal(calls.at(-1),'ROLLBACK');
  assert.ok(released&&ended);
  assert.ok(source.includes('no synthetic records committed.'));
  const route=fs.readFileSync(path.join(__dirname,'../src/routes/flow.js'),'utf8');
  const automations=fs.readFileSync(path.join(__dirname,'../src/lib/flowAutomations.js'),'utf8');
  const credentials=fs.readFileSync(path.join(__dirname,'../src/lib/flowApiCredentials.js'),'utf8');
  assert.match(route,/router\.use\(requireAuth\)/);
  assert.match(route,/SELECT id FROM flow_automations WHERE id=\? AND user_id=\?/);
  assert.match(route,/WHERE user_id=\? AND type='flow\.run' AND payload::jsonb->>'automationId'=\?/);
  assert.match(route,/flow\.retryFailed\(req\.params\.id,req\.user\.id,req\.params\.runId\)/);
  assert.match(automations,/SELECT id,status,finished_at FROM jobs WHERE id=\? AND user_id=\?/);
  assert.match(credentials,/DELETE FROM flow_api_credentials[\s\S]*WHERE id=\? AND user_id=\?/);
  assert.match(credentials,/SELECT hostname,token_ciphertext,auth_kind FROM flow_api_credentials[\s\S]*WHERE user_id=\? AND id=\?/);
  const notifications=fs.readFileSync(path.join(__dirname,'../src/lib/flowAlertNotifications.js'),'utf8');
  const preflight=fs.readFileSync(path.join(__dirname,'check-flow-beta.js'),'utf8');
  assert.match(notifications,/email_started_at=NOW\(\)/);
  assert.match(notifications,/h\.active=TRUE/);
  assert.match(notifications,/CASE WHEN email_status='pending' THEN 'disabled'/);
  assert.match(preflight,/COALESCE\(email_started_at,created_at::timestamptz\)/);
  console.log('MORE Flow rollback-only smoke test checks passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
