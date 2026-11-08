'use strict';

/**
 * Flow execution protection regression checks.
 *
 * These exercises use deterministic fake database/network dependencies.
 * A live PostgreSQL load test is still required to prove multi-process
 * concurrency under realistic traffic.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');

const file = relative => fs.readFileSync(path.join(__dirname,'..',relative),'utf8');
const engine = require('../js/flow-engine');

async function deadlines() {
  const workflow = {
    nodes:[{id:'start',type:'trigger',config:{}},
      {id:'request',type:'http',config:{output:'result'}}],
    edges:[{from:'start',to:'request'}]
  };
  const result = await engine.run(workflow,{}, {
    maxDurationMs:5,
    httpAction: async () => {
      await new Promise(resolve => setTimeout(resolve,20));
      return {ok:true};
    }
  });
  assert.equal(result.status,'failed');
  assert.match(result.error,/maximum duration/);
  assert.equal(result.events.at(-1).nodeId,'request');
}

async function databaseProtection() {
  const queries = [];
  let stored = null;
  const database = {
    async exec(sql) { queries.push({sql,kind:'migration'}); },
    async get(sql,params) {
      queries.push({sql,params});
      if (sql.includes('ON CONFLICT DO NOTHING RETURNING id')) {
        if (!stored) {stored={id:'run-first'};return stored;}
        return null;
      }
      if (sql.includes('payload::jsonb->>\'idempotencyKey\'=?')) return stored;
      if (sql.includes('UPDATE jobs SET')) return {id:'claimed'};
      return null;
    }
  };

  // Mock only the dependencies needed by the constructor/module; avoid
  // requiring Slack, a database connection or the deployment environment.
  const original = Module._load;
  Module._load = function(request,parent,isMain) {
    const from=(parent?.filename||'').replaceAll('\\','/');
    if(from.endsWith('/src/lib/flowAutomations.js')) {
      if(request==='./db') return database;
      if(request==='uuid') return {v4:()=> 'run-new'};
      if(request==='../../js/flow-engine') return engine;
      if(request==='./jobs') return {enqueue:async()=>({id:'normal'})};
      if(request==='./flowHttpAction') return {};
      if(['./flowSlack','./flowGitHub','./flowAirtable',
          './flowNotion','./flowApiCredentials'].includes(request)) return {};
    }
    if(from.endsWith('/src/lib/jobs.js')) {
      if(request==='./db') return database;
      if(request==='uuid') return {v4:()=> 'claimed'};
    }
    return original.call(this,request,parent,isMain);
  };
  let flow,jobs;
  try {
    flow=require('../src/lib/flowAutomations');
    jobs=require('../src/lib/jobs');
  } finally { Module._load=original; }

  await flow.init();
  const migration=queries.find(q=>q.kind==='migration').sql;
  assert.match(migration,/idx_flow_one_running/);
  assert.match(migration,/idx_flow_webhook_dedupe/);
  const account={id:'flow-A',user_id:'user-A'};
  const first=await flow.enqueueWebhook(account,{event:'one'},'delivery-123');
  const second=await flow.enqueueWebhook(account,{event:'one'},'delivery-123');
  assert.equal(first.job_id,second.job_id);
  assert.equal(first.duplicate,false);
  assert.equal(second.duplicate,true);
  await assert.rejects(
    ()=>flow.enqueueWebhook(account,{},'bad key with whitespace'),
    /Idempotency-Key/
  );
  const claim=await jobs.claimNext('worker-A');
  assert.equal(claim.id,'claimed');
  const claimSql=queries.find(q=>q.sql.includes('UPDATE jobs SET')).sql;
  assert.match(claimSql,/NOT EXISTS/);
  assert.match(claimSql,/active\.status = 'running'/);
  assert.match(claimSql,/candidate\.payload::jsonb->>'automationId'/);
  assert.match(claimSql,/SKIP LOCKED/);
}

(async()=> {
  await deadlines();
  await databaseProtection();
  console.log('MORE Flow execution protection regression checks passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
