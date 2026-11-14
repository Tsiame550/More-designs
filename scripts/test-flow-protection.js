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
  const stored = new Map();
  let rateCount = 0, pending = 0;
  const database = {
    async exec(sql) { queries.push({sql,kind:'migration'}); },
    async transaction(fn) {
      // Callback result is required: POST /flow must receive the inserted ID.
      return fn(this);
    },
    async get(sql,params) {
      queries.push({sql,params});
      if (sql.includes('FROM flow_automations'))
        return {id:params[0],definition:{nodes:[{id:'t',type:'trigger'}],edges:[]}};
      if (sql.includes('COUNT(*)::int AS pending')) return {pending};
      if (sql.includes('INSERT INTO flow_usage_events'))
        return {job_id:params[0]};
      if (sql.includes('INSERT INTO flow_usage_monthly'))
        return {admitted:pending+1};
      if (sql.includes('INSERT INTO flow_webhook_rate')) {
        if(rateCount >= 60) return null;
        return {requests:++rateCount};
      }
      if (sql.includes("payload::jsonb->>'idempotencyKey'=?"))
        return stored.get(params[1]) || null;
      if (sql.includes('UPDATE jobs SET')) return {id:'claimed'};
      return null;
    },
    async run(sql,params) {
      queries.push({sql,params});
      if (sql.includes('INSERT INTO jobs')) {
        const payload=JSON.parse(params[2]);
        stored.set(payload.idempotencyKey,{id:params[0]});
        pending++;
      }
    }
  };

  // Mock dependencies before loading the modules, including the admission
  // service which shares the same fake transactional database.
  const original=Module._load;
  Module._load=function(request,parent,isMain) {
    const from=(parent?.filename||'').replaceAll('\\','/');
    if (from.endsWith('/src/lib/flowAutomations.js')) {
      if(request==='./db')return database;
      if(request==='uuid')return {v4:()=> 'run-new'};
      if(request==='../../js/flow-engine')return engine;
      if(request==='./jobs')return {};
      if(request==='./flowHttpAction')return {};
      if(['./flowSlack','./flowGitHub','./flowAirtable',
          './flowNotion','./flowApiCredentials'].includes(request))return {};
    }
    if(from.endsWith('/src/lib/flowAdmission.js') && request==='./db')return database;
    if(from.endsWith('/src/lib/flowUsage.js') && request==='./db')return database;
    if(from.endsWith('/src/lib/flowVersions.js') && request==='./db')return database;
    if(from.endsWith('/src/lib/flowComponentLibrary.js') && request==='./db')return database;
    if(from.endsWith('/src/lib/jobs.js')) {
      if(request==='./db')return database;
      if(request==='uuid')return {v4:()=> 'claimed'};
    }
    return original.call(this,request,parent,isMain);
  };
  let flow,jobs,admission;
  try {
    flow=require('../src/lib/flowAutomations');
    jobs=require('../src/lib/jobs');
    admission=require('../src/lib/flowAdmission');
    await flow.init();
  } finally { Module._load=original; }

  assert.match(queries.find(q=>q.kind==='migration').sql,/idx_flow_one_running/);
  assert.ok(queries.some(q=>q.kind==='migration' && q.sql.includes('flow_webhook_rate')));
  assert.ok(queries.some(q=>q.kind==='migration' && q.sql.includes('CREATE TABLE IF NOT EXISTS flow_components')));
  const account={id:'flow-A',user_id:'user-A'};
  const first=await flow.enqueueWebhook(account,{event:'one'},'delivery-123');
  const second=await flow.enqueueWebhook(account,{event:'one'},'delivery-123');
  assert.equal(first.job_id,second.job_id);
  assert.equal(first.duplicate,false);
  assert.equal(second.duplicate,true);
  assert.equal(rateCount,1,'Duplicate deliveries should not consume rate budget');
  await assert.rejects(
    ()=>flow.enqueueWebhook(account,{},'invalid whitespace'),/Idempotency-Key/
  );

  pending=100;
  await assert.rejects(()=>flow.enqueueRun(account,{}),/queue is full/);
  pending=0;
  rateCount=60;
  await assert.rejects(()=>flow.enqueueWebhook(account,{},'new-event'),/rate limit exceeded/);

  const claim=await jobs.claimNext('worker-A');
  assert.equal(claim.id,'claimed');
  const sql=queries.find(q=>q.sql.includes('UPDATE jobs SET')).sql;
  assert.match(sql,/NOT EXISTS/);
  assert.match(sql,/active\.status = 'running'/);
  assert.match(sql,/SKIP LOCKED/);
  assert.equal(admission.QUEUE_LIMIT,100);
  assert.equal(admission.WEBHOOKS_PER_MINUTE,60);
}

(async()=> {
  await deadlines();
  await databaseProtection();
  console.log('MORE Flow execution protection regression checks passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
