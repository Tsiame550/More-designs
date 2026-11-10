'use strict';
/* Retry window regression tests, no database or provider network required. */
const assert=require('node:assert/strict');
const Module=require('node:module');
const policy=require('../src/lib/flowRetryPolicy');
assert.equal(policy.policyDays(undefined),7);
assert.equal(policy.policyDays('1'),1);
assert.equal(policy.policyDays('30'),30);
for(const invalid of ['0','31','1.5','abc','-1'])
 assert.throws(()=>policy.policyDays(invalid),/1 to 30/);
const now=Date.parse('2026-11-08T15:00:00.000Z');
const finish='2026-11-06 15:00:00.000';
assert.equal(policy.evaluate(finish,{nowMs:now,days:7}).allowed,true);
assert.equal(policy.evaluate(finish,{nowMs:now+5*86400000,days:7}).reason,'expired');
assert.equal(policy.evaluate('invalid',{nowMs:now,days:7}).reason,'unavailable');
assert.equal(policy.evaluate(null,{nowMs:now,days:7}).allowed,false);
assert.equal(policy.evaluate('2026-12-06 00:00:00.000',{nowMs:now,days:7}).allowed,false);
// Exercise the retry handler with mocked storage and admission. All decisions
// must be made before any new provider or job operation is enqueued.
const raw=Module._load;
let run={id:'run1',status:'failed',finished_at:finish,
 payload:JSON.stringify({automationId:'flow1',input:{customer:'PRIVATE_INPUT'}})};
let queueCount=0;
let payloadReads=0;
const db={
 async get(query){
  if(query.includes('FROM flow_automations'))return {id:'flow1',definition:{nodes:[{id:'t',type:'trigger'}],edges:[]}};
  if(query.includes('SELECT payload FROM jobs')){
   payloadReads++;
   return {payload:run.payload};
  }
  if(query.includes('FROM jobs'))
   return {id:run.id,status:run.status,finished_at:run.finished_at};
  return null;
 }
};
Module._load=function(name,parent,isMain){
 const path=(parent?.filename||'').replaceAll('\\','/');
 if(path.endsWith('/src/lib/flowAutomations.js')){
  if(name==='./db')return db;
  if(name==='./flowAdmission')return {
   admit:async()=>{queueCount++;return {id:'queued1'};}
  };
  if(name==='./jobs')return {};
  if(name==='./flowHttpAction')return {httpAction(){}};
  if(['./flowSlack','./flowGitHub','./flowAirtable','./flowNotion','./flowApiCredentials']
    .includes(name))return {};
  if(name==='uuid')return {v4:()=> 'test-id'};
 }
 return raw.call(this,name,parent,isMain);
};
let flow;
try{flow=require('../src/lib/flowAutomations');}
finally{Module._load=raw;}
(async()=>{
 // No environment date mocking needed: use a finished timestamp relative to
 // the current test clock, in the same database TEXT format as production.
 const iso=ago=>new Date(Date.now()-ago*86400000).toISOString().replace('T',' ').replace('Z','');
 run.finished_at=iso(8);
 let expired=await flow.retryFailed('flow1','user1','run1');
 assert.equal(expired.status,410);
 assert.equal(queueCount,0);
 assert.equal(payloadReads,0,'Expired runs must not fetch raw customer inputs');
 run.finished_at=null;
 const missing=await flow.retryFailed('flow1','user1','run1');
 assert.equal(missing.status,410);
 assert.equal(queueCount,0);
 assert.equal(payloadReads,0);
 run.finished_at=iso(1);
 const allowed=await flow.retryFailed('flow1','user1','run1');
 assert.equal(allowed.status,202);
 assert.equal(queueCount,1);
 assert.equal(payloadReads,1);
 run.status='succeeded';
 assert.equal((await flow.retryFailed('flow1','user1','run1')).status,409);
 assert.equal(queueCount,1);
 assert.equal(payloadReads,1);
 console.log('MORE Flow failed-run retry expiry checks passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
