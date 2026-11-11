'use strict';
/** Actual admission/completion code with deterministic storage; no external service or database calls. */
const assert=require('node:assert/strict');
const Module=require('node:module');
const records=new Map();let completedSql='';
const usageIds=new Set();let usageCount=0;
const db={
 transaction:fn=>fn(db),
 async get(sql,params=[]){
  if(sql.includes('INSERT INTO flow_usage_events')){
   if(usageIds.has(params[0]))return null;
   usageIds.add(params[0]);return {job_id:params[0]};
  }
  if(sql.includes('INSERT INTO flow_usage_monthly'))return {admitted:++usageCount};
  if(sql.includes('INSERT INTO flow_webhook_rate'))return {requests:1};
  if(sql.includes('FROM flow_automations'))return {id:params[0],definition:{nodes:[{id:'t',type:'trigger'}],edges:[]}};
  if(sql.includes('COUNT(*)'))return {pending:[...records.values()].filter(row=>['queued','running'].includes(row.status)).length};
  if(sql.includes("payload::jsonb->>'idempotencyKey'=?"))return [...records.values()].find(row=>row.payload.automationId===params[0]&&row.payload.idempotencyKey===params[1])||null;
  if(sql.includes('FROM jobs WHERE id'))return records.get(params[0]);
  return null;
 },
 async run(sql,params=[]){
  if(sql.includes('INSERT INTO jobs')){
   records.set(params[0],{id:params[0],type:'flow.run',status:'queued',payload:JSON.parse(params[2])});return;
  }
  if(sql.includes("UPDATE jobs SET status = 'succeeded'")){
   completedSql=sql;const row=records.get(params[3]);row.status='succeeded';
   // Interpret only the allowlisted metadata projection authored by complete().
   const retained=[...sql.matchAll(/jsonb_build_object\('([^']+)'/g)].map(match=>match[1]);
   row.payload=Object.fromEntries(Object.entries(row.payload).filter(([key])=>retained.includes(key)));
  }
 }
};
const original=Module._load;
Module._load=function(request,parent,isMain){
 if(request==='./db'&&/[/\\]src[/\\]lib[/\\]/.test(parent?.filename||''))return db;
 return original.call(this,request,parent,isMain);
};
let flow,jobs;
try{flow=require('../src/lib/flowAutomations');jobs=require('../src/lib/jobs');}finally{Module._load=original;}
(async()=>{
 const owner={id:'synthetic-flow',user_id:'synthetic-owner'};
 const first=await flow.enqueueWebhook(owner,{private:'SYNTHETIC_PRIVATE_INPUT'},'synthetic-delivery');
 const pendingDuplicate=await flow.enqueueWebhook(owner,{},'synthetic-delivery');
 assert.equal(pendingDuplicate.job_id,first.job_id);assert.equal(pendingDuplicate.duplicate,true);
 const row=records.get(first.job_id);row.status='running';row.payload.retryOf='synthetic-prior-job';
 await jobs.complete(first.job_id,{status:'success'});
 assert.match(completedSql,/jsonb_build_object\('idempotencyKey', payload::jsonb->>'idempotencyKey'\)/);
 assert.deepEqual(row.payload,{automationId:owner.id,idempotencyKey:'synthetic-delivery',retryOf:'synthetic-prior-job'});
 assert.equal(JSON.stringify(row).includes('SYNTHETIC_PRIVATE_INPUT'),false);
 const completedDuplicate=await flow.enqueueWebhook(owner,{},'synthetic-delivery');
 assert.equal(completedDuplicate.job_id,first.job_id);assert.equal(completedDuplicate.duplicate,true);
 const other=await flow.enqueueWebhook({id:'other-flow',user_id:owner.user_id},{},'synthetic-delivery');
 assert.notEqual(other.job_id,first.job_id);
 assert.equal(usageCount,2,'Only new jobs should be counted by the usage meter');
 console.log('Flow webhook completion: delivery identity survives success, input is removed, retry lineage remains and other workflows are independent');
})().catch(error=>{console.error(error);process.exitCode=1;});
