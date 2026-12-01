'use strict';
/**
 * Flow retention regression: successful Flow inputs are discarded in the same
 * statement that completes their job. Other job types remain unchanged.
 * Database access is mocked; a live PostgreSQL run is still required.
 */
const assert=require('node:assert/strict');
const Module=require('node:module');
const statements=[];
const db={
 async run(sql,params){statements.push({sql,params});},
 async get(sql,params){return {id:params[0],type:'flow.run',status:'succeeded',payload:'{"automationId":"flow-1"}'};}
};
const original=Module._load;
Module._load=function(request,parent,isMain){
 const file=(parent?.filename||'').replaceAll('\\','/');
 if(file.endsWith('/src/lib/jobs.js')){
  if(request==='./db')return db;
  if(request==='uuid')return {v4:()=> 'unit-id'};
 }
 return original.call(this,request,parent,isMain);
};
let jobs;
try{jobs=require('../src/lib/jobs');}
finally{Module._load=original;}
(async()=>{
 const result={status:'success',events:[],fields:[]};
 const row=await jobs.complete('job-success',result);
 assert.equal(row.id,'job-success');
 assert.equal(statements.length,1);
 const {sql,params}=statements[0];
 assert.match(sql,/UPDATE jobs SET status = 'succeeded'/);
 assert.match(sql,/payload = CASE WHEN type = 'flow\.run'/);
 assert.match(sql,/jsonb_build_object\('automationId', payload::jsonb->>'automationId'\)/);
 assert.match(sql,/jsonb_exists\(payload::jsonb, 'retryOf'\)/);
 assert.match(sql,/jsonb_build_object\('retryOf', payload::jsonb->>'retryOf'\)/,
  'Successful retries must keep lineage to preserve the unique retry index');
 assert.match(sql,/jsonb_build_object\('idempotencyKey', payload::jsonb->>'idempotencyKey'\)/);
 assert.doesNotMatch(sql,/jsonb_build_object\('input'/,
  'Successful job cleanup must not retain trigger inputs');
 assert.match(sql,/ELSE payload END/);
 assert.match(sql,/WHERE id = \? AND status = 'running'/);
 assert.equal(params[0],JSON.stringify(result));
 assert.equal(params[3],'job-success');
 assert.ok(!JSON.stringify(params).includes('PRIVATE_INPUT_VALUE'));
 console.log('MORE Flow success-input retention checks passed.');
})().catch(err=>{console.error(err);process.exitCode=1;});
