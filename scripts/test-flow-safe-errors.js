'use strict';
/** Regression checks for privacy of failed and legacy Flow jobs. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const safe=require('../src/lib/flowSafeErrors');
const privateString='Bearer SECRET-PRIVATE-TOKEN-9498';
const rawError='Provider rejected '+privateString+' account@example.invalid';
assert.equal(safe.genericError(rawError),'Connection authorization failed');
assert.equal(safe.genericError('ECONNRESET https://secret.example/path'),'Network request failed');
assert.ok(!safe.genericError(rawError).includes('9498'));
const legacy={
 status:'success',data:{email:'person@example.invalid',token:privateString},
 logs:[rawError],
 fields:[{field:'customer_id',type:'string'},{field:'api_token',type:'string'}],
 events:[{nodeId:'step1',type:'http',status:'success',
  fields:[{field:'order',type:'object'},{field:'session_secret',type:'string'}],
  snapshot:{email:'person@example.invalid',token:privateString}},
  {nodeId:'step2',type:'http',status:'error',error:rawError}]
};
const sanitized=safe.safeRunResult(legacy);
assert.equal(sanitized.events[0].fields[0].field,'order');
assert.equal(sanitized.fields.length,1);
for(const value of [privateString,rawError,'person@example.invalid','api_token','session_secret'])
 assert.ok(!JSON.stringify(sanitized).includes(value),'Legacy leak '+value);
const failed=safe.safeTrace({events:[{nodeId:'step2',type:'http',status:'error',error:rawError,
 snapshot:{token:privateString}}]});
assert.equal(failed.events[0].status,'error');
assert.equal(failed.events[0].error,'Connection authorization failed');
assert.ok(!JSON.stringify(failed).includes(privateString));
const raw=fs.readFileSync(path.join(__dirname,'../src/routes/flow.js'),'utf8');
assert.match(raw,/flowSafeErrors\.safeRunResult\(raw\)/);
assert.match(raw,/flowSafeErrors\.genericError\(r\.error\)/);
assert.match(fs.readFileSync(path.join(__dirname,'../src/worker.js'),'utf8'),
 /Flow execution failed; inspect safe run history/);

const oldLoad=Module._load;
let recorded, mode='fail';
const db={
 async get(sql){
  if(sql.includes('SELECT * FROM jobs'))return {type:'flow.run',attempts:1,max_attempts:1};
  return null;
 },
 async run(sql,params){recorded={sql,params};},
 async all(){return []}
};
Module._load=function(name,parent,isMain){
 const p=(parent?.filename||'').replaceAll('\\','/');
 if(p.endsWith('/src/lib/jobs.js')){
  if(name==='./db')return db;
  if(name==='uuid')return {v4:()=> 'unit-id'};
 }
 return oldLoad.call(this,name,parent,isMain);
};
let jobs;
try{jobs=require('../src/lib/jobs');}
finally{Module._load=oldLoad;}
(async()=>{
 await jobs.fail('job-one',rawError,{retry:false,trace:{
  events:[{nodeId:'step2',type:'http',status:'error',error:rawError,
   snapshot:{token:privateString}}]
 }});
 assert.ok(recorded);
 const serialized=JSON.stringify(recorded.params);
 assert.ok(!serialized.includes(privateString));
 assert.ok(!serialized.includes('account@example.invalid'));
 assert.equal(recorded.params[0],'Connection authorization failed');
 const output=JSON.parse(recorded.params[1]);
 assert.deepEqual(output,failed);
 console.log('MORE Flow failed-run privacy regression checks passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});

for(const label of ['Step timed out','Connection authorization failed','Service rate limit reached','Service rejected the request','Connected service unavailable','Network request failed'])assert.equal(require('../src/lib/flowSafeErrors').genericError(label),label);
